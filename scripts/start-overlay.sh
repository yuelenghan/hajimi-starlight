#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLUGIN_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
DATA_DIR="${PLUGIN_DATA:-${HOME}/.gemini/antigravity/plugin_data/hajimi-starlight}"
BIN="${PLUGIN_ROOT}/bin/hajimi-overlay"
PID_FILE="${DATA_DIR}/overlay.pid"

mkdir -p "${DATA_DIR}"

if [[ ! -x "${BIN}" ]]; then
  echo "正在编译哈基米透明悬浮挂件..."
  mkdir -p "${PLUGIN_ROOT}/bin"
  if ! /usr/bin/swiftc -O -framework Cocoa -framework WebKit \
    "${PLUGIN_ROOT}/overlay/HajimiOverlay.swift" -o "${BIN}" 2>/dev/null; then
    TMP_SWIFT_RES="$(mktemp -d)"
    mkdir -p "${TMP_SWIFT_RES}/usr/lib" "${TMP_SWIFT_RES}/usr/include/swift"
    ln -s /Library/Developer/CommandLineTools/usr/lib/swift "${TMP_SWIFT_RES}/usr/lib/swift"
    for f in /Library/Developer/CommandLineTools/usr/include/swift/*; do
      [[ "$(basename "${f}")" == "module.modulemap" ]] && continue
      ln -s "${f}" "${TMP_SWIFT_RES}/usr/include/swift/$(basename "${f}")"
    done
    /usr/bin/swiftc -O -resource-dir "${TMP_SWIFT_RES}/usr/lib/swift" \
      -framework Cocoa -framework WebKit \
      "${PLUGIN_ROOT}/overlay/HajimiOverlay.swift" -o "${BIN}"
    rm -rf "${TMP_SWIFT_RES}"
  fi
fi

if [[ -f "${PID_FILE}" ]]; then
  OLD_PID="$(cat "${PID_FILE}" 2>/dev/null || true)"
  if [[ -n "${OLD_PID}" ]] && kill -0 "${OLD_PID}" 2>/dev/null; then
    echo "哈基米悬浮挂件已在运行中 (PID: ${OLD_PID})"
    exit 0
  fi
fi

nohup "${BIN}" --plugin-root="${PLUGIN_ROOT}" --data-dir="${DATA_DIR}" >/dev/null 2>&1 &
NEW_PID=$!
echo "${NEW_PID}" > "${PID_FILE}"
echo "✦ 哈基米星夜透明悬浮挂件已启动 (PID: ${NEW_PID})"
echo "提示：可拖动到聊天输入框上边缘偏右处，双击收起为小星光图标，菜单栏 ✦ 可随时控制。"
