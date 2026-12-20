#!/usr/bin/env python3
"""Official Antigravity lifecycle hook listener for Hajimi Starlight.

Writes compact, sanitized Agent state transitions to $PLUGIN_DATA/state.json
without recording raw tool arguments, commands, or secrets.
"""

from __future__ import annotations

import fcntl
import json
import os
import re
import sys
import time
import urllib.request
from contextlib import contextmanager
from pathlib import Path

DEFAULT_DATA_DIR = Path.home() / ".gemini/antigravity/plugin_data/hajimi-starlight"

TOOL_LABELS = {
    "read_file": "Reading file",
    "read_terminal": "Reading terminal",
    "grep_search": "Searching code",
    "find_by_name": "Finding files",
    "list_dir": "Listing folder",
    "list_resources": "Listing resources",
    "read_resource": "Reading resource",
    "edit_file": "Editing code",
    "write_file": "Writing file",
    "run_command": "Running task",
    "generate_image": "Drawing art",
    "search_web": "Searching web",
    "invoke_subagent": "Summoning clone",
    "run_workflow": "Running workflow",
    "swarm": "Summoning clone",
    "search_marketplace": "Searching plugins",
    "enter_plan_mode": "Planning",
    "exit_plan_mode": "To Executor",
    "ask_question": "Waiting for you",
    "call_mcp_tool": "Calling tool",
    "manage_subagents": "Managing clones",
    "manage_task": "Managing tasks",
}

IGNORED_TOOLS = {"update_steps", "update_focus", "send_message"}
READING_TOOLS = {"read_file", "read_terminal", "grep_search", "find_by_name", "list_dir", "list_resources", "read_resource"}
CODING_TOOLS = {"edit_file", "write_file"}
THINKING_TOOLS = {"enter_plan_mode", "exit_plan_mode"}
EXPLORING_TOOLS = {"search_web", "search_marketplace"}
DRAWING_TOOLS = {"generate_image"}
SUMMON_TOOLS = {"invoke_subagent", "run_workflow", "swarm"}


def _is_drawing_tool(name: str) -> bool:
    low = (name or "").strip().lower()
    if name in DRAWING_TOOLS or low in DRAWING_TOOLS:
        return True
    return "image" in low and any(k in low for k in ("generate", "draw", "paint", "edit_image"))


def _read_annotation_plan_execute(conv_id: str) -> tuple[bool | None, str]:
    if not conv_id:
        return None, ""
    ann_path = Path.home() / f".gemini/antigravity/annotations/{conv_id}.pbtxt"
    if not ann_path.is_file():
        return None, ""
    try:
        txt = ann_path.read_text(encoding="utf-8", errors="ignore")
    except Exception:
        return None, ""
    is_pe = "plan_execute:true" in txt
    title = ""
    m = re.search(r'title:"((?:[^"\\]|\\.)*)"', txt)
    if m:
        raw = m.group(1)
        try:
            title = json.loads(f'"{raw}"')
        except Exception:
            title = raw.replace('\\"', '"').replace("\\\\", "\\")
        title = " ".join(title.split())[:48]
    return is_pe, title


def _scan_transcript_plan_mode(tp_str: str) -> bool | None:
    if not tp_str:
        return None
    tp = Path(tp_str).expanduser()
    if not tp.is_file():
        return None
    try:
        size = tp.stat().st_size
        with tp.open("rb") as f:
            if size > 65536:
                f.seek(size - 65536)
            chunk = f.read().decode("utf-8", errors="ignore")
        lines = chunk.splitlines()
        if size > 65536 and lines:
            lines = lines[1:]
        plan_mode: bool | None = None
        has_plan_marker = False
        for line in lines:
            if not ('"USER_INPUT"' in line or '"SYSTEM_MESSAGE"' in line or '"GENERIC"' in line):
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
            elif t == "SYSTEM_MESSAGE":
                if "[plan review due]" in c or "Plan mode is off" in c:
                    has_plan_marker = True
                    plan_mode = False
                elif "Plan mode is on" in c:
                    has_plan_marker = True
                    plan_mode = True
            elif t == "GENERIC":
                cs = c.rstrip()
                if cs.endswith("Plan mode is off."):
                    has_plan_marker = True
                    plan_mode = False
                elif cs.endswith("Plan mode is on."):
                    has_plan_marker = True
                    plan_mode = True
        return plan_mode if has_plan_marker else None
    except Exception:
        return None


def _is_subagent_session(
    conv_id: str,
    root_id: str,
    raw_tp: str,
    known_subs: dict | None = None,
) -> bool:
    if root_id and conv_id and root_id != conv_id:
        return True
    if known_subs and conv_id in known_subs:
        return True
    tp: Path | None = None
    if raw_tp and raw_tp.endswith("transcript.jsonl"):
        p = Path(raw_tp).expanduser()
        if p.is_file():
            tp = p
    if tp is None and conv_id and len(conv_id) >= 32:
        p = Path.home() / f".gemini/antigravity/brain/{conv_id}/.system_generated/logs/transcript.jsonl"
        if p.is_file():
            tp = p
    if tp is None:
        return False
    try:
        with tp.open("rb") as f:
            first_line = f.readline(4096).decode("utf-8", errors="ignore").strip()
        if not first_line:
            return False
        obj = json.loads(first_line)
        return obj.get("type") == "SYSTEM_MESSAGE" or obj.get("source") == "SYSTEM"
    except Exception:
        return False


def map_event(payload: dict, prev_work_state: str = "", prev_work_label: str = "") -> tuple[str, str, str, str]:
    event = str(payload.get("hookEventName") or "").strip()
    tool_call = payload.get("toolCall") or {}
    tool_name = str(tool_call.get("name") or "").strip()[:48]
    error_val = payload.get("error")
    term_reason = str(payload.get("terminationReason") or "").strip()
    label = TOOL_LABELS.get(tool_name, tool_name or "执行操作")

    if event == "SessionStart":
        return "greet", "新会话开始啦 ✦", "", "打招呼"
    if event == "PreInvocation":
        last_user = str(payload.get("lastUserInput") or "").strip().lower()
        if last_user.startswith("/compact"):
            return "compacting", "正在压缩上下文 ✦", "", "压缩上下文"
        return "thinking", "正在思考…", "", "思考中"
    if event == "PreToolUse":
        if "compact" in tool_name.lower():
            return "compacting", "正在压缩上下文 ✦", tool_name, "压缩上下文"
        if tool_name in THINKING_TOOLS:
            return "thinking", f"正在{label}…", tool_name, label
        if tool_name == "ask_question":
            return "greet", "等你确认中 ✦", tool_name, label
        if tool_name in READING_TOOLS or tool_name.startswith("view_"):
            return "reading", f"正在{label} 📖", tool_name, label
        if tool_name in CODING_TOOLS or tool_name.startswith(("multi_replace_", "replace_")):
            return "coding", f"正在{label} ⌨️", tool_name, label
        if tool_name == "run_command":
            return "running", "正在运行任务 ⚙️", tool_name, "运行任务"
        if tool_name in SUMMON_TOOLS:
            return "summoning", "正在召唤分身 ✦", tool_name, "召唤分身"
        if _is_drawing_tool(tool_name):
            return "drawing", "正在画图 🎨", tool_name, "画图中"
        if tool_name in EXPLORING_TOOLS or tool_name.startswith("browser"):
            return "exploring", f"正在{label} 🔭", tool_name, label
        return "working", f"正在{label} ⚙️", tool_name, label
    if event == "PostToolUse":
        if error_val:
            return "error", f"{label}出错了 💦", tool_name, f"{label}出错"
        # Stay in the active work state mid-burst instead of flashing happy after every quick tool call
        keep_state = prev_work_state or "working"
        keep_label = prev_work_label or label
        return keep_state, f"正在{keep_label}", tool_name, keep_label
    if event == "PostInvocation":
        return "thinking", "正在思考…", "", "思考中"
    if event == "Stop":
        if term_reason == "ERROR" or error_val:
            return "error", "执行出错了 💦", "", "出错了"
        if term_reason == "USER_CANCELED":
            return "surprised", "已手动停止 🐾", "", "已停止"
        return "celebrate", "任务全部完成 🎉", "", "全部完成"
    return "idle", "待机休息中~", tool_name, "待机"


def load_json(path: Path) -> dict:
    try:
        if path.is_file():
            data = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                return data
    except Exception:
        pass
    return {}


def fetch_conversation_title(conv_id: str) -> str:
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
        with urllib.request.urlopen(req, timeout=0.35) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="ignore"))
        conv = data.get("conversation") if isinstance(data.get("conversation"), dict) else data
        raw = str((conv.get("annotations") or {}).get("title") or "").strip()
        if not raw:
            raw = str((conv.get("state") or {}).get("summary") or "").strip()
        return " ".join(raw.split())[:48]
    except Exception:
        return ""


def atomic_write_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(f".{path.name}.{os.getpid()}.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    os.replace(tmp, path)


@contextmanager
def _state_lock(data_dir: Path):
    data_dir.mkdir(parents=True, exist_ok=True)
    lock_path = data_dir / "state.lock"
    fd = os.open(str(lock_path), os.O_CREAT | os.O_RDWR, 0o600)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        yield
    finally:
        try:
            fcntl.flock(fd, fcntl.LOCK_UN)
        finally:
            os.close(fd)


def _prune_subagents(subagents: dict, now: float) -> dict:
    cleaned = {
        k: v
        for k, v in subagents.items()
        if isinstance(v, dict)
        and (
            (v.get("active") is True and (now - float(v.get("updatedAt") or 0.0)) <= 300.0)
            or (v.get("active") is not True and (now - float(v.get("updatedAt") or 0.0)) <= 15.0)
        )
    }
    if len(cleaned) > 12:
        cleaned = dict(
            sorted(
                cleaned.items(),
                key=lambda kv: float((kv[1] or {}).get("updatedAt") or 0.0),
                reverse=True,
            )[:12]
        )
    return cleaned


_CONV_ID_RE = re.compile(r'"conversationId"\s*:\s*"([0-9a-fA-F-]{32,48})"')
_BG_START_RE = re.compile(r"\ATool is running as a background task with task id:\s*([0-9a-fA-F-]{32,48}/task-\d+)")
_BG_CANCEL_RE = re.compile(r'\ATask "([0-9a-fA-F-]{32,48}/task-\d+)" cancelled\.')


def _extract_spawned_subagents(payload: dict, parent_id: str, now: float) -> list[dict]:
    result_str = str(payload.get("result") or "")
    ids = _CONV_ID_RE.findall(result_str)
    if not ids:
        return []
    args = (payload.get("toolCall") or {}).get("args") or {}
    specs: list[dict] = []
    if isinstance(args, dict):
        if isinstance(args.get("Subagents"), list):
            specs = [s for s in args["Subagents"] if isinstance(s, dict)]
        elif args.get("Role") or args.get("TypeName") or args.get("Model"):
            specs = [args]
    out: list[dict] = []
    for idx, cid_child in enumerate(ids):
        if not cid_child or cid_child == parent_id:
            continue
        spec = specs[idx] if idx < len(specs) else (specs[0] if len(specs) == 1 else {})
        role_str = str(spec.get("Role") or "").strip()[:24]
        type_str = str(spec.get("TypeName") or "").strip()[:32]
        model_arg = str(spec.get("Model") or "").strip()[:64]
        if model_arg.lower() == "inherit":
            model_arg = ""
        is_img_gen = type_str.lower() == "image-generator"
        out.append(
            {
                "conversationId": cid_child,
                "rootConversationId": parent_id,
                "active": True,
                "startedAt": round(now, 3),
                "updatedAt": round(now, 3),
                "state": "drawing" if is_img_gen else "thinking",
                "typeName": type_str,
                "role": role_str,
                "actionLabel": "绘图中" if is_img_gen else (role_str[:10] or "启动中"),
                "toolName": "",
                "modelArg": model_arg,
                "modelName": model_arg,
            }
        )
    return out


def main() -> None:
    event_name = ""
    try:
        raw = sys.stdin.read()
        payload = json.loads(raw) if raw.strip() else {}
        if not isinstance(payload, dict):
            payload = {}
        event_name = str(payload.get("hookEventName") or "").strip()

        conv_id = str(payload.get("conversationId") or "").strip()[:48]
        root_id = str(payload.get("rootConversationId") or "").strip()[:48]
        raw_tp = str(payload.get("transcriptPath") or "").strip()
        raw_tp_expanded = str(Path(raw_tp).expanduser()) if raw_tp else ""
        raw_tool_name = str((payload.get("toolCall") or {}).get("name") or "").strip()[:48]

        # Skip noisy checklist/internal tools for both main & subagent events
        if event_name in {"PreToolUse", "PostToolUse"} and raw_tool_name in {"update_steps", "update_focus"}:
            if event_name == "PreToolUse":
                sys.stdout.write('{"decision":"allow"}\n')
            else:
                sys.stdout.write("{}\n")
            return

        data_dir_env = os.environ.get("PLUGIN_DATA") or ""
        data_dir = Path(data_dir_env) if data_dir_env.strip() else DEFAULT_DATA_DIR
        state_path = data_dir / "state.json"
        now = time.time()

        # On send_message PostToolUse without error, reactivate recipient subagent if tracked, without changing main agent state
        if event_name in {"PreToolUse", "PostToolUse"} and raw_tool_name == "send_message":
            if event_name == "PostToolUse" and not payload.get("error"):
                sm_args = (payload.get("toolCall") or {}).get("args") or {}
                recip = str(sm_args.get("Recipient") or "").strip() if isinstance(sm_args, dict) else ""
                if recip and len(recip) >= 32:
                    try:
                        with _state_lock(data_dir):
                            prev_sm = load_json(state_path)
                            raw_subs_sm = prev_sm.get("subagents")
                            known_sm = dict(raw_subs_sm) if isinstance(raw_subs_sm, dict) else {}
                            if recip in known_sm and isinstance(known_sm[recip], dict):
                                sv = dict(known_sm[recip])
                                sv["active"] = True
                                sv["startedAt"] = round(now, 3)
                                sv["updatedAt"] = round(now, 3)
                                known_sm[recip] = sv
                                prev_sm["subagents"] = _prune_subagents(known_sm, now)
                                atomic_write_json(state_path, prev_sm)
                    except Exception:
                        pass
            if event_name == "PreToolUse":
                sys.stdout.write('{"decision":"allow"}\n')
            else:
                sys.stdout.write("{}\n")
            return

        # Pre-check subagent status & fetch conversation title BEFORE acquiring state.lock
        pre_sub_check = _is_subagent_session(conv_id, root_id, raw_tp_expanded)
        fetched_title = ""
        if not pre_sub_check and conv_id and (os.environ.get("ANTIGRAVITY_LS_ADDRESS") or "").strip():
            snap_no_lock = load_json(state_path)
            s_map = snap_no_lock.get("sessions") if isinstance(snap_no_lock.get("sessions"), dict) else {}
            prev_no_lock = s_map.get(conv_id) if isinstance(s_map.get(conv_id), dict) else {}
            prev_title = str(prev_no_lock.get("title") or "").strip()
            prev_title_at = float(prev_no_lock.get("titleFetchedAt") or 0.0)
            if not prev_title or (now - prev_title_at) > 45.0:
                fetched_title = fetch_conversation_title(conv_id)

        with _state_lock(data_dir):
            prev = load_json(state_path)
            raw_subs = prev.get("subagents")
            known_subs: dict = dict(raw_subs) if isinstance(raw_subs, dict) else {}

            # Track concurrent subagents in their own bucket so they render as flanking clones without hijacking main state
            if _is_subagent_session(conv_id, root_id, raw_tp_expanded, known_subs):
                if conv_id:
                    prev_sub = known_subs.get(conv_id) if isinstance(known_subs.get(conv_id), dict) else {}
                    s_state, _, s_tool, s_label = map_event(
                        payload,
                        prev_work_state=str(prev_sub.get("lastWorkState") or prev_sub.get("state") or ""),
                        prev_work_label=str(prev_sub.get("lastWorkLabel") or prev_sub.get("actionLabel") or ""),
                    )
                    sub_model = str(payload.get("modelName") or "").strip()[:64] or str(prev_sub.get("modelName") or "")
                    eff_root = root_id or str(prev_sub.get("rootConversationId") or "")
                    role_keep = str(prev_sub.get("role") or "")
                    type_keep = str(prev_sub.get("typeName") or "")
                    marg_keep = str(prev_sub.get("modelArg") or "")
                    if event_name == "Stop":
                        known_subs[conv_id] = {
                            "conversationId": conv_id,
                            "rootConversationId": eff_root,
                            "active": False,
                            "startedAt": float(prev_sub.get("startedAt") or now),
                            "endedAt": round(now, 3),
                            "updatedAt": round(now, 3),
                            "state": s_state,
                            "typeName": type_keep,
                            "role": role_keep,
                            "actionLabel": s_label,
                            "toolName": "",
                            "modelArg": marg_keep,
                            "modelName": sub_model,
                        }
                    else:
                        if type_keep.lower() == "image-generator" and s_state not in {"error", "surprised"}:
                            s_state = "drawing"
                            s_label = "绘图中"
                        last_ws = str(prev_sub.get("lastWorkState") or "")
                        last_wl = str(prev_sub.get("lastWorkLabel") or "")
                        if event_name == "PreToolUse":
                            last_ws = s_state
                            last_wl = s_label
                        known_subs[conv_id] = {
                            "conversationId": conv_id,
                            "rootConversationId": eff_root,
                            "active": True,
                            "startedAt": float(prev_sub.get("startedAt") or now),
                            "updatedAt": round(now, 3),
                            "state": s_state,
                            "typeName": type_keep,
                            "role": role_keep,
                            "actionLabel": s_label,
                            "toolName": s_tool,
                            "modelArg": marg_keep,
                            "modelName": sub_model,
                            "lastWorkState": last_ws,
                            "lastWorkLabel": last_wl,
                        }
                    prev["subagents"] = _prune_subagents(known_subs, now)
                    prev_sess_map = prev.get("sessions")
                    if isinstance(prev_sess_map, dict) and conv_id in prev_sess_map:
                        del prev_sess_map[conv_id]
                        prev["sessions"] = prev_sess_map
                    atomic_write_json(state_path, prev)
                if event_name == "PreToolUse":
                    sys.stdout.write('{"decision":"allow"}\n')
                else:
                    sys.stdout.write("{}\n")
                return

            prev_sessions = prev.get("sessions")
            sessions: dict = dict(prev_sessions) if isinstance(prev_sessions, dict) else {}

            if conv_id:
                if isinstance(sessions.get(conv_id), dict):
                    prev_sess = sessions[conv_id]
                elif str(prev.get("conversationId") or "") == conv_id:
                    prev_sess = prev
                else:
                    prev_sess = {}
            else:
                prev_sess = prev
            state, bubble, tool_name, action_label = map_event(
                payload,
                prev_work_state=str(prev_sess.get("lastWorkState") or ""),
                prev_work_label=str(prev_sess.get("lastWorkLabel") or ""),
            )
            # Protect manual /compact from being immediately overwritten by follow-up Pre/PostInvocation thinking events
            if (
                event_name in {"PreInvocation", "PostInvocation"}
                and str(prev_sess.get("lastWorkState") or "") == "compacting"
                and (now - float(prev_sess.get("lastWorkAt") or 0.0)) <= 6.5
                and state != "error"
            ):
                state = "compacting"
                action_label = "压缩上下文"
                bubble = "正在压缩上下文 ✦"

            prev_tool_count = prev_sess.get("toolCount", 0)
            tool_count = int(prev_tool_count) if isinstance(prev_tool_count, (int, float)) else 0
            if event_name == "PreToolUse":
                tool_count += 1

            history = prev_sess.get("history")
            if not isinstance(history, list):
                history = []
            history.append(
                {
                    "ts": round(now, 3),
                    "state": state,
                    "event": event_name,
                    "toolName": tool_name,
                    "actionLabel": action_label,
                    "bubble": bubble,
                }
            )
            history = history[-8:]

            model_name = str(payload.get("modelName") or "").strip()[:64] or str(prev_sess.get("modelName") or "")

            ann_pe, ann_title = _read_annotation_plan_execute(conv_id)

            cwd_raw = str(payload.get("cwd") or "").strip()
            ws_label = Path(cwd_raw).name[:18] if cwd_raw and cwd_raw != "/" else str(prev_sess.get("workspaceName") or "")

            sess_title = str(prev_sess.get("title") or "").strip()
            title_fetched_at = float(prev_sess.get("titleFetchedAt") or 0.0)
            if fetched_title:
                sess_title = fetched_title
                title_fetched_at = now
            elif ann_title:
                sess_title = ann_title

            # Only persist transcriptPath when it legitimately points to transcript.jsonl
            transcript_path = raw_tp_expanded if raw_tp_expanded.endswith("transcript.jsonl") else str(prev_sess.get("transcriptPath") or "")

            # Track Orchestrator mode & live commander/executor phase transitions
            if ann_pe is not None:
                orch_enabled = bool(ann_pe) or ("orchestrator" in model_name.lower())
            else:
                orch_enabled = ("orchestrator" in model_name.lower()) or bool(prev_sess.get("orchestratorEnabled"))
            prev_phase = str(prev_sess.get("orchestratorPhase") or "")
            if not prev_phase:
                if orch_enabled:
                    tp_init = _scan_transcript_plan_mode(transcript_path)
                    prev_phase = "executor" if tp_init is False else "commander"
                else:
                    prev_phase = "solo"
            orch_phase = prev_phase
            if event_name == "SessionStart":
                orch_phase = "commander" if orch_enabled else "solo"
            elif event_name == "PostToolUse" and raw_tool_name == "exit_plan_mode" and not payload.get("error"):
                orch_phase = "executor"
                orch_enabled = True
                state = "handoff_executor"
                bubble = "方案就绪！移交执行者 ⚡"
                action_label = "移交执行者"
            elif event_name == "PostToolUse" and raw_tool_name == "enter_plan_mode" and not payload.get("error"):
                orch_phase = "commander"
                orch_enabled = True
                state = "handoff_commander"
                bubble = "汇报完毕！移交指挥官 🎖️"
                action_label = "移交指挥官"
            elif event_name == "PreInvocation":
                tp_pm = _scan_transcript_plan_mode(transcript_path)
                if orch_enabled:
                    if tp_pm is True:
                        orch_phase = "commander"
                    elif tp_pm is False:
                        orch_phase = "executor"
                    elif str(prev_sess.get("event") or "") == "Stop":
                        orch_phase = "commander"
                else:
                    orch_phase = "solo"
            elif not orch_enabled:
                orch_phase = "solo"

            planner_model = str(prev_sess.get("plannerModel") or "")
            executor_model = str(prev_sess.get("executorModel") or "")
            if orch_phase == "commander" and model_name:
                planner_model = model_name
            elif orch_phase == "executor" and model_name:
                executor_model = model_name

            # Latch concrete work state per session so concurrent windows never overwrite each other
            last_work_state = str(prev_sess.get("lastWorkState") or "")
            last_work_label = str(prev_sess.get("lastWorkLabel") or "")
            last_work_tool = str(prev_sess.get("lastWorkTool") or "")
            last_work_at = float(prev_sess.get("lastWorkAt") or 0.0)
            if raw_tool_name in {"enter_plan_mode", "exit_plan_mode"} or event_name in {"PreInvocation", "PostInvocation", "Stop"}:
                last_work_state = ""
                last_work_label = ""
                last_work_tool = ""
                last_work_at = 0.0
            elif event_name == "PreToolUse" or (event_name == "PostToolUse" and state == "error") or state == "compacting":
                last_work_state = state
                last_work_label = action_label
                last_work_tool = tool_name
                last_work_at = now

            # Seed newly spawned subagents immediately on invoke_subagent PostToolUse
            if event_name == "PostToolUse" and raw_tool_name == "invoke_subagent" and not payload.get("error"):
                for entry in _extract_spawned_subagents(payload, conv_id, now):
                    cid_child = entry["conversationId"]
                    if cid_child not in known_subs:
                        known_subs[cid_child] = entry
                    if cid_child in sessions:
                        del sessions[cid_child]
            elif event_name == "PostToolUse" and raw_tool_name == "manage_subagents" and not payload.get("error"):
                m_args = (payload.get("toolCall") or {}).get("args") or {}
                m_action = str(m_args.get("Action") or "") if isinstance(m_args, dict) else ""
                if m_action == "kill_all":
                    for sk, sv in known_subs.items():
                        if isinstance(sv, dict) and sv.get("active") is True and str(sv.get("rootConversationId") or "") in ("", conv_id):
                            sv = dict(sv)
                            sv["active"] = False
                            sv["endedAt"] = round(now, 3)
                            sv["updatedAt"] = round(now, 3)
                            known_subs[sk] = sv
                elif m_action == "kill":
                    for tid in (m_args.get("ConversationIds") or []):
                        tkey = str(tid or "").strip()
                        if tkey in known_subs and isinstance(known_subs[tkey], dict):
                            sv = dict(known_subs[tkey])
                            sv["active"] = False
                            sv["endedAt"] = round(now, 3)
                            sv["updatedAt"] = round(now, 3)
                            known_subs[tkey] = sv

            # Track background tasks per session (sanitized summaries only — never store CommandLine)
            prev_bg = prev_sess.get("bgTasks")
            bg_tasks_map: dict = dict(prev_bg) if isinstance(prev_bg, dict) else {}
            if event_name == "PostToolUse" and not payload.get("error"):
                res_str = str(payload.get("result") or "")
                t_args = (payload.get("toolCall") or {}).get("args")
                t_args = t_args if isinstance(t_args, dict) else {}
                m_bg = _BG_START_RE.search(res_str)
                if m_bg:
                    tid = m_bg.group(1)
                    raw_sum = str(
                        t_args.get("toolSummary")
                        or t_args.get("Description")
                        or t_args.get("Prompt")
                        or TOOL_LABELS.get(raw_tool_name, raw_tool_name)
                    ).strip()
                    summary = " ".join(raw_sum.split())[:42]
                    bg_tasks_map[tid] = {
                        "taskId": tid,
                        "toolName": raw_tool_name,
                        "summary": summary or "后台任务",
                        "isDaemon": bool(t_args.get("IsDaemon")),
                        "startedAt": round(now, 3),
                    }
                    state = "bg_tasks"
                    action_label = "后台任务"
                    bubble = f"{len(bg_tasks_map)} 个后台任务运行中 ⚙️"
                    last_work_state = "bg_tasks"
                    last_work_label = "后台任务"
                    last_work_tool = raw_tool_name
                    last_work_at = now
                elif raw_tool_name == "manage_task":
                    for mc in _BG_CANCEL_RE.findall(res_str):
                        bg_tasks_map.pop(mc, None)
                    m_action = str(t_args.get("Action") or "")
                    if m_action == "kill":
                        bg_tasks_map.pop(str(t_args.get("TaskId") or "").strip(), None)
                    elif m_action == "list":
                        if "You have 0 background task(s)" in res_str:
                            bg_tasks_map.clear()
                        elif "\n[" in res_str or res_str.lstrip().startswith("["):
                            try:
                                raw_arr = json.loads(res_str[res_str.index("["):])
                                if isinstance(raw_arr, list):
                                    rebuilt: dict = {}
                                    for item in raw_arr:
                                        if not isinstance(item, dict):
                                            continue
                                        tid = str(item.get("taskId") or "").strip()
                                        if not tid:
                                            continue
                                        s_txt = " ".join(str(item.get("toolSummary") or item.get("toolName") or "后台任务").split())[:42]
                                        rebuilt[tid] = {
                                            "taskId": tid,
                                            "toolName": str(item.get("toolName") or ""),
                                            "summary": s_txt,
                                            "isDaemon": bool(item.get("isDaemon")),
                                            "startedAt": round(now, 3),
                                        }
                                    bg_tasks_map = rebuilt
                            except Exception:
                                pass

            session_entry = {
                "state": state,
                "bubble": bubble,
                "actionLabel": action_label,
                "event": event_name,
                "toolName": tool_name,
                "updatedAt": round(now, 3),
                "modelName": model_name,
                "orchestratorEnabled": bool(orch_enabled),
                "orchestratorPhase": orch_phase,
                "plannerModel": planner_model,
                "executorModel": executor_model,
                "conversationId": conv_id,
                "rootConversationId": root_id or conv_id,
                "workspaceName": ws_label,
                "title": sess_title,
                "titleFetchedAt": round(title_fetched_at, 3),
                "transcriptPath": transcript_path,
                "toolCount": tool_count,
                "lastWorkState": last_work_state,
                "lastWorkLabel": last_work_label,
                "lastWorkTool": last_work_tool,
                "lastWorkAt": round(last_work_at, 3),
                "bgTasks": bg_tasks_map,
                "history": history,
            }

            if conv_id:
                sessions[conv_id] = session_entry
            # Filter out any subagent sessions that may have leaked during SessionStart before transcript creation
            sessions = {
                cid_k: entry_v
                for cid_k, entry_v in sessions.items()
                if isinstance(entry_v, dict)
                and not _is_subagent_session(
                    str(cid_k),
                    str(entry_v.get("rootConversationId") or ""),
                    str(entry_v.get("transcriptPath") or ""),
                    known_subs,
                )
            }
            if len(sessions) > 6:
                kept = sorted(
                    sessions.items(),
                    key=lambda kv: float((kv[1] or {}).get("updatedAt") or 0.0) if isinstance(kv[1], dict) else 0.0,
                    reverse=True,
                )[:6]
                sessions = dict(kept)

            record = dict(session_entry)
            record["sessions"] = sessions
            record["subagents"] = _prune_subagents(known_subs, now)
            atomic_write_json(state_path, record)
    except Exception:
        pass

    if event_name == "PreToolUse":
        sys.stdout.write('{"decision":"allow"}\n')
    else:
        sys.stdout.write("{}\n")


if __name__ == "__main__":
    main()
