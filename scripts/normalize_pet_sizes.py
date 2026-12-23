#!/usr/bin/env python3
"""Normalize character height, ground baseline, centering, and border feathering
across all 360 18-frame WebP strips, 5 festival fallback JS packs, and
`ui-src/src/sprites.generated.ts`.

Canonical 160x160 cell standard:
  - Standing / desk / active poses: ccH = 131 px, ground baseline y = 147
  - Sitting hugging-knees sleepy (opus/sonnet/commander/*): ccH = 118 px, y = 147
  - Lying curled-up sleepy (normal neon/carbon/helium/hydrogen): ccH = 88 px, y = 147

Usage:
  python3 scripts/normalize_pet_sizes.py --apply
  python3 scripts/normalize_pet_sizes.py --check
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import re
import subprocess
import sys
from collections import deque
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageFilter

REPO_ROOT = Path(__file__).resolve().parent.parent
STRIPS_ROOT = REPO_ROOT / "assets" / "pet" / "strips"
FESTIVALS_ROOT = REPO_ROOT / "assets" / "pet" / "festivals"
SPRITES_TS = REPO_ROOT / "ui-src" / "src" / "sprites.generated.ts"

CELL = 160
GROUND_Y = 147
TARGET_STANDING_H = 131.0
TARGET_SITTING_SLEEP_H = 118.0
TARGET_LYING_SLEEP_H = 88.0

FESTIVALS = ("commander", "christmas", "spring", "midautumn", "halloween")
PERSONAS = ("neon", "carbon", "helium", "hydrogen", "opus", "sonnet")

# Strips that were intentionally redrawn/tuned in commit 3c0223c (never restore from 3c0223c~1)
REDRAWN_IN_3C = {
    "opus/summon",
    "opus/compact",
    "opus/draw",
    "opus/think",
    "opus/coding",
    "opus/spin",
    "commander/opus/think",
    "commander/opus/coding",
    "christmas/opus/think",
    "christmas/opus/coding",
    "spring/opus/think",
    "spring/opus/coding",
    "midautumn/opus/think",
    "midautumn/opus/coding",
    "halloween/opus/think",
    "halloween/opus/coding",
    "halloween/opus/celebrate",
    "sonnet/celebrate",
    "sonnet/summon",
    "sonnet/draw",
    "sonnet/goal",
    "commander/sonnet/goal",
    "commander/hydrogen/goal",
    "christmas/hydrogen/goal",
    "halloween/hydrogen/goal",
    "christmas/helium/goal",
    "midautumn/helium/goal",
    "spring/helium/goal",
    "halloween/helium/goal",
    "spring/carbon/goal",
    "midautumn/carbon/goal",
    "halloween/carbon/goal",
    "carbon/goal",
    "spring/neon/goal",
    "christmas/neon/goal",
    "halloween/neon/goal",
    "halloween/helium/sew",
    "christmas/helium/sew",
    "spring/helium/sew",
    "midautumn/helium/sew",
    "hydrogen/sew",
    "helium/sew",
    "spring/helium/read",
    "helium/summon",
    "midautumn/sonnet/think",
    "helium/idle",
    "commander/sonnet/sew",
    "christmas/carbon/sew",
    "spring/carbon/sew",
    "halloween/carbon/sew",
    "carbon/sew",
}

P25_ACTIONS = {"goal", "think", "bg", "sew"}
AIR_GROUND_ACTIONS = {"celebrate", "run"}

# Cache 3c0223c~1 existence checks
_OLD_REF = "3c0223c~1"


def target_height_for_strip(outfit: str, persona: str, action: str) -> float:
    if action == "sleepy":
        if outfit == "normal" and persona in ("neon", "carbon", "helium", "hydrogen"):
            return TARGET_LYING_SLEEP_H
        return TARGET_SITTING_SLEEP_H
    return TARGET_STANDING_H


def target_height_for_fallback(scope: str, persona: str, key: str) -> tuple[float, str]:
    """Return (target_h, pose_kind) where pose_kind is 'grounded' | 'jump' | 'lying' | 'sitting'."""
    if key == "sleep":
        if scope == "normal" and persona in ("neon", "carbon", "helium", "hydrogen"):
            return TARGET_LYING_SLEEP_H, "lying"
        return TARGET_SITTING_SLEEP_H, "sitting"
    if key == "jump" or key.startswith("run"):
        return TARGET_STANDING_H, "jump"
    return TARGET_STANDING_H, "grounded"


def largest_cc_bbox(alpha_mask: np.ndarray) -> tuple[int, int, int, int, float] | None:
    """Find bbox (y0, y1, x0, x1) and core-body weighted center X of the largest 8-CC."""
    h, w = alpha_mask.shape
    m = alpha_mask[::2, ::2]
    sh, sw = m.shape
    vis = np.zeros((sh, sw), dtype=bool)
    best_size = 0
    best_label_pts: list[tuple[int, int]] | None = None

    ys, xs = np.where(m)
    for y, x in zip(ys.tolist(), xs.tolist()):
        if vis[y, x]:
            continue
        q = deque([(y, x)])
        vis[y, x] = True
        pts: list[tuple[int, int]] = []
        while q:
            cy, cx = q.popleft()
            pts.append((cy, cx))
            for dy in (-1, 0, 1):
                ny = cy + dy
                if ny < 0 or ny >= sh:
                    continue
                for dx in (-1, 0, 1):
                    if dy == 0 and dx == 0:
                        continue
                    nx = cx + dx
                    if 0 <= nx < sw and m[ny, nx] and not vis[ny, nx]:
                        vis[ny, nx] = True
                        q.append((ny, nx))
        if len(pts) > best_size:
            best_size = len(pts)
            best_label_pts = pts

    if not best_label_pts:
        return None

    # Build coarse mask of largest CC, upscale 2x, refine to exact full-res pixels
    comp_coarse = np.zeros((sh, sw), dtype=bool)
    py = np.fromiter((p[0] for p in best_label_pts), dtype=np.int32)
    px = np.fromiter((p[1] for p in best_label_pts), dtype=np.int32)
    comp_coarse[py, px] = True

    comp_full = np.repeat(np.repeat(comp_coarse, 2, axis=0), 2, axis=1)
    # Dilate by 1px to catch edge pixels on odd coordinates
    padded = np.pad(comp_full, 1, mode="constant", constant_values=False)
    dil = (
        padded[1:-1, 1:-1]
        | padded[:-2, 1:-1]
        | padded[2:, 1:-1]
        | padded[1:-1, :-2]
        | padded[1:-1, 2:]
    )
    refined = alpha_mask & dil[:h, :w]
    rys, rxs = np.where(refined)
    if len(rys) == 0:
        rys, rxs = py * 2, px * 2
    y0, y1 = int(rys.min()), int(rys.max())
    x0, x1 = int(rxs.min()), int(rxs.max())

    # Character-core center X (weighted median X in top 60% of the CC = head + torso)
    cut_y = y0 + max(1, int((y1 - y0 + 1) * 0.60))
    core_xs = rxs[rys <= cut_y]
    cx = float(np.median(core_xs)) if len(core_xs) > 0 else float(np.median(rxs))
    return y0, y1, x0, x1, cx


def border_clipped_count(arr: np.ndarray, cols: int, thresh: int = 30) -> int:
    h = arr.shape[0]
    alpha = arr[:, :, 3] > thresh
    clipped = 0
    for ci in range(cols):
        cell = alpha[:, ci * h : (ci + 1) * h]
        clipped += int(cell[0, :].sum() + cell[-1, :].sum() + cell[:, 0].sum() + cell[:, -1].sum())
    return clipped


def measure_strip(arr: np.ndarray, cols: int, action: str) -> dict[str, Any]:
    h = arr.shape[0]
    cc_hs, cc_bots, cc_tops, cc_cxs = [], [], [], []
    cc_x0s, cc_x1s, raw_x0s, raw_x1s, raw_hs = [], [], [], [], []
    for i in range(cols):
        cell = arr[:, i * h : (i + 1) * h, :]
        mask = cell[:, :, 3] > 25
        ys, xs = np.where(mask)
        if len(ys) == 0:
            continue
        raw_x0s.append(int(xs.min()))
        raw_x1s.append(int(xs.max()))
        raw_hs.append(int(ys.max() - ys.min() + 1))
        bb = largest_cc_bbox(mask)
        if bb is not None:
            y0, y1, x0, x1, cx = bb
            cc_hs.append(y1 - y0 + 1)
            cc_tops.append(y0)
            cc_bots.append(y1)
            cc_x0s.append(x0)
            cc_x1s.append(x1)
            cc_cxs.append(cx)

    if not cc_hs:
        return {"valid": False}

    ref_h = float(np.percentile(cc_hs, 25)) if action in P25_ACTIONS else float(np.median(cc_hs))
    ref_bot = float(np.percentile(cc_bots, 90)) if action in AIR_GROUND_ACTIONS else float(np.median(cc_bots))
    ref_top = float(np.median(cc_tops))
    ref_cx = float(np.median(cc_cxs))
    union_cc_x0 = min(cc_x0s)
    union_cc_x1 = max(cc_x1s)
    union_raw_x0 = min(raw_x0s)
    union_raw_x1 = max(raw_x1s)
    clipped = border_clipped_count(arr, cols)
    return {
        "valid": True,
        "ref_h": ref_h,
        "ref_bot": ref_bot,
        "ref_top": ref_top,
        "ref_cx": ref_cx,
        "union_cc_x0": union_cc_x0,
        "union_cc_x1": union_cc_x1,
        "union_raw_x0": union_raw_x0,
        "union_raw_x1": union_raw_x1,
        "min_h": min(cc_hs),
        "max_h": max(cc_hs),
        "clipped": clipped,
    }


def resize_premultiplied(img: Image.Image, new_w: int, new_h: int) -> Image.Image:
    """Premultiplied-alpha safe LANCZOS resize (eliminates dark fringes on edges)."""
    arr = np.asarray(img.convert("RGBA"), dtype=np.float32)
    a = arr[:, :, 3:4] / 255.0
    pm = np.empty_like(arr)
    pm[:, :, :3] = arr[:, :, :3] * a
    pm[:, :, 3:4] = arr[:, :, 3:4]

    # Resize premultiplied channels separately via float Pillow 'F' mode to avoid 8-bit quantization artifacts
    out_ch = []
    for c in range(4):
        ch_im = Image.fromarray(pm[:, :, c], mode="F").resize((new_w, new_h), Image.Resampling.LANCZOS)
        out_ch.append(np.asarray(ch_im, dtype=np.float32))
    out = np.stack(out_ch, axis=2)
    out_a = np.clip(out[:, :, 3], 0.0, 255.0)
    out_rgb = np.zeros((new_h, new_w, 3), dtype=np.float32)
    nz = out_a > 0.5
    inv_a = np.where(nz, 255.0 / np.maximum(out_a, 0.5), 0.0)
    out_rgb[:, :, 0] = np.clip(out[:, :, 0] * inv_a, 0.0, 255.0)
    out_rgb[:, :, 1] = np.clip(out[:, :, 1] * inv_a, 0.0, 255.0)
    out_rgb[:, :, 2] = np.clip(out[:, :, 2] * inv_a, 0.0, 255.0)
    out_rgb[~nz] = 0.0
    res = np.concatenate([out_rgb, out_a[:, :, None]], axis=2)
    return Image.fromarray(np.rint(res).astype(np.uint8), mode="RGBA")


def feather_border_alpha(cell: Image.Image) -> Image.Image:
    """Apply a smooth 4px border alpha fade ONLY on edges that actually have opaque pixels within 2px."""
    arr = np.array(cell, copy=True)
    alpha = arr[:, :, 3]
    h, w = alpha.shape
    fade = np.array([0.0, 0.30, 0.62, 0.85], dtype=np.float32)
    changed = False

    # Top edge
    if np.any(alpha[:2, :] > 25):
        for d, f in enumerate(fade):
            arr[d, :, 3] = np.rint(arr[d, :, 3].astype(np.float32) * f).astype(np.uint8)
        changed = True
    # Bottom edge
    if np.any(alpha[-2:, :] > 25):
        for d, f in enumerate(fade):
            arr[h - 1 - d, :, 3] = np.rint(arr[h - 1 - d, :, 3].astype(np.float32) * f).astype(np.uint8)
        changed = True
    # Left edge
    if np.any(alpha[:, :2] > 25):
        for d, f in enumerate(fade):
            arr[:, d, 3] = np.rint(arr[:, d, 3].astype(np.float32) * f).astype(np.uint8)
        changed = True
    # Right edge
    if np.any(alpha[:, -2:] > 25):
        for d, f in enumerate(fade):
            arr[:, w - 1 - d, 3] = np.rint(arr[:, w - 1 - d, 3].astype(np.float32) * f).astype(np.uint8)
        changed = True

    if not changed:
        return cell
    return Image.fromarray(arr, mode="RGBA")


def frame_laplacian_var(rgba_arr: np.ndarray) -> float:
    bg = np.full((rgba_arr.shape[0], rgba_arr.shape[1], 3), 255.0, dtype=np.float32)
    a = rgba_arr[:, :, 3:4].astype(np.float32) / 255.0
    rgb = rgba_arr[:, :, :3].astype(np.float32) * a + bg * (1.0 - a)
    gray = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    lap = 4.0 * gray[1:-1, 1:-1] - gray[:-2, 1:-1] - gray[2:, 1:-1] - gray[1:-1, :-2] - gray[1:-1, 2:]
    return float(lap.var())


def transform_cell(cell: Image.Image, scale: float, dx: int, dy: int, apply_sharpen: bool = False) -> Image.Image:
    nw = max(1, round(CELL * scale))
    nh = max(1, round(CELL * scale))
    if abs(scale - 1.0) > 1e-4:
        scaled = resize_premultiplied(cell, nw, nh)
    else:
        scaled = cell.copy()
    if apply_sharpen:
        rgb = scaled.convert("RGB").filter(ImageFilter.UnsharpMask(radius=0.6, percent=35, threshold=3))
        r, g, b = rgb.split()
        _, _, _, a = scaled.split()
        scaled = Image.merge("RGBA", (r, g, b, a))

    canvas = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    canvas.alpha_composite(scaled, (dx, dy)) if (0 <= dx and 0 <= dy and dx + nw <= CELL and dy + nh <= CELL) else None
    if not (0 <= dx and 0 <= dy and dx + nw <= CELL and dy + nh <= CELL):
        # Crop overlapping region cleanly (handles negative dx/dy or overflow)
        sx0 = max(0, -dx)
        sy0 = max(0, -dy)
        sx1 = min(nw, CELL - dx)
        sy1 = min(nh, CELL - dy)
        if sx1 > sx0 and sy1 > sy0:
            crop = scaled.crop((sx0, sy0, sx1, sy1))
            canvas.alpha_composite(crop, (max(0, dx), max(0, dy)))
    return feather_border_alpha(canvas)


def compute_placement(m: dict[str, Any], target_h: float, action: str, target_ground: int = GROUND_Y) -> tuple[float, int, int]:
    """Compute uniform (scale, dx, dy) in scaled-cell coordinates for pasting onto 160x160."""
    scale = target_h / max(1.0, m["ref_h"])
    dy = round(target_ground - m["ref_bot"] * scale)

    # Keep body top >= 2px when possible without lifting grounded feet too much
    scaled_top = m["ref_top"] * scale + dy
    if scaled_top < 2:
        dy += round(2 - scaled_top)

    # Horizontal centering: anchor character-core center X around 79.5
    desired_cx = 79.5
    dx = round(desired_cx - m["ref_cx"] * scale)

    # If the entire attached prop (e.g. easel / wheel / laptop) fits inside [3, 156], clamp dx to keep it unclipped!
    prop_left = m["union_cc_x0"] * scale
    prop_right = m["union_cc_x1"] * scale
    prop_w = prop_right - prop_left
    if prop_w <= 153:
        if prop_left + dx < 3:
            dx = round(3 - prop_left)
        if prop_right + dx > 156:
            dx = round(156 - prop_right)
    else:
        # Wide goal/fx scenes: keep character core comfortably inside [20, 140]
        eff_cx = m["ref_cx"] * scale + dx
        if eff_cx < 20:
            dx += round(20 - eff_cx)
        elif eff_cx > 140:
            dx -= round(eff_cx - 140)
        # Don't waste empty space on the left or right edge
        if prop_left + dx > 6 and prop_right + dx > 156:
            dx -= min(round(prop_left + dx - 6), round(prop_right + dx - 156))
        elif prop_right + dx < 153 and prop_left + dx < 3:
            dx += min(round(153 - (prop_right + dx)), round(3 - (prop_left + dx)))

    return scale, dx, dy


def parse_strip_rel(rel: str) -> tuple[str, str, str]:
    parts = rel.split("/")
    if len(parts) == 2:
        return "normal", parts[0], parts[1][:-5]
    return parts[0], parts[1], parts[2][:-5]


def maybe_load_old_strip(rel_from_repo: str, key: str, cur_im: Image.Image, cur_m: dict[str, Any], action: str) -> tuple[Image.Image, dict[str, Any], bool]:
    if key in REDRAWN_IN_3C or action in ("run", "spin"):
        return cur_im, cur_m, False
    p = subprocess.run(["git", "show", f"{_OLD_REF}:{rel_from_repo}"], capture_output=True)
    if p.returncode != 0:
        return cur_im, cur_m, False
    try:
        old_im = Image.open(io.BytesIO(p.stdout)).convert("RGBA")
    except Exception:
        return cur_im, cur_m, False
    if old_im.size != cur_im.size:
        return cur_im, cur_m, False
    old_arr = np.asarray(old_im)
    cols = old_arr.shape[1] // CELL
    old_m = measure_strip(old_arr, cols, action)
    if not old_m["valid"]:
        return cur_im, cur_m, False
    if old_m["ref_h"] > cur_m["ref_h"] + 3.0:
        return old_im, old_m, True
    return cur_im, cur_m, False


def save_strip_webp(im: Image.Image, out_path: Path) -> int:
    for q in (90, 95, 98):
        buf = io.BytesIO()
        im.save(buf, format="WEBP", quality=q, method=4)
        raw = buf.getvalue()
        if len(raw) >= 42_000:
            out_path.write_bytes(raw)
            return len(raw)
    buf = io.BytesIO()
    im.save(buf, format="WEBP", lossless=True, method=4)
    raw = buf.getvalue()
    out_path.write_bytes(raw)
    return len(raw)


def encode_webp_uri(im: Image.Image, quality: int = 90) -> str:
    buf = io.BytesIO()
    im.save(buf, format="WEBP", quality=quality, method=4)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/webp;base64,{b64}"


def decode_uri(uri: str) -> Image.Image:
    b64 = uri.split("base64,", 1)[1]
    return Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGBA")


def normalize_strips(apply_changes: bool) -> list[str]:
    issues: list[str] = []
    updated = 0
    restored = 0
    skipped = 0

    for sp in sorted(STRIPS_ROOT.rglob("*.webp")):
        rel_strips = sp.relative_to(STRIPS_ROOT).as_posix()
        rel_repo = sp.relative_to(REPO_ROOT).as_posix()
        key = rel_strips[:-5]
        outfit, persona, action = parse_strip_rel(rel_strips)
        target_h = target_height_for_strip(outfit, persona, action)

        im = Image.open(sp).convert("RGBA")
        arr = np.asarray(im)
        cols = arr.shape[1] // CELL
        m = measure_strip(arr, cols, action)
        if not m["valid"]:
            issues.append(f"strip {key}: empty/invalid")
            continue

        if not apply_changes:
            if action == "sleepy":
                if outfit == "normal" and persona in ("neon", "carbon", "helium", "hydrogen"):
                    lo, hi = 84.0, 92.0
                else:
                    lo, hi = 114.0, 123.0
            else:
                lo, hi = 126.0, 136.0
            if not (lo <= m["ref_h"] <= hi):
                issues.append(f"strip {key}: ref_h={m['ref_h']:.1f} outside [{lo:.0f}, {hi:.0f}]")
            if not (144.0 <= m["ref_bot"] <= 150.0):
                issues.append(f"strip {key}: ref_bot={m['ref_bot']:.1f} outside [144, 150]")
            if m["clipped"] >= 40:
                issues.append(f"strip {key}: border clipped {m['clipped']} px (>= 40)")
            continue

        src_im, src_m, did_restore = maybe_load_old_strip(rel_repo, key, im, m, action)
        if did_restore:
            restored += 1

        needs_work = (
            did_restore
            or abs(src_m["ref_h"] - target_h) > 1.5
            or abs(src_m["ref_bot"] - GROUND_Y) > 1.5
            or src_m["clipped"] >= 10
            or abs(src_m["ref_cx"] - 80.0) > 10.0
        )
        if not needs_work:
            skipped += 1
            continue

        scale, dx, dy = compute_placement(src_m, target_h, action, GROUND_Y)
        out_strip = Image.new("RGBA", (cols * CELL, CELL), (0, 0, 0, 0))
        for ci in range(cols):
            cell = src_im.crop((ci * CELL, 0, (ci + 1) * CELL, CELL))
            norm_cell = transform_cell(cell, scale, dx, dy, apply_sharpen=False)
            out_strip.paste(norm_cell, (ci * CELL, 0))

        # Check Laplacian sharpness on run/spin strips (must stay >= 900.0)
        if action in ("run", "spin"):
            f0 = np.asarray(out_strip)[:, :CELL, :]
            lap = frame_laplacian_var(f0)
            if lap < 940.0:
                out_strip = Image.new("RGBA", (cols * CELL, CELL), (0, 0, 0, 0))
                for ci in range(cols):
                    cell = src_im.crop((ci * CELL, 0, (ci + 1) * CELL, CELL))
                    norm_cell = transform_cell(cell, scale, dx, dy, apply_sharpen=True)
                    out_strip.paste(norm_cell, (ci * CELL, 0))

        save_strip_webp(out_strip, sp)
        updated += 1
        out_m = measure_strip(np.asarray(out_strip), cols, action)
        tag = "RESTORE" if did_restore else "NORM   "
        print(f"  {tag} {key:32s} h:{src_m['ref_h']:5.1f}->{out_m['ref_h']:5.1f} b:{src_m['ref_bot']:5.1f}->{out_m['ref_bot']:5.1f} cx:{out_m['ref_cx']:5.1f} clip:{out_m['clipped']} (s={scale:.3f} dx={dx:+d} dy={dy:+d})")

    if apply_changes:
        print(f"Strips summary: updated={updated} (restored_from_3c~1={restored}), skipped={skipped}")
    return issues


def normalize_single_image(im: Image.Image, target_h: float, pose_kind: str) -> tuple[Image.Image, bool, dict[str, Any]]:
    out = im
    changed_any = False
    first_m = None
    for _ in range(2):
        arr = np.asarray(out)
        m = measure_strip(arr, 1, pose_kind)
        if first_m is None:
            first_m = m
        if not m["valid"]:
            break
        target_ground = GROUND_Y
        if pose_kind == "jump":
            target_ground = min(GROUND_Y, max(132, round(m["ref_bot"])))
            needs_work = abs(m["ref_h"] - target_h) > 2.0 or m["clipped"] > 0 or m["ref_bot"] > GROUND_Y + 2
        else:
            needs_work = (
                abs(m["ref_h"] - target_h) > 2.0
                or abs(m["ref_bot"] - GROUND_Y) > 2.0
                or m["clipped"] > 0
            )
        if not needs_work:
            break
        scale, dx, dy = compute_placement(m, target_h, pose_kind, target_ground)
        out = transform_cell(out, scale, dx, dy, apply_sharpen=False)
        changed_any = True
    return out, changed_any, first_m or {"valid": False}


def normalize_festivals(apply_changes: bool) -> list[str]:
    issues: list[str] = []
    total_updated = 0
    for fid in FESTIVALS:
        js_path = FESTIVALS_ROOT / f"{fid}.js"
        raw = js_path.read_text(encoding="utf-8").strip()
        marker = f'["{fid}"]='
        idx = raw.find(marker)
        if idx < 0:
            issues.append(f"festival {fid}.js: could not find marker")
            continue
        data = json.loads(raw[idx + len(marker) :].rstrip(";"))
        dirty = False
        fid_updated = 0

        for pid in PERSONAS:
            pmap = data.get(pid, {})
            for k, uri in list(pmap.items()):
                if not isinstance(uri, str) or "base64," not in uri:
                    continue
                if k in ("idle_open", "idle_blink"):
                    if not apply_changes:
                        im = decode_uri(uri)
                        m = measure_strip(np.asarray(im), 1, "idle")
                        if not (125.0 <= m["ref_h"] <= 137.0):
                            issues.append(f"fest {fid}/{pid}/{k}: ref_h={m['ref_h']:.1f} outside [125, 137]")
                    continue

                if k == "goal":
                    goal_strip = STRIPS_ROOT / fid / pid / "goal.webp"
                    if apply_changes and goal_strip.is_file():
                        f0 = Image.open(goal_strip).convert("RGBA").crop((0, 0, CELL, CELL))
                        pmap[k] = encode_webp_uri(f0, quality=90)
                        dirty = True
                        fid_updated += 1
                        continue
                    im = decode_uri(uri)
                    m = measure_strip(np.asarray(im), 1, "goal")
                    if not (125.0 <= m["ref_h"] <= 137.0):
                        issues.append(f"fest {fid}/{pid}/goal: ref_h={m['ref_h']:.1f} outside [125, 137]")
                    continue

                target_h, pose_kind = target_height_for_fallback(fid, pid, k)
                im = decode_uri(uri)
                if im.size != (CELL, CELL):
                    continue

                if not apply_changes:
                    m = measure_strip(np.asarray(im), 1, pose_kind)
                    if pose_kind == "sitting":
                        lo, hi = 113.0, 124.0
                    elif pose_kind == "lying":
                        lo, hi = 83.0, 93.0
                    else:
                        lo, hi = 125.0, 137.0
                    if not (lo <= m["ref_h"] <= hi):
                        issues.append(f"fest {fid}/{pid}/{k}: ref_h={m['ref_h']:.1f} outside [{lo:.0f}, {hi:.0f}]")
                    if pose_kind != "jump" and not (143.0 <= m["ref_bot"] <= 151.0):
                        issues.append(f"fest {fid}/{pid}/{k}: ref_bot={m['ref_bot']:.1f} outside [143, 151]")
                    continue

                out_im, changed, _ = normalize_single_image(im, target_h, pose_kind)
                if changed:
                    pmap[k] = encode_webp_uri(out_im, quality=90)
                    dirty = True
                    fid_updated += 1

        if apply_changes and dirty:
            payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
            out_js = f'window.__HAJIMI_FESTIVAL_PACKS__=window.__HAJIMI_FESTIVAL_PACKS__||{{}};window.__HAJIMI_FESTIVAL_PACKS__["{fid}"]={payload};\n'
            js_path.write_text(out_js, encoding="utf-8")
            total_updated += fid_updated
            print(f"  FEST    {fid}.js: updated {fid_updated} sprites")

    if apply_changes:
        print(f"Festivals summary: updated={total_updated} sprites")
    return issues


def normalize_sprites_ts(apply_changes: bool) -> list[str]:
    issues: list[str] = []
    txt = SPRITES_TS.read_text(encoding="utf-8")
    lines = txt.splitlines(keepends=True)
    new_lines: list[str] = []
    cur_persona = "neon"
    updated = 0

    sec_re = re.compile(r'^\s+(neon|carbon|helium|hydrogen|opus|sonnet):\s*\{')
    img_re = re.compile(r'^(\s+([a-z0-9_]+):\s*")data:image/[^;]+;base64,([^"]+)(".*)$')

    for line in lines:
        ms = sec_re.match(line)
        if ms:
            cur_persona = ms.group(1)
            new_lines.append(line)
            continue
        mi = img_re.match(line.rstrip("\r\n"))
        if not mi:
            new_lines.append(line)
            continue
        prefix, key, b64, suffix = mi.groups()
        eol = line[len(line.rstrip("\r\n")) :]
        if key == "star_buddy":
            new_lines.append(line)
            continue
        im = Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGBA")
        if im.size != (CELL, CELL):
            new_lines.append(line)
            continue

        target_h, pose_kind = target_height_for_fallback("normal", cur_persona, key)
        if not apply_changes:
            m = measure_strip(np.asarray(im), 1, pose_kind)
            if pose_kind == "sitting":
                lo, hi = 113.0, 124.0
            elif pose_kind == "lying":
                lo, hi = 83.0, 93.0
            else:
                lo, hi = 125.0, 137.0
            if not (lo <= m["ref_h"] <= hi):
                issues.append(f"sprites.ts {cur_persona}/{key}: ref_h={m['ref_h']:.1f} outside [{lo:.0f}, {hi:.0f}]")
            if pose_kind != "jump" and not (143.0 <= m["ref_bot"] <= 151.0):
                issues.append(f"sprites.ts {cur_persona}/{key}: ref_bot={m['ref_bot']:.1f} outside [143, 151]")
            new_lines.append(line)
            continue

        out_im, changed, old_m = normalize_single_image(im, target_h, pose_kind)
        if changed:
            new_uri = encode_webp_uri(out_im, quality=90)
            new_lines.append(f"{prefix}{new_uri}{suffix}{eol}")
            updated += 1
            new_m = measure_strip(np.asarray(out_im), 1, pose_kind)
            print(f"  SPRITES {cur_persona:8s}/{key:10s} h:{old_m['ref_h']:5.1f}->{new_m['ref_h']:5.1f} b:{old_m['ref_bot']:5.1f}->{new_m['ref_bot']:5.1f}")
        else:
            new_lines.append(line)

    if apply_changes and updated > 0:
        SPRITES_TS.write_text("".join(new_lines), encoding="utf-8")
    if apply_changes:
        print(f"sprites.generated.ts summary: updated={updated} sprites")
    return issues


def main() -> int:
    ap = argparse.ArgumentParser(description="Normalize pet animation sizes & baselines")
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument("--apply", action="store_true", help="Normalize strips, festivals/*.js, and sprites.generated.ts")
    mode.add_argument("--check", action="store_true", help="Verify size, baseline, and border-clip invariants")
    args = ap.parse_args()

    if args.apply:
        print("=== Normalizing 360 WebP strips ===")
        normalize_strips(apply_changes=True)
        print("\n=== Normalizing 5 festival fallback packs ===")
        normalize_festivals(apply_changes=True)
        print("\n=== Normalizing ui-src/src/sprites.generated.ts ===")
        normalize_sprites_ts(apply_changes=True)
        return 0

    issues = []
    issues.extend(normalize_strips(apply_changes=False))
    issues.extend(normalize_festivals(apply_changes=False))
    issues.extend(normalize_sprites_ts(apply_changes=False))
    if issues:
        print(f"SIZE CHECK FAILED ({len(issues)} issues):")
        for item in issues[:80]:
            print(f"  - {item}")
        if len(issues) > 80:
            print(f"  ... and {len(issues) - 80} more")
        return 1
    print("SIZE CHECK OK: all 360 strips, 5 festival packs, and sprites.generated.ts match canonical sizes & baselines.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
