<p align="center">
  <img src="assets/logo.png" alt="Hajimi Starlight Logo" width="128" />
</p>

<h1 align="center">✦ Hajimi Starlight (哈基米星夜)</h1>

<p align="center">
  <strong>Live AI coding companion pet & dual-mode Starlight theme plugin for Google Antigravity</strong><br/>
  6 model-matched personas · 15 live hook-driven 18-frame Veo 3.1 animations (incl. `/goal` mode) · 6 complete outfits (360 strips) · Living responsive SVG wallpapers · Real Context & quota telemetry · Native macOS floating overlay + MCP sidebar stage · Full EN / 中文 support
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MITNC--1.0-red.svg" alt="License: MITNC-1.0" /></a>
</p>

<p align="center">
  <a href="#meet-the-cast">Meet the Cast</a> •
  <a href="#live-animation-showcase">Live Animations</a> •
  <a href="#wardrobe--festival-outfits">Outfits</a> •
  <a href="#quick-install">Quick Install</a> •
  <a href="#controls--interactions">Controls</a> •
  <a href="README.zh-CN.md">简体中文文档</a>
</p>

---

## Meet the Cast

Hajimi Starlight automatically switches personas based on the active model in your Google Antigravity session — and you can preview or pin any character anytime from the companion panel.

| <img src="docs/previews/cast-neon.gif" width="116" alt="Starlight Hajimi (Gemini Neon)" /> | <img src="docs/previews/cast-carbon.gif" width="116" alt="Silver Carbon (Gemini Carbon)" /> | <img src="docs/previews/cast-helium.gif" width="116" alt="Mint Helium (Gemini Helium)" /> | <img src="docs/previews/cast-hydrogen.gif" width="116" alt="Sky Hydrogen (Gemini Hydrogen)" /> | <img src="docs/previews/cast-opus.gif" width="116" alt="Scholar Opus (Claude Opus)" /> | <img src="docs/previews/cast-sonnet.gif" width="116" alt="Graceful Sonnet (Claude Sonnet)" /> |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **Starlight Hajimi**<br/>`Gemini Neon`<br/>Flagship Architect | **Silver Carbon**<br/>`Gemini Carbon`<br/>Hardcore Engineer | **Mint Helium**<br/>`Gemini Helium`<br/>Turbo Executor | **Sky Hydrogen**<br/>`Gemini Hydrogen`<br/>Agile Vanguard | **Scholar Opus**<br/>`Claude Opus`<br/>Deep Reasoner | **Graceful Sonnet**<br/>`Claude Sonnet`<br/>All-Round Partner |

---

## Live Animation Showcase

Every animation is driven in real time by **official Antigravity lifecycle hooks** — no blind looping! All 6 personas have their own complete set of custom 18-frame Veo 3.1 + 32×32 WebGL mesh animations (4 Hajimi catgirls with signature **Gemini 4-point star `✦`** headpieces + 2 Claude personas with **Claude starburst `✳`** headpieces):

| <img src="docs/previews/action-coding.gif" width="136" alt="Coding" /> | <img src="docs/previews/action-read.gif" width="136" alt="Reading" /> | <img src="docs/previews/action-sew.gif" width="136" alt="Running Task" /> | <img src="docs/previews/action-think.gif" width="136" alt="Thinking" /> |
| :---: | :---: | :---: | :---: |
| **Coding** (`edit_file`)<br/>Cat paws on Gemini ✦ laptop | **Reading** (`read_file`)<br/>Flipping 512K starlight codex | **Running Task** (`run_command`)<br/>Paw-spinning Gemini ✦ star-core wheel | **Thinking** (`PreInvocation`)<br/>Temperament-paced reasoning |
| <img src="docs/previews/action-draw.gif" width="136" alt="Drawing" /> | <img src="docs/previews/action-summon.gif" width="136" alt="Summoning Clones" /> | <img src="docs/previews/action-compact.gif" width="136" alt="Compacting" /> | <img src="docs/previews/action-bg.gif" width="136" alt="Background Tasks" /> |
| **Drawing** (`generate_image`)<br/>Nano Banana 🍌 paw-painting | **Summoning** (`invoke_subagent`)<br/>Feline ninja-crouch clone seal | **Compacting** (`/compact`)<br/>Kneading 512K memory cube | **Background Tasks**<br/>Batting floating 4-color orbs |
| <img src="docs/previews/action-goal.gif" width="136" alt="Goal Mode" /> | <img src="docs/previews/action-spin.gif" width="136" alt="360° Transformation" /> | <img src="docs/previews/action-celebrate.gif" width="136" alt="Celebrate" /> | <img src="docs/previews/action-sonnet-coding.gif" width="136" alt="Claude Coding" /> |
| **Goal Mode** (`/goal`)<br/>Hachimaki marathon sprint | **Role Handoff**<br/>3D starlight-orbit 360° transform | **All Done** (`Stop`)<br/>Happy cat-pounce victory cheer | **Multi-Persona Sync**<br/>Claude Opus & Sonnet custom art |

---

## Wardrobe & Festival Outfits

Unlock **Star Commander** automatically whenever Orchestrator Planner mode takes the lead — plus **4 seasonal festival outfits** across all 6 characters (auto-switch by date or preview anytime from the wardrobe):

| <img src="docs/previews/outfit-commander.gif" width="124" alt="Star Commander" /> | <img src="docs/previews/outfit-christmas.gif" width="124" alt="Starlight Christmas" /> | <img src="docs/previews/outfit-spring.gif" width="124" alt="Spring Koi Festival" /> | <img src="docs/previews/outfit-midautumn.gif" width="124" alt="Moonlight Osmanthus" /> | <img src="docs/previews/outfit-halloween.gif" width="124" alt="Starlight Witch" /> |
| :---: | :---: | :---: | :---: | :---: |
| **Star Commander**<br/>Orchestrator Planner | **Starlight Christmas**<br/>Holiday Outfit | **Spring Koi Festival**<br/>Lunar New Year | **Moonlight Osmanthus**<br/>Mid-Autumn Outfit | **Starlight Witch**<br/>Halloween Outfit |

---

## Features

- **100% Official Antigravity Plugin Spec** — Zero `app.asar` patching; survives client updates cleanly.
- **6 Model-Matched Personas & Full 6-Outfit Wardrobe (360 18-Frame Strips)**
  - Automatic persona switching across **Gemini Neon, Carbon, Helium, Hydrogen** (heterochromatic catgirls with **Gemini 4-point star `✦`** headpieces) and **Claude Opus, Sonnet** (with **Claude starburst `✳`** headpieces).
  - **Star Commander** outfit activates automatically in Orchestrator Planner mode with a silky 60fps 3D orbiting starlight particle 360° transformation and Starlight Silhouette Weave across Commander & festival outfits (`handoff_commander` / `handoff_executor`).
  - **4 Complete Festival Outfits** included: Christmas, Spring Koi, Mid-Autumn, and Halloween — all 5 extra outfits include 6 personas × 8 core 18-frame strips (`bg`, `coding`, `compact`, `draw`, `goal`, `read`, `sew`, `think`), plus dedicated 18-frame strips for Halloween `celebrate`/`summon` and Star Commander `idle`/`sleepy`, 30/30 homomorphic festival `idle_blink` sprites, and smooth 18-frame `run`/`spin` & subagent clones with zero 2-frame hard cuts.
- **15 Real Hook-Driven Animations (No Blind Loops)**
  - Driven directly by Antigravity lifecycle hooks (`SessionStart`, `PreInvocation`, `PreToolUse`, `PostToolUse`, `PostInvocation`, `Stop`) and live `/goal` session detection:
  - `idle`, `thinking` (temperament-paced per model), `coding`, `reading` (512K starlight codex), `running` (Gemini star-core wheel / Claude amber astrolabe), `drawing` (Nano Banana canvas), `summoning` (subagent clones), `compacting` (512K memory cube), `bg_tasks` (floating orbs), `goal` (`/goal` marathon mode), `handoff_commander`, `handoff_executor`, `celebrate`, `error`, and `sleepy`.
  - Smooth 18-frame Veo 3.1 sprite strips + 32×32 WebGL Live2D feline mesh rig (subtle ear twitch, tail sway, breathing & interactive pet reactions).
- **Real Telemetry Perch (Zero Fake Numbers)**
  - **Context bar**: Reads active session `transcript.jsonl` token usage with color transitions (75% honey gold, 90% sakura pink).
  - **5-hour & Weekly Quota**: Reads real `agy usage --json` quotas (45s cache, one-click manual refresh, live reset countdowns, and low-quota alerts).
  - **Smart Active-Conversation Auto-Follow**: Tracks the conversation you are actively viewing in Antigravity without background sessions or subagents hijacking the pet.
- **Two Companion Modes**
  1. **Native macOS Floating Desktop Overlay** (`overlay/HajimiOverlay.swift`): Transparent click-through desktop pet that tracks your Antigravity window (or stays always-on-top), remembers its dragged position, collapses into a tiny `✦` star orb, and includes a custom chibi catgirl menu bar controller with reliable dock presets.
  2. **Official MCP App Sidebar Stage** (`server/hajimi_mcp.py`): Embedded directly in Antigravity's sidebar with a full 6-persona × 15-action interactive gallery (90 live animations across all 6 outfits).
- **Living Responsive SVG Starlight Themes (3 Presets, WCAG AA Verified)**
  - **Hajimi Starlight** Dark (`themes/hajimi-starlight-dark.json`) & Light (`themes/hajimi-starlight-light.json`) with feathered watercolor borders, narrow-pane portrait fade masks, sweeping starlight comet arcs, and a pinned top-left `HAJIMI STARLIGHT` micro-emblem + bounded bottom stardust in `chatColumn`.
  - **Hajimi Mist** (`themes/hajimi-starlight-mist.json`) — low-glare morning-mist light preset (`#D2DBE8`) with ultra-light pure-vector (`3–15 KB`) starlight arc wallpapers designed for long coding sessions.
  - All presets pass automated WCAG AA (`>= 4.5:1`) contrast checks across every seed and all 18 syntax tokens, and honor `prefers-reduced-motion`.
- **Full Bilingual Localization** — English (default) and Simplified Chinese (`EN` / `中文`), toggleable with one click.

---

## Quick Install

### Prerequisites

- **Google Antigravity** installed
- **Python 3.10+**
- **macOS** with Xcode Command Line Tools (`xcode-select --install`) for the optional floating desktop overlay *(the theme, hooks, and MCP sidebar companion work on any OS with Python 3)*

### One-Command Install (macOS / Linux)

```bash
git clone https://github.com/yuelenghan/hajimi-starlight.git
cd hajimi-starlight
./install.sh
```

`install.sh` will automatically:
1. Install the plugin to `~/.gemini/config/plugins/hajimi-starlight`.
2. Ensure the Python `mcp` package is available (creating a local `.venv` only if needed) and wire up `hooks.json` & `mcp_config.json`.
3. On macOS, compile the native floating companion binary (`bin/hajimi-overlay`) via `swiftc`.

### Windows Quick Install (Themes)

If you only want the themes on Windows (or prefer manual setup), clone directly into Antigravity's plugin folder in **PowerShell**:

```powershell
git clone https://github.com/yuelenghan/hajimi-starlight.git "$env:USERPROFILE\.gemini\config\plugins\hajimi-starlight"
```

*(Or download the ZIP from GitHub and extract it directly into `%USERPROFILE%\.gemini\config\plugins\hajimi-starlight\` so `plugin.json` is at the top level of that folder, then reload Antigravity.)*

### Update Existing Installation

```bash
cd hajimi-starlight
git pull
./install.sh
```

Existing settings, Bond affection, and position data under `~/.gemini/antigravity/plugin_data/hajimi-starlight` are preserved automatically, Node.js is not required, stale assets are pruned, and running Antigravity sessions live-refresh automatically.

### Activate & Use

1. **Reload / restart Antigravity** so it discovers the plugin and lifecycle hooks.
2. **Apply the theme**: Open **Settings → Appearance → Preset** and select **Hajimi Starlight** (Dark / Light) or **Hajimi Mist** (low-glare eye-friendly Light).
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
| **Click on pet** | Interactive reactions, speech lines, and affection points (`+1`) — hovering or dragging never triggers interaction |
| **Click the quota perch / 4-point star `✦`** | Expand or close the compact Context & Quota detail card |
| **Double-click star `✦`** | Toggle overhead status speech bubble |
| **Right-click / long-press star `✦`** | Open the radial Starlight quick menu (Bubble, Pin on Top, Headpat, Collapse) |
| **Double-click perch** | Collapse into a floating `✦` star orb (click orb to expand) |
| **macOS Menu Bar Chibi Catgirl Icon** | Quick dock presets (corner/composer in both follow & always-on-top modes), Always on Top toggle, Show/Hide, Force Refresh Quota, Quit |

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
