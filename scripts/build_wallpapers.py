#!/usr/bin/env python3
"""Build responsive SVG wallpapers for Hajimi Starlight (Dark, Light & Mist).

Generates:
  - assets/chat-dark.svg   (responsive feathered watercolor borders + firefly halos + stars + narrow mask + ultrawide pinning)
  - assets/chat-light.svg  (light watercolor borders + honey halos + pastel stars + narrow mask + ultrawide pinning)
  - assets/home-dark.svg   (starry midnight sky + comet starlight arc + 4-point Gemini stars + right-anchored catgirl portrait with narrow-screen fade mask)
  - assets/home-light.svg  (luminous pastel sky + responsive botanical borders + stars + reduced-motion support)
  - assets/home-mist.svg   (low-glare morning-mist pure-vector sky + sweeping starlight comet arcs + 4-point stars)
  - assets/chat-mist.svg   (ultra-light pure-vector reading canvas with subtle orbital arcs & corner constellation marks)

Defaults to zero-idle-repaint static vector/watercolor rendering so Chromium/Antigravity consumes 0% idle GPU.
Pass `--living` to opt in to continuous infinite CSS keyframe animations.
"""

from __future__ import annotations

import argparse
import base64
import io
import math
import os
import random
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance

REPO_ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = REPO_ROOT / "assets"


def _encode_webp_b64(img: Image.Image, quality: int = 86) -> str:
    buf = io.BytesIO()
    img.save(buf, format="WEBP", quality=quality, method=6)
    return "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def _feather_horizontal(img: Image.Image, side: str, feather_px: int = 76) -> Image.Image:
    """Apply a smooth cosine alpha feather on the inner edge of a side border strip."""
    rgba = np.array(img.convert("RGBA"), dtype=np.uint8)
    _, w, _ = rgba.shape
    f = min(feather_px, w)
    ramp = 0.5 * (1.0 + np.cos(np.linspace(0.0, math.pi, f, dtype=np.float32)))  # 1 -> 0
    if side == "left":
        rgba[:, w - f :, 3] = np.clip(
            rgba[:, w - f :, 3].astype(np.float32) * ramp[None, :], 0, 255
        ).astype(np.uint8)
    else:
        rgba[:, :f, 3] = np.clip(
            rgba[:, :f, 3].astype(np.float32) * ramp[::-1][None, :], 0, 255
        ).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def _feather_portrait_left_bottom(img: Image.Image, left_px: int = 160, bottom_px: int = 70) -> Image.Image:
    """Softly feather left and bottom edges of the right-anchored home portrait into the sky."""
    rgba = np.array(img.convert("RGBA"), dtype=np.uint8)
    h, w, _ = rgba.shape
    alpha = rgba[:, :, 3].astype(np.float32)
    fl = min(left_px, w)
    ramp_l = 0.5 * (1.0 - np.cos(np.linspace(0.0, math.pi, fl, dtype=np.float32)))  # 0 -> 1
    alpha[:, :fl] *= ramp_l[None, :]
    fb = min(bottom_px, h)
    ramp_b = 0.5 * (1.0 + np.cos(np.linspace(0.0, math.pi, fb, dtype=np.float32)))  # 1 -> 0
    alpha[h - fb :, :] *= ramp_b[:, None]
    rgba[:, :, 3] = np.clip(alpha, 0, 255).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def _detect_warm_lights(strip_rgb: Image.Image, mode: str, max_lights: int = 10) -> list[tuple[float, float, float]]:
    """Detect painted golden firefly / starlight orbs in a border strip."""
    arr = np.asarray(strip_rgb.convert("RGB"), dtype=np.float32)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    if mode == "dark":
        score = np.maximum(0.0, (r * 0.55 + g * 0.45) - 145.0) * np.maximum(0.0, (r - b) / 60.0)
        thresh = 28.0
    else:
        warm = r - b
        bright = (r + g) * 0.5
        score = np.where((bright > 225.0) & (warm > 14.0), (bright - 210.0) * (warm / 25.0), 0.0)
        thresh = 18.0

    h, w = score.shape
    work = score
    lights: list[tuple[float, float, float]] = []
    min_dist = 46
    for _ in range(max_lights):
        idx = int(np.argmax(work))
        val = float(work.flat[idx])
        if val < thresh:
            break
        cy, cx = divmod(idx, w)
        rad = min(30.0, max(16.0, 14.0 + math.sqrt(val) * 0.9))
        lights.append((float(cx), float(cy), round(rad, 1)))
        y0, y1 = max(0, cy - min_dist), min(h, cy + min_dist + 1)
        x0, x1 = max(0, cx - min_dist), min(w, cx + min_dist + 1)
        work[y0:y1, x0:x1] = 0.0
    return lights


def _detect_hairpin_star(home_rgb: Image.Image) -> tuple[float, float]:
    """Locate the warm golden 4-point star hairpin on the catgirl in home-wallpaper.webp."""
    sub = np.asarray(home_rgb.crop((740, 150, 960, 320)).convert("RGB"), dtype=np.float32)
    r, g, b = sub[:, :, 0], sub[:, :, 1], sub[:, :, 2]
    gold = np.maximum(0.0, r - 180.0) * np.maximum(0.0, g - 135.0) * np.maximum(0.0, (r - b) - 55.0)
    if float(gold.max()) > 1.0:
        idx = int(np.argmax(gold))
        dy, dx = divmod(idx, gold.shape[1])
        return float(740 + dx), float(150 + dy)
    return 858.0, 232.0


STATIC_COMMON_CSS = """
    .tw1 { opacity: 0.78; }
    .tw2 { opacity: 0.52; }
    .tw3 { opacity: 0.90; }
    .tw4 { opacity: 0.42; }
    .tw5 { opacity: 0.64; }

    .dr1 { opacity: 0.68; }
    .dr2 { opacity: 0.56; }
    .dr3 { opacity: 0.64; }
    .dr4 { opacity: 0.52; }

    .fl1 { opacity: 0.62; }
    .fl2 { opacity: 0.46; }
    .fl3 { opacity: 0.58; }
    .fl4 { opacity: 0.50; }

    .wideEdges { display: none; }
    @media (min-aspect-ratio: 14/9) {
      .sideStrip { display: none; }
      .wideEdges { display: inline; }
    }

    .border-left  { transform-origin: 0px 378px; transform: scale(1.028); }
    .border-right { transform-origin: 1344px 378px; transform: scale(1.028); }

    @media (prefers-reduced-motion: reduce) {
      .tw1, .tw2, .tw3, .tw4, .tw5,
      .dr1, .dr2, .dr3, .dr4,
      .fl1, .fl2, .fl3, .fl4,
      .border-left, .border-right,
      .portraitFloat {
        animation: none !important;
      }
    }
"""

LIVING_COMMON_ANIM_CSS = """
    @keyframes tw1 { 0%, 100% { opacity: 0.24; } 50% { opacity: 0.92; } }
    @keyframes tw2 { 0%, 100% { opacity: 0.84; } 45% { opacity: 0.18; } }
    @keyframes tw3 { 0%, 100% { opacity: 0.36; } 35% { opacity: 0.96; } 72% { opacity: 0.20; } }
    @keyframes tw4 { 0%, 100% { opacity: 0.20; } 60% { opacity: 0.88; } }
    @keyframes tw5 { 0%, 100% { opacity: 0.68; } 50% { opacity: 0.16; } }

    .tw1 { animation: tw1 3.8s ease-in-out infinite; }
    .tw2 { animation: tw2 4.9s ease-in-out infinite; }
    .tw3 { animation: tw3 5.9s ease-in-out infinite; }
    .tw4 { animation: tw4 6.6s ease-in-out infinite; }
    .tw5 { animation: tw5 4.3s ease-in-out infinite; }

    @keyframes dr1 {
      0%   { transform: translate(0px, -22px); opacity: 0; }
      15%  { opacity: 0.78; }
      50%  { transform: translate(10px, 32px); opacity: 0.68; }
      85%  { opacity: 0.72; }
      100% { transform: translate(-5px, 86px); opacity: 0; }
    }
    @keyframes dr2 {
      0%   { transform: translate(0px, -20px); opacity: 0; }
      16%  { opacity: 0.70; }
      52%  { transform: translate(-11px, 34px); opacity: 0.78; }
      86%  { opacity: 0.64; }
      100% { transform: translate(6px, 90px); opacity: 0; }
    }
    @keyframes dr3 {
      0%   { transform: translate(0px, -16px); opacity: 0; }
      18%  { opacity: 0.74; }
      50%  { transform: translate(8px, 26px); opacity: 0.58; }
      84%  { opacity: 0.70; }
      100% { transform: translate(-7px, 72px); opacity: 0; }
    }
    @keyframes dr4 {
      0%   { transform: translate(0px, -18px); opacity: 0; }
      15%  { opacity: 0.64; }
      50%  { transform: translate(-8px, 30px); opacity: 0.80; }
      85%  { opacity: 0.62; }
      100% { transform: translate(8px, 78px); opacity: 0; }
    }

    .dr1 { animation: dr1 14s ease-in-out infinite; }
    .dr2 { animation: dr2 19.5s ease-in-out infinite; }
    .dr3 { animation: dr3 24s ease-in-out infinite; }
    .dr4 { animation: dr4 15.5s ease-in-out infinite; }

    @keyframes fl1 { 0%, 100% { opacity: 0.30; } 50% { opacity: 0.78; } }
    @keyframes fl2 { 0%, 100% { opacity: 0.66; } 50% { opacity: 0.24; } }
    @keyframes fl3 { 0%, 100% { opacity: 0.38; } 40% { opacity: 0.80; } 80% { opacity: 0.26; } }
    @keyframes fl4 { 0%, 100% { opacity: 0.24; } 55% { opacity: 0.72; } }

    .fl1 { animation: fl1 5.4s ease-in-out infinite; }
    .fl2 { animation: fl2 6.6s ease-in-out infinite; }
    .fl3 { animation: fl3 7.4s ease-in-out infinite; }
    .fl4 { animation: fl4 5.9s ease-in-out infinite; }

    .wideEdges { display: none; }
    @media (min-aspect-ratio: 14/9) {
      .sideStrip { display: none; }
      .wideEdges { display: inline; }
    }

    @keyframes swayLeft {
      0%, 100% { transform: scale(1.028) rotate(0deg) translateY(0px); }
      50%      { transform: scale(1.028) rotate(0.55deg) translateY(2.5px); }
    }
    @keyframes swayRight {
      0%, 100% { transform: scale(1.028) rotate(0deg) translateY(0px); }
      50%      { transform: scale(1.028) rotate(-0.55deg) translateY(2.5px); }
    }
    .border-left  { transform-origin: 0px 378px; animation: swayLeft 10s ease-in-out infinite; }
    .border-right { transform-origin: 1344px 378px; animation: swayRight 11s ease-in-out infinite; }

    @media (prefers-reduced-motion: reduce) {
      .tw1, .tw2, .tw3, .tw4, .tw5,
      .dr1, .dr2, .dr3, .dr4,
      .fl1, .fl2, .fl3, .fl4,
      .border-left, .border-right,
      .portraitFloat {
        animation: none !important;
      }
    }
"""


def _make_stars_svg(mode: str, seed: int, count: int = 56, max_y: int = 740, living: bool = False) -> str:
    rng = random.Random(seed)
    if mode == "dark":
        palette = ["#E8EAF6", "#C4B5FD", "#93C5FD", "#F6C177", "#A5B4FC"]
        base_op = 0.85
    else:
        palette = ["#6D5CE7", "#3B82F6", "#D97706", "#8B7CFF", "#4F46E5"]
        base_op = 0.42
    lines: list[str] = []
    for i in range(count):
        x = round(rng.uniform(24, 1320), 1)
        y = round(rng.uniform(18, max_y), 1)
        cls = f"tw{(i % 5) + 1}"
        delay = round(rng.uniform(-6.0, 0.0), 2)
        style_attr = f' style="animation-delay:{delay}s"' if living else ""
        color = rng.choice(palette)
        if i % 6 == 0:
            s = round(rng.uniform(3.2, 5.8), 1)
            k = round(s * 0.27, 2)
            lines.append(
                f'      <g transform="translate({x} {y})" opacity="{base_op}">'
                f'<path class="{cls}"{style_attr} fill="{color}" '
                f'd="M0 {-s} L{k} {-k} L{s} 0 L{k} {k} L0 {s} L{-k} {k} L{-s} 0 L{-k} {-k} Z"/>'
                f"</g>"
            )
        else:
            r = round(rng.uniform(0.9, 2.0), 2)
            lines.append(
                f'      <circle class="{cls}"{style_attr} '
                f'cx="{x}" cy="{y}" r="{r}" fill="{color}" opacity="{base_op}"/>'
            )
    return "\n".join(lines)


def _make_stardust_svg(mode: str, seed: int, count: int = 24, max_y: int = 660, living: bool = False) -> str:
    rng = random.Random(seed)
    if mode == "dark":
        palette = ["#C4B5FD", "#93C5FD", "#F6C177", "#E8EAF6"]
        op = 0.60
    else:
        palette = ["#7C6BF0", "#60A5FA", "#F59E0B", "#A78BFA"]
        op = 0.34
    lines: list[str] = []
    for i in range(count):
        x = round(rng.uniform(36, 1308), 1)
        y = round(rng.uniform(30, max_y), 1)
        r = round(rng.uniform(1.1, 2.4), 2)
        cls = f"dr{(i % 4) + 1}"
        delay = round(rng.uniform(-18.0, 0.0), 2)
        style_attr = f' style="animation-delay:{delay}s"' if living else ""
        color = rng.choice(palette)
        lines.append(
            f'      <g transform="translate({x} {y})" opacity="{op}">'
            f'<circle class="{cls}"{style_attr} cx="0" cy="0" r="{r}" fill="{color}"/>'
            f"</g>"
        )
    return "\n".join(lines)


def _make_firefly_halos_svg(lights: list[tuple[float, float, float]], x_offset: float, living: bool = False) -> str:
    lines: list[str] = []
    for i, (cx, cy, rad) in enumerate(lights):
        cls = f"fl{(i % 4) + 1}"
        delay = round(-1.35 * (i % 5), 2)
        style_attr = f' style="animation-delay:{delay}s"' if living else ""
        lines.append(
            f'        <circle class="{cls}"{style_attr} '
            f'cx="{cx + x_offset:.1f}" cy="{cy:.1f}" r="{rad:.1f}" fill="url(#fireflyGlow)"/>'
        )
    return "\n".join(lines)


EDGE_MASK_BLOCK = """  <defs>
    <linearGradient id="edgeFalloff">
      <stop stop-color="white"/>
      <stop offset=".38" stop-color="white" stop-opacity=".68"/>
      <stop offset=".74" stop-color="white" stop-opacity=".14"/>
      <stop offset="1" stop-color="white" stop-opacity="0"/>
    </linearGradient>
    <mask id="edgeMask" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
      <rect class="edgeBand" height="100%" fill="url(#edgeFalloff)"/>
      <rect class="edgeBand" height="100%" fill="url(#edgeFalloff)" style="transform:translateX(100%) scaleX(-1)"/>
    </mask>
  </defs>
  <style>
    @media (max-width: 1299px), (max-aspect-ratio: 5/4) {
      .edgeArt { mask: url(#edgeMask); }
      .edgeBand { width: min(26vw, max(64px, 50vw - 360px)); }
    }
    @media (max-width: 860px) {
      .edgeBand { opacity: .66; }
    }
  </style>"""


def build_framed_wallpaper_svg(
    src_webp: Path,
    mode: str,
    is_home: bool,
    strip_w: int,
    seed_offset: int,
    living: bool = False,
    src_im: Image.Image | None = None,
) -> str:
    im = src_im if src_im is not None else Image.open(src_webp).convert("RGB")
    w, h = im.size  # 1344 x 756
    assert (w, h) == (1344, 756), f"Unexpected wallpaper size {im.size}"

    left_crop = im.crop((0, 0, strip_w, h))
    right_crop = im.crop((w - strip_w, 0, w, h))

    if is_home and mode == "light":
        left_crop = ImageEnhance.Color(left_crop).enhance(1.18)
        left_crop = ImageEnhance.Contrast(left_crop).enhance(1.06)
        right_crop = ImageEnhance.Color(right_crop).enhance(1.18)
        right_crop = ImageEnhance.Contrast(right_crop).enhance(1.06)

    left_lights = _detect_warm_lights(left_crop, mode, max_lights=9)
    right_lights = _detect_warm_lights(right_crop, mode, max_lights=9)

    feather_px = 156 if mode == "dark" else 110
    left_feathered = _feather_horizontal(left_crop, "left", feather_px=feather_px)
    right_feathered = _feather_horizontal(right_crop, "right", feather_px=feather_px)
    with ThreadPoolExecutor(max_workers=2) as enc_pool:
        f_left = enc_pool.submit(_encode_webp_b64, left_feathered, 86)
        f_right = enc_pool.submit(_encode_webp_b64, right_feathered, 86)
        left_b64 = f_left.result()
        right_b64 = f_right.result()

    bg = "#0F1222" if mode == "dark" else "#F6F6FB"
    aura_c = "#8B7CFF" if mode == "dark" else "#A78BFA"
    aura_op = "0.14" if mode == "dark" else ("0.10" if is_home else "0.06")
    halo_c0 = "#FFF3CE" if mode == "dark" else "#FFF6D6"
    halo_o0 = "0.78" if mode == "dark" else "0.52"
    halo_c1 = "#F6C177" if mode == "dark" else "#FDE68A"
    halo_o1 = "0.26" if mode == "dark" else "0.18"
    shade_op = ".88" if not is_home else ".45"

    common_css = LIVING_COMMON_ANIM_CSS if living else STATIC_COMMON_CSS
    stars_svg = _make_stars_svg(mode, seed=101 + seed_offset, count=60 if mode == "dark" else 44, living=living)
    dust_svg = _make_stardust_svg(mode, seed=303 + seed_offset, count=24 if mode == "dark" else 18, living=living)
    left_halos = _make_firefly_halos_svg(left_lights, 0.0, living=living)
    right_halos = _make_firefly_halos_svg(right_lights, float(w - strip_w), living=living)
    strip_pct = round((strip_w / w) * 100.0, 2)
    right_x_pct = round(100.0 - strip_pct, 2)

    return f"""<svg xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="nebulaAura" cx="50%" cy="22%" r="65%">
      <stop offset="0%" stop-color="{aura_c}" stop-opacity="{aura_op}"/>
      <stop offset="100%" stop-color="{bg}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="readingShade">
      <stop stop-color="{bg}" stop-opacity="0"/>
      <stop offset="14%" stop-color="{bg}" stop-opacity="{shade_op}"/>
      <stop offset="86%" stop-color="{bg}" stop-opacity="{shade_op}"/>
      <stop offset="100%" stop-color="{bg}" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="fireflyGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="{halo_c0}" stop-opacity="{halo_o0}"/>
      <stop offset="48%" stop-color="{halo_c1}" stop-opacity="{halo_o1}"/>
      <stop offset="100%" stop-color="{halo_c1}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <style>{common_css}</style>

  <!-- Base Starlight Sky -->
  <rect width="100%" height="100%" fill="{bg}"/>
  <rect width="100%" height="100%" fill="url(#nebulaAura)"/>

  <!-- Ambient 4-point Gemini stars & gentle stardust -->
  <svg x="0" y="0" width="100%" height="100%" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
    <g class="stars">
{stars_svg}
    </g>
    <g class="stardust">
{dust_svg}
    </g>
  </svg>

  <!-- Reading-column contrast shield so center chat text always stays crisp -->
  <svg x="50%" width="1" height="100%" overflow="visible">
    <rect x="-500" width="1000" height="100%" fill="url(#readingShade)"/>
  </svg>

{EDGE_MASK_BLOCK}
  <g class="edgeArt">
    <!-- Left watercolor botanical border -->
    <svg class="sideStrip" x="0" y="0" width="{strip_pct}%" height="100%" viewBox="0 0 {strip_w} {h}" preserveAspectRatio="xMinYMid slice">
      <g id="west" class="border-left">
        <image x="0" y="0" width="{strip_w}" height="{h}" preserveAspectRatio="none" href="{left_b64}"/>
        <g class="fireflies-left">
{left_halos}
        </g>
      </g>
    </svg>

    <!-- Right watercolor botanical border -->
    <svg class="sideStrip" x="{right_x_pct}%" y="0" width="{strip_pct}%" height="100%" viewBox="{w - strip_w} 0 {strip_w} {h}" preserveAspectRatio="xMaxYMid slice">
      <g id="east" class="border-right">
        <image x="{w - strip_w}" y="0" width="{strip_w}" height="{h}" preserveAspectRatio="none" href="{right_b64}"/>
        <g class="fireflies-right">
{right_halos}
        </g>
      </g>
    </svg>

    <!-- Ultrawide viewport: anchor painted edges without cropping or over-zooming -->
    <g class="wideEdges">
      <svg width="100%" height="100%" viewBox="0 0 {strip_w} {h}" preserveAspectRatio="xMinYMid meet">
        <use href="#west"/>
      </svg>
      <svg width="100%" height="100%" viewBox="{w - strip_w} 0 {strip_w} {h}" preserveAspectRatio="xMaxYMid meet">
        <use href="#east"/>
      </svg>
    </g>
  </g>
</svg>
"""


def build_home_dark_svg(src_webp: Path, living: bool = False) -> str:
    """Build dark home wallpaper with starry midnight sky + right-anchored catgirl portrait."""
    im = Image.open(src_webp).convert("RGB")
    w, h = im.size  # 1344 x 756
    assert (w, h) == (1344, 756), f"Unexpected home wallpaper size {im.size}"

    pin_x, pin_y = _detect_hairpin_star(im)

    arr_u8 = np.asarray(im)

    def _sample_hex(y0: int, y1: int) -> str:
        avg = arr_u8[y0:y1, 80:360, :].astype(np.float32).mean(axis=(0, 1))
        return f"#{int(round(avg[0])):02X}{int(round(avg[1])):02X}{int(round(avg[2])):02X}"

    sky_top = _sample_hex(0, 120)
    sky_mid = _sample_hex(300, 440)
    sky_bot = _sample_hex(620, 756)

    crop_x0 = 420
    portrait = im.crop((crop_x0, 0, w, h))
    portrait_feathered = _feather_portrait_left_bottom(portrait, left_px=280, bottom_px=110)
    portrait_b64 = _encode_webp_b64(portrait_feathered, quality=88)

    pw = w - crop_x0  # 924
    rel_pin_x = round(pin_x - crop_x0, 1)
    rel_pin_y = round(pin_y, 1)

    common_css = LIVING_COMMON_ANIM_CSS if living else STATIC_COMMON_CSS
    stars_svg = _make_stars_svg("dark", seed=505, count=72, max_y=700, living=living)
    dust_svg = _make_stardust_svg("dark", seed=707, count=26, max_y=640, living=living)

    if living:
        home_extra_css = """
    @keyframes portraitBreathe {
      0%, 100% { transform: translateY(0px) scale(1); }
      50%      { transform: translateY(-3px) scale(1.006); }
    }
    @keyframes arcFlow {
      from { stroke-dashoffset: 0; }
      to   { stroke-dashoffset: -1000; }
    }
    @keyframes dashDrift {
      from { stroke-dashoffset: 0; }
      to   { stroke-dashoffset: -120; }
    }
    .portraitFloat {
      transform-origin: 55% 45%;
      animation: portraitBreathe 8.5s ease-in-out infinite;
    }
    .arcComet {
      animation: arcFlow 24s linear infinite;
    }
    .arcDash {
      animation: dashDrift 22s linear infinite;
    }
    .vp-narrow { display: none; }
    @media (max-aspect-ratio: 4/3), (max-width: 960px) {
      .vp-wide { display: none; }
      .vp-narrow { display: inline; opacity: 0.86; }
    }
    @media (max-width: 680px) {
      .vp-narrow { opacity: 0.62; }
    }
    @media (prefers-reduced-motion: reduce) {
      .arcComet, .arcDash {
        animation: none !important;
      }
    }
"""
    else:
        home_extra_css = """
    .vp-narrow { display: none; }
    @media (max-aspect-ratio: 4/3), (max-width: 960px) {
      .vp-wide { display: none; }
      .vp-narrow { display: inline; opacity: 0.86; }
    }
    @media (max-width: 680px) {
      .vp-narrow { opacity: 0.62; }
    }
    @media (prefers-reduced-motion: reduce) {
      .arcComet, .arcDash {
        animation: none !important;
      }
    }
"""

    return f"""<svg xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="midnightSky" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="{sky_top}"/>
      <stop offset="52%" stop-color="{sky_mid}"/>
      <stop offset="100%" stop-color="{sky_bot}"/>
    </linearGradient>
    <radialGradient id="nebulaGlow" cx="68%" cy="34%" r="58%">
      <stop offset="0%" stop-color="#8B7CFF" stop-opacity="0.20"/>
      <stop offset="55%" stop-color="#60A5FA" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#0F1020" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="pinGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFF5D4" stop-opacity="0.92"/>
      <stop offset="45%" stop-color="#F6C177" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#F6C177" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cometArc" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#93C5FD" stop-opacity="0.04"/>
      <stop offset="50%" stop-color="#E8EAF6" stop-opacity="0.54"/>
      <stop offset="100%" stop-color="#F6C177" stop-opacity="0.06"/>
    </linearGradient>
    <linearGradient id="portraitFadeGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="1"/>
      <stop offset="58%" stop-color="#FFFFFF" stop-opacity="1"/>
      <stop offset="92%" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <mask id="portraitNarrowFade" maskUnits="userSpaceOnUse" x="0" y="0" width="{pw}" height="{h}">
      <rect width="{pw}" height="{h}" fill="url(#portraitFadeGrad)"/>
    </mask>
    <g id="portraitScene" class="portraitFloat">
      <image x="0" y="0" width="{pw}" height="{h}" href="{portrait_b64}"/>
      <!-- Starlight gleam over the 4-point Gemini hairpin -->
      <circle class="fl1" cx="{rel_pin_x}" cy="{rel_pin_y}" r="24" fill="url(#pinGlow)"/>
      <g transform="translate({rel_pin_x} {rel_pin_y})">
        <path class="tw3" fill="#FFF7DE" d="M0 -9 L2.2 -2.2 L9 0 L2.2 2.2 L0 9 L-2.2 2.2 L-9 0 L-2.2 -2.2 Z"/>
      </g>
    </g>
  </defs>
  <style>{common_css}{home_extra_css}</style>

  <!-- Deep starlight sky & subtle nebula wash -->
  <rect width="100%" height="100%" fill="url(#midnightSky)"/>
  <rect width="100%" height="100%" fill="url(#nebulaGlow)"/>

  <!-- Twinkling stars, sweeping starlight comet arc & stardust -->
  <svg x="0" y="0" width="100%" height="100%" viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice">
    <g fill="none" stroke-linecap="round">
      <g transform="translate(360 285) rotate(-14) scale(1 0.38)">
        <circle cx="0" cy="0" r="520" stroke="#C4B5FD" stroke-opacity="0.11" stroke-width="1.2" stroke-dasharray="6 14" class="arcDash"/>
        <circle cx="0" cy="0" r="520" pathLength="1000" stroke="url(#cometArc)" stroke-width="2.4" stroke-dasharray="95 905" class="arcComet"/>
      </g>
      <g transform="translate(390 315) rotate(-11) scale(1 0.36)">
        <circle cx="0" cy="0" r="360" stroke="#93C5FD" stroke-opacity="0.08" stroke-width="1.0"/>
      </g>
    </g>
    <g class="stars">
{stars_svg}
    </g>
    <g class="stardust">
{dust_svg}
    </g>
  </svg>

  <!-- Right-anchored Hajimi Starlight portrait (full height on wide screens; top-anchored with bottom fade on narrow/split panes) -->
  <svg class="portraitLayer vp-wide" x="0" y="0" width="100%" height="100%" viewBox="0 0 {pw} {h}" preserveAspectRatio="xMaxYMid meet">
    <use href="#portraitScene"/>
  </svg>
  <svg class="portraitLayer vp-narrow" x="0" y="0" width="100%" height="100%" viewBox="0 0 {pw} {h}" preserveAspectRatio="xMaxYMin meet">
    <use href="#portraitScene" mask="url(#portraitNarrowFade)"/>
  </svg>
</svg>
"""


def build_home_mist_svg(living: bool = False) -> str:
    """Build low-glare morning-mist pure-vector Home wallpaper with sweeping starlight arcs."""
    common_css = LIVING_COMMON_ANIM_CSS if living else STATIC_COMMON_CSS
    stars_svg = _make_stars_svg("light", seed=808, count=38, max_y=700, living=living)
    dust_svg = _make_stardust_svg("light", seed=909, count=14, max_y=640, living=living)
    if living:
        mist_css = """
    @keyframes arcFlow {
      from { stroke-dashoffset: 0; }
      to   { stroke-dashoffset: -1000; }
    }
    @keyframes arcFlowRev {
      from { stroke-dashoffset: 0; }
      to   { stroke-dashoffset: 1000; }
    }
    @keyframes mistDrift {
      0%, 100% { opacity: 0.78; }
      50%      { opacity: 1; }
    }
    .arcCometA { animation: arcFlow 24s linear infinite; }
    .arcCometB { animation: arcFlowRev 30s linear infinite; }
    .mistDrift { animation: mistDrift 16s ease-in-out infinite; }
    @media (prefers-reduced-motion: reduce) {
      .arcCometA, .arcCometB, .mistDrift {
        animation: none !important;
      }
    }
"""
    else:
        mist_css = """
    .mistDrift { opacity: 0.90; }
    @media (prefers-reduced-motion: reduce) {
      .arcCometA, .arcCometB, .mistDrift {
        animation: none !important;
      }
    }
"""
    return f"""<svg xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="mistSky" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#CCD6E6"/>
      <stop offset="52%" stop-color="#D7E0EC"/>
      <stop offset="100%" stop-color="#C8D3E3"/>
    </linearGradient>
    <radialGradient id="mistBloomA" cx="78%" cy="24%" r="54%">
      <stop offset="0%" stop-color="#6D5CE7" stop-opacity="0.11"/>
      <stop offset="52%" stop-color="#3B82F6" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#D2DBE8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="mistBloomB" cx="18%" cy="80%" r="48%">
      <stop offset="0%" stop-color="#B45309" stop-opacity="0.075"/>
      <stop offset="54%" stop-color="#6D5CE7" stop-opacity="0.03"/>
      <stop offset="100%" stop-color="#D2DBE8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="mistRingA" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4A43C6" stop-opacity="0.05"/>
      <stop offset="48%" stop-color="#4A43C6" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#B45309" stop-opacity="0.07"/>
    </linearGradient>
    <linearGradient id="mistRingB" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#B45309" stop-opacity="0.28"/>
      <stop offset="52%" stop-color="#2563EB" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#4A43C6" stop-opacity="0.04"/>
    </linearGradient>
    <linearGradient id="mistComet" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#4A43C6" stop-opacity="0.04"/>
      <stop offset="50%" stop-color="#3B49C6" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="#B45309" stop-opacity="0.08"/>
    </linearGradient>
  </defs>
  <style>{common_css}{mist_css}</style>

  <!-- Calm low-glare morning-mist canvas -->
  <rect width="100%" height="100%" fill="url(#mistSky)"/>
  <rect width="100%" height="100%" fill="url(#mistBloomA)"/>
  <rect width="100%" height="100%" fill="url(#mistBloomB)"/>

  <svg x="0" y="0" width="100%" height="100%" viewBox="0 0 1344 756" preserveAspectRatio="xMidYMid slice">
    <!-- Sweeping celestial starlight arcs -->
    <g class="mistDrift" fill="none" stroke-linecap="round">
      <g transform="translate(990 250) rotate(-18) scale(1 0.36)">
        <circle cx="0" cy="0" r="560" stroke="url(#mistRingA)" stroke-width="1.5"/>
        <circle cx="0" cy="0" r="560" pathLength="1000" stroke="url(#mistComet)" stroke-width="2.6" stroke-dasharray="95 905" class="arcCometA"/>
      </g>
      <g transform="translate(990 250) rotate(-18) scale(1 0.36)">
        <circle cx="0" cy="0" r="410" stroke="url(#mistRingB)" stroke-width="1.15" stroke-dasharray="7 12"/>
        <circle cx="0" cy="0" r="410" pathLength="1000" stroke="url(#mistComet)" stroke-width="2.0" stroke-dasharray="70 930" class="arcCometB"/>
      </g>
      <ellipse cx="290" cy="590" rx="440" ry="135" transform="rotate(-14 290 590)" stroke="#4A43C6" stroke-opacity="0.16" stroke-width="1.15"/>
    </g>

    <!-- Corner constellation hairlines (clean geometric accent) -->
    <g fill="none" stroke="#4A43C6" stroke-opacity="0.16" stroke-width="1" stroke-linecap="round">
      <path d="M74,114 L126,90 L182,118 L228,96"/>
      <path d="M1116,646 L1168,618 L1224,640 L1270,612"/>
    </g>
    <g fill="#4A43C6" fill-opacity="0.34">
      <circle cx="74" cy="114" r="2.2"/>
      <circle cx="126" cy="90" r="2.6"/>
      <circle cx="182" cy="118" r="2.0"/>
      <circle cx="228" cy="96" r="2.4"/>
      <circle cx="1116" cy="646" r="2.2"/>
      <circle cx="1168" cy="618" r="2.5"/>
      <circle cx="1224" cy="640" r="2.0"/>
      <circle cx="1270" cy="612" r="2.3"/>
    </g>

    <g class="stars">
{stars_svg}
    </g>
    <g class="stardust">
{dust_svg}
    </g>
  </svg>
</svg>
"""


def build_chat_mist_svg(living: bool = False) -> str:
    """Build ultra-lightweight (~4 KB) pure-vector Chat wallpaper for Hajimi Mist."""
    if living:
        style_block = """    <style>
      .cm-drift { animation: cmDrift 19s ease-in-out infinite; }
      .cm-pulse { animation: cmPulse 11s ease-in-out infinite; }
      @keyframes cmDrift {
        0%, 100% { opacity: 0.78; }
        50%      { opacity: 1; }
      }
      @keyframes cmPulse {
        0%, 100% { opacity: 0.56; }
        50%      { opacity: 0.94; }
      }
      @media (prefers-reduced-motion: reduce) {
        .cm-drift, .cm-pulse { animation: none !important; }
      }
    </style>"""
    else:
        style_block = """    <style>
      .cm-drift { opacity: 0.90; }
      .cm-pulse { opacity: 0.78; }
      @media (prefers-reduced-motion: reduce) {
        .cm-drift, .cm-pulse { animation: none !important; }
      }
    </style>"""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
  <defs>
    <radialGradient id="cm-bg1" cx="82%" cy="20%" r="52%">
      <stop offset="0%" stop-color="#4A43C6" stop-opacity="0.10"/>
      <stop offset="52%" stop-color="#2563EB" stop-opacity="0.045"/>
      <stop offset="100%" stop-color="#D2DBE8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cm-bg2" cx="16%" cy="84%" r="48%">
      <stop offset="0%" stop-color="#B45309" stop-opacity="0.065"/>
      <stop offset="54%" stop-color="#4A43C6" stop-opacity="0.025"/>
      <stop offset="100%" stop-color="#D2DBE8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cm-ring-a" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2563EB" stop-opacity="0.05"/>
      <stop offset="48%" stop-color="#4A43C6" stop-opacity="0.30"/>
      <stop offset="100%" stop-color="#B45309" stop-opacity="0.06"/>
    </linearGradient>
    <linearGradient id="cm-ring-b" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#B45309" stop-opacity="0.24"/>
      <stop offset="50%" stop-color="#2563EB" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#4A43C6" stop-opacity="0.03"/>
    </linearGradient>
{style_block}
  </defs>

  <rect width="1600" height="1000" fill="#D2DBE8" fill-opacity="0.80"/>
  <rect width="1600" height="1000" fill="url(#cm-bg1)"/>
  <rect width="1600" height="1000" fill="url(#cm-bg2)"/>

  <!-- Sweeping pure-vector starlight arcs (reading area stays completely clean) -->
  <g class="cm-drift" fill="none" stroke-linecap="round">
    <ellipse cx="1230" cy="335" rx="680" ry="228" transform="rotate(-21 1230 335)" stroke="url(#cm-ring-a)" stroke-width="1.5"/>
    <ellipse cx="1230" cy="335" rx="510" ry="168" transform="rotate(-21 1230 335)" stroke="url(#cm-ring-b)" stroke-width="1.2" stroke-dasharray="7 12"/>
    <ellipse cx="330" cy="765" rx="520" ry="162" transform="rotate(-17 330 765)" stroke="#4A43C6" stroke-opacity="0.20" stroke-width="1.2"/>
  </g>

  <!-- Subtle corner constellation lines & 4-point star glints (strictly clear of center text) -->
  <g fill="none" stroke="#4A43C6" stroke-opacity="0.16" stroke-width="1" stroke-linecap="round">
    <path d="M92,144 L148,118 L206,150"/>
    <path d="M1394,812 L1452,782 L1504,808"/>
  </g>
  <g class="cm-pulse">
    <path d="M148,110 Q148,118 156,118 Q148,118 148,126 Q148,118 140,118 Q148,118 148,110 Z" fill="#4A43C6" fill-opacity="0.46"/>
    <path d="M1452,774 Q1452,782 1460,782 Q1452,782 1452,790 Q1452,782 1444,782 Q1452,782 1452,774 Z" fill="#B45309" fill-opacity="0.46"/>
    <circle cx="92" cy="144" r="2.2" fill="#2563EB" fill-opacity="0.44"/>
    <circle cx="206" cy="150" r="2.0" fill="#B45309" fill-opacity="0.42"/>
    <circle cx="1394" cy="812" r="2.0" fill="#2563EB" fill-opacity="0.42"/>
    <circle cx="1504" cy="808" r="2.2" fill="#4A43C6" fill-opacity="0.44"/>
  </g>
</svg>
"""


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Hajimi Starlight SVG wallpapers.")
    parser.add_argument(
        "--living",
        action="store_true",
        help="Include continuous infinite CSS keyframe animations (default: static zero-idle-repaint mode).",
    )
    args = parser.parse_args()
    living = bool(args.living)

    # Decode chat-light.webp once for both chat-light.svg and home-light.svg
    chat_light_im = Image.open(ASSETS_DIR / "chat-light.webp").convert("RGB")

    with ThreadPoolExecutor(max_workers=min(4, os.cpu_count() or 4)) as pool:
        fut_chat_dark = pool.submit(
            build_framed_wallpaper_svg,
            ASSETS_DIR / "chat-dark.webp",
            mode="dark",
            is_home=False,
            strip_w=420,
            seed_offset=0,
            living=living,
        )
        fut_chat_light = pool.submit(
            build_framed_wallpaper_svg,
            ASSETS_DIR / "chat-light.webp",
            mode="light",
            is_home=False,
            strip_w=368,
            seed_offset=100,
            living=living,
            src_im=chat_light_im,
        )
        fut_home_dark = pool.submit(
            build_home_dark_svg,
            ASSETS_DIR / "home-wallpaper.webp",
            living=living,
        )
        fut_home_light = pool.submit(
            build_framed_wallpaper_svg,
            ASSETS_DIR / "chat-light.webp",
            mode="light",
            is_home=True,
            strip_w=368,
            seed_offset=200,
            living=living,
            src_im=chat_light_im,
        )
        home_mist = build_home_mist_svg(living=living)
        chat_mist = build_chat_mist_svg(living=living)
        outputs: dict[str, str] = {
            "chat-dark.svg": fut_chat_dark.result(),
            "chat-light.svg": fut_chat_light.result(),
            "home-dark.svg": fut_home_dark.result(),
            "home-light.svg": fut_home_light.result(),
            "home-mist.svg": home_mist,
            "chat-mist.svg": chat_mist,
        }

    mode_str = "living" if living else "static zero-repaint"
    for fname, svg_text in outputs.items():
        ET.fromstring(svg_text)
        out_path = ASSETS_DIR / fname
        out_path.write_text(svg_text, encoding="utf-8")
        print(f"Wrote {out_path.name:16s} ({out_path.stat().st_size / 1024:6.1f} KB) [XML OK, {mode_str}]")


if __name__ == "__main__":
    main()
