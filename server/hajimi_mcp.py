#!/usr/bin/env python3
"""Official Antigravity MCP App server for Hajimi Starlight (v2.0).

Uses adapters/telemetry.py for verified real data:
- hooks.json -> state.json (live action/mood/errors)
- transcript.jsonl -> Context used tokens (ref model limit, overridable)
- agy usage --json -> 5h & weekly quotas + reset countdowns
"""

from __future__ import annotations

import argparse
import atexit
import base64
from collections import OrderedDict
import fcntl
import json
import os
import subprocess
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

_VALID_PERSONAS = frozenset({"neon", "carbon", "helium", "hydrogen", "opus", "sonnet"})
_VALID_ACTIONS = frozenset(
    {"idle", "sleepy", "error", "coding", "read", "sew", "think", "draw", "compact", "bg", "summon", "celebrate", "greet", "goal", "run", "spin"}
)
_VALID_FESTIVALS = frozenset({"commander", "christmas", "spring", "midautumn", "halloween"})

_STAGE_HTML_CACHE: tuple[str, int, int, int, str] | None = None
_FESTIVAL_PACK_CACHE: dict[str, tuple[str, int, int, int, Any]] = {}
_STRIP_URI_CACHE: OrderedDict[tuple[str, str, str], tuple[str, int, int, int, str]] = OrderedDict()
_STRIP_URI_CACHE_MAX = 128

sys.path.insert(0, str(PLUGIN_ROOT / "adapters"))
import shared_io  # noqa: E402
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
    global _STAGE_HTML_CACHE
    path_str = str(STAGE_HTML_PATH)
    try:
        st = os.stat(path_str)
    except OSError:
        _STAGE_HTML_CACHE = None
        return "<!doctype html><html><body><p>stage.html not found</p></body></html>"
    ino = int(getattr(st, "st_ino", 0) or 0)
    size = int(st.st_size)
    mtime_ns = int(st.st_mtime_ns)
    cached = _STAGE_HTML_CACHE
    if cached is not None and cached[0] == path_str and cached[1] == ino and cached[2] == size and cached[3] == mtime_ns:
        return cached[4]
    text = STAGE_HTML_PATH.read_text(encoding="utf-8")
    _STAGE_HTML_CACHE = (path_str, ino, size, mtime_ns, text)
    return text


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
    cache = ctx.get("cache") or {}
    five = (snap.get("quota") or {}).get("fiveHour") or {}
    wk = (snap.get("quota") or {}).get("weekly") or {}
    ctx_str = f"{round(ctx['usedRatio'] * 100)}%" if ctx.get("available") else "--"
    if cache.get("available"):
        by_model = cache.get("byModel") if isinstance(cache.get("byModel"), list) else []
        zh_parts: list[str] = []
        en_parts: list[str] = []
        if cache.get("latestAvailable"):
            zh_parts.append(f"上次 {cache['latestHitPercent']}%")
            en_parts.append(f"last {cache['latestHitPercent']}%")
        if by_model:
            zh_models = "、".join(f"{m['model']} {m['sessionHitPercent']}%" for m in by_model[:6] if m.get("model"))
            en_models = ", ".join(f"{m['model']} {m['sessionHitPercent']}%" for m in by_model[:6] if m.get("model"))
            if zh_models:
                zh_parts.append(zh_models)
            if en_models:
                en_parts.append(en_models)
        cache_zh = f"{cache['sessionHitPercent']}%（{'；'.join(zh_parts)}）" if zh_parts else f"{cache['sessionHitPercent']}%"
        cache_en = f"{cache['sessionHitPercent']}% ({'; '.join(en_parts)})" if en_parts else f"{cache['sessionHitPercent']}%"
    else:
        cache_zh = "--"
        cache_en = "--"
    h5_str = f"{five['remainingPercent']}%" if five.get("available") else "--"
    wk_str = f"{wk['remainingPercent']}%" if wk.get("available") else "--"
    lang = str((snap.get("profile") or {}).get("lang") or "en")
    if lang == "zh":
        summary = (
            f"哈基米星夜已打开。状态：{snap['mood']}（{snap['bubble']}）；"
            f"上下文已用 {ctx_str}，缓存命中 {cache_zh}，5h 配额剩 {h5_str}，周配额剩 {wk_str}。"
        )
    else:
        summary = (
            f"Hajimi Starlight opened. State: {snap['mood']} ({snap['bubble']}); "
            f"Context used {ctx_str}, cache hit {cache_en}, 5h quota {h5_str} left, weekly quota {wk_str} left."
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
    description="Persist UI preferences such as language (en/zh), overhead status bubble visibility, always-on-top mode, or festival outfit mode.",
    meta={"ui": {"visibility": ["app"]}},
)
def set_hajimi_prefs(
    showBubble: bool | None = None,
    alwaysOnTop: bool | None = None,
    outfitMode: str | None = None,
    lang: str | None = None,
) -> types.CallToolResult:
    parts = []
    changed = (showBubble is not None) or (alwaysOnTop is not None) or (outfitMode is not None) or (lang is not None)
    if changed:
        store_dir = telemetry._resolve_shared_store_dir(DATA_DIR)
        prof = telemetry.read_profile(store_dir)
        if showBubble is not None:
            prof["showBubble"] = bool(showBubble)
            parts.append(f"showBubble:{bool(showBubble)}")
        if alwaysOnTop is not None:
            aot_val = bool(alwaysOnTop)
            prof["alwaysOnTop"] = aot_val
            parts.append(f"alwaysOnTop:{aot_val}")
        if outfitMode is not None:
            cleaned_om = str(outfitMode or "auto").strip().lower()
            prof["outfitMode"] = cleaned_om if cleaned_om in telemetry.VALID_OUTFIT_MODES else "auto"
            parts.append(f"outfit:{outfitMode}")
        if lang is not None:
            cleaned_lg = str(lang or "en").strip().lower()
            prof["lang"] = cleaned_lg if cleaned_lg in telemetry.VALID_LANGS else "en"
            parts.append(f"lang:{lang}")
        shared_io.atomic_write_json(store_dir / "pet_profile.json", prof)
        if alwaysOnTop is not None:
            anchor_path = store_dir / "overlay_anchor.json"
            anchor = shared_io.load_json(anchor_path)
            if anchor:
                anchor["followActiveOnly"] = not bool(alwaysOnTop)
                shared_io.atomic_write_json(anchor_path, anchor)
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
    fid = str(festivalId or "").strip().lower()
    if fid not in _VALID_FESTIVALS:
        return types.CallToolResult(
            content=[types.TextContent(type="text", text="invalid")],
            structuredContent={"festivalId": fid, "pack": None},
        )
    fest_dir = f"{PLUGIN_ROOT}/assets/pet/festivals"
    json_path_str = f"{fest_dir}/{fid}.json"
    js_path_str = f"{fest_dir}/{fid}.js"
    src_path_str = ""
    src_is_json = False
    st: os.stat_result | None = None
    try:
        st = os.stat(json_path_str)
        src_path_str = json_path_str
        src_is_json = True
    except OSError:
        try:
            st = os.stat(js_path_str)
            src_path_str = js_path_str
        except OSError:
            st = None
    if st is None:
        _FESTIVAL_PACK_CACHE.pop(fid, None)
        return types.CallToolResult(
            content=[types.TextContent(type="text", text="missing")],
            structuredContent={"festivalId": fid, "pack": None},
        )
    ino = int(getattr(st, "st_ino", 0) or 0)
    size = int(st.st_size)
    mtime_ns = int(st.st_mtime_ns)
    cached = _FESTIVAL_PACK_CACHE.get(fid)
    if cached is not None and cached[0] == src_path_str and cached[1] == ino and cached[2] == size and cached[3] == mtime_ns:
        data = cached[4]
    else:
        data = None
        if src_is_json:
            with open(src_path_str, "r", encoding="utf-8") as fh:
                data = json.load(fh)
        else:
            with open(src_path_str, "r", encoding="utf-8") as fh:
                raw = fh.read().strip()
            marker = f'["{fid}"]='
            idx = raw.find(marker)
            if idx != -1:
                payload = raw[idx + len(marker):].strip().rstrip(";")
                data = json.loads(payload)
        if data is not None:
            _FESTIVAL_PACK_CACHE[fid] = (src_path_str, ino, size, mtime_ns, data)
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
    pid = str(personaId or "").strip().lower()
    act = str(actionKey or "").strip().lower()
    fid = str(festivalId or "normal").strip().lower()
    if pid not in _VALID_PERSONAS or act not in _VALID_ACTIONS:
        return types.CallToolResult(
            content=[types.TextContent(type="text", text="invalid")],
            structuredContent={"dataUri": None},
        )
    strips_root = f"{PLUGIN_ROOT}/assets/pet/strips"
    sp_str = ""
    st: os.stat_result | None = None
    if fid in _VALID_FESTIVALS:
        cand = f"{strips_root}/{fid}/{pid}/{act}.webp"
        try:
            st = os.stat(cand)
            sp_str = cand
        except OSError:
            st = None
    if st is None:
        cand = f"{strips_root}/{pid}/{act}.webp"
        try:
            st = os.stat(cand)
            sp_str = cand
        except OSError:
            return types.CallToolResult(
                content=[types.TextContent(type="text", text="missing")],
                structuredContent={"dataUri": None},
            )
    ino = int(getattr(st, "st_ino", 0) or 0)
    size = int(st.st_size)
    mtime_ns = int(st.st_mtime_ns)
    ckey = (pid, act, fid)
    cached = _STRIP_URI_CACHE.get(ckey)
    if cached is not None and cached[0] == sp_str and cached[1] == ino and cached[2] == size and cached[3] == mtime_ns:
        _STRIP_URI_CACHE.move_to_end(ckey)
        uri = cached[4]
    else:
        with open(sp_str, "rb") as fh:
            raw = fh.read()
        uri = "data:image/webp;base64," + base64.b64encode(raw).decode("ascii")
        _STRIP_URI_CACHE[ckey] = (sp_str, ino, size, mtime_ns, uri)
        _STRIP_URI_CACHE.move_to_end(ckey)
        while len(_STRIP_URI_CACHE) > _STRIP_URI_CACHE_MAX:
            _STRIP_URI_CACHE.popitem(last=False)
    return types.CallToolResult(
        content=[types.TextContent(type="text", text=f"ok:{pid}/{act}")],
        structuredContent={"personaId": pid, "actionKey": act, "dataUri": uri},
    )


_OVERLAY_PROC: subprocess.Popen[bytes] | None = None


def _is_overlay_lock_held(overlay_data_dir: Path) -> bool:
    """Return True if a live hajimi-overlay holds overlay.lock via flock."""
    lock_path = overlay_data_dir / "overlay.lock"
    if not lock_path.is_file():
        return False
    fd = -1
    try:
        fd = os.open(str(lock_path), os.O_RDWR | getattr(os, "O_CLOEXEC", 0))
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return True
        try:
            fcntl.flock(fd, fcntl.LOCK_UN)
        except Exception:
            pass
        return False
    except Exception:
        return False
    finally:
        if fd >= 0:
            try:
                os.close(fd)
            except Exception:
                pass


def _is_overlay_running(overlay_data_dir: Path | None = None) -> bool:
    """Return True if a healthy hajimi-overlay is running (ignoring one whose owner already exited)."""
    target_dir = overlay_data_dir or (DEFAULT_DATA_DIR if shared_io.is_cli_data_dir(DATA_DIR) else DATA_DIR)
    if _is_overlay_lock_held(target_dir):
        return True
    for attempt in range(6):
        try:
            res = subprocess.run(
                ["ps", "-axo", "pid=,args="],
                stdin=subprocess.DEVNULL,
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                text=True,
                timeout=2,
                check=False,
            )
            if res.returncode != 0:
                return False
            exiting_found = False
            for line in res.stdout.splitlines():
                if "hajimi-overlay" not in line:
                    continue
                parts = line.strip().split(None, 1)
                if len(parts) < 2:
                    continue
                args_str = parts[1]
                if "hajimi-overlay" not in args_str.split()[0]:
                    continue
                owner_alive = True
                for tok in args_str.split():
                    if tok.startswith("--owner-pid="):
                        try:
                            opid = int(tok.split("=", 1)[1])
                            os.kill(opid, 0)
                        except ProcessLookupError:
                            owner_alive = False
                        except Exception:
                            pass
                if owner_alive or _has_other_mcp_server_running():
                    return True
                exiting_found = True
            if not exiting_found:
                return False
            if attempt < 5:
                time.sleep(0.1)
        except Exception:
            return False
    return False


def _has_other_mcp_server_running() -> bool:
    """Return True if another hajimi_mcp.py process (App or CLI) is still running."""
    my_pid = os.getpid()
    try:
        res = subprocess.run(
            ["ps", "-axo", "pid=,args="],
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            text=True,
            timeout=2,
            check=False,
        )
        if res.returncode != 0:
            return False
        for line in res.stdout.splitlines():
            if "hajimi_mcp.py" not in line:
                continue
            parts = line.strip().split(None, 1)
            if len(parts) < 2:
                continue
            try:
                pid = int(parts[0])
            except ValueError:
                continue
            if pid > 1 and pid != my_pid:
                return True
    except Exception:
        return False
    return False


def _stop_owned_overlay() -> None:
    global _OVERLAY_PROC
    proc = _OVERLAY_PROC
    _OVERLAY_PROC = None
    if proc is None:
        return
    # Keep the shared overlay alive if the sibling host (App or CLI) still has an active MCP server
    if _has_other_mcp_server_running():
        return
    try:
        if proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=2)
            except Exception:
                proc.kill()
    except Exception:
        pass
    try:
        overlay_data_dir = DEFAULT_DATA_DIR if shared_io.is_cli_data_dir(DATA_DIR) else DATA_DIR
        pid_file = overlay_data_dir / "overlay.pid"
        if pid_file.is_file() and pid_file.read_text(encoding="utf-8").strip() == str(proc.pid):
            pid_file.unlink(missing_ok=True)
    except Exception:
        pass


def _ensure_overlay_started() -> None:
    global _OVERLAY_PROC
    if sys.platform != "darwin":
        return
    if os.environ.get("HAJIMI_NO_AUTO_OVERLAY", "").strip().lower() in {"1", "true", "yes"}:
        return
    bin_path = PLUGIN_ROOT / "bin" / "hajimi-overlay"
    if not (bin_path.is_file() and os.access(bin_path, os.X_OK)):
        return
    launch_fd = -1
    try:
        overlay_data_dir = DEFAULT_DATA_DIR if shared_io.is_cli_data_dir(DATA_DIR) else DATA_DIR
        overlay_data_dir.mkdir(parents=True, exist_ok=True)
        launch_lock = overlay_data_dir / "overlay.launch.lock"
        launch_fd = os.open(
            str(launch_lock),
            os.O_CREAT | os.O_RDWR | getattr(os, "O_CLOEXEC", 0),
            0o600,
        )
        fcntl.flock(launch_fd, fcntl.LOCK_EX)
        if _is_overlay_running(overlay_data_dir):
            return
        proc = subprocess.Popen(
            [str(bin_path), f"--plugin-root={PLUGIN_ROOT}", f"--data-dir={overlay_data_dir}", f"--owner-pid={os.getpid()}"],
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        for _ in range(15):
            if _is_overlay_lock_held(overlay_data_dir) or proc.poll() is not None:
                break
            time.sleep(0.02)
        if proc.poll() is None:
            _OVERLAY_PROC = proc
            pid_file = overlay_data_dir / "overlay.pid"
            try:
                cur = pid_file.read_text(encoding="utf-8").strip() if pid_file.is_file() else ""
                if cur != str(proc.pid):
                    pid_file.write_text(f"{proc.pid}\n", encoding="utf-8")
            except Exception:
                pass
            atexit.register(_stop_owned_overlay)
    except Exception:
        pass
    finally:
        if launch_fd >= 0:
            try:
                fcntl.flock(launch_fd, fcntl.LOCK_UN)
            except Exception:
                pass
            try:
                os.close(launch_fd)
            except Exception:
                pass


if __name__ == "__main__":
    _ensure_overlay_started()
    mcp.run(transport="stdio")
