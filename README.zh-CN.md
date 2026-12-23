<p align="center">
  <img src="assets/logo.png" alt="Hajimi Starlight Logo" width="128" />
</p>

<h1 align="center">✦ 哈基米星夜 (Hajimi Starlight)</h1>

<p align="center">
  <strong>Google Antigravity 桌面状态伴侣宠物 + 双模式星夜水彩主题插件</strong><br/>
  6 款按模型自动切换的角色形象 · 15 种真实 Hook 驱动 18 帧 Veo 3.1 丝滑动画（含 `/goal` 模式）· 6 套完整服装（360 条动画条带）· 响应式动态 SVG 壁纸 · 真实上下文与 5h/周配额监测 · macOS 原生透明悬浮挂件 + 侧边栏图鉴舞台 · 中英文一键切换
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MITNC--1.0-red.svg" alt="License: MITNC-1.0" /></a>
</p>

<p align="center">
  <a href="#全角色一览">全角色一览</a> •
  <a href="#实时动画效果预览">动画效果预览</a> •
  <a href="#星夜衣橱与节日换装">衣橱与节日装</a> •
  <a href="#快速安装">快速安装</a> •
  <a href="#交互指南">交互指南</a> •
  <a href="README.md">English README</a>
</p>

---

## 全角色一览

插件会根据当前 Google Antigravity 会话使用的模型自动切换对应形象，也可以在详情卡或侧边栏舞台随时手动预览与切换：

| <img src="docs/previews/cast-neon.gif" width="116" alt="星夜哈基米 (Gemini Neon)" /> | <img src="docs/previews/cast-carbon.gif" width="116" alt="银曜哈基米 (Gemini Carbon)" /> | <img src="docs/previews/cast-helium.gif" width="116" alt="薄荷哈基米 (Gemini Helium)" /> | <img src="docs/previews/cast-hydrogen.gif" width="116" alt="澄空哈基米 (Gemini Hydrogen)" /> | <img src="docs/previews/cast-opus.gif" width="116" alt="知性书卷 Opus" /> | <img src="docs/previews/cast-sonnet.gif" width="116" alt="温柔知性 Sonnet" /> |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **星夜哈基米**<br/>`Gemini Neon`<br/>旗舰架构规划 | **银曜哈基米**<br/>`Gemini Carbon`<br/>硬核工程攻坚 | **薄荷哈基米**<br/>`Gemini Helium`<br/>极速冲刺执行 | **澄空哈基米**<br/>`Gemini Hydrogen`<br/>轻盈全能先锋 | **知性书卷 · Opus**<br/>`Claude Opus`<br/>深度推演伴侣 | **温柔知性 · Sonnet**<br/>`Claude Sonnet`<br/>优雅协作伴侣 |

---

## 实时动画效果预览

每一个动作都由 **Antigravity 官方生命周期 Hook** 实时驱动（拒绝机械死循环），6 位角色均拥有各自完整的 18 帧 Veo 3.1 + 32×32 WebGL 网格动画（4 位哈基米全员佩戴 **Gemini 四角星 `✦`** 头饰，2 位 Claude 角色全员佩戴 **Claude 星芒 `✳`** 头饰）：

| <img src="docs/previews/action-coding.gif" width="136" alt="写代码" /> | <img src="docs/previews/action-read.gif" width="136" alt="查文件" /> | <img src="docs/previews/action-sew.gif" width="136" alt="运行任务" /> | <img src="docs/previews/action-think.gif" width="136" alt="思考中" /> |
| :---: | :---: | :---: | :---: |
| **写代码**（`edit_file`）<br/>猫爪轻敲星光笔记本 | **查文件**（`read_file`）<br/>亲手翻阅 512K 星光典籍 | **运行任务**（`run_command`）<br/>猫爪拨动 Gemini ✦ 星核轮盘 | **思考中**（`PreInvocation`）<br/>按模型脾气节奏推演 |
| <img src="docs/previews/action-draw.gif" width="136" alt="画图中" /> | <img src="docs/previews/action-summon.gif" width="136" alt="召唤分身" /> | <img src="docs/previews/action-compact.gif" width="136" alt="压缩记忆" /> | <img src="docs/previews/action-bg.gif" width="136" alt="后台任务" /> |
| **画图中**（`generate_image`）<br/>Nano Banana 🍌 香蕉画笔挥毫 | **召唤分身**（`invoke_subagent`）<br/>猫系忍术结印召唤并行分身 | **压缩记忆**（`/compact`）<br/>猫爪揉压 512K 星光记忆块 | **后台任务**<br/>轻拍悬浮四色任务星光球 |
| <img src="docs/previews/action-goal.gif" width="136" alt="目标模式" /> | <img src="docs/previews/action-spin.gif" width="136" alt="转圈变身" /> | <img src="docs/previews/action-celebrate.gif" width="136" alt="任务完成" /> | <img src="docs/previews/action-sonnet-coding.gif" width="136" alt="全角色定制" /> |
| **目标模式**（`/goal`）<br/>头带必胜发带马拉松攻坚 | **指挥官/执行者交接**<br/>3D 环绕星轨粒子 360° 丝滑变身 | **全部完成**（`Stop`）<br/>开心猫扑欢呼庆祝 | **全角色独立绘制**<br/>Claude Opus & Sonnet 专属动画 |

---

## 星夜衣橱与节日换装

Orchestrator 规划模式下自动换装 **星夜统帅装（Commander）**，并内置 **4 套节日限定服装**（全 6 位角色均已适配，支持按节日自动切换或随时在衣橱中预览）：

| <img src="docs/previews/outfit-commander.gif" width="124" alt="星夜统帅装" /> | <img src="docs/previews/outfit-christmas.gif" width="124" alt="圣诞星夜装" /> | <img src="docs/previews/outfit-spring.gif" width="124" alt="新春锦鲤装" /> | <img src="docs/previews/outfit-midautumn.gif" width="124" alt="月华桂影装" /> | <img src="docs/previews/outfit-halloween.gif" width="124" alt="星夜魔女装" /> |
| :---: | :---: | :---: | :---: | :---: |
| **星夜统帅装**<br/>Orchestrator 指挥官 | **圣诞星夜装**<br/>圣诞限定 | **新春锦鲤装**<br/>春节限定 | **月华桂影装**<br/>中秋限定 | **星夜魔女装**<br/>万圣限定 |

---

## 核心特性

- **100% 遵循 Antigravity 官方插件规范**：零 `app.asar` 修改，不影响客户端升级。
- **6 款模型定制角色 + 全 6 套星夜衣橱（360 条 18 帧动画条带）**
  - 自动匹配 **Gemini Neon / Carbon / Helium / Hydrogen**（异色瞳猫娘 + **Gemini 四角星 `✦`** 头饰）与 **Claude Opus / Sonnet**（**Claude 星芒 `✳`** 头饰）。
  - **星夜统帅装（Commander）**：在 Orchestrator 规划模式自动触发 3D 环绕星轨粒子 360° 丝滑转身变身，并在统帅装/节日装下采用星光剪影织换过渡（无日常装闪切）。
  - 内置 **4 套完整节日限定服装**：圣诞星夜装、新春锦鲤装、月华桂影装（中秋）、星夜魔女装（万圣节）；全 5 套换装均配备 6 角色 × 8 大核心 18 帧动画（`bg`、`coding`、`compact`、`draw`、`goal`、`read`、`sew`、`think`），额外包含万圣节 `celebrate`/`summon` 与星夜统帅 `idle`/`sleepy` 专属 18 帧动画、全量 30/30 同构节日眨眼，且日常 `run`/`spin` 与子代理分身均为丝滑 18 帧动画（杜绝双帧硬切）。
- **15 种真实运行状态动画（拒绝盲目循环）**
  - 由 Antigravity 生命周期 Hook 及 `/goal` 会话实时驱动：`idle`（待机）、`thinking`（按模型脾气节奏思考）、`coding`（猫爪敲星光笔记本）、`reading`（翻阅 512K 星光典籍）、`running`（Gemini 星核轮盘 / Claude 琥珀金星盘）、`drawing`（Nano Banana 香蕉画笔）、`summoning`（猫系结印召唤并行分身）、`compacting`（揉压 512K 记忆块）、`bg_tasks`（轻拍悬浮任务星光球）、`goal`（`/goal` 目标攻坚模式）、`handoff_commander` / `handoff_executor`（360° 转圈变身）、`celebrate`（完成欢呼）、`error`（炸毛提醒）、`sleepy`（呼噜打瞌睡）。
  - 18 帧 Veo 3.1 条带 + 32×32 WebGL 网格动态骨骼渲染（耳尖轻颤、尾羽摇摆、呼吸起伏与抚摸交互）。
- **「星光栖息底座」真实配额遥测（零伪造数据）**
  - **上下文光带**：读取活跃会话 `transcript.jsonl` 实时 token 用量（75% 蜂蜜金、90% 樱花粉）。
  - **5h & 周配额**：读取官方 `agy usage --json`（45 秒缓存，支持手动刷新、实时倒计时与低配额提醒）。
  - **活跃会话智能跟随**：仅跟随你当前正在查看的会话，不被后台任务或子代理抢占。
- **双伴侣形态**
  1. **macOS 原生透明悬浮挂件**（`overlay/HajimiOverlay.swift`）：自动跟随 Antigravity 窗口，支持直接拖动宠物或三指拖动，空白处点击穿透，可切换全局置顶或收起为 `✦` 小星光球，附带原创猫娘图标顶部菜单栏与可靠停靠预设。
  2. **官方 MCP 侧边栏舞台**（`server/hajimi_mcp.py`）：原生嵌入 Antigravity 侧边栏，内置 6 角色 × 15 动作完整交互图鉴（90 个实时动画，支持 6 套服装一键切换）。
- **三套响应式动态 SVG 星夜主题（全部通过 WCAG AA 校验）**
  - **哈基米星夜** 深色（`themes/hajimi-starlight-dark.json`）与浅色（`themes/hajimi-starlight-light.json`）：水彩羽化边饰、超宽屏两侧锚定、窄屏立绘平滑淡出遮罩、天际彗星流光星轨，以及 `chatColumn` 左上角精致星夜徽章与输入框上方低高度上浮星尘。
  - **哈基米晨雾（Hajimi Mist）**（`themes/hajimi-starlight-mist.json`）：专为长时间编码设计的低眩光晨雾浅色（`#D2DBE8`），搭配 3～15 KB 极轻纯矢量星轨壁纸，对话阅读区纯净零干扰。
  - 全部预设的 UI 配色与 18 项代码语法高亮均通过 WCAG AA（`>= 4.5:1`）自动化对比度校验，并完整支持 `prefers-reduced-motion`。
- **完整中英双语**：默认英文，支持一键切换简体中文 / English。

---

## 快速安装

### 环境要求

- 已安装 **Google Antigravity**
- **Python 3.10+**
- **macOS** 需安装 Xcode 命令行工具（`xcode-select --install`）以编译透明悬浮挂件（主题、Hook 与 MCP 侧边栏面板支持任意安装 Python 3 的平台）

### 一键安装（macOS / Linux）

```bash
git clone https://github.com/yuelenghan/hajimi-starlight.git
cd hajimi-starlight
./install.sh
```

`install.sh` 会自动完成：
1. 将插件安装到 `~/.gemini/config/plugins/hajimi-starlight`。
2. 自动检测 Python 3 及 `mcp` 依赖（如缺失则自动创建独立 `.venv` 并安装），并写入本机可用的 `hooks.json` 与 `mcp_config.json`。
3. 在 macOS 上自动用 `swiftc` 编译透明悬浮挂件 `bin/hajimi-overlay`。

### Windows 快速安装（主题）

如果在 Windows 上使用主题，可在 **PowerShell** 中直接克隆到 Antigravity 插件目录：

```powershell
git clone https://github.com/yuelenghan/hajimi-starlight.git "$env:USERPROFILE\.gemini\config\plugins\hajimi-starlight"
```

*（未安装 Git 也可点击 **Code → Download ZIP**，解压到 `%USERPROFILE%\.gemini\config\plugins\hajimi-starlight\`，确保 `plugin.json` 直接位于该文件夹内，重启 Antigravity 即可生效。）*

### 更新升级

```bash
cd hajimi-starlight
git pull
./install.sh
```

更新会自动保留 `~/.gemini/antigravity/plugin_data/hajimi-starlight` 下的个人设置、羁绊好感度与窗口位置，无需安装 Node.js，会自动清理旧版冗余素材并在运行中的 Antigravity 内热刷新生效。

### 启用与使用

1. **重启或重载 Antigravity**，使插件与生命周期 Hook 生效。
2. **应用主题**：前往 **Settings → Appearance → Preset** 选择 **哈基米星夜 (Hajimi Starlight)**（深/浅色）或 **哈基米晨雾 (Hajimi Mist)**（低眩光护眼浅色）。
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
| **点击宠物** | 触发专属语音气泡与好感度互动（悬停与拖动不会误触发） |
| **单击配额底座 / 四角星 `✦`** | 展开或收起上下文与配额详情卡（含中英文切换、衣橱换装、角色预览） |
| **双击四角星 `✦`** | 开启 / 隐藏头顶状态气泡 |
| **右键 / 长按四角星 `✦`** | 呼出星光轮盘快捷菜单（气泡、置顶、摸头、收起） |
| **双击底座** | 收起为悬浮 `✦` 星光球（单击展开） |
| **macOS 顶部菜单栏猫娘图标** | 快速停靠预设（跟随窗口与全局置顶模式均生效）、全局置顶开关、显示/隐藏、立即刷新配额、退出 |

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
