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
import os
import re
import subprocess
import sys
from concurrent.futures import Executor, ProcessPoolExecutor, ThreadPoolExecutor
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

# Strips that were intentionally redrawn/proportion-unified (never restore from 3c0223c~1)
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
    # Chibi head-to-body proportion unification across festival think, Mid-Autumn & Spring Neon
    "midautumn/neon/think",
    "midautumn/helium/think",
    "midautumn/hydrogen/think",
    "midautumn/carbon/think",
    "commander/neon/think",
    "commander/carbon/think",
    "commander/helium/think",
    "commander/hydrogen/think",
    "commander/sonnet/think",
    "christmas/neon/think",
    "christmas/carbon/think",
    "christmas/helium/think",
    "christmas/hydrogen/think",
    "christmas/sonnet/think",
    "spring/neon/think",
    "spring/carbon/think",
    "spring/helium/think",
    "spring/hydrogen/think",
    "spring/sonnet/think",
    "halloween/neon/think",
    "halloween/carbon/think",
    "halloween/helium/think",
    "halloween/hydrogen/think",
    "halloween/sonnet/think",
    "midautumn/neon/bg",
    "midautumn/neon/coding",
    "midautumn/neon/compact",
    "midautumn/neon/draw",
    "midautumn/neon/goal",
    "midautumn/neon/read",
    "midautumn/neon/sew",
    "midautumn/helium/bg",
    "midautumn/helium/coding",
    "midautumn/helium/compact",
    "midautumn/helium/draw",
    "midautumn/helium/read",
    "midautumn/hydrogen/bg",
    "midautumn/hydrogen/coding",
    "midautumn/hydrogen/compact",
    "midautumn/hydrogen/draw",
    "midautumn/hydrogen/goal",
    "midautumn/hydrogen/read",
    "midautumn/hydrogen/sew",
    "spring/neon/bg",
    "spring/neon/coding",
    "spring/neon/compact",
    "spring/neon/draw",
    "spring/neon/read",
    "spring/neon/sew",
    "neon/compact",
    "carbon/compact",
    "helium/compact",
    "hydrogen/compact",
    "commander/neon/compact",
    "halloween/neon/compact",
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


def _median_from_col_counts(col_counts: np.ndarray, x_offset: int) -> float:
    """Exact median of integer X coordinates given per-column counts starting at x_offset."""
    cs = np.cumsum(col_counts)
    total = int(cs[-1])
    mid = total >> 1
    if total & 1:
        return float(x_offset + int(np.searchsorted(cs, mid, side="right")))
    a = int(np.searchsorted(cs, mid - 1, side="right"))
    b = int(np.searchsorted(cs, mid, side="right"))
    return float(x_offset) + 0.5 * (a + b)


def largest_cc_bbox(alpha_mask: np.ndarray) -> tuple[int, int, int, int, float] | None:
    """Find bbox (y0, y1, x0, x1) and core-body weighted center X of the largest 8-CC."""
    h, w = alpha_mask.shape
    m = alpha_mask[::2, ::2]
    if not m.any():
        return None
    sh, sw = m.shape

    # Extract all horizontal runs in one vectorized pass (row-major sorted, alternating start/end)
    padded_m = np.zeros((sh, sw + 2), dtype=bool)
    padded_m[:, 1:-1] = m
    ey, ex_all = np.nonzero(padded_m[:, 1:] != padded_m[:, :-1])
    if len(ey) == 0:
        return None
    sy = ey[0::2]
    sx = ex_all[0::2]
    ex = ex_all[1::2]
    n = len(sy)

    sy_l = sy.tolist()
    sx_l = sx.tolist()
    ex_l = ex.tolist()
    size = (ex - sx).tolist()
    total_px = sum(size)
    parent = list(range(n))

    # Two-pointer 8-connected union-find across adjacent rows.
    # Always attach the larger root index to the smaller root index so every
    # component's root is its lexicographically first run (matches row-major BFS tie-breaking).
    row_start = 0
    prev_y = -2
    prev_start = 0
    prev_end = 0
    while row_start < n:
        cur_y = sy_l[row_start]
        row_end = row_start + 1
        while row_end < n and sy_l[row_end] == cur_y:
            row_end += 1

        if cur_y == prev_y + 1:
            i = prev_start
            j = row_start
            while i < prev_end and j < row_end:
                if ex_l[i] < sx_l[j]:
                    i += 1
                elif ex_l[j] < sx_l[i]:
                    j += 1
                else:
                    ra = i
                    while parent[ra] != ra:
                        parent[ra] = parent[parent[ra]]
                        ra = parent[ra]
                    rb = j
                    while parent[rb] != rb:
                        parent[rb] = parent[parent[rb]]
                        rb = parent[rb]
                    if ra != rb:
                        if ra < rb:
                            parent[rb] = ra
                            size[ra] += size[rb]
                        else:
                            parent[ra] = rb
                            size[rb] += size[ra]
                    if ex_l[i] < ex_l[j]:
                        i += 1
                    elif ex_l[j] < ex_l[i]:
                        j += 1
                    else:
                        i += 1
                        j += 1

        prev_y = cur_y
        prev_start = row_start
        prev_end = row_end
        row_start = row_end

    best_size = 0
    best_root = -1
    for r in range(n):
        if parent[r] == r and size[r] > best_size:
            best_size = size[r]
            best_root = r

    if best_size == 0:
        return None

    # Build coarse mask of largest CC (fast-path when entire mask is one component)
    if best_size == total_px:
        comp_coarse = m
    else:
        comp_coarse = np.zeros((sh, sw), dtype=bool)
        for k in range(n):
            rk = k
            while parent[rk] != rk:
                rk = parent[rk]
            if rk == best_root:
                comp_coarse[sy_l[k], sx_l[k] : ex_l[k]] = True

    # Upscale 2x directly into 1px-padded buffer and apply 4-neighbor dilation to catch odd edge pixels
    padded = np.zeros((sh * 2 + 2, sw * 2 + 2), dtype=bool)
    padded[1:-1:2, 1:-1:2] = comp_coarse
    padded[1:-1:2, 2:-1:2] = comp_coarse
    padded[2:-1:2, 1:-1:2] = comp_coarse
    padded[2:-1:2, 2:-1:2] = comp_coarse
    dil = padded[1:-1, 1:-1].copy()
    dil |= padded[:-2, 1:-1]
    dil |= padded[2:, 1:-1]
    dil |= padded[1:-1, :-2]
    dil |= padded[1:-1, 2:]
    refined = dil[:h, :w]
    refined &= alpha_mask

    row_any = refined.any(axis=1)
    if not row_any.any():
        py, px = np.nonzero(comp_coarse)
        rys, rxs = py * 2, px * 2
        y0, y1 = int(rys.min()), int(rys.max())
        x0, x1 = int(rxs.min()), int(rxs.max())
        cut_y = y0 + max(1, int((y1 - y0 + 1) * 0.60))
        core_xs = rxs[rys <= cut_y]
        cx = float(np.median(core_xs)) if len(core_xs) > 0 else float(np.median(rxs))
        return y0, y1, x0, x1, cx

    y0 = int(np.argmax(row_any))
    y1 = h - 1 - int(np.argmax(row_any[::-1]))
    sub_all = refined[y0 : y1 + 1]
    col_any = sub_all.any(axis=0)
    x0 = int(np.argmax(col_any))
    x1 = w - 1 - int(np.argmax(col_any[::-1]))

    # Character-core center X (exact weighted median X in top 60% of the CC = head + torso)
    cut_y = y0 + max(1, int((y1 - y0 + 1) * 0.60))
    core_counts = refined[y0 : min(h, cut_y + 1), x0 : x1 + 1].sum(axis=0)
    if int(core_counts.sum()) > 0:
        cx = _median_from_col_counts(core_counts, x0)
    else:
        cx = _median_from_col_counts(sub_all[:, x0 : x1 + 1].sum(axis=0), x0)
    return y0, y1, x0, x1, cx


def border_clipped_count(arr: np.ndarray, cols: int, thresh: int = 30) -> int:
    h = arr.shape[0]
    alpha = arr[:, : cols * h, 3] > thresh
    cells = alpha.reshape(h, cols, h)
    return int(
        cells[0, :, :].sum()
        + cells[-1, :, :].sum()
        + cells[:, :, 0].sum()
        + cells[:, :, -1].sum()
    )


def measure_strip(arr: np.ndarray, cols: int, action: str) -> dict[str, Any]:
    h = arr.shape[0]
    cc_hs, cc_bots, cc_tops, cc_cxs = [], [], [], []
    cc_x0s, cc_x1s, raw_x0s, raw_x1s = [], [], [], []
    mask_all = arr[:, : cols * h, 3] > 25
    for i in range(cols):
        mask = mask_all[:, i * h : (i + 1) * h]
        col_any = mask.any(axis=0)
        if not col_any.any():
            continue
        raw_x0s.append(int(np.argmax(col_any)))
        raw_x1s.append(h - 1 - int(np.argmax(col_any[::-1])))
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


_FEATHER_FADE = np.array([0.0, 0.30, 0.62, 0.85], dtype=np.float32)
_FEATHER_FADE_REV = _FEATHER_FADE[::-1]


def feather_border_alpha(cell: Image.Image) -> Image.Image:
    """Apply a smooth 4px border alpha fade ONLY on edges that actually have opaque pixels within 2px."""
    arr_ro = np.asarray(cell)
    alpha_ro = arr_ro[:, :, 3]
    need_top = bool(np.any(alpha_ro[:2, :] > 25))
    need_bot = bool(np.any(alpha_ro[-2:, :] > 25))
    need_left = bool(np.any(alpha_ro[:, :2] > 25))
    need_right = bool(np.any(alpha_ro[:, -2:] > 25))
    if not (need_top or need_bot or need_left or need_right):
        return cell

    arr = arr_ro.copy()
    h, w = alpha_ro.shape
    if need_top:
        arr[:4, :, 3] = np.rint(arr[:4, :, 3].astype(np.float32) * _FEATHER_FADE[:, None]).astype(np.uint8)
    if need_bot:
        arr[h - 4 :, :, 3] = np.rint(arr[h - 4 :, :, 3].astype(np.float32) * _FEATHER_FADE_REV[:, None]).astype(np.uint8)
    if need_left:
        arr[:, :4, 3] = np.rint(arr[:, :4, 3].astype(np.float32) * _FEATHER_FADE[None, :]).astype(np.uint8)
    if need_right:
        arr[:, w - 4 :, 3] = np.rint(arr[:, w - 4 :, 3].astype(np.float32) * _FEATHER_FADE_REV[None, :]).astype(np.uint8)
    return Image.fromarray(arr, mode="RGBA")


def frame_laplacian_var(rgba_arr: np.ndarray) -> float:
    a = rgba_arr[:, :, 3:4].astype(np.float32) * (1.0 / 255.0)
    rgb = rgba_arr[:, :, :3].astype(np.float32) * a + 255.0 * (1.0 - a)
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
    if 0 <= dx and 0 <= dy and dx + nw <= CELL and dy + nh <= CELL:
        canvas.alpha_composite(scaled, (dx, dy))
    else:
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


class _GitBatchReader:
    """Single persistent `git cat-file --batch` reader to avoid 300+ `git show` subprocesses."""

    def __init__(self, ref: str) -> None:
        self._ref = ref
        self._proc: subprocess.Popen[bytes] | None = None
        probe = subprocess.run(["git", "rev-parse", "--verify", "--quiet", ref], cwd=REPO_ROOT, capture_output=True)
        if probe.returncode == 0:
            self._proc = subprocess.Popen(
                ["git", "cat-file", "--batch"],
                cwd=REPO_ROOT,
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
            )

    def read_blob(self, rel_from_repo: str) -> bytes | None:
        if self._proc is None or self._proc.stdin is None or self._proc.stdout is None:
            return None
        try:
            self._proc.stdin.write(f"{self._ref}:{rel_from_repo}\n".encode("utf-8"))
            self._proc.stdin.flush()
            header = self._proc.stdout.readline()
            if not header:
                return None
            parts = header.decode("utf-8", errors="replace").strip().split()
            if len(parts) < 3 or parts[1] == "missing":
                return None
            size = int(parts[2])
            data = self._proc.stdout.read(size)
            self._proc.stdout.read(1)  # trailing newline
            return data if len(data) == size else None
        except Exception:
            return None

    def close(self) -> None:
        if self._proc is not None:
            try:
                if self._proc.stdin:
                    self._proc.stdin.close()
                self._proc.wait(timeout=3)
            except Exception:
                self._proc.kill()
            self._proc = None


def maybe_load_old_strip(
    rel_from_repo: str,
    key: str,
    cur_im: Image.Image,
    cur_m: dict[str, Any],
    action: str,
    git_reader: _GitBatchReader | None = None,
) -> tuple[Image.Image, dict[str, Any], bool]:
    if key in REDRAWN_IN_3C or action in ("run", "spin"):
        return cur_im, cur_m, False
    if git_reader is not None:
        raw = git_reader.read_blob(rel_from_repo)
        if raw is None:
            return cur_im, cur_m, False
    else:
        p = subprocess.run(["git", "show", f"{_OLD_REF}:{rel_from_repo}"], capture_output=True)
        if p.returncode != 0:
            return cur_im, cur_m, False
        raw = p.stdout
    try:
        old_im = Image.open(io.BytesIO(raw)).convert("RGBA")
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
    im = Image.open(io.BytesIO(base64.b64decode(b64)))
    return im if im.mode == "RGBA" else im.convert("RGBA")


def _check_one_strip(sp: Path) -> list[str]:
    rel_strips = sp.relative_to(STRIPS_ROOT).as_posix()
    key = rel_strips[:-5]
    outfit, persona, action = parse_strip_rel(rel_strips)
    with Image.open(sp) as opened:
        im = opened if opened.mode == "RGBA" else opened.convert("RGBA")
        arr = np.asarray(im)
    cols = arr.shape[1] // CELL
    m = measure_strip(arr, cols, action)
    if not m["valid"]:
        return [f"strip {key}: empty/invalid"]
    issues: list[str] = []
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
    return issues


def normalize_strips(apply_changes: bool, pool: ProcessPoolExecutor | None = None) -> list[str]:
    strip_paths = sorted(STRIPS_ROOT.rglob("*.webp"))
    if not apply_changes:
        issues: list[str] = []
        if pool is not None:
            for item_issues in pool.map(_check_one_strip, strip_paths, chunksize=12):
                if item_issues:
                    issues.extend(item_issues)
        else:
            workers = os.cpu_count() or 4
            with ProcessPoolExecutor(max_workers=workers) as own_pool:
                for item_issues in own_pool.map(_check_one_strip, strip_paths, chunksize=12):
                    if item_issues:
                        issues.extend(item_issues)
        return issues

    issues = []
    updated = 0
    restored = 0
    skipped = 0
    git_reader = _GitBatchReader(_OLD_REF)
    try:
        for sp in strip_paths:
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

            src_im, src_m, did_restore = maybe_load_old_strip(rel_repo, key, im, m, action, git_reader=git_reader)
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

            # Check frame 0 Laplacian sharpness first on run/spin strips to avoid transforming all frames twice
            apply_sharpen = False
            f0_cell = src_im.crop((0, 0, CELL, CELL))
            norm_f0 = transform_cell(f0_cell, scale, dx, dy, apply_sharpen=False)
            if action in ("run", "spin") and frame_laplacian_var(np.asarray(norm_f0)) < 940.0:
                apply_sharpen = True
                norm_f0 = transform_cell(f0_cell, scale, dx, dy, apply_sharpen=True)
            out_strip.paste(norm_f0, (0, 0))
            for ci in range(1, cols):
                cell = src_im.crop((ci * CELL, 0, (ci + 1) * CELL, CELL))
                norm_cell = transform_cell(cell, scale, dx, dy, apply_sharpen=apply_sharpen)
                out_strip.paste(norm_cell, (ci * CELL, 0))

            save_strip_webp(out_strip, sp)
            updated += 1
            out_m = measure_strip(np.asarray(out_strip), cols, action)
            tag = "RESTORE" if did_restore else "NORM   "
            print(f"  {tag} {key:32s} h:{src_m['ref_h']:5.1f}->{out_m['ref_h']:5.1f} b:{src_m['ref_bot']:5.1f}->{out_m['ref_bot']:5.1f} cx:{out_m['ref_cx']:5.1f} clip:{out_m['clipped']} (s={scale:.3f} dx={dx:+d} dy={dy:+d})")
    finally:
        git_reader.close()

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


def _check_one_festival(fid: str) -> list[str]:
    issues: list[str] = []
    js_path = FESTIVALS_ROOT / f"{fid}.js"
    raw = js_path.read_text(encoding="utf-8").strip()
    marker = f'["{fid}"]='
    idx = raw.find(marker)
    if idx < 0:
        return [f"festival {fid}.js: could not find marker"]
    data = json.loads(raw[idx + len(marker) :].rstrip(";"))
    for pid in PERSONAS:
        pmap = data.get(pid, {})
        for k, uri in pmap.items():
            if not isinstance(uri, str) or "base64," not in uri:
                continue
            if k in ("idle_open", "idle_blink"):
                im = decode_uri(uri)
                m = measure_strip(np.asarray(im), 1, "idle")
                if not (125.0 <= m["ref_h"] <= 137.0):
                    issues.append(f"fest {fid}/{pid}/{k}: ref_h={m['ref_h']:.1f} outside [125, 137]")
                continue
            if k == "goal":
                im = decode_uri(uri)
                m = measure_strip(np.asarray(im), 1, "goal")
                if not (125.0 <= m["ref_h"] <= 137.0):
                    issues.append(f"fest {fid}/{pid}/goal: ref_h={m['ref_h']:.1f} outside [125, 137]")
                continue
            _, pose_kind = target_height_for_fallback(fid, pid, k)
            im = decode_uri(uri)
            if im.size != (CELL, CELL):
                continue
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
    return issues


def normalize_festivals(apply_changes: bool, pool: ProcessPoolExecutor | None = None) -> list[str]:
    if not apply_changes:
        issues: list[str] = []
        if pool is not None:
            for item_issues in pool.map(_check_one_festival, FESTIVALS):
                if item_issues:
                    issues.extend(item_issues)
        else:
            workers = min(len(FESTIVALS), os.cpu_count() or 4)
            with ProcessPoolExecutor(max_workers=workers) as own_pool:
                for item_issues in own_pool.map(_check_one_festival, FESTIVALS):
                    if item_issues:
                        issues.extend(item_issues)
        return issues

    issues = []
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
                    continue

                if k == "goal":
                    goal_strip = STRIPS_ROOT / fid / pid / "goal.webp"
                    if goal_strip.is_file():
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

                out_im, changed, _ = normalize_single_image(im, target_h, pose_kind)
                if changed:
                    pmap[k] = encode_webp_uri(out_im, quality=90)
                    dirty = True
                    fid_updated += 1

        if dirty:
            payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
            out_js = f'window.__HAJIMI_FESTIVAL_PACKS__=window.__HAJIMI_FESTIVAL_PACKS__||{{}};window.__HAJIMI_FESTIVAL_PACKS__["{fid}"]={payload};\n'
            js_path.write_text(out_js, encoding="utf-8")
            total_updated += fid_updated
            print(f"  FEST    {fid}.js: updated {fid_updated} sprites")

    print(f"Festivals summary: updated={total_updated} sprites")
    return issues


def _check_one_sprite_ts_item(item: tuple[str, str, str]) -> list[str]:
    cur_persona, key, b64 = item
    im = Image.open(io.BytesIO(base64.b64decode(b64)))
    if im.mode != "RGBA":
        im = im.convert("RGBA")
    if im.size != (CELL, CELL):
        return []
    _, pose_kind = target_height_for_fallback("normal", cur_persona, key)
    m = measure_strip(np.asarray(im), 1, pose_kind)
    if pose_kind == "sitting":
        lo, hi = 113.0, 124.0
    elif pose_kind == "lying":
        lo, hi = 83.0, 93.0
    else:
        lo, hi = 125.0, 137.0
    issues: list[str] = []
    if not (lo <= m["ref_h"] <= hi):
        issues.append(f"sprites.ts {cur_persona}/{key}: ref_h={m['ref_h']:.1f} outside [{lo:.0f}, {hi:.0f}]")
    if pose_kind != "jump" and not (143.0 <= m["ref_bot"] <= 151.0):
        issues.append(f"sprites.ts {cur_persona}/{key}: ref_bot={m['ref_bot']:.1f} outside [143, 151]")
    return issues


def normalize_sprites_ts(apply_changes: bool, pool: ProcessPoolExecutor | None = None) -> list[str]:
    issues: list[str] = []
    txt = SPRITES_TS.read_text(encoding="utf-8")
    lines = txt.splitlines(keepends=True)
    cur_persona = "neon"

    sec_re = re.compile(r'^\s+(neon|carbon|helium|hydrogen|opus|sonnet):\s*\{')
    img_re = re.compile(r'^(\s+([a-z0-9_]+):\s*")data:image/[^;]+;base64,([^"]+)(".*)$')

    if not apply_changes:
        items: list[tuple[str, str, str]] = []
        for line in lines:
            ms = sec_re.match(line)
            if ms:
                cur_persona = ms.group(1)
                continue
            mi = img_re.match(line.rstrip("\r\n"))
            if not mi:
                continue
            _, key, b64, _ = mi.groups()
            if key == "star_buddy":
                continue
            items.append((cur_persona, key, b64))
        if pool is not None:
            for item_issues in pool.map(_check_one_sprite_ts_item, items, chunksize=8):
                if item_issues:
                    issues.extend(item_issues)
        else:
            workers = os.cpu_count() or 4
            with ProcessPoolExecutor(max_workers=workers) as own_pool:
                for item_issues in own_pool.map(_check_one_sprite_ts_item, items, chunksize=8):
                    if item_issues:
                        issues.extend(item_issues)
        return issues

    new_lines: list[str] = []
    updated = 0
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
        out_im, changed, old_m = normalize_single_image(im, target_h, pose_kind)
        if changed:
            new_uri = encode_webp_uri(out_im, quality=90)
            new_lines.append(f"{prefix}{new_uri}{suffix}{eol}")
            updated += 1
            new_m = measure_strip(np.asarray(out_im), 1, pose_kind)
            print(f"  SPRITES {cur_persona:8s}/{key:10s} h:{old_m['ref_h']:5.1f}->{new_m['ref_h']:5.1f} b:{old_m['ref_bot']:5.1f}->{new_m['ref_bot']:5.1f}")
        else:
            new_lines.append(line)

    if updated > 0:
        SPRITES_TS.write_text("".join(new_lines), encoding="utf-8")
    print(f"sprites.generated.ts summary: updated={updated} sprites")
    return issues


def _check_strip_batch(paths: list[Path]) -> list[str]:
    out: list[str] = []
    for sp in paths:
        out.extend(_check_one_strip(sp))
    return out


def _check_sprites_ts_batch(items: list[tuple[str, str, str]]) -> list[str]:
    out: list[str] = []
    for item in items:
        out.extend(_check_one_sprite_ts_item(item))
    return out


def _collect_sprite_ts_items() -> list[tuple[str, str, str]]:
    txt = SPRITES_TS.read_text(encoding="utf-8")
    cur_persona = "neon"
    sec_re = re.compile(r'^\s+(neon|carbon|helium|hydrogen|opus|sonnet):\s*\{')
    img_re = re.compile(r'^(\s+([a-z0-9_]+):\s*")data:image/[^;]+;base64,([^"]+)(".*)$')
    items: list[tuple[str, str, str]] = []
    for line in txt.splitlines():
        ms = sec_re.match(line)
        if ms:
            cur_persona = ms.group(1)
            continue
        mi = img_re.match(line)
        if not mi:
            continue
        _, key, b64, _ = mi.groups()
        if key == "star_buddy":
            continue
        items.append((cur_persona, key, b64))
    return items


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

    strip_paths = sorted(STRIPS_ROOT.rglob("*.webp"))
    sprite_items = _collect_sprite_ts_items()
    strip_chunks = [strip_paths[i : i + 10] for i in range(0, len(strip_paths), 10)]
    sprite_chunks = [sprite_items[i : i + 12] for i in range(0, len(sprite_items), 12)]

    issues: list[str] = []
    workers = os.cpu_count() or 4
    pool: Executor
    try:
        pool = ProcessPoolExecutor(max_workers=workers)
    except PermissionError:
        pool = ThreadPoolExecutor(max_workers=workers)
    with pool:
        # Submit heaviest per-item tasks (festivals) first so all workers stay balanced until the end
        fut_fests = [pool.submit(_check_one_festival, fid) for fid in FESTIVALS]
        fut_strips = [pool.submit(_check_strip_batch, ch) for ch in strip_chunks]
        fut_sprites = [pool.submit(_check_sprites_ts_batch, ch) for ch in sprite_chunks]

        for fut in fut_strips:
            issues.extend(fut.result())
        for fut in fut_fests:
            issues.extend(fut.result())
        for fut in fut_sprites:
            issues.extend(fut.result())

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
