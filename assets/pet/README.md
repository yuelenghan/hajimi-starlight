# 自定义二次元角色素材槽位 (`assets/pet/`)

默认使用内置**分层矢量 SVG + CSS `@keyframes`** 全身 Q 版哈基米（`"mode": "svg"`），零加载延迟、任意 DPI 清晰锐利。

如需替换为自己绘制或导出的**透明 PNG / GIF / WebP 序列帧或精灵图**，请编辑 [manifest.json](manifest.json)：

## 模式 1：单张透明精灵图 (`"mode": "spritesheet"`)

把横向等宽切片精灵图放到本目录（例如 `idle.webp`），然后修改：

```json
{
  "mode": "spritesheet",
  "fps": 10,
  "spriteWidth": 160,
  "spriteHeight": 190,
  "spritesheets": {
    "idle": { "src": "idle.webp", "frames": 8, "columns": 8 },
    "working": { "src": "working.webp", "frames": 8, "columns": 8 },
    "celebrate": { "src": "celebrate.webp", "frames": 8, "columns": 8 },
    "error": { "src": "error.webp", "frames": 6, "columns": 6 },
    "quota_warn": { "src": "warn.webp", "frames": 6, "columns": 6 },
    "sleepy": { "src": "sleepy.webp", "frames": 6, "columns": 6 }
  }
}
```

## 模式 2：多张透明序列帧 (`"mode": "frames"`)

把逐帧 PNG / WebP 放到本目录并填入数组：

```json
{
  "mode": "frames",
  "fps": 10,
  "frames": {
    "idle": ["idle_01.png", "idle_02.png", "idle_03.png"]
  }
}
```

> 任何未配置素材或加载失败的状态都会自动平滑回退到内置矢量 SVG 哈基米，不会出现空白或破图。
