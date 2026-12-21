#!/usr/bin/env python3
"""Official Antigravity MCP App server for Hajimi Starlight (v2.0).

Uses adapters/telemetry.py for verified real data:
- hooks.json -> state.json (live action/mood/errors)
- transcript.jsonl -> Context used tokens (ref model limit, overridable)
- agy usage --json -> 5h & weekly quotas + reset countdowns
"""

from __future__ import annotations

import argparse
import os
import sys
import time
from pathlib import Path
from typing import Any

import mcp.types as types
from mcp.server.fastmcp import FastMCP

PLUGIN_ROOT = Path(__file__).resolve().parent.parent
STAGE_HTML_PATH = PLUGIN_ROOT / "ui" / "stage.html"
DEFAULT_DATA_DIR = Path.home() / ".gemini/antigravity/plugin_data/hajimi-starlight"
APP_URI = "ui://hajimi-starlight/stage.html"

sys.path.insert(0, str(PLUGIN_ROOT / "adapters"))
import telemetry  # noqa: E402


def parse_data_dir() -> Path:
    parser = argparse.ArgumentParser(add_help=False)
    parser.add_argument("--data-dir", dest="data_dir", default="")
    args, _ = parser.parse_known_args()
    raw = (args.data_dir or os.environ.get("PLUGIN_DATA") or "").strip()
    if raw and "${" not in raw:
        return Path(raw)
    return DEFAULT_DATA_DIR


DATA_DIR = parse_data_dir()
PROFILE_PATH = DATA_DIR / "pet_profile.json"

mcp = FastMCP("hajimi-starlight-stage")


@mcp.resource(
    APP_URI,
    name="Hajimi Starlight Companion",
    title="Hajimi Starlight",
    description="Full-body chibi anime Hajimi companion with live Context, 5h quota, and weekly quota visuals.",
    mime_type="text/html;profile=mcp-app",
    meta={"ui": {"prefersBorder": False}},
)
def stage_html() -> str:
    if STAGE_HTML_PATH.is_file():
        return STAGE_HTML_PATH.read_text(encoding="utf-8")
    return "<!doctype html><html><body><p>stage.html not found</p></body></html>"


@mcp.tool(
    name="open_hajimi_stage",
    title="Hajimi Starlight",
    description="Open the Hajimi Starlight companion panel with real Context, 5-hour quota, and weekly quota telemetry.",
    meta={
        "ui": {"resourceUri": APP_URI},
        "com.google.antigravity/ui": {
            "entrypoints": [
                {"type": "aux_pane", "title": "Hajimi Starlight"},
                {"type": "global", "title": "Hajimi Starlight"},
            ]
        },
    },
)
def open_hajimi_stage(previewState: str | None = None) -> types.CallToolResult:
    snap = telemetry.build_snapshot(
        data_dir=DATA_DIR,
        plugin_root=PLUGIN_ROOT,
        preview_state=previewState,
    )
    ctx = snap.get("context") or {}
    five = (snap.get("quota") or {}).get("fiveHour") or {}
    wk = (snap.get("quota") or {}).get("weekly") or {}
    ctx_str = f"{round(ctx['usedRatio'] * 100)}%" if ctx.get("available") else "--"
    h5_str = f"{five['remainingPercent']}%" if five.get("available") else "--"
    wk_str = f"{wk['remainingPercent']}%" if wk.get("available") else "--"
    lang = str((snap.get("profile") or {}).get("lang") or "en")
    if lang == "zh":
        summary = (
            f"哈基米星夜已打开。状态：{snap['mood']}（{snap['bubble']}）；"
            f"上下文已用 {ctx_str}，5h 配额剩 {h5_str}，周配额剩 {wk_str}。"
        )
    else:
        summary = (
            f"Hajimi Starlight opened. State: {snap['mood']} ({snap['bubble']}); "
            f"Context used {ctx_str}, 5h quota {h5_str} left, weekly quota {wk_str} left."
        )
    return types.CallToolResult(
        content=[types.TextContent(type="text", text=summary)],
        structuredContent=snap,
    )


@mcp.tool(
    name="get_hajimi_state",
    title="Get Hajimi State",
    description="Return current Hajimi lifecycle state, Context usage, and quota metrics for the UI.",
    meta={"ui": {"visibility": ["app"]}},
)
def get_hajimi_state() -> types.CallToolResult:
    snap = telemetry.build_snapshot(data_dir=DATA_DIR, plugin_root=PLUGIN_ROOT)
    return types.CallToolResult(
        content=[types.TextContent(type="text", text=snap["mood"])],
        structuredContent=snap,
    )


@mcp.tool(
    name="refresh_hajimi_quota",
    title="Refresh Hajimi Quota",
    description="Force refresh 5h and weekly quotas from official `agy usage --json`.",
    meta={"ui": {"visibility": ["app"]}},
)
def refresh_hajimi_quota() -> types.CallToolResult:
    snap = telemetry.build_snapshot(
        data_dir=DATA_DIR,
        plugin_root=PLUGIN_ROOT,
        force_refresh_quota=True,
    )
    return types.CallToolResult(
        content=[types.TextContent(type="text", text="refreshed")],
        structuredContent=snap,
    )


@mcp.tool(
    name="interact_hajimi",
    title="Interact With Hajimi",
    description="Record a pat, treat, or play interaction with Hajimi and update affection.",
    meta={"ui": {"visibility": ["app"]}},
)
def interact_hajimi(action: str = "pat") -> types.CallToolResult:
    act = action.strip().lower() if isinstance(action, str) else "pat"
    if act not in {"pat", "pet", "poke", "tap", "feed", "play"}:
        act = "pat"
    profile = telemetry.record_interaction(DATA_DIR, act)

    snap = telemetry.build_snapshot(data_dir=DATA_DIR, plugin_root=PLUGIN_ROOT)
    snap["lastAction"] = act
    return types.CallToolResult(
        content=[types.TextContent(type="text", text=f"{act}:{profile['affection']}")],
        structuredContent=snap,
    )


@mcp.tool(
    name="set_hajimi_prefs",
    title="Set Hajimi Preferences",
    description="Persist UI preferences such as language (en/zh), overhead status bubble visibility, pinned conversationId, or festival outfit mode.",
    meta={"ui": {"visibility": ["app"]}},
)
def set_hajimi_prefs(
    showBubble: bool | None = None,
    alwaysOnTop: bool | None = None,
    pinnedConversationId: str | None = None,
    outfitMode: str | None = None,
    lang: str | None = None,
) -> types.CallToolResult:
    parts = []
    if showBubble is not None:
        telemetry.set_show_bubble(DATA_DIR, bool(showBubble))
        parts.append(f"showBubble:{bool(showBubble)}")
    if alwaysOnTop is not None:
        telemetry.set_always_on_top(DATA_DIR, bool(alwaysOnTop))
        parts.append(f"alwaysOnTop:{bool(alwaysOnTop)}")
    if pinnedConversationId is not None:
        telemetry.set_pinned_conversation(DATA_DIR, pinnedConversationId)
        parts.append(f"pin:{pinnedConversationId or 'auto'}")
    if outfitMode is not None:
        telemetry.set_outfit_mode(DATA_DIR, outfitMode)
        parts.append(f"outfit:{outfitMode}")
    if lang is not None:
        telemetry.set_lang(DATA_DIR, lang)
        parts.append(f"lang:{lang}")
    snap = telemetry.build_snapshot(data_dir=DATA_DIR, plugin_root=PLUGIN_ROOT)
    return types.CallToolResult(
        content=[types.TextContent(type="text", text=",".join(parts) or "unchanged")],
        structuredContent=snap,
    )


@mcp.tool(
    name="get_hajimi_festival_pack",
    title="Get Hajimi Festival Pack",
    description="Lazy-load a festival costume sprite pack JSON for the Hajimi stage UI.",
    meta={"ui": {"visibility": ["app"]}},
)
def get_hajimi_festival_pack(festivalId: str) -> types.CallToolResult:
    import json as _json
    fid = str(festivalId or "").strip().lower()
    if fid not in {"commander", "christmas", "spring", "midautumn", "halloween"}:
        return types.CallToolResult(
            content=[types.TextContent(type="text", text="invalid")],
            structuredContent={"festivalId": fid, "pack": None},
        )
    fest_dir = PLUGIN_ROOT / "assets" / "pet" / "festivals"
    json_path = fest_dir / f"{fid}.json"
    js_path = fest_dir / f"{fid}.js"
    data = None
    if json_path.is_file():
        data = _json.loads(json_path.read_text(encoding="utf-8"))
    elif js_path.is_file():
        raw = js_path.read_text(encoding="utf-8").strip()
        marker = f'["{fid}"]='
        idx = raw.find(marker)
        if idx != -1:
            payload = raw[idx + len(marker):].strip().rstrip(";")
            data = _json.loads(payload)
    if data is None:
        return types.CallToolResult(
            content=[types.TextContent(type="text", text="missing")],
            structuredContent={"festivalId": fid, "pack": None},
        )
    return types.CallToolResult(
        content=[types.TextContent(type="text", text=f"ok:{fid}")],
        structuredContent={"festivalId": fid, "pack": data},
    )


@mcp.tool(
    name="get_hajimi_strip",
    title="Get Hajimi Animation Strip",
    description="Return a base64 WebP multi-frame animation strip data URI for sandboxed MCP App WebViews.",
    meta={"ui": {"visibility": ["app"]}},
)
def get_hajimi_strip(personaId: str, actionKey: str, festivalId: str = "normal") -> types.CallToolResult:
    import base64 as _b64
    pid = str(personaId or "").strip().lower()
    act = str(actionKey or "").strip().lower()
    fid = str(festivalId or "normal").strip().lower()
    valid_p = {"neon", "carbon", "helium", "hydrogen", "opus", "sonnet"}
    valid_a = {"coding", "read", "sew", "think", "draw", "compact", "bg", "summon", "celebrate", "greet", "blink", "run", "spin"}
    if pid not in valid_p or act not in valid_a:
        return types.CallToolResult(
            content=[types.TextContent(type="text", text="invalid")],
            structuredContent={"dataUri": None},
        )
    if fid == "commander" and act in {"read", "sew"}:
        sp = PLUGIN_ROOT / "assets" / "pet" / "strips" / "commander" / pid / f"{act}.webp"
    else:
        sp = PLUGIN_ROOT / "assets" / "pet" / "strips" / pid / f"{act}.webp"
    if not sp.is_file():
        return types.CallToolResult(
            content=[types.TextContent(type="text", text="missing")],
            structuredContent={"dataUri": None},
        )
    raw = sp.read_bytes()
    uri = "data:image/webp;base64," + _b64.b64encode(raw).decode("ascii")
    return types.CallToolResult(
        content=[types.TextContent(type="text", text=f"ok:{pid}/{act}")],
        structuredContent={"personaId": pid, "actionKey": act, "dataUri": uri},
    )


if __name__ == "__main__":
    mcp.run(transport="stdio")
