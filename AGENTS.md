# Hajimi Starlight

## Build, Test, and Local Sync

- Rebuild bundled UI after editing `ui-src/src/*` or `ui-src/build.mjs` (never edit `ui/stage.html` or `ui/overlay.html` by hand; both pre-built files are committed so users do not need Node.js):
  ```bash
  cd ui-src && npm run build
  ```
- Regenerate living SVG wallpapers (`assets/{chat,home}-{dark,light}.svg`, requires Pillow and NumPy):
  ```bash
  python3 scripts/build_wallpapers.py
  ```
- Run the full test suite (use a Python interpreter with `mcp>=1.0.0,<2` installed, or `~/.gemini/config/plugins/hajimi-starlight/.venv/bin/python3` if present, so `TestMcpFestivalAndStripTools` is not skipped):
  ```bash
  python3 -m unittest tests/test_hajimi_plugin.py
  ```
- Run a single test:
  ```bash
  python3 -m unittest tests.test_hajimi_plugin.TestClassName.test_method_name
  ```
- Apply changes to the live Antigravity installation (syncs to `~/.gemini/config/plugins/hajimi-starlight`, patches Python paths in `hooks.json`/`mcp_config.json`, recompiles `bin/hajimi-overlay` on macOS, stops stale overlays, and calls `RefreshMcpServers`):
  ```bash
  ./install.sh
  ```

## Repo Pitfalls and Legacy Patterns

- `assets/pet/README.md` describes a legacy SVG/spritesheet workflow and does not reflect the active runtime. Current runtime assets are 360 18-frame WebP strips under `assets/pet/strips/` (6 personas × 16 daily actions + 5 outfits × 6 personas × 8 core actions + 12 Halloween celebrate/summon + 12 Commander idle/sleepy), festival packs in `assets/pet/festivals/*.js`, and static fallbacks in `ui-src/src/sprites.generated.ts`.
- `ui-src/build.mjs` extracts `PET_SHARED_CSS` from `ui-src/src/petView.ts` with a regex matching ``export const PET_SHARED_CSS = `...`;``. Do not rename that export or break CSS brace balance.
- Keep `requirements.txt` pinned to `mcp>=1.0.0,<2`; `server/hajimi_mcp.py` targets the `FastMCP` 1.x API.
- Preserve the temporary `-resource-dir` `swiftc` fallback in `install.sh` and `scripts/start-overlay.sh`; it works around duplicate `SwiftBridging` `module.modulemap` files left by macOS Command Line Tools upgrades.
- Keep `install.sh`'s `rsync --exclude` and cleanup `rm` lists in sync when adding dev-only files or new runtime assets (avoid accidentally excluding required strips).

## Product, Visual, and Hook Invariants

- **Animation timing and visuals**: Keep the 3-second minimum action floor (`MIN_ACTION_MS = 3000`, `COMPACT_HOLD_MS = 3000`). Do not reintroduce ghosting, fluorescent background glows, outer circles/rings around the pet or 4-point star, or fake idle actions that mimic active work.
- **Character headpieces**: Keep Gemini 4-point star (`✦`) headpieces on the 4 Gemini catgirls (`neon`, `carbon`, `helium`, `hydrogen`) and Claude starburst (`✳`) headpieces on `opus` and `sonnet`.
- **Themes and wallpapers**: Every seed and syntax color in `themes/hajimi-starlight-{dark,light}.json` must maintain WCAG AA contrast (`>= 4.5:1`) against both `background` and `cardStrong`. All wallpaper slots (`home`, `chat`, `chatColumn`) must be valid XML SVGs with `@media (prefers-reduced-motion: reduce)` handling.
- **Hooks and telemetry**: `scripts/hook_state.py` must return `{"decision": "allow"}` on `PreToolUse`, never persist tool argument values or secrets into `state.json`, and isolate subagent events (`rootConversationId`) under `state["subagents"]`.
- **License**: This repository uses `MITNC-1.0` (`LICENSE`); keep instruction files tool-agnostic in `AGENTS.md`.
