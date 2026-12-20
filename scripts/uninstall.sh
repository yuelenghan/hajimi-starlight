#!/usr/bin/env bash
set -euo pipefail

PLUGIN_ROOT="${HOME}/.gemini/config/plugins/hajimi-starlight"

if [[ -x "${PLUGIN_ROOT}/scripts/stop-overlay.sh" ]]; then
  "${PLUGIN_ROOT}/scripts/stop-overlay.sh" || true
fi

if [[ -d "${PLUGIN_ROOT}" ]]; then
  rm -rf "${PLUGIN_ROOT}"
  echo "已卸载插件目录: ${PLUGIN_ROOT}"
else
  echo "插件目录不存在，无需清理。"
fi

echo "请在 Antigravity 的 Settings > Appearance > Preset 中将主题切换回 Default（或 Default Dark / Default Light）。"
