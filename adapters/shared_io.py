#!/usr/bin/env python3
"""Shared read-only Antigravity inspection and atomic JSON I/O utilities.

Kept strictly pure-stdlib so both `scripts/hook_state.py` (latency-critical
lifecycle hooks) and `adapters/telemetry.py` stay fast and consistent.
"""

from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Any

DEFAULT_APP_HOME = Path.home() / ".gemini/antigravity"
DEFAULT_CLI_HOME = Path.home() / ".gemini/antigravity-cli"
DEFAULT_DATA_DIR = DEFAULT_APP_HOME / "plugin_data/hajimi-starlight"
DEFAULT_CLI_DATA_DIR = DEFAULT_CLI_HOME / "plugin_data/hajimi-starlight"
DEFAULT_ANNOTATIONS_DIR = DEFAULT_APP_HOME / "annotations"
DEFAULT_CLI_ANNOTATIONS_DIR = DEFAULT_CLI_HOME / "annotations"
DEFAULT_CLI_PRESENCE_DIR = DEFAULT_CLI_HOME / "presence"

_ANN_PLAN_EXECUTE_RE = re.compile(r"\bplan_execute\s*:\s*true\b")
_ANN_TITLE_RE = re.compile(r'title\s*:\s*"([^"\\]*(?:\\.[^"\\]*)*)"')
_ANN_LAST_VIEW_RE = re.compile(
    r"last_user_view_time\s*:?\s*\{\s*seconds\s*:\s*(\d+)(?:\s+nanos\s*:\s*(\d+))?"
)
_ANN_ARCHIVED_RE = re.compile(r"\barchived\s*:\s*true\b")

_TMP_SEQ = 0
_RESOLVED_DEFAULT_HOST_DIRS: tuple[Path, Path] | None = None

_JSON_CACHE: dict[str, tuple[int, int, int, int, dict[str, Any]]] = {}
_JSON_CACHE_MAX = 256

_SUBAGENT_TRANSCRIPT_CACHE: dict[str, tuple[int, int, int, bool]] = {}
_SUBAGENT_TRANSCRIPT_CACHE_MAX = 512

_ANNOTATION_CACHE: dict[str, tuple[int, int, int, int, tuple[bool | None, str, float, bool, int]]] = {}
_ANNOTATION_CACHE_MAX = 1024

_TRANSCRIPT_PHASE_CACHE: dict[tuple[str, int], tuple[int, int, int, tuple[bool | None, bool, int, bool, str]]] = {}
_TRANSCRIPT_PHASE_CACHE_MAX = 128


def derive_antigravity_home(data_dir: Path) -> Path:
    """Derive ~/.gemini/antigravity or ~/.gemini/antigravity-cli from a plugin_data path."""
    if data_dir.parent.name == "plugin_data" and data_dir.parent.parent.name in {
        "antigravity",
        "antigravity-cli",
    }:
        return data_dir.parent.parent
    return DEFAULT_APP_HOME


def is_cli_data_dir(data_dir: Path) -> bool:
    """Return True if data_dir belongs to an antigravity-cli plugin_data tree."""
    return derive_antigravity_home(data_dir).name == "antigravity-cli"


def is_default_host_data_dir(data_dir: Path) -> bool:
    """Return True if data_dir resolves to the live App or CLI plugin_data directory."""
    global _RESOLVED_DEFAULT_HOST_DIRS
    try:
        if _RESOLVED_DEFAULT_HOST_DIRS is None:
            _RESOLVED_DEFAULT_HOST_DIRS = (DEFAULT_DATA_DIR.resolve(), DEFAULT_CLI_DATA_DIR.resolve())
        if data_dir == DEFAULT_DATA_DIR or data_dir == DEFAULT_CLI_DATA_DIR:
            return True
        resolved = data_dir.resolve()
        return resolved in _RESOLVED_DEFAULT_HOST_DIRS
    except Exception:
        return False


def load_json(path: Path) -> dict[str, Any]:
    """Safely load a JSON object from disk, returning `{}` on missing/invalid input."""
    try:
        with path.open("rb") as f:
            data = json.loads(f.read())
        if isinstance(data, dict):
            return data
    except Exception:
        pass
    return {}


def load_json_cached(path: Path) -> dict[str, Any]:
    """Stat-validated cached JSON loader returning a read-only dict (`{}` on missing/invalid)."""
    key = str(path)
    try:
        st = os.stat(key)
    except OSError:
        _JSON_CACHE.pop(key, None)
        return {}
    ino = int(getattr(st, "st_ino", 0) or 0)
    mtime_ns = int(st.st_mtime_ns)
    ctime_ns = int(st.st_ctime_ns)
    size = int(st.st_size)
    cached = _JSON_CACHE.get(key)
    if cached is not None and cached[0] == ino and cached[1] == mtime_ns and cached[2] == ctime_ns and cached[3] == size:
        return cached[4]
    try:
        with open(key, "rb") as f:
            data = json.loads(f.read())
        if not isinstance(data, dict):
            data = {}
    except Exception:
        data = {}
    if len(_JSON_CACHE) >= _JSON_CACHE_MAX and key not in _JSON_CACHE:
        _JSON_CACHE.pop(next(iter(_JSON_CACHE)), None)
    _JSON_CACHE[key] = (ino, mtime_ns, ctime_ns, size, data)
    return data


def atomic_write_json(path: Path, data: dict[str, Any]) -> None:
    """Atomically write compact UTF-8 JSON to disk using pid-scoped temp file + os.replace."""
    global _TMP_SEQ
    _TMP_SEQ += 1
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(f".{path.name}.{os.getpid()}.{_TMP_SEQ}.tmp")
    try:
        tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        os.replace(tmp, path)
        _JSON_CACHE.pop(str(path), None)
    except Exception:
        try:
            tmp.unlink(missing_ok=True)
        except Exception:
            pass
        raise


def is_subagent_transcript(tp: Path | str | None, *, st: os.stat_result | None = None) -> bool:
    """Return True if a transcript.jsonl starts with a SYSTEM_MESSAGE / SYSTEM entry."""
    if not tp:
        return False
    key = tp if isinstance(tp, str) else str(tp)
    if st is None:
        try:
            st = os.stat(key)
        except OSError:
            _SUBAGENT_TRANSCRIPT_CACHE.pop(key, None)
            return False
    ino = int(getattr(st, "st_ino", 0) or 0)
    size = int(st.st_size)
    mtime_ns = int(st.st_mtime_ns)
    if size <= 0:
        return False
    cached = _SUBAGENT_TRANSCRIPT_CACHE.get(key)
    if cached is not None and cached[0] == ino and cached[1] == size and cached[2] == mtime_ns:
        return cached[3]
    try:
        with open(key, "rb") as f:
            raw_line = f.readline(524288)
        raw_strip = raw_line.strip()
        if not raw_strip:
            res = False
        elif b"SYSTEM" not in raw_strip and b"\\u" not in raw_strip:
            res = False
        else:
            obj = json.loads(raw_strip.decode("utf-8", errors="ignore"))
            res = isinstance(obj, dict) and (obj.get("type") == "SYSTEM_MESSAGE" or obj.get("source") == "SYSTEM")
    except Exception:
        return False
    if len(_SUBAGENT_TRANSCRIPT_CACHE) >= _SUBAGENT_TRANSCRIPT_CACHE_MAX and key not in _SUBAGENT_TRANSCRIPT_CACHE:
        _SUBAGENT_TRANSCRIPT_CACHE.pop(next(iter(_SUBAGENT_TRANSCRIPT_CACHE)), None)
    _SUBAGENT_TRANSCRIPT_CACHE[key] = (ino, size, mtime_ns, res)
    return res


def fetch_conversation_title_via_ls(conv_id: str, timeout: float = 0.35) -> str:
    """Best-effort title lookup from local Antigravity Language Server when env vars are set."""
    ls_addr = (os.environ.get("ANTIGRAVITY_LS_ADDRESS") or "").strip()
    csrf = (os.environ.get("ANTIGRAVITY_CSRF_TOKEN") or "").strip()
    if not conv_id or not ls_addr or not csrf:
        return ""
    import urllib.request

    url = f"http://{ls_addr}/product.v1.ConversationService/GetConversation"
    body = json.dumps({"conversationId": conv_id}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=body,
        headers={
            "Content-Type": "application/json",
            "Connect-Protocol-Version": "1",
            "x-antigravity-csrf-token": csrf,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="ignore"))
        conv = data.get("conversation") if isinstance(data.get("conversation"), dict) else data
        raw = str((conv.get("annotations") or {}).get("title") or "").strip()
        if not raw:
            raw = str((conv.get("state") or {}).get("summary") or "").strip()
        return " ".join(raw.split())[:48]
    except Exception:
        return ""


def _read_annotation_from_stat(
    ann_path_str: str, st: os.stat_result
) -> tuple[bool | None, str, float, bool, int]:
    ino = int(getattr(st, "st_ino", 0) or 0)
    mtime_ns = int(st.st_mtime_ns)
    ctime_ns = int(st.st_ctime_ns)
    size = int(st.st_size)
    cached = _ANNOTATION_CACHE.get(ann_path_str)
    if (
        cached is not None
        and cached[0] == ino
        and cached[1] == mtime_ns
        and cached[2] == ctime_ns
        and cached[3] == size
    ):
        return cached[4]
    try:
        with open(ann_path_str, "rb") as f:
            txt = f.read().decode("utf-8", errors="ignore")
    except Exception:
        return None, "", 0.0, False, 0
    is_pe = bool(_ANN_PLAN_EXECUTE_RE.search(txt)) if "plan_execute" in txt else False
    title = ""
    if "title" in txt:
        m = _ANN_TITLE_RE.search(txt)
        if m:
            raw = m.group(1)
            if "\\" in raw:
                try:
                    title = json.loads(f'"{raw}"')
                except Exception:
                    title = raw.replace('\\"', '"').replace("\\\\", "\\")
            else:
                title = raw
            title = " ".join(title.split())[:48]
    last_view = 0.0
    if "last_user_view_time" in txt:
        mv = _ANN_LAST_VIEW_RE.search(txt)
        if mv:
            last_view = float(mv.group(1)) + float(mv.group(2) or 0) * 1e-9
    is_archived = bool(_ANN_ARCHIVED_RE.search(txt)) if "archived" in txt else False
    res = (is_pe, title, last_view, is_archived, mtime_ns)
    if len(_ANNOTATION_CACHE) >= _ANNOTATION_CACHE_MAX and ann_path_str not in _ANNOTATION_CACHE:
        _ANNOTATION_CACHE.pop(next(iter(_ANNOTATION_CACHE)), None)
    _ANNOTATION_CACHE[ann_path_str] = (ino, mtime_ns, ctime_ns, size, res)
    return res


def read_annotation_with_mtime(
    conv_id: str, annotations_dir: Path | None = None
) -> tuple[bool | None, str, float, bool, int]:
    """Read-only lookup of `<annotations_dir>/<convId>.pbtxt` with file mtime_ns.

    Returns (is_plan_execute, title, last_user_view_time, is_archived, mtime_ns).
    """
    if not conv_id:
        return None, "", 0.0, False, 0
    ann_root = annotations_dir if annotations_dir is not None else DEFAULT_ANNOTATIONS_DIR
    ann_root_str = ann_root if isinstance(ann_root, str) else str(ann_root)
    if ann_root_str in _ANN_INOTIFY_WATCHERS:
        fd = int(_INOTIFY_STATE.get("fd", -1))
        struct_mod = _INOTIFY_STATE.get("struct")
        if fd >= 0 and struct_mod is not None:
            _drain_inotify_events(fd, struct_mod)
            w = _ANN_INOTIFY_WATCHERS.get(ann_root_str)
            if w is not None and not w["needs_full"] and f"{conv_id}.pbtxt" not in w["dirty_names"]:
                hit = w["by_stem"].get(conv_id)
                if hit is not None:
                    return hit[1], hit[2], hit[3], hit[4], hit[5]
                return None, "", 0.0, False, 0
    ann_path_str = f"{ann_root_str}/{conv_id}.pbtxt"
    try:
        st = os.stat(ann_path_str)
    except OSError:
        _ANNOTATION_CACHE.pop(ann_path_str, None)
        return None, "", 0.0, False, 0
    return _read_annotation_from_stat(ann_path_str, st)


def read_annotation_full(
    conv_id: str, annotations_dir: Path | None = None
) -> tuple[bool | None, str, float, bool]:
    """Read-only lookup of ~/.gemini/antigravity/annotations/<convId>.pbtxt.

    Returns (is_plan_execute, title, last_user_view_time, is_archived).
    """
    is_pe, title, last_view, is_archived, _ = read_annotation_with_mtime(
        conv_id, annotations_dir=annotations_dir
    )
    return is_pe, title, last_view, is_archived


_INOTIFY_STATE: dict[str, Any] = {"init": False, "fd": -1, "libc": None, "struct": None}
_ANN_INOTIFY_WATCHERS: dict[str, dict[str, Any]] = {}
_ANN_WD_TO_DIR: dict[int, str] = {}
_ANN_WATCHERS_MAX = 16
_ANN_DIR_LIST_CACHE: dict[str, tuple[int, int, list[tuple[str, str]]]] = {}
_ANN_DIR_LIST_CACHE_MAX = 16

_IN_MODIFY = 0x00000002
_IN_ATTRIB = 0x00000004
_IN_CLOSE_WRITE = 0x00000008
_IN_MOVED_FROM = 0x00000040
_IN_MOVED_TO = 0x00000080
_IN_CREATE = 0x00000100
_IN_DELETE = 0x00000200
_IN_DELETE_SELF = 0x00000400
_IN_MOVE_SELF = 0x00000800
_IN_Q_OVERFLOW = 0x00004000
_IN_IGNORED = 0x00008000
_IN_WATCH_MASK = (
    _IN_MODIFY
    | _IN_ATTRIB
    | _IN_CLOSE_WRITE
    | _IN_MOVED_FROM
    | _IN_MOVED_TO
    | _IN_CREATE
    | _IN_DELETE
    | _IN_DELETE_SELF
    | _IN_MOVE_SELF
)


def _close_inotify() -> None:
    fd = int(_INOTIFY_STATE.get("fd", -1))
    if fd >= 0:
        _INOTIFY_STATE["fd"] = -1
        _ANN_INOTIFY_WATCHERS.clear()
        _ANN_WD_TO_DIR.clear()
        try:
            os.close(fd)
        except OSError:
            pass


def _ensure_inotify() -> tuple[int, Any, Any] | None:
    if _INOTIFY_STATE["init"]:
        fd = int(_INOTIFY_STATE["fd"])
        if fd >= 0:
            return fd, _INOTIFY_STATE["libc"], _INOTIFY_STATE["struct"]
        return None
    _INOTIFY_STATE["init"] = True
    import sys

    if not sys.platform.startswith("linux"):
        return None
    try:
        import atexit
        import ctypes
        import struct

        libc = ctypes.CDLL("libc.so.6", use_errno=True)
        libc.inotify_init1.argtypes = [ctypes.c_int]
        libc.inotify_init1.restype = ctypes.c_int
        libc.inotify_add_watch.argtypes = [ctypes.c_int, ctypes.c_char_p, ctypes.c_uint32]
        libc.inotify_add_watch.restype = ctypes.c_int
        libc.inotify_rm_watch.argtypes = [ctypes.c_int, ctypes.c_int]
        libc.inotify_rm_watch.restype = ctypes.c_int
        # IN_NONBLOCK (0o4000) | IN_CLOEXEC (0o2000000)
        fd = int(libc.inotify_init1(0o4000 | 0o2000000))
        if fd < 0:
            return None
        _INOTIFY_STATE["fd"] = fd
        _INOTIFY_STATE["libc"] = libc
        _INOTIFY_STATE["struct"] = struct
        atexit.register(_close_inotify)
        return fd, libc, struct
    except Exception:
        return None


def _drain_inotify_events(fd: int, struct_mod: Any) -> None:
    unpack_from = struct_mod.unpack_from
    while True:
        try:
            buf = os.read(fd, 65536)
        except BlockingIOError:
            break
        except OSError:
            for w in _ANN_INOTIFY_WATCHERS.values():
                w["needs_full"] = True
            break
        if not buf:
            break
        off = 0
        blen = len(buf)
        while off + 16 <= blen:
            wd, mask, _cookie, name_len = unpack_from("iIII", buf, off)
            off += 16
            raw_name = buf[off : off + name_len]
            off += name_len
            if mask & _IN_Q_OVERFLOW:
                for w in _ANN_INOTIFY_WATCHERS.values():
                    w["needs_full"] = True
                continue
            dpath = _ANN_WD_TO_DIR.get(wd)
            if not dpath:
                continue
            w = _ANN_INOTIFY_WATCHERS.get(dpath)
            if w is None:
                continue
            if mask & (_IN_DELETE_SELF | _IN_MOVE_SELF | _IN_IGNORED):
                w["needs_full"] = True
                continue
            if raw_name:
                nul = raw_name.find(b"\x00")
                name_b = raw_name[:nul] if nul >= 0 else raw_name
                if name_b.endswith(b".pbtxt"):
                    try:
                        w["dirty_names"].add(os.fsdecode(name_b))
                    except Exception:
                        w["needs_full"] = True


def _evict_ann_watcher(fd: int, libc: Any, dpath: str) -> None:
    old = _ANN_INOTIFY_WATCHERS.pop(dpath, None)
    if old is not None:
        old_wd = int(old.get("wd", -1))
        _ANN_WD_TO_DIR.pop(old_wd, None)
        if old_wd >= 0:
            try:
                libc.inotify_rm_watch(fd, old_wd)
            except Exception:
                pass


def scan_recent_annotations(
    annotations_dir: Path | None = None, limit: int = 128
) -> list[tuple[str, bool | None, str, float, bool, int]]:
    """Return up to `limit` most recently modified annotation pbtxt entries."""
    if limit <= 0:
        return []
    ann_root = annotations_dir if annotations_dir is not None else DEFAULT_ANNOTATIONS_DIR
    ann_root_str = ann_root if isinstance(ann_root, str) else str(ann_root)
    try:
        dir_st = os.stat(ann_root_str)
    except OSError:
        return []
    dir_ino = int(getattr(dir_st, "st_ino", 0) or 0)
    dir_mtime_ns = int(dir_st.st_mtime_ns)

    # Fast incremental kernel-synchronous path on Linux via inotify
    ino_ctx = _ensure_inotify()
    if ino_ctx is not None:
        fd, libc, struct_mod = ino_ctx
        _drain_inotify_events(fd, struct_mod)
        w = _ANN_INOTIFY_WATCHERS.get(ann_root_str)
        if w is not None and w["ino"] == dir_ino and not w["needs_full"]:
            dirty: set[str] = w["dirty_names"]
            if not dirty:
                return w["sorted_out"][:limit]
            by_stem: dict[str, tuple[str, bool | None, str, float, bool, int]] = w["by_stem"]
            for fname in dirty:
                stem = fname[:-6]
                fpath = os.path.join(ann_root_str, fname)
                try:
                    st = os.stat(fpath)
                except OSError:
                    by_stem.pop(stem, None)
                    _ANNOTATION_CACHE.pop(fpath, None)
                    continue
                is_pe, title, lv, is_archived, mtime_ns = _read_annotation_from_stat(fpath, st)
                by_stem[stem] = (stem, is_pe, title, lv, is_archived, mtime_ns)
            dirty.clear()
            sorted_out = sorted(by_stem.values(), key=lambda item: item[5], reverse=True)
            w["sorted_out"] = sorted_out
            return sorted_out[:limit]

        # Cold start or invalidated watch: attach watch BEFORE scandir so no concurrent edit is missed
        _evict_ann_watcher(fd, libc, ann_root_str)
        while len(_ANN_INOTIFY_WATCHERS) >= _ANN_WATCHERS_MAX:
            oldest = next(iter(_ANN_INOTIFY_WATCHERS))
            _evict_ann_watcher(fd, libc, oldest)
        wd = int(libc.inotify_add_watch(fd, os.fsencode(ann_root_str), _IN_WATCH_MASK))
        _drain_inotify_events(fd, struct_mod)
        by_stem = {}
        try:
            with os.scandir(ann_root_str) as it:
                for entry in it:
                    name = entry.name
                    if not name.endswith(".pbtxt"):
                        continue
                    try:
                        st = entry.stat()
                    except OSError:
                        continue
                    stem = name[:-6]
                    is_pe, title, lv, is_archived, mtime_ns = _read_annotation_from_stat(entry.path, st)
                    by_stem[stem] = (stem, is_pe, title, lv, is_archived, mtime_ns)
        except OSError:
            if wd >= 0:
                try:
                    libc.inotify_rm_watch(fd, wd)
                except Exception:
                    pass
            return []
        sorted_out = sorted(by_stem.values(), key=lambda item: item[5], reverse=True)
        if wd >= 0:
            _ANN_INOTIFY_WATCHERS[ann_root_str] = {
                "wd": wd,
                "ino": dir_ino,
                "by_stem": by_stem,
                "sorted_out": sorted_out,
                "dirty_names": set(),
                "needs_full": False,
            }
            _ANN_WD_TO_DIR[wd] = ann_root_str
        return sorted_out[:limit]

    # Cross-platform fallback (macOS / BSD / Windows): cache directory listing by (ino, mtime_ns)
    entries: list[tuple[int, str, str, os.stat_result]] = []
    cached_list = _ANN_DIR_LIST_CACHE.get(ann_root_str)
    if cached_list is not None and cached_list[0] == dir_ino and cached_list[1] == dir_mtime_ns:
        for stem, fpath in cached_list[2]:
            try:
                st = os.stat(fpath)
                entries.append((int(st.st_mtime_ns), stem, fpath, st))
            except OSError:
                continue
    else:
        file_list: list[tuple[str, str]] = []
        try:
            with os.scandir(ann_root_str) as it:
                for entry in it:
                    name = entry.name
                    if not name.endswith(".pbtxt"):
                        continue
                    stem = name[:-6]
                    fpath = entry.path
                    file_list.append((stem, fpath))
                    try:
                        st = entry.stat()
                        entries.append((int(st.st_mtime_ns), stem, fpath, st))
                    except OSError:
                        continue
        except OSError:
            return []
        if len(_ANN_DIR_LIST_CACHE) >= _ANN_DIR_LIST_CACHE_MAX and ann_root_str not in _ANN_DIR_LIST_CACHE:
            _ANN_DIR_LIST_CACHE.pop(next(iter(_ANN_DIR_LIST_CACHE)), None)
        _ANN_DIR_LIST_CACHE[ann_root_str] = (dir_ino, dir_mtime_ns, file_list)

    if not entries:
        return []
    if len(entries) > limit:
        import heapq

        top = heapq.nlargest(limit, entries, key=lambda item: item[0])
    else:
        entries.sort(key=lambda item: item[0], reverse=True)
        top = entries
    out: list[tuple[str, bool | None, str, float, bool, int]] = []
    for _, stem, path_str, st in top:
        is_pe, title, lv, is_archived, mtime_ns = _read_annotation_from_stat(path_str, st)
        out.append((stem, is_pe, title, lv, is_archived, mtime_ns))
    return out


def read_annotation_metadata(
    conv_id: str, annotations_dir: Path | None = None
) -> tuple[bool | None, str]:
    """Read-only lookup of plan_execute flag and title from annotation pbtxt."""
    is_pe, title, _, _ = read_annotation_full(conv_id, annotations_dir=annotations_dir)
    return is_pe, title


def detect_transcript_phase_details(
    tp: Path | None, tail_bytes: int = 131072, *, st: os.stat_result | None = None
) -> tuple[bool | None, bool, int, bool, str]:
    """Scan tail of transcript.jsonl for Plan-Execute phase marker, latest planner step & post-phase response.

    Returns (plan_mode_marker, has_any_plan_system_msg, latest_planner_step, has_planner_after_phase, phase_planner_model).
    """
    if not tp:
        return None, False, -1, False, ""
    key_str = str(tp)
    if st is None:
        try:
            st = os.stat(key_str)
        except OSError:
            return None, False, -1, False, ""
    ino = int(getattr(st, "st_ino", 0) or 0)
    size = int(st.st_size)
    mtime_ns = int(st.st_mtime_ns)
    ckey = (key_str, tail_bytes)
    cached = _TRANSCRIPT_PHASE_CACHE.get(ckey)
    if cached is not None and cached[0] == ino and cached[1] == size and cached[2] == mtime_ns:
        return cached[3]
    try:
        with open(key_str, "rb") as f:
            if size > tail_bytes:
                f.seek(size - tail_bytes)
            chunk = f.read()
        raw_lines = chunk.splitlines()
        if size > tail_bytes and raw_lines:
            raw_lines = raw_lines[1:]
        plan_mode: bool | None = None
        has_any_plan_sys = False
        latest_planner_step = -1
        has_planner_after_phase = False
        phase_planner_model = ""
        for raw_line in raw_lines:
            is_user = b'"USER_INPUT"' in raw_line
            is_planner = b'"PLANNER_RESPONSE"' in raw_line
            if not is_user and not is_planner:
                if b'"SYSTEM_MESSAGE"' in raw_line:
                    if (
                        b"Plan mode is " not in raw_line
                        and b"[plan review due]" not in raw_line
                        and b"\\u" not in raw_line
                    ):
                        continue
                elif b'"GENERIC"' in raw_line:
                    if b"Plan mode is " not in raw_line and b"\\u" not in raw_line:
                        continue
                else:
                    continue
            try:
                obj = json.loads(raw_line.decode("utf-8", errors="ignore"))
            except Exception:
                continue
            if not isinstance(obj, dict):
                continue
            t = obj.get("type")
            if t == "USER_INPUT":
                plan_mode = True
                has_planner_after_phase = False
                phase_planner_model = ""
            elif t == "SYSTEM_MESSAGE":
                c = str(obj.get("content") or "")
                if "Plan mode is on" in c or "Plan mode is off" in c:
                    has_any_plan_sys = True
                if "[plan review due]" in c or "Plan mode is off" in c:
                    plan_mode = False
                    has_planner_after_phase = False
                    phase_planner_model = ""
                elif "Plan mode is on" in c:
                    plan_mode = True
                    has_planner_after_phase = False
                    phase_planner_model = ""
            elif t == "GENERIC":
                cs = str(obj.get("content") or "").rstrip()
                if cs.endswith("Plan mode is off."):
                    has_any_plan_sys = True
                    plan_mode = False
                    has_planner_after_phase = False
                    phase_planner_model = ""
                elif cs.endswith("Plan mode is on."):
                    has_any_plan_sys = True
                    plan_mode = True
                    has_planner_after_phase = False
                    phase_planner_model = ""
            elif t == "PLANNER_RESPONSE":
                si = obj.get("step_index")
                if isinstance(si, int) and si > latest_planner_step:
                    latest_planner_step = si
                if has_any_plan_sys:
                    has_planner_after_phase = True
                    m = str(obj.get("model") or "").strip()
                    if m:
                        phase_planner_model = m
        res = (
            (plan_mode if has_any_plan_sys else None),
            has_any_plan_sys,
            latest_planner_step,
            has_planner_after_phase,
            phase_planner_model,
        )
        if len(_TRANSCRIPT_PHASE_CACHE) >= _TRANSCRIPT_PHASE_CACHE_MAX and ckey not in _TRANSCRIPT_PHASE_CACHE:
            _TRANSCRIPT_PHASE_CACHE.pop(next(iter(_TRANSCRIPT_PHASE_CACHE)), None)
        _TRANSCRIPT_PHASE_CACHE[ckey] = (ino, size, mtime_ns, res)
        return res
    except Exception:
        return None, False, -1, False, ""


def detect_transcript_phase(tp: Path | None, tail_bytes: int = 131072) -> tuple[bool | None, bool, int]:
    """Scan tail of transcript.jsonl for Plan-Execute phase marker & latest planner step.

    Returns (plan_mode_marker, has_any_plan_system_msg, latest_planner_step).
    """
    plan_mode, has_any_plan_sys, latest_planner_step, _, _ = detect_transcript_phase_details(
        tp, tail_bytes=tail_bytes
    )
    return plan_mode, has_any_plan_sys, latest_planner_step
