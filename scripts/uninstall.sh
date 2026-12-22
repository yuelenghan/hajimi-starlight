#!/usr/bin/env bash
set -euo pipefail

PLUGIN_ROOT="${HOME}/.gemini/config/plugins/hajimi-starlight"
DATA_DIR="${HOME}/.gemini/antigravity/plugin_data/hajimi-starlight"
CLI_DATA_DIR="${HOME}/.gemini/antigravity-cli/plugin_data/hajimi-starlight"
PURGE_DATA=0

for arg in "$@"; do
  if [[ "${arg}" == "--purge-data" ]]; then
    PURGE_DATA=1
  fi
done

if [[ -x "${PLUGIN_ROOT}/scripts/stop-overlay.sh" ]]; then
  "${PLUGIN_ROOT}/scripts/stop-overlay.sh" || true
fi

if command -v agy >/dev/null 2>&1; then
  agy plugin disable hajimi-starlight >/dev/null 2>&1 || true
fi

if [[ -d "${PLUGIN_ROOT}" ]]; then
  rm -rf "${PLUGIN_ROOT}"
  echo "已卸载插件目录: ${PLUGIN_ROOT}"
else
  echo "插件目录不存在，无需清理。"
fi

if [[ "${PURGE_DATA}" -eq 1 ]]; then
  if [[ -d "${DATA_DIR}" ]]; then
    rm -rf "${DATA_DIR}"
    echo "已清理插件数据目录: ${DATA_DIR}"
  fi
  if [[ -d "${CLI_DATA_DIR}" ]]; then
    rm -rf "${CLI_DATA_DIR}"
    echo "已清理 CLI 插件数据目录: ${CLI_DATA_DIR}"
  fi
fi

echo "请在 Antigravity 的 Settings > Appearance > Preset 中将主题切换回 Default（或 Default Dark / Default Light）。"
