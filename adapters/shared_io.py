#!/usr/bin/env python3
"""Shared read-only Antigravity inspection and atomic JSON I/O utilities.

Kept strictly pure-stdlib so both `scripts/hook_state.py` (latency-critical
lifecycle hooks) and `adapters/telemetry.py` stay fast and consistent.
"""

from __future__ import annotations

import json
import os
import re
import urllib.request
from pathlib import Path
from typing import Any

DEFAULT_APP_HOME = Path.home() / ".gemini/antigravity"
DEFAULT_CLI_HOME = Path.home() / ".gemini/antigravity-cli"
DEFAULT_DATA_DIR = DEFAULT_APP_HOME / "plugin_data/hajimi-starlight"
DEFAULT_CLI_DATA_DIR = DEFAULT_CLI_HOME / "plugin_data/hajimi-starlight"
DEFAULT_ANNOTATIONS_DIR = DEFAULT_APP_HOME / "annotations"
DEFAULT_CLI_ANNOTATIONS_DIR = DEFAULT_CLI_HOME / "annotations"
DEFAULT_CLI_PRESENCE_DIR = DEFAULT_CLI_HOME / "presence"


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
    try:
        resolved = data_dir.resolve()
        return resolved in {DEFAULT_DATA_DIR.resolve(), DEFAULT_CLI_DATA_DIR.resolve()}
    except Exception:
        return False


def load_json(path: Path) -> dict[str, Any]:
    """Safely load a JSON object from disk, returning `{}` on missing/invalid input."""
    try:
        if path.is_file():
            data = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                return data
    except Exception:
        pass
    return {}


def atomic_write_json(path: Path, data: dict[str, Any]) -> None:
    """Atomically write compact UTF-8 JSON to disk using pid-scoped temp file + os.replace."""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(f".{path.name}.{os.getpid()}.tmp")
    try:
        tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        os.replace(tmp, path)
    except Exception:
        try:
            tmp.unlink(missing_ok=True)
        except Exception:
            pass
        raise


def is_subagent_transcript(tp: Path | None) -> bool:
    """Return True if a transcript.jsonl starts with a SYSTEM_MESSAGE / SYSTEM entry."""
    if not tp or not tp.is_file():
        return False
    try:
        with tp.open("rb") as f:
            first_line = f.readline(524288).decode("utf-8", errors="ignore").strip()
        if not first_line:
            return False
        obj = json.loads(first_line)
        return isinstance(obj, dict) and (obj.get("type") == "SYSTEM_MESSAGE" or obj.get("source") == "SYSTEM")
    except Exception:
        return False


def fetch_conversation_title_via_ls(conv_id: str, timeout: float = 0.35) -> str:
    """Best-effort title lookup from local Antigravity Language Server when env vars are set."""
    ls_addr = (os.environ.get("ANTIGRAVITY_LS_ADDRESS") or "").strip()
    csrf = (os.environ.get("ANTIGRAVITY_CSRF_TOKEN") or "").strip()
    if not conv_id or not ls_addr or not csrf:
        return ""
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


def read_annotation_with_mtime(
    conv_id: str, annotations_dir: Path | None = None
) -> tuple[bool | None, str, float, bool, int]:
    """Read-only lookup of `<annotations_dir>/<convId>.pbtxt` with file mtime_ns.

    Returns (is_plan_execute, title, last_user_view_time, is_archived, mtime_ns).
    """
    if not conv_id:
        return None, "", 0.0, False, 0
    ann_root = annotations_dir if annotations_dir is not None else DEFAULT_ANNOTATIONS_DIR
    ann_path = ann_root / f"{conv_id}.pbtxt"
    if not ann_path.is_file():
        return None, "", 0.0, False, 0
    try:
        st = ann_path.stat()
        mtime_ns = int(st.st_mtime_ns)
        txt = ann_path.read_text(encoding="utf-8", errors="ignore")
    except Exception:
        return None, "", 0.0, False, 0
    is_pe = bool(re.search(r"\bplan_execute\s*:\s*true\b", txt))
    title = ""
    m = re.search(r'title\s*:\s*"((?:[^"\\]|\\.)*)"', txt)
    if m:
        raw = m.group(1)
        try:
            title = json.loads(f'"{raw}"')
        except Exception:
            title = raw.replace('\\"', '"').replace("\\\\", "\\")
        title = " ".join(title.split())[:48]
    last_view = 0.0
    mv = re.search(
        r"last_user_view_time\s*:?\s*\{\s*seconds\s*:\s*(\d+)(?:\s+nanos\s*:\s*(\d+))?",
        txt,
    )
    if mv:
        last_view = float(mv.group(1)) + float(mv.group(2) or 0) * 1e-9
    is_archived = bool(re.search(r"\barchived\s*:\s*true\b", txt))
    return is_pe, title, last_view, is_archived, mtime_ns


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


def scan_recent_annotations(
    annotations_dir: Path | None = None, limit: int = 128
) -> list[tuple[str, bool | None, str, float, bool, int]]:
    """Return up to `limit` most recently modified annotation pbtxt entries."""
    ann_root = annotations_dir if annotations_dir is not None else DEFAULT_ANNOTATIONS_DIR
    if not ann_root.is_dir():
        return []
    entries: list[tuple[int, Path]] = []
    try:
        for p in ann_root.glob("*.pbtxt"):
            try:
                entries.append((int(p.stat().st_mtime_ns), p))
            except Exception:
                continue
    except Exception:
        return []
    entries.sort(key=lambda pair: pair[0], reverse=True)
    out: list[tuple[str, bool | None, str, float, bool, int]] = []
    for _, p in entries[: max(0, limit)]:
        is_pe, title, lv, is_archived, mtime_ns = read_annotation_with_mtime(
            p.stem, annotations_dir=ann_root
        )
        out.append((p.stem, is_pe, title, lv, is_archived, mtime_ns))
    return out


def read_annotation_metadata(
    conv_id: str, annotations_dir: Path | None = None
) -> tuple[bool | None, str]:
    """Read-only lookup of plan_execute flag and title from annotation pbtxt."""
    is_pe, title, _, _ = read_annotation_full(conv_id, annotations_dir=annotations_dir)
    return is_pe, title


def detect_transcript_phase_details(
    tp: Path | None, tail_bytes: int = 131072
) -> tuple[bool | None, bool, int, bool, str]:
    """Scan tail of transcript.jsonl for Plan-Execute phase marker, latest planner step & post-phase response.

    Returns (plan_mode_marker, has_any_plan_system_msg, latest_planner_step, has_planner_after_phase, phase_planner_model).
    """
    if not tp or not tp.is_file():
        return None, False, -1, False, ""
    try:
        size = tp.stat().st_size
        with tp.open("rb") as f:
            if size > tail_bytes:
                f.seek(size - tail_bytes)
            chunk = f.read().decode("utf-8", errors="ignore")
        lines = chunk.splitlines()
        if size > tail_bytes and lines:
            lines = lines[1:]
        plan_mode: bool | None = None
        has_any_plan_sys = False
        latest_planner_step = -1
        has_planner_after_phase = False
        phase_planner_model = ""
        for line in lines:
            if not (
                '"USER_INPUT"' in line
                or '"SYSTEM_MESSAGE"' in line
                or '"GENERIC"' in line
                or '"PLANNER_RESPONSE"' in line
            ):
                continue
            try:
                obj = json.loads(line)
            except Exception:
                continue
            if not isinstance(obj, dict):
                continue
            t = obj.get("type")
            c = str(obj.get("content") or "")
            if t == "USER_INPUT":
                plan_mode = True
                has_planner_after_phase = False
                phase_planner_model = ""
            elif t == "SYSTEM_MESSAGE":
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
                cs = c.rstrip()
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
        return (
            (plan_mode if has_any_plan_sys else None),
            has_any_plan_sys,
            latest_planner_step,
            has_planner_after_phase,
            phase_planner_model,
        )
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
