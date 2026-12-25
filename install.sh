#!/usr/bin/env bash
set -euo pipefail

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="${HOME}/.gemini/config/plugins/hajimi-starlight"
DATA_DIR="${HOME}/.gemini/antigravity/plugin_data/hajimi-starlight"

echo "✦ Installing Hajimi Starlight to ${TARGET_DIR} ..."
mkdir -p "${TARGET_DIR}" "${DATA_DIR}"

# Copy runtime files only if installing from a separate clone directory
# Excludes dev/doc/source-PNG artifacts (~12 MB saved in installed plugin directory)
if [[ "$(cd "${SRC_DIR}" && pwd -P)" != "$(cd "${TARGET_DIR}" && pwd -P)" ]]; then
  rsync -a --delete \
    --exclude='.git' \
    --exclude='.data' \
    --exclude='.venv' \
    --exclude='AGENTS.md' \
    --exclude='bin' \
    --exclude='docs' \
    --exclude='scripts/git-hooks' \
    --exclude='tests' \
    --exclude='ui-src' \
    --exclude='assets/pet/personas' \
    --exclude='assets/pet/*.png' \
    --exclude='assets/chat-wallpaper.svg' \
    --exclude='__pycache__' \
    --exclude='*.pyc' \
    --exclude='.DS_Store' \
    "${SRC_DIR}/" "${TARGET_DIR}/"
  # Prune previously installed dev/doc/source-PNG artifacts (preserves .venv, .data, bin)
  rm -rf \
    "${TARGET_DIR}/AGENTS.md" \
    "${TARGET_DIR}/docs" \
    "${TARGET_DIR}/tests" \
    "${TARGET_DIR}/ui-src" \
    "${TARGET_DIR}/assets/pet/personas" \
    "${TARGET_DIR}/assets/chat-wallpaper.svg"
  rm -f "${TARGET_DIR}/assets/pet/"*.png
  rm -f "${TARGET_DIR}/assets/pet/strips/"*/blink.webp
fi

# Resolve Python 3 interpreter
PYTHON_BIN=""
for candidate in "${HAJIMI_PYTHON:-}" "$(command -v python3 2>/dev/null || true)" /opt/homebrew/bin/python3 /usr/local/bin/python3 /usr/bin/python3; do
  if [[ -n "${candidate}" && -x "${candidate}" ]]; then
    PYTHON_BIN="${candidate}"
    break
  fi
done

if [[ -z "${PYTHON_BIN}" ]]; then
  echo "Error: python3 not found. Please install Python 3.10+ and re-run ./install.sh." >&2
  exit 1
fi

# Ensure `mcp` 1.x (`FastMCP`) package is available for the Antigravity MCP sidebar stage
MCP_PYTHON=""
if [[ -x "${TARGET_DIR}/.venv/bin/python3" ]] && "${TARGET_DIR}/.venv/bin/python3" -c "from mcp.server.fastmcp import FastMCP" >/dev/null 2>&1; then
  MCP_PYTHON="${TARGET_DIR}/.venv/bin/python3"
elif "${PYTHON_BIN}" -c "from mcp.server.fastmcp import FastMCP" >/dev/null 2>&1; then
  MCP_PYTHON="${PYTHON_BIN}"
else
  echo "✦ Setting up local Python venv with mcp package..."
  if [[ ! -x "${TARGET_DIR}/.venv/bin/python3" ]]; then
    "${PYTHON_BIN}" -m venv "${TARGET_DIR}/.venv"
  fi
  if ! "${TARGET_DIR}/.venv/bin/pip" install --quiet -r "${TARGET_DIR}/requirements.txt"; then
    echo "✦ Retrying pip install without custom pip config..."
    PIP_CONFIG_FILE=/dev/null "${TARGET_DIR}/.venv/bin/pip" install --quiet -r "${TARGET_DIR}/requirements.txt"
  fi
  MCP_PYTHON="${TARGET_DIR}/.venv/bin/python3"
fi

# Configure hooks.json and mcp_config.json with the resolved Python path
"${PYTHON_BIN}" - "${TARGET_DIR}" "${PYTHON_BIN}" "${MCP_PYTHON}" <<'PY'
import json
import sys
from pathlib import Path

target = Path(sys.argv[1])
hook_py = sys.argv[2]
mcp_py = sys.argv[3]

hooks_path = target / "hooks.json"
hooks_text = hooks_path.read_text(encoding="utf-8")
hooks_data = json.loads(hooks_text)

def patch_hooks(obj):
    if isinstance(obj, dict):
        if obj.get("type") == "command" and "hook_state.py" in str(obj.get("command", "")):
            obj["command"] = f"{hook_py} ./scripts/hook_state.py"
        for v in obj.values():
            patch_hooks(v)
    elif isinstance(obj, list):
        for item in obj:
            patch_hooks(item)

patch_hooks(hooks_data)
new_hooks_text = json.dumps(hooks_data, indent=2) + "\n"
if new_hooks_text != hooks_text:
    hooks_path.write_text(new_hooks_text, encoding="utf-8")

mcp_path = target / "mcp_config.json"
mcp_text = mcp_path.read_text(encoding="utf-8")
mcp_data = json.loads(mcp_text)
if "mcpServers" in mcp_data and "stage" in mcp_data["mcpServers"]:
    mcp_data["mcpServers"]["stage"]["command"] = mcp_py
new_mcp_text = json.dumps(mcp_data, indent=2) + "\n"
if new_mcp_text != mcp_text:
    mcp_path.write_text(new_mcp_text, encoding="utf-8")
PY

chmod +x "${TARGET_DIR}/scripts/"*.sh "${TARGET_DIR}/scripts/hook_state.py" "${TARGET_DIR}/adapters/telemetry.py" "${TARGET_DIR}/server/hajimi_mcp.py"

# Stop any stale overlay before replacing the macOS binary
if [[ -x "${TARGET_DIR}/scripts/stop-overlay.sh" ]]; then
  "${TARGET_DIR}/scripts/stop-overlay.sh" >/dev/null 2>&1 || true
fi

# Build macOS floating desktop companion if on macOS with swiftc
if [[ "$(uname -s)" == "Darwin" ]]; then
  if command -v swiftc >/dev/null 2>&1; then
    mkdir -p "${TARGET_DIR}/bin"
    SWIFT_SRC="${TARGET_DIR}/overlay/HajimiOverlay.swift"
    OVERLAY_BIN="${TARGET_DIR}/bin/hajimi-overlay"
    OVERLAY_STAMP="${TARGET_DIR}/bin/.hajimi-overlay.stamp"
    SWIFT_HASH="$(shasum -a 256 "${SWIFT_SRC}" 2>/dev/null | awk '{print $1}' || true)"
    SWIFT_VER="$(/usr/bin/swiftc --version 2>/dev/null | head -n 1 || true)"
    SWIFT_SIG="${SWIFT_HASH}|${SWIFT_VER}"
    if [[ -n "${SWIFT_HASH}" && -x "${OVERLAY_BIN}" && -f "${OVERLAY_STAMP}" && "$(cat "${OVERLAY_STAMP}" 2>/dev/null || true)" == "${SWIFT_SIG}" ]]; then
      echo "✦ macOS floating companion (bin/hajimi-overlay) is up to date."
    else
      echo "✦ Compiling macOS floating companion (bin/hajimi-overlay)..."
      TMP_OVERLAY_BIN="${TARGET_DIR}/bin/hajimi-overlay.tmp"
      if ! /usr/bin/swiftc -O -framework Cocoa -framework WebKit \
        "${SWIFT_SRC}" \
        -o "${TMP_OVERLAY_BIN}" 2>/dev/null; then
        # Fallback for macOS CLT upgrades that leave a duplicate SwiftBridging module.modulemap
        TMP_SWIFT_RES="$(mktemp -d)"
        mkdir -p "${TMP_SWIFT_RES}/usr/lib" "${TMP_SWIFT_RES}/usr/include/swift"
        ln -s /Library/Developer/CommandLineTools/usr/lib/swift "${TMP_SWIFT_RES}/usr/lib/swift"
        for f in /Library/Developer/CommandLineTools/usr/include/swift/*; do
          [[ "$(basename "${f}")" == "module.modulemap" ]] && continue
          ln -s "${f}" "${TMP_SWIFT_RES}/usr/include/swift/$(basename "${f}")"
        done
        /usr/bin/swiftc -O -resource-dir "${TMP_SWIFT_RES}/usr/lib/swift" \
          -framework Cocoa -framework WebKit \
          "${SWIFT_SRC}" \
          -o "${TMP_OVERLAY_BIN}"
        rm -rf "${TMP_SWIFT_RES}"
      fi
      mv -f "${TMP_OVERLAY_BIN}" "${OVERLAY_BIN}"
      if [[ -n "${SWIFT_HASH}" ]]; then
        printf '%s\n' "${SWIFT_SIG}" > "${OVERLAY_STAMP}"
      fi
    fi
  else
    echo "⚠ swiftc not found. Install Xcode Command Line Tools (\`xcode-select --install\`) to build the macOS floating overlay."
  fi
fi

# Ensure plugin is enabled in agy CLI if available
if command -v agy >/dev/null 2>&1; then
  agy plugin enable hajimi-starlight >/dev/null 2>&1 || true
fi

# Live-refresh running Antigravity MCP servers so the sidebar entry & floating pet activate automatically
REFRESHED="$("${PYTHON_BIN}" - <<'PY'
import json
import os
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

daemon_specs = [
    (Path.home() / ".gemini/antigravity/daemon", "hub_*.json"),
    (Path.home() / ".gemini/antigravity-cli/daemon", "cli_*.json"),
]
targets = []
for daemon_dir, pattern in daemon_specs:
    if not daemon_dir.is_dir():
        continue
    for hub_file in sorted(daemon_dir.glob(pattern), key=lambda p: p.stat().st_mtime, reverse=True):
        try:
            hub = json.loads(hub_file.read_text(encoding="utf-8"))
            pid = int(hub.get("pid") or 0)
            if pid > 1:
                os.kill(pid, 0)
            port = int(hub.get("httpPort") or hub.get("port") or 0)
            csrf = str(hub.get("csrfToken") or "")
            if port:
                targets.append((port, csrf))
        except Exception:
            continue

payload = json.dumps({"serverName": "hajimi-starlight_stage"}).encode("utf-8")

def _refresh_one(target):
    port, csrf = target
    try:
        req = urllib.request.Request(
            f"http://127.0.0.1:{port}/exa.language_server_pb.LanguageServerService/RefreshMcpServers",
            data=payload,
            headers={"Content-Type": "application/json", "x-codeium-csrf-token": csrf},
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            return 1 if resp.status == 200 else 0
    except Exception:
        return 0

if not targets:
    refreshed = 0
elif len(targets) == 1:
    refreshed = _refresh_one(targets[0])
else:
    with ThreadPoolExecutor(max_workers=min(8, len(targets))) as pool:
        refreshed = sum(pool.map(_refresh_one, targets))
print(refreshed)
PY
)"

echo ""
echo "✦ Hajimi Starlight installed successfully!"
echo ""
if [[ "${REFRESHED:-0}" -gt 0 ]]; then
  echo "✦ Synced with running Google Antigravity — sidebar entry & floating companion are active automatically."
else
  echo "✦ Launch or reload Google Antigravity — sidebar entry & floating companion will start automatically."
fi
echo "  • Apply the theme in Antigravity: Settings > Appearance > Preset > Hajimi Starlight."
