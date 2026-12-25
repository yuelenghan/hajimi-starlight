#!/usr/bin/env python3
"""Real-data telemetry adapter for Hajimi Starlight.

Verified local data sources (never fabricates fake numbers):
1. Agent lifecycle state/action: Official hooks.json -> $PLUGIN_DATA/state.json
2. Context usage (used tokens): Active conversation transcript.jsonl
   (latest PLANNER_RESPONSE: input_tokens + cache_read_tokens + output_tokens).
   Context window limit is mapped to documented model-family reference caps
   and clearly flagged as `isReferenceLimit: true`, overridable via
   $PLUGIN_DATA/adapter_config.json.
3. 5-hour & weekly quotas: Official `agy usage --json` CLI output, cached
   for 45s in $PLUGIN_DATA/usage_cache.json. Overridable via
   $PLUGIN_DATA/adapter_config.json (`customQuotaFile`).
"""

from __future__ import annotations

import argparse
from collections import deque
import errno
import fcntl
import heapq
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

PLUGIN_ROOT = Path(__file__).resolve().parent.parent
if str(Path(__file__).resolve().parent) not in sys.path:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
from shared_io import (  # noqa: E402
    DEFAULT_ANNOTATIONS_DIR,
    DEFAULT_APP_HOME,
    DEFAULT_CLI_ANNOTATIONS_DIR,
    DEFAULT_CLI_DATA_DIR,
    DEFAULT_CLI_HOME,
    DEFAULT_CLI_PRESENCE_DIR,
    DEFAULT_DATA_DIR,
    atomic_write_json,
    derive_antigravity_home,
    detect_transcript_phase as _detect_transcript_phase,
    detect_transcript_phase_details as _detect_transcript_phase_details,
    fetch_conversation_title_via_ls as _fetch_title_via_ls,
    is_cli_data_dir,
    is_default_host_data_dir,
    is_subagent_transcript as _is_subagent_transcript,
    load_json,
    load_json_cached,
    read_annotation_full as _read_annotation_full,
    read_annotation_metadata as _read_annotation_metadata,
    read_annotation_with_mtime as _read_annotation_with_mtime,
    scan_recent_annotations as _scan_recent_annotations,
)
DEFAULT_AGY_BIN = shutil.which("agy") or str(Path.home() / ".local/bin/agy")
USAGE_CACHE_TTL_SEC = 45.0
TRANSIENT_STATES = {"celebrate", "happy", "greet", "surprised", "handoff_commander", "handoff_executor"}
ACTIVE_STATES = {"coding", "reading", "running", "exploring", "drawing", "working", "thinking", "compacting", "summoning", "bg_tasks", "error", "surprised", "handoff_commander", "handoff_executor"}
IN_PROGRESS_WORK_STATES = ACTIVE_STATES - {"error", "surprised"}
STALE_ACTIVE_WORK_SECONDS = 600.0
STALE_COMPLETED_BG_SECONDS = 7200.0
VIEW_TIE_TOLERANCE_SEC = 0.25

WORK_LATCH_SECONDS = 0.6
SUBAGENTS_CACHE_NAME = "subagents_cache.json"
VIEW_FOCUS_CACHE_NAME = "view_focus.json"
FIVE_HOUR_LOW_THRESHOLD = 0.25
WEEKLY_LOW_THRESHOLD_PCT = 10

DEFAULT_CONTEXT_LIMITS: dict[str, int] = {
    "gemini": 512_000,
    "orchestrator": 512_000,
    "claude": 840_000,
    "gpt": 200_000,
}

STATE_BUBBLES_I18N: dict[str, dict[str, str]] = {
    "en": {
        "idle": "Idle~",
        "greet": "New session started ✦",
        "thinking": "Thinking…",
        "reading": "Reading files 📖",
        "coding": "Writing code ⌨️",
        "running": "Running task ⚙️",
        "exploring": "Searching the web 🔭",
        "drawing": "Drawing art 🍌",
        "working": "Working on task ⚙️",
        "compacting": "Compacting context ✦",
        "summoning": "Summoning clones ✦",
        "handoff_commander": "Handing off to Commander 🎖️",
        "handoff_executor": "Handing off to Executor ⚡",
        "bg_tasks": "Background tasks running ⚙️",
        "happy": "Step completed ✦",
        "error": "Something went wrong 💦",
        "surprised": "Stopped manually 🐾",
        "celebrate": "All tasks complete 🎉",
        "goal": "Goal locked — pushing to finish 🎯",
        "quota_warn": "Remaining quota is low…",
        "sleepy": "Resting quietly Zzz",
    },
    "zh": {
        "idle": "待机休息中~",
        "greet": "新会话开始啦 ✦",
        "thinking": "正在思考…",
        "reading": "正在查文件 📖",
        "coding": "正在写代码 ⌨️",
        "running": "正在运行任务 ⚙️",
        "exploring": "正在上网查资料 🔭",
        "drawing": "正在画图 🍌",
        "working": "正在处理任务 ⚙️",
        "compacting": "正在压缩上下文 ✦",
        "summoning": "正在召唤分身 ✦",
        "handoff_commander": "移交指挥官 🎖️",
        "handoff_executor": "移交执行者 ⚡",
        "bg_tasks": "后台任务运行中 ⚙️",
        "happy": "这一步完成了 ✦",
        "error": "执行出错了 💦",
        "surprised": "已手动停止 🐾",
        "celebrate": "任务全部完成 🎉",
        "goal": "目标锁定，全力推进中 🎯",
        "quota_warn": "剩余额度偏低啦…",
        "sleepy": "空闲打盹中 Zzz",
    },
}
STATE_BUBBLES = STATE_BUBBLES_I18N["en"]


_ISO_TS_CACHE: dict[str, float | None] = {}
_ISO_TS_CACHE_MAX = 256


def _cached_iso_epoch(iso_str: str | None) -> float | None:
    if not iso_str:
        return None
    s = iso_str if isinstance(iso_str, str) else str(iso_str)
    hit = _ISO_TS_CACHE.get(s)
    if hit is not None or s in _ISO_TS_CACHE:
        return hit
    try:
        st = s.strip()
        if st.endswith("Z"):
            st = st[:-1] + "+00:00"
        dt = datetime.fromisoformat(st)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        val: float | None = dt.timestamp()
    except Exception:
        val = None
    if len(_ISO_TS_CACHE) >= _ISO_TS_CACHE_MAX:
        _ISO_TS_CACHE.pop(next(iter(_ISO_TS_CACHE)), None)
    _ISO_TS_CACHE[s] = val
    return val


def parse_iso_seconds(iso_str: str | None, now: float, lang: str = "en") -> tuple[float | None, str]:
    epoch = _cached_iso_epoch(iso_str)
    if epoch is None:
        return None, ""
    rem = max(0.0, epoch - now)
    return round(rem, 1), format_duration(rem, lang=lang)


def format_duration(seconds: float | None, lang: str = "en") -> str:
    if seconds is None:
        return ""
    is_zh = lang == "zh"
    total = int(max(0, round(seconds)))
    if total <= 0:
        return "即将重置" if is_zh else "Resetting soon"
    days, rem = divmod(total, 86400)
    hours, rem = divmod(rem, 3600)
    minutes, _ = divmod(rem, 60)
    if is_zh:
        if days > 0:
            return f"{days}天{hours}小时"
        if hours > 0:
            return f"{hours}小时{minutes}分"
        if minutes > 0:
            return f"{minutes}分钟"
        return f"{total}秒"
    if days > 0:
        return f"{days}d {hours}h"
    if hours > 0:
        return f"{hours}h {minutes}m"
    if minutes > 0:
        return f"{minutes}m"
    return f"{total}s"


VALID_LANGS = {"en", "zh"}


def default_profile() -> dict[str, Any]:
    return {
        "affection": 12,
        "pats": 0,
        "treats": 0,
        "plays": 0,
        "lastInteractionAt": 0.0,
        "showBubble": True,
        "alwaysOnTop": False,
        "outfitMode": "auto",
        "lang": "en",
    }


VALID_OUTFIT_MODES = {"auto", "normal", "commander", "christmas", "spring", "midautumn", "halloween"}

FESTIVALS_I18N: dict[str, dict[str, dict[str, str]]] = {
    "en": {
        "normal": {"id": "normal", "name": "Daily Starlight", "short": "Daily", "emoji": "✦", "greet": "New adventure starts nya~ ✦"},
        "commander": {"id": "commander", "name": "Star Commander", "short": "Cmd", "emoji": "🎖️", "greet": "Commander in position, mapping the plan 🎖️"},
        "christmas": {"id": "christmas", "name": "Starlight Christmas", "short": "Xmas", "emoji": "🎄", "greet": "Merry Christmas nya~ 🎄"},
        "spring": {"id": "spring", "name": "Spring Koi Festival", "short": "Spring", "emoji": "🧧", "greet": "Happy New Year nya~ 🧧"},
        "midautumn": {"id": "midautumn", "name": "Moonlight Osmanthus", "short": "Moon", "emoji": "🌕", "greet": "Happy Mid-Autumn nya~ 🌕"},
        "halloween": {"id": "halloween", "name": "Starlight Witch", "short": "Spooky", "emoji": "🎃", "greet": "Trick or treat nya~ 🎃"},
    },
    "zh": {
        "normal": {"id": "normal", "name": "日常星夜装", "short": "日常", "emoji": "✦", "greet": "新冒险开始啦喵~ ✦"},
        "commander": {"id": "commander", "name": "星夜统帅装", "short": "统帅", "emoji": "🎖️", "greet": "指挥官就位，正在推演全局方案 🎖️"},
        "christmas": {"id": "christmas", "name": "圣诞星夜装", "short": "圣诞", "emoji": "🎄", "greet": "圣诞快乐喵~ 叮叮当 🎄"},
        "spring": {"id": "spring", "name": "新春锦鲤装", "short": "春节", "emoji": "🧧", "greet": "新春大吉喵~ 万事顺遂 🧧"},
        "midautumn": {"id": "midautumn", "name": "月华桂影装", "short": "中秋", "emoji": "🌕", "greet": "中秋快乐喵~ 花好月圆 🌕"},
        "halloween": {"id": "halloween", "name": "星夜魔女装", "short": "万圣", "emoji": "🎃", "greet": "不给糖就捣蛋喵~ 🎃"},
    },
}
FESTIVALS = FESTIVALS_I18N["en"]

LUNAR_FESTIVAL_RANGES: list[tuple[str, str, str]] = [
    # Spring Festival (除夕 .. 初五) verified via macOS NSCalendar(.chinese)
    ("2026-02-16", "2026-02-21", "spring"),
    ("2027-02-05", "2027-02-10", "spring"),
    ("2028-01-25", "2028-01-30", "spring"),
    ("2029-02-12", "2029-02-17", "spring"),
    ("2030-02-02", "2030-02-07", "spring"),
    ("2031-01-22", "2031-01-27", "spring"),
    ("2032-02-10", "2032-02-15", "spring"),
    ("2033-01-30", "2033-02-04", "spring"),
    ("2034-02-18", "2034-02-23", "spring"),
    ("2035-02-07", "2035-02-12", "spring"),
    ("2036-01-27", "2036-02-01", "spring"),
    # Mid-Autumn Festival (八月十四 .. 八月十六) verified via macOS NSCalendar(.chinese)
    ("2026-09-24", "2026-09-26", "midautumn"),
    ("2027-09-14", "2027-09-16", "midautumn"),
    ("2028-10-02", "2028-10-04", "midautumn"),
    ("2029-09-21", "2029-09-23", "midautumn"),
    ("2030-09-11", "2030-09-13", "midautumn"),
    ("2031-09-30", "2031-10-02", "midautumn"),
    ("2032-09-18", "2032-09-20", "midautumn"),
    ("2033-09-07", "2033-09-09", "midautumn"),
    ("2034-09-26", "2034-09-28", "midautumn"),
    ("2035-09-15", "2035-09-17", "midautumn"),
    ("2036-10-03", "2036-10-05", "midautumn"),
]


_DATE_YMD_RE = re.compile(r"\d{4}-\d{2}-\d{2}")
_FESTIVAL_PACKS_CACHE: dict[str, tuple[int, int, tuple[str, ...]]] = {}
_FESTIVAL_PACKS_CACHE_MAX = 32
_FESTIVAL_IDS_ORDERED = ("commander", "christmas", "spring", "midautumn", "halloween")


def _get_available_festival_packs(proot: Path) -> tuple[str, ...]:
    fest_dir = proot / "assets/pet/festivals"
    key = str(fest_dir)
    try:
        st = os.stat(key)
    except OSError:
        _FESTIVAL_PACKS_CACHE.pop(key, None)
        return ()
    ino = int(getattr(st, "st_ino", 0) or 0)
    mtime_ns = int(st.st_mtime_ns)
    cached = _FESTIVAL_PACKS_CACHE.get(key)
    if cached is not None and cached[0] == ino and cached[1] == mtime_ns:
        return cached[2]
    present: set[str] = set()
    try:
        with os.scandir(key) as it:
            for entry in it:
                name = entry.name
                if name.endswith(".json"):
                    present.add(name[:-5])
                elif name.endswith(".js"):
                    present.add(name[:-3])
    except OSError:
        return ()
    avail = tuple(fid for fid in _FESTIVAL_IDS_ORDERED if fid in present)
    if len(_FESTIVAL_PACKS_CACHE) >= _FESTIVAL_PACKS_CACHE_MAX and key not in _FESTIVAL_PACKS_CACHE:
        _FESTIVAL_PACKS_CACHE.pop(next(iter(_FESTIVAL_PACKS_CACHE)), None)
    _FESTIVAL_PACKS_CACHE[key] = (ino, mtime_ns, avail)
    return avail


def detect_today_festival(config: dict[str, Any] | None = None) -> str:
    override = (os.environ.get("HAJIMI_DATE_OVERRIDE") or "").strip()
    if not override and isinstance(config, dict):
        override = str(config.get("overrideDate") or "").strip()
    if override and _DATE_YMD_RE.fullmatch(override):
        ymd = override
    else:
        ymd = datetime.now().strftime("%Y-%m-%d")
    mmdd = ymd[5:10]
    if mmdd in ("12-24", "12-25"):
        return "christmas"
    if mmdd in ("10-30", "10-31"):
        return "halloween"
    for start, end, fid in LUNAR_FESTIVAL_RANGES:
        if start <= ymd <= end:
            return fid
    return "normal"


def resolve_festival_state(
    proot: Path,
    profile: dict[str, Any],
    config: dict[str, Any],
    orchestrator_role: str = "solo",
) -> dict[str, Any]:
    detected = detect_today_festival(config)
    outfit_mode = str(profile.get("outfitMode") or "auto").strip().lower()
    if outfit_mode not in VALID_OUTFIT_MODES:
        outfit_mode = "auto"

    avail_tuple = _get_available_festival_packs(proot)
    avail_set = set(avail_tuple)

    if orchestrator_role == "commander" and "commander" in avail_set:
        auto_target = "commander"
    elif detected != "normal" and detected in avail_set:
        auto_target = detected
    else:
        auto_target = "normal"

    candidate = auto_target if outfit_mode == "auto" else outfit_mode
    if candidate != "normal" and candidate not in avail_set:
        candidate = "normal"
    lang = str(profile.get("lang") or "en")
    if lang not in VALID_LANGS:
        lang = "en"
    return {
        "outfitMode": outfit_mode,
        "detectedToday": detected,
        "autoTarget": auto_target,
        "activeFestival": candidate,
        "meta": FESTIVALS_I18N[lang][candidate],
        "available": list(avail_tuple),
    }


def _resolve_shared_store_dir(data_dir: Path) -> Path:
    """Share profile/config/quota cache under App data dir when running against live CLI data dir."""
    if is_cli_data_dir(data_dir) and DEFAULT_DATA_DIR.parent.parent.is_dir():
        return DEFAULT_DATA_DIR
    return data_dir


def read_profile(data_dir: Path) -> dict[str, Any]:
    store_dir = _resolve_shared_store_dir(data_dir)
    prof = default_profile()
    stored = load_json_cached(store_dir / "pet_profile.json")
    for k in ("affection", "pats", "treats", "plays"):
        if isinstance(stored.get(k), (int, float)):
            prof[k] = int(stored[k])
    if isinstance(stored.get("lastInteractionAt"), (int, float)):
        prof["lastInteractionAt"] = float(stored["lastInteractionAt"])
    if isinstance(stored.get("showBubble"), bool):
        prof["showBubble"] = stored["showBubble"]
    if isinstance(stored.get("alwaysOnTop"), bool):
        prof["alwaysOnTop"] = stored["alwaysOnTop"]
    else:
        anchor = load_json_cached(store_dir / "overlay_anchor.json")
        if isinstance(anchor.get("followActiveOnly"), bool):
            prof["alwaysOnTop"] = not anchor["followActiveOnly"]
    if isinstance(stored.get("outfitMode"), str) and stored["outfitMode"].strip().lower() in VALID_OUTFIT_MODES:
        prof["outfitMode"] = stored["outfitMode"].strip().lower()
    if isinstance(stored.get("lang"), str) and stored["lang"].strip().lower() in VALID_LANGS:
        prof["lang"] = stored["lang"].strip().lower()
    return prof


def set_lang(data_dir: Path, lang: str) -> dict[str, Any]:
    store_dir = _resolve_shared_store_dir(data_dir)
    prof = read_profile(store_dir)
    cleaned = str(lang or "en").strip().lower()
    prof["lang"] = cleaned if cleaned in VALID_LANGS else "en"
    atomic_write_json(store_dir / "pet_profile.json", prof)
    return prof


def set_outfit_mode(data_dir: Path, mode: str) -> dict[str, Any]:
    store_dir = _resolve_shared_store_dir(data_dir)
    prof = read_profile(store_dir)
    cleaned = str(mode or "auto").strip().lower()
    prof["outfitMode"] = cleaned if cleaned in VALID_OUTFIT_MODES else "auto"
    atomic_write_json(store_dir / "pet_profile.json", prof)
    return prof


def set_show_bubble(data_dir: Path, show_bubble: bool) -> dict[str, Any]:
    store_dir = _resolve_shared_store_dir(data_dir)
    prof = read_profile(store_dir)
    prof["showBubble"] = bool(show_bubble)
    atomic_write_json(store_dir / "pet_profile.json", prof)
    return prof


def set_always_on_top(data_dir: Path, always_on_top: bool) -> dict[str, Any]:
    store_dir = _resolve_shared_store_dir(data_dir)
    val = bool(always_on_top)
    prof = read_profile(store_dir)
    prof["alwaysOnTop"] = val
    atomic_write_json(store_dir / "pet_profile.json", prof)
    anchor_path = store_dir / "overlay_anchor.json"
    anchor = load_json(anchor_path)
    if anchor:
        anchor["followActiveOnly"] = not val
        atomic_write_json(anchor_path, anchor)
    return prof


def record_interaction(data_dir: Path, action: str) -> dict[str, Any]:
    store_dir = _resolve_shared_store_dir(data_dir)
    prof = read_profile(store_dir)
    act = str(action or "pat").strip().lower()
    if act in ("pet", "pat"):
        prof["affection"] = int(prof.get("affection", 0)) + 2
        prof["pats"] = int(prof.get("pats", 0)) + 1
    elif act in ("poke", "tap"):
        prof["affection"] = int(prof.get("affection", 0)) + 1
        prof["plays"] = int(prof.get("plays", 0)) + 1
    elif act == "feed":
        prof["affection"] = int(prof.get("affection", 0)) + 3
        prof["treats"] = int(prof.get("treats", 0)) + 1
    elif act == "play":
        prof["affection"] = int(prof.get("affection", 0)) + 2
        prof["plays"] = int(prof.get("plays", 0)) + 1
    else:
        prof["affection"] = int(prof.get("affection", 0)) + 1
        prof["pats"] = int(prof.get("pats", 0)) + 1
    prof["lastInteractionAt"] = round(time.time(), 3)
    atomic_write_json(store_dir / "pet_profile.json", prof)
    return prof


def read_adapter_config(data_dir: Path) -> dict[str, Any]:
    store_dir = _resolve_shared_store_dir(data_dir)
    return load_json_cached(store_dir / "adapter_config.json")


def _model_group_type(model_name: str) -> str:
    lower = (model_name or "").lower()
    if any(tok in lower for tok in ("claude", "gpt", "opus", "sonnet")):
        return "claude"
    return "gemini"


TITLE_CACHE_TTL_SEC = 45.0
_LS_TITLE_FAIL_AT: dict[str, float] = {}
_GOAL_USER_REQ_RE = re.compile(r"<USER_REQUEST>\s*/goal\b")
_GOAL_CODE_STRIP_RE = re.compile(r"```[\s\S]*?```|`[^`]*`")
_TITLE_USER_REQ_RE = re.compile(r"<USER_REQUEST>\s*([\s\S]*?)\s*</USER_REQUEST>")
_TITLE_META_STRIP_RE = re.compile(r"<ADDITIONAL_METADATA>[\s\S]*?</ADDITIONAL_METADATA>")
_TITLE_SLASH_RE = re.compile(r"^/[a-zA-Z0-9_-]+\s+")
_GOAL_MODE_CACHE: dict[str, tuple[int, int, int, bool]] = {}
_GOAL_MODE_CACHE_MAX = 128


def _detect_goal_mode_from_transcript(tp: Path | None, *, st: os.stat_result | None = None) -> bool:
    """Return True if the active conversation has an active /goal session without GOAL_COMPLETE / GOAL_CANCELLED."""
    if not tp:
        return False
    key = str(tp)
    if st is None:
        try:
            st = os.stat(key)
        except OSError:
            _GOAL_MODE_CACHE.pop(key, None)
            return False
    ino = int(getattr(st, "st_ino", 0) or 0)
    size = int(st.st_size)
    mtime_ns = int(st.st_mtime_ns)
    cached = _GOAL_MODE_CACHE.get(key)
    if cached is not None and cached[0] == ino and cached[1] == size and cached[2] == mtime_ns:
        return cached[3]
    uni = _UNIFIED_TRANSCRIPT_STATE.get(key)
    if uni is not None and uni["inode"] == ino and uni["size"] == size and uni["mtime_ns"] == mtime_ns:
        active = bool(uni["goal_active"])
        if len(_GOAL_MODE_CACHE) >= _GOAL_MODE_CACHE_MAX and key not in _GOAL_MODE_CACHE:
            _GOAL_MODE_CACHE.pop(next(iter(_GOAL_MODE_CACHE)), None)
        _GOAL_MODE_CACHE[key] = (ino, size, mtime_ns, active)
        return active
    try:
        with open(key, "rb") as f:
            if size > 2_097_152:
                f.seek(size - 2_097_152)
            chunk = f.read()
        active = False
        for raw_line in chunk.splitlines():
            if b'"USER_INPUT"' in raw_line and (b"/goal" in raw_line or b"marked this task with /goal" in raw_line):
                try:
                    obj = json.loads(raw_line.decode("utf-8", errors="ignore"))
                    if isinstance(obj, dict) and obj.get("type") == "USER_INPUT":
                        c = str(obj.get("content") or "")
                        if _GOAL_USER_REQ_RE.search(c) or "marked this task with /goal" in c:
                            active = True
                except Exception:
                    pass
            elif b'"PLANNER_RESPONSE"' in raw_line and (b"GOAL_COMPLETE" in raw_line or b"GOAL_CANCELLED" in raw_line):
                try:
                    obj = json.loads(raw_line.decode("utf-8", errors="ignore"))
                    if isinstance(obj, dict) and obj.get("type") == "PLANNER_RESPONSE":
                        c = str(obj.get("content") or "")
                        # Ignore documentation mentions inside backticks or code fences
                        stripped = _GOAL_CODE_STRIP_RE.sub("", c)
                        if "<!-- GOAL_COMPLETE -->" in stripped or "<!-- GOAL_CANCELLED -->" in stripped:
                            active = False
                except Exception:
                    pass
        if len(_GOAL_MODE_CACHE) >= _GOAL_MODE_CACHE_MAX and key not in _GOAL_MODE_CACHE:
            _GOAL_MODE_CACHE.pop(next(iter(_GOAL_MODE_CACHE)), None)
        _GOAL_MODE_CACHE[key] = (ino, size, mtime_ns, active)
        return active
    except Exception:
        return False


def _extract_title_from_user_content(raw: str) -> str:
    m = _TITLE_USER_REQ_RE.search(raw)
    text = m.group(1) if m else _TITLE_META_STRIP_RE.sub("", raw)
    text = _TITLE_SLASH_RE.sub("", text.strip())
    text = " ".join(text.split())
    if not text:
        return ""
    return text[:35] + "…" if len(text) > 36 else text


def _extract_title_from_transcript(tp: Path | None) -> str:
    if not tp:
        return ""
    key = str(tp)
    uni = _UNIFIED_TRANSCRIPT_STATE.get(key)
    if uni is not None and uni.get("first_user_title"):
        return str(uni["first_user_title"])
    try:
        with open(key, "rb") as f:
            head = f.read(8192)
        for raw_line in head.splitlines():
            if b'"USER_INPUT"' not in raw_line:
                continue
            obj = json.loads(raw_line.decode("utf-8", errors="ignore"))
            if not isinstance(obj, dict) or obj.get("type") != "USER_INPUT":
                continue
            title = _extract_title_from_user_content(str(obj.get("content") or ""))
            if title:
                return title
    except Exception:
        return ""
    return ""


def _resolve_session_title(
    conv_id: str,
    entry: dict[str, Any],
    tp: Path | None,
    title_cache: dict[str, Any],
    now: float,
    ann_title: str = "",
) -> tuple[str, bool]:
    dirty = False
    cached_obj = title_cache.get(conv_id) if isinstance(title_cache.get(conv_id), dict) else {}
    cached_title = str(cached_obj.get("title") or "").strip()
    cached_at = float(cached_obj.get("fetchedAt") or 0.0)

    # Refresh official title from ConversationService when LS env vars are available
    live_title = ""
    if (
        conv_id
        and (os.environ.get("ANTIGRAVITY_LS_ADDRESS") or "").strip()
        and (not cached_title or (now - cached_at) > TITLE_CACHE_TTL_SEC)
    ):
        fail_at = _LS_TITLE_FAIL_AT.get(conv_id, 0.0)
        if (now - fail_at) >= 30.0:
            live = _fetch_title_via_ls(conv_id)
            if live:
                _LS_TITLE_FAIL_AT.pop(conv_id, None)
                title_cache[conv_id] = {"title": live, "fetchedAt": round(now, 3)}
                cached_title = live
                live_title = live
                dirty = True
            else:
                _LS_TITLE_FAIL_AT[conv_id] = now

    entry_title = str(entry.get("title") or "").strip()
    if live_title:
        return live_title, dirty
    if ann_title:
        return ann_title, dirty
    if cached_title:
        return cached_title, dirty
    if entry_title:
        return entry_title, dirty
    from_tp = _extract_title_from_transcript(tp)
    if from_tp:
        return from_tp, dirty
    return (f"Session #{conv_id[:4]}" if conv_id else "Current session"), dirty


PERSONAS_I18N: dict[str, dict[str, dict[str, str]]] = {
    "en": {
        "neon": {"id": "neon", "name": "Starlight Hajimi · Neon", "subtitle": "Flagship Architect", "accent": "#8B7CFF", "accent2": "#60A5FA"},
        "carbon": {"id": "carbon", "name": "Silver Carbon", "subtitle": "Hardcore Engineer", "accent": "#CBD5E1", "accent2": "#F59E0B"},
        "helium": {"id": "helium", "name": "Mint Helium", "subtitle": "Turbo Executor", "accent": "#34D399", "accent2": "#38BDF8"},
        "hydrogen": {"id": "hydrogen", "name": "Sky Hydrogen", "subtitle": "Agile Vanguard", "accent": "#38BDF8", "accent2": "#67E8F9"},
        "opus": {"id": "opus", "name": "Scholar Opus", "subtitle": "840K Deep Reasoning", "accent": "#D97757", "accent2": "#F6C177"},
        "sonnet": {"id": "sonnet", "name": "Graceful Sonnet", "subtitle": "All-Round Partner", "accent": "#E8836B", "accent2": "#FDA4AF"},
    },
    "zh": {
        "neon": {"id": "neon", "name": "星图贤者 · Neon", "subtitle": "旗舰架构规划", "accent": "#8B7CFF", "accent2": "#60A5FA"},
        "carbon": {"id": "carbon", "name": "碳晶攻坚手 · Carbon", "subtitle": "硬核工程主力", "accent": "#CBD5E1", "accent2": "#F59E0B"},
        "helium": {"id": "helium", "name": "疾风先驱 · Helium", "subtitle": "极速编码执行", "accent": "#34D399", "accent2": "#38BDF8"},
        "hydrogen": {"id": "hydrogen", "name": "澄空灵猫 · Hydrogen", "subtitle": "轻盈全能先锋", "accent": "#38BDF8", "accent2": "#67E8F9"},
        "opus": {"id": "opus", "name": "典雅学者 · Opus", "subtitle": "840K 深度推演", "accent": "#D97757", "accent2": "#F6C177"},
        "sonnet": {"id": "sonnet", "name": "诗意才女 · Sonnet", "subtitle": "优雅全能协作", "accent": "#E8836B", "accent2": "#FDA4AF"},
    },
}
PERSONAS = PERSONAS_I18N["en"]


MODEL_CACHE_NAME = "model_cache.json"
BG_TASKS_CACHE_NAME = "bg_tasks_cache.json"
BG_TASKS_CACHE_VERSION = 3
COMPACT_CACHE_NAME = "compact_cache.json"
COMPACT_SHOW_SECONDS = 7.0
COMPACT_AFTER_EMPTY_SECONDS = 12.0
_BG_TASK_START_RE = re.compile(r"\A(?:Created At: [^\n]+\n)?Tool is running as a background task with task id:\s*([0-9a-fA-F-]{32,48}/task-\d+)")
_BG_TASK_END_RE = re.compile(
    r'Task (?:id )?"([0-9a-fA-F-]{32,48}/task-\d+)" (?:was )?(?:finished|completed|canceled|cancelled|failed|killed|terminated)\b',
    re.IGNORECASE,
)
_BG_TASK_SENDER_RE = re.compile(r"sender=([0-9a-fA-F-]{32,48}/task-\d+)(?=[\s\]])")
_BG_TASK_CANCEL_RE = re.compile(
    r'Task (?:id )?"([0-9a-fA-F-]{32,48}/task-\d+)" (?:was )?(?:cancelled|canceled|killed|terminated|finished|completed|failed|not found|not running)\b',
    re.IGNORECASE,
)
_BG_TASK_LIST_RE = re.compile(r"You have (\d+) background task\(s\) currently running")
_BG_TASK_JSON_RE = re.compile(r'"taskId"\s*:\s*"([0-9a-fA-F-]{32,48}/task-\d+)"')
_BG_TASK_DESC_RE = re.compile(r"^Task Description:\s*(.+)$", re.MULTILINE)
_BG_TIMER_DESC_RE = re.compile(r"\ATimer:\s*([^,\n]+?)(?:,\s*Prompt:\s*(.*))?\Z", re.DOTALL)
_BG_CRON_DESC_RE = re.compile(r"\ACron:\s*([^,\n]+?)(?:,\s*Prompt:\s*(.*))?\Z", re.DOTALL)


def _iter_checkpoint_task_dicts(sec: str) -> list[dict[str, Any]]:
    """Extract JSON task objects from a CHECKPOINT Running Background Tasks block even if prompts contain braces."""
    out: list[dict[str, Any]] = []
    dec = json.JSONDecoder()
    idx = 0
    n = len(sec)
    while idx < n:
        brace = sec.find("{", idx)
        if brace < 0:
            break
        try:
            obj, end_idx = dec.raw_decode(sec, brace)
        except Exception:
            idx = brace + 1
            continue
        if isinstance(obj, dict) and obj.get("taskId"):
            out.append(obj)
        idx = max(brace + 1, end_idx)
    return out


def _pop_active_bg_task(active: dict[str, dict[str, Any]], target_tid: str) -> None:
    tid = str(target_tid or "").strip()
    if not tid:
        return
    active.pop(tid, None)
    for k in [k for k in active if k.endswith(f"/{tid}") or k.endswith(f"/task-{tid}")]:
        active.pop(k, None)
_BG_DUR_PART_RE = re.compile(r"(\d+(?:\.\d+)?)\s*([hms])", re.IGNORECASE)
_MODEL_SETTINGS_BLOCK_RE = re.compile(r"<USER_SETTINGS_CHANGE>([\s\S]*?)</USER_SETTINGS_CHANGE>")
_MODEL_SELECTION_RE = re.compile(r"changed setting `Model Selection` from [^\n]+? to ([^.\n<]+)")


def _unquote_arg(raw: Any) -> str:
    txt = str(raw or "").strip()
    if len(txt) >= 2 and txt[0] == '"' and txt[-1] == '"':
        try:
            txt = json.loads(txt)
        except Exception:
            txt = txt.strip('"')
    return str(txt).strip()


def _parse_timer_duration_seconds(dur_text: str) -> float | None:
    total = 0.0
    for num_str, unit in _BG_DUR_PART_RE.findall(str(dur_text or "")):
        try:
            val = float(num_str)
        except Exception:
            continue
        u = unit.lower()
        if u == "h":
            total += val * 3600.0
        elif u == "m":
            total += val * 60.0
        else:
            total += val
    return total if total > 0 else None


def _prune_expired_bg_tasks(tasks: list[dict[str, Any]], now_ts: float) -> list[dict[str, Any]]:
    return [
        t for t in tasks
        if isinstance(t, dict)
        and not (isinstance(t.get("expiresAt"), (int, float)) and now_ts > float(t["expiresAt"]))
    ]


def _clean_bg_summary(raw: Any, fallback: str = "后台任务") -> str:
    txt = _unquote_arg(raw)
    txt = " ".join(txt.split())[:42]
    return txt or fallback


_SUB_CREATED_RE = re.compile(r"\ACreated At:[^\n]*\nCompleted At:[^\n]*\nCreated the following subagent:\s*\{[\s\S]*?\"conversationId\"\s*:\s*\"([0-9a-fA-F-]{32,48})\"")
_SUB_SENDER_RE = re.compile(r"\[Message\][^\n]*?sender=([0-9a-fA-F-]{32,48})(?=[\s\]])")
_SUB_TOOL_MAP_I18N: dict[str, dict[str, tuple[str, str]]] = {
    "en": {
        "read_file": ("reading", "Reading"),
        "read_terminal": ("reading", "Terminal"),
        "grep_search": ("reading", "Searching"),
        "find_by_name": ("reading", "Finding"),
        "list_dir": ("reading", "Listing"),
        "edit_file": ("coding", "Coding"),
        "write_file": ("coding", "Writing"),
        "run_command": ("running", "Running"),
        "generate_image": ("drawing", "Drawing"),
        "search_web": ("exploring", "Browsing"),
        "search_marketplace": ("exploring", "Plugins"),
    },
    "zh": {
        "read_file": ("reading", "查看文件"),
        "read_terminal": ("reading", "查看终端输出"),
        "grep_search": ("reading", "搜索代码"),
        "find_by_name": ("reading", "查找文件"),
        "list_dir": ("reading", "查看目录"),
        "edit_file": ("coding", "写代码"),
        "write_file": ("coding", "写文件"),
        "run_command": ("running", "运行任务"),
        "generate_image": ("drawing", "画图中"),
        "search_web": ("exploring", "上网搜索"),
        "search_marketplace": ("exploring", "搜索插件"),
    },
}
_SUB_TOOL_MAP = _SUB_TOOL_MAP_I18N["en"]


def _clean_sub_arg(raw: Any) -> str:
    txt = str(raw or "").strip()
    if len(txt) >= 2 and txt[0] == '"' and txt[-1] == '"':
        try:
            txt = json.loads(txt)
        except Exception:
            txt = txt.strip('"')
    return str(txt).strip()


_SUB_CP_BLK_RE = re.compile(r'\{[\s\S]*?"running"\s*:\s*(?:true|false)\s*\}')
_SUB_CP_CID_RE = re.compile(r'"conversationId"\s*:\s*"([0-9a-fA-F-]{32,48})"')
_SUB_CP_RUN_RE = re.compile(r'"running"\s*:\s*(true|false)')
_SUB_CP_TYPE_RE = re.compile(r'"typeName"\s*:\s*"([^"]*)"')
_SUB_CP_ROLE_RE = re.compile(r'"role"\s*:\s*"([^"]*)"')
_UUID_RE = re.compile(r"[0-9a-fA-F-]{32,48}")
_CACHE_SPAWN_RE = re.compile(
    r"\ACreated At:[^\n]*\nCompleted At:[^\n]*\nCreated the following (?:subagent|worker|agent)[^\{]*\{[\s\S]*?\"conversationId\"\s*:\s*\"([0-9a-fA-F-]{32,48})\"",
    re.IGNORECASE,
)
_NON_MODEL_ENTRY_TYPES = {"GENERIC", "USER_INPUT", "SYSTEM_MESSAGE"}

_UNIFIED_TRANSCRIPT_STATE: dict[str, dict[str, Any]] = {}
_UNIFIED_TRANSCRIPT_STATE_MAX = 64
_CHILD_SUBAGENT_MEM_CACHE: dict[str, dict[str, Any]] = {}
_CHILD_SUBAGENT_MEM_CACHE_MAX = 256


def _new_unified_transcript_state(inode: int) -> dict[str, Any]:
    return {
        "inode": inode,
        "size": 0,
        "mtime_ns": 0,
        "offset": 0,
        "tail_sig": b"",
        "line_seq": 0,
        # Context / tail projection
        "latest_planner_usage": None,
        "latest_planner_step": 0,
        "latest_planner_seq": -1,
        "latest_any_usage": None,
        "latest_any_step": 0,
        "latest_any_seq": -1,
        "latest_non_cp_step": 0,
        "latest_non_cp_seq": -1,
        "latest_entry_type": "",
        "latest_entry_at": 0.0,
        "latest_planner_has_tools": None,
        "latest_cp_obj": None,
        "latest_cp_raw_step": 0,
        "latest_cp_step": 0,
        "latest_cp_seq": -1,
        "latest_cp_status": "",
        "compacted_at": 0.0,
        "first_planner_head": None,
        # Title & goal & selected model
        "first_user_title": "",
        "goal_active": False,
        "selected_model": "",
        "selected_step": -1,
        # Plan-Execute phase projection
        "plan_mode": None,
        "has_any_plan_sys": False,
        "phase_latest_planner_step": -1,
        "has_planner_after_phase": False,
        "phase_planner_model": "",
        # Background tasks projection
        "bg_active": {},
        "bg_step_meta": {},
        "bg_kill_meta": {},
        # Subagents projection
        "sub_active": {},
        "sub_ever_seen": {},
        "sub_queued_spawns": [],
        # Session cache stats projection
        "session_cache": 0,
        "session_total": 0,
        "turn_count": 0,
        "latest_cache": 0,
        "latest_total": 0,
        "latest_model": "",
        "latest_ts": 0.0,
        "last_seen_model": "",
        "by_model": {},
        "child_ids": [],
        "child_seen": set(),
    }


def _add_unified_child(state: dict[str, Any], cid_val: str) -> None:
    c = cid_val.strip()
    if c and c not in state["child_seen"]:
        state["child_seen"].add(c)
        state["child_ids"].append(c)


def _apply_unified_line(
    state: dict[str, Any],
    raw_line: bytes,
    deferred_generic: deque[tuple[int, bytes]],
    pre_obj: dict[str, Any] | None = None,
) -> None:
    line_seq = int(state["line_seq"]) + 1
    state["line_seq"] = line_seq

    if pre_obj is None:
        has_planner = b'"PLANNER_RESPONSE"' in raw_line
        has_user = b'"USER_INPUT"' in raw_line
        has_cp = b'"CHECKPOINT"' in raw_line
        has_tok = b'"input_tokens"' in raw_line
        has_msg = b"[Message]" in raw_line and b"sender=" in raw_line
        has_bg_kw = (
            b"background task" in raw_line
            or b"/task-" in raw_line
            or b"manage_task" in raw_line
            or b"cancelled" in raw_line
            or b"canceled" in raw_line
        )
        has_sub_kw = (
            b"invoke_subagent" in raw_line
            or b"Created the following" in raw_line
            or b"send_message" in raw_line
            or b"manage_subagents" in raw_line
        )
        has_phase_kw = b"Plan mode is " in raw_line or b"[plan review due]" in raw_line
        has_kill_wait = bool(state["bg_kill_meta"]) and b'"GENERIC"' in raw_line
        has_escape = b"\\u" in raw_line and (b'"SYSTEM_MESSAGE"' in raw_line or b'"GENERIC"' in raw_line)
        if not (
            has_planner
            or has_user
            or has_cp
            or has_tok
            or has_msg
            or has_bg_kw
            or has_sub_kw
            or has_phase_kw
            or has_kill_wait
            or has_escape
        ):
            if b'"GENERIC"' in raw_line and b'"step_index"' in raw_line:
                deferred_generic.append((line_seq, raw_line))
            return
        try:
            obj = json.loads(raw_line.decode("utf-8", errors="ignore"))
        except Exception:
            return
    else:
        obj = pre_obj

    if not isinstance(obj, dict):
        return

    otype = str(obj.get("type") or "")
    si = obj.get("step_index")
    ostep = int(si or 0) if isinstance(si, (int, float)) else 0
    raw_c = obj.get("content")
    c = str(raw_c or "") if raw_c is not None else ""
    ts = _parse_iso_timestamp(obj.get("created_at"))

    # 1. Context tail & head baseline tracking
    if otype in {"PLANNER_RESPONSE", "GENERIC", "USER_INPUT"} and ostep > 0:
        state["latest_non_cp_step"] = ostep
        state["latest_non_cp_seq"] = line_seq
        state["latest_entry_type"] = otype
        state["latest_entry_at"] = ts
        if otype == "PLANNER_RESPONSE":
            tc = obj.get("tool_calls")
            state["latest_planner_has_tools"] = bool(isinstance(tc, list) and len(tc) > 0)

    if otype == "CHECKPOINT":
        state["latest_cp_obj"] = {
            "output_tokens": obj.get("output_tokens"),
            "model": obj.get("model"),
            "created_at": obj.get("created_at"),
            "status": obj.get("status"),
            "content_len": len(c),
        }
        state["latest_cp_raw_step"] = ostep
        state["latest_cp_step"] = ostep or 1
        state["latest_cp_seq"] = line_seq
        state["latest_cp_status"] = str(obj.get("status") or "").upper()
        if ts > 0:
            state["compacted_at"] = ts

    if "input_tokens" in obj and otype != "CHECKPOINT":
        u_snap = {
            "input_tokens": obj.get("input_tokens"),
            "cache_read_tokens": obj.get("cache_read_tokens"),
            "output_tokens": obj.get("output_tokens"),
            "model": obj.get("model"),
            "created_at": obj.get("created_at"),
        }
        state["latest_any_usage"] = u_snap
        state["latest_any_step"] = ostep
        state["latest_any_seq"] = line_seq
        if otype == "PLANNER_RESPONSE":
            state["latest_planner_usage"] = u_snap
            state["latest_planner_step"] = ostep
            state["latest_planner_seq"] = line_seq
            if state["first_planner_head"] is None:
                in_tok0 = int(obj.get("input_tokens") or 0) + int(obj.get("cache_read_tokens") or 0)
                state["first_planner_head"] = (ostep, in_tok0, str(obj.get("model") or ""))

    # 2. Type-specific projections (title, goal, selected model, phase, bg tasks, subagents)
    bg_active: dict[str, dict[str, Any]] = state["bg_active"]
    bg_step_meta: dict[int, list[tuple[str, str, bool, float | None, str]]] = state["bg_step_meta"]
    bg_kill_meta: dict[int, list[str]] = state["bg_kill_meta"]
    sub_active: dict[str, dict[str, Any]] = state["sub_active"]
    sub_ever_seen: dict[str, dict[str, Any]] = state["sub_ever_seen"]
    sub_queued: list[tuple[str, str, str]] = state["sub_queued_spawns"]

    if otype == "USER_INPUT":
        if not state["first_user_title"] and c:
            t_cand = _extract_title_from_user_content(c)
            if t_cand:
                state["first_user_title"] = t_cand
        if "/goal" in c or "marked this task with /goal" in c:
            if _GOAL_USER_REQ_RE.search(c) or "marked this task with /goal" in c:
                state["goal_active"] = True
        if "Model Selection" in c:
            for block in _MODEL_SETTINGS_BLOCK_RE.findall(c):
                for match in _MODEL_SELECTION_RE.findall(block):
                    cand = match.strip()
                    if cand and "`" not in cand and "/" not in cand and cand.lower() not in {"none", "auto"}:
                        state["selected_model"] = cand
                        state["selected_step"] = int(si if si is not None else -1)
        state["plan_mode"] = True
        state["has_planner_after_phase"] = False
        state["phase_planner_model"] = ""

    elif otype == "SYSTEM_MESSAGE":
        if "Plan mode is on" in c or "Plan mode is off" in c:
            state["has_any_plan_sys"] = True
        if "[plan review due]" in c or "Plan mode is off" in c:
            state["plan_mode"] = False
            state["has_planner_after_phase"] = False
            state["phase_planner_model"] = ""
        elif "Plan mode is on" in c:
            state["plan_mode"] = True
            state["has_planner_after_phase"] = False
            state["phase_planner_model"] = ""
        if "[Message]" in c and "sender=" in c:
            for m_sd in _SUB_SENDER_RE.findall(c):
                sub_active.pop(m_sd, None)
                _add_unified_child(state, m_sd)

    elif otype == "CHECKPOINT":
        # Subagents snapshot
        if "# Subagents" in c:
            sec_s = c.split("# Subagents", 1)[1]
            for stop_hdr in ("# Conversation Logs", "# Running Background Tasks"):
                if stop_hdr in sec_s:
                    sec_s = sec_s.split(stop_hdr, 1)[0]
            for m_cid_all in _SUB_CP_CID_RE.findall(sec_s):
                _add_unified_child(state, m_cid_all)
            for m_blk in _SUB_CP_BLK_RE.finditer(sec_s):
                blk = m_blk.group(0)
                m_cid = _SUB_CP_CID_RE.search(blk)
                m_run = _SUB_CP_RUN_RE.search(blk)
                if not m_cid or not m_run:
                    continue
                sid = m_cid.group(1)
                m_type = _SUB_CP_TYPE_RE.search(blk)
                m_role = _SUB_CP_ROLE_RE.search(blk)
                meta = {
                    "conversationId": sid,
                    "typeName": m_type.group(1) if m_type else "",
                    "role": m_role.group(1) if m_role else "",
                    "modelArg": "",
                    "startedAt": ts,
                    "updatedAt": ts,
                }
                sub_ever_seen[sid] = dict(meta)
                if m_run.group(1) == "true":
                    sub_active[sid] = dict(meta)
                else:
                    sub_active.pop(sid, None)
        # Authoritative compaction snapshot for BG tasks
        bg_active.clear()
        if "# Running Background Tasks" in c:
            sec_b = c.split("# Running Background Tasks", 1)[1]
            for stop_hdr in ("# Subagents", "# Conversation Logs"):
                if stop_hdr in sec_b:
                    sec_b = sec_b.split(stop_hdr, 1)[0]
            for bobj in _iter_checkpoint_task_dicts(sec_b):
                try:
                    tid = str(bobj.get("taskId") or "").strip()
                    if tid:
                        tname = str(bobj.get("toolName") or "").strip() or "run_command"
                        desc = str(bobj.get("description") or "").strip()
                        m_td = _BG_TIMER_DESC_RE.match(desc)
                        is_oneshot_timer = bool(m_td) or (tname == "schedule" and desc.startswith("Timer:"))
                        if m_td:
                            tname = "schedule"
                        created_at = _parse_iso_timestamp(bobj.get("startTime"))
                        cp_item: dict[str, Any] = {
                            "taskId": tid,
                            "shortId": tid.split("task-")[-1],
                            "toolName": tname,
                            "summary": _clean_bg_summary(bobj.get("toolSummary") or (m_td.group(2) if m_td else "") or tname),
                            "isDaemon": bool(bobj.get("isDaemon")),
                            "isOneShotTimer": is_oneshot_timer,
                            "createdAt": created_at,
                        }
                        if m_td and created_at > 0:
                            cp_dur = _parse_timer_duration_seconds(m_td.group(1))
                            if cp_dur is not None:
                                cp_item["expiresAt"] = created_at + cp_dur + 15.0
                        bg_active[tid] = cp_item
                except Exception:
                    continue

    elif otype == "PLANNER_RESPONSE":
        if "GOAL_COMPLETE" in c or "GOAL_CANCELLED" in c:
            stripped = _GOAL_CODE_STRIP_RE.sub("", c)
            if "<!-- GOAL_COMPLETE -->" in stripped or "<!-- GOAL_CANCELLED -->" in stripped:
                state["goal_active"] = False
        if isinstance(si, int) and si > int(state["phase_latest_planner_step"]):
            state["phase_latest_planner_step"] = si
        if state["has_any_plan_sys"]:
            state["has_planner_after_phase"] = True
            pm = str(obj.get("model") or "").strip()
            if pm:
                state["phase_planner_model"] = pm
        calls = obj.get("tool_calls")
        if calls:
            metas: list[tuple[str, str, bool, float | None, str]] = []
            kills: list[str] = []
            for tc in calls:
                if not isinstance(tc, dict):
                    continue
                tname = str(tc.get("name") or "")
                args = tc.get("args") if isinstance(tc.get("args"), dict) else {}
                if tname == "invoke_subagent":
                    sub_queued.append((
                        _clean_sub_arg(args.get("TypeName")),
                        _clean_sub_arg(args.get("Role"))[:24],
                        _clean_sub_arg(args.get("Model"))[:64],
                    ))
                elif tname == "send_message":
                    recip = _clean_sub_arg(args.get("Recipient"))
                    if recip in sub_ever_seen:
                        revived = dict(sub_ever_seen[recip])
                        revived["startedAt"] = ts or revived.get("startedAt", 0.0)
                        revived["updatedAt"] = ts or revived.get("updatedAt", 0.0)
                        sub_active[recip] = revived
                elif tname == "manage_subagents":
                    act = _clean_sub_arg(args.get("Action"))
                    if act == "kill_all":
                        sub_active.clear()
                    elif act == "kill":
                        raw_ids = args.get("ConversationIds")
                        if isinstance(raw_ids, list):
                            for tid in raw_ids:
                                sub_active.pop(_clean_sub_arg(tid), None)
                        elif isinstance(raw_ids, str):
                            for tid in _UUID_RE.findall(raw_ids):
                                sub_active.pop(tid, None)
                elif isinstance(si, int) and tname in {"run_command", "schedule", "run_workflow"}:
                    raw_sum = args.get("toolSummary") or args.get("Description") or args.get("Prompt") or tname
                    raw_daemon = args.get("IsDaemon")
                    is_d = raw_daemon is True or str(raw_daemon).strip().lower() == "true"
                    dur_sec: float | None = None
                    timer_cond = ""
                    if tname == "schedule":
                        dur_str = _unquote_arg(args.get("DurationSeconds"))
                        cron_str = _unquote_arg(args.get("CronExpression"))
                        if dur_str and not cron_str:
                            try:
                                dur_sec = float(dur_str)
                            except Exception:
                                dur_sec = None
                            raw_cond = _unquote_arg(args.get("TimerCondition"))
                            timer_cond = "" if raw_cond.lower() == "never" else raw_cond
                    metas.append((tname, _clean_bg_summary(raw_sum, tname), is_d, dur_sec, timer_cond))
                elif isinstance(si, int) and tname == "manage_task":
                    m_act = _unquote_arg(args.get("Action")).lower()
                    m_tid = _unquote_arg(args.get("TaskId"))
                    if m_act in {"kill", "cancel", "terminate"} and m_tid:
                        kills.append(m_tid)
            if isinstance(si, int):
                if metas:
                    bg_step_meta[si] = metas
                    if len(bg_step_meta) > 16:
                        for old_s in [k for k in bg_step_meta if k < si - 10]:
                            bg_step_meta.pop(old_s, None)
                if kills:
                    bg_kill_meta[si] = kills

    elif otype == "GENERIC":
        cs = c.rstrip()
        if cs.endswith("Plan mode is off."):
            state["has_any_plan_sys"] = True
            state["plan_mode"] = False
            state["has_planner_after_phase"] = False
            state["phase_planner_model"] = ""
        elif cs.endswith("Plan mode is on."):
            state["has_any_plan_sys"] = True
            state["plan_mode"] = True
            state["has_planner_after_phase"] = False
            state["phase_planner_model"] = ""
        if "Created the following" in c:
            m_sp = _CACHE_SPAWN_RE.search(c)
            if m_sp:
                _add_unified_child(state, m_sp.group(1))
            if "Created the following subagent:" in c:
                m_cr = _SUB_CREATED_RE.search(c)
                if m_cr:
                    sid = m_cr.group(1)
                    sp_type, sp_role, sp_model = sub_queued.pop(0) if sub_queued else ("", "", "")
                    if sp_model.lower() == "inherit":
                        sp_model = ""
                    meta = {
                        "conversationId": sid,
                        "typeName": sp_type,
                        "role": sp_role,
                        "modelArg": sp_model,
                        "startedAt": ts,
                        "updatedAt": ts,
                    }
                    sub_ever_seen[sid] = dict(meta)
                    sub_active[sid] = dict(meta)
        c_strip = c.lstrip()
        if obj.get("status") == "RUNNING" and "Tool is running as a background task with task id:" in c_strip:
            m_st = _BG_TASK_START_RE.search(c_strip)
            if m_st:
                tid = m_st.group(1)
                m_desc = _BG_TASK_DESC_RE.search(c_strip)
                desc_line = m_desc.group(1).strip() if m_desc else ""
                m_timer = _BG_TIMER_DESC_RE.match(desc_line)
                m_cron = _BG_CRON_DESC_RE.match(desc_line)
                expected_tool = (
                    "schedule" if (m_timer or m_cron)
                    else ("non_schedule" if desc_line else None)
                )
                tname, summary, is_d, dur_sec, timer_cond = "run_command", "后台任务", False, None, ""
                if isinstance(si, int):
                    for back in range(1, 7):
                        bucket = bg_step_meta.get(si - back)
                        if not bucket:
                            continue
                        pick_idx: int | None = None
                        if expected_tool == "schedule":
                            for idx, entry in enumerate(bucket):
                                if entry[0] == "schedule":
                                    pick_idx = idx
                                    break
                        elif expected_tool == "non_schedule":
                            for idx, entry in enumerate(bucket):
                                if entry[0] != "schedule":
                                    pick_idx = idx
                                    break
                        else:
                            pick_idx = 0
                        if pick_idx is not None:
                            tname, summary, is_d, dur_sec, timer_cond = bucket.pop(pick_idx)
                            break
                if m_timer:
                    tname = "schedule"
                    is_oneshot = True
                    if dur_sec is None:
                        dur_sec = _parse_timer_duration_seconds(m_timer.group(1))
                    if summary == "后台任务" or not summary:
                        summary = _clean_bg_summary(m_timer.group(2) or "Timer", "schedule")
                elif m_cron:
                    tname = "schedule"
                    is_oneshot = False
                    if summary == "后台任务" or not summary:
                        summary = _clean_bg_summary(m_cron.group(2) or "Cron", "schedule")
                else:
                    is_oneshot = (tname == "schedule" and dur_sec is not None)
                item: dict[str, Any] = {
                    "taskId": tid,
                    "shortId": tid.split("task-")[-1],
                    "toolName": tname,
                    "summary": summary,
                    "isDaemon": is_d,
                    "isOneShotTimer": is_oneshot,
                    "createdAt": ts,
                }
                if is_oneshot and timer_cond:
                    item["timerCondition"] = timer_cond
                if is_oneshot and dur_sec is not None and ts > 0:
                    item["expiresAt"] = ts + dur_sec + 15.0
                bg_active[tid] = item
        if "Command output:" not in c_strip:
            if "background task(s) currently running" in c_strip:
                m_list = _BG_TASK_LIST_RE.search(c_strip)
                if m_list:
                    n_running = int(m_list.group(1))
                    if n_running == 0:
                        bg_active.clear()
                    else:
                        live_ids = set(_BG_TASK_JSON_RE.findall(c_strip))
                        if live_ids:
                            for stale_tid in [k for k in bg_active if k not in live_ids]:
                                bg_active.pop(stale_tid, None)
            if "/task-" in c_strip:
                for tid in _BG_TASK_CANCEL_RE.findall(c_strip):
                    _pop_active_bg_task(bg_active, tid)
            if bg_kill_meta and isinstance(si, int):
                for old_k in [k for k in bg_kill_meta if k < si - 8]:
                    bg_kill_meta.pop(old_k, None)
                if str(obj.get("status") or "").upper() != "ERROR":
                    for back in range(1, 7):
                        kbucket = bg_kill_meta.get(si - back)
                        if kbucket:
                            _pop_active_bg_task(bg_active, kbucket.pop(0))
                            if not kbucket:
                                bg_kill_meta.pop(si - back, None)
                            break

    if otype in {"SYSTEM_MESSAGE", "USER_INPUT"}:
        if "/task-" in c:
            for tid in _BG_TASK_END_RE.findall(c):
                _pop_active_bg_task(bg_active, tid)
        if "[Message]" in c and "sender=" in c:
            bg_senders = _BG_TASK_SENDER_RE.findall(c)
            for tid in bg_senders:
                cur = bg_active.get(tid)
                if cur and (cur.get("isOneShotTimer") or cur.get("toolName") == "schedule"):
                    bg_active.pop(tid, None)
            if bg_active:
                msg_senders = set(bg_senders) | set(_SUB_SENDER_RE.findall(c))
                for k in list(bg_active):
                    cond = str(bg_active[k].get("timerCondition") or "").strip()
                    if cond == "any" or (cond and cond != "never" and cond in msg_senders):
                        bg_active.pop(k, None)

    # 3. Session cache token aggregation (exact parity with _read_session_cache_stats)
    if otype not in _NON_MODEL_ENTRY_TYPES and "input_tokens" in obj:
        raw_in = obj.get("input_tokens")
        if isinstance(raw_in, (int, float)):
            in_tok = max(0, int(raw_in))
            cr_tok = max(0, int(obj.get("cache_read_tokens") or 0))
            tot_in = in_tok + cr_tok
            if tot_in > 0 and not (otype == "CHECKPOINT" and str(obj.get("status") or "").upper() == "RUNNING"):
                raw_model = str(obj.get("model") or "").strip()
                if raw_model:
                    model_id = raw_model
                    state["last_seen_model"] = raw_model
                elif otype == "CHECKPOINT":
                    model_id = state["last_seen_model"] or "compaction"
                else:
                    model_id = state["last_seen_model"] or "unknown"
                state["session_cache"] = int(state["session_cache"]) + cr_tok
                state["session_total"] = int(state["session_total"]) + tot_in
                state["turn_count"] = int(state["turn_count"]) + 1
                state["latest_cache"] = cr_tok
                state["latest_total"] = tot_in
                state["latest_model"] = model_id
                state["latest_ts"] = ts
                by_model: dict[str, dict[str, Any]] = state["by_model"]
                mb = by_model.get(model_id)
                if mb is None:
                    by_model[model_id] = {
                        "cache": cr_tok,
                        "total": tot_in,
                        "turns": 1,
                        "last_cache": cr_tok,
                        "last_total": tot_in,
                        "last_ts": ts,
                    }
                else:
                    mb["cache"] = int(mb["cache"]) + cr_tok
                    mb["total"] = int(mb["total"]) + tot_in
                    mb["turns"] = int(mb["turns"]) + 1
                    mb["last_cache"] = cr_tok
                    mb["last_total"] = tot_in
                    mb["last_ts"] = ts


def _sync_unified_transcript(tp: Path | None, st: os.stat_result | None = None) -> dict[str, Any] | None:
    """Single-pass incremental byte-offset tracker powering all active-transcript projections."""
    if not tp:
        return None
    key = str(tp)
    if st is None:
        try:
            st = os.stat(key)
        except OSError:
            _UNIFIED_TRANSCRIPT_STATE.pop(key, None)
            return None
    inode = int(getattr(st, "st_ino", 0) or 0)
    size = int(st.st_size)
    mtime_ns = int(st.st_mtime_ns)

    prev = _UNIFIED_TRANSCRIPT_STATE.get(key)
    if prev is not None and prev["inode"] == inode and prev["size"] == size and prev["mtime_ns"] == mtime_ns:
        return prev

    deferred_generic: deque[tuple[int, bytes]] = deque(maxlen=4)
    try:
        with open(key, "rb") as f:
            use_incremental = False
            if (
                prev is not None
                and prev["inode"] == inode
                and prev["offset"] > 0
                and size >= prev["offset"]
                and size >= prev["size"]
                and prev["tail_sig"]
            ):
                sig: bytes = prev["tail_sig"]
                f.seek(prev["offset"] - len(sig))
                if f.read(len(sig)) == sig:
                    use_incremental = True

            if use_incremental and prev is not None:
                state = prev
                start_offset = int(prev["offset"])
                tail_sig = prev["tail_sig"]
            else:
                f.seek(0)
                state = _new_unified_transcript_state(inode)
                start_offset = 0
                tail_sig = b""

            next_offset = start_offset
            delta = max(0, size - start_offset)
            if delta <= 4_194_304:
                chunk = f.read()
                if chunk:
                    last_nl = chunk.rfind(b"\n")
                    if last_nl >= 0:
                        complete = chunk[: last_nl + 1]
                        next_offset = start_offset + last_nl + 1
                        tail = chunk[last_nl + 1 :]
                        tail_sig = complete[-64:] if len(complete) >= 64 else (tail_sig + complete)[-64:]
                    else:
                        complete = b""
                        tail = chunk
                    if complete:
                        for raw_line in complete.splitlines():
                            if raw_line:
                                _apply_unified_line(state, raw_line, deferred_generic)
                    if tail.strip():
                        try:
                            t_obj = json.loads(tail.decode("utf-8", errors="ignore"))
                            if isinstance(t_obj, dict) and t_obj.get("type"):
                                _apply_unified_line(state, tail, deferred_generic, pre_obj=t_obj)
                                next_offset = start_offset + len(chunk)
                                tail_sig = chunk[-64:] if len(chunk) >= 64 else (tail_sig + chunk)[-64:]
                        except Exception:
                            pass
            else:
                pos = start_offset
                for raw_line in f:
                    if raw_line.endswith(b"\n"):
                        pos += len(raw_line)
                        tail_sig = raw_line[-64:] if len(raw_line) >= 64 else (tail_sig + raw_line)[-64:]
                        stripped_line = raw_line.rstrip(b"\r\n")
                        if stripped_line:
                            _apply_unified_line(state, stripped_line, deferred_generic)
                    else:
                        if raw_line.strip():
                            try:
                                t_obj = json.loads(raw_line.decode("utf-8", errors="ignore"))
                                if isinstance(t_obj, dict) and t_obj.get("type"):
                                    _apply_unified_line(state, raw_line, deferred_generic, pre_obj=t_obj)
                                    pos += len(raw_line)
                                    tail_sig = raw_line[-64:] if len(raw_line) >= 64 else (tail_sig + raw_line)[-64:]
                            except Exception:
                                pass
                next_offset = pos

        # Resolve deferred trailing GENERIC entry if it is newer than latest_non_cp_seq
        for seq_g, raw_g in reversed(deferred_generic):
            if seq_g <= int(state["latest_non_cp_seq"]):
                break
            try:
                g_obj = json.loads(raw_g.decode("utf-8", errors="ignore"))
                if isinstance(g_obj, dict) and str(g_obj.get("type") or "") == "GENERIC":
                    g_step = int(g_obj.get("step_index") or 0)
                    if g_step > 0:
                        state["latest_non_cp_step"] = g_step
                        state["latest_non_cp_seq"] = seq_g
                        state["latest_entry_type"] = "GENERIC"
                        state["latest_entry_at"] = _parse_iso_timestamp(g_obj.get("created_at"))
                        break
            except Exception:
                continue

        state["size"] = size
        state["mtime_ns"] = mtime_ns
        state["offset"] = next_offset
        state["tail_sig"] = tail_sig

        if len(_UNIFIED_TRANSCRIPT_STATE) >= _UNIFIED_TRANSCRIPT_STATE_MAX and key not in _UNIFIED_TRANSCRIPT_STATE:
            _UNIFIED_TRANSCRIPT_STATE.pop(next(iter(_UNIFIED_TRANSCRIPT_STATE)), None)
        _UNIFIED_TRANSCRIPT_STATE[key] = state

        # Mirror cache stats into _SESSION_CACHE_STATS so _collect_session_cache_metrics gets an O(1) hit
        if len(_SESSION_CACHE_STATS) >= _SESSION_CACHE_STATS_MAX and key not in _SESSION_CACHE_STATS:
            _SESSION_CACHE_STATS.pop(next(iter(_SESSION_CACHE_STATS)), None)
        _SESSION_CACHE_STATS[key] = state
        return state
    except Exception:
        _UNIFIED_TRANSCRIPT_STATE.pop(key, None)
        return None


def _extract_subagents_from_transcript(tp: Path | None, cache: dict[str, Any]) -> tuple[list[dict[str, Any]], bool]:
    """Read-only ground-truth active subagent scan from parent transcript.jsonl (incremental & cached)."""
    if not tp:
        return [], False
    key = str(tp)
    try:
        st = os.stat(key)
    except OSError:
        return [], False
    sig = f"{st.st_size}:{st.st_mtime_ns}"
    cached = cache.get(key)
    if isinstance(cached, dict) and cached.get("sig") == sig and isinstance(cached.get("subs"), list):
        return list(cached["subs"]), False
    uni = _sync_unified_transcript(tp, st=st)
    if uni is None:
        return [], False
    subs = sorted(uni["sub_active"].values(), key=lambda x: float(x.get("startedAt") or 0.0))
    cache[key] = {"sig": sig, "subs": subs}
    return list(subs), True


def _fallback_sub_model(type_name: str, model_arg: str, fallback_model: str) -> str:
    arg = (model_arg or "").strip()
    low = arg.lower()
    if low == "flash_lite":
        return "gemini-hydrogen"
    if low == "flash":
        return "gemini-helium"
    if low == "pro":
        return "gemini-carbon"
    if arg and low != "inherit":
        return arg
    t_low = (type_name or "").strip().lower()
    if t_low == "browser":
        return "gemini-helium"
    return fallback_model


def _inspect_child_subagent(
    sid: str,
    type_name: str,
    model_arg: str,
    fallback_model: str,
    cache: dict[str, Any],
    lang: str = "en",
    brain_dir: Path | None = None,
    hook_model: str = "",
) -> tuple[str, str, str, float, bool]:
    """Read child subagent's own transcript.jsonl for exact live model, state, actionLabel & mtime."""
    is_zh = lang == "zh"
    sub_map = _SUB_TOOL_MAP_I18N.get(lang, _SUB_TOOL_MAP)
    lbl_draw = "绘图中" if is_zh else "Drawing"
    lbl_start = "启动中" if is_zh else "Starting"
    lbl_work = "工作中" if is_zh else "Working"
    fb_model = _fallback_sub_model(type_name, hook_model or model_arg, fallback_model)
    tp = _find_latest_transcript("", sid, brain_dir=brain_dir)
    is_img_gen = (type_name or "").strip().lower() == "image-generator"
    if not tp:
        return fb_model, ("drawing" if is_img_gen else "working"), (lbl_draw if is_img_gen else lbl_start), 0.0, False
    try:
        st = os.stat(str(tp))
        ckey = f"child:{sid}"
        sig = f"{st.st_size}:{st.st_mtime_ns}:{lang}"
        cached = cache.get(ckey)
        if isinstance(cached, dict) and cached.get("sig") == sig and "transcriptModel" in cached:
            return (
                str(cached.get("transcriptModel") or fb_model),
                str(cached.get("state") or "working"),
                str(cached.get("label") or lbl_work),
                float(st.st_mtime),
                False,
            )

        size = st.st_size
        with open(str(tp), "rb") as f:
            if size > 65536:
                f.seek(size - 65536)
            chunk = f.read()
        child_model = ""
        child_state = "drawing" if is_img_gen else "working"
        child_label = lbl_draw if is_img_gen else lbl_work
        for raw_line in reversed(chunk.splitlines()):
            if b'"PLANNER_RESPONSE"' not in raw_line:
                continue
            try:
                obj = json.loads(raw_line.decode("utf-8", errors="ignore"))
            except Exception:
                continue
            if not isinstance(obj, dict) or obj.get("type") != "PLANNER_RESPONSE":
                continue
            if not child_model and obj.get("model"):
                child_model = str(obj["model"])
            calls = obj.get("tool_calls") or []
            if calls and isinstance(calls[0], dict):
                tn = str(calls[0].get("name") or "")
                if tn in sub_map:
                    child_state, child_label = sub_map[tn]
            if child_model:
                break
        final_model = child_model or fb_model
        if len(cache) >= _CHILD_SUBAGENT_MEM_CACHE_MAX and ckey not in cache:
            cache.pop(next(iter(cache)), None)
        cache[ckey] = {"sig": sig, "transcriptModel": child_model, "state": child_state, "label": child_label}
        return final_model, child_state, child_label, float(st.st_mtime), True
    except Exception:
        return fb_model, "working", lbl_work, 0.0, False


def _extract_bg_tasks_from_transcript(tp: Path | None, cache: dict[str, Any]) -> tuple[list[dict[str, Any]], bool]:
    """Read-only ground-truth scan of running background tasks from transcript.jsonl (incremental & cached)."""
    if not tp:
        return [], False
    key = str(tp)
    try:
        now_ts = time.time()
        st = os.stat(key)
        sig = f"{st.st_size}:{st.st_mtime_ns}"
        cached = cache.get(key)
        if (
            isinstance(cached, dict)
            and cached.get("v") == BG_TASKS_CACHE_VERSION
            and cached.get("sig") == sig
            and isinstance(cached.get("tasks"), list)
        ):
            live = _prune_expired_bg_tasks(cached["tasks"], now_ts)
            if len(live) != len(cached["tasks"]):
                cache[key] = {"v": BG_TASKS_CACHE_VERSION, "sig": sig, "tasks": live}
                return list(live), True
            return list(live), False

        uni = _sync_unified_transcript(tp, st=st)
        if uni is None:
            return [], False
        tasks = _prune_expired_bg_tasks(
            sorted(uni["bg_active"].values(), key=lambda x: float(x.get("createdAt") or 0.0)),
            now_ts,
        )
        cache[key] = {"v": BG_TASKS_CACHE_VERSION, "sig": sig, "tasks": tasks}
        return list(tasks), True
    except Exception:
        return [], False


def _merge_bg_tasks(tp_tasks: list[dict[str, Any]], entry: dict[str, Any], now: float) -> list[dict[str, Any]]:
    by_id: dict[str, dict[str, Any]] = {str(t.get("taskId") or ""): dict(t) for t in tp_tasks if t.get("taskId")}
    raw_hook_bg = entry.get("bgTasks")
    if isinstance(raw_hook_bg, dict):
        for tid, item in raw_hook_bg.items():
            if not (tid and isinstance(item, dict)):
                continue
            started = float(item.get("startedAt") or 0.0)
            if tid not in by_id and 0.0 <= (now - started) <= 5.0:
                by_id[tid] = {
                    "taskId": str(tid),
                    "shortId": str(tid).split("task-")[-1],
                    "toolName": str(item.get("toolName") or "run_command"),
                    "summary": _clean_bg_summary(item.get("summary")),
                    "isDaemon": bool(item.get("isDaemon")),
                    "createdAt": started,
                }
    return sorted(by_id.values(), key=lambda x: float(x.get("createdAt") or 0.0))


def _extract_selected_model_from_transcript(tp: Path | None, cache: dict[str, Any]) -> tuple[str, int, bool]:
    """Read the latest explicit `Model Selection` change and its step_index from USER_INPUT entries (incremental & cached)."""
    if not tp:
        return "", -1, False
    key = str(tp)
    try:
        st = os.stat(key)
        sig = f"{st.st_size}:{st.st_mtime_ns}"
        cached = cache.get(key)
        if isinstance(cached, dict) and cached.get("sig") == sig and "step" in cached:
            return str(cached.get("model") or ""), int(cached.get("step") if cached.get("step") is not None else -1), False
        uni = _sync_unified_transcript(tp, st=st)
        if uni is None:
            return "", -1, False
        model = str(uni["selected_model"] or "")
        step_idx = int(uni["selected_step"])
        cache[key] = {"sig": sig, "model": model, "step": step_idx}
        return model, step_idx, True
    except Exception:
        return "", -1, False


def _is_valid_concrete_model(name: str) -> bool:
    low = (name or "").strip().lower()
    return bool(low and "orchestrator" not in low and low not in {"none", "auto"})


def _pick_display_model(
    selected_model: str,
    hook_model: str,
    ctx_model: str,
    selected_step: int = -1,
    latest_planner_step: int = -1,
    hook_event: str = "",
) -> str:
    """Prefer the actually executing model (hook/transcript) so Orchestrator Executor switches show immediately.

    Only let transcript `Model Selection` win when no model invocation has occurred after it yet.
    """
    sel = (selected_model or "").strip()
    hm = (hook_model or "").strip()
    cm = (ctx_model or "").strip()

    if not hm and not cm:
        return sel
    if (
        sel
        and sel.lower() not in {"none", "auto"}
        and selected_step > latest_planner_step >= -1
        and latest_planner_step >= 0
        and hook_event in {"Stop", ""}
    ):
        return sel
    if _is_valid_concrete_model(hm):
        return hm
    if _is_valid_concrete_model(cm):
        return cm
    if sel and sel.lower() not in {"none", "auto"}:
        return sel
    return hm or cm


def _resolve_orchestrator_info(
    ann_pe: bool | None,
    has_any_plan_sys: bool,
    plan_mode_marker: bool | None,
    entry: dict[str, Any],
    hook_event: str,
    hook_tool: str,
    selected_model: str,
    hook_model: str,
    active_model: str,
    lang: str = "en",
    has_planner_after_phase: bool | None = None,
    phase_planner_model: str = "",
) -> dict[str, Any]:
    hm_low = (hook_model or "").strip().lower()
    sel_low = (selected_model or "").strip().lower()
    explicit_orch_model = ("orchestrator" in hm_low) or ("orchestrator" in sel_low)
    if ann_pe is False and not explicit_orch_model:
        # Antigravity's live conversation annotation explicitly confirms Orchestrator is OFF.
        # Never let historical "Plan mode is on" lines in transcript.jsonl re-enable Commander mode!
        orch_enabled = False
    else:
        orch_enabled = (
            ann_pe is True
            or explicit_orch_model
            or (ann_pe is None and has_any_plan_sys)
            or bool(entry.get("orchestratorEnabled") and ann_pe is not False)
        )

    is_handoff_exec = (hook_event == "PostToolUse" and hook_tool == "exit_plan_mode") or str(entry.get("state") or "") == "handoff_executor"
    is_handoff_cmd = (hook_event == "PostToolUse" and hook_tool == "enter_plan_mode") or str(entry.get("state") or "") == "handoff_commander"

    if not orch_enabled:
        plan_mode = False
    elif is_handoff_exec:
        plan_mode = False
    elif is_handoff_cmd:
        plan_mode = True
    elif plan_mode_marker is not None:
        plan_mode = plan_mode_marker
    elif str(entry.get("orchestratorPhase") or "") in ("commander", "executor"):
        plan_mode = str(entry.get("orchestratorPhase")) == "commander"
    else:
        plan_mode = True

    if orch_enabled:
        role = "commander" if plan_mode else "executor"
    else:
        role = "solo"

    is_zh = lang == "zh"
    role_label = (
        ("指挥官 · 规划/评审" if is_zh else "Commander · Plan/Review")
        if role == "commander"
        else (("执行者 · 落地执行" if is_zh else "Executor · Execute") if role == "executor" else "")
    )

    tp_confirms_role = (
        has_planner_after_phase is True
        and bool(phase_planner_model)
        and (
            (role == "executor" and plan_mode_marker is False)
            or (role == "commander" and plan_mode_marker is True)
        )
    )
    entry_planner = str(entry.get("plannerModel") or "")
    entry_executor = str(entry.get("executorModel") or "")
    raw_pending_flag = bool(entry.get("handoffPendingModel"))

    awaiting_exec_model = (
        orch_enabled
        and role == "executor"
        and not tp_confirms_role
        and not entry_executor
        and (is_handoff_exec or raw_pending_flag or has_planner_after_phase is False)
    )
    awaiting_cmd_model = (
        orch_enabled
        and role == "commander"
        and not tp_confirms_role
        and not entry_planner
        and (is_handoff_cmd or raw_pending_flag or has_planner_after_phase is False)
    )

    if tp_confirms_role and role == "commander":
        planner_model = entry_planner or phase_planner_model
    else:
        planner_model = entry_planner or ("" if awaiting_cmd_model else (active_model if role == "commander" else ""))

    if tp_confirms_role and role == "executor":
        executor_model = entry_executor or phase_planner_model
    else:
        executor_model = entry_executor or ("" if awaiting_exec_model else (active_model if role == "executor" else ""))

    return {
        "enabled": bool(orch_enabled),
        "role": role,
        "planMode": bool(role == "commander"),
        "roleLabel": role_label,
        "plannerModel": planner_model,
        "executorModel": executor_model,
        "modelPending": bool(awaiting_exec_model or awaiting_cmd_model),
    }


def _format_display_model_short(active_model: str, role: str = "solo", lang: str = "en") -> str:
    short = _short_model_name(active_model, lang=lang)
    is_zh = lang == "zh"
    if role == "commander":
        return f"🎖️ {'指挥官' if is_zh else 'Commander'} · {short}"
    if role == "executor":
        return f"⚡ {'执行者' if is_zh else 'Executor'} · {short}"
    return short


def _resolve_persona_id(model_name: str) -> str:
    lower = (model_name or "").lower()
    if "opus" in lower:
        return "opus"
    if "sonnet" in lower or "claude" in lower:
        return "sonnet"
    if "hydrogen" in lower:
        return "hydrogen"
    if "helium" in lower:
        return "helium"
    if "carbon" in lower or lower == "gemini-pro-orchestrator":
        return "carbon"
    return "neon"


def _short_model_name(model_name: str, lang: str = "en") -> str:
    raw = (model_name or "").strip()
    if not raw:
        return "未知模型" if lang == "zh" else "Unknown"
    lower = raw.lower()
    if "claude" in lower:
        if "opus" in lower:
            return "Claude Opus"
        if "sonnet" in lower:
            return "Claude Sonnet"
        return "Claude"
    if "gpt" in lower:
        return raw[:16]
    if "orchestrator" in lower:
        if "carbon" in lower or lower == "gemini-pro-orchestrator":
            return "Orchestrator Carbon"
        if "neon" in lower:
            return "Orchestrator Neon"
        return "Orchestrator"
    if "carbon" in lower:
        return "Gemini Carbon"
    if "neon" in lower:
        return "Gemini Neon"
    if "helium" in lower:
        return "Gemini Helium"
    if "hydrogen" in lower:
        return "Gemini Hydrogen"
    if "gemini" in lower:
        return "Gemini"
    return raw[:18]


def _compute_hook_state_from_record(state_data: dict[str, Any], now: float, lang: str = "en") -> dict[str, Any]:
    data = dict(state_data) if isinstance(state_data, dict) else {}
    bubbles = STATE_BUBBLES_I18N.get(lang, STATE_BUBBLES)
    updated_at = float(data.get("updatedAt") or 0.0)
    age_seconds = max(0.0, now - updated_at) if updated_at > 0 else 9999.0
    raw_state = str(data.get("state") or "idle")
    bubble = str(data.get("bubble") or bubbles.get(raw_state, bubbles["idle"]))
    action_label = str(data.get("actionLabel") or "")

    last_work_state = str(data.get("lastWorkState") or "")
    last_work_label = str(data.get("lastWorkLabel") or "")
    last_work_tool = str(data.get("lastWorkTool") or "")
    last_work_at = float(data.get("lastWorkAt") or 0.0)

    effective_state = raw_state
    settle_state = ""
    settle_after = 0.0
    if updated_at <= 0:
        effective_state = "idle"
        bubble = "准备就绪！发一条指令试试看喵~" if lang == "zh" else "Ready! Send a prompt to begin~"
    elif raw_state == "happy" and last_work_state in {"coding", "reading", "running", "exploring", "drawing", "working", "compacting", "summoning", "bg_tasks", "error"} and last_work_at > 0 and (now - last_work_at) <= WORK_LATCH_SECONDS:
        # Briefly latch a just-completed tool step (0.6s max) without ever masking real thinking!
        effective_state = last_work_state
        action_label = last_work_label or action_label
        bubble = bubbles.get(last_work_state, bubble)
        if last_work_tool:
            data["toolName"] = last_work_tool
        settle_state = "idle"
        settle_after = round(max(0.15, WORK_LATCH_SECONDS - (now - last_work_at)), 2)
    elif raw_state in {"handoff_commander", "handoff_executor"} and age_seconds > 3.2:
        effective_state = "thinking"
        bubble = bubbles["thinking"]
        settle_state = ""
        settle_after = 0.0
    elif raw_state in {"handoff_commander", "handoff_executor"} and age_seconds <= 3.2:
        settle_state = "thinking"
        settle_after = round(max(0.2, 3.2 - age_seconds), 2)
    elif raw_state in TRANSIENT_STATES and age_seconds > 4.5:
        effective_state = "idle"
        bubble = bubbles["idle"]
    elif raw_state in TRANSIENT_STATES and age_seconds <= 4.5:
        settle_state = "idle"
        settle_after = round(max(0.2, 4.5 - age_seconds), 2)
    elif str(data.get("event") or "") == "PostToolUse" and raw_state in ACTIVE_STATES and raw_state not in {"error", "bg_tasks", "compacting"}:
        # Tool already completed; if no next PreToolUse/PreInvocation arrives within 12s, settle accurately to idle
        if age_seconds > 12.0:
            effective_state = "idle"
            bubble = bubbles["idle"]
        else:
            settle_state = "idle"
            settle_after = round(max(0.5, 12.0 - age_seconds), 2)
    if effective_state in IN_PROGRESS_WORK_STATES:
        if updated_at > 0 and age_seconds > STALE_ACTIVE_WORK_SECONDS:
            effective_state = "sleepy"
            bubble = bubbles["sleepy"]
            settle_state = ""
            settle_after = 0.0
    elif updated_at > 0 and age_seconds > 120.0:
        effective_state = "sleepy"
        bubble = bubbles["sleepy"]
        settle_state = ""
        settle_after = 0.0
    elif effective_state == "idle" and updated_at > 0 and age_seconds <= 120.0:
        settle_state = "sleepy"
        settle_after = round(max(1.0, 120.0 - age_seconds), 2)

    history = data.get("history")
    if not isinstance(history, list):
        history = []

    return {
        "rawState": raw_state,
        "effectiveState": effective_state,
        "bubble": bubble,
        "actionLabel": action_label,
        "event": str(data.get("event") or ""),
        "toolName": str(data.get("toolName") or ""),
        "modelName": str(data.get("modelName") or ""),
        "conversationId": str(data.get("conversationId") or ""),
        "workspaceName": str(data.get("workspaceName") or ""),
        "transcriptPath": str(data.get("transcriptPath") or ""),
        "updatedAt": round(updated_at, 3),
        "ageSeconds": round(age_seconds, 1),
        "settleState": settle_state,
        "settleAfterSeconds": settle_after,
        "toolCount": int(data.get("toolCount") or 0),
        "history": history[-8:],
    }


def read_hook_state(data_dir: Path, now: float) -> dict[str, Any]:
    return _compute_hook_state_from_record(load_json(data_dir / "state.json"), now)


def _find_latest_transcript(
    state_tp: str, conv_id: str = "", brain_dir: Path | None = None
) -> Path | None:
    if state_tp:
        exp = os.path.expanduser(state_tp) if "~" in state_tp else state_tp
        if exp.endswith("/transcript.jsonl") or exp.endswith("\\transcript.jsonl") or exp == "transcript.jsonl":
            if os.path.isfile(exp):
                return Path(exp)
    brain_root_str = str(brain_dir) if brain_dir is not None else os.path.join(os.path.expanduser("~"), ".gemini/antigravity/brain")
    if conv_id:
        if len(conv_id) >= 32:
            p_str = os.path.join(brain_root_str, conv_id, ".system_generated/logs/transcript.jsonl")
            if os.path.isfile(p_str):
                return Path(p_str)
        return None
    best_mtime = -1.0
    best_path = ""
    try:
        with os.scandir(brain_root_str) as it:
            for entry in it:
                if not entry.is_dir():
                    continue
                cand = os.path.join(entry.path, ".system_generated/logs/transcript.jsonl")
                try:
                    mt = os.stat(cand).st_mtime
                except OSError:
                    continue
                if mt > best_mtime:
                    best_mtime = mt
                    best_path = cand
    except OSError:
        return None
    return Path(best_path) if best_path else None


_DEFAULT_FIND_LATEST_TRANSCRIPT = _find_latest_transcript


def _find_latest_transcript_fast(
    state_tp: str, conv_id: str, brain_root_str: str
) -> tuple[str | None, os.stat_result | None]:
    """Single-stat, zero-Path-allocation transcript resolver used when _find_latest_transcript is not monkeypatched."""
    if state_tp:
        exp = os.path.expanduser(state_tp) if "~" in state_tp else state_tp
        if exp.endswith("/transcript.jsonl") or exp.endswith("\\transcript.jsonl") or exp == "transcript.jsonl":
            try:
                st = os.stat(exp)
                if stat.S_ISREG(st.st_mode):
                    return exp, st
            except OSError:
                pass
    if conv_id:
        if len(conv_id) >= 32:
            p_str = f"{brain_root_str}/{conv_id}/.system_generated/logs/transcript.jsonl"
            try:
                st = os.stat(p_str)
                if stat.S_ISREG(st.st_mode):
                    return p_str, st
            except OSError:
                pass
        return None, None
    best_mtime = -1.0
    best_path: str | None = None
    best_st: os.stat_result | None = None
    try:
        with os.scandir(brain_root_str) as it:
            for entry in it:
                if not entry.is_dir():
                    continue
                cand = f"{entry.path}/.system_generated/logs/transcript.jsonl"
                try:
                    st = os.stat(cand)
                except OSError:
                    continue
                if st.st_mtime > best_mtime:
                    best_mtime = st.st_mtime
                    best_path = cand
                    best_st = st
    except OSError:
        return None, None
    return best_path, best_st


def _detect_live_locked_conversations(presence_dir: Path, limit: int = 24) -> set[str]:
    """Return conversation IDs whose presence/<convId>.lock is currently flock-held by a live agy process."""
    if limit <= 0:
        return set()
    pres_str = str(presence_dir)
    lock_files: list[tuple[int, str, str]] = []
    try:
        with os.scandir(pres_str) as it:
            for entry in it:
                name = entry.name
                if not name.endswith(".lock"):
                    continue
                try:
                    lock_files.append((int(entry.stat().st_mtime_ns), name[:-5], entry.path))
                except OSError:
                    continue
    except OSError:
        return set()
    if not lock_files:
        return set()
    if len(lock_files) > limit:
        top = heapq.nlargest(limit, lock_files, key=lambda item: item[0])
    else:
        lock_files.sort(key=lambda item: item[0], reverse=True)
        top = lock_files
    live: set[str] = set()
    for _, stem, lock_path_str in top:
        fd = -1
        try:
            fd = os.open(lock_path_str, os.O_RDONLY)
            try:
                fcntl.flock(fd, fcntl.LOCK_SH | fcntl.LOCK_NB)
            except OSError as exc:
                if exc.errno in (errno.EAGAIN, errno.EWOULDBLOCK):
                    live.add(stem)
            else:
                try:
                    fcntl.flock(fd, fcntl.LOCK_UN)
                except OSError:
                    pass
        except OSError:
            continue
        finally:
            if fd >= 0:
                try:
                    os.close(fd)
                except OSError:
                    pass
    return live


_LOCK_HOLDERS_CACHE: dict[tuple[str, tuple[tuple[str, int], ...]], tuple[float, dict[str, int]]] = {}
_LOCK_HOLDERS_CACHE_TTL = 2.0


def _map_lock_holders(presence_dir: Path, conv_ids: set[str]) -> dict[str, int]:
    """Map live presence lock conversationId -> holding agy PID via lsof (called only for >=2 live locks)."""
    if len(conv_ids) < 2:
        return {}
    pres_str = str(presence_dir)
    paths: list[str] = []
    sig_parts: list[tuple[str, int]] = []
    for cid in sorted(conv_ids):
        p_str = os.path.join(pres_str, f"{cid}.lock")
        try:
            st = os.stat(p_str)
            paths.append(p_str)
            sig_parts.append((cid, int(st.st_mtime_ns)))
        except OSError:
            continue
    if len(paths) < 2:
        return {}
    now_mono = time.monotonic()
    ckey = (pres_str, tuple(sig_parts))
    cached = _LOCK_HOLDERS_CACHE.get(ckey)
    if cached is not None and (now_mono - cached[0]) < _LOCK_HOLDERS_CACHE_TTL:
        return dict(cached[1])
    try:
        proc = subprocess.run(
            ["lsof", "-F", "pn", "--", *paths],
            stdin=subprocess.DEVNULL,
            capture_output=True,
            text=True,
            timeout=1.5,
            check=False,
        )
    except Exception:
        return {}
    holders: dict[str, int] = {}
    cur_pid = 0
    for line in proc.stdout.splitlines():
        if line.startswith("p"):
            try:
                cur_pid = int(line[1:])
            except ValueError:
                cur_pid = 0
        elif line.startswith("n") and cur_pid > 0:
            stem = Path(line[1:]).stem
            if stem in conv_ids:
                holders[stem] = cur_pid
    if len(_LOCK_HOLDERS_CACHE) >= 16:
        _LOCK_HOLDERS_CACHE.clear()
    _LOCK_HOLDERS_CACHE[ckey] = (now_mono, dict(holders))
    return holders


def _infer_context_limit(model_name: str, config: dict[str, Any]) -> tuple[int, bool]:
    custom_limits = config.get("contextLimits")
    lower = (model_name or "").lower()
    if isinstance(custom_limits, dict):
        for k, v in custom_limits.items():
            if str(k).lower() in lower and isinstance(v, (int, float)) and v > 0:
                return int(v), False
    for prefix, cap in DEFAULT_CONTEXT_LIMITS.items():
        if prefix in lower:
            return cap, True
    return DEFAULT_CONTEXT_LIMITS["gemini"], True


def _parse_iso_timestamp(iso_str: str | None) -> float:
    val = _cached_iso_epoch(iso_str)
    return val if val is not None else 0.0


_HEX_COLOR_RE = re.compile(r"[0-9a-fA-F]{6,8}")


def _hex_luminance(hex_color: str) -> float | None:
    s = str(hex_color or "").strip().lstrip("#")
    if len(s) == 3:
        s = "".join(ch * 2 for ch in s)
    if len(s) < 6 or not _HEX_COLOR_RE.fullmatch(s):
        return None
    r = int(s[0:2], 16) / 255.0
    g = int(s[2:4], 16) / 255.0
    b = int(s[4:6], 16) / 255.0
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def _antigravity_app_storage_path() -> Path:
    if sys.platform == "darwin":
        return Path.home() / "Library/Application Support/Antigravity/app_storage.json"
    if sys.platform == "win32":
        appdata = os.environ.get("APPDATA") or str(Path.home() / "AppData/Roaming")
        return Path(appdata) / "Antigravity/app_storage.json"
    xdg = os.environ.get("XDG_CONFIG_HOME") or str(Path.home() / ".config")
    return Path(xdg) / "Antigravity/app_storage.json"


def _detect_mode_from_app_storage(storage: dict[str, Any]) -> str | None:
    bg = str(storage.get("hubSurfaceBackgroundColor") or "").strip()
    lum = _hex_luminance(bg)
    if lum is not None:
        return "light" if lum >= 0.45 else "dark"
    return None


def read_antigravity_theme() -> dict[str, Any]:
    """Read-only lookup of Antigravity's active theme mode and palette."""
    dark_default = {
        "background": "#0F1020",
        "primary": "#8B7CFF",
        "foreground": "#E8EAF6",
        "accent2": "#F6C177",
    }
    light_default = {
        "background": "#F7F8FF",
        "primary": "#6D5CE7",
        "foreground": "#1E2242",
        "accent2": "#B45309",
    }
    cfg_path = Path.home() / ".gemini/config/config.json"
    cfg = load_json_cached(cfg_path)
    us = cfg.get("userSettings") if isinstance(cfg.get("userSettings"), dict) else {}
    raw_dark = us.get("pluginThemeDark") if isinstance(us.get("pluginThemeDark"), dict) else {}
    raw_light = us.get("pluginThemeLight") if isinstance(us.get("pluginThemeLight"), dict) else {}

    raw_mode = str(us.get("themeMode") or "").upper()
    if raw_mode == "THEME_MODE_DARK":
        mode = "dark"
    elif raw_mode == "THEME_MODE_LIGHT":
        mode = "light"
    else:
        # When themeMode is omitted (Antigravity default dark) or THEME_MODE_SYSTEM,
        # inspect Antigravity's live Electron surface background in app_storage.json
        # so the companion always matches Antigravity's actual rendered dark/light mode.
        app_storage = load_json_cached(_antigravity_app_storage_path())
        live_mode = _detect_mode_from_app_storage(app_storage)
        if live_mode in ("dark", "light"):
            mode = live_mode
        elif raw_mode == "THEME_MODE_SYSTEM":
            mode = "system"
        elif raw_dark and not raw_light:
            mode = "dark"
        else:
            mode = "system"

    dark = {
        "background": str(raw_dark.get("background") or dark_default["background"]),
        "primary": str(raw_dark.get("primary") or dark_default["primary"]),
        "foreground": str(raw_dark.get("foregroundOverride") or dark_default["foreground"]),
        "accent2": str(raw_dark.get("codeForegroundOverride") or dark_default["accent2"]),
    }
    light = {
        "background": str(raw_light.get("background") or light_default["background"]),
        "primary": str(raw_light.get("primary") or light_default["primary"]),
        "foreground": str(raw_light.get("foregroundOverride") or light_default["foreground"]),
        "accent2": str(raw_light.get("codeForegroundOverride") or light_default["accent2"]),
    }
    active_raw = raw_light if mode == "light" else raw_dark
    return {
        "mode": mode,
        "preset": str(active_raw.get("preset") or ""),
        "dark": dark,
        "light": light,
    }


def _read_initial_context_head(tp: Path, cp_raw_step: int, limit: int) -> tuple[int, str]:
    """Read the initial session PLANNER_RESPONSE input baseline from the start of transcript.jsonl."""
    try:
        with tp.open("rb") as f:
            chunk = f.read(65536).decode("utf-8", errors="ignore")
        cap = min(40000, int(limit * 0.15)) if limit > 0 else 40000
        for line in chunk.splitlines():
            if '"PLANNER_RESPONSE"' not in line or '"input_tokens"' not in line:
                continue
            try:
                obj = json.loads(line)
            except Exception:
                continue
            if not isinstance(obj, dict) or str(obj.get("type") or "") != "PLANNER_RESPONSE":
                continue
            if "input_tokens" not in obj:
                continue
            first_model = str(obj.get("model") or "")
            ostep = int(obj.get("step_index") or 0)
            in_tok = int(obj.get("input_tokens") or 0) + int(obj.get("cache_read_tokens") or 0)
            if not (cp_raw_step > 0 and ostep >= cp_raw_step) and ostep <= 5 and 0 < in_tok <= cap:
                return in_tok, first_model
            return 0, first_model
    except Exception:
        return 0, ""
    return 0, ""


_CONTEXT_METRICS_CACHE: dict[tuple[str, int, int, str, int], dict[str, Any]] = {}
_CONTEXT_METRICS_CACHE_MAX = 64
_SESSION_CACHE_STATS: dict[str, dict[str, Any]] = {}
_SESSION_CACHE_STATS_MAX = 128
_SESSION_CACHE_AGG_CACHE: dict[str, tuple[tuple[str, ...], list[tuple[str, tuple[int, int, int] | None]], dict[str, Any]]] = {}
_SESSION_CACHE_AGG_CACHE_MAX = 32


def _empty_cache_metrics() -> dict[str, Any]:
    return {
        "available": False,
        "sessionHitRatio": 0.0,
        "sessionHitPercent": 0,
        "sessionCacheReadTokens": 0,
        "sessionTotalInputTokens": 0,
        "turnCount": 0,
        "latestAvailable": False,
        "latestHitRatio": 0.0,
        "latestHitPercent": 0,
        "latestCacheReadTokens": 0,
        "latestTotalInputTokens": 0,
        "latestModel": "",
        "subagentCount": 0,
        "byModel": [],
    }


def _read_session_cache_stats(
    tp: Path, size: int, mtime_ns: int, inode: int
) -> dict[str, Any]:
    """Incrementally aggregate all model token usage (exact model ID) & spawned subagent IDs for one transcript."""
    key = str(tp)
    prev = _SESSION_CACHE_STATS.get(key)
    if (
        prev is not None
        and prev["inode"] == inode
        and prev["size"] == size
        and prev["mtime_ns"] == mtime_ns
    ):
        return prev

    def _apply_cache_obj(
        obj: dict[str, Any],
        has_spawn: bool,
        has_msg: bool,
        by_model: dict[str, dict[str, Any]],
        child_ids: list[str],
        child_seen: set[str],
        acc: list[Any],
    ) -> None:
        otype = str(obj.get("type") or "")
        if otype == "GENERIC" and has_spawn:
            m_sp = _CACHE_SPAWN_RE.search(str(obj.get("content") or ""))
            if m_sp:
                c = m_sp.group(1).strip()
                if c and c not in child_seen:
                    child_seen.add(c)
                    child_ids.append(c)
        elif otype == "CHECKPOINT":
            c_str = str(obj.get("content") or "")
            if "# Subagents" in c_str:
                sec = c_str.split("# Subagents", 1)[1]
                for stop_hdr in ("# Conversation Logs", "# Running Background Tasks"):
                    if stop_hdr in sec:
                        sec = sec.split(stop_hdr, 1)[0]
                for m_cid in _SUB_CP_CID_RE.findall(sec):
                    c = m_cid.strip()
                    if c and c not in child_seen:
                        child_seen.add(c)
                        child_ids.append(c)
        elif otype == "SYSTEM_MESSAGE" and has_msg:
            for m_sd in _SUB_SENDER_RE.findall(str(obj.get("content") or "")):
                c = m_sd.strip()
                if c and c not in child_seen:
                    child_seen.add(c)
                    child_ids.append(c)

        if otype in _NON_MODEL_ENTRY_TYPES or "input_tokens" not in obj:
            return
        raw_in = obj.get("input_tokens")
        if not isinstance(raw_in, (int, float)):
            return
        in_tok = max(0, int(raw_in))
        cr_tok = max(0, int(obj.get("cache_read_tokens") or 0))
        tot_in = in_tok + cr_tok
        if tot_in <= 0:
            return
        if otype == "CHECKPOINT" and str(obj.get("status") or "").upper() == "RUNNING":
            return

        raw_model = str(obj.get("model") or "").strip()
        if raw_model:
            model_id = raw_model
            acc[7] = raw_model
        elif otype == "CHECKPOINT":
            model_id = acc[7] or "compaction"
        else:
            model_id = acc[7] or "unknown"

        ts = _parse_iso_timestamp(obj.get("created_at"))
        acc[0] += cr_tok
        acc[1] += tot_in
        acc[2] += 1
        acc[3] = cr_tok
        acc[4] = tot_in
        acc[5] = model_id
        acc[6] = ts

        mb = by_model.get(model_id)
        if mb is None:
            by_model[model_id] = {
                "cache": cr_tok,
                "total": tot_in,
                "turns": 1,
                "last_cache": cr_tok,
                "last_total": tot_in,
                "last_ts": ts,
            }
        else:
            mb["cache"] = int(mb["cache"]) + cr_tok
            mb["total"] = int(mb["total"]) + tot_in
            mb["turns"] = int(mb["turns"]) + 1
            mb["last_cache"] = cr_tok
            mb["last_total"] = tot_in
            mb["last_ts"] = ts

    start_offset = 0
    acc: list[Any] = [0, 0, 0, 0, 0, "", 0.0, ""]
    by_model: dict[str, dict[str, Any]] = {}
    child_ids: list[str] = []
    child_seen: set[str] = set()
    tail_sig = b""
    next_offset = 0

    try:
        with open(key, "rb") as f:
            use_incremental = False
            if (
                prev is not None
                and prev["inode"] == inode
                and prev["offset"] > 0
                and size >= prev["offset"]
                and size >= prev["size"]
                and prev["tail_sig"]
            ):
                sig: bytes = prev["tail_sig"]
                f.seek(prev["offset"] - len(sig))
                if f.read(len(sig)) == sig:
                    use_incremental = True

            if use_incremental and prev is not None:
                start_offset = int(prev["offset"])
                acc = [
                    int(prev["session_cache"]),
                    int(prev["session_total"]),
                    int(prev["turn_count"]),
                    int(prev["latest_cache"]),
                    int(prev["latest_total"]),
                    str(prev["latest_model"]),
                    float(prev["latest_ts"]),
                    str(prev["last_seen_model"]),
                ]
                by_model = {mk: dict(mv) for mk, mv in prev["by_model"].items()}
                child_ids = list(prev["child_ids"])
                child_seen = set(child_ids)
                tail_sig = prev["tail_sig"]
            else:
                f.seek(0)

            next_offset = start_offset
            delta = max(0, size - start_offset)
            if delta <= 4_194_304:
                chunk = f.read()
                if chunk:
                    last_nl = chunk.rfind(b"\n")
                    if last_nl >= 0:
                        complete = chunk[: last_nl + 1]
                        next_offset = start_offset + last_nl + 1
                        tail = chunk[last_nl + 1 :]
                        tail_sig = complete[-64:] if len(complete) >= 64 else (tail_sig + complete)[-64:]
                    else:
                        complete = b""
                        tail = chunk
                    if complete:
                        for raw_line in complete.splitlines():
                            has_tok = b'"input_tokens"' in raw_line
                            has_spawn = b"Created the following" in raw_line
                            has_cp = b'"CHECKPOINT"' in raw_line
                            has_msg = b"[Message]" in raw_line and b"sender=" in raw_line
                            if not (has_tok or has_spawn or has_cp or has_msg):
                                continue
                            try:
                                obj = json.loads(raw_line.decode("utf-8", errors="ignore"))
                            except Exception:
                                continue
                            if isinstance(obj, dict):
                                _apply_cache_obj(obj, has_spawn, has_msg, by_model, child_ids, child_seen, acc)
                    if tail.strip():
                        has_tok = b'"input_tokens"' in tail
                        has_spawn = b"Created the following" in tail
                        has_cp = b'"CHECKPOINT"' in tail
                        has_msg = b"[Message]" in tail and b"sender=" in tail
                        if has_tok or has_spawn or has_cp or has_msg:
                            try:
                                t_obj = json.loads(tail.decode("utf-8", errors="ignore"))
                                if isinstance(t_obj, dict) and t_obj.get("type"):
                                    _apply_cache_obj(t_obj, has_spawn, has_msg, by_model, child_ids, child_seen, acc)
                                    next_offset = start_offset + len(chunk)
                                    tail_sig = chunk[-64:] if len(chunk) >= 64 else (tail_sig + chunk)[-64:]
                            except Exception:
                                pass
            else:
                pos = start_offset
                for raw_line in f:
                    ends_nl = raw_line.endswith(b"\n")
                    has_tok = b'"input_tokens"' in raw_line
                    has_spawn = b"Created the following" in raw_line
                    has_cp = b'"CHECKPOINT"' in raw_line
                    has_msg = b"[Message]" in raw_line and b"sender=" in raw_line
                    if ends_nl:
                        pos += len(raw_line)
                        tail_sig = raw_line[-64:] if len(raw_line) >= 64 else (tail_sig + raw_line)[-64:]
                        if has_tok or has_spawn or has_cp or has_msg:
                            try:
                                obj = json.loads(raw_line.decode("utf-8", errors="ignore"))
                                if isinstance(obj, dict):
                                    _apply_cache_obj(obj, has_spawn, has_msg, by_model, child_ids, child_seen, acc)
                            except Exception:
                                pass
                    elif raw_line.strip() and (has_tok or has_spawn or has_cp or has_msg):
                        try:
                            t_obj = json.loads(raw_line.decode("utf-8", errors="ignore"))
                            if isinstance(t_obj, dict) and t_obj.get("type"):
                                _apply_cache_obj(t_obj, has_spawn, has_msg, by_model, child_ids, child_seen, acc)
                                pos += len(raw_line)
                                tail_sig = raw_line[-64:] if len(raw_line) >= 64 else (tail_sig + raw_line)[-64:]
                        except Exception:
                            pass
                next_offset = pos
    except Exception:
        pass

    entry: dict[str, Any] = {
        "inode": inode,
        "size": size,
        "mtime_ns": mtime_ns,
        "offset": next_offset,
        "tail_sig": tail_sig,
        "session_cache": acc[0],
        "session_total": acc[1],
        "turn_count": acc[2],
        "latest_cache": acc[3],
        "latest_total": acc[4],
        "latest_model": acc[5],
        "latest_ts": acc[6],
        "last_seen_model": acc[7],
        "by_model": by_model,
        "child_ids": child_ids,
    }
    if len(_SESSION_CACHE_STATS) >= _SESSION_CACHE_STATS_MAX and key not in _SESSION_CACHE_STATS:
        _SESSION_CACHE_STATS.pop(next(iter(_SESSION_CACHE_STATS)), None)
    _SESSION_CACHE_STATS[key] = entry
    return entry


def _infer_brain_dir_from_transcript(tp: Path, brain_dir: Path | None) -> Path | None:
    if brain_dir is not None:
        return brain_dir
    if (
        tp.name == "transcript.jsonl"
        and tp.parent.name == "logs"
        and tp.parent.parent.name == ".system_generated"
    ):
        return tp.parent.parent.parent.parent
    return None


def _stat_tuple_or_none(path_str: str) -> tuple[int, int, int] | None:
    try:
        st = os.stat(path_str)
        return (int(getattr(st, "st_ino", 0) or 0), int(st.st_size), int(st.st_mtime_ns))
    except OSError:
        return None


def _collect_session_cache_metrics(
    root_tp: Path,
    root_conv_id: str,
    brain_dir: Path | None = None,
    raw_subagents: dict[str, Any] | None = None,
    root_st: os.stat_result | None = None,
) -> dict[str, Any]:
    """Aggregate cache metrics across parent transcript and all spawned child subagent transcripts (recursively)."""
    eff_brain = _infer_brain_dir_from_transcript(root_tp, brain_dir)
    root_key = str(root_tp)
    eff_brain_str = str(eff_brain) if eff_brain is not None else ""

    hook_sub_ids: list[str] = []
    if isinstance(raw_subagents, dict) and root_conv_id:
        for scid, sentry in raw_subagents.items():
            if not isinstance(sentry, dict):
                continue
            if str(sentry.get("rootConversationId") or "") == root_conv_id:
                s_clean = str(scid or "").strip()
                if s_clean:
                    hook_sub_ids.append(s_clean)
    hook_sub_key = tuple(sorted(hook_sub_ids))

    # Fast tree-stat validation: if root and all tracked child transcripts have unchanged (ino, size, mtime_ns), reuse cached aggregate
    agg_cache_key = f"{root_key}|{eff_brain_str}"
    agg_cached = _SESSION_CACHE_AGG_CACHE.get(agg_cache_key)
    if agg_cached is not None and agg_cached[0] == hook_sub_key:
        tracked = agg_cached[1]
        all_match = True
        for idx, (p_str, expected_sig) in enumerate(tracked):
            if idx == 0 and root_st is not None and p_str == root_key:
                cur_sig: tuple[int, int, int] | None = (
                    int(getattr(root_st, "st_ino", 0) or 0),
                    int(root_st.st_size),
                    int(root_st.st_mtime_ns),
                )
            else:
                cur_sig = _stat_tuple_or_none(p_str)
            if cur_sig != expected_sig:
                all_match = False
                break
        if all_match:
            return agg_cached[2]

    queue: deque[tuple[Path, os.stat_result | None, int, bool]] = deque([(root_tp, root_st, 0, True)])
    visited_paths: set[str] = set()
    visited_cids: set[str] = set()
    tracked_nodes: list[tuple[str, tuple[int, int, int] | None]] = []
    if root_conv_id:
        visited_cids.add(root_conv_id)

    def _enqueue_child_id(cid_val: str, depth: int) -> None:
        if depth > 4 or len(visited_paths) >= 65 or not eff_brain_str:
            return
        cid_clean = str(cid_val or "").strip()
        if not cid_clean or cid_clean in visited_cids:
            return
        visited_cids.add(cid_clean)
        ctp_str = os.path.join(eff_brain_str, cid_clean, ".system_generated/logs/transcript.jsonl")
        try:
            cst = os.stat(ctp_str)
        except OSError:
            tracked_nodes.append((ctp_str, None))
            return
        ctp = Path(ctp_str)
        if _is_subagent_transcript(ctp, st=cst):
            queue.append((ctp, cst, depth, False))
        else:
            tracked_nodes.append((ctp_str, (int(getattr(cst, "st_ino", 0) or 0), int(cst.st_size), int(cst.st_mtime_ns))))

    for scid in hook_sub_key:
        _enqueue_child_id(scid, 1)

    total_cache = 0
    total_input = 0
    total_turns = 0
    subagent_count = 0
    best_latest_ts = -1.0
    best_latest_cache = 0
    best_latest_total = 0
    best_latest_model = ""
    merged_models: dict[str, dict[str, Any]] = {}

    while queue:
        cur_tp, cur_st, depth, is_root = queue.popleft()
        cur_str = str(cur_tp)
        try:
            st = cur_st if cur_st is not None else os.stat(cur_str)
        except OSError:
            tracked_nodes.append((cur_str, None))
            continue
        ino = int(getattr(st, "st_ino", 0) or 0)
        dev = int(getattr(st, "st_dev", 0) or 0)
        dedup_key = f"{dev}:{ino}" if ino else cur_str
        if dedup_key in visited_paths:
            continue
        visited_paths.add(dedup_key)
        tracked_nodes.append((cur_str, (ino, int(st.st_size), int(st.st_mtime_ns))))
        try:
            stats = _read_session_cache_stats(
                cur_tp,
                int(st.st_size),
                int(st.st_mtime_ns),
                ino,
            )
        except Exception:
            continue

        t_turns = int(stats.get("turn_count") or 0)
        if t_turns > 0:
            total_cache += int(stats.get("session_cache") or 0)
            total_input += int(stats.get("session_total") or 0)
            total_turns += t_turns
            if not is_root:
                subagent_count += 1

            l_ts = float(stats.get("latest_ts") or 0.0)
            l_tot = int(stats.get("latest_total") or 0)
            l_cr = int(stats.get("latest_cache") or 0)
            l_mod = str(stats.get("latest_model") or "")
            if l_tot > 0 and (best_latest_total == 0 or l_ts > best_latest_ts):
                best_latest_ts = l_ts
                best_latest_cache = l_cr
                best_latest_total = l_tot
                best_latest_model = l_mod

            for mid, mb in (stats.get("by_model") or {}).items():
                mc = int(mb.get("cache") or 0)
                mt = int(mb.get("total") or 0)
                mn = int(mb.get("turns") or 0)
                mlc = int(mb.get("last_cache") or 0)
                mlt = int(mb.get("last_total") or 0)
                mlts = float(mb.get("last_ts") or 0.0)
                if mt <= 0 or mn <= 0:
                    continue
                cur_m = merged_models.get(mid)
                if cur_m is None:
                    merged_models[mid] = {
                        "cache": mc,
                        "total": mt,
                        "turns": mn,
                        "last_cache": mlc,
                        "last_total": mlt,
                        "last_ts": mlts,
                    }
                else:
                    cur_m["cache"] = int(cur_m["cache"]) + mc
                    cur_m["total"] = int(cur_m["total"]) + mt
                    cur_m["turns"] = int(cur_m["turns"]) + mn
                    if mlt > 0 and (mlts > float(cur_m["last_ts"]) or (mlts == float(cur_m["last_ts"]) and mlts > 0)):
                        cur_m["last_cache"] = mlc
                        cur_m["last_total"] = mlt
                        cur_m["last_ts"] = mlts

        for cid_child in stats.get("child_ids") or []:
            _enqueue_child_id(str(cid_child), depth + 1)

    available = total_turns > 0 and total_input > 0
    sess_ratio = round(min(1.0, max(0.0, total_cache / total_input)), 4) if available else 0.0
    sess_pct = round(sess_ratio * 100) if available else 0

    latest_avail = available and best_latest_total > 0
    latest_ratio = round(min(1.0, max(0.0, best_latest_cache / best_latest_total)), 4) if latest_avail else 0.0
    latest_pct = round(latest_ratio * 100) if latest_avail else 0

    by_model_out: list[dict[str, Any]] = []
    for mid, mb in sorted(
        merged_models.items(),
        key=lambda kv: (-int(kv[1]["total"]), kv[0]),
    ):
        mc = int(mb["cache"])
        mt = int(mb["total"])
        mn = int(mb["turns"])
        mlc = int(mb["last_cache"])
        mlt = int(mb["last_total"])
        mr = round(min(1.0, max(0.0, mc / mt)), 4) if mt > 0 else 0.0
        mlr = round(min(1.0, max(0.0, mlc / mlt)), 4) if mlt > 0 else 0.0
        by_model_out.append(
            {
                "model": mid,
                "personaId": _resolve_persona_id(mid),
                "sessionHitRatio": mr,
                "sessionHitPercent": round(mr * 100),
                "sessionCacheReadTokens": mc,
                "sessionTotalInputTokens": mt,
                "turnCount": mn,
                "latestHitRatio": mlr,
                "latestHitPercent": round(mlr * 100),
                "latestCacheReadTokens": mlc,
                "latestTotalInputTokens": mlt,
            }
        )

    agg_out = {
        "available": available,
        "sessionHitRatio": sess_ratio,
        "sessionHitPercent": sess_pct,
        "sessionCacheReadTokens": total_cache,
        "sessionTotalInputTokens": total_input,
        "turnCount": total_turns,
        "latestAvailable": latest_avail,
        "latestHitRatio": latest_ratio,
        "latestHitPercent": latest_pct,
        "latestCacheReadTokens": best_latest_cache if latest_avail else 0,
        "latestTotalInputTokens": best_latest_total if latest_avail else 0,
        "latestModel": best_latest_model if latest_avail else "",
        "subagentCount": subagent_count,
        "byModel": by_model_out,
    }
    if len(_SESSION_CACHE_AGG_CACHE) >= _SESSION_CACHE_AGG_CACHE_MAX and agg_cache_key not in _SESSION_CACHE_AGG_CACHE:
        _SESSION_CACHE_AGG_CACHE.pop(next(iter(_SESSION_CACHE_AGG_CACHE)), None)
    _SESSION_CACHE_AGG_CACHE[agg_cache_key] = (hook_sub_key, tracked_nodes, agg_out)
    return agg_out


def _scan_transcript_tail(tp: Path, size: int, tail_bytes: int) -> dict[str, Any]:
    with tp.open("rb") as f:
        if size > tail_bytes:
            f.seek(size - tail_bytes)
        chunk = f.read().decode("utf-8", errors="ignore")
    lines = chunk.splitlines()
    if size > tail_bytes and lines:
        lines = lines[1:]

    latest_planner_usage: dict[str, Any] | None = None
    latest_planner_step = 0
    latest_planner_rev_idx = -1
    latest_any_usage: dict[str, Any] | None = None
    latest_any_step = 0
    latest_any_rev_idx = -1
    latest_non_cp_step = 0
    latest_entry_type = ""
    latest_entry_at = 0.0
    latest_planner_has_tools: bool | None = None
    latest_cp_obj: dict[str, Any] | None = None
    latest_cp_raw_step = 0
    latest_cp_step = 0
    latest_cp_rev_idx = -1
    latest_cp_status = ""
    compacted_at = 0.0

    for rev_idx, line in enumerate(reversed(lines)):
        need_non_cp = latest_non_cp_step == 0
        if '"input_tokens"' not in line and '"CHECKPOINT"' not in line:
            if not need_non_cp or (
                '"PLANNER_RESPONSE"' not in line
                and '"GENERIC"' not in line
                and '"USER_INPUT"' not in line
            ):
                continue
        try:
            obj = json.loads(line)
            if not isinstance(obj, dict):
                continue
            otype = str(obj.get("type") or "")
            ostep = int(obj.get("step_index") or 0)
            if need_non_cp and otype in {"PLANNER_RESPONSE", "GENERIC", "USER_INPUT"} and ostep > 0:
                latest_non_cp_step = ostep
                latest_entry_type = otype
                latest_entry_at = _parse_iso_timestamp(obj.get("created_at"))
                if otype == "PLANNER_RESPONSE":
                    tc = obj.get("tool_calls")
                    latest_planner_has_tools = bool(isinstance(tc, list) and len(tc) > 0)
            if latest_cp_obj is None and otype == "CHECKPOINT":
                latest_cp_obj = obj
                latest_cp_raw_step = ostep
                latest_cp_step = ostep or 1
                latest_cp_rev_idx = rev_idx
                latest_cp_status = str(obj.get("status") or "").upper()
                ts = _parse_iso_timestamp(obj.get("created_at"))
                if ts > 0:
                    compacted_at = ts
            if "input_tokens" in obj and otype != "CHECKPOINT":
                if latest_any_usage is None:
                    latest_any_usage = obj
                    latest_any_step = ostep
                    latest_any_rev_idx = rev_idx
                if latest_planner_usage is None and otype == "PLANNER_RESPONSE":
                    latest_planner_usage = obj
                    latest_planner_step = ostep
                    latest_planner_rev_idx = rev_idx
            if latest_planner_usage is not None and latest_cp_obj is not None and latest_non_cp_step > 0:
                break
        except Exception:
            continue

    return {
        "latest_planner_usage": latest_planner_usage,
        "latest_planner_step": latest_planner_step,
        "latest_planner_rev_idx": latest_planner_rev_idx,
        "latest_any_usage": latest_any_usage,
        "latest_any_step": latest_any_step,
        "latest_any_rev_idx": latest_any_rev_idx,
        "latest_non_cp_step": latest_non_cp_step,
        "latest_entry_type": latest_entry_type,
        "latest_entry_at": latest_entry_at,
        "latest_planner_has_tools": latest_planner_has_tools,
        "latest_cp_obj": latest_cp_obj,
        "latest_cp_raw_step": latest_cp_raw_step,
        "latest_cp_step": latest_cp_step,
        "latest_cp_rev_idx": latest_cp_rev_idx,
        "latest_cp_status": latest_cp_status,
        "compacted_at": compacted_at,
    }


def read_context_metrics(
    hook_state: dict[str, Any],
    config: dict[str, Any],
    brain_dir: Path | None = None,
    raw_subagents: dict[str, Any] | None = None,
    *,
    pre_tp: Path | None = None,
    pre_st: os.stat_result | None = None,
    pre_uni: dict[str, Any] | None = None,
) -> dict[str, Any]:
    tp = (
        pre_tp
        if pre_tp is not None
        else _find_latest_transcript(
            hook_state.get("transcriptPath", ""),
            hook_state.get("conversationId", ""),
            brain_dir=brain_dir,
        )
    )
    if not tp:
        return {
            "available": False,
            "usedTokens": 0,
            "limitTokens": 0,
            "usedRatio": 0.0,
            "model": hook_state.get("modelName", ""),
            "source": "unavailable (no transcript.jsonl)",
            "isReferenceLimit": True,
            "compactedAt": 0.0,
            "compactAgeSeconds": None,
            "checkpointStep": 0,
            "checkpointStatus": "",
            "hasStepAfterCheckpoint": False,
            "cache": _empty_cache_metrics(),
        }

    try:
        st = pre_st if pre_st is not None else os.stat(str(tp))
        size = int(st.st_size)
        mtime_ns = int(st.st_mtime_ns)
        cache_key = (
            str(tp),
            size,
            mtime_ns,
            str(hook_state.get("modelName") or ""),
            int(config.get("contextLimitTokens") or 0),
        )
        now = time.time()
        root_cid = str(hook_state.get("conversationId") or "").strip()
        if (
            not root_cid
            and tp.name == "transcript.jsonl"
            and tp.parent.name == "logs"
            and tp.parent.parent.name == ".system_generated"
        ):
            root_cid = tp.parent.parent.parent.name

        uni = pre_uni if pre_uni is not None else _sync_unified_transcript(tp, st=st)
        # Always refresh session+subagent cache tree (O(1) stat hit per unchanged transcript, live updates for active subagents)
        cache_metrics = _collect_session_cache_metrics(
            tp,
            root_cid,
            brain_dir=brain_dir,
            raw_subagents=raw_subagents,
            root_st=st,
        )
        cached = _CONTEXT_METRICS_CACHE.get(cache_key)
        if cached is not None:
            res = dict(cached)
            c_at = float(res.get("compactedAt") or 0.0)
            res["compactAgeSeconds"] = round(max(0.0, now - c_at), 1) if c_at > 0 else None
            res["cache"] = cache_metrics
            return res

        if uni is not None:
            latest_planner_usage = uni["latest_planner_usage"]
            latest_planner_step = int(uni["latest_planner_step"])
            latest_planner_seq = int(uni["latest_planner_seq"])
            latest_any_usage = uni["latest_any_usage"]
            latest_any_step = int(uni["latest_any_step"])
            latest_any_seq = int(uni["latest_any_seq"])
            latest_non_cp_step = int(uni["latest_non_cp_step"])
            latest_entry_type = str(uni["latest_entry_type"])
            latest_entry_at = float(uni["latest_entry_at"])
            latest_planner_has_tools = uni["latest_planner_has_tools"]
            latest_cp_obj = uni["latest_cp_obj"]
            latest_cp_raw_step = int(uni["latest_cp_raw_step"])
            latest_cp_step = int(uni["latest_cp_step"])
            latest_cp_seq = int(uni["latest_cp_seq"])
            latest_cp_status = str(uni["latest_cp_status"])
            compacted_at = float(uni["compacted_at"])
            first_head = uni["first_planner_head"]
        else:
            scan = _scan_transcript_tail(tp, size, 131072)
            cp_obj_probe = scan["latest_cp_obj"]
            cp_out_probe = int(cp_obj_probe.get("output_tokens") or 0) if cp_obj_probe is not None else 0
            cp_done_probe = bool(
                cp_obj_probe is not None
                and (scan["latest_cp_status"] == "DONE" or (scan["latest_cp_status"] == "" and cp_out_probe > 0))
            )
            if (
                scan["latest_planner_usage"] is None
                and scan["latest_any_usage"] is None
                and not cp_done_probe
                and size > 131072
            ):
                scan = _scan_transcript_tail(tp, size, 1048576)
            latest_planner_usage = scan["latest_planner_usage"]
            latest_planner_step = scan["latest_planner_step"]
            latest_planner_seq = -scan["latest_planner_rev_idx"]
            latest_any_usage = scan["latest_any_usage"]
            latest_any_step = scan["latest_any_step"]
            latest_any_seq = -scan["latest_any_rev_idx"]
            latest_non_cp_step = scan["latest_non_cp_step"]
            latest_entry_type = scan["latest_entry_type"]
            latest_entry_at = scan["latest_entry_at"]
            latest_planner_has_tools = scan["latest_planner_has_tools"]
            latest_cp_obj = scan["latest_cp_obj"]
            latest_cp_raw_step = scan["latest_cp_raw_step"]
            latest_cp_step = scan["latest_cp_step"]
            latest_cp_seq = -scan["latest_cp_rev_idx"]
            latest_cp_status = scan["latest_cp_status"]
            compacted_at = scan["compacted_at"]
            first_head = None

        compact_age = round(max(0.0, now - compacted_at), 1) if compacted_at > 0 else None
        has_after_cp = bool(latest_cp_step > 0 and latest_non_cp_step > latest_cp_step)
        if latest_planner_usage is not None:
            latest_usage = latest_planner_usage
            latest_usage_step = latest_planner_step
            latest_usage_seq = latest_planner_seq
        else:
            latest_usage = latest_any_usage
            latest_usage_step = latest_any_step
            latest_usage_seq = latest_any_seq

        if latest_usage is None or latest_cp_obj is None:
            usage_after_cp = False
        elif latest_usage_step > 0 and latest_cp_raw_step > 0:
            usage_after_cp = latest_usage_step > latest_cp_raw_step
        else:
            usage_after_cp = latest_usage_seq > latest_cp_seq

        cp_out_raw = int(latest_cp_obj.get("output_tokens") or 0) if latest_cp_obj is not None else 0
        cp_is_completed = bool(
            latest_cp_obj is not None
            and (latest_cp_status == "DONE" or (latest_cp_status == "" and cp_out_raw > 0))
        )
        if cp_is_completed and not usage_after_cp and latest_cp_obj is not None:
            if cp_out_raw > 0:
                summary_tok = cp_out_raw
            elif "content_len" in latest_cp_obj:
                summary_tok = max(0, int(latest_cp_obj["content_len"]) // 4)
            else:
                summary_tok = max(0, len(str(latest_cp_obj.get("content") or "")) // 4)
            model = str(
                latest_cp_obj.get("model")
                or (latest_usage.get("model") if latest_usage else "")
                or hook_state.get("modelName")
                or ""
            )
            limit, is_ref = _infer_context_limit(model, config)
            if first_head is not None:
                ostep0, in_tok0, head_model = first_head
                cap = min(40000, int(limit * 0.15)) if limit > 0 else 40000
                baseline_tok = (
                    in_tok0
                    if (not (latest_cp_raw_step > 0 and ostep0 >= latest_cp_raw_step) and ostep0 <= 5 and 0 < in_tok0 <= cap)
                    else 0
                )
            elif uni is not None:
                baseline_tok, head_model = 0, ""
            else:
                baseline_tok, head_model = _read_initial_context_head(tp, latest_cp_raw_step, limit)
            if not model and head_model:
                model = head_model
                limit, is_ref = _infer_context_limit(model, config)
                if limit > 0 and baseline_tok > min(40000, int(limit * 0.15)):
                    baseline_tok = 0
            input_tok = baseline_tok
            cache_tok = 0
            output_tok = summary_tok
            used = input_tok + cache_tok + output_tok
            ratio = round(min(1.0, used / limit), 4) if limit > 0 else 0.0
            result = {
                "available": True,
                "usedTokens": used,
                "inputTokens": input_tok,
                "cacheReadTokens": cache_tok,
                "outputTokens": output_tok,
                "limitTokens": limit,
                "usedRatio": ratio,
                "model": model,
                "updatedAt": str(latest_cp_obj.get("created_at") or ""),
                "source": (
                    "transcript.jsonl (post-compact, ref limit)"
                    if is_ref
                    else "transcript.jsonl (post-compact, custom limit)"
                ),
                "isReferenceLimit": is_ref,
                "compactedAt": round(compacted_at, 3),
                "compactAgeSeconds": compact_age,
                "checkpointStep": latest_cp_step,
                "checkpointStatus": latest_cp_status,
                "hasStepAfterCheckpoint": has_after_cp,
                "latestEntryType": latest_entry_type,
                "latestEntryAt": round(latest_entry_at, 3),
                "latestPlannerHasTools": latest_planner_has_tools,
                "cache": cache_metrics,
            }
        elif not latest_usage:
            result = {
                "available": False,
                "usedTokens": 0,
                "limitTokens": 0,
                "usedRatio": 0.0,
                "model": hook_state.get("modelName", ""),
                "source": "transcript.jsonl (no token entries yet)",
                "isReferenceLimit": True,
                "compactedAt": round(compacted_at, 3),
                "compactAgeSeconds": compact_age,
                "checkpointStep": latest_cp_step,
                "checkpointStatus": latest_cp_status,
                "hasStepAfterCheckpoint": has_after_cp,
                "latestEntryType": latest_entry_type,
                "latestEntryAt": round(latest_entry_at, 3),
                "latestPlannerHasTools": latest_planner_has_tools,
                "cache": cache_metrics,
            }
        else:
            input_tok = int(latest_usage.get("input_tokens") or 0)
            cache_tok = int(latest_usage.get("cache_read_tokens") or 0)
            output_tok = int(latest_usage.get("output_tokens") or 0)
            used = input_tok + cache_tok + output_tok
            model = str(latest_usage.get("model") or hook_state.get("modelName") or "")
            limit, is_ref = _infer_context_limit(model, config)
            ratio = round(min(1.0, used / limit), 4) if limit > 0 else 0.0
            result = {
                "available": True,
                "usedTokens": used,
                "inputTokens": input_tok,
                "cacheReadTokens": cache_tok,
                "outputTokens": output_tok,
                "limitTokens": limit,
                "usedRatio": ratio,
                "model": model,
                "updatedAt": str(latest_usage.get("created_at") or ""),
                "source": "transcript.jsonl (ref limit)" if is_ref else "transcript.jsonl (custom limit)",
                "isReferenceLimit": is_ref,
                "compactedAt": round(compacted_at, 3),
                "compactAgeSeconds": compact_age,
                "checkpointStep": latest_cp_step,
                "checkpointStatus": latest_cp_status,
                "hasStepAfterCheckpoint": has_after_cp,
                "latestEntryType": latest_entry_type,
                "latestEntryAt": round(latest_entry_at, 3),
                "latestPlannerHasTools": latest_planner_has_tools,
                "cache": cache_metrics,
            }

        if len(_CONTEXT_METRICS_CACHE) >= _CONTEXT_METRICS_CACHE_MAX:
            oldest_key = next(iter(_CONTEXT_METRICS_CACHE))
            _CONTEXT_METRICS_CACHE.pop(oldest_key, None)
        _CONTEXT_METRICS_CACHE[cache_key] = dict(result)
        return result
    except Exception as exc:
        return {
            "available": False,
            "usedTokens": 0,
            "limitTokens": 0,
            "usedRatio": 0.0,
            "model": hook_state.get("modelName", ""),
            "source": f"error: {type(exc).__name__}",
            "isReferenceLimit": True,
            "compactedAt": 0.0,
            "compactAgeSeconds": None,
            "checkpointStep": 0,
            "checkpointStatus": "",
            "hasStepAfterCheckpoint": False,
            "cache": _empty_cache_metrics(),
        }


def _select_group(groups: list[dict[str, Any]], model_name: str) -> dict[str, Any] | None:
    if not groups:
        return None
    lower = (model_name or "").lower()
    want_3p = any(tok in lower for tok in ("claude", "gpt", "opus", "sonnet"))
    for g in groups:
        gname = str(g.get("name") or "").lower()
        if want_3p and ("claude" in gname or "gpt" in gname):
            return g
        if not want_3p and "gemini" in gname:
            return g
    return groups[0]


def _extract_bucket(bucket: dict[str, Any] | None, now: float, lang: str = "en") -> dict[str, Any]:
    if not bucket:
        return {
            "available": False,
            "remainingFraction": 0.0,
            "remainingPercent": 0,
            "resetTime": "",
            "resetInSeconds": None,
            "resetText": "",
            "description": "",
        }
    frac = float(bucket.get("remaining_fraction") if bucket.get("remaining_fraction") is not None else 0.0)
    frac = max(0.0, min(1.0, frac))
    reset_time = str(bucket.get("reset_time") or "")
    rem_sec, rem_text = parse_iso_seconds(reset_time, now, lang=lang)
    return {
        "available": True,
        "id": str(bucket.get("id") or ""),
        "name": str(bucket.get("name") or ""),
        "remainingFraction": round(frac, 4),
        "remainingPercent": round(frac * 100),
        "resetTime": reset_time,
        "resetInSeconds": rem_sec,
        "resetText": rem_text,
        "description": str(bucket.get("description") or ""),
    }


def _fetch_agy_usage(agy_bin: str) -> dict[str, Any] | None:
    if not Path(agy_bin).is_file():
        return None
    try:
        proc = subprocess.run(
            [agy_bin, "usage", "--json"],
            capture_output=True,
            text=True,
            timeout=8,
            check=False,
        )
        if proc.returncode != 0 or not proc.stdout.strip():
            return None
        parsed = json.loads(proc.stdout)
        if isinstance(parsed, dict):
            return parsed
    except Exception:
        pass
    return None


_USAGE_FAIL_BACKOFF_UNTIL: dict[tuple[str, str], float] = {}


def read_quota_metrics(
    data_dir: Path,
    model_name: str,
    config: dict[str, Any],
    now: float,
    force_refresh: bool = False,
    lang: str = "en",
) -> dict[str, Any]:
    # Optional custom quota adapter file
    custom_file = str(config.get("customQuotaFile") or "").strip()
    if custom_file:
        custom_data = load_json_cached(Path(custom_file))
        if custom_data:
            return {
                "available": True,
                "source": f"customQuotaFile ({Path(custom_file).name})",
                "groupName": str(custom_data.get("groupName") or "Custom"),
                "fetchedAt": round(float(custom_data.get("fetchedAt") or now), 3),
                "fiveHour": _extract_bucket(custom_data.get("fiveHour"), now, lang=lang),
                "weekly": _extract_bucket(custom_data.get("weekly"), now, lang=lang),
                "allGroups": [],
            }

    store_dir = _resolve_shared_store_dir(data_dir)
    cache_path = store_dir / "usage_cache.json"
    cache = load_json_cached(cache_path)
    fetched_at = float(cache.get("fetchedAt") or 0.0)
    raw_groups = cache.get("groups")

    ttl = float(config.get("usageCacheTtlSeconds") or USAGE_CACHE_TTL_SEC)
    need_fetch = force_refresh or not isinstance(raw_groups, list) or (now - fetched_at) >= ttl

    source = "agy usage --json (cached)"
    if need_fetch:
        agy_bin = str(config.get("agyBin") or DEFAULT_AGY_BIN)
        backoff_key = (str(store_dir), agy_bin)
        live = None
        if force_refresh or now >= _USAGE_FAIL_BACKOFF_UNTIL.get(backoff_key, 0.0):
            live = _fetch_agy_usage(agy_bin)
        if live and isinstance(((live.get("command") or {}).get("data") or {}).get("groups"), list):
            _USAGE_FAIL_BACKOFF_UNTIL.pop(backoff_key, None)
            raw_groups = live["command"]["data"]["groups"]
            fetched_at = now
            source = "agy usage --json"
            atomic_write_json(cache_path, {"fetchedAt": round(now, 3), "groups": raw_groups})
        else:
            if force_refresh or now >= _USAGE_FAIL_BACKOFF_UNTIL.get(backoff_key, 0.0):
                _USAGE_FAIL_BACKOFF_UNTIL[backoff_key] = now + 15.0
            if isinstance(raw_groups, list) and raw_groups:
                source = "agy usage --json (stale cache)"
            else:
                return {
                    "available": False,
                    "source": "unavailable (agy usage failed)",
                    "groupName": "",
                    "fetchedAt": 0.0,
                    "fiveHour": _extract_bucket(None, now),
                    "weekly": _extract_bucket(None, now),
                    "allGroups": [],
                }

    active_group = _select_group(raw_groups, model_name)
    five_h_out: dict[str, Any] | None = None
    weekly_out: dict[str, Any] | None = None

    all_groups_summary = []
    for g in raw_groups:
        is_active = g is active_group
        buckets_out = {}
        for b in g.get("buckets") or []:
            w = str(b.get("window") or "")
            extracted = _extract_bucket(b, now, lang=lang)
            buckets_out[w] = extracted
            if is_active:
                wl = w.lower()
                if wl == "5h":
                    five_h_out = extracted
                elif wl == "weekly":
                    weekly_out = extracted
        all_groups_summary.append({"name": str(g.get("name") or ""), "buckets": buckets_out})

    return {
        "available": True,
        "source": source,
        "groupName": str((active_group or {}).get("name") or ""),
        "fetchedAt": round(fetched_at, 3),
        "fiveHour": dict(five_h_out) if five_h_out is not None else _extract_bucket(None, now, lang=lang),
        "weekly": dict(weekly_out) if weekly_out is not None else _extract_bucket(None, now, lang=lang),
        "allGroups": all_groups_summary,
    }


def read_pet_manifest(plugin_root: Path) -> dict[str, Any]:
    path = plugin_root / "assets/pet/manifest.json"
    data = load_json_cached(path)
    if not data:
        return {"mode": "svg", "fps": 10, "spritesheets": {}, "frames": {}}
    return data


def compute_alerts(
    effective_state: str,
    context: dict[str, Any],
    quota: dict[str, Any],
    lang: str = "en",
) -> tuple[str, dict[str, Any], str]:
    is_zh = lang == "zh"
    five = quota.get("fiveHour") or {}
    week = quota.get("weekly") or {}

    low_5h = bool(five.get("available") and float(five.get("remainingFraction", 1.0)) < FIVE_HOUR_LOW_THRESHOLD)
    low_week = bool(week.get("available") and round(float(week.get("remainingFraction", 1.0)) * 100) <= WEEKLY_LOW_THRESHOLD_PCT)
    quota_low = low_5h or low_week

    ctx_ratio = float(context.get("usedRatio", 0.0)) if context.get("available") else 0.0
    context_high = bool(context.get("available") and ctx_ratio > 0.80)

    warn_parts = []
    if low_5h:
        rst = five.get("resetText") or ("待重置" if is_zh else "reset pending")
        warn_parts.append(
            f"5h配额剩{five.get('remainingPercent')}%（{rst}后重置）"
            if is_zh
            else f"5h quota {five.get('remainingPercent')}% left (resets in {rst})"
        )
    if low_week:
        rst = week.get("resetText") or ("待重置" if is_zh else "reset pending")
        warn_parts.append(
            f"周配额剩{week.get('remainingPercent')}%（{rst}后重置）"
            if is_zh
            else f"Weekly quota {week.get('remainingPercent')}% left (resets in {rst})"
        )
    quota_msg = ("，" if is_zh else ", ").join(warn_parts)

    ctx_msg = ""
    if context_high:
        pct = round(ctx_ratio * 100)
        ctx_msg = (
            f"上下文已用 {pct}%，建议 /compact 压缩或新开会话喵"
            if is_zh
            else f"Context at {pct}% — consider /compact or a new session"
        )

    mood = effective_state
    alert_bubble = ""
    if effective_state not in ACTIVE_STATES and effective_state not in TRANSIENT_STATES:
        if quota_low:
            mood = "quota_warn"
            alert_bubble = f"注意省点用喵…{quota_msg}" if is_zh else f"Low quota… {quota_msg}"
        elif context_high:
            mood = "quota_warn"
            alert_bubble = ctx_msg

    alerts = {
        "quotaLow": quota_low,
        "low5h": low_5h,
        "lowWeekly": low_week,
        "contextHigh": context_high,
        "quotaMessage": quota_msg,
        "contextMessage": ctx_msg,
    }
    return mood, alerts, alert_bubble


def _pick_viewed_conversation(
    sessions_map: dict[str, dict[str, Any]],
    ann_map: dict[str, tuple[bool | None, str, float, bool]],
    ann_mtime_map: dict[str, int],
    ddir: Path,
    now: float,
    vf: dict[str, Any] | None = None,
) -> str:
    """Pick the conversation the user most recently opened/viewed in Antigravity."""
    max_lv = max((ann_map.get(c, (None, "", 0.0, False))[2] for c in sessions_map), default=0.0)

    vf_path = ddir / VIEW_FOCUS_CACHE_NAME
    if vf is None:
        vf = load_json_cached(vf_path)
    prev_cid = str(vf.get("cid") or "")
    prev_lv = float(vf.get("lv") or 0.0)
    prev_tied_list = vf.get("tied")
    prev_tied = set(prev_tied_list) if isinstance(prev_tied_list, list) else set()
    user_clicked_annotated = max_lv > 0.0 and prev_lv > 0.0 and (max_lv > prev_lv + 0.002)

    # Brand-new session fast-path before Antigravity flushes its annotation pbtxt.
    # Only SessionStart or a freshly created session (createdAt) qualifies; background
    # PreToolUse/PostToolUse updatedAt ticks must never hijack user click focus.
    if max_lv > 0.0 and not user_clicked_annotated:
        fresh_unannotated = []
        for c, ent in sessions_map.items():
            if ann_map.get(c, (None, "", 0.0, False))[2] > 0.0:
                continue
            ev = str(ent.get("event") or "")
            upd = float(ent.get("updatedAt") or 0.0)
            cr = float(ent.get("createdAt") or 0.0)
            is_fresh_start = ev == "SessionStart" and upd > max_lv and 0.0 <= (now - upd) <= 10.0
            is_fresh_created = cr > max_lv and 0.0 <= (now - cr) <= 5.0
            if is_fresh_start or is_fresh_created:
                fresh_unannotated.append(c)
        if fresh_unannotated:
            return max(
                fresh_unannotated,
                key=lambda c: float(sessions_map[c].get("createdAt") or sessions_map[c].get("updatedAt") or 0.0),
            )

    if max_lv <= 0.0:
        return max(sessions_map.items(), key=lambda kv: float(kv[1].get("updatedAt") or 0.0))[0]

    top_viewed = [
        c
        for c in sessions_map
        if ann_map.get(c, (None, "", 0.0, False))[2] > 0.0
        and (max_lv - ann_map[c][2]) <= VIEW_TIE_TOLERANCE_SEC
    ]

    def _best_tie(cands: list[str]) -> str:
        return max(
            cands,
            key=lambda c: (
                ann_mtime_map.get(c, 0),
                float(sessions_map[c].get("updatedAt") or 0.0),
                c,
            ),
        )

    if len(top_viewed) == 1:
        chosen = top_viewed[0]
    elif abs(max_lv - prev_lv) <= VIEW_TIE_TOLERANCE_SEC:
        new_in_tie = [c for c in top_viewed if c not in prev_tied]
        if new_in_tie:
            chosen = _best_tie(new_in_tie)
        elif prev_cid in top_viewed:
            chosen = prev_cid
        else:
            chosen = _best_tie(top_viewed)
    elif max_lv > prev_lv + VIEW_TIE_TOLERANCE_SEC and prev_cid in top_viewed:
        others = [c for c in top_viewed if c != prev_cid]
        chosen = _best_tie(others) if others else prev_cid
    else:
        chosen = _best_tie(top_viewed)

    next_lv_r = round(max_lv, 6)
    next_tied_sorted = sorted(top_viewed)
    if (chosen, next_lv_r, next_tied_sorted) != (prev_cid, round(prev_lv, 6), sorted(prev_tied)):
        atomic_write_json(vf_path, {"cid": chosen, "lv": next_lv_r, "tied": next_tied_sorted})

    return chosen


def _collect_host_candidates(
    host_kind: str,
    host_ddir: Path,
    ann_dir: Path,
    brain_dir: Path,
    presence_dir: Path | None,
    now: float,
    scan_annotations: bool,
    cli_pids: list[int] | None = None,
) -> dict[str, Any]:
    raw_state_file = load_json_cached(host_ddir / "state.json")
    raw_sessions = raw_state_file.get("sessions")
    sessions_map: dict[str, dict[str, Any]] = {}
    ann_map: dict[str, tuple[bool | None, str, float, bool]] = {}
    ann_mtime_map: dict[str, int] = {}
    session_tp_map: dict[str, tuple[str | None, os.stat_result | None]] = {}

    use_fast_tp = _find_latest_transcript is _DEFAULT_FIND_LATEST_TRANSCRIPT
    brain_dir_str = str(brain_dir)

    def _resolve_tp(state_tp: str, cid_s: str) -> tuple[str | None, os.stat_result | None]:
        if use_fast_tp:
            return _find_latest_transcript_fast(state_tp, cid_s, brain_dir_str)
        p = _find_latest_transcript(state_tp, cid_s, brain_dir=brain_dir)
        if p is None:
            return None, None
        p_str = str(p)
        try:
            return p_str, os.stat(p_str)
        except OSError:
            return p_str, None

    # Scan recent annotations upfront when enabled so raw_sessions lookups avoid redundant .pbtxt os.stat() calls.
    scanned_anns: list[tuple[str, bool | None, str, float, bool, int]] = []
    scanned_by_cid: dict[str, tuple[bool | None, str, float, bool, int]] = {}
    if scan_annotations:
        scanned_anns = list(_scan_recent_annotations(annotations_dir=ann_dir, limit=128))
        scanned_by_cid = {x[0]: (x[1], x[2], x[3], x[4], x[5]) for x in scanned_anns}

    if isinstance(raw_sessions, dict):
        for k, v in raw_sessions.items():
            if not (k and isinstance(v, dict)):
                continue
            cid_s = str(k)
            s_tp_str, s_st = _resolve_tp(str(v.get("transcriptPath") or ""), cid_s)
            if s_tp_str is not None:
                if _is_subagent_transcript(s_tp_str, st=s_st):
                    continue
            elif str(v.get("toolName") or "") == "send_message":
                continue
            hit_ann = scanned_by_cid.get(cid_s)
            if hit_ann is not None:
                is_pe, a_title, a_lv, a_arch, a_mt = hit_ann
            else:
                is_pe, a_title, a_lv, a_arch, a_mt = _read_annotation_with_mtime(cid_s, annotations_dir=ann_dir)
            if a_arch:
                continue
            ann_map[cid_s] = (is_pe, a_title, a_lv, a_arch)
            ann_mtime_map[cid_s] = a_mt
            sessions_map[cid_s] = v
            session_tp_map[cid_s] = (s_tp_str, s_st)
    if not sessions_map and raw_state_file.get("conversationId"):
        cid_top = str(raw_state_file["conversationId"])
        s_tp_str, s_st = _resolve_tp(str(raw_state_file.get("transcriptPath") or ""), cid_top)
        if not _is_subagent_transcript(s_tp_str, st=s_st):
            hit_ann = scanned_by_cid.get(cid_top)
            if hit_ann is not None:
                is_pe, a_title, a_lv, a_arch, a_mt = hit_ann
            else:
                is_pe, a_title, a_lv, a_arch, a_mt = _read_annotation_with_mtime(cid_top, annotations_dir=ann_dir)
            ann_map[cid_top] = (is_pe, a_title, a_lv, a_arch)
            ann_mtime_map[cid_top] = a_mt
            sessions_map[cid_top] = raw_state_file
            session_tp_map[cid_top] = (s_tp_str, s_st)

    vf_data = load_json_cached(host_ddir / VIEW_FOCUS_CACHE_NAME)

    # Scan recent annotations so opening an older conversation outside state.json's window still auto-follows it.
    if scan_annotations:
        known_subs_map = raw_state_file.get("subagents") if isinstance(raw_state_file.get("subagents"), dict) else {}
        max_sess_lv = max((v[2] for v in ann_map.values()), default=0.0)
        prev_focus_cid = str(vf_data.get("cid") or "").strip()
        if prev_focus_cid and prev_focus_cid not in sessions_map and prev_focus_cid not in scanned_by_cid:
            p_pe, p_title, p_lv, p_arch, p_mt = _read_annotation_with_mtime(prev_focus_cid, annotations_dir=ann_dir)
            if p_mt > 0:
                scanned_anns.append((prev_focus_cid, p_pe, p_title, p_lv, p_arch, p_mt))
        for ext_cid, ext_pe, ext_title, ext_lv, ext_arch, ext_mt in scanned_anns:
            if ext_arch or ext_cid in sessions_map or ext_lv <= 0.0:
                continue
            if max_sess_lv > 0.0 and ext_lv < (max_sess_lv - VIEW_TIE_TOLERANCE_SEC):
                continue
            s_tp_str, s_st = _resolve_tp("", ext_cid)
            if s_tp_str is not None:
                tp_mtime = float(s_st.st_mtime) if s_st is not None else 0.0
                if not _is_subagent_transcript(s_tp_str, st=s_st):
                    ann_map[ext_cid] = (ext_pe, ext_title, ext_lv, ext_arch)
                    ann_mtime_map[ext_cid] = ext_mt
                    sessions_map[ext_cid] = {
                        "conversationId": ext_cid,
                        "state": "idle",
                        "event": "",
                        "title": ext_title,
                        "transcriptPath": s_tp_str,
                        "updatedAt": tp_mtime,
                    }
                    session_tp_map[ext_cid] = (s_tp_str, s_st)
            elif ext_cid not in known_subs_map and (max_sess_lv <= 0.0 or ext_lv >= max_sess_lv - VIEW_TIE_TOLERANCE_SEC):
                ann_map[ext_cid] = (ext_pe, ext_title, ext_lv, ext_arch)
                ann_mtime_map[ext_cid] = ext_mt
                sessions_map[ext_cid] = {
                    "conversationId": ext_cid,
                    "state": "idle",
                    "event": "",
                    "title": ext_title,
                    "transcriptPath": "",
                    "updatedAt": ext_lv,
                }
                session_tp_map[ext_cid] = (None, None)

    live_locked_count = 0
    candidate_ids = set(sessions_map.keys())
    if host_kind == "cli" and presence_dir is not None:
        live_locked = _detect_live_locked_conversations(presence_dir)
        live_locked_count = len(live_locked)
        if live_locked:
            # Ensure any live locked CLI conversation with an annotation or transcript is included
            for lcid in sorted(live_locked):
                if lcid in sessions_map:
                    continue
                hit_ann = scanned_by_cid.get(lcid)
                if hit_ann is not None:
                    is_pe, a_title, a_lv, a_arch, a_mt = hit_ann
                else:
                    is_pe, a_title, a_lv, a_arch, a_mt = _read_annotation_with_mtime(lcid, annotations_dir=ann_dir)
                if a_arch:
                    continue
                s_tp_str, s_st = _resolve_tp("", lcid)
                if s_tp_str is not None:
                    tp_mtime = float(s_st.st_mtime) if s_st is not None else 0.0
                    if not _is_subagent_transcript(s_tp_str, st=s_st):
                        ann_map[lcid] = (is_pe, a_title, a_lv, a_arch)
                        ann_mtime_map[lcid] = a_mt
                        sessions_map[lcid] = {
                            "conversationId": lcid,
                            "state": "idle",
                            "title": a_title,
                            "transcriptPath": s_tp_str,
                            "updatedAt": tp_mtime,
                        }
                        session_tp_map[lcid] = (s_tp_str, s_st)
            live_in_map = live_locked & set(sessions_map.keys())
            if live_in_map:
                candidate_ids = live_in_map
                norm_pids = {int(p) for p in (cli_pids or []) if isinstance(p, (int, float)) and int(p) > 0}
                if norm_pids and len(candidate_ids) >= 2:
                    holders = _map_lock_holders(presence_dir, candidate_ids)
                    pid_filtered = {cid for cid in candidate_ids if holders.get(cid) in norm_pids}
                    if pid_filtered:
                        candidate_ids = pid_filtered

    filtered_sessions = {cid: sessions_map[cid] for cid in candidate_ids}
    if filtered_sessions:
        active_conv_id = _pick_viewed_conversation(filtered_sessions, ann_map, ann_mtime_map, host_ddir, now, vf=vf_data)
        active_raw = filtered_sessions[active_conv_id]
        active_lv = float(ann_map.get(active_conv_id, (None, "", 0.0, False))[2] or 0.0)
        active_upd = float(active_raw.get("updatedAt") or 0.0)
        sort_score = active_lv if active_lv > 0.0 else active_upd
    else:
        active_conv_id = str(raw_state_file.get("conversationId") or "")
        active_raw = raw_state_file
        active_lv = 0.0
        active_upd = float(raw_state_file.get("updatedAt") or 0.0)
        sort_score = active_upd

    active_tp_info = session_tp_map.get(active_conv_id) if active_conv_id else None
    return {
        "hostKind": host_kind,
        "ddir": host_ddir,
        "annDir": ann_dir,
        "brainDir": brain_dir,
        "activeConvId": active_conv_id,
        "activeRaw": active_raw,
        "annMap": ann_map,
        "rawStateFile": raw_state_file,
        "hasSession": bool(filtered_sessions or active_conv_id),
        "liveLockedCount": live_locked_count,
        "activeUpdatedAt": active_upd,
        "sortScore": sort_score,
        "activeTpResolved": active_tp_info is not None,
        "activeTpStr": active_tp_info[0] if active_tp_info is not None else None,
        "activeTpSt": active_tp_info[1] if active_tp_info is not None else None,
    }


def _choose_dual_host(
    focus: str,
    app_info: dict[str, Any],
    cli_info: dict[str, Any],
    now: float,
    preferred_host: str | None = None,
) -> dict[str, Any]:
    if focus == "cli":
        return cli_info if cli_info["hasSession"] else app_info
    if focus == "app":
        if app_info["hasSession"]:
            return app_info
        return cli_info if cli_info["liveLockedCount"] > 0 else app_info

    # focus == "auto" with explicit last-focused host memory (e.g. alwaysOnTop user switched to a browser)
    if preferred_host in {"app", "cli"}:
        pref = app_info if preferred_host == "app" else cli_info
        other = cli_info if preferred_host == "app" else app_info
        if pref["hasSession"]:
            pref_state = str((pref.get("activeRaw") or {}).get("state") or "idle")
            other_state = str((other.get("activeRaw") or {}).get("state") or "idle")
            pref_idle = (
                pref_state not in IN_PROGRESS_WORK_STATES
                or (now - float(pref.get("activeUpdatedAt") or 0.0)) > 15.0
            )
            other_fresh_active = (
                bool(other["hasSession"])
                and float(other.get("activeUpdatedAt") or 0.0) > 0.0
                and 0.0 <= (now - float(other.get("activeUpdatedAt") or 0.0)) <= 3.0
                and other_state in IN_PROGRESS_WORK_STATES
            )
            return other if (other_fresh_active and pref_idle) else pref

    # focus == "auto"
    if cli_info["liveLockedCount"] > 0 and not app_info["hasSession"]:
        return cli_info
    if cli_info["liveLockedCount"] == 0 and app_info["hasSession"]:
        cli_recent = (
            cli_info["hasSession"]
            and cli_info["activeUpdatedAt"] > 0
            and (now - cli_info["activeUpdatedAt"]) <= 10.0
            and cli_info["activeUpdatedAt"] > app_info["activeUpdatedAt"]
        )
        return cli_info if cli_recent else app_info
    if cli_info["hasSession"] and app_info["hasSession"]:
        return cli_info if cli_info["sortScore"] > app_info["sortScore"] else app_info
    return cli_info if cli_info["hasSession"] else app_info


def build_snapshot(
    data_dir: Path | None = None,
    plugin_root: Path | None = None,
    force_refresh_quota: bool = False,
    preview_state: str | None = None,
    annotations_dir: Path | None = None,
    host_focus: str | None = None,
    cli_data_dir: Path | None = None,
    cli_annotations_dir: Path | None = None,
    cli_presence_dir: Path | None = None,
    cli_brain_dir: Path | None = None,
    cli_pids: list[int] | None = None,
    preferred_host: str | None = None,
) -> dict[str, Any]:
    now = time.time()
    ddir = data_dir or DEFAULT_DATA_DIR
    store_dir = _resolve_shared_store_dir(ddir)
    proot = plugin_root or PLUGIN_ROOT
    ann_dir = annotations_dir if annotations_dir is not None else DEFAULT_ANNOTATIONS_DIR
    config = read_adapter_config(store_dir)
    profile = read_profile(store_dir)
    lang = str(profile.get("lang") or "en")
    is_zh = lang == "zh"
    bubbles_map = STATE_BUBBLES_I18N[lang]

    enable_dual = (cli_data_dir is not None) or (annotations_dir is None and is_default_host_data_dir(ddir))
    if enable_dual:
        eff_focus = (host_focus or ("cli" if is_cli_data_dir(ddir) else "app")).strip().lower()
        if eff_focus not in {"app", "cli", "auto"}:
            eff_focus = "auto"
        app_ddir = ddir if cli_data_dir is not None else DEFAULT_DATA_DIR
        app_ann = annotations_dir if annotations_dir is not None else DEFAULT_ANNOTATIONS_DIR
        app_brain = (derive_antigravity_home(app_ddir) if cli_data_dir is not None else DEFAULT_APP_HOME) / "brain"
        c_ddir = cli_data_dir if cli_data_dir is not None else DEFAULT_CLI_DATA_DIR
        c_ann = cli_annotations_dir if cli_annotations_dir is not None else DEFAULT_CLI_ANNOTATIONS_DIR
        c_brain = cli_brain_dir if cli_brain_dir is not None else (DEFAULT_CLI_HOME / "brain")
        c_pres = cli_presence_dir if cli_presence_dir is not None else DEFAULT_CLI_PRESENCE_DIR

        scan_app = (annotations_dir is not None) or (app_ann.is_dir())
        scan_cli = c_ann.is_dir()
        if eff_focus == "cli":
            cli_info = _collect_host_candidates("cli", c_ddir, c_ann, c_brain, c_pres, now, scan_cli, cli_pids=cli_pids)
            if cli_info["hasSession"]:
                chosen = cli_info
            else:
                chosen = _collect_host_candidates("app", app_ddir, app_ann, app_brain, None, now, scan_app)
        elif eff_focus == "app":
            app_info = _collect_host_candidates("app", app_ddir, app_ann, app_brain, None, now, scan_app)
            if app_info["hasSession"]:
                chosen = app_info
            else:
                cli_info = _collect_host_candidates("cli", c_ddir, c_ann, c_brain, c_pres, now, scan_cli, cli_pids=cli_pids)
                chosen = cli_info if cli_info["liveLockedCount"] > 0 else app_info
        else:
            app_info = _collect_host_candidates("app", app_ddir, app_ann, app_brain, None, now, scan_app)
            cli_info = _collect_host_candidates("cli", c_ddir, c_ann, c_brain, c_pres, now, scan_cli, cli_pids=cli_pids)
            chosen = _choose_dual_host("auto", app_info, cli_info, now, preferred_host=preferred_host)
    else:
        single_kind = "cli" if is_cli_data_dir(ddir) else "app"
        single_home = derive_antigravity_home(ddir)
        single_brain = single_home / "brain"
        scan_single = (annotations_dir is not None) or is_default_host_data_dir(ddir)
        chosen = _collect_host_candidates(
            single_kind,
            ddir,
            ann_dir,
            single_brain,
            None,
            now,
            scan_single,
            cli_pids=cli_pids,
        )

    active_source = str(chosen["hostKind"])
    cache_dir = chosen["ddir"]
    active_ann_dir = chosen["annDir"]
    active_brain_dir = chosen["brainDir"]
    active_conv_id = str(chosen["activeConvId"])
    active_raw = chosen["activeRaw"]
    ann_map = chosen["annMap"]
    raw_state_file = chosen["rawStateFile"]

    hook_state = _compute_hook_state_from_record(active_raw, now, lang=lang)
    raw_subs_for_cache = raw_state_file.get("subagents") if isinstance(raw_state_file.get("subagents"), dict) else None
    active_tp: Path | None
    active_tp_st: os.stat_result | None = None
    if chosen.get("activeTpResolved") and _find_latest_transcript is _DEFAULT_FIND_LATEST_TRANSCRIPT:
        tp_s = chosen.get("activeTpStr")
        active_tp = Path(tp_s) if tp_s else None
        active_tp_st = chosen.get("activeTpSt")
    else:
        active_tp = _find_latest_transcript(
            hook_state.get("transcriptPath", ""),
            hook_state.get("conversationId", ""),
            brain_dir=active_brain_dir,
        )
        if active_tp is not None:
            try:
                active_tp_st = os.stat(str(active_tp))
            except OSError:
                active_tp_st = None
    active_uni: dict[str, Any] | None = None
    if active_tp is not None and active_tp_st is not None:
        active_uni = _sync_unified_transcript(active_tp, st=active_tp_st)

    context = read_context_metrics(
        hook_state,
        config,
        brain_dir=active_brain_dir,
        raw_subagents=raw_subs_for_cache,
        pre_tp=active_tp,
        pre_st=active_tp_st,
        pre_uni=active_uni,
    )

    # Reconcile stale active state against ground-truth transcript.jsonl:
    # If the very last transcript entry is a final PLANNER_RESPONSE with zero tool calls
    # written after the last hook (e.g. Stop hook was skipped/missed), settle accurately to idle.
    if (
        hook_state["effectiveState"] in ACTIVE_STATES
        and hook_state["effectiveState"] not in {"bg_tasks", "compacting", "error", "handoff_commander", "handoff_executor"}
        and context.get("latestEntryType") == "PLANNER_RESPONSE"
        and context.get("latestPlannerHasTools") is False
        and float(context.get("latestEntryAt") or 0.0) >= (hook_state["updatedAt"] - 1.5)
        and hook_state["ageSeconds"] > 4.0
    ):
        if hook_state["ageSeconds"] > 120.0:
            hook_state["effectiveState"] = "sleepy"
            hook_state["bubble"] = bubbles_map["sleepy"]
            hook_state["settleState"] = ""
            hook_state["settleAfterSeconds"] = 0.0
        else:
            hook_state["effectiveState"] = "idle"
            hook_state["bubble"] = bubbles_map["idle"]
            hook_state["settleState"] = "sleepy"
            hook_state["settleAfterSeconds"] = round(max(1.0, 120.0 - hook_state["ageSeconds"]), 2)

    # Reverse reconciliation for hookless synthesized entries (e.g. 7th+ session outside state.json window):
    # restore real thinking/working state from a recently updated transcript tail.
    entry_type = str(context.get("latestEntryType") or "")
    entry_ts = float(context.get("latestEntryAt") or 0.0) or float(hook_state.get("updatedAt") or 0.0)
    if (
        hook_state["event"] == ""
        and hook_state["effectiveState"] in {"idle", "sleepy"}
        and entry_ts > 0.0
        and 0.0 <= (now - entry_ts) <= 180.0
    ):
        if entry_type == "USER_INPUT":
            hook_state["effectiveState"] = "thinking"
            hook_state["actionLabel"] = "思考中" if is_zh else "Thinking"
            hook_state["bubble"] = bubbles_map["thinking"]
            hook_state["settleState"] = ""
            hook_state["settleAfterSeconds"] = 0.0
        elif entry_type == "PLANNER_RESPONSE" and context.get("latestPlannerHasTools") is True:
            hook_state["effectiveState"] = "working"
            hook_state["actionLabel"] = "处理中" if is_zh else "Working"
            hook_state["bubble"] = bubbles_map["working"]
            hook_state["settleState"] = ""
            hook_state["settleAfterSeconds"] = 0.0

    # Derive live bg tasks, explicit Model Selection, Orchestrator phase, goal mode & subagents
    # directly from the single incremental unified transcript projection (0 redundant file scans / disk writes).
    if active_uni is not None:
        raw_bg_vals = active_uni["bg_active"].values()
        tp_bg_tasks = _prune_expired_bg_tasks(
            sorted(raw_bg_vals, key=lambda x: float(x.get("createdAt") or 0.0)) if raw_bg_vals else [],
            now,
        )
        selected_model = str(active_uni["selected_model"] or "")
        selected_step = int(active_uni["selected_step"])
        plan_mode_marker: bool | None = active_uni["plan_mode"]
        has_any_plan_sys = bool(active_uni["has_any_plan_sys"])
        latest_planner_step = int(active_uni["phase_latest_planner_step"])
        has_planner_after_phase = bool(active_uni["has_planner_after_phase"])
        phase_planner_model = str(active_uni["phase_planner_model"] or "")
        goal_mode_active = bool(active_uni["goal_active"])
        raw_sub_vals = active_uni["sub_active"].values()
        tp_subs = sorted(raw_sub_vals, key=lambda x: float(x.get("startedAt") or 0.0)) if raw_sub_vals else []
    else:
        tp_bg_tasks = []
        selected_model = ""
        selected_step = -1
        plan_mode_marker = None
        has_any_plan_sys = False
        latest_planner_step = -1
        has_planner_after_phase = False
        phase_planner_model = ""
        goal_mode_active = False
        tp_subs = []

    bg_tasks = _merge_bg_tasks(tp_bg_tasks, active_raw, now)
    if bg_tasks:
        newest_bg_created = max((float(t.get("createdAt") or 0.0) for t in bg_tasks), default=0.0)
        last_activity_ts = max(
            float(hook_state.get("updatedAt") or 0.0),
            float(context.get("latestEntryAt") or 0.0),
            newest_bg_created,
        )
        turn_concluded = (
            hook_state.get("event") == "Stop"
            or (
                context.get("latestEntryType") == "PLANNER_RESPONSE"
                and context.get("latestPlannerHasTools") is False
            )
        )
        if turn_concluded and last_activity_ts > 0.0 and (now - last_activity_ts) > STALE_COMPLETED_BG_SECONDS:
            bg_tasks = []
    bg_task_count = len(bg_tasks)
    bg_finite_count = sum(1 for t in bg_tasks if not t.get("isDaemon"))

    active_ann = ann_map.get(active_conv_id)
    ann_pe, ann_title = (
        (active_ann[0], active_ann[1])
        if active_ann is not None
        else _read_annotation_with_mtime(active_conv_id, annotations_dir=active_ann_dir)[:2]
    )

    # Detect live compaction (NEVER replay compaction AFTER compaction has already finished and moved to next step!)
    compact_cache_path = cache_dir / COMPACT_CACHE_NAME
    compact_cache_ro = load_json_cached(compact_cache_path)
    compact_cache_out: dict[str, Any] | None = None
    cp_step = int(context.get("checkpointStep") or 0)
    cp_status = str(context.get("checkpointStatus") or "").upper()
    has_after = bool(context.get("hasStepAfterCheckpoint"))
    compact_age = context.get("compactAgeSeconds")
    compacted_at = float(context.get("compactedAt") or 0.0)
    compact_seen_at = 0.0
    if active_conv_id and cp_step > 0:
        prev_cp = compact_cache_ro.get(active_conv_id) if isinstance(compact_cache_ro.get(active_conv_id), dict) else None
        prev_step = int(prev_cp.get("step") or 0) if prev_cp else 0
        if prev_cp is None:
            if (cp_status == "RUNNING" and not has_after) or (not has_after and isinstance(compact_age, (int, float)) and 0.0 <= compact_age <= 30.0):
                compact_seen_at = now
            else:
                compact_seen_at = compacted_at or 0.0
            compact_cache_out = dict(compact_cache_ro)
            compact_cache_out[active_conv_id] = {"step": cp_step, "seenAt": round(compact_seen_at, 3)}
        elif cp_step > prev_step:
            compact_seen_at = now if not has_after else 0.0
            compact_cache_out = dict(compact_cache_ro)
            compact_cache_out[active_conv_id] = {"step": cp_step, "seenAt": round(compact_seen_at, 3)}
        else:
            compact_seen_at = float(prev_cp.get("seenAt") or 0.0)
    elif cp_step > 0 and not has_after and isinstance(compact_age, (int, float)) and 0.0 <= compact_age <= 10.0:
        compact_seen_at = compacted_at or now

    seen_age = (now - compact_seen_at) if compact_seen_at > 0 else None
    is_live_cp = cp_status == "RUNNING" and not has_after
    # Only show brief post-checkpoint beat (<= 3.2s) if NO next step has started yet
    is_just_landed_cp = (not has_after) and isinstance(seen_age, (int, float)) and 0.0 <= seen_age <= 3.2
    if (is_live_cp or is_just_landed_cp) and hook_state["effectiveState"] != "error":
        prev_eff = hook_state["effectiveState"]
        hook_state["effectiveState"] = "compacting"
        hook_state["actionLabel"] = "压缩上下文" if is_zh else "Compacting"
        hook_state["bubble"] = bubbles_map["compacting"]
        if is_live_cp:
            hook_state["settleState"] = ""
            hook_state["settleAfterSeconds"] = 0.0
        else:
            fallback_settle = (
                prev_eff
                if prev_eff not in {"compacting", ""}
                else ("thinking" if hook_state["rawState"] in {"thinking", "compacting"} else ("bg_tasks" if bg_finite_count > 0 else "idle"))
            )
            hook_state["settleState"] = fallback_settle
            hook_state["settleAfterSeconds"] = round(max(0.5, 3.2 - (seen_age or 0.0)), 2)

    if goal_mode_active and hook_state["effectiveState"] in {"idle", "sleepy"}:
        hook_state["effectiveState"] = "goal"
        hook_state["actionLabel"] = "目标推进中" if is_zh else "Goal Mode"
        hook_state["bubble"] = bubbles_map["goal"]
        hook_state["settleState"] = ""
        hook_state["settleAfterSeconds"] = 0.0

    # Elevate or keep active Background Task Conductor state when real background tasks are running
    if bg_task_count > 0:
        if hook_state["effectiveState"] == "bg_tasks":
            hook_state["actionLabel"] = f"后台 ×{bg_task_count}" if is_zh else f"BG ×{bg_task_count}"
            hook_state["bubble"] = f"{bg_task_count} 个后台任务运行中 ⚙️" if is_zh else f"{bg_task_count} background task(s) running ⚙️"
        elif hook_state["effectiveState"] in {"idle", "sleepy"} or (
            hook_state["effectiveState"] == "celebrate" and bg_finite_count > 0
        ):
            if bg_finite_count > 0:
                hook_state["effectiveState"] = "bg_tasks"
                hook_state["actionLabel"] = f"后台 ×{bg_task_count}" if is_zh else f"BG ×{bg_task_count}"
                hook_state["bubble"] = f"{bg_task_count} 个后台任务运行中 ⚙️" if is_zh else f"{bg_task_count} background task(s) running ⚙️"
                hook_state["settleState"] = ""
                hook_state["settleAfterSeconds"] = 0.0
            elif hook_state["ageSeconds"] <= 120.0:
                hook_state["effectiveState"] = "bg_tasks"
                hook_state["actionLabel"] = f"常驻 ×{bg_task_count}" if is_zh else f"Daemon ×{bg_task_count}"
                hook_state["bubble"] = f"{bg_task_count} 个常驻服务运行中 ⚙️" if is_zh else f"{bg_task_count} daemon service(s) running ⚙️"
                hook_state["settleState"] = "sleepy"
                hook_state["settleAfterSeconds"] = round(max(1.0, 120.0 - hook_state["ageSeconds"]), 2)
        elif hook_state["effectiveState"] == "celebrate" and hook_state["settleState"] == "idle":
            hook_state["settleState"] = "bg_tasks"

    active_model = _pick_display_model(
        selected_model,
        hook_state.get("modelName", ""),
        context.get("model", ""),
        selected_step=selected_step,
        latest_planner_step=latest_planner_step,
        hook_event=hook_state.get("event", ""),
    )
    orch_info = _resolve_orchestrator_info(
        ann_pe=ann_pe,
        has_any_plan_sys=has_any_plan_sys,
        plan_mode_marker=plan_mode_marker,
        entry=active_raw,
        hook_event=hook_state.get("event", ""),
        hook_tool=hook_state.get("toolName", ""),
        selected_model=selected_model,
        hook_model=hook_state.get("modelName", ""),
        active_model=active_model,
        lang=lang,
        has_planner_after_phase=has_planner_after_phase,
        phase_planner_model=phase_planner_model,
    )
    if orch_info.get("modelPending") and hook_state["ageSeconds"] > 10.0:
        orch_info["modelPending"] = False
    if orch_info["enabled"]:
        role_model = orch_info["plannerModel"] if orch_info["role"] == "commander" else orch_info["executorModel"]
        is_outgoing_handoff = (
            (
                hook_state.get("event") in {"PostToolUse", "PostInvocation"}
                and hook_state.get("rawState") in {"handoff_executor", "handoff_commander"}
            )
            or (
                hook_state.get("event") == "PostToolUse"
                and hook_state.get("toolName") in {"exit_plan_mode", "enter_plan_mode"}
            )
        )
        entry_role_model = str(
            (active_raw.get("plannerModel") if orch_info["role"] == "commander" else active_raw.get("executorModel"))
            or ""
        )
        tp_role_fresher = bool(phase_planner_model) and not entry_role_model and role_model == phase_planner_model
        if _is_valid_concrete_model(role_model) and (
            not _is_valid_concrete_model(active_model)
            or is_outgoing_handoff
            or tp_role_fresher
        ):
            active_model = role_model
    ctx_model = str(context.get("model") or "")
    quota_model = ctx_model if ctx_model and _model_group_type(ctx_model) == _model_group_type(active_model) else active_model
    active_persona_id = _resolve_persona_id(active_model)
    quota = read_quota_metrics(store_dir, quota_model, config, now, force_refresh=force_refresh_quota, lang=lang)
    mood, alerts, alert_bubble = compute_alerts(hook_state["effectiveState"], context, quota, lang=lang)
    theme_info = read_antigravity_theme()

    bubble = bubbles_map.get(hook_state["effectiveState"], hook_state["bubble"])
    if alert_bubble and mood == "quota_warn":
        bubble = alert_bubble

    # Collect 1:1 ground-truth concurrent subagents (parent transcript + child transcript model + hook reconciliation)
    raw_subs = raw_state_file.get("subagents")
    raw_subs_dict: dict[str, Any] = raw_subs if isinstance(raw_subs, dict) else {}

    merged_subs: dict[str, dict[str, Any]] = {}
    for item in tp_subs:
        sid = str(item.get("conversationId") or "")
        if not sid:
            continue
        hook_ent = raw_subs_dict.get(sid) if isinstance(raw_subs_dict.get(sid), dict) else {}
        s_started = float(item.get("startedAt") or 0.0)
        if hook_ent.get("active") is False and float(hook_ent.get("endedAt") or 0.0) >= s_started:
            continue
        merged_item = dict(item)
        hook_m = str(hook_ent.get("modelName") or "").strip()
        if hook_m:
            merged_item["hookModel"] = hook_m
        merged_subs[sid] = merged_item

    for sid, hook_ent in raw_subs_dict.items():
        if not (sid and isinstance(hook_ent, dict) and hook_ent.get("active") is True):
            continue
        s_root = str(hook_ent.get("rootConversationId") or "")
        if active_conv_id and s_root and s_root != active_conv_id:
            continue
        started = float(hook_ent.get("startedAt") or 0.0)
        if sid not in merged_subs and 0.0 <= (now - started) <= 5.0:
            merged_subs[sid] = {
                "conversationId": str(sid),
                "typeName": str(hook_ent.get("typeName") or ""),
                "role": str(hook_ent.get("role") or ""),
                "modelArg": str(hook_ent.get("modelArg") or ""),
                "hookModel": str(hook_ent.get("modelName") or ""),
                "startedAt": started,
                "updatedAt": float(hook_ent.get("updatedAt") or started),
            }

    sub_candidates: list[dict[str, Any]] = []
    for sid, sentry in merged_subs.items():
        s_type = str(sentry.get("typeName") or "")
        s_role = str(sentry.get("role") or "")
        s_marg = str(sentry.get("modelArg") or "")
        s_hmod = str(sentry.get("hookModel") or "")
        s_model, s_state, s_label, child_mtime, _ = _inspect_child_subagent(
            sid, s_type, s_marg, active_model, _CHILD_SUBAGENT_MEM_CACHE, lang=lang, brain_dir=active_brain_dir, hook_model=s_hmod
        )
        s_upd = max(float(sentry.get("updatedAt") or 0.0), child_mtime)
        age = max(0.0, now - s_upd) if s_upd > 0 else 0.0
        if s_upd > 0 and age > 600.0:
            continue
        short_label = (s_role[:8] if s_role else s_label) if s_label in ("工作中", "Working") else s_label
        sub_candidates.append(
            {
                "conversationId": str(sid),
                "shortId": str(sid)[:4],
                "personaId": _resolve_persona_id(s_model),
                "state": s_state,
                "actionLabel": short_label,
                "model": s_model,
                "modelShort": _short_model_name(s_model),
                "startedAt": float(sentry.get("startedAt") or s_upd),
                "ttlRemainingSeconds": round(max(5.0, 600.0 - age), 1),
            }
        )

    sub_candidates.sort(key=lambda x: x["startedAt"])
    newest_sub_started = max((float(x["startedAt"]) for x in sub_candidates), default=0.0)
    if (
        newest_sub_started > 0.0
        and 0.0 <= (now - newest_sub_started) <= 3.0
        and hook_state["effectiveState"] in {"thinking", "working", "exploring", "idle", "celebrate"}
    ):
        hook_state["effectiveState"] = "summoning"
        hook_state["actionLabel"] = "召唤分身" if is_zh else "Summoning"
        bubble = bubbles_map["summoning"]
        mood = "summoning"
        hook_state["settleState"] = "working"
        hook_state["settleAfterSeconds"] = round(max(0.3, 3.0 - (now - newest_sub_started)), 2)
    elif sub_candidates and hook_state["effectiveState"] == "celebrate":
        hook_state["effectiveState"] = "working"
        hook_state["actionLabel"] = f"分身 ×{len(sub_candidates)}" if is_zh else f"Clones ×{len(sub_candidates)}"
        bubble = bubbles_map["working"]
        mood = "working"
        hook_state["settleState"] = ""
        hook_state["settleAfterSeconds"] = 0.0

    active_subagents = sub_candidates[:8]
    for item in active_subagents:
        item.pop("startedAt", None)

    title_cache_path = cache_dir / "session_titles.json"
    title_cache_ro = load_json_cached(title_cache_path)
    has_ls_addr = bool((os.environ.get("ANTIGRAVITY_LS_ADDRESS") or "").strip())
    title_cache_work = dict(title_cache_ro) if has_ls_addr else title_cache_ro
    title_cache_dirty = False

    active_title = ""
    if active_conv_id:
        active_title, title_cache_dirty = _resolve_session_title(
            active_conv_id, active_raw, active_tp, title_cache_work, now, ann_title=ann_title
        )

    if title_cache_dirty:
        if len(title_cache_work) > 256:
            ordered = sorted(
                title_cache_work.items(),
                key=lambda kv: float(kv[1].get("fetchedAt") or 0.0) if isinstance(kv[1], dict) else 0.0,
                reverse=True,
            )[:256]
            title_cache_work = dict(ordered)
        atomic_write_json(title_cache_path, title_cache_work)
    if compact_cache_out is not None:
        if len(compact_cache_out) > 256:
            ordered_cp = sorted(
                compact_cache_out.items(),
                key=lambda kv: float(kv[1].get("seenAt") or 0.0) if isinstance(kv[1], dict) else 0.0,
                reverse=True,
            )[:256]
            compact_cache_out = dict(ordered_cp)
        atomic_write_json(compact_cache_path, compact_cache_out)

    festival_info = resolve_festival_state(proot, profile, config, orchestrator_role=orch_info["role"])
    if hook_state["effectiveState"] == "greet" and festival_info["activeFestival"] != "normal":
        bubble = festival_info["meta"]["greet"]

    return {
        "state": hook_state["rawState"],
        "effectiveState": hook_state["effectiveState"],
        "mood": mood,
        "bubble": bubble,
        "actionLabel": hook_state["actionLabel"],
        "event": hook_state["event"],
        "toolName": hook_state["toolName"],
        "modelName": active_model,
        "modelShort": _format_display_model_short(active_model, orch_info["role"], lang=lang),
        "orchestrator": orch_info,
        "personaId": active_persona_id,
        "persona": PERSONAS_I18N[lang][active_persona_id],
        "activeConversationId": active_conv_id,
        "activeSessionTitle": active_title,
        "activeSource": active_source,
        "subagents": active_subagents,
        "subagentCount": len(sub_candidates),
        "bgTasks": bg_tasks,
        "bgTaskCount": bg_task_count,
        "goalMode": {"active": goal_mode_active},
        "updatedAt": hook_state["updatedAt"],
        "serverNow": round(now, 3),
        "ageSeconds": hook_state["ageSeconds"],
        "settleState": hook_state["settleState"],
        "settleAfterSeconds": hook_state["settleAfterSeconds"],
        "toolCount": hook_state["toolCount"],
        "history": hook_state["history"],
        "profile": profile,
        "context": context,
        "quota": quota,
        "alerts": alerts,
        "theme": theme_info,
        "festival": festival_info,
        "petManifest": read_pet_manifest(proot),
        "previewState": preview_state,
    }


def handle_serve_request(ddir: Path, req: dict[str, Any]) -> dict[str, Any]:
    """Handle one persistent NDJSON request and return the resulting snapshot."""
    cmd = str(req.get("cmd") or "snapshot").strip().lower()
    force_refresh = False
    if cmd == "snapshot":
        force_refresh = bool(req.get("refresh"))
    elif cmd == "set_bubble":
        set_show_bubble(ddir, bool(req.get("value")))
    elif cmd == "set_always_on_top":
        set_always_on_top(ddir, bool(req.get("value")))
    elif cmd == "set_outfit":
        set_outfit_mode(ddir, str(req.get("value") or "auto"))
    elif cmd == "set_lang":
        set_lang(ddir, str(req.get("value") or "en"))
    elif cmd == "interact":
        record_interaction(ddir, str(req.get("value") or "pat"))
    else:
        raise ValueError(f"unknown cmd: {cmd}")
    raw_host = req.get("host")
    host_focus = str(raw_host).strip().lower() if isinstance(raw_host, str) and raw_host.strip() else None
    raw_last = req.get("lastHost")
    last_host = str(raw_last).strip().lower() if isinstance(raw_last, str) and raw_last.strip() else None
    preferred_host = last_host if last_host in {"app", "cli"} else None
    raw_pids = req.get("cliPids")
    cli_pids = (
        [int(p) for p in raw_pids if isinstance(p, (int, float)) and int(p) > 0]
        if isinstance(raw_pids, list)
        else None
    )
    return build_snapshot(
        data_dir=ddir,
        force_refresh_quota=force_refresh,
        host_focus=host_focus,
        cli_pids=cli_pids,
        preferred_host=preferred_host,
    )


def serve_ndjson_loop(ddir: Path) -> None:
    """Long-lived NDJSON stdin/stdout telemetry worker to avoid repeated Python cold-starts."""
    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
            if not isinstance(req, dict):
                raise ValueError("request must be a JSON object")
            if str(req.get("cmd") or "").strip().lower() == "quit":
                sys.stdout.write('{"ok":true,"quit":true}\n')
                sys.stdout.flush()
                break
            snap = handle_serve_request(ddir, req)
            sys.stdout.write(json.dumps(snap, ensure_ascii=False, separators=(",", ":")) + "\n")
            sys.stdout.flush()
        except Exception as exc:
            err = {"error": f"{type(exc).__name__}: {exc}"}
            sys.stdout.write(json.dumps(err, ensure_ascii=False, separators=(",", ":")) + "\n")
            sys.stdout.flush()


def main() -> None:
    parser = argparse.ArgumentParser(description="Hajimi Starlight real-data telemetry snapshot")
    parser.add_argument("--data-dir", dest="data_dir", default="")
    parser.add_argument("--serve", action="store_true", help="Run persistent NDJSON stdin/stdout worker loop")
    parser.add_argument("--refresh", action="store_true", help="Force refresh agy usage cache")
    parser.add_argument("--set-bubble", dest="set_bubble", choices=["true", "false"], default="", help="Persist overhead status bubble visibility")
    parser.add_argument("--set-always-on-top", dest="set_always_on_top", choices=["true", "false"], default="", help="Persist global always-on-top overlay mode")
    parser.add_argument("--set-outfit", dest="set_outfit", default="", help="Persist festival outfit mode (auto/normal/commander/christmas/spring/midautumn/halloween)")
    parser.add_argument("--set-lang", dest="set_lang", choices=["en", "zh"], default="", help="Persist UI language (en/zh)")
    parser.add_argument("--interact", dest="interact", default="", help="Record direct pet interaction (pet/pat/poke/tap/feed/play)")
    args = parser.parse_args()
    raw = (args.data_dir or os.environ.get("PLUGIN_DATA") or "").strip()
    ddir = Path(raw) if raw and "${" not in raw else DEFAULT_DATA_DIR
    if args.serve:
        serve_ndjson_loop(ddir)
        return
    if args.set_bubble:
        set_show_bubble(ddir, args.set_bubble == "true")
    if args.set_always_on_top:
        set_always_on_top(ddir, args.set_always_on_top == "true")
    if args.set_outfit:
        set_outfit_mode(ddir, args.set_outfit)
    if args.set_lang:
        set_lang(ddir, args.set_lang)
    if args.interact:
        record_interaction(ddir, args.interact)
    snap = build_snapshot(data_dir=ddir, force_refresh_quota=args.refresh)
    print(json.dumps(snap, ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    main()
