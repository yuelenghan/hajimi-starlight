<p align="center">
  <img src="assets/logo.png" alt="Hajimi Starlight Logo" width="128" />
</p>

<h1 align="center">✦ Hajimi Starlight (哈基米星夜)</h1>

<p align="center">
  <strong>Live AI coding companion pet & dual-mode Starlight theme plugin for Google Antigravity</strong><br/>
  6 model-matched personas · 14 live hook-driven animations · Real Context & quota telemetry · Native macOS floating overlay + MCP sidebar stage · Full EN / 中文 support
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MITNC--1.0-red.svg" alt="License: MITNC-1.0" /></a>
</p>

<p align="center">
  <a href="#quick-install">Quick Install</a> •
  <a href="#meet-the-cast">Meet the Cast</a> •
  <a href="#features">Features</a> •
  <a href="#controls--interactions">Controls</a> •
  <a href="README.zh-CN.md">简体中文文档</a>
</p>

---

## Meet the Cast

Hajimi Starlight automatically switches personas based on the active model in your Google Antigravity session — and you can preview or pin any character anytime from the companion panel.

| <img src="assets/pet/idle_open.png" width="88" /> | <img src="assets/pet/personas/carbon/idle_open.png" width="88" /> | <img src="assets/pet/personas/helium/idle_open.png" width="88" /> | <img src="assets/pet/personas/hydrogen/idle_open.png" width="88" /> | <img src="assets/pet/personas/opus/idle_open.png" width="88" /> | <img src="assets/pet/personas/sonnet/idle_open.png" width="88" /> |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **Starlight Hajimi**<br/>`Gemini Neon`<br/>Flagship Architect | **Silver Carbon**<br/>`Gemini Carbon`<br/>Hardcore Engineer | **Mint Helium**<br/>`Gemini Helium`<br/>Turbo Executor | **Sky Hydrogen**<br/>`Gemini Hydrogen`<br/>Agile Vanguard | **Scholar Opus**<br/>`Claude Opus`<br/>Deep Reasoner | **Graceful Sonnet**<br/>`Claude Sonnet`<br/>All-Round Partner |

---

## Features

- **100% Official Antigravity Plugin Spec** — Zero `app.asar` patching; survives client updates cleanly.
- **6 Model-Matched Personas & Wardrobe**
  - Automatic persona switching across **Gemini Neon, Carbon, Helium, Hydrogen** and **Claude Opus, Sonnet**.
  - **Star Commander** outfit activates automatically in Orchestrator Planner mode with a 360° Sailor-style spin transformation (`handoff_commander` / `handoff_executor`).
  - **4 Festival Outfits** included: Christmas, Spring Koi, Mid-Autumn, and Halloween (auto-switch or manual preview).
- **14 Real Hook-Driven Animations (No Blind Loops)**
  - Driven directly by Antigravity lifecycle hooks (`SessionStart`, `PreInvocation`, `PreToolUse`, `PostToolUse`, `PostInvocation`, `Stop`):
  - `idle`, `thinking` (temperament-paced per model), `coding`, `reading` (downward-gaze page-flipping), `running` (hand-crank sewing table), `drawing`, `summoning` (subagent clones), `compacting`, `bg_tasks`, `handoff_commander`, `handoff_executor`, `celebrate`, `error`, and `sleepy`.
  - Smooth 60 FPS canvas sprite rendering with head-locked stabilization.
- **Real Telemetry Perch (Zero Fake Numbers)**
  - **Context bar**: Reads active session `transcript.jsonl` token usage with color transitions (75% honey gold, 90% sakura pink).
  - **5-hour & Weekly Quota**: Reads real `agy usage --json` quotas (45s cache, one-click manual refresh, live reset countdowns, and low-quota alerts).
  - **Multi-Session Switcher**: Click any active session in the detail card to pin/unpin or auto-follow.
- **Two Companion Modes**
  1. **Native macOS Floating Desktop Overlay** (`overlay/HajimiOverlay.swift`): Transparent click-through desktop pet that tracks your Antigravity window (or stays always-on-top), remembers its dragged position, collapses into a tiny `✦` star orb, and includes a menu bar controller.
  2. **Official MCP App Sidebar Stage** (`server/hajimi_mcp.py`): Embedded directly in Antigravity's sidebar with a full 6-persona × 14-action interactive gallery.
- **Dual-Mode Watercolor Starlight Themes**
  - Dark (`themes/hajimi-starlight-dark.json`) and Light (`themes/hajimi-starlight-light.json`) themes with soft falling stardust chat-column wallpapers that never obscure queued messages.
- **Full Bilingual Localization** — English (default) and Simplified Chinese (`EN` / `中文`), toggleable with one click.

---

## Quick Install

### Prerequisites

- **Google Antigravity** installed
- **Python 3.10+**
- **macOS** with Xcode Command Line Tools (`xcode-select --install`) for the optional floating desktop overlay *(the theme, hooks, and MCP sidebar companion work on any OS with Python 3)*

### One-Command Install

```bash
git clone https://github.com/yuelenghan/hajimi-starlight.git
cd hajimi-starlight
./install.sh
```

`install.sh` will automatically:
1. Install the plugin to `~/.gemini/config/plugins/hajimi-starlight`.
2. Ensure the Python `mcp` package is available (creating a local `.venv` only if needed) and wire up `hooks.json` & `mcp_config.json`.
3. On macOS, compile the native floating companion binary (`bin/hajimi-overlay`) via `swiftc`.

### Activate & Use

1. **Reload / restart Antigravity** so it discovers the plugin and lifecycle hooks.
2. **Apply the theme**: Open **Settings → Appearance → Preset** and select **Hajimi Starlight** (adapts automatically to Dark & Light modes).
3. **Open the Sidebar Stage**: Click **Hajimi Starlight** in Antigravity's sidebar (or ask Antigravity: *"Open the Hajimi Starlight companion stage"*).
4. **Launch the macOS Floating Companion** *(recommended)*:
   ```bash
   ~/.gemini/config/plugins/hajimi-starlight/scripts/start-overlay.sh
   ```

---

## Controls & Interactions

| Interaction | Effect |
| --- | --- |
| **Drag the pet** | Reposition anywhere (supports normal drag & macOS 3-finger drag); position is saved relative to Antigravity |
| **Tap / Stroke horizontally on pet** | Interactive reactions, speech lines, and affection points (`+1` / `+2`) |
| **Click the quota perch / 4-point star `✦`** | Expand or close the compact Context & Quota detail card |
| **Double-click star `✦`** | Toggle overhead status speech bubble |
| **Right-click / long-press star `✦`** | Open the radial Starlight quick menu (Bubble, Pin on Top, Headpat, Collapse) |
| **Double-click perch** | Collapse into a floating `✦` star orb (click orb to expand) |
| **macOS Menu Bar `✦`** | Quick dock presets, Always on Top toggle, Show/Hide, Force Refresh Quota, Quit |

---

## Stop & Uninstall

```bash
# Stop the macOS floating overlay
~/.gemini/config/plugins/hajimi-starlight/scripts/stop-overlay.sh

# Remove the plugin completely
~/.gemini/config/plugins/hajimi-starlight/scripts/uninstall.sh
```

To restore the default theme, switch **Settings → Appearance → Preset** back to **Default**.

---

## Customization & Development

- **Custom context limits / quota adapter**: Create `~/.gemini/antigravity/plugin_data/hajimi-starlight/adapter_config.json` to override reference context window caps or point `agyBin` / `customQuotaFile` to custom sources.
- **Custom sprites**: Edit `assets/pet/manifest.json` (`"mode": "custom"`) to supply your own sprite frames.
- **Rebuilding the UI bundles**: Pre-built `ui/stage.html` and `ui/overlay.html` are included so regular users never need Node.js. To modify the TypeScript UI source under `ui-src/`:
  ```bash
  cd ui-src
  npm install
  npm run build
  ```

---

## Project Structure

```text
hajimi-starlight/
├── plugin.json               # Antigravity plugin manifest
├── hooks.json                # Lifecycle hook configuration
├── mcp_config.json           # MCP App server configuration
├── install.sh                # One-command installer
├── adapters/telemetry.py     # Real Context, quota & session telemetry
├── scripts/
│   ├── hook_state.py         # Lifecycle hook state writer
│   ├── start-overlay.sh      # Build & launch macOS floating companion
│   ├── stop-overlay.sh       # Stop floating companion
│   └── uninstall.sh          # Remove installed plugin
├── server/hajimi_mcp.py      # FastMCP App server for sidebar stage
├── overlay/HajimiOverlay.swift # Native macOS Cocoa + WebKit overlay
├── themes/                   # Dark & Light Antigravity themes
├── ui/                       # Pre-built overlay.html & stage.html
├── ui-src/                   # TypeScript UI source + esbuild bundler
└── assets/                   # Wallpapers, logo, 6 personas, strips & festival packs
```

---

## License

Licensed under the [MIT + NO CLAUDE License (`MITNC-1.0`)](LICENSE) (`LicenseRef-MITNC-1.0`) — MIT-style permissive terms for everyone except Anthropic, PBC.
