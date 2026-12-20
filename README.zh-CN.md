<p align="center">
  <img src="assets/logo.png" alt="Hajimi Starlight Logo" width="128" />
</p>

<h1 align="center">✦ 哈基米星夜 (Hajimi Starlight)</h1>

<p align="center">
  <strong>Google Antigravity 桌面状态伴侣宠物 + 双模式星夜水彩主题插件</strong><br/>
  6 款按模型自动切换的角色形象 · 14 种真实 Hook 驱动丝滑动画 · 真实上下文与 5h/周配额监测 · macOS 原生透明悬浮挂件 + 侧边栏图鉴舞台 · 中英文一键切换
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MITNC--1.0-red.svg" alt="License: MITNC-1.0" /></a>
</p>

<p align="center">
  <a href="#快速安装">快速安装</a> •
  <a href="#全角色一览">全角色一览</a> •
  <a href="#核心特性">核心特性</a> •
  <a href="#交互指南">交互指南</a> •
  <a href="README.md">English README</a>
</p>

---

## 全角色一览

插件会根据当前 Google Antigravity 会话使用的模型自动切换对应形象，也可以在详情卡或侧边栏舞台随时手动预览与切换：

| <img src="assets/pet/idle_open.png" width="88" /> | <img src="assets/pet/personas/carbon/idle_open.png" width="88" /> | <img src="assets/pet/personas/helium/idle_open.png" width="88" /> | <img src="assets/pet/personas/hydrogen/idle_open.png" width="88" /> | <img src="assets/pet/personas/opus/idle_open.png" width="88" /> | <img src="assets/pet/personas/sonnet/idle_open.png" width="88" /> |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **星夜哈基米**<br/>`Gemini Neon`<br/>旗舰架构规划 | **银曜哈基米**<br/>`Gemini Carbon`<br/>硬核工程攻坚 | **薄荷哈基米**<br/>`Gemini Helium`<br/>极速冲刺执行 | **澄空哈基米**<br/>`Gemini Hydrogen`<br/>轻盈全能先锋 | **知性书卷 · Opus**<br/>`Claude Opus`<br/>深度推演伴侣 | **温柔知性 · Sonnet**<br/>`Claude Sonnet`<br/>优雅协作伴侣 |

---

## 核心特性

- **100% 遵循 Antigravity 官方插件规范**：零 `app.asar` 修改，不影响客户端升级。
- **6 款模型定制角色 + 星夜衣橱**
  - 自动匹配 **Gemini Neon / Carbon / Helium / Hydrogen** 与 **Claude Opus / Sonnet**。
  - **星夜统帅装（Commander）**：在 Orchestrator 规划模式自动触发美少女战士式 360° 转圈变身。
  - 内置 **4 套节日限定服装**：圣诞星夜装、新春锦鲤装、月华桂影装（中秋）、星夜魔女装（万圣节）。
- **14 种真实运行状态动画（拒绝盲目循环）**
  - 由 Antigravity 生命周期 Hook 实时驱动：`idle`（待机）、`thinking`（按模型脾气节奏思考）、`coding`（双手敲键盘）、`reading`（低头亲手翻书）、`running`（手摇缝纫机桌）、`drawing`（香蕉画笔画图）、`summoning`（结印召唤并行分身）、`compacting`（整理压缩上下文）、`bg_tasks`（看管后台任务）、`handoff_commander` / `handoff_executor`（360° 转圈变身）、`celebrate`（完成欢呼）、`error`（流汗提醒）、`sleepy`（空闲打瞌睡）。
  - 60 FPS 丝滑 Canvas 渲染与头部锁定防抖。
- **「星光栖息底座」真实配额遥测（零伪造数据）**
  - **上下文光带**：读取活跃会话 `transcript.jsonl` 实时 token 用量（75% 蜂蜜金、90% 樱花粉）。
  - **5h & 周配额**：读取官方 `agy usage --json`（45 秒缓存，支持手动刷新、实时倒计时与低配额提醒）。
  - **多会话切换**：详情卡列出活跃会话，支持点选锁定或自动跟随。
- **双伴侣形态**
  1. **macOS 原生透明悬浮挂件**（`overlay/HajimiOverlay.swift`）：自动跟随 Antigravity 窗口，支持直接拖动宠物或三指拖动，空白处点击穿透，可切换全局置顶或收起为 `✦` 小星光球，附带菜单栏控制。
  2. **官方 MCP 侧边栏舞台**（`server/hajimi_mcp.py`）：原生嵌入 Antigravity 侧边栏，内置 6 角色 × 14 动作完整交互图鉴。
- **双模式星夜水彩主题**
  - 深色（`themes/hajimi-starlight-dark.json`）与浅色（`themes/hajimi-starlight-light.json`）自动适配，聊天气泡区采用柔和星尘飘落壁纸，不遮挡排队消息与输入框。
- **完整中英双语**：默认英文，支持一键切换简体中文 / English。

---

## 快速安装

### 环境要求

- 已安装 **Google Antigravity**
- **Python 3.10+**
- **macOS** 需安装 Xcode 命令行工具（`xcode-select --install`）以编译透明悬浮挂件（主题、Hook 与 MCP 侧边栏面板支持任意安装 Python 3 的平台）

### 一键安装

```bash
git clone https://github.com/yuelenghan/hajimi-starlight.git
cd hajimi-starlight
./install.sh
```

`install.sh` 会自动完成：
1. 将插件安装到 `~/.gemini/config/plugins/hajimi-starlight`。
2. 自动检测 Python 3 及 `mcp` 依赖（如缺失则自动创建独立 `.venv` 并安装），并写入本机可用的 `hooks.json` 与 `mcp_config.json`。
3. 在 macOS 上自动用 `swiftc` 编译透明悬浮挂件 `bin/hajimi-overlay`。

### 启用与使用

1. **重启或重载 Antigravity**，使插件与生命周期 Hook 生效。
2. **应用主题**：前往 **Settings → Appearance → Preset** 选择 **哈基米星夜 (Hajimi Starlight)**。
3. **打开侧边栏舞台**：在 Antigravity 侧边栏点击 **Hajimi Starlight**（或直接对 Agent 说 *"Open the Hajimi Starlight companion stage"*）。
4. **启动 macOS 透明悬浮宠物**（推荐）：
   ```bash
   ~/.gemini/config/plugins/hajimi-starlight/scripts/start-overlay.sh
   ```

---

## 交互指南

| 操作 | 效果 |
| --- | --- |
| **直接拖动宠物** | 自由移动位置（支持鼠标拖动与 Mac 三指拖动），自动记忆相对位置 |
| **点击 / 左右轻抚宠物** | 触发专属语音气泡与好感度互动 |
| **单击配额底座 / 四角星 `✦`** | 展开或收起上下文与配额详情卡（含中英文切换、衣橱换装、多会话锁定） |
| **双击四角星 `✦`** | 开启 / 隐藏头顶状态气泡 |
| **右键 / 长按四角星 `✦`** | 呼出星光轮盘快捷菜单（气泡、置顶、摸头、收起） |
| **双击底座** | 收起为悬浮 `✦` 星光球（单击展开） |
| **macOS 顶部菜单栏 `✦`** | 快速停靠位置、全局置顶开关、显示/隐藏、立即刷新配额、退出 |

---

## 停止与卸载

```bash
# 关闭 macOS 悬浮宠物
~/.gemini/config/plugins/hajimi-starlight/scripts/stop-overlay.sh

# 彻底卸载插件
~/.gemini/config/plugins/hajimi-starlight/scripts/uninstall.sh
```

如需恢复默认主题，前往 **Settings → Appearance → Preset** 切换回 **Default** 即可。

---

## 二次开发

仓库已内置构建好的 `ui/stage.html` 与 `ui/overlay.html`，普通用户无需安装 Node.js 即可直接使用。如需修改前端 TypeScript 源码：

```bash
cd ui-src
npm install
npm run build
```

---

## 许可协议

本项目采用 [MIT + NO CLAUDE License (`MITNC-1.0`)](LICENSE)（SPDX 标识：`LicenseRef-MITNC-1.0`）——对除 Anthropic, PBC 以外的所有人授予 MIT 式宽容权限。
