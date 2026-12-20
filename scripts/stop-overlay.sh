#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
DATA_DIR="${PLUGIN_DATA:-${HOME}/.gemini/antigravity/plugin_data/hajimi-starlight}"
PID_FILE="${DATA_DIR}/overlay.pid"

STOPPED=0
if [[ -f "${PID_FILE}" ]]; then
  OLD_PID="$(cat "${PID_FILE}" 2>/dev/null || true)"
  if [[ -n "${OLD_PID}" ]] && kill -0 "${OLD_PID}" 2>/dev/null; then
    kill "${OLD_PID}" 2>/dev/null || true
    STOPPED=1
  fi
  rm -f "${PID_FILE}"
fi

if pkill -f "hajimi-overlay" 2>/dev/null; then
  STOPPED=1
fi

if [[ "${STOPPED}" -eq 1 ]]; then
  echo "已关闭哈基米星夜悬浮挂件。"
else
  echo "未发现正在运行的哈基米星夜悬浮挂件。"
fi
