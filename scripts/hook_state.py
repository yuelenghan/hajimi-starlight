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
from contextlib import contextmanager
from pathlib import Path

PLUGIN_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PLUGIN_ROOT / "adapters"))
from shared_io import (  # noqa: E402
    DEFAULT_CLI_DATA_DIR,
    DEFAULT_DATA_DIR,
    atomic_write_json,
    derive_antigravity_home,
    detect_transcript_phase,
    fetch_conversation_title_via_ls as fetch_conversation_title,
    is_subagent_transcript,
    load_json,
    read_annotation_metadata as _read_annotation_plan_execute,
)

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


def _scan_transcript_plan_mode(tp_str: str) -> bool | None:
    if not tp_str:
        return None
    plan_mode, _, _ = detect_transcript_phase(Path(tp_str).expanduser(), tail_bytes=65536)
    return plan_mode


def _is_subagent_session(
    conv_id: str,
    root_id: str,
    raw_tp: str,
    known_subs: dict | None = None,
    brain_dir: Path | None = None,
    verified_main: bool = False,
) -> bool:
    if root_id and conv_id and root_id != conv_id:
        return True
    if known_subs and conv_id in known_subs:
        return True
    if verified_main:
        return False
    tp_str: str | None = None
    tp_st: os.stat_result | None = None
    if raw_tp and raw_tp.endswith("transcript.jsonl"):
        p_str = os.path.expanduser(raw_tp) if "~" in raw_tp else raw_tp
        try:
            st = os.stat(p_str)
            if os.path.isfile(p_str):
                tp_str = p_str
                tp_st = st
        except OSError:
            pass
    if tp_str is None and conv_id and len(conv_id) >= 32:
        broot = str(brain_dir) if brain_dir is not None else os.path.join(os.path.expanduser("~"), ".gemini/antigravity/brain")
        p_str = f"{broot}/{conv_id}/.system_generated/logs/transcript.jsonl"
        try:
            tp_st = os.stat(p_str)
            tp_str = p_str
        except OSError:
            pass
    return is_subagent_transcript(tp_str, st=tp_st)


def _check_transcript_status(
    conv_id: str,
    root_id: str,
    raw_tp: str,
    brain_dir: Path,
) -> tuple[bool, bool, str]:
    """Return (is_subagent, verified_main_on_disk, resolved_tp_str) with a single stat/read."""
    if root_id and conv_id and root_id != conv_id:
        return True, False, ""
    tp_str = ""
    tp_st: os.stat_result | None = None
    if raw_tp and raw_tp.endswith("transcript.jsonl"):
        try:
            tp_st = os.stat(raw_tp)
            tp_str = raw_tp
        except OSError:
            tp_st = None
    if tp_st is None and conv_id and len(conv_id) >= 32:
        cand = f"{brain_dir}/{conv_id}/.system_generated/logs/transcript.jsonl"
        try:
            tp_st = os.stat(cand)
            tp_str = cand
        except OSError:
            tp_st = None
    if tp_st is None:
        return False, False, tp_str
    if is_subagent_transcript(tp_str, st=tp_st):
        return True, False, tp_str
    return False, tp_st.st_size > 0, tp_str


def map_event(payload: dict, prev_work_state: str = "", prev_work_label: str = "") -> tuple[str, str, str, str]:
    event = str(payload.get("hookEventName") or "").strip()
    tool_call = payload.get("toolCall") or {}
    tool_name = str(tool_call.get("name") or "").strip()[:48]
    error_val = payload.get("error")
    term_reason = str(payload.get("terminationReason") or "").strip()
    label = TOOL_LABELS.get(tool_name, tool_name or "Working")

    if event == "SessionStart":
        return "greet", "New session started ✦", "", "Greeting"
    if event == "PreInvocation":
        last_user = str(payload.get("lastUserInput") or "").strip().lower()
        if last_user.startswith("/compact"):
            return "compacting", "Compacting context ✦", "", "Compacting"
        return "thinking", "Thinking…", "", "Thinking"
    if event == "PreToolUse":
        if "compact" in tool_name.lower():
            return "compacting", "Compacting context ✦", tool_name, "Compacting"
        if tool_name in THINKING_TOOLS:
            return "thinking", f"{label}…", tool_name, label
        if tool_name == "ask_question":
            return "idle", "Waiting for you ✦", tool_name, label
        if tool_name == "manage_task":
            return "bg_tasks", "Managing tasks ⚙️", tool_name, label
        if tool_name in READING_TOOLS or tool_name.startswith("view_"):
            return "reading", f"{label} 📖", tool_name, label
        if tool_name in CODING_TOOLS or tool_name.startswith(("multi_replace_", "replace_")):
            return "coding", f"{label} ⌨️", tool_name, label
        if tool_name == "run_command":
            return "running", "Running task ⚙️", tool_name, "Running task"
        if tool_name in SUMMON_TOOLS:
            return "summoning", "Summoning clones ✦", tool_name, "Summoning"
        if _is_drawing_tool(tool_name):
            return "drawing", "Drawing art 🎨", tool_name, "Drawing art"
        if tool_name in EXPLORING_TOOLS or tool_name.startswith("browser"):
            return "exploring", f"{label} 🔭", tool_name, label
        return "working", f"{label} ⚙️", tool_name, label
    if event == "PostToolUse":
        if error_val:
            return "error", f"{label} failed 💦", tool_name, f"{label} failed"
        # Stay in the active work state mid-burst instead of flashing happy after every quick tool call
        keep_state = prev_work_state or "working"
        keep_label = prev_work_label or label
        return keep_state, keep_label, tool_name, keep_label
    if event == "PostInvocation":
        # PostInvocation fires ~80ms before PreToolUse or Stop; preserve the active work state
        # instead of injecting a false 3s "thinking" transition right before completion/tool execution.
        keep_state = prev_work_state or "thinking"
        keep_label = prev_work_label or "Thinking"
        return keep_state, keep_label, "", keep_label
    if event == "Stop":
        if term_reason == "ERROR" or error_val:
            return "error", "Something went wrong 💦", "", "Error"
        if term_reason == "USER_CANCELED":
            return "surprised", "Stopped manually 🐾", "", "Stopped"
        return "celebrate", "All tasks complete 🎉", "", "Complete"
    return "idle", "Idle~", tool_name, "Idle"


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
_BG_START_RE = re.compile(r"\A(?:Created At: [^\n]+\n)?Tool is running as a background task with task id:\s*([0-9a-fA-F-]{32,48}/task-\d+)")
_BG_CANCEL_RE = re.compile(
    r'Task (?:id )?"([0-9a-fA-F-]{32,48}/task-\d+)" (?:was )?(?:cancelled|canceled|killed|terminated|finished|completed|failed|not found|not running)\b',
    re.IGNORECASE,
)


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
                "actionLabel": "Drawing" if is_img_gen else (role_str[:10] or "Starting"),
                "toolName": "",
                "modelArg": model_arg,
                "modelName": "",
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
        raw_tp_expanded = (os.path.expanduser(raw_tp) if "~" in raw_tp else raw_tp) if raw_tp else ""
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
        ag_home = derive_antigravity_home(data_dir)
        brain_dir = ag_home / "brain"
        ann_dir = ag_home / "annotations"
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

        # Pre-check subagent status, read annotation metadata & fetch conversation title BEFORE acquiring state.lock
        pre_sub_check, verified_main_disk, resolved_tp_disk = _check_transcript_status(
            conv_id, root_id, raw_tp_expanded, brain_dir
        )
        ann_pe: bool | None = None
        ann_title = ""
        fetched_title = ""
        ls_title_attempted = False
        if not pre_sub_check and conv_id:
            ann_pe, ann_title = _read_annotation_plan_execute(conv_id, annotations_dir=ann_dir)
            if (os.environ.get("ANTIGRAVITY_LS_ADDRESS") or "").strip():
                snap_no_lock = load_json(state_path)
                s_map = snap_no_lock.get("sessions") if isinstance(snap_no_lock.get("sessions"), dict) else {}
                prev_no_lock = s_map.get(conv_id) if isinstance(s_map.get(conv_id), dict) else {}
                prev_title = str(prev_no_lock.get("title") or "").strip()
                prev_title_at = float(prev_no_lock.get("titleFetchedAt") or 0.0)
                if (not prev_title and (now - prev_title_at) > 30.0) or (prev_title and (now - prev_title_at) > 45.0):
                    ls_title_attempted = True
                    fetched_title = fetch_conversation_title(conv_id)

        with _state_lock(data_dir):
            prev = load_json(state_path)
            raw_subs = prev.get("subagents")
            known_subs: dict = dict(raw_subs) if isinstance(raw_subs, dict) else {}

            # Track concurrent subagents in their own bucket so they render as flanking clones without hijacking main state
            if pre_sub_check or (conv_id and conv_id in known_subs):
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
                            s_label = "Drawing"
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
                action_label = "Compacting"
                bubble = "Compacting context ✦"

            prev_tool_count = prev_sess.get("toolCount", 0)
            tool_count = int(prev_tool_count) if isinstance(prev_tool_count, (int, float)) else 0
            if event_name == "PreToolUse":
                tool_count += 1

            raw_payload_model = str(payload.get("modelName") or "").strip()[:64]
            model_name = raw_payload_model or str(prev_sess.get("modelName") or "")

            cwd_raw = str(payload.get("cwd") or "").strip()
            ws_label = os.path.basename(cwd_raw.rstrip("/\\"))[:18] if cwd_raw and cwd_raw != "/" else str(prev_sess.get("workspaceName") or "")

            sess_title = str(prev_sess.get("title") or "").strip()
            title_fetched_at = float(prev_sess.get("titleFetchedAt") or 0.0)
            if fetched_title:
                sess_title = fetched_title
                title_fetched_at = now
            else:
                if ls_title_attempted:
                    title_fetched_at = now
                if ann_title:
                    sess_title = ann_title

            # Only persist transcriptPath when it legitimately points to transcript.jsonl
            if raw_tp_expanded.endswith("transcript.jsonl"):
                transcript_path = raw_tp_expanded
            elif resolved_tp_disk:
                transcript_path = resolved_tp_disk
            else:
                transcript_path = str(prev_sess.get("transcriptPath") or "")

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
            prev_state = str(prev_sess.get("state") or "")
            prev_handoff_at = float(
                prev_sess.get("handoffAt")
                or (prev_sess.get("updatedAt") or 0.0 if prev_state in {"handoff_executor", "handoff_commander"} else 0.0)
            )
            prev_handoff_pending = bool(prev_sess.get("handoffPendingModel"))
            handoff_at = prev_handoff_at if (prev_handoff_at > 0.0 and (now - prev_handoff_at) <= 5.0) else 0.0
            handoff_pending_model = prev_handoff_pending if handoff_at > 0.0 else False

            planner_model = str(prev_sess.get("plannerModel") or "")
            executor_model = str(prev_sess.get("executorModel") or "")

            is_exit_handoff = event_name == "PostToolUse" and raw_tool_name == "exit_plan_mode" and not payload.get("error")
            is_enter_handoff = event_name == "PostToolUse" and raw_tool_name == "enter_plan_mode" and not payload.get("error")
            is_trailing_handoff_post_inv = (
                event_name == "PostInvocation"
                and prev_state in {"handoff_executor", "handoff_commander"}
                and str(prev_sess.get("event") or "") == "PostToolUse"
                and str(prev_sess.get("toolName") or "") in {"exit_plan_mode", "enter_plan_mode"}
                and prev_handoff_at > 0.0
                and (now - prev_handoff_at) <= 3.0
                and state != "error"
            )
            is_immediate_handoff_pre_inv = (
                event_name == "PreInvocation"
                and prev_state in {"handoff_executor", "handoff_commander"}
                and prev_handoff_at > 0.0
                and (now - prev_handoff_at) <= 2.5
                and state not in {"error", "compacting"}
            )

            if event_name == "SessionStart":
                orch_phase = "commander" if orch_enabled else "solo"
                handoff_at = 0.0
                handoff_pending_model = False
            elif is_exit_handoff:
                orch_phase = "executor"
                orch_enabled = True
                state = "handoff_executor"
                bubble = "Handing off to Executor ⚡"
                action_label = "To Executor"
                handoff_at = now
                # exit_plan_mode was executed by Commander — record as plannerModel, never pollute executorModel!
                if model_name:
                    planner_model = model_name
                handoff_pending_model = not bool(executor_model)
            elif is_enter_handoff:
                orch_phase = "commander"
                orch_enabled = True
                state = "handoff_commander"
                bubble = "Handing off to Commander 🎖️"
                action_label = "To Commander"
                handoff_at = now
                # enter_plan_mode was executed by Executor — record as executorModel, never pollute plannerModel!
                if model_name:
                    executor_model = model_name
                handoff_pending_model = not bool(planner_model)
            elif is_trailing_handoff_post_inv:
                # Trailing PostInvocation (~55ms after exit/enter_plan_mode) closes the outgoing turn:
                # preserve the handoff state & avoid writing the outgoing turn's model into the new role.
                state = prev_state
                bubble = str(prev_sess.get("bubble") or bubble)
                action_label = str(prev_sess.get("actionLabel") or action_label)
                tool_name = str(prev_sess.get("toolName") or tool_name)
            elif event_name == "PreInvocation":
                if orch_enabled:
                    tp_pm = _scan_transcript_plan_mode(transcript_path)
                    if tp_pm is True:
                        orch_phase = "commander"
                    elif tp_pm is False:
                        orch_phase = "executor"
                    elif str(prev_sess.get("event") or "") == "Stop":
                        orch_phase = "commander"
                else:
                    orch_phase = "solo"
                if is_immediate_handoff_pre_inv:
                    state = prev_state
                    bubble = str(prev_sess.get("bubble") or bubble)
                    action_label = str(prev_sess.get("actionLabel") or action_label)
                if raw_payload_model:
                    if orch_phase == "commander":
                        if not (handoff_pending_model and raw_payload_model == executor_model and not planner_model):
                            planner_model = raw_payload_model
                            handoff_pending_model = False
                    elif orch_phase == "executor":
                        if not (handoff_pending_model and raw_payload_model == planner_model and not executor_model):
                            executor_model = raw_payload_model
                            handoff_pending_model = False
            elif not orch_enabled:
                orch_phase = "solo"
                handoff_at = 0.0
                handoff_pending_model = False
            else:
                if event_name == "Stop":
                    handoff_at = 0.0
                    handoff_pending_model = False
                elif event_name in {"PreToolUse", "PostToolUse"}:
                    handoff_pending_model = False
                if raw_payload_model:
                    if orch_phase == "commander":
                        planner_model = raw_payload_model
                    elif orch_phase == "executor":
                        executor_model = raw_payload_model
                elif not handoff_pending_model and model_name:
                    if orch_phase == "commander" and not planner_model:
                        planner_model = model_name
                    elif orch_phase == "executor" and not executor_model:
                        executor_model = model_name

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
                        "summary": summary or "Background task",
                        "isDaemon": bool(t_args.get("IsDaemon")),
                        "startedAt": round(now, 3),
                    }
                    state = "bg_tasks"
                    action_label = "Background task"
                    bubble = f"{len(bg_tasks_map)} background task(s) running ⚙️"
                    last_work_state = "bg_tasks"
                    last_work_label = "Background task"
                    last_work_tool = raw_tool_name
                    last_work_at = now
                elif raw_tool_name == "manage_task":
                    for mc in _BG_CANCEL_RE.findall(res_str):
                        bg_tasks_map.pop(mc, None)
                    m_action = str(t_args.get("Action") or "").strip().lower()
                    if m_action in {"kill", "cancel", "terminate"}:
                        target_tid = str(t_args.get("TaskId") or "").strip()
                        if target_tid:
                            bg_tasks_map.pop(target_tid, None)
                            for bk in [k for k in bg_tasks_map if k.endswith(f"/{target_tid}") or k.endswith(f"/task-{target_tid}")]:
                                bg_tasks_map.pop(bk, None)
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
                                        s_txt = " ".join(str(item.get("toolSummary") or item.get("toolName") or "Background task").split())[:42]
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

            prev_created_at = float(prev_sess.get("createdAt") or 0.0)
            created_at = (
                round(now, 3)
                if (event_name == "SessionStart" or prev_created_at <= 0.0)
                else round(prev_created_at, 3)
            )
            verified_main = bool(verified_main_disk or prev_sess.get("transcriptVerifiedMain"))
            session_entry = {
                "state": state,
                "bubble": bubble,
                "actionLabel": action_label,
                "event": event_name,
                "toolName": tool_name,
                "updatedAt": round(now, 3),
                "createdAt": created_at,
                "modelName": model_name,
                "orchestratorEnabled": bool(orch_enabled),
                "orchestratorPhase": orch_phase,
                "plannerModel": planner_model,
                "executorModel": executor_model,
                "handoffAt": round(handoff_at, 3),
                "handoffPendingModel": bool(handoff_pending_model),
                "conversationId": conv_id,
                "rootConversationId": root_id or conv_id,
                "workspaceName": ws_label,
                "title": sess_title,
                "titleFetchedAt": round(title_fetched_at, 3),
                "transcriptPath": transcript_path,
                "transcriptVerifiedMain": verified_main,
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
                    brain_dir=brain_dir,
                    verified_main=bool(entry_v.get("transcriptVerifiedMain")),
                )
            }
            if len(sessions) > 24:
                kept = sorted(
                    sessions.items(),
                    key=lambda kv: float((kv[1] or {}).get("updatedAt") or 0.0) if isinstance(kv[1], dict) else 0.0,
                    reverse=True,
                )[:24]
                sessions = dict(kept)

            record = dict(session_entry)
            record["sessions"] = sessions
            record["subagents"] = _prune_subagents(known_subs, now)
            atomic_write_json(state_path, record)

            # Passive Bond growth: completing a real coding turn (Stop with >=1 tool call, throttled 60s) grants +1 Bond
            if event_name == "Stop" and tool_count >= 1:
                try:
                    is_live_cli = os.path.realpath(str(data_dir)) == os.path.realpath(str(DEFAULT_CLI_DATA_DIR))
                except Exception:
                    is_live_cli = False
                prof_dir = DEFAULT_DATA_DIR if (is_live_cli and DEFAULT_DATA_DIR.parent.parent.is_dir()) else data_dir
                prof_path = prof_dir / "pet_profile.json"
                if prof_dir == data_dir:
                    prof = load_json(prof_path)
                    last_bond_at = float(prof.get("lastTaskBondAt") or 0.0)
                    if (now - last_bond_at) >= 60.0:
                        prof["affection"] = int(prof.get("affection") or 12) + 1
                        prof["lastTaskBondAt"] = round(now, 3)
                        atomic_write_json(prof_path, prof)
                else:
                    with _state_lock(prof_dir):
                        prof = load_json(prof_path)
                        last_bond_at = float(prof.get("lastTaskBondAt") or 0.0)
                        if (now - last_bond_at) >= 60.0:
                            prof["affection"] = int(prof.get("affection") or 12) + 1
                            prof["lastTaskBondAt"] = round(now, 3)
                            atomic_write_json(prof_path, prof)
    except Exception as exc:
        if os.environ.get("HAJIMI_HOOK_DEBUG", "").strip().lower() in {"1", "true", "yes"}:
            sys.stderr.write(f"[hajimi hook_state] {type(exc).__name__}: {exc}\n")

    if event_name == "PreToolUse":
        sys.stdout.write('{"decision":"allow"}\n')
    else:
        sys.stdout.write("{}\n")


if __name__ == "__main__":
    main()
