import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

// Load PET_SHARED_CSS directly from src/petView.ts
const petCssMatch = fs.readFileSync('src/petView.ts', 'utf-8').match(/export const PET_SHARED_CSS = `([\s\S]*?)`;/);
const sharedCss = petCssMatch ? petCssMatch[1] : '';

const uiDir = process.env.HAJIMI_UI_OUT || path.resolve('..', 'ui');
fs.mkdirSync(uiDir, { recursive: true });

// 1. Bundle stage.html (Official MCP App aux_pane / global view)
const stageJs = (
  await esbuild.build({
    entryPoints: ['src/stageEntry.ts'],
    bundle: true,
    format: 'iife',
    target: ['es2020'],
    minify: true,
    write: false,
  })
).outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');

const stageCss = `
  :root {
    --bg: var(--color-background-primary, #0F1020);
    --surface: rgba(22, 24, 48, 0.72);
    --surface-2: rgba(28, 31, 62, 0.78);
    --fg: var(--color-text-primary, #E8EAF6);
    --muted: var(--color-text-secondary, #949CC2);
    --subtle: #7A82A8;
    --border: var(--color-border-primary, rgba(167, 155, 255, 0.22));
    --chip-bg: rgba(20, 22, 44, 0.66);
    --tile-bg: rgba(16, 18, 36, 0.64);
    --stage-grad: radial-gradient(circle at 50% 42%, rgba(139, 124, 255, 0.20), rgba(15, 16, 32, 0.94));
    --shadow: 0 10px 28px rgba(5, 6, 18, 0.36);
  }
  html[data-theme="light"] {
    --bg: var(--color-background-primary, #F4F5FB);
    --surface: rgba(255, 255, 255, 0.88);
    --surface-2: rgba(246, 247, 253, 0.96);
    --fg: var(--color-text-primary, #1E2242);
    --muted: var(--color-text-secondary, #5B6285);
    --subtle: #6E7699;
    --border: var(--color-border-primary, rgba(109, 92, 231, 0.20));
    --chip-bg: rgba(255, 255, 255, 0.84);
    --tile-bg: rgba(244, 245, 253, 0.90);
    --stage-grad: radial-gradient(circle at 50% 42%, rgba(139, 124, 255, 0.14), rgba(239, 241, 252, 0.96));
    --shadow: 0 10px 24px rgba(54, 60, 108, 0.10);
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0;
    background: var(--bg); color: var(--fg);
    font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif);
    font-size: 12.5px; line-height: 1.45;
  }
  .shell {
    max-width: 1080px;
    margin: 0 auto;
    padding: 16px 18px 26px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  /* Header HUD */
  .hud {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding-bottom: 2px;
  }
  .hud-l { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .hud-r { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .star { color: #F6C177; font-size: 15px; text-shadow: 0 0 10px rgba(246,193,119,0.55); }
  .title { font-weight: 700; font-size: 15px; letter-spacing: 0.2px; }
  .badge {
    font-size: 10.5px; font-weight: 600;
    padding: 2px 9px; border-radius: 999px;
    background: rgba(139,124,255,0.20);
    border: 1px solid rgba(139,124,255,0.45);
    color: var(--fg);
  }
  .model-tag {
    font-size: 10.5px; color: #C4B5FD;
    padding: 2px 8px; border-radius: 999px;
    background: rgba(139,124,255,0.10);
    border: 1px solid var(--border);
  }
  html[data-theme="light"] .model-tag { color: #5B4BD6; }
  .btn-sm {
    border: 1px solid rgba(184,174,255,0.34);
    background: linear-gradient(135deg, rgba(139,124,255,0.20), rgba(96,165,250,0.14));
    color: var(--fg); border-radius: 999px;
    padding: 4px 11px; font-size: 11px; font-weight: 600; cursor: pointer;
    transition: transform 0.12s ease, border-color 0.15s ease;
  }
  .btn-sm:hover { border-color: rgba(196,181,253,0.72); transform: translateY(-1px); }
  .btn-sm.gold {
    border-color: rgba(246,193,119,0.46);
    background: linear-gradient(135deg, rgba(246,193,119,0.18), rgba(139,124,255,0.12));
  }
  html[data-theme="light"] .btn-sm { border-color: rgba(109,92,231,0.28); }

  /* Hero Interactive Stage */
  .hero-grid {
    display: grid;
    grid-template-columns: 344px minmax(0, 1fr);
    gap: 12px;
    align-items: stretch;
  }
  @media (max-width: 820px) {
    .hero-grid { grid-template-columns: 1fr; }
  }
  .hero-stage-box {
    position: relative;
    border-radius: 16px;
    border: 1px solid var(--border);
    background: var(--stage-grad);
    box-shadow: var(--shadow);
    padding: 10px 12px 12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    overflow: visible;
    min-height: 274px;
    transition: min-height 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .hero-stage-box:has(.pet-stage.show-card) {
    min-height: 540px;
  }
  .composer-edge {
    width: 100%;
    margin-top: 6px;
    padding: 6px 10px;
    border-radius: 10px;
    background: var(--surface);
    border: 1px solid var(--border);
    color: var(--muted);
    font-size: 10px;
    text-align: center;
  }
  .hero-panel {
    border-radius: 16px;
    border: 1px solid var(--border);
    background: var(--surface);
    box-shadow: var(--shadow);
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 11px;
    min-width: 0;
  }
  .panel-block { display: flex; flex-direction: column; gap: 7px; }
  .panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11px;
    font-weight: 700;
    color: var(--muted);
  }
  .mini-pill {
    border: 1px solid var(--border);
    background: var(--chip-bg);
    color: var(--muted);
    border-radius: 999px;
    padding: 2px 9px;
    font-size: 10px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.14s ease;
  }
  .mini-pill:hover { color: var(--fg); border-color: rgba(196,181,253,0.62); }
  .mini-pill.active {
    background: rgba(139,124,255,0.24);
    border-color: rgba(139,124,255,0.68);
    color: var(--fg);
  }
  .mini-pill.clone-btn.active {
    background: rgba(52,211,153,0.18);
    border-color: rgba(52,211,153,0.62);
    color: #6EE7B7;
  }
  html[data-theme="light"] .mini-pill.clone-btn.active { color: #047857; }

  .persona-chips {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  @media (max-width: 640px) {
    .persona-chips { grid-template-columns: repeat(auto-fill, minmax(145px, 1fr)); }
  }
  .p-chip {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 5px 8px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--chip-bg);
    color: var(--fg);
    cursor: pointer;
    text-align: left;
    min-width: 0;
    transition: transform 0.12s ease, border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .p-chip:hover {
    transform: translateY(-1px);
    border-color: var(--chip-c, #8B7CFF);
  }
  .p-chip.active {
    border-color: var(--chip-c, #8B7CFF);
    background: linear-gradient(135deg, color-mix(in srgb, var(--chip-c) 22%, transparent), color-mix(in srgb, var(--chip-c2) 12%, transparent));
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--chip-c) 45%, transparent), 0 4px 12px color-mix(in srgb, var(--chip-c) 22%, transparent);
  }
  .p-chip img { width: 30px; height: 30px; object-fit: contain; flex-shrink: 0; }
  .p-chip-txt { display: flex; flex-direction: column; min-width: 0; }
  .p-chip-txt strong { font-size: 10.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .p-chip-txt small { font-size: 9px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .pills { display: flex; flex-wrap: wrap; gap: 5px; }
  .pill {
    border: 1px solid var(--border);
    background: var(--chip-bg);
    color: var(--muted);
    border-radius: 999px;
    padding: 3px 10px;
    font-size: 10.5px;
    cursor: pointer;
    transition: all 0.14s ease;
  }
  .pill:hover { color: var(--fg); border-color: rgba(196,181,253,0.58); }
  .pill.active {
    background: rgba(139,124,255,0.28);
    border-color: rgba(139,124,255,0.72);
    color: var(--fg);
    font-weight: 600;
  }

  .kpi-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
  @media (max-width: 560px) { .kpi-grid { grid-template-columns: 1fr; } }
  .kpi {
    background: var(--tile-bg);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 7px 9px;
    min-width: 0;
  }
  .kpi-top { display: flex; justify-content: space-between; align-items: center; gap: 4px; margin-bottom: 1px; }
  .k-name { font-size: 9.5px; color: var(--muted); white-space: nowrap; }
  .k-pct { font-size: 10.5px; font-weight: 700; color: #8B7CFF; font-variant-numeric: tabular-nums; }
  .k-pct.gold { color: #F6C177; }
  .kpi-val { font-size: 11.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
  .kpi-sub { font-size: 9px; color: var(--subtle); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }

  /* Full 5x8 Gallery */
  .gallery-wrap { display: flex; flex-direction: column; gap: 12px; }
  .gallery-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding: 2px 2px 0;
  }
  .gh-l { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
  .gh-l h2 { margin: 0; font-size: 14px; font-weight: 700; }
  .gh-count {
    font-size: 10px; font-weight: 600;
    color: #C4B5FD;
    padding: 1px 8px; border-radius: 999px;
    background: rgba(139,124,255,0.14);
    border: 1px solid var(--border);
  }
  html[data-theme="light"] .gh-count { color: #5B4BD6; }
  .gh-tip { font-size: 10.5px; color: var(--muted); }

  .gallery-group { display: flex; flex-direction: column; gap: 9px; }
  .group-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 2px;
  }
  .group-title { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; }
  .group-title i { font-style: normal; color: #8B7CFF; }
  .family-claude .group-title i { color: #D97757; }
  .group-badge { font-size: 10px; color: var(--muted); }

  .persona-list { display: flex; flex-direction: column; gap: 10px; }
  .persona-card {
    border-radius: 14px;
    border: 1px solid var(--border);
    border-top: 2.5px solid var(--card-c, #8B7CFF);
    background: var(--surface);
    box-shadow: var(--shadow);
    padding: 11px 12px 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .pc-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }
  .pc-identity { display: flex; align-items: center; gap: 9px; min-width: 0; }
  .pc-avatar {
    width: 40px; height: 40px;
    border-radius: 10px;
    background: radial-gradient(circle at 50% 45%, color-mix(in srgb, var(--card-c) 26%, transparent), var(--tile-bg));
    border: 1px solid color-mix(in srgb, var(--card-c) 45%, transparent);
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
  }
  .pc-avatar img { width: 34px; height: 34px; object-fit: contain; }
  .pc-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .pc-name { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .pc-emblem { color: var(--card-c, #8B7CFF); font-size: 12px; }
  .pc-name strong { font-size: 13px; font-weight: 700; }
  .pc-role {
    font-size: 9.5px; font-weight: 600;
    padding: 1px 7px; border-radius: 999px;
    background: color-mix(in srgb, var(--card-c) 18%, transparent);
    border: 1px solid color-mix(in srgb, var(--card-c) 42%, transparent);
    color: var(--fg);
  }
  .pc-sub { font-size: 10px; color: var(--muted); }
  .pc-try-btn {
    border: 1px solid color-mix(in srgb, var(--card-c) 48%, transparent);
    background: color-mix(in srgb, var(--card-c) 16%, transparent);
    color: var(--fg);
    border-radius: 999px;
    padding: 4px 12px;
    font-size: 10.5px;
    font-weight: 600;
    cursor: pointer;
    transition: transform 0.12s ease, background 0.15s ease;
  }
  .pc-try-btn:hover {
    transform: translateY(-1px);
    background: color-mix(in srgb, var(--card-c) 28%, transparent);
  }

  .action-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 7px;
  }
  @media (max-width: 640px) {
    .action-grid { grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); }
  }
  .action-tile {
    position: relative;
    border-radius: 11px;
    border: 1px solid var(--border);
    background: var(--tile-bg);
    color: var(--fg);
    padding: 7px 6px 6px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    cursor: pointer;
    transition: transform 0.14s ease, border-color 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
  }
  .action-tile:hover {
    transform: translateY(-2px);
    border-color: color-mix(in srgb, var(--card-c) 72%, transparent);
    box-shadow: 0 6px 16px color-mix(in srgb, var(--card-c) 24%, transparent);
  }
  .action-tile.active {
    border-color: var(--card-c, #8B7CFF);
    background: linear-gradient(180deg, color-mix(in srgb, var(--card-c) 22%, transparent), var(--tile-bg));
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--card-c) 55%, transparent), 0 8px 18px color-mix(in srgb, var(--card-c) 28%, transparent);
  }
  .t-stage {
    position: relative;
    width: 72px;
    height: 72px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    overflow: visible;
  }
  .t-stage img,
  .t-stage .t-cv {
    width: 68px;
    height: 68px;
    object-fit: contain;
    display: block;
    filter: brightness(0.88) contrast(1.08) saturate(1.06) drop-shadow(0 0 8px color-mix(in srgb, var(--card-c, #8B7CFF) 32%, transparent)) drop-shadow(0 4px 8px rgba(4, 5, 16, 0.55));
    transition: filter 0.3s ease;
    transform-origin: 50% 92%;
    -webkit-user-drag: none;
  }
  .t-stage .t-cv {
    position: absolute;
    left: 2px;
    bottom: 0;
    display: none;
    pointer-events: none;
  }
  .t-stage .t-cv.active { display: block; }
  html[data-theme="light"] .t-stage img,
  html[data-theme="light"] .t-stage .t-cv {
    filter: brightness(1.09) contrast(0.95) saturate(1.07) drop-shadow(0 4px 8px rgba(86, 92, 148, 0.20));
  }
  .p-chip img, .pc-avatar img {
    filter: brightness(0.90) contrast(1.06);
    transition: filter 0.3s ease;
  }
  html[data-theme="light"] .p-chip img, html[data-theme="light"] .pc-avatar img {
    filter: brightness(1.08) contrast(0.96);
  }
  .t-label { font-size: 11px; font-weight: 700; line-height: 1.25; margin-top: 2px; }
  .t-hint { font-size: 9px; color: var(--subtle); line-height: 1.2; }

  .t-fx {
    position: absolute;
    pointer-events: none;
    font-weight: 700;
    z-index: 2;
    opacity: 0;
  }
  .t-fx-thinking { right: 4px; top: 4px; color: #C4A7FF; font-size: 12px; opacity: 0.9; animation: hjFloatBob 1.9s ease-in-out infinite; }
  .t-fx-coding   { right: 1px; top: 6px; color: #8EEAC5; font-size: 8.5px; font-family: ui-monospace, SFMono-Regular, monospace; animation: hjSparkUp 1.8s ease-out infinite; }
  .t-fx-reading  { left: 4px; top: 8px; color: #60A5FA; font-size: 10px; animation: hjSparkUp 2.3s ease-out infinite; }
  .t-fx-celebrate { right: 2px; top: 5px; color: #F6C177; font-size: 11px; animation: hjSparkUp 1.3s ease-out infinite; }
  .t-fx-error    { right: 3px; top: 6px; font-size: 10px; opacity: 0.95; animation: hjFloatBob 1.4s ease-in-out infinite; }
  .t-fx-sleepy   { right: 4px; top: 8px; color: #C4B5FD; font-size: 10px; animation: hjZzz 2.7s ease-in-out infinite; }
  .t-seal-floor {
    position: absolute;
    left: 50%;
    bottom: 0;
    width: 56px;
    height: 14px;
    margin-left: -28px;
    border-radius: 50%;
    border: 1px solid color-mix(in srgb, var(--card-c, #38BDF8) 85%, #38BDF8);
    box-shadow: 0 0 8px color-mix(in srgb, var(--card-c, #38BDF8) 55%, transparent);
    pointer-events: none;
    animation: hjSealFloor 1.4s ease-out infinite;
  }
  .t-poof {
    position: absolute;
    width: 14px;
    height: 11px;
    border-radius: 999px;
    background: radial-gradient(circle, rgba(248, 250, 255, 0.92), rgba(203, 213, 255, 0.56));
    pointer-events: none;
  }
  .t-poof-l { left: 2px;  bottom: 20px; animation: hjTilePoofL 1.4s ease-out infinite; }
  .t-poof-r { right: 2px; bottom: 20px; animation: hjTilePoofR 1.4s ease-out 0.1s infinite; }
  .t-pack-snap {
    position: absolute;
    left: 50%;
    bottom: 18px;
    margin-left: -6px;
    font-size: 13px;
    color: #FDE047;
    text-shadow: 0 0 8px rgba(246, 193, 119, 0.9);
    pointer-events: none;
    animation: hjPackSnap 1.38s ease-out infinite;
  }
  .t-pack-note {
    position: absolute;
    left: 4px;
    top: 10px;
    font-size: 10px;
    color: #F6C177;
    pointer-events: none;
    animation: hjPackNote 1.38s ease-out infinite;
  }

  /* Genuine micro-animations on all 50 gallery tiles */
  .action-tile[data-mood="idle"] .t-stage img { animation: hjBreath 3.4s ease-in-out infinite; }
  .action-tile[data-mood="thinking"] .t-stage img { animation: hjThinkSway 2.6s ease-in-out infinite; }
  .action-tile[data-mood="coding"] .t-stage img { animation: hjTyping 0.56s ease-in-out infinite; }
  .action-tile[data-mood="reading"] .t-stage img { animation: hjBreath 2.8s ease-in-out infinite; }
  .action-tile[data-mood="running"] .t-stage img { animation: hjTileRunBounce 0.48s ease-in-out infinite; }
  .action-tile[data-mood="summoning"] .t-stage img { animation: hjSealPulse 0.76s ease-in-out infinite; filter: brightness(0.95) drop-shadow(0 0 9px rgba(56, 189, 248, 0.65)); }
  .action-tile[data-mood="compacting"] .t-stage img { animation: hjPackBob 1.38s ease-in-out infinite; }
  .action-tile[data-mood="celebrate"] .t-stage img { animation: hjTileJump 1.05s ease-in-out infinite; }
  .action-tile[data-mood="error"] .t-stage img { animation: hjShake 1.15s ease-in-out infinite; }
  .action-tile[data-mood="sleepy"] .t-stage img { animation: hjSleepBreath 4.2s ease-in-out infinite; }

  @keyframes hjTilePoofL {
    0%   { opacity: 0; transform: translate(8px, 4px) scale(0.3); }
    24%  { opacity: 0.92; transform: translate(0, 0) scale(1); }
    100% { opacity: 0; transform: translate(-10px, -8px) scale(1.3); }
  }
  @keyframes hjTilePoofR {
    0%   { opacity: 0; transform: translate(-8px, 4px) scale(0.3); }
    24%  { opacity: 0.92; transform: translate(0, 0) scale(1); }
    100% { opacity: 0; transform: translate(10px, -8px) scale(1.3); }
  }
  @keyframes hjTilePageL {
    0%   { opacity: 0; transform: translate(-4px, -4px) rotate(-14deg); }
    20%  { opacity: 0.95; }
    62%  { opacity: 0.85; transform: translate(24px, 0) rotate(0deg) scale(0.4); }
    78%, 100% { opacity: 0; }
  }
  @keyframes hjTilePageR {
    0%   { opacity: 0; transform: translate(4px, -4px) rotate(14deg); }
    20%  { opacity: 0.95; }
    62%  { opacity: 0.85; transform: translate(-24px, 0) rotate(0deg) scale(0.4); }
    78%, 100% { opacity: 0; }
  }

  @keyframes hjTileRunBounce {
    0%, 100% { transform: none; }
  }
  @keyframes hjTileStride {
    0%, 100% { transform: none; }
  }
  @keyframes hjTileJump {
    0%, 100% { transform: translateY(0px); }
    40%      { transform: translateY(-9px); }
    72%      { transform: translateY(0px); }
  }

  /* Recent Lifecycle Events */
  .hist {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 9px 12px;
  }
  .hist-head { font-size: 11px; color: var(--muted); font-weight: 700; margin-bottom: 6px; }
  .hist ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
  .hist li { display: flex; align-items: center; gap: 7px; font-size: 11px; }
  .hist li.empty { color: var(--subtle); font-style: italic; }
  .hist li i { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
  .hist li span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .h-tool { color: #F6C177; font-family: ui-monospace, SFMono-Regular, monospace; font-size: 10px; }
  html[data-theme="light"] .h-tool { color: #B45309; }
  .hist li time { color: var(--subtle); font-size: 10px; flex-shrink: 0; font-variant-numeric: tabular-nums; }

  @media (prefers-reduced-motion: reduce) {
    .action-tile .t-stage img, .action-tile .t-fx, .action-tile .t-seal-floor, .action-tile .t-poof, .action-tile .t-pack-snap, .action-tile .t-pack-note { animation: none !important; }
  }
  ${sharedCss}
`;

const stageHtml = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>Hajimi Starlight</title><style>${stageCss}</style></head>
<body><div id="app"></div><script>${stageJs}</script></body>
</html>`;
fs.writeFileSync(path.join(uiDir, 'stage.html'), stageHtml, 'utf-8');

// 2. Bundle overlay.html (Lightweight transparent macOS floating widget)
const overlayJs = (
  await esbuild.build({
    entryPoints: ['src/overlayEntry.ts'],
    bundle: true,
    format: 'iife',
    target: ['es2020'],
    minify: true,
    write: false,
  })
).outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');

const overlayCss = `
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0;
    width: 100%; height: 100%;
    overflow: hidden;
    background: transparent !important;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
    pointer-events: none;
  }
  #app {
    width: 100%; height: 100%;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 390px;
    pointer-events: none;
  }
  ${sharedCss}
`;

const overlayHtml = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>Hajimi Starlight Overlay</title><style>${overlayCss}</style></head>
<body><div id="app"></div><script>${overlayJs}</script></body>
</html>`;
fs.writeFileSync(path.join(uiDir, 'overlay.html'), overlayHtml, 'utf-8');

console.log(`Built stage.html (${Buffer.byteLength(stageHtml)} B) & overlay.html (${Buffer.byteLength(overlayHtml)} B)`);
