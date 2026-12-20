#!/usr/bin/env bash
set -euo pipefail

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="${HOME}/.gemini/config/plugins/hajimi-starlight"
DATA_DIR="${HOME}/.gemini/antigravity/plugin_data/hajimi-starlight"

echo "✦ Installing Hajimi Starlight to ${TARGET_DIR} ..."
mkdir -p "${TARGET_DIR}" "${DATA_DIR}"

# Copy files if installing from a separate clone directory
if [[ "$(cd "${SRC_DIR}" && pwd -P)" != "$(cd "${TARGET_DIR}" && pwd -P)" ]]; then
  rsync -a \
    --exclude='.git' \
    --exclude='.data' \
    --exclude='.venv' \
    --exclude='bin' \
    --exclude='__pycache__' \
    --exclude='*.pyc' \
    --exclude='.DS_Store' \
    --exclude='ui-src/node_modules' \
    "${SRC_DIR}/" "${TARGET_DIR}/"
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

# Ensure `mcp` package is available for the Antigravity MCP sidebar stage
MCP_PYTHON="${PYTHON_BIN}"
if ! "${PYTHON_BIN}" -c "import mcp" >/dev/null 2>&1; then
  echo "✦ Setting up local Python venv with mcp package..."
  "${PYTHON_BIN}" -m venv "${TARGET_DIR}/.venv"
  "${TARGET_DIR}/.venv/bin/pip" install --quiet --upgrade pip
  "${TARGET_DIR}/.venv/bin/pip" install --quiet -r "${TARGET_DIR}/requirements.txt"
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
hooks_path.write_text(json.dumps(hooks_data, indent=2) + "\n", encoding="utf-8")

mcp_path = target / "mcp_config.json"
mcp_data = json.loads(mcp_path.read_text(encoding="utf-8"))
if "mcpServers" in mcp_data and "stage" in mcp_data["mcpServers"]:
    mcp_data["mcpServers"]["stage"]["command"] = mcp_py
mcp_path.write_text(json.dumps(mcp_data, indent=2) + "\n", encoding="utf-8")
PY

chmod +x "${TARGET_DIR}/scripts/"*.sh "${TARGET_DIR}/scripts/hook_state.py" "${TARGET_DIR}/adapters/telemetry.py" "${TARGET_DIR}/server/hajimi_mcp.py"

# Build macOS floating desktop companion if on macOS with swiftc
if [[ "$(uname -s)" == "Darwin" ]]; then
  if command -v swiftc >/dev/null 2>&1; then
    echo "✦ Compiling macOS floating companion (bin/hajimi-overlay)..."
    mkdir -p "${TARGET_DIR}/bin"
    /usr/bin/swiftc -O -framework Cocoa -framework WebKit \
      "${TARGET_DIR}/overlay/HajimiOverlay.swift" \
      -o "${TARGET_DIR}/bin/hajimi-overlay"
  else
    echo "⚠ swiftc not found. Install Xcode Command Line Tools (`xcode-select --install`) to build the macOS floating overlay."
  fi
fi

echo ""
echo "✦ Hajimi Starlight installed successfully!"
echo ""
echo "Next steps:"
echo "  1. Restart or reload Google Antigravity so the plugin & hooks are detected."
echo "  2. Apply the theme in Antigravity: Settings > Appearance > Preset > Hajimi Starlight."
echo "  3. Open the companion panel from the Antigravity sidebar ('Hajimi Starlight')."
if [[ "$(uname -s)" == "Darwin" ]]; then
  echo "  4. (Optional) Launch the macOS floating desktop companion:"
  echo "       ~/.gemini/config/plugins/hajimi-starlight/scripts/start-overlay.sh"
fi
