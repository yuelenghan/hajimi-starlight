#!/usr/bin/env python3
"""Build and verify README preview GIFs (`docs/previews/*.gif`) deterministically.

Modes:
  python3 scripts/build_readme_previews.py            # incremental sync (rebuilds missing/stale GIFs)
  python3 scripts/build_readme_previews.py --force    # rebuild all 23 GIFs and manifest
  python3 scripts/build_readme_previews.py --if-pil   # incremental sync when Pillow is available, else no-op exit 0
  python3 scripts/build_readme_previews.py --check    # zero-dependency freshness & README link check (exit 1 if stale)
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import io
import json
import math
import os
import re
import sys
from concurrent.futures import Executor, ProcessPoolExecutor, ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
PREVIEWS_DIR = REPO_ROOT / "docs" / "previews"
MANIFEST_PATH = PREVIEWS_DIR / ".manifest.json"
GENERATOR_VERSION = "3"
README_FILES = ("README.md", "README.zh-CN.md")

PREVIEW_SPECS: dict[str, dict[str, Any]] = {
    # 6 Cast GIFs
    "cast-neon.gif": {"kind": "strip", "sources": ["assets/pet/strips/neon/idle.webp"], "dur_ms": 70},
    "cast-carbon.gif": {"kind": "strip", "sources": ["assets/pet/strips/carbon/idle.webp"], "dur_ms": 70},
    "cast-helium.gif": {"kind": "strip", "sources": ["assets/pet/strips/helium/idle.webp"], "dur_ms": 60},
    "cast-hydrogen.gif": {"kind": "strip", "sources": ["assets/pet/strips/hydrogen/idle.webp"], "dur_ms": 60},
    "cast-opus.gif": {"kind": "strip", "sources": ["assets/pet/strips/opus/idle.webp"], "dur_ms": 80},
    "cast-sonnet.gif": {"kind": "strip", "sources": ["assets/pet/strips/sonnet/idle.webp"], "dur_ms": 70},
    # 11 Strip Action GIFs
    "action-coding.gif": {"kind": "strip", "sources": ["assets/pet/strips/helium/coding.webp"], "dur_ms": 50},
    "action-read.gif": {"kind": "strip", "sources": ["assets/pet/strips/neon/read.webp"], "dur_ms": 70},
    "action-sew.gif": {"kind": "strip", "sources": ["assets/pet/strips/hydrogen/sew.webp"], "dur_ms": 50},
    "action-think.gif": {"kind": "strip", "sources": ["assets/pet/strips/carbon/think.webp"], "dur_ms": 80},
    "action-draw.gif": {"kind": "strip", "sources": ["assets/pet/strips/neon/draw.webp"], "dur_ms": 70},
    "action-summon.gif": {"kind": "strip", "sources": ["assets/pet/strips/hydrogen/summon.webp"], "dur_ms": 60},
    "action-compact.gif": {"kind": "strip", "sources": ["assets/pet/strips/neon/compact.webp"], "dur_ms": 70},
    "action-bg.gif": {"kind": "strip", "sources": ["assets/pet/strips/helium/bg.webp"], "dur_ms": 60},
    "action-goal.gif": {"kind": "strip", "sources": ["assets/pet/strips/neon/goal.webp"], "dur_ms": 60},
    "action-celebrate.gif": {"kind": "strip", "sources": ["assets/pet/strips/helium/celebrate.webp"], "dur_ms": 60},
    "action-sonnet-coding.gif": {"kind": "strip", "sources": ["assets/pet/strips/sonnet/coding.webp"], "dur_ms": 60},
    # 5 Outfit GIFs
    "outfit-commander.gif": {"kind": "strip", "sources": ["assets/pet/strips/commander/neon/sew.webp"], "dur_ms": 70},
    "outfit-christmas.gif": {"kind": "strip", "sources": ["assets/pet/strips/christmas/carbon/bg.webp"], "dur_ms": 70},
    "outfit-spring.gif": {"kind": "strip", "sources": ["assets/pet/strips/spring/helium/sew.webp"], "dur_ms": 60},
    "outfit-midautumn.gif": {"kind": "strip", "sources": ["assets/pet/strips/midautumn/opus/sew.webp"], "dur_ms": 70},
    "outfit-halloween.gif": {"kind": "strip", "sources": ["assets/pet/strips/halloween/sonnet/draw.webp"], "dur_ms": 70},
    # 1 Procedural Transformation GIF (Daily Neon -> Star Commander Carbon)
    "action-spin.gif": {
        "kind": "handoff",
        "sources": [
            "ui-src/src/handoffFx.ts",
            "assets/pet/strips/neon/spin.webp",
            "assets/pet/strips/carbon/spin.webp",
            "assets/pet/festivals/commander.js",
        ],
        "dur_ms": 50,
    },
}

# Curated sequences mirroring ui-src/src/handoffFx.ts
SPIN_CURATED: dict[str, tuple[int, list[tuple[int, int]]]] = {
    "neon": (
        9,
        [(0,0),(4,0),(5,0),(6,0),(7,0),(8,0),(9,0),(10,0),(11,0),(12,0),(13,0),(14,0),(15,0),(9,1),(8,1),(7,1),(6,1),(5,1),(0,0)],
    ),
    "carbon": (
        8,
        [(0,0),(4,0),(5,0),(6,0),(7,0),(8,0),(9,0),(10,0),(11,0),(12,0),(10,1),(9,1),(8,1),(7,1),(6,1),(5,1),(0,0)],
    ),
}

PALETTES: dict[str, tuple[str, str, str, str]] = {
    "neon": ("#8B7CFF", "#60A5FA", "#E0E7FF", "#FDE68A"),
    "carbon": ("#F6C177", "#FDE68A", "#F472B6", "#C4B5FD"),
}

NON_DAILY_SPIN_SCALE = 1.0


def _sha256_file(path: Path, cache: dict[Path, str] | None = None) -> str:
    if cache is not None and path in cache:
        return cache[path]
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    digest = h.hexdigest()
    if cache is not None:
        cache[path] = digest
    return digest


def compute_entry_hash(spec: dict[str, Any], _hash_cache: dict[Path, str] | None = None) -> str:
    payload: dict[str, Any] = {
        "version": GENERATOR_VERSION,
        "kind": spec["kind"],
        "dur_ms": spec["dur_ms"],
        "sources": {},
    }
    for rel in spec["sources"]:
        fp = REPO_ROOT / rel
        if not fp.is_file():
            raise FileNotFoundError(f"Missing source asset: {rel}")
        payload["sources"][rel] = _sha256_file(fp, _hash_cache)
    blob = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(blob).hexdigest()


def load_manifest() -> dict[str, Any]:
    if not MANIFEST_PATH.is_file():
        return {"version": GENERATOR_VERSION, "previews": {}}
    try:
        data = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        if isinstance(data, dict) and isinstance(data.get("previews"), dict):
            return data
    except Exception:
        pass
    return {"version": GENERATOR_VERSION, "previews": {}}


def readme_referenced_gifs() -> set[str]:
    refs: set[str] = set()
    pattern = re.compile(r"docs/previews/([a-zA-Z0-9._-]+\.gif)")
    for name in README_FILES:
        rp = REPO_ROOT / name
        if rp.is_file():
            refs.update(pattern.findall(rp.read_text(encoding="utf-8")))
    return refs


def run_check() -> int:
    issues: list[str] = []
    refs = readme_referenced_gifs()
    for gif in sorted(refs):
        if gif not in PREVIEW_SPECS:
            issues.append(f"README references undeclared preview GIF: {gif}")
        if not (PREVIEWS_DIR / gif).is_file():
            issues.append(f"Missing README preview GIF on disk: docs/previews/{gif}")

    manifest = load_manifest()
    if str(manifest.get("version")) != GENERATOR_VERSION:
        issues.append(
            f"Manifest version mismatch: got {manifest.get('version')!r}, expected {GENERATOR_VERSION!r}"
        )
    recorded = manifest.get("previews", {})
    hash_cache: dict[Path, str] = {}

    for gif, spec in sorted(PREVIEW_SPECS.items()):
        out_path = PREVIEWS_DIR / gif
        if not out_path.is_file():
            issues.append(f"Missing generated preview: docs/previews/{gif}")
            continue
        try:
            expected_hash = compute_entry_hash(spec, hash_cache)
        except FileNotFoundError as exc:
            issues.append(str(exc))
            continue
        entry = recorded.get(gif)
        if not isinstance(entry, dict) or entry.get("sha256") != expected_hash:
            issues.append(f"Stale preview (source changed): docs/previews/{gif}")

    if issues:
        print("README preview check FAILED:")
        for item in issues:
            print(f"  - {item}")
        print("Run: python3 scripts/build_readme_previews.py")
        return 1

    print(f"README previews OK ({len(PREVIEW_SPECS)} GIFs verified against manifest v{GENERATOR_VERSION}).")
    return 0


# ---------------------------------------------------------------------------
# Lazy Pillow/NumPy rendering (never imported during --check)
# ---------------------------------------------------------------------------

@lru_cache(maxsize=4)
def _make_card_bg(size: int = 160):
    from PIL import Image, ImageDraw

    bg = Image.new("RGBA", (size, size), (18, 20, 38, 255))
    draw = ImageDraw.Draw(bg, "RGBA")
    radius = max(4, round(18 * size / 160))
    inset = 1 if size >= 240 else 0
    draw.rounded_rectangle(
        (inset, inset, size - 1 - inset, size - 1 - inset),
        radius=radius,
        fill=(19, 21, 41, 255),
        outline=(167, 155, 255, 66),
        width=max(1, round(size / 160)),
    )
    return bg


def _save_gif(frames: list[Any], out_path: Path, dur_ms: int) -> None:
    from PIL import Image

    out_path.parent.mkdir(parents=True, exist_ok=True)
    pal_by_id: dict[int, Any] = {}
    pal_frames = []
    for f in frames:
        fid = id(f)
        pf = pal_by_id.get(fid)
        if pf is None:
            pf = f.convert("RGB").quantize(
                colors=256,
                method=Image.Quantize.MEDIANCUT,
                dither=Image.Dither.FLOYDSTEINBERG,
            )
            pal_by_id[fid] = pf
        pal_frames.append(pf)
    pal_frames[0].save(
        out_path,
        format="GIF",
        save_all=True,
        append_images=pal_frames[1:],
        duration=dur_ms,
        loop=0,
        disposal=2,
        optimize=True,
    )


def _render_strip_gif(spec: dict[str, Any], out_path: Path) -> None:
    from PIL import Image

    src_path = REPO_ROOT / spec["sources"][0]
    strip = Image.open(src_path).convert("RGBA")
    w, h = strip.size
    cols = max(1, round(w / h))
    fw = w // cols
    card = _make_card_bg(160)
    frames = []
    # Match runtime crispKeyframesForCols(18): 18-column strips loop frames 0..16 (17 frames)
    frame_count = 17 if cols == 18 else cols
    for i in range(frame_count):
        cell = strip.crop((i * fw, 0, (i + 1) * fw, h))
        if cell.size != (160, 160):
            cell = cell.resize((160, 160), Image.Resampling.LANCZOS)
        canvas = card.copy()
        canvas.alpha_composite(cell, (0, 0))
        frames.append(canvas)
    _save_gif(frames, out_path, int(spec["dur_ms"]))


def _mulberry32(seed: int):
    a = seed & 0xFFFFFFFF

    def rng() -> float:
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((a ^ (a >> 15)) * (1 | a)) & 0xFFFFFFFF
        t = (t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) ^ t
        t &= 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296.0

    return rng


def _hex_rgb(hx: str) -> tuple[int, int, int]:
    v = int(hx[1:], 16)
    return ((v >> 16) & 255, (v >> 8) & 255, v & 255)


PALETTES_RGB: dict[str, tuple[tuple[int, int, int], ...]] = {
    k: tuple(_hex_rgb(c) for c in cols) for k, cols in PALETTES.items()
}


def _mix_rgb_tuple(ca: tuple[int, int, int], cb: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return (
        round(ca[0] + (cb[0] - ca[0]) * t),
        round(ca[1] + (cb[1] - ca[1]) * t),
        round(ca[2] + (cb[2] - ca[2]) * t),
    )


def _mix_rgb(a: str, b: str, t: float) -> tuple[int, int, int]:
    return _mix_rgb_tuple(_hex_rgb(a), _hex_rgb(b), t)


def _smoothstep01(x: float) -> float:
    c = max(0.0, min(1.0, x))
    return c * c * (3.0 - 2.0 * c)


def _silky_turn(u: float) -> float:
    c = max(0.0, min(1.0, u))
    sm = c * c * c * (c * (c * 6.0 - 15.0) + 10.0)
    return 0.54 * c + 0.46 * sm


def _daily_to_outfit_state(p: float) -> tuple[float, bool, str, float]:
    """Mirror of computeOutfitHandoffState(p, fromNonDaily=False, toNonDaily=True)."""
    c = max(0.0, min(1.0, p))
    if c < 0.04:
        return (0.0, False, "daily", -1.0)
    if c < 0.77:
        u = (c - 0.04) / 0.73
        ang = _silky_turn(u)
        swapped = ang >= 0.50
        if not swapped and ang < 0.26:
            return (ang, False, "daily", -1.0)
        if not swapped:
            return (ang, False, "weave-to-starlight", _smoothstep01((ang - 0.26) / 0.22))
        return (ang, True, "silhouette", -1.0)
    if c < 0.95:
        return (1.0, True, "weave-to-outfit", _smoothstep01((c - 0.77) / 0.18))
    return (1.0, True, "outfit", -1.0)


def _sample_curated(pid: str, angle_norm: float, swapped: bool) -> tuple[int, bool]:
    mid_idx, seq = SPIN_CURATED[pid]
    last_idx = len(seq) - 1
    if not swapped:
        f_pos = (angle_norm / 0.50) * mid_idx
    else:
        f_pos = mid_idx + ((angle_norm - 0.50) / 0.50) * (last_idx - mid_idx)
    f_pos = max(0.0, min(float(last_idx), f_pos))
    k_idx = max(0, min(last_idx, round(f_pos)))
    fi, fl = seq[k_idx]
    return fi, fl == 1


_SQRT1_2 = math.sqrt(0.5)
_SILHOUETTE_GRID_CACHE: dict[tuple[int, int], tuple[Any, Any]] = {}


def _build_star_field(seed: int = 202612) -> dict[str, Any]:
    rnd = _mulberry32(seed)
    planes = [
        {"roll": 0.34, "y_ratio": 0.42, "rx": 76.0, "ry": 22.0, "dir": 1.0},
        {"roll": -0.30, "y_ratio": 0.56, "rx": 68.0, "ry": 19.0, "dir": 1.0},
        {"roll": 0.10, "y_ratio": 0.72, "rx": 58.0, "ry": 14.0, "dir": -1.0},
    ]
    for pl in planes:
        pl["cos_roll"] = math.cos(pl["roll"])
        pl["sin_roll"] = math.sin(pl["roll"])
    comets = []
    for i in range(18):
        pl = planes[i % len(planes)]
        comets.append({
            "plane": pl,
            "base_theta": (i / 18.0) * math.tau + rnd() * 0.35,
            "speed": 1.75 + rnd() * 0.50,
            "radius_mul": 0.88 + rnd() * 0.24,
            "y_bias": (rnd() - 0.5) * 16.0,
            "size": 3.6 + rnd() * 2.6,
            "color_idx": i % 4,
            "trail_len": 0.56 + rnd() * 0.28,
            "sparkle_freq": 7.0 + rnd() * 6.0,
            "phase": rnd() * math.tau,
        })
    motes = []
    for i in range(36):
        motes.append({
            "base_theta": (0.0 if i % 2 == 0 else math.pi) + rnd() * 1.4,
            "turns": 1.55 + rnd() * 1.05,
            "start_delay": rnd() * 0.42,
            "life_span": 0.48 + rnd() * 0.38,
            "rx": 44.0 + rnd() * 38.0,
            "size": 1.6 + rnd() * 2.5,
            "color_idx": i % 4,
            "twinkle_freq": 9.0 + rnd() * 9.0,
            "phase": rnd() * math.tau,
            "kind": "star" if i % 4 == 0 else ("diamond" if i % 4 == 1 else "dot"),
        })
    veil = [
        {
            "x_off": (rnd() - 0.5) * 74.0,
            "y_phase": rnd(),
            "size": 2.0 + rnd() * 2.8,
            "color_idx": i % 4,
            "sparkle": rnd() * math.tau,
        }
        for i in range(26)
    ]
    bursts = []
    for i in range(16):
        ang = (i / 16.0) * math.tau + (rnd() - 0.5) * 0.22
        cos_ang = math.cos(ang)
        bursts.append({
            "theta": ang,
            "cos_theta": cos_ang,
            "y_start": 0.18 + rnd() * 0.62,
            "drift_x": cos_ang * (36.0 + rnd() * 36.0),
            "drift_y": -18.0 - rnd() * 32.0,
            "size": 3.1 + rnd() * 3.1,
            "color_idx": i % 4,
            "delay": rnd() * 0.08,
        })
    swap_sweep = [
        {
            "x_off": (rnd() - 0.5) * 68.0,
            "y_off": (rnd() - 0.5) * 26.0,
            "size": 2.2 + rnd() * 2.5,
            "color_idx": i % 4,
            "phase": rnd() * math.tau,
        }
        for i in range(16)
    ]
    return {"comets": comets, "motes": motes, "veil": veil, "bursts": bursts, "swap_sweep": swap_sweep}


def _draw_four_point_star(draw, x: float, y: float, r: float, rot: float, rgb: tuple[int, int, int], alpha: float) -> None:
    if alpha <= 0.02 or r <= 0.5:
        return
    a = max(0, min(255, round(alpha * 255)))
    cr0 = math.cos(rot)
    sr0 = math.sin(rot)
    ri = r * 0.24
    # 8 vertices at rot + k*(pi/4) using addition formulas (2 trig calls instead of 16)
    d1x = (cr0 - sr0) * _SQRT1_2 * ri
    d1y = (sr0 + cr0) * _SQRT1_2 * ri
    d3x = (-cr0 - sr0) * _SQRT1_2 * ri
    d3y = (cr0 - sr0) * _SQRT1_2 * ri
    rx, ry = cr0 * r, sr0 * r
    pts = [
        (x + rx, y + ry),
        (x + d1x, y + d1y),
        (x - ry, y + rx),
        (x + d3x, y + d3y),
        (x - rx, y - ry),
        (x - d1x, y - d1y),
        (x + ry, y - rx),
        (x - d3x, y - d3y),
    ]
    draw.polygon(pts, fill=(rgb[0], rgb[1], rgb[2], a))
    cr = max(0.7, ri)
    ca = max(0, min(255, round(alpha * 0.92 * 255)))
    draw.ellipse((x - cr, y - cr, x + cr, y + cr), fill=(255, 255, 255, ca))


def _draw_diamond(draw, x: float, y: float, r: float, rgb: tuple[int, int, int], alpha: float) -> None:
    if alpha <= 0.02 or r <= 0.5:
        return
    a = max(0, min(255, round(alpha * 255)))
    draw.polygon([(x, y - r * 1.25), (x + r * 0.72, y), (x, y + r * 1.25), (x - r * 0.72, y)], fill=(rgb[0], rgb[1], rgb[2], a))


def _tint_starlight_silhouette(mask_img, p: float, ang: float):
    import numpy as np
    from PIL import Image

    arr = np.asarray(mask_img)
    h, w, _ = arr.shape
    alpha = arr[..., 3].astype(np.float32) * (1.0 / 255.0)
    color_mix = max(0.0, min(1.0, (ang - 0.35) / 0.30))
    pn, pc = PALETTES_RGB["neon"], PALETTES_RGB["carbon"]
    c0 = np.array(_mix_rgb_tuple(pn[0], pc[0], color_mix), dtype=np.float32)
    c1 = np.array(_mix_rgb_tuple(pn[1], pc[1], color_mix), dtype=np.float32)
    c2 = np.array(_mix_rgb_tuple(pn[2], pc[2], color_mix), dtype=np.float32)
    white = np.array([255.0, 255.0, 255.0], dtype=np.float32)

    grid_key = (h, w)
    cached = _SILHOUETTE_GRID_CACHE.get(grid_key)
    if cached is None:
        t = np.clip((np.linspace(0.0, 1.0, h, dtype=np.float32) - np.float32(0.08)) / np.float32(0.87), 0.0, 1.0)
        yy = (np.arange(h, dtype=np.float32)[:, None] - np.float32(h * 0.36)) * np.float32(0.35)
        xx = np.arange(w, dtype=np.float32)[None, :]
        cached = (t, yy, xx)
        _SILHOUETTE_GRID_CACHE[grid_key] = cached
    t, yy_term, xx = cached

    col_y = np.empty((h, 3), dtype=np.float32)
    m0 = t < 0.30
    m1 = (~m0) & (t < 0.68)
    m2 = ~(m0 | m1)
    if m0.any():
        col_y[m0] = white + (c2 - white) * (t[m0, None] / np.float32(0.30))
    if m1.any():
        col_y[m1] = c2 + (c0 - c2) * ((t[m1, None] - np.float32(0.30)) / np.float32(0.38))
    if m2.any():
        col_y[m2] = c0 + (c1 - c0) * ((t[m2, None] - np.float32(0.68)) / np.float32(0.32))

    # Subtle diagonal moving pearl sheen inside silhouette
    band_x = np.float32((-0.4 + p * 1.8) * w)
    inv_band = np.float32(1.0 / max(1.0, w * 0.22))
    dist = np.abs((xx - band_x) + yy_term) * inv_band
    sheen = np.clip(np.float32(1.0) - dist, 0.0, 1.0) * np.float32(0.56)
    sheen3 = sheen[..., None]
    rgb = np.clip(col_y[:, None, :] * (np.float32(1.0) - sheen3) + np.float32(255.0) * sheen3, 0.0, 255.0)

    out = np.empty((h, w, 4), dtype=np.uint8)
    out[..., :3] = rgb.astype(np.uint8)
    out[..., 3] = (np.clip(alpha * np.float32(0.96), 0.0, 1.0) * np.float32(255.0)).astype(np.uint8)
    return Image.fromarray(out, mode="RGBA")


def _draw_particles(layer_img, cx: float, foot_y: float, scale: float, p: float, ang: float, weave_p: float, field: dict[str, Any], front: bool) -> None:
    from PIL import ImageDraw

    draw = ImageDraw.Draw(layer_img, "RGBA")
    p_from, p_to = PALETTES_RGB["neon"], PALETTES_RGB["carbon"]
    color_mix = max(0.0, min(1.0, (ang - 0.38) / 0.24))
    mixed_pal = tuple(_mix_rgb_tuple(p_from[i], p_to[i], color_mix) for i in range(4))

    env_in = min(1.0, p / 0.12)
    env_out = 1.0 - ((p - 0.82) / 0.18) ** 1.35 if p > 0.82 else 1.0
    master_a = env_in * env_out
    pinch = math.exp(-(((ang - 0.50) / 0.16) ** 2))
    bloom = ((p - 0.56) / 0.44) ** 1.45 * 0.45 if p > 0.56 else 0.0
    rad_fac = 1.0 - pinch * 0.16 + bloom

    if master_a > 0.01:
        front_line_mul = 0.85 if front else 0.42
        front_head_mul = 0.98 if front else 0.48
        front_mote_mul = 0.94 if front else 0.44
        p_tau = p * math.tau
        for c in field["comets"]:
            pl = c["plane"]
            cr, sr = pl["cos_roll"], pl["sin_roll"]
            pdir = pl["dir"]
            rx = pl["rx"] * scale * c["radius_mul"] * rad_fac
            ry = pl["ry"] * scale * c["radius_mul"] * (0.92 + bloom * 0.28)
            base_y = foot_y + (-124.0 * (1.0 - pl["y_ratio"]) + c["y_bias"] - bloom * 16.0) * scale
            th_head = c["base_theta"] + pdir * p_tau * c["speed"]
            col = mixed_pal[c["color_idx"]]
            tw = 0.74 + 0.26 * math.sin(p_tau * c["sparkle_freq"] + c["phase"])

            segs = 12
            dt = (c["trail_len"] * (0.72 + 0.48 * (1.0 - bloom))) / segs
            prev = None
            c_size_lw = c["size"] * 0.62 * scale
            for s in range(segs + 1):
                th = th_head - pdir * s * dt
                ct, st = math.cos(th), math.sin(th)
                lx, ly = ct * rx, st * ry
                px = cx + lx * cr - ly * sr
                py = base_y + lx * sr + ly * cr
                pz = st
                in_pass = (pz >= -0.02) if front else (pz < 0.02)
                if prev is not None and in_pass:
                    frac = 1.0 - s / segs
                    dk = 0.66 + 0.34 * ((pz + 1.0) * 0.5)
                    lw = max(1, round(c_size_lw * frac * dk))
                    aa = max(0, min(255, round(master_a * frac * frac * front_line_mul * 255)))
                    draw.line((prev[0], prev[1], px, py), fill=(col[0], col[1], col[2], aa), width=lw)
                prev = (px, py) if in_pass else None

            ct, st = math.cos(th_head), math.sin(th_head)
            hz = st
            if (hz >= 0.0) if front else (hz < 0.0):
                lx, ly = ct * rx, st * ry
                hx = cx + lx * cr - ly * sr
                hy = base_y + lx * sr + ly * cr
                dk = 0.70 + 0.44 * ((hz + 1.0) * 0.5)
                r = c["size"] * scale * dk * tw * 1.25
                a = master_a * front_head_mul * tw
                _draw_four_point_star(draw, hx, hy, r, p * 2.5 + c["phase"], col, a)

        for m in field["motes"]:
            lp = (p - m["start_delay"]) / m["life_span"]
            if lp <= 0.0 or lp >= 1.0:
                continue
            th = m["base_theta"] + lp * math.tau * m["turns"]
            z = math.sin(th)
            if (z < 0.0) if front else (z >= 0.0):
                continue
            ma = math.sin(lp * math.pi)
            rx = m["rx"] * scale * (0.85 + 0.35 * lp) * rad_fac
            x = cx + math.cos(th) * rx
            y = foot_y + (-4.0 - lp * 136.0 + z * 9.0) * scale
            dk = 0.68 + 0.44 * ((z + 1.0) * 0.5)
            tw = 0.55 + 0.45 * math.sin(p_tau * m["twinkle_freq"] + m["phase"])
            a = ma * tw * front_mote_mul
            col = mixed_pal[m["color_idx"]]
            r = m["size"] * scale * dk
            kind = m["kind"]
            if kind == "star":
                _draw_four_point_star(draw, x, y, r * 1.6, lp * 2.0, col, a)
            elif kind == "diamond":
                _draw_diamond(draw, x, y, r * 1.25, col, a)
            else:
                aa = max(0, min(255, round(a * 255)))
                draw.ellipse((x - r, y - r, x + r, y + r), fill=(col[0], col[1], col[2], aa))
                cr_e = max(0.5, r * 0.48)
                draw.ellipse((x - cr_e, y - cr_e, x + cr_e, y + cr_e), fill=(255, 255, 255, round(aa * 0.84)))

    if not front:
        return

    # Layer 3: Rising 180° starlight veil
    top_guide_y = foot_y - 113.6 * scale
    if 0.40 < ang < 0.62:
        vp = (ang - 0.40) / 0.22
        v_env = math.sin(vp * math.pi)
        sweep_y = foot_y - vp * 124.0 * scale
        for s in field["veil"]:
            py = sweep_y + (s["y_phase"] - 0.5) * 44.0 * scale
            if py > foot_y + 6.0 * scale or py < top_guide_y - 22.0 * scale:
                continue
            tw = 0.5 + 0.5 * math.sin(vp * math.pi * 5.0 + s["sparkle"])
            col = mixed_pal[s["color_idx"]]
            px = cx + s["x_off"] * scale * (0.65 + 0.35 * (1.0 - v_env * 0.4))
            _draw_four_point_star(draw, px, py, s["size"] * scale * (1.2 + v_env * 0.6), vp * 2.0, col, v_env * tw * 0.96)

    # Crisp horizontal shimmer line & micro-stars tracking active weave scanline (exact match to split_y)
    if 0.0 <= weave_p <= 1.0:
        w_env = math.sin(weave_p * math.pi)
        top_y = layer_img.height * (17.0 / 160.0)
        weave_y = foot_y - weave_p * (foot_y - top_y)
        half_w = 42.0 * scale
        for step_i in range(24):
            u0 = step_i / 24.0
            u1 = (step_i + 1) / 24.0
            um = (u0 + u1) * 0.5
            fade = math.sin(um * math.pi)
            aa = max(0, min(255, round(fade * w_env * 0.92 * 255)))
            x0 = cx - half_w + u0 * half_w * 2.0
            x1 = cx - half_w + u1 * half_w * 2.0
            draw.rectangle((x0, weave_y - 0.8 * scale, x1, weave_y + 0.8 * scale), fill=(255, 255, 255, aa))
        pal_w = p_to if ang >= 0.50 else p_from
        for i in range(14):
            s = field["swap_sweep"][i]
            tw = 0.55 + 0.45 * math.sin(weave_p * math.pi * 6.0 + s["phase"])
            px = cx + s["x_off"] * scale
            py = weave_y + (s["y_off"] / 26.0) * 12.0 * scale
            col = pal_w[s["color_idx"]]
            sr = s["size"] * 0.82 * scale * (0.8 + w_env * 0.55)
            _draw_four_point_star(draw, px, py, sr, weave_p * 2.8 + s["phase"], col, w_env * tw * 0.96)

    # Layer 4: Post-180° reveal tangential sparkles
    if ang > 0.48 and p < 0.97:
        for b in field["bursts"]:
            bp = (p - 0.48 - b["delay"]) / 0.42
            if bp <= 0.0 or bp >= 1.0:
                continue
            eo = 1.0 - (1.0 - bp) ** 2.6
            a = math.sin(bp * math.pi) * 0.94
            x = cx + (b["cos_theta"] * 26.0 + b["drift_x"] * eo) * scale
            y = foot_y + (-116.0 * b["y_start"] + b["drift_y"] * eo) * scale
            col = p_to[b["color_idx"]]
            r = b["size"] * scale * (1.15 - bp * 0.42) * 1.15
            _draw_four_point_star(draw, x, y, r, bp * 2.4, col, a)


def _render_handoff_gif(spec: dict[str, Any], out_path: Path) -> None:
    from PIL import Image, ImageOps

    SS = 2  # 2x supersampling (320x320 -> 160x160 LANCZOS)
    S = 160 * SS
    card_bg = _make_card_bg(S)
    field = _build_star_field(202612)

    neon_strip = Image.open(REPO_ROOT / "assets/pet/strips/neon/spin.webp").convert("RGBA")
    carbon_strip = Image.open(REPO_ROOT / "assets/pet/strips/carbon/spin.webp").convert("RGBA")
    strips = {"neon": neon_strip, "carbon": carbon_strip}

    cmd_js = (REPO_ROOT / "assets/pet/festivals/commander.js").read_text(encoding="utf-8")
    marker = '["commander"]='
    cmd_data = json.loads(cmd_js[cmd_js.find(marker) + len(marker) :].strip().rstrip(";"))
    cmd_uri = cmd_data["carbon"]["idle_open"]
    cmd_carbon = Image.open(io.BytesIO(base64.b64decode(cmd_uri.split(",", 1)[1]))).convert("RGBA")
    cmd_carbon_ss = cmd_carbon.resize((S, S), Image.Resampling.LANCZOS)

    spin_cache: dict[tuple[str, int, bool, bool], Any] = {}

    def get_spin_matched(pid: str, fi: int, flip: bool, match_non_daily: bool):
        key = (pid, fi, flip, match_non_daily)
        cached = spin_cache.get(key)
        if cached is not None:
            return cached
        st = strips[pid]
        cell = st.crop((fi * 160, 0, (fi + 1) * 160, 160))
        if flip:
            cell = ImageOps.mirror(cell)
        if not match_non_daily:
            res = cell.resize((S, S), Image.Resampling.LANCZOS)
        else:
            box = round(S * NON_DAILY_SPIN_SCALE)
            foot_y = S * (147.0 / 160.0)
            box_top = round(foot_y - box * (147.0 / 160.0))
            box_left = round((S - box) * 0.5)
            layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
            layer.alpha_composite(cell.resize((box, box), Image.Resampling.LANCZOS), (box_left, box_top))
            res = layer
        spin_cache[key] = res
        return res

    frames = []
    total_transform_frames = 48
    total_frames = 56  # 2.4s transform + 0.4s poised Commander Carbon rest
    cx = S * 0.5
    foot_y = S * (147.0 / 160.0)
    particle_scale = 0.78 * SS
    rest_frame = None

    for idx in range(total_frames):
        p = min(1.0, idx / (total_transform_frames - 1)) if idx < total_transform_frames else 1.0
        if p == 1.0 and rest_frame is not None:
            frames.append(rest_frame)
            continue

        ang, swapped, mode, weave_p = _daily_to_outfit_state(p)
        active_pid = "carbon" if swapped else "neon"

        frame = card_bg.copy()

        # Pass 1: Back-half 3D orbiting particles (skipped when master_a == 0 at p=0 or p=1)
        if 0.0 < p < 1.0:
            back_layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
            _draw_particles(back_layer, cx, foot_y, particle_scale, p, ang, -1.0, field, front=False)
            frame.alpha_composite(back_layer)

        # Pass 2: Locked-size single-frame character / Starlight Silhouette / disjoint vertical weave
        if mode == "daily":
            fi, fl = _sample_curated(active_pid, ang, swapped)
            char_layer = get_spin_matched(active_pid, fi, fl, match_non_daily=False)
        elif mode == "outfit":
            char_layer = cmd_carbon_ss
        elif mode == "silhouette":
            fi, fl = _sample_curated(active_pid, ang, swapped)
            mask = get_spin_matched(active_pid, fi, fl, match_non_daily=True)
            char_layer = _tint_starlight_silhouette(mask, p, ang)
        else:
            if mode == "weave-to-starlight":
                fi, fl = _sample_curated(active_pid, ang, swapped)
                color_img = get_spin_matched(active_pid, fi, fl, match_non_daily=True)
            else:
                color_img = cmd_carbon_ss
            sil_img = _tint_starlight_silhouette(color_img, p, ang)
            top_y = S * (17.0 / 160.0)
            split_y = round(foot_y - max(0.0, min(1.0, weave_p)) * (foot_y - top_y))
            char_layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
            if split_y > 0:
                top_src = color_img if mode == "weave-to-starlight" else sil_img
                char_layer.paste(top_src.crop((0, 0, S, split_y)), (0, 0))
            if split_y < S:
                bot_src = sil_img if mode == "weave-to-starlight" else color_img
                char_layer.paste(bot_src.crop((0, split_y, S, S)), (0, split_y))

        frame.alpha_composite(char_layer)

        # Pass 3: Front-half 3D orbiting particles + veil + weave shimmer + reveal sparkles
        if 0.0 < p < 1.0:
            front_layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
            _draw_particles(front_layer, cx, foot_y, particle_scale, p, ang, weave_p, field, front=True)
            frame.alpha_composite(front_layer)

        rendered = frame.resize((160, 160), Image.Resampling.LANCZOS)
        if p == 1.0:
            rest_frame = rendered
        frames.append(rendered)

    _save_gif(frames, out_path, int(spec["dur_ms"]))


def _render_preview_task(item: tuple[str, dict[str, Any], Path]) -> str:
    gif, spec, out_path = item
    if spec["kind"] == "strip":
        _render_strip_gif(spec, out_path)
    elif spec["kind"] == "handoff":
        _render_handoff_gif(spec, out_path)
    else:
        raise ValueError(f"Unknown preview kind: {spec['kind']}")
    return gif


def run_build(force: bool, if_pil: bool) -> int:
    try:
        import PIL  # noqa: F401
        import numpy  # noqa: F401
    except ImportError:
        if if_pil:
            print("build_readme_previews: Pillow/NumPy not available; skipping preview sync.")
            return 0
        print("ERROR: Pillow and NumPy are required to rebuild README previews.", file=sys.stderr)
        return 1

    PREVIEWS_DIR.mkdir(parents=True, exist_ok=True)
    manifest = load_manifest()
    prev_previews = manifest.get("previews", {}) if str(manifest.get("version")) == GENERATOR_VERSION else {}
    new_previews: dict[str, dict[str, Any]] = {}
    hash_cache: dict[Path, str] = {}
    to_build: list[tuple[str, dict[str, Any], Path]] = []

    for gif, spec in sorted(PREVIEW_SPECS.items()):
        expected_hash = compute_entry_hash(spec, hash_cache)
        out_path = PREVIEWS_DIR / gif
        recorded_hash = prev_previews.get(gif, {}).get("sha256") if isinstance(prev_previews.get(gif), dict) else None
        if force or not out_path.is_file() or recorded_hash != expected_hash:
            to_build.append((gif, spec, out_path))
        new_previews[gif] = {"sha256": expected_hash, "sources": spec["sources"]}

    rebuilt = len(to_build)
    if rebuilt == 1:
        gif = _render_preview_task(to_build[0])
        print(f"  rebuilt docs/previews/{gif}")
    elif rebuilt > 1:
        # Schedule the heavy procedural handoff GIF first (LPT scheduling) across CPU cores
        ordered_tasks = sorted(to_build, key=lambda x: (0 if x[1]["kind"] == "handoff" else 1, x[0]))
        workers = min(rebuilt, os.cpu_count() or 4)
        pool: Executor
        try:
            pool = ProcessPoolExecutor(max_workers=workers)
        except PermissionError:
            pool = ThreadPoolExecutor(max_workers=workers)
        with pool:
            built_names = set(pool.map(_render_preview_task, ordered_tasks))
        for gif, _, _ in to_build:
            if gif in built_names:
                print(f"  rebuilt docs/previews/{gif}")

    manifest_text = json.dumps({"version": GENERATOR_VERSION, "previews": new_previews}, indent=2, sort_keys=True) + "\n"
    if rebuilt > 0 or not MANIFEST_PATH.is_file() or MANIFEST_PATH.read_text(encoding="utf-8") != manifest_text:
        MANIFEST_PATH.write_text(manifest_text, encoding="utf-8")
    print(f"README previews synced ({rebuilt} rebuilt, {len(PREVIEW_SPECS) - rebuilt} up to date).")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Build & verify README preview GIFs.")
    parser.add_argument("--check", action="store_true", help="Verify README previews match source SHA-256 manifest.")
    parser.add_argument("--force", action="store_true", help="Rebuild all preview GIFs regardless of hash.")
    parser.add_argument("--if-pil", action="store_true", help="Skip gracefully if Pillow/NumPy is unavailable.")
    args = parser.parse_args()
    if args.check:
        return run_check()
    return run_build(force=args.force, if_pil=args.if_pil)


if __name__ == "__main__":
    raise SystemExit(main())
