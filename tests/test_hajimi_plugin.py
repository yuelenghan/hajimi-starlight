#!/usr/bin/env python3
"""Automated regression & verification test suite for Hajimi Starlight."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "adapters"))

import shared_io  # noqa: E402
import telemetry  # noqa: E402


class TestOrchestratorAndOutfits(unittest.TestCase):
    def test_festival_packs_detected_from_js_files(self) -> None:
        prof = telemetry.default_profile()
        cmd = telemetry.resolve_festival_state(REPO_ROOT, prof, {}, orchestrator_role="commander")
        self.assertEqual(cmd["activeFestival"], "commander")
        self.assertEqual(cmd["autoTarget"], "commander")
        self.assertEqual(
            cmd["available"],
            ["commander", "christmas", "spring", "midautumn", "halloween"],
        )

    def test_orchestrator_executor_leaves_commander_outfit(self) -> None:
        prof = telemetry.default_profile()
        with mock.patch.dict(os.environ, {"HAJIMI_DATE_OVERRIDE": "2026-06-15"}):
            exe = telemetry.resolve_festival_state(REPO_ROOT, prof, {}, orchestrator_role="executor")
        self.assertEqual(exe["activeFestival"], "normal")
        self.assertEqual(exe["autoTarget"], "normal")

    def test_lunar_and_solar_festivals_auto_detect(self) -> None:
        prof = telemetry.default_profile()
        cases = [
            ("2026-02-17", "spring"),
            ("2026-09-25", "midautumn"),
            ("2026-10-31", "halloween"),
            ("2026-12-25", "christmas"),
            ("2026-06-15", "normal"),
        ]
        for ymd, expected in cases:
            with mock.patch.dict(os.environ, {"HAJIMI_DATE_OVERRIDE": ymd}):
                res = telemetry.resolve_festival_state(REPO_ROOT, prof, {}, orchestrator_role="solo")
                self.assertEqual(res["activeFestival"], expected, f"date={ymd}")

    def test_handoff_role_resolution_beats_stale_transcript_marker(self) -> None:
        # Even if transcript still says plan_mode_marker=True, handoff_executor must resolve to executor
        info = telemetry._resolve_orchestrator_info(
            ann_pe=True,
            has_any_plan_sys=True,
            plan_mode_marker=True,
            entry={"state": "handoff_executor", "orchestratorPhase": "executor", "executorModel": "gemini-helium"},
            hook_event="PostToolUse",
            hook_tool="exit_plan_mode",
            selected_model="gemini-pro-orchestrator",
            hook_model="gemini-neon",
            active_model="gemini-helium",
            lang="en",
        )
        self.assertTrue(info["enabled"])
        self.assertEqual(info["role"], "executor")
        self.assertFalse(info["planMode"])

        info_cmd = telemetry._resolve_orchestrator_info(
            ann_pe=True,
            has_any_plan_sys=True,
            plan_mode_marker=False,
            entry={"state": "handoff_commander", "orchestratorPhase": "commander", "plannerModel": "claude-opus"},
            hook_event="PostToolUse",
            hook_tool="enter_plan_mode",
            selected_model="gemini-pro-orchestrator",
            hook_model="gemini-helium",
            active_model="claude-opus",
            lang="zh",
        )
        self.assertTrue(info_cmd["enabled"])
        self.assertEqual(info_cmd["role"], "commander")
        self.assertTrue(info_cmd["planMode"])


class TestAntigravityThemeFollowing(unittest.TestCase):
    def test_hex_luminance_and_app_storage_detection(self) -> None:
        self.assertEqual(telemetry._detect_mode_from_app_storage({"hubSurfaceBackgroundColor": "#0F1020"}), "dark")
        self.assertEqual(telemetry._detect_mode_from_app_storage({"hubSurfaceBackgroundColor": "#1E1E1E"}), "dark")
        self.assertEqual(telemetry._detect_mode_from_app_storage({"hubSurfaceBackgroundColor": "#F7F8FF"}), "light")
        self.assertEqual(telemetry._detect_mode_from_app_storage({"hubSurfaceBackgroundColor": "#FFFFFF"}), "light")
        self.assertIsNone(telemetry._detect_mode_from_app_storage({}))

    def test_read_antigravity_theme_follows_app_storage_when_theme_mode_omitted(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            fake_home = Path(td)
            cfg_dir = fake_home / ".gemini/config"
            cfg_dir.mkdir(parents=True)
            (cfg_dir / "config.json").write_text(
                json.dumps({"userSettings": {"pluginThemeDark": {"background": "#0F1020", "preset": "Hajimi"}}}),
                encoding="utf-8",
            )
            storage_path = fake_home / "app_storage.json"
            storage_path.write_text(json.dumps({"hubSurfaceBackgroundColor": "#0F1020"}), encoding="utf-8")

            with mock.patch.object(Path, "home", return_value=fake_home), mock.patch.object(
                telemetry, "_antigravity_app_storage_path", return_value=storage_path
            ):
                res_dark = telemetry.read_antigravity_theme()
                self.assertEqual(res_dark["mode"], "dark")

                storage_path.write_text(json.dumps({"hubSurfaceBackgroundColor": "#F7F8FF"}), encoding="utf-8")
                res_light = telemetry.read_antigravity_theme()
                self.assertEqual(res_light["mode"], "light")

                # Explicit config themeMode takes precedence
                (cfg_dir / "config.json").write_text(
                    json.dumps({"userSettings": {"themeMode": "THEME_MODE_DARK"}}),
                    encoding="utf-8",
                )
                res_explicit = telemetry.read_antigravity_theme()
                self.assertEqual(res_explicit["mode"], "dark")


class TestThreeSecondAnimationFloorAndNoGhosting(unittest.TestCase):
    def test_backend_handoff_stays_active_for_at_least_3s(self) -> None:
        now = 1_700_000_000.0
        st_2s = telemetry._compute_hook_state_from_record(
            {"state": "handoff_commander", "updatedAt": now - 2.0}, now, lang="en"
        )
        self.assertEqual(st_2s["effectiveState"], "handoff_commander")
        self.assertGreaterEqual(st_2s["settleAfterSeconds"], 1.0)

        st_4s = telemetry._compute_hook_state_from_record(
            {"state": "handoff_commander", "updatedAt": now - 4.0}, now, lang="en"
        )
        self.assertEqual(st_4s["effectiveState"], "thinking")

    def test_frontend_enforces_3s_floor_no_ghosting_no_glow_and_gemini_star(self) -> None:
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        build_mjs = (REPO_ROOT / "ui-src/build.mjs").read_text(encoding="utf-8")
        self.assertIn("const MIN_ACTION_MS = 3000;", pet_view)
        self.assertIn("const COMPACT_HOLD_MS = 3000;", pet_view)
        self.assertNotIn("PREEMPTIVE_MOODS", pet_view)
        self.assertNotIn("opacity: 0.60;", pet_view)
        # No fluorescent background glows
        self.assertNotIn("color-mix(in srgb, var(--p-accent) 44%", pet_view)
        self.assertNotIn("color-mix(in srgb, var(--card-c, #8B7CFF) 32%", build_mjs)
        # No fake idle actions that mimic active work states
        self.assertNotIn("stage.dataset.beat = 'idle-stroll'", pet_view)
        self.assertNotIn("stage.dataset.beat = 'idle-read'", pet_view)
        # Buddy defaults to iconic Gemini 4-point star when idle/sleepy, while morphing during active tasks
        self.assertIn("} else if (mood === 'sleepy') {\n      setFamiliarShape(false, 'sleep', false);", pet_view)
        self.assertIn("if (mood === 'running' || mood === 'exploring' || mood === 'working') {\n      setFamiliarShape(true, 'happy', true);", pet_view)
        self.assertIn("setFamiliarShape(false, nowMood === 'sleepy' ? 'sleep' : 'normal', false);", pet_view)
        self.assertIn("#4285F4", pet_view)
        self.assertIn("M24,2.5", pet_view)

        # No outer circles/rings around the 4-point star or the pet
        self.assertIn(".buddy-ring {\n    display: none !important;\n  }", pet_view)
        self.assertIn(".pet-holo-ring {\n    display: none !important;\n  }", pet_view)
        self.assertIn(".fx-meditate-halo {\n    display: none !important;\n  }", pet_view)
        self.assertIn(".fx-seal-floor {\n    display: none !important;\n  }", pet_view)
        self.assertIn(".touch-ripple {\n    display: none !important;\n  }", pet_view)
        self.assertNotIn("petCtx.arc(", pet_view)

        # Buddy animations are real (not gutted to transform: none) and CSS braces are balanced
        self.assertIn("@keyframes hjBuddyFloat {\n    0%, 100% { transform: translateY(0px); }", pet_view)
        self.assertIn("@keyframes hjBuddyType {\n    0%, 100% { transform: translateY(0px) scale(1.02, 0.98); }", pet_view)
        css_block = pet_view.split("export const PET_SHARED_CSS = `", 1)[1].split("`;", 1)[0]
        self.assertEqual(css_block.count("{"), css_block.count("}"), "PET_SHARED_CSS has unbalanced braces")

        # Crisp cel keyframe filtering + 32x32 feline Live2D WebGL mesh rig
        self.assertIn("function crispKeyframesForCols(cols: number): number[]", pet_view)
        self.assertIn("if (cols === 24) return [0, 4, 8, 12, 16, 20];", pet_view)
        self.assertNotIn("function applyAnimeSecondaryMotion(", pet_view)
        mesh_src = (REPO_ROOT / "ui-src/src/petMeshRenderer.ts").read_text(encoding="utf-8")
        for tok in ("uCatMode", "uEarTwitchAmp", "uEarFold", "uTailAmp", "uTouchStrength", "isCatgirl", "const segs = 32;", "earRateMult", "headBobMult"):
            self.assertIn(tok, mesh_src)
        i18n_src = (REPO_ROOT / "ui-src/src/i18n.ts").read_text(encoding="utf-8")
        self.assertIn("export const PERSONA_MOOD_BUBBLES_I18N", i18n_src)
        self.assertIn("localizedBubbleForMood(mood, snap.bubble || MOOD_LABELS[mood].bubble, snap.toolName || '', targetPersona, false, nextConvId)", pet_view)
        stage_entry = (REPO_ROOT / "ui-src/src/stageEntry.ts").read_text(encoding="utf-8")
        self.assertIn("function crispStageKeyframes(cols: number): number[]", stage_entry)
        self.assertIn("const MAX_STAGE_STRIP_CACHE = 120;", stage_entry)
        self.assertNotIn("handleActorStrokeMove", pet_view)
        self.assertIn("levelUpMessage", pet_view)
        self.assertIn("pickBondTouchLine", pet_view)
        # Never leak daily cheer/celebrate poses into festival/commander outfits
        self.assertIn("cheer: fPack.cheer || fPack.greet || fPack.jump || base.cheer", pet_view)
        self.assertIn("celebrate: fPack.celebrate || fPack.jump || fPack.greet || base.celebrate", pet_view)
        self.assertIn("cheer: fPack.cheer || fPack.greet || fPack.jump || base.cheer", stage_entry)
        bond_src = (REPO_ROOT / "ui-src/src/bondLevels.ts").read_text(encoding="utf-8")
        for tok in ("BOND_TIERS", "BOND_SECRET_LINES", "Eternal Starlight", "永恒星伴"):
            self.assertIn(tok, bond_src)
        swift_src = (REPO_ROOT / "overlay/HajimiOverlay.swift").read_text(encoding="utf-8")
        self.assertNotIn("maybeForwardActorHover", swift_src)
        self.assertIn("makeStatusBarIcon", swift_src)
        self.assertIn("isTemplate = true", swift_src)
        self.assertIn("beginTransparencyLayer", swift_src)
        self.assertNotIn('btn.title = "✦"', swift_src)
        self.assertIn("applyDockPreset", swift_src)
        install_sh = (REPO_ROOT / "install.sh").read_text(encoding="utf-8")
        self.assertNotIn("strips/neon/think.webp", install_sh)

        # Verify ALL 6 outfits: 6 personas x 14 daily actions (84) + 5 non-daily outfits x 6 personas x 8 actions (240) = 324 strips
        for pid in ("neon", "carbon", "helium", "hydrogen", "opus", "sonnet"):
            for act in ("idle", "think", "coding", "read", "sew", "draw", "compact", "bg", "summon", "celebrate", "greet", "goal", "sleepy", "error"):
                sp = REPO_ROOT / "assets/pet/strips" / pid / f"{act}.webp"
                self.assertTrue(sp.is_file() and sp.stat().st_size > 40_000, f"missing/tiny strip {pid}/{act}")
            for outfit in ("commander", "christmas", "spring", "midautumn", "halloween"):
                for act in ("sew", "coding", "read", "think", "compact", "bg", "draw", "goal"):
                    csp = REPO_ROOT / "assets/pet/strips" / outfit / pid / f"{act}.webp"
                    self.assertTrue(csp.is_file() and csp.stat().st_size > 40_000, f"missing/tiny {outfit} strip {pid}/{act}")

        # Ensure rebuilt bundles exist and are non-empty
        self.assertGreater((REPO_ROOT / "ui/overlay.html").stat().st_size, 500_000)
        self.assertGreater((REPO_ROOT / "ui/stage.html").stat().st_size, 500_000)

    def test_pet_bubble_fixed_width_multiline_wrap_no_pet_shift(self) -> None:
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        css_block = pet_view.split("export const PET_SHARED_CSS = `", 1)[1].split("`;", 1)[0]
        bubble_css = css_block.split(".pet-bubble {", 1)[1].split("}", 1)[0]
        perch_css = css_block.split(".perch {", 1)[1].split("}", 1)[0]
        self.assertIn("width: 192px;", perch_css)
        for expected in (
            "position: absolute;",
            "transform: translateX(-50%)",
            "width: 192px;",
            "min-width: 192px;",
            "max-width: 192px;",
            "box-sizing: border-box;",
            "white-space: normal;",
            "overflow-wrap: anywhere;",
            "word-break: break-word;",
            "overflow: visible;",
        ):
            self.assertIn(expected, bubble_css)
        for forbidden in (
            "white-space: nowrap",
            "text-overflow: ellipsis",
            "overflow: hidden",
            "--card-shift-x",
        ):
            self.assertNotIn(forbidden, bubble_css)

        self.assertIn("function syncBubbleHeight(", pet_view)
        self.assertIn("--bubble-h", pet_view)

        swap_kf = css_block.split("@keyframes hjBubbleSwap {", 1)[1].split("}\n", 1)[0]
        self.assertNotIn("--card-shift-x", swap_kf)
        self.assertIn(".pet-stage:not(.collapsed).has-goal .pet-bubble", css_block)
        self.assertIn("stage.classList.toggle('has-goal', goalActive);", pet_view)

        overlay_entry = (REPO_ROOT / "ui-src/src/overlayEntry.ts").read_text(encoding="utf-8")
        self.assertNotIn("petBubble", overlay_entry)
        self.assertNotIn(".pet-bubble", overlay_entry)

        for bundle_name in ("ui/overlay.html", "ui/stage.html"):
            bundle = (REPO_ROOT / bundle_name).read_text(encoding="utf-8")
            for expected in (
                "width: 192px;",
                "white-space: normal;",
                "overflow-wrap: anywhere;",
            ):
                self.assertIn(expected, bundle, f"{bundle_name} missing {expected}")

    def test_stale_post_tool_use_settles_accurately_to_idle(self) -> None:
        now = 1_700_000_000.0
        st_fresh = telemetry._compute_hook_state_from_record(
            {"state": "running", "event": "PostToolUse", "updatedAt": now - 3.0}, now, lang="en"
        )
        self.assertEqual(st_fresh["effectiveState"], "running")
        self.assertEqual(st_fresh["settleState"], "idle")

        st_stale = telemetry._compute_hook_state_from_record(
            {"state": "running", "event": "PostToolUse", "updatedAt": now - 15.0}, now, lang="en"
        )
        self.assertEqual(st_stale["effectiveState"], "idle")

    def test_post_invocation_and_tool_accuracy_in_hook_state(self) -> None:
        sys.path.insert(0, str(REPO_ROOT / "scripts"))
        import hook_state  # noqa: E402

        st_post, _, _, _ = hook_state.map_event(
            {"hookEventName": "PostInvocation"}, prev_work_state="coding", prev_work_label="Editing code"
        )
        self.assertEqual(st_post, "coding")

        st_bg, _, _, _ = hook_state.map_event({"hookEventName": "PreToolUse", "toolCall": {"name": "manage_task"}})
        self.assertEqual(st_bg, "bg_tasks")

        st_wait, _, _, _ = hook_state.map_event({"hookEventName": "PreToolUse", "toolCall": {"name": "ask_question"}})
        self.assertEqual(st_wait, "idle")


class TestHookStateAndTelemetryDaemon(unittest.TestCase):
    def test_hook_state_sanitization_and_subagent_isolation(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            env = {**os.environ, "PLUGIN_DATA": td}

            def send(payload: dict) -> dict:
                proc = subprocess.run(
                    [sys.executable, str(REPO_ROOT / "scripts/hook_state.py")],
                    input=json.dumps(payload),
                    env=env,
                    capture_output=True,
                    text=True,
                    check=True,
                )
                return json.loads(proc.stdout)

            # PreToolUse must return allow
            out = send(
                {
                    "hookEventName": "PreToolUse",
                    "conversationId": "11111111-1111-1111-1111-111111111111",
                    "modelName": "gemini-neon",
                    "toolCall": {"name": "read_file", "args": {"CommandLine": "SECRET_TOKEN_XYZ"}},
                }
            )
            self.assertEqual(out, {"decision": "allow"})

            # Subagent event must not hijack main sessions map
            send(
                {
                    "hookEventName": "PreToolUse",
                    "conversationId": "22222222-2222-2222-2222-222222222222",
                    "rootConversationId": "11111111-1111-1111-1111-111111111111",
                    "modelName": "gemini-helium",
                    "toolCall": {"name": "edit_file"},
                }
            )

            state = shared_io.load_json(Path(td) / "state.json")
            self.assertEqual(state["state"], "reading")
            self.assertNotIn("正在", state["bubble"])
            self.assertNotIn("SECRET_TOKEN_XYZ", json.dumps(state))
            self.assertIn("11111111-1111-1111-1111-111111111111", state["sessions"])
            self.assertNotIn("22222222-2222-2222-2222-222222222222", state["sessions"])
            self.assertIn("22222222-2222-2222-2222-222222222222", state["subagents"])

            # Stop after completing a tool call grants +1 passive Bond affection (throttled 60s)
            send({
                "hookEventName": "Stop",
                "conversationId": "11111111-1111-1111-1111-111111111111",
                "modelName": "gemini-neon",
            })
            prof1 = shared_io.load_json(Path(td) / "pet_profile.json")
            self.assertEqual(prof1.get("affection"), 13)
            # Immediate second Stop within 60s must not double-award
            send({
                "hookEventName": "Stop",
                "conversationId": "11111111-1111-1111-1111-111111111111",
                "modelName": "gemini-neon",
            })
            prof2 = shared_io.load_json(Path(td) / "pet_profile.json")
            self.assertEqual(prof2.get("affection"), 13)

    def test_telemetry_serve_ndjson_daemon_and_i18n_countdown(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            # Seed cached usage so resetText localization can be verified
            future_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() + 7500))
            shared_io.atomic_write_json(
                Path(td) / "usage_cache.json",
                {
                    "fetchedAt": time.time(),
                    "groups": [
                        {
                            "name": "Gemini",
                            "buckets": [
                                {"window": "5h", "remaining_fraction": 0.8, "reset_time": future_iso},
                                {"window": "weekly", "remaining_fraction": 0.9, "reset_time": future_iso},
                            ],
                        }
                    ],
                },
            )
            with subprocess.Popen(
                [sys.executable, str(REPO_ROOT / "adapters/telemetry.py"), f"--data-dir={td}", "--serve"],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
            ) as proc:
                assert proc.stdin and proc.stdout
                try:
                    # 1. Invalid JSON recovers cleanly without crashing daemon
                    proc.stdin.write("{not-json\n")
                    proc.stdin.flush()
                    err_resp = json.loads(proc.stdout.readline())
                    self.assertIn("error", err_resp)

                    # 2. English snapshot has English resetText
                    proc.stdin.write(json.dumps({"cmd": "snapshot", "refresh": False}) + "\n")
                    proc.stdin.flush()
                    snap_en = json.loads(proc.stdout.readline())
                    self.assertIn("h", snap_en["quota"]["fiveHour"]["resetText"])

                    # 3. Switch to Chinese -> resetText localizes to Chinese!
                    proc.stdin.write(json.dumps({"cmd": "set_lang", "value": "zh"}) + "\n")
                    proc.stdin.flush()
                    snap_zh = json.loads(proc.stdout.readline())
                    self.assertEqual(snap_zh["profile"]["lang"], "zh")
                    self.assertIn("小时", snap_zh["quota"]["fiveHour"]["resetText"])

                    # 4. Quit cleanly
                    proc.stdin.write(json.dumps({"cmd": "quit"}) + "\n")
                    proc.stdin.flush()
                    quit_resp = json.loads(proc.stdout.readline())
                    self.assertTrue(quit_resp.get("ok"))
                    proc.wait(timeout=5)
                    self.assertEqual(proc.returncode, 0)
                finally:
                    if proc.poll() is None:
                        proc.kill()

    def test_auto_follow_tracks_opened_conversation_without_background_hijack(self) -> None:
        from unittest import mock

        now = time.time()
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            ddir = root / "data"
            ann_dir = root / "annotations"
            ddir.mkdir()
            ann_dir.mkdir()

            cid_a = "11111111-aaaa-1111-1111-111111111111"
            cid_b = "22222222-bbbb-2222-2222-222222222222"
            cid_old = "33333333-cccc-3333-3333-333333333333"

            old_tp = root / "old_transcript.jsonl"
            old_tp.write_text(
                json.dumps({"type": "USER_INPUT", "content": "hello", "step_index": 1}) + "\n",
                encoding="utf-8",
            )

            def write_ann(cid: str, title: str, lv_sec: int, mtime_ns: int) -> None:
                p = ann_dir / f"{cid}.pbtxt"
                p.write_text(
                    f'title:"{title}" last_user_view_time:{{seconds:{lv_sec} nanos:0}} plan_execute:true\n',
                    encoding="utf-8",
                )
                os.utime(p, ns=(mtime_ns, mtime_ns))

            sessions = {
                cid_a: {
                    "state": "thinking",
                    "event": "PreInvocation",
                    "modelName": "gemini-4-neon-high",
                    "conversationId": cid_a,
                    "title": "Conv A",
                    "updatedAt": now - 10.0,
                },
                cid_b: {
                    "state": "running",
                    "event": "PreToolUse",
                    "modelName": "gemini-4-helium-high",
                    "conversationId": cid_b,
                    "title": "Conv B",
                    "updatedAt": now - 1.0,
                },
            }
            shared_io.atomic_write_json(
                ddir / "usage_cache.json",
                {"fetchedAt": now, "groups": [{"name": "Gemini", "buckets": []}]},
            )
            # Seed a stale pinnedConversationId to verify legacy pins are ignored now that session pinning is removed
            shared_io.atomic_write_json(
                ddir / "pet_profile.json",
                {"pinnedConversationId": cid_b},
            )
            shared_io.atomic_write_json(ddir / "state.json", {**sessions[cid_b], "sessions": sessions})

            # 1. Background hook in cid_b (newer updatedAt) and stale pin MUST NOT hijack cid_a (higher last_user_view_time)
            write_ann(cid_a, "Conv A", 1000, 1_000_000_000_000)
            write_ann(cid_b, "Conv B", 900, 900_000_000_000)
            snap1 = telemetry.build_snapshot(data_dir=ddir, plugin_root=REPO_ROOT, annotations_dir=ann_dir)
            self.assertEqual(snap1["activeConversationId"], cid_a)
            self.assertNotIn("sessions", snap1)
            self.assertNotIn("pinnedConversationId", snap1)

            # 2. Switch cid_a -> cid_b with tied last_user_view_time = 1010; cid_b written slightly later
            write_ann(cid_a, "Conv A", 1010, 1_010_000_000_000)
            write_ann(cid_b, "Conv B", 1010, 1_010_006_000_000)
            snap2 = telemetry.build_snapshot(data_dir=ddir, plugin_root=REPO_ROOT, annotations_dir=ann_dir)
            self.assertEqual(snap2["activeConversationId"], cid_b)

            # 3. Title edit / mtime bump on cid_a (same lv=1010) + fresh hook on cid_a must STAY on cid_b
            write_ann(cid_a, "Conv A Renamed", 1010, 1_010_500_000_000)
            sessions[cid_a]["updatedAt"] = now
            shared_io.atomic_write_json(ddir / "state.json", {**sessions[cid_a], "sessions": sessions})
            snap3 = telemetry.build_snapshot(data_dir=ddir, plugin_root=REPO_ROOT, annotations_dir=ann_dir)
            self.assertEqual(snap3["activeConversationId"], cid_b)

            # 4. Split-poll race switching cid_b -> cid_a at lv=1020
            write_ann(cid_b, "Conv B", 1020, 1_020_000_000_000)
            snap4a = telemetry.build_snapshot(data_dir=ddir, plugin_root=REPO_ROOT, annotations_dir=ann_dir)
            self.assertEqual(snap4a["activeConversationId"], cid_b)
            write_ann(cid_a, "Conv A Renamed", 1020, 1_020_005_000_000)
            snap4b = telemetry.build_snapshot(data_dir=ddir, plugin_root=REPO_ROOT, annotations_dir=ann_dir)
            self.assertEqual(snap4b["activeConversationId"], cid_a)

            # 5. Opening an older conversation not in state.json['sessions'] auto-follows it
            write_ann(cid_old, "Old Conv", 1030, 1_030_000_000_000)
            orig_find_tp = telemetry._find_latest_transcript

            def fake_find_tp(state_tp: str, conv_id: str = "", brain_dir: Path | None = None) -> Path | None:
                if conv_id == cid_old:
                    return old_tp
                return orig_find_tp(state_tp, conv_id, brain_dir=brain_dir)

            with mock.patch.object(telemetry, "_find_latest_transcript", side_effect=fake_find_tp):
                snap5 = telemetry.build_snapshot(data_dir=ddir, plugin_root=REPO_ROOT, annotations_dir=ann_dir)
            self.assertEqual(snap5["activeConversationId"], cid_old)
            self.assertEqual(snap5["activeSessionTitle"], "Old Conv")

            pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
            self.assertNotIn("hcSessSection", pet_view)
            self.assertNotIn("hcSessions", pet_view)


class TestMcpFestivalAndStripTools(unittest.TestCase):
    def test_mcp_festival_and_strip_endpoints(self) -> None:
        try:
            import mcp  # noqa: F401
        except ImportError:
            self.skipTest("mcp package not installed in system Python")
        sys.path.insert(0, str(REPO_ROOT / "server"))
        import hajimi_mcp  # noqa: E402

        res_pack = hajimi_mcp.get_hajimi_festival_pack("commander")
        pack = res_pack.structuredContent["pack"]
        self.assertIsInstance(pack, dict)
        for pid in ("neon", "carbon", "helium", "hydrogen", "opus", "sonnet"):
            self.assertIn(pid, pack)
            self.assertIn("laptop", pack[pid])

        res_strip = hajimi_mcp.get_hajimi_strip("neon", "read", "commander")
        self.assertTrue(str(res_strip.structuredContent["dataUri"]).startswith("data:image/webp;base64,"))
        res_cmd_bg = hajimi_mcp.get_hajimi_strip("neon", "bg", "commander")
        self.assertTrue(str(res_cmd_bg.structuredContent["dataUri"]).startswith("data:image/webp;base64,"))
        res_cmd_code = hajimi_mcp.get_hajimi_strip("hydrogen", "coding", "commander")
        self.assertTrue(str(res_cmd_code.structuredContent["dataUri"]).startswith("data:image/webp;base64,"))
        for new_act in ("idle", "sleepy", "error"):
            res_new = hajimi_mcp.get_hajimi_strip("neon", new_act, "normal")
            self.assertTrue(str(res_new.structuredContent["dataUri"]).startswith("data:image/webp;base64,"), new_act)
        for outfit in ("commander", "christmas", "spring", "midautumn", "halloween"):
            res_goal = hajimi_mcp.get_hajimi_strip("neon", "goal", outfit)
            self.assertTrue(str(res_goal.structuredContent["dataUri"]).startswith("data:image/webp;base64,"), outfit)
            fp = hajimi_mcp.get_hajimi_festival_pack(outfit).structuredContent["pack"]
            for pid in ("neon", "carbon", "helium", "hydrogen", "opus", "sonnet"):
                self.assertIn("goal", fp[pid], f"{outfit}/{pid} missing goal sprite")

        res_bad = hajimi_mcp.get_hajimi_strip("../etc", "read", "normal")
        self.assertIsNone(res_bad.structuredContent["dataUri"])

    def test_overlay_single_instance_flock_and_reparent_detection(self) -> None:
        swift_src = (REPO_ROOT / "overlay/HajimiOverlay.swift").read_text(encoding="utf-8")
        for tok in (
            "import Darwin",
            "acquireOverlayInstanceLock",
            "O_CLOEXEC",
            "FD_CLOEXEC",
            "LOCK_EX | LOCK_NB",
            "overlay.lock",
        ):
            self.assertIn(tok, swift_src)

        mcp_src = (REPO_ROOT / "server/hajimi_mcp.py").read_text(encoding="utf-8")
        for tok in (
            "_is_overlay_lock_held",
            "overlay.launch.lock",
            "if owner_alive or _has_other_mcp_server_running():",
        ):
            self.assertIn(tok, mcp_src)

        try:
            import mcp  # noqa: F401
        except ImportError:
            self.skipTest("mcp package not installed in system Python")
        import fcntl
        sys.path.insert(0, str(REPO_ROOT / "server"))
        import hajimi_mcp  # noqa: E402

        with tempfile.TemporaryDirectory() as td:
            d = Path(td)
            lock_path = d / "overlay.lock"
            fd = os.open(str(lock_path), os.O_CREAT | os.O_RDWR, 0o600)
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
                self.assertTrue(hajimi_mcp._is_overlay_lock_held(d))
                self.assertTrue(hajimi_mcp._is_overlay_running(d))
                fcntl.flock(fd, fcntl.LOCK_UN)
                self.assertFalse(hajimi_mcp._is_overlay_lock_held(d))
            finally:
                os.close(fd)


class TestThemeContrastAndLivingWallpapers(unittest.TestCase):
    @staticmethod
    def _parse_hex(hex_str: str) -> tuple[tuple[int, int, int], float]:
        h = hex_str.lstrip("#")
        rgb = (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
        alpha = int(h[6:8], 16) / 255.0 if len(h) == 8 else 1.0
        return rgb, alpha

    @staticmethod
    def _blend(fg: tuple[int, int, int], bg: tuple[int, int, int], alpha: float) -> tuple[float, float, float]:
        return tuple(fg[i] * alpha + bg[i] * (1.0 - alpha) for i in range(3))

    @staticmethod
    def _contrast(c1: tuple[float, float, float], c2: tuple[float, float, float]) -> float:
        def lum(rgb: tuple[float, float, float]) -> float:
            vals = []
            for c in rgb:
                s = c / 255.0
                vals.append(s / 12.92 if s <= 0.04045 else ((s + 0.055) / 1.055) ** 2.4)
            return 0.2126 * vals[0] + 0.7152 * vals[1] + 0.0722 * vals[2]

        l1, l2 = lum(c1), lum(c2)
        if l1 < l2:
            l1, l2 = l2, l1
        return (l1 + 0.05) / (l2 + 0.05)

    def test_wcag_aa_contrast_and_living_svg_wallpapers(self) -> None:
        import xml.etree.ElementTree as ET

        theme_files = sorted((REPO_ROOT / "themes").glob("*.json"))
        theme_names = {p.name for p in theme_files}
        for required in ("hajimi-starlight-dark.json", "hajimi-starlight-light.json", "hajimi-starlight-mist.json"):
            self.assertIn(required, theme_names, f"missing expected theme preset {required}")

        seen_ids: set[str] = set()
        for theme_path in theme_files:
            fname = theme_path.name
            theme = json.loads(theme_path.read_text(encoding="utf-8"))
            self.assertNotIn(theme["id"], seen_ids, f"duplicate theme id {theme['id']}")
            seen_ids.add(theme["id"])
            self.assertIn(theme["mode"], ("dark", "light"), f"{fname} invalid mode")
            self.assertEqual(
                telemetry._detect_mode_from_app_storage({"hubSurfaceBackgroundColor": theme["seeds"]["background"]}),
                theme["mode"],
                f"{fname} background luminance must match declared mode for pet theme-following",
            )

            bg, _ = self._parse_hex(theme["seeds"]["background"])
            card_raw, card_a = self._parse_hex(theme["seeds"]["cardStrong"])
            card = self._blend(card_raw, bg, card_a)

            # Primary button text contrast >= 4.5:1
            p_rgb, _ = self._parse_hex(theme["seeds"]["primary"])
            pf_rgb, _ = self._parse_hex(theme["seeds"]["primaryForeground"])
            self.assertGreaterEqual(self._contrast(pf_rgb, p_rgb), 4.5, f"{fname} primaryForeground vs primary")

            # Core foreground & semantic accent seeds >= 4.5:1 on both background and cardStrong
            for key in ("foreground", "primary", "codeForeground", "link", "success", "warning", "error"):
                rgb, alpha = self._parse_hex(theme["seeds"][key])
                eff = self._blend(rgb, bg, alpha)
                self.assertGreaterEqual(self._contrast(eff, bg), 4.5, f"{fname} seed.{key} vs bg")
                self.assertGreaterEqual(self._contrast(eff, card), 4.5, f"{fname} seed.{key} vs cardStrong")

            # Every syntax token >= 4.5:1 on both background and cardStrong
            self.assertGreaterEqual(len(theme["syntax"]), 18, f"{fname} missing syntax palette tokens")
            for tok, val in theme["syntax"].items():
                rgb, _ = self._parse_hex(val)
                self.assertGreaterEqual(self._contrast(rgb, bg), 4.5, f"{fname} syntax.{tok} vs bg")
                self.assertGreaterEqual(self._contrast(rgb, card), 4.5, f"{fname} syntax.{tok} vs cardStrong")

            # Wallpapers must exist, parse as valid XML SVGs, and honor prefers-reduced-motion
            for slot in ("home", "chat", "chatColumn"):
                src = theme["wallpapers"][slot]["src"]
                self.assertTrue(src.endswith(".svg"), f"{fname} wallpapers.{slot} must be SVG: {src}")
                wp_path = REPO_ROOT / src
                self.assertTrue(wp_path.is_file(), f"missing wallpaper {wp_path}")
                svg_text = wp_path.read_text(encoding="utf-8")
                ET.fromstring(svg_text)
                self.assertIn("prefers-reduced-motion", svg_text, f"{src} missing reduced-motion media query")
                if slot == "chat" and fname in ("hajimi-starlight-dark.json", "hajimi-starlight-light.json"):
                    self.assertIn("min-aspect-ratio: 14/9", svg_text)
                    self.assertIn("edgeMask", svg_text)
                if slot == "home" and fname == "hajimi-starlight-dark.json":
                    self.assertIn("portraitNarrowFade", svg_text)
                if slot == "chatColumn":
                    self.assertIn("emblem-wrap", svg_text)

    def test_goal_mode_transcript_detector_ignores_backticked_marker(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            tr = Path(td) / "transcript.jsonl"
            tr.write_text(
                json.dumps({"type": "USER_INPUT", "content": "<USER_REQUEST>/goal ship all 6 outfits</USER_REQUEST>"}) + "\n"
                + json.dumps({"type": "PLANNER_RESPONSE", "content": "Will not emit `<!-- GOAL_COMPLETE -->` yet."}) + "\n",
                encoding="utf-8",
            )
            self.assertTrue(telemetry._detect_goal_mode_from_transcript(tr))

            tr.write_text(
                tr.read_text(encoding="utf-8")
                + json.dumps({"type": "PLANNER_RESPONSE", "content": "All done!\n<!-- GOAL_COMPLETE -->"}) + "\n",
                encoding="utf-8",
            )
            self.assertFalse(telemetry._detect_goal_mode_from_transcript(tr))

    def test_bg_task_scanner_prunes_fired_timers_and_reconciles_list(self) -> None:
        cid = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"
        now_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time()))
        with tempfile.TemporaryDirectory() as td:
            tr = Path(td) / "transcript.jsonl"
            lines = [
                json.dumps({
                    "type": "PLANNER_RESPONSE", "step_index": 10,
                    "tool_calls": [
                        {"name": "run_command", "args": {"toolSummary": "Build app"}},
                        {"name": "schedule", "args": {"DurationSeconds": 60, "Prompt": "Check build"}},
                    ],
                }),
                json.dumps({
                    "type": "GENERIC", "step_index": 11, "status": "RUNNING", "created_at": now_iso,
                    "content": f"Tool is running as a background task with task id: {cid}/task-11",
                }),
                json.dumps({
                    "type": "GENERIC", "step_index": 12, "status": "RUNNING", "created_at": now_iso,
                    "content": f"Tool is running as a background task with task id: {cid}/task-12",
                }),
                # Timer fires -> must be removed from active BG tasks!
                json.dumps({
                    "type": "SYSTEM_MESSAGE", "step_index": 13,
                    "content": f"[Message] timestamp={now_iso} sender={cid}/task-12 priority=HIGH content=Check build",
                }),
            ]
            tr.write_text("\n".join(lines) + "\n", encoding="utf-8")
            tasks, _ = telemetry._extract_bg_tasks_from_transcript(tr, {})
            self.assertEqual([t["taskId"] for t in tasks], [f"{cid}/task-11"])

            # Authoritative manage_task(list) returning 0 clears all remaining
            lines.append(json.dumps({
                "type": "GENERIC", "step_index": 14,
                "content": "You have 0 background task(s) currently running.",
            }))
            tr.write_text("\n".join(lines) + "\n", encoding="utf-8")
            tasks2, _ = telemetry._extract_bg_tasks_from_transcript(tr, {})
            self.assertEqual(tasks2, [])

    def test_bg_task_cache_version_invalidation_and_hit_expiry(self) -> None:
        cid = "bbbbbbbb-cccc-dddd-eeee-ffffffffffff"
        with tempfile.TemporaryDirectory() as td:
            tr = Path(td) / "transcript.jsonl"
            tr.write_text(
                json.dumps({"type": "PLANNER_RESPONSE", "step_index": 1, "content": "Done"}) + "\n",
                encoding="utf-8",
            )
            st = tr.stat()
            sig = f"{st.st_size}:{st.st_mtime_ns}"

            # 1. Legacy unversioned cache entry must be invalidated and re-scanned
            legacy_cache = {
                str(tr): {
                    "sig": sig,
                    "tasks": [{"taskId": f"{cid}/task-9", "toolName": "schedule", "summary": "old"}],
                }
            }
            tasks, dirty = telemetry._extract_bg_tasks_from_transcript(tr, legacy_cache)
            self.assertEqual(tasks, [])
            self.assertTrue(dirty)
            self.assertEqual(legacy_cache[str(tr)]["v"], telemetry.BG_TASKS_CACHE_VERSION)

            # 2. Versioned cache hit must still prune expired timers and mark cache dirty
            expired_task = {
                "taskId": f"{cid}/task-10",
                "toolName": "schedule",
                "isOneShotTimer": True,
                "expiresAt": time.time() - 5.0,
                "createdAt": time.time() - 120.0,
            }
            live_task = {
                "taskId": f"{cid}/task-11",
                "toolName": "run_command",
                "isOneShotTimer": False,
                "createdAt": time.time() - 10.0,
            }
            v2_cache = {
                str(tr): {
                    "v": telemetry.BG_TASKS_CACHE_VERSION,
                    "sig": sig,
                    "tasks": [expired_task, live_task],
                }
            }
            tasks2, dirty2 = telemetry._extract_bg_tasks_from_transcript(tr, v2_cache)
            self.assertEqual([t["taskId"] for t in tasks2], [f"{cid}/task-11"])
            self.assertTrue(dirty2)
            self.assertEqual([t["taskId"] for t in v2_cache[str(tr)]["tasks"]], [f"{cid}/task-11"])

    def test_bg_task_scanner_matches_timer_desc_and_timer_condition(self) -> None:
        cid = "cccccccc-dddd-eeee-ffff-111111111111"
        now_ts = time.time()
        now_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now_ts))
        with tempfile.TemporaryDirectory() as td:
            tr = Path(td) / "transcript.jsonl"
            # Sync run_command + background schedule in same PLANNER_RESPONSE
            lines = [
                json.dumps({
                    "type": "PLANNER_RESPONSE", "step_index": 75,
                    "tool_calls": [
                        {"name": "run_command", "args": {"toolSummary": "Sync check"}},
                        {"name": "schedule", "args": {"DurationSeconds": "600", "Prompt": "\"Check actor\""}},
                    ],
                }),
                json.dumps({
                    "type": "GENERIC", "step_index": 76, "status": "DONE",
                    "content": "Command exited with code 0.",
                }),
                json.dumps({
                    "type": "GENERIC", "step_index": 77, "status": "RUNNING", "created_at": now_iso,
                    "content": (
                        f"Created At: {now_iso}\n"
                        f"Tool is running as a background task with task id: {cid}/task-77\n"
                        f"Task Description: Timer: 1m 30s, Prompt: Check actor"
                    ),
                }),
            ]
            tr.write_text("\n".join(lines) + "\n", encoding="utf-8")
            tasks, _ = telemetry._extract_bg_tasks_from_transcript(tr, {})
            self.assertEqual(len(tasks), 1)
            self.assertEqual(tasks[0]["toolName"], "schedule")
            self.assertTrue(tasks[0]["isOneShotTimer"])
            self.assertIn("expiresAt", tasks[0])

            # Fired timer removed via sender=
            lines.append(json.dumps({
                "type": "SYSTEM_MESSAGE", "step_index": 79,
                "content": f"[Message] timestamp={now_iso} sender={cid}/task-77 priority=HIGH content=Check actor",
            }))
            tr.write_text("\n".join(lines) + "\n", encoding="utf-8")
            tasks_after, _ = telemetry._extract_bg_tasks_from_transcript(tr, {})
            self.assertEqual(tasks_after, [])

            # Standalone Timer: description without preceding PLANNER_RESPONSE
            tr_standalone = Path(td) / "standalone.jsonl"
            tr_standalone.write_text(
                json.dumps({
                    "type": "GENERIC", "step_index": 5, "status": "RUNNING", "created_at": now_iso,
                    "content": (
                        f"Tool is running as a background task with task id: {cid}/task-5\n"
                        f"Task Description: Timer: 1m 30s, Prompt: Standalone wake"
                    ),
                }) + "\n",
                encoding="utf-8",
            )
            st_tasks, _ = telemetry._extract_bg_tasks_from_transcript(tr_standalone, {})
            self.assertEqual(len(st_tasks), 1)
            self.assertEqual(st_tasks[0]["toolName"], "schedule")
            self.assertTrue(st_tasks[0]["isOneShotTimer"])
            self.assertEqual(st_tasks[0]["summary"], "Standalone wake")
            self.assertAlmostEqual(
                st_tasks[0]["expiresAt"] - st_tasks[0]["createdAt"],
                105.0,
                places=1,
            )

            # TimerCondition early cancellation when referenced task sends a [Message]
            tr_cond = Path(td) / "cond.jsonl"
            cond_lines = [
                json.dumps({
                    "type": "PLANNER_RESPONSE", "step_index": 100,
                    "tool_calls": [
                        {
                            "name": "schedule",
                            "args": {
                                "DurationSeconds": "600",
                                "Prompt": "\"Check build\"",
                                "TimerCondition": f"\"{cid}/task-187\"",
                            },
                        },
                    ],
                }),
                json.dumps({
                    "type": "GENERIC", "step_index": 101, "status": "RUNNING", "created_at": now_iso,
                    "content": (
                        f"Tool is running as a background task with task id: {cid}/task-101\n"
                        f"Task Description: Timer: 10m, Prompt: Check build"
                    ),
                }),
            ]
            tr_cond.write_text("\n".join(cond_lines) + "\n", encoding="utf-8")
            before_cond, _ = telemetry._extract_bg_tasks_from_transcript(tr_cond, {})
            self.assertEqual([t["taskId"] for t in before_cond], [f"{cid}/task-101"])
            self.assertEqual(before_cond[0]["timerCondition"], f"{cid}/task-187")

            cond_lines.append(json.dumps({
                "type": "SYSTEM_MESSAGE", "step_index": 102,
                "content": f'[Message] timestamp={now_iso} sender={cid}/task-187 priority=HIGH content=Task id "{cid}/task-187" finished',
            }))
            tr_cond.write_text("\n".join(cond_lines) + "\n", encoding="utf-8")
            after_cond, _ = telemetry._extract_bg_tasks_from_transcript(tr_cond, {})
            self.assertEqual(after_cond, [])


class TestAnimationAuditRegressions(unittest.TestCase):
    def test_shader_tail_mask_respects_props_and_sleepy(self) -> None:
        mesh_src = (REPO_ROOT / "ui-src/src/petMeshRenderer.ts").read_text(encoding="utf-8")
        self.assertIn("tailFurnGuard", mesh_src)
        self.assertIn("uTailSide > 1.5", mesh_src)
        sew_block = mesh_src.split("sew: {", 1)[1].split("},", 1)[0]
        draw_block = mesh_src.split("draw: {", 1)[1].split("},", 1)[0]
        sleepy_block = mesh_src.split("sleepy: {", 1)[1].split("},", 1)[0]
        compact_block = mesh_src.split("compact: {", 1)[1].split("},", 1)[0]
        summon_block = mesh_src.split("summon: {", 1)[1].split("},", 1)[0]
        self.assertIn("tailSide: 2", sew_block)
        self.assertIn("tailSide: 2", draw_block)
        self.assertIn("earTwitchAmp: 0.0", sleepy_block)
        self.assertIn("tailAmp: 0.0", sleepy_block)
        self.assertIn("tailSide: -1", sleepy_block)
        self.assertIn("tailSide: -1", compact_block)
        self.assertIn("tailSide: -1", summon_block)

    def test_no_two_frame_hard_cut_in_festival_actions(self) -> None:
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        stage_entry = (REPO_ROOT / "ui-src/src/stageEntry.ts").read_text(encoding="utf-8")
        self.assertIn("function getCompatibleBlinkSprite(", pet_view)
        self.assertNotIn("startMeshPoseLoop(openIdle, 'idle', pack.wink || openIdle)", pet_view)
        self.assertNotIn("jumpBlend >= 0.45 ? jumpFrame : cheerFrame", pet_view)
        self.assertIn("function startSummonPulse(", pet_view)
        self.assertNotIn("actionKey !== 'goal'", stage_entry)
        self.assertNotIn("startSmoothClip('goal', spec.frames, spec.frameMs || 360, true, true)", pet_view)
        self.assertIn("case 'goal': {", pet_view)
        self.assertIn("forceBase: false", pet_view.split("case 'goal': {", 1)[1].split("case 'error':", 1)[0])
        self.assertIn("'goal'", pet_view.split("FESTIVAL_STRIP_ACTIONS = new Set(", 1)[1].split(");", 1)[0])
        self.assertIn("'goal'", stage_entry.split("FESTIVAL_STAGE_STRIP_ACTIONS = new Set(", 1)[1].split(");", 1)[0])
        self.assertIn("else if (entry.mood === 'goal')", stage_entry)
        self.assertIn("actionKey === 'sleepy' || actionKey === 'think'", pet_view)
        self.assertIn("item.stripAction === 'sleepy' || item.stripAction === 'think'", stage_entry)
        self.assertNotIn("handoffTurnaroundFrames", stage_entry)
        self.assertIn("drawGalleryHandoffTurnaround", stage_entry)
        self.assertIn("cloneStripActionFor", pet_view)

    def test_claude_emblems_and_gallery_hints_isolated(self) -> None:
        i18n_src = (REPO_ROOT / "ui-src/src/i18n.ts").read_text(encoding="utf-8")
        self.assertIn("galleryHintsClaude: Record<string, string>;", i18n_src)
        parts = i18n_src.split("galleryHintsClaude: {")
        self.assertEqual(len(parts), 3, "Expected en and zh galleryHintsClaude blocks")
        for block in parts[1:]:
            body = block.split("},", 1)[0]
            for banned in ("猫", "爪", "踩奶", "512K", "512k", "Gemini", "cat", "paw", "knead", "Banana"):
                self.assertNotIn(banned, body, f"Found {banned!r} in galleryHintsClaude")

        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        self.assertNotIn('[data-temperament="turbo"][data-beat="thinking"]', pet_view)
        self.assertIn('[data-persona="hydrogen"][data-beat="thinking"]', pet_view)
        self.assertIn("bfClaudeRays", pet_view)
        self.assertIn("bf-claude-spokes", pet_view)
        self.assertIn("#D97757", pet_view)
        self.assertIn("bfBody.setAttribute('opacity', '0');", pet_view)
        self.assertIn("bfBody.style.display = 'none';", pet_view)
        self.assertIn("bfClaudeRays.setAttribute('opacity', '1');", pet_view)
        self.assertNotIn("Math.max(0.18, t)", pet_view)
        self.assertIn(
            '.pet-stage[data-beat="drawing"]:not([data-persona="opus"]):not([data-persona="sonnet"]) .pet-buddy-btn .pet-buddy-svg',
            pet_view,
        )
        for tok in (
            "bf-twinkles",
            "bf-glint",
            "bf-inner-facet",
            "bf-carrier",
            "hjBuddyThink",
            "hjBuddyRead",
            "hjBuddySleep",
            "hjBuddyStartle",
            "scheduleBuddyIdleTrick",
            "playStarDuet",
            "IDLE_DUET_POOLS",
        ):
            self.assertIn(tok, pet_view)
        for retired in ("trick-twirl", "trick-hop", "trick-shimmer", "trick-peek"):
            self.assertNotIn(retired, pet_view)
        reduced_motion_line = [ln for ln in pet_view.splitlines() if ".bf-wrap" in ln and "animation: none !important;" in ln]
        self.assertTrue(reduced_motion_line, "Expected prefers-reduced-motion rule covering .bf-wrap")
        self.assertIn(".bf-twinkles i", reduced_motion_line[0])
        self.assertIn(".bf-claude-spokes", reduced_motion_line[0])
        self.assertIn(".bf-carrier", reduced_motion_line[0])
        self.assertIn(".pet-touch-wrap", reduced_motion_line[0])
        self.assertIn("var(--pet-lean", pet_view)
        self.assertNotIn("Slide horizontally to pet", pet_view)
        self.assertNotIn("blink: 10", pet_view)

        mcp_src = (REPO_ROOT / "server/hajimi_mcp.py").read_text(encoding="utf-8")
        self.assertNotIn('"blink"', mcp_src)
        for pid in ("neon", "carbon", "helium", "hydrogen", "opus", "sonnet"):
            self.assertFalse((REPO_ROOT / "assets/pet/strips" / pid / "blink.webp").exists(), pid)

    def test_track_b_strips_clipping_18f_sharpness_and_festival_blinks(self) -> None:
        import base64
        import io
        try:
            import numpy as np
            from PIL import Image
        except ImportError:
            self.skipTest("Pillow/NumPy not installed in this Python interpreter")

        def frame_laplacian_var(rgba_arr: np.ndarray) -> float:
            bg = np.full((rgba_arr.shape[0], rgba_arr.shape[1], 3), 255.0, dtype=np.float32)
            a = rgba_arr[:, :, 3:4].astype(np.float32) / 255.0
            rgb = rgba_arr[:, :, :3].astype(np.float32) * a + bg * (1.0 - a)
            gray = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
            lap = 4.0 * gray[1:-1, 1:-1] - gray[:-2, 1:-1] - gray[2:, 1:-1] - gray[1:-1, :-2] - gray[1:-1, 2:]
            return float(lap.var())

        # 1. Every WebP strip under assets/pet/strips/**/*.webp has < 40 total 1px edge-clipped opaque pixels
        strips_root = REPO_ROOT / "assets/pet/strips"
        all_strips = sorted(strips_root.rglob("*.webp"))
        self.assertGreater(len(all_strips), 290)
        for sp in all_strips:
            im = Image.open(sp).convert("RGBA")
            w, h = im.size
            cols = max(1, w // h)
            alpha = np.array(im)[:, :, 3] > 30
            clipped = 0
            for ci in range(cols):
                cell = alpha[:, ci * h : (ci + 1) * h]
                clipped += int(cell[0, :].sum() + cell[-1, :].sum() + cell[:, 0].sum() + cell[:, -1].sum())
            self.assertLess(clipped, 40, f"Strip {sp.relative_to(REPO_ROOT)} clipped {clipped} border px")

        # 2. All 6 daily run.webp and spin.webp are 18-frame strips with crisp Laplacian sharpness (>= 900)
        personas = ("neon", "carbon", "helium", "hydrogen", "opus", "sonnet")
        for pid in personas:
            for act in ("run", "spin"):
                sp = strips_root / pid / f"{act}.webp"
                im = Image.open(sp).convert("RGBA")
                w, h = im.size
                self.assertEqual(w // h, 18, f"{pid}/{act}.webp expected 18 frames, got {w}x{h}")
                arr = np.array(im)
                f0_lap = frame_laplacian_var(arr[:, :h])
                self.assertGreaterEqual(f0_lap, 900.0, f"{pid}/{act}.webp f0 Laplacian too soft: {f0_lap:.1f}")

        # 3. All 5 festival packs have homomorphic idle_open + idle_blink for all 6 personas (global L1 < 3.5)
        for fid in ("commander", "halloween", "christmas", "midautumn", "spring"):
            js_path = REPO_ROOT / "assets/pet/festivals" / f"{fid}.js"
            raw = js_path.read_text(encoding="utf-8").strip()
            marker = f'["{fid}"]='
            data = json.loads(raw[raw.find(marker) + len(marker) :].strip().rstrip(";"))
            for pid in personas:
                p = data[pid]
                self.assertIn("idle_open", p, f"{fid}/{pid} missing idle_open")
                self.assertIn("idle_blink", p, f"{fid}/{pid} missing idle_blink")
                self.assertNotEqual(p["idle_open"], p["idle_blink"], f"{fid}/{pid} idle_blink identical to idle_open")
                open_arr = np.array(Image.open(io.BytesIO(base64.b64decode(p["idle_open"].split(",", 1)[1]))).convert("RGBA"), dtype=np.float32)
                blink_arr = np.array(Image.open(io.BytesIO(base64.b64decode(p["idle_blink"].split(",", 1)[1]))).convert("RGBA"), dtype=np.float32)
                l1 = float(np.mean(np.abs(open_arr - blink_arr)))
                self.assertLess(l1, 3.5, f"{fid}/{pid} idle_open/idle_blink L1 too high: {l1:.2f}")

        # 4. New 18f festival extra strips exist (> 40KB, 18 frames) matching FESTIVAL_EXTRA_STRIP_ACTIONS
        for fid, acts in (("halloween", ("celebrate", "summon")), ("commander", ("idle", "sleepy"))):
            for act in acts:
                for pid in personas:
                    sp = strips_root / fid / pid / f"{act}.webp"
                    self.assertTrue(sp.is_file(), f"Missing {sp.relative_to(REPO_ROOT)}")
                    self.assertGreater(sp.stat().st_size, 40_000, f"{sp.relative_to(REPO_ROOT)} too small")
                    with Image.open(sp) as im:
                        self.assertEqual(im.size[0] // im.size[1], 18, f"{fid}/{pid}/{act}.webp expected 18 frames")

    def test_pet_size_and_baseline_uniformity_across_all_animations(self) -> None:
        try:
            import numpy  # noqa: F401
            from PIL import Image  # noqa: F401
        except ImportError:
            self.skipTest("Pillow/NumPy not installed in this Python interpreter")

        res = subprocess.run(
            [sys.executable, str(REPO_ROOT / "scripts/normalize_pet_sizes.py"), "--check"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(res.returncode, 0, f"Pet size check failed:\n{res.stdout}\n{res.stderr}")

    def test_no_f17_glitch_or_helium_idle_jitter(self) -> None:
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        stage_entry = (REPO_ROOT / "ui-src/src/stageEntry.ts").read_text(encoding="utf-8")
        mesh_src = (REPO_ROOT / "ui-src/src/petMeshRenderer.ts").read_text(encoding="utf-8")

        self.assertIn("if (cols === 18) return Array.from({ length: 17 }, (_, i) => i);", pet_view)
        self.assertIn("if (cols === 18) return Array.from({ length: 17 }, (_, i) => i);", stage_entry)
        self.assertIn("0.5 / Math.max(1, img.naturalWidth)", mesh_src)
        self.assertIn("headBobAmp: 0.0", pet_view.split("function drawMeshFrame(", 1)[1].split("function disableCanvasLayer(", 1)[0])
        self.assertIn("swayAmp: 0.0", pet_view.split("function drawMeshFrame(", 1)[1].split("function disableCanvasLayer(", 1)[0])
        canvas_moods_block = pet_view.split("const CANVAS_DRIVEN_MOODS = new Set<PetMood>([", 1)[1].split("]);", 1)[0]
        self.assertIn("'idle'", canvas_moods_block)
        self.assertIn("'sleepy'", canvas_moods_block)
        self.assertIn(".pet-actor.raf-motion", pet_view)

        try:
            import numpy as np
            from PIL import Image
        except ImportError:
            return

        sp = REPO_ROOT / "assets/pet/strips/helium/idle.webp"
        im = Image.open(sp).convert("RGBA")
        w, h = im.size
        n = w // h
        self.assertEqual(n, 18)
        arr = np.asarray(im, dtype=np.float32)
        hcys = []
        for i in range(n):
            a = arr[:, i * h : (i + 1) * h, 3]
            ys, xs = np.where(a > 20)
            y0, y1 = int(ys.min()), int(ys.max())
            hm = (a > 20).copy()
            hm[y0 + int((y1 - y0) * 0.45) :, :] = False
            hys, _ = np.where(hm)
            hcys.append(float(hys.mean()))
        dys = [hcys[i + 1] - hcys[i] for i in range(len(hcys) - 1)]
        rev_y = sum(1 for i in range(len(dys) - 1) if dys[i] * dys[i + 1] < 0 and min(abs(dys[i]), abs(dys[i + 1])) > 0.7)
        hf_y = float(np.mean([abs(dys[i + 1] - dys[i]) for i in range(len(dys) - 1)]))
        d16_0 = float(np.abs(arr[:, 16 * h : 17 * h, :] - arr[:, 0:h, :]).mean())
        self.assertLessEqual(rev_y, 1, f"helium/idle.webp rev_y too high: {rev_y}")
        self.assertLess(hf_y, 0.6, f"helium/idle.webp hf_y too high: {hf_y:.3f}")
        self.assertLess(d16_0, 4.0, f"helium/idle.webp d(f16,f00) too high: {d16_0:.3f}")

    def test_animation_bubble_pools_bilingual_parity_and_isolation(self) -> None:
        import re
        import shutil

        if not shutil.which("node"):
            self.skipTest("node not installed")

        i18n_path = REPO_ROOT / "ui-src/src/i18n.ts"
        script = (
            "const fs=require('fs'),path=require('path');"
            "const esbuild=require(path.join(process.cwd(),'ui-src/node_modules/esbuild'));"
            f"const src=fs.readFileSync({json.dumps(str(i18n_path))},'utf-8');"
            "const out=esbuild.transformSync(src,{loader:'ts',format:'cjs'}).code;"
            "const m={exports:{}}; new Function('exports','require','module',out)(m.exports,require,m);"
            "console.log(JSON.stringify({"
            "PERSONA_MOOD_BUBBLES_I18N:m.exports.PERSONA_MOOD_BUBBLES_I18N,"
            "FESTIVAL_I18N:m.exports.FESTIVAL_I18N,"
            "MOOD_I18N:m.exports.MOOD_I18N,"
            "CLAUDE_BUBBLES_I18N:m.exports.CLAUDE_BUBBLES_I18N"
            "}));"
        )
        proc = subprocess.run(
            ["node", "-e", script],
            cwd=str(REPO_ROOT),
            capture_output=True,
            text=True,
            check=True,
        )
        data = json.loads(proc.stdout)

        personas = ("neon", "carbon", "helium", "hydrogen", "opus", "sonnet")
        gemini_personas = ("neon", "carbon", "helium", "hydrogen")
        claude_personas = ("opus", "sonnet")
        moods = (
            "idle", "greet", "thinking", "reading", "coding", "running",
            "exploring", "working", "compacting", "summoning", "drawing",
            "bg_tasks", "handoff_commander", "handoff_executor", "happy",
            "error", "surprised", "celebrate", "goal", "quota_warn", "sleepy",
        )
        festivals = ("normal", "commander", "christmas", "spring", "midautumn", "halloween")

        claude_banned_substr = ("猫", "爪", "踩奶", "喵", "512K", "512k", "Gemini", "香蕉", "Banana", "✦")
        claude_banned_word = re.compile(r"\b(cat|cats|paw|paws|knead|kneading|nya)\b", re.IGNORECASE)
        gemini_banned_substr = ("840K", "840k", "✳")

        def check_pair(label: str, en_list: list[str], zh_list: list[str], family: str) -> None:
            self.assertIsInstance(en_list, list, label)
            self.assertIsInstance(zh_list, list, label)
            self.assertGreaterEqual(len(en_list), 4, f"{label} en has fewer than 4 variants")
            self.assertEqual(len(en_list), len(zh_list), f"{label} en/zh count mismatch")
            self.assertEqual(len(set(en_list)), len(en_list), f"{label} en has duplicate lines")
            self.assertEqual(len(set(zh_list)), len(zh_list), f"{label} zh has duplicate lines")
            for s in en_list:
                self.assertTrue(s.strip(), f"{label} empty en line")
                self.assertLessEqual(len(s), 72, f"{label} en line too long ({len(s)}): {s}")
            for s in zh_list:
                self.assertTrue(s.strip(), f"{label} empty zh line")
                self.assertLessEqual(len(s), 32, f"{label} zh line too long ({len(s)}): {s}")
            if family == "claude":
                for s in en_list + zh_list:
                    for tok in claude_banned_substr:
                        self.assertNotIn(tok, s, f"{label} claude leak {tok!r}: {s}")
                    self.assertIsNone(claude_banned_word.search(s), f"{label} claude word leak: {s}")
            else:
                for s in en_list + zh_list:
                    for tok in gemini_banned_substr:
                        self.assertNotIn(tok, s, f"{label} gemini leak {tok!r}: {s}")

        pmb = data["PERSONA_MOOD_BUBBLES_I18N"]
        for pid in personas:
            family = "claude" if pid in claude_personas else "gemini"
            for mood in moods:
                check_pair(
                    f"{pid}.{mood}",
                    pmb["en"][pid].get(mood),
                    pmb["zh"][pid].get(mood),
                    family,
                )

        fest = data["FESTIVAL_I18N"]
        for fid in festivals:
            check_pair(f"festival.{fid}.greets", fest["en"][fid].get("greets"), fest["zh"][fid].get("greets"), "gemini")
            check_pair(f"festival.{fid}.greetsClaude", fest["en"][fid].get("greetsClaude"), fest["zh"][fid].get("greetsClaude"), "claude")

        self.assertTrue(data["MOOD_I18N"]["en"]["drawing"]["bubble"])
        self.assertTrue(data["MOOD_I18N"]["zh"]["drawing"]["bubble"])
        self.assertTrue(data["CLAUDE_BUBBLES_I18N"]["en"]["drawing"])
        self.assertTrue(data["CLAUDE_BUBBLES_I18N"]["zh"]["drawing"])
        self.assertEqual(data["MOOD_I18N"]["en"]["idle"]["bubble"], "")
        self.assertEqual(data["MOOD_I18N"]["zh"]["idle"]["bubble"], "")
        self.assertEqual(data["MOOD_I18N"]["en"]["sleepy"]["bubble"], "")
        self.assertEqual(data["MOOD_I18N"]["zh"]["sleepy"]["bubble"], "")

        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        stage_entry = (REPO_ROOT / "ui-src/src/stageEntry.ts").read_text(encoding="utf-8")
        active_bubbles = pet_view.split("const ACTIVE_BUBBLE_MOODS = new Set<PetMood>([", 1)[1].split("]);", 1)[0]
        self.assertIn("'drawing'", active_bubbles)
        self.assertNotIn("'idle'", active_bubbles)
        self.assertNotIn("'sleepy'", active_bubbles)
        for tok in ("BUBBLE_ROTATE_MS", "function nextBubbleIndex(", "function cycleBubble(", "getMoodBubblePool("):
            self.assertIn(tok, pet_view)
        self.assertIn("pet.cycleBubble()", stage_entry)


class TestDualHostAppAndCli(unittest.TestCase):
    def test_shared_io_path_derivation(self) -> None:
        app_dir = Path.home() / ".gemini/antigravity/plugin_data/hajimi-starlight"
        cli_dir = Path.home() / ".gemini/antigravity-cli/plugin_data/hajimi-starlight"
        tmp_dir = Path("/tmp/isolated-hajimi-test")

        self.assertEqual(shared_io.derive_antigravity_home(app_dir), Path.home() / ".gemini/antigravity")
        self.assertEqual(shared_io.derive_antigravity_home(cli_dir), Path.home() / ".gemini/antigravity-cli")
        self.assertEqual(shared_io.derive_antigravity_home(tmp_dir), shared_io.DEFAULT_APP_HOME)
        self.assertFalse(shared_io.is_cli_data_dir(app_dir))
        self.assertTrue(shared_io.is_cli_data_dir(cli_dir))
        self.assertFalse(shared_io.is_cli_data_dir(tmp_dir))
        self.assertTrue(shared_io.is_default_host_data_dir(app_dir))
        self.assertTrue(shared_io.is_default_host_data_dir(cli_dir))
        self.assertFalse(shared_io.is_default_host_data_dir(tmp_dir))

    def test_hook_state_resolves_sibling_cli_brain_and_annotations(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            cli_home = Path(td) / "antigravity-cli"
            cli_data = cli_home / "plugin_data/hajimi-starlight"
            cli_brain = cli_home / "brain"
            cli_ann = cli_home / "annotations"
            cid = "aaaaaaaa-1111-2222-3333-444444444444"
            sub_id = "bbbbbbbb-1111-2222-3333-444444444444"

            main_tp = cli_brain / cid / ".system_generated/logs/transcript.jsonl"
            main_tp.parent.mkdir(parents=True)
            main_tp.write_text(json.dumps({"type": "USER_INPUT", "content": "hi", "step_index": 1}) + "\n", encoding="utf-8")

            sub_tp = cli_brain / sub_id / ".system_generated/logs/transcript.jsonl"
            sub_tp.parent.mkdir(parents=True)
            sub_tp.write_text(json.dumps({"type": "SYSTEM_MESSAGE", "source": "SYSTEM", "content": "sub"}) + "\n", encoding="utf-8")

            cli_ann.mkdir(parents=True)
            (cli_ann / f"{cid}.pbtxt").write_text('title:"CLI Hook Test" plan_execute:true\n', encoding="utf-8")

            env = {**os.environ, "PLUGIN_DATA": str(cli_data)}
            # Main CLI session with empty transcriptPath (matching real agy CLI hook payload)
            proc = subprocess.run(
                [sys.executable, str(REPO_ROOT / "scripts/hook_state.py")],
                input=json.dumps(
                    {
                        "hookEventName": "PreToolUse",
                        "conversationId": cid,
                        "modelName": "gemini-4-neon-high",
                        "transcriptPath": "",
                        "toolCall": {"name": "read_file"},
                    }
                ),
                env=env,
                capture_output=True,
                text=True,
                check=True,
            )
            self.assertEqual(json.loads(proc.stdout), {"decision": "allow"})

            # Subagent identified purely from sibling CLI brain transcript
            subprocess.run(
                [sys.executable, str(REPO_ROOT / "scripts/hook_state.py")],
                input=json.dumps(
                    {
                        "hookEventName": "PreToolUse",
                        "conversationId": sub_id,
                        "modelName": "gemini-4-helium-high",
                        "transcriptPath": "",
                        "toolCall": {"name": "edit_file"},
                    }
                ),
                env=env,
                capture_output=True,
                text=True,
                check=True,
            )

            st = shared_io.load_json(cli_data / "state.json")
            self.assertEqual(st["title"], "CLI Hook Test")
            self.assertTrue(st["orchestratorEnabled"])
            self.assertEqual(Path(st["transcriptPath"]).resolve(), main_tp.resolve())
            self.assertIn(cid, st["sessions"])
            self.assertNotIn(sub_id, st["sessions"])
            self.assertIn(sub_id, st["subagents"])

    def test_dual_host_snapshot_cli_plan_a_and_live_locks(self) -> None:
        import fcntl

        now = time.time()
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            app_data = root / "app_data"
            app_ann = root / "app_ann"
            cli_data = root / "cli_data"
            cli_ann = root / "cli_ann"
            cli_brain = root / "cli_brain"
            cli_pres = root / "cli_presence"
            for d in (app_data, app_ann, cli_data, cli_ann, cli_brain, cli_pres):
                d.mkdir(parents=True)

            app_cid = "10000000-0000-0000-0000-000000000001"
            cli_a = "20000000-0000-0000-0000-000000000001"
            cli_b = "20000000-0000-0000-0000-000000000002"
            cli_dead = "20000000-0000-0000-0000-000000000003"

            def write_tp(brain_root: Path, cid: str, tokens: int) -> None:
                p = brain_root / cid / ".system_generated/logs/transcript.jsonl"
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(
                    json.dumps(
                        {
                            "type": "PLANNER_RESPONSE",
                            "step_index": 2,
                            "model": "gemini-4-neon-high",
                            "input_tokens": tokens,
                            "cache_read_tokens": 0,
                            "output_tokens": 100,
                        }
                    )
                    + "\n",
                    encoding="utf-8",
                )

            def write_ann(ann_dir: Path, cid: str, title: str, lv_sec: int) -> None:
                p = ann_dir / f"{cid}.pbtxt"
                p.write_text(f'title:"{title}" last_user_view_time:{{seconds:{lv_sec} nanos:0}}\n', encoding="utf-8")

            write_tp(cli_brain, cli_a, 12345)
            write_tp(cli_brain, cli_b, 23456)
            write_tp(cli_brain, cli_dead, 34567)

            write_ann(app_ann, app_cid, "Desktop App Conv", 2000)
            write_ann(cli_ann, cli_a, "CLI Tab A", 2100)
            write_ann(cli_ann, cli_b, "CLI Tab B", 1900)
            write_ann(cli_ann, cli_dead, "CLI Exited Tab", 9999)

            shared_io.atomic_write_json(
                app_data / "usage_cache.json",
                {"fetchedAt": now, "groups": [{"name": "Gemini", "buckets": []}]},
            )
            shared_io.atomic_write_json(
                app_data / "state.json",
                {
                    "conversationId": app_cid,
                    "state": "thinking",
                    "updatedAt": now - 5.0,
                    "modelName": "gemini-4-carbon-high",
                    "sessions": {
                        app_cid: {
                            "conversationId": app_cid,
                            "state": "thinking",
                            "updatedAt": now - 5.0,
                            "modelName": "gemini-4-carbon-high",
                        }
                    },
                },
            )
            shared_io.atomic_write_json(
                cli_data / "state.json",
                {
                    "conversationId": cli_b,
                    "state": "running",
                    "updatedAt": now - 1.0,
                    "modelName": "gemini-4-neon-high",
                    "sessions": {
                        cli_a: {"conversationId": cli_a, "state": "thinking", "updatedAt": now - 12.0, "modelName": "gemini-4-neon-high"},
                        cli_b: {"conversationId": cli_b, "state": "running", "updatedAt": now - 1.0, "modelName": "gemini-4-neon-high"},
                        cli_dead: {"conversationId": cli_dead, "state": "celebrate", "updatedAt": now - 2.0, "modelName": "gemini-4-neon-high"},
                    },
                },
            )

            # Hold real OS flock locks only for cli_a and cli_b; leave cli_dead unlocked
            fds = []
            try:
                for lcid in (cli_a, cli_b):
                    lp = cli_pres / f"{lcid}.lock"
                    lp.touch()
                    fd = os.open(str(lp), os.O_RDONLY)
                    fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
                    fds.append(fd)
                (cli_pres / f"{cli_dead}.lock").touch()

                # Verify live lock detection excludes unlocked cli_dead
                detected = telemetry._detect_live_locked_conversations(cli_pres)
                self.assertEqual(detected, {cli_a, cli_b})

                kwargs = dict(
                    data_dir=app_data,
                    plugin_root=REPO_ROOT,
                    annotations_dir=app_ann,
                    cli_data_dir=cli_data,
                    cli_annotations_dir=cli_ann,
                    cli_presence_dir=cli_pres,
                    cli_brain_dir=cli_brain,
                )

                # 1. host_focus="app" stays on Desktop App
                snap_app = telemetry.build_snapshot(host_focus="app", **kwargs)
                self.assertEqual(snap_app["activeSource"], "app")
                self.assertEqual(snap_app["activeConversationId"], app_cid)

                # 2. host_focus="cli" applies Plan A: picks cli_a (lv=2100) over cli_b (newer hook, lv=1900) and cli_dead (unlocked, lv=9999)
                snap_cli = telemetry.build_snapshot(host_focus="cli", **kwargs)
                self.assertEqual(snap_cli["activeSource"], "cli")
                self.assertEqual(snap_cli["activeConversationId"], cli_a)
                self.assertEqual(snap_cli["activeSessionTitle"], "CLI Tab A")
                self.assertTrue(snap_cli["context"]["available"])
                self.assertEqual(snap_cli["context"]["usedTokens"], 12445)

                # 3. host_focus="auto" picks cli_a because lv(2100) > app lv(2000)
                snap_auto = telemetry.build_snapshot(host_focus="auto", **kwargs)
                self.assertEqual(snap_auto["activeSource"], "cli")
                self.assertEqual(snap_auto["activeConversationId"], cli_a)
            finally:
                for fd in fds:
                    try:
                        fcntl.flock(fd, fcntl.LOCK_UN)
                    finally:
                        os.close(fd)

    def test_telemetry_serve_accepts_host_and_cli_pids(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            shared_io.atomic_write_json(
                Path(td) / "usage_cache.json",
                {"fetchedAt": time.time(), "groups": [{"name": "Gemini", "buckets": []}]},
            )
            with subprocess.Popen(
                [sys.executable, str(REPO_ROOT / "adapters/telemetry.py"), f"--data-dir={td}", "--serve"],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
            ) as proc:
                assert proc.stdin and proc.stdout
                try:
                    proc.stdin.write(json.dumps({"cmd": "snapshot", "refresh": False, "host": "cli", "cliPids": [12345]}) + "\n")
                    proc.stdin.flush()
                    resp = json.loads(proc.stdout.readline())
                    self.assertNotIn("error", resp)
                    self.assertIn("activeSource", resp)
                    proc.stdin.write(json.dumps({"cmd": "quit"}) + "\n")
                    proc.stdin.flush()
                    proc.wait(timeout=5)
                finally:
                    if proc.poll() is None:
                        proc.kill()

    def test_redesigned_silky_handoff_transformation(self) -> None:
        handoff_fx = (REPO_ROOT / "ui-src/src/handoffFx.ts").read_text(encoding="utf-8")
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        stage_entry = (REPO_ROOT / "ui-src/src/stageEntry.ts").read_text(encoding="utf-8")

        for pid in ("neon", "carbon", "helium", "hydrogen", "opus", "sonnet"):
            self.assertIn(f"  {pid}: {{", handoff_fx, f"Missing curated spin entry for {pid}")
        self.assertIn("export function drawSilkyTurnaroundFrame(", handoff_fx)
        self.assertIn("export function drawHandoffParticleLayer(", handoff_fx)
        self.assertIn("export function computeOutfitHandoffState(", handoff_fx)
        self.assertIn("export function drawHandoffCharacter(", handoff_fx)
        self.assertIn("NON_DAILY_SPIN_SCALE", handoff_fx)
        self.assertNotIn("sliceDw + 0.4", handoff_fx)
        self.assertNotIn("shadowBlur", handoff_fx)
        self.assertNotIn("createRadialGradient", handoff_fx)
        self.assertNotIn("strokeRect", handoff_fx)

        self.assertIn("from './handoffFx'", pet_view)
        self.assertIn("computeOutfitHandoffState", pet_view)
        self.assertIn("drawHandoffCharacter", pet_view)
        self.assertIn('id="fxHandoffBack"', pet_view)
        self.assertIn('id="fxHandoffFront"', pet_view)
        self.assertNotIn("cw * 0.86", pet_view)
        self.assertNotIn("Math.max(0.06, Math.abs(Math.cos(", pet_view)

        self.assertIn("from './handoffFx'", stage_entry)
        self.assertIn("computeOutfitHandoffState", stage_entry)
        self.assertIn("drawHandoffCharacter", stage_entry)
        self.assertIn("drawGalleryHandoffTurnaround", stage_entry)
        self.assertNotIn("squashX", stage_entry)

    def test_readme_previews_in_sync(self) -> None:
        res = subprocess.run(
            [sys.executable, str(REPO_ROOT / "scripts/build_readme_previews.py"), "--check"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(res.returncode, 0, f"README previews out of sync:\n{res.stdout}\n{res.stderr}")


class TestWorkingDoesNotShowSleepy(unittest.TestCase):
    def test_active_work_stays_awake_past_90s_and_120s_until_600s(self) -> None:
        now = 1_700_000_000.0
        for state, event in (
            ("working", "PreToolUse"),
            ("running", "PreToolUse"),
            ("coding", "PreToolUse"),
            ("drawing", "PreToolUse"),
            ("thinking", "PreInvocation"),
        ):
            for age in (95.0, 150.0):
                st = telemetry._compute_hook_state_from_record(
                    {"state": state, "event": event, "updatedAt": now - age},
                    now,
                    lang="en",
                )
                self.assertEqual(st["effectiveState"], state, f"{state}/{event} at {age}s should remain active")
                self.assertEqual(st["settleState"], "", f"{state}/{event} at {age}s must not schedule settle")

            st_abandoned = telemetry._compute_hook_state_from_record(
                {"state": state, "event": event, "updatedAt": now - 650.0},
                now,
                lang="en",
            )
            self.assertEqual(st_abandoned["effectiveState"], "sleepy", f"{state}/{event} past 600s should settle to sleepy")

    def test_idle_and_completed_states_still_settle_to_sleepy_after_120s(self) -> None:
        now = 1_700_000_000.0
        st_idle_fresh = telemetry._compute_hook_state_from_record(
            {"state": "idle", "event": "PreToolUse", "updatedAt": now - 30.0},
            now,
            lang="en",
        )
        self.assertEqual(st_idle_fresh["effectiveState"], "idle")
        self.assertEqual(st_idle_fresh["settleState"], "sleepy")

        for rec in (
            {"state": "idle", "event": "PreToolUse", "updatedAt": now - 150.0},
            {"state": "celebrate", "event": "Stop", "updatedAt": now - 150.0},
            {"state": "running", "event": "PostToolUse", "updatedAt": now - 150.0},
        ):
            st = telemetry._compute_hook_state_from_record(rec, now, lang="en")
            self.assertEqual(st["effectiveState"], "sleepy", f"{rec} should settle to sleepy after 120s")

    def test_build_snapshot_reconciles_missed_stop_to_idle_then_sleepy(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            data_dir = root / "data"
            ann_dir = root / "annotations"
            data_dir.mkdir()
            ann_dir.mkdir()
            cid = "11111111-2222-3333-4444-555555555555"
            tp_dir = root / "brain" / cid / ".system_generated/logs"
            tp_dir.mkdir(parents=True)
            tp = tp_dir / "transcript.jsonl"
            now = time.time()
            entry_iso = telemetry.datetime.fromtimestamp(now - 5.0, tz=telemetry.timezone.utc).isoformat()
            tp.write_text(
                json.dumps(
                    {
                        "step_index": 3,
                        "type": "PLANNER_RESPONSE",
                        "created_at": entry_iso,
                        "model": "gemini-4-neon-high",
                        "input_tokens": 100,
                        "tool_calls": [],
                    }
                )
                + "\n",
                encoding="utf-8",
            )
            shared_io.atomic_write_json(
                data_dir / "usage_cache.json",
                {"fetchedAt": now, "groups": [{"name": "Gemini", "buckets": []}]},
            )

            # 10s since last PreInvocation -> missed Stop reconciles to idle
            shared_io.atomic_write_json(
                data_dir / "state.json",
                {
                    "state": "thinking",
                    "event": "PreInvocation",
                    "conversationId": cid,
                    "transcriptPath": str(tp),
                    "updatedAt": now - 10.0,
                },
            )
            snap_10s = telemetry.build_snapshot(data_dir=data_dir, annotations_dir=ann_dir)
            self.assertEqual(snap_10s["effectiveState"], "idle")
            self.assertEqual(snap_10s["settleState"], "sleepy")

            # 150s since last PreInvocation with final PLANNER_RESPONSE written after hook -> sleepy
            entry_iso_old = telemetry.datetime.fromtimestamp(now - 149.0, tz=telemetry.timezone.utc).isoformat()
            tp.write_text(
                json.dumps(
                    {
                        "step_index": 3,
                        "type": "PLANNER_RESPONSE",
                        "created_at": entry_iso_old,
                        "model": "gemini-4-neon-high",
                        "input_tokens": 100,
                        "tool_calls": [],
                    }
                )
                + "\n",
                encoding="utf-8",
            )
            shared_io.atomic_write_json(
                data_dir / "state.json",
                {
                    "state": "thinking",
                    "event": "PreInvocation",
                    "conversationId": cid,
                    "transcriptPath": str(tp),
                    "updatedAt": now - 150.0,
                },
            )
            snap_150s = telemetry.build_snapshot(data_dir=data_dir, annotations_dir=ann_dir)
            self.assertEqual(snap_150s["effectiveState"], "sleepy")
            self.assertEqual(snap_150s["settleState"], "")

    def test_frontend_settle_timer_has_no_orphan_sleepy_overwrite(self) -> None:
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        self.assertIn("let settleSeq = 0;", pet_view)
        self.assertIn("if (!targetSettle || targetSettle === committedMood) return;", pet_view)
        self.assertIn("if (mySeq !== settleSeq || lastPreviewMode || pendingTransition || lastMood !== committedMood) return;", pet_view)
        self.assertIn("const settledSnap: TelemetrySnapshot = {", pet_view)
        self.assertNotIn("applyMoodTransition('sleepy', snap, MOOD_LABELS.sleepy.bubble, false);", pet_view)

        commit_block = pet_view.split("function commitMood(", 1)[1].split("function clearSettleTimer(", 1)[0]
        self.assertIn("clearSettleTimer();", commit_block)

        apply_block = pet_view.split("function applyMoodTransition(", 1)[1].split("function setCollapsed(", 1)[0]
        self.assertIn("clearSettleTimer();\n    pendingTransition =", apply_block)

        settle_block = pet_view.split("function scheduleSettleAfter(", 1)[1].split("function applyMoodTransition(", 1)[0]
        self.assertEqual(settle_block.count("settleTimer = window.setTimeout("), 1)
        self.assertNotIn("120_000", settle_block)

        for bundle_name in ("ui/overlay.html", "ui/stage.html"):
            bundle = (REPO_ROOT / bundle_name).read_text(encoding="utf-8")
            self.assertIn('==="idle"?"sleepy":""', bundle, f"{bundle_name} missing settledSnap settleState")
            self.assertIn('==="idle"?120:0', bundle, f"{bundle_name} missing settledSnap settleAfterSeconds")
            self.assertNotIn("12e4", bundle, f"{bundle_name} still contains nested 120s timer")
            self.assertNotIn("120_000", bundle, f"{bundle_name} still contains nested 120s timer")


    def test_post_compact_context_metrics_completed_checkpoint(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            data_dir = root / "data"
            ann_dir = root / "annotations"
            data_dir.mkdir()
            ann_dir.mkdir()
            cid = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"
            tp_dir = root / "brain" / cid / ".system_generated/logs"
            tp_dir.mkdir(parents=True)
            tp = tp_dir / "transcript.jsonl"
            now = time.time()
            iso = lambda offset: telemetry.datetime.fromtimestamp(now + offset, tz=telemetry.timezone.utc).isoformat()
            lines = [
                {
                    "step_index": 1,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-600),
                    "model": "gemini-4-neon-high",
                    "input_tokens": 18603,
                    "cache_read_tokens": 0,
                    "output_tokens": 120,
                },
                {
                    "step_index": 602,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-10),
                    "model": "gemini-helium-high",
                    "input_tokens": 2388,
                    "cache_read_tokens": 421402,
                    "output_tokens": 420,
                },
                {
                    "step_index": 603,
                    "type": "USER_INPUT",
                    "status": "DONE",
                    "created_at": iso(-5),
                    "content": "/compact",
                },
                {
                    "step_index": 604,
                    "type": "CHECKPOINT",
                    "status": "DONE",
                    "created_at": iso(-4),
                    "input_tokens": 462727,
                    "cache_read_tokens": 0,
                    "output_tokens": 4330,
                    "content": "# Resuming from a compaction",
                },
            ]
            tp.write_text("\n".join(json.dumps(x) for x in lines) + "\n", encoding="utf-8")

            ctx = telemetry.read_context_metrics(
                {"transcriptPath": str(tp), "conversationId": cid, "modelName": "gemini-helium-high"},
                {},
            )
            self.assertTrue(ctx["available"])
            self.assertEqual(ctx["usedTokens"], 18603 + 4330)
            self.assertEqual(ctx["inputTokens"], 18603)
            self.assertEqual(ctx["cacheReadTokens"], 0)
            self.assertEqual(ctx["outputTokens"], 4330)
            self.assertLess(ctx["usedRatio"], 0.1)
            self.assertIn("post-compact", ctx["source"])
            self.assertEqual(ctx["checkpointStep"], 604)
            self.assertEqual(ctx["checkpointStatus"], "DONE")
            self.assertFalse(ctx["hasStepAfterCheckpoint"])

            shared_io.atomic_write_json(
                data_dir / "usage_cache.json",
                {"fetchedAt": now, "groups": [{"name": "Gemini", "buckets": []}]},
            )
            shared_io.atomic_write_json(
                data_dir / "state.json",
                {
                    "state": "idle",
                    "event": "Stop",
                    "conversationId": cid,
                    "modelName": "gemini-helium-high",
                    "transcriptPath": str(tp),
                    "updatedAt": now - 10.0,
                },
            )
            snap = telemetry.build_snapshot(data_dir=data_dir, annotations_dir=ann_dir)
            self.assertFalse(snap["alerts"]["contextHigh"])
            self.assertNotEqual(snap["mood"], "quota_warn")

    def test_post_compact_context_metrics_user_input_waiting_for_planner(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            data_dir = root / "data"
            ann_dir = root / "annotations"
            data_dir.mkdir()
            ann_dir.mkdir()
            cid = "bbbbbbbb-cccc-dddd-eeee-ffffffffffff"
            tp_dir = root / "brain" / cid / ".system_generated/logs"
            tp_dir.mkdir(parents=True)
            tp = tp_dir / "transcript.jsonl"
            now = time.time()
            iso = lambda offset: telemetry.datetime.fromtimestamp(now + offset, tz=telemetry.timezone.utc).isoformat()
            lines = [
                {
                    "step_index": 1,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-600),
                    "model": "gemini-4-neon-high",
                    "input_tokens": 18603,
                    "cache_read_tokens": 0,
                    "output_tokens": 100,
                },
                {
                    "step_index": 602,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-15),
                    "model": "gemini-helium-high",
                    "input_tokens": 480000,
                    "cache_read_tokens": 10000,
                    "output_tokens": 500,
                },
                {
                    "step_index": 604,
                    "type": "CHECKPOINT",
                    "status": "DONE",
                    "created_at": iso(-8),
                    "input_tokens": 490000,
                    "cache_read_tokens": 0,
                    "output_tokens": 4330,
                    "content": "# Summary",
                },
                {
                    "step_index": 605,
                    "type": "USER_INPUT",
                    "status": "DONE",
                    "created_at": iso(-2),
                    "content": "continue",
                },
            ]
            tp.write_text("\n".join(json.dumps(x) for x in lines) + "\n", encoding="utf-8")

            ctx = telemetry.read_context_metrics(
                {"transcriptPath": str(tp), "conversationId": cid, "modelName": "gemini-helium-high"},
                {},
            )
            self.assertTrue(ctx["available"])
            self.assertEqual(ctx["usedTokens"], 22933)
            self.assertTrue(ctx["hasStepAfterCheckpoint"])
            self.assertIn("post-compact", ctx["source"])

            shared_io.atomic_write_json(
                data_dir / "usage_cache.json",
                {"fetchedAt": now, "groups": [{"name": "Gemini", "buckets": []}]},
            )
            shared_io.atomic_write_json(
                data_dir / "state.json",
                {
                    "state": "thinking",
                    "event": "PreInvocation",
                    "conversationId": cid,
                    "modelName": "gemini-helium-high",
                    "transcriptPath": str(tp),
                    "updatedAt": now - 1.0,
                },
            )
            snap = telemetry.build_snapshot(data_dir=data_dir, annotations_dir=ann_dir)
            self.assertEqual(snap["context"]["usedTokens"], 22933)
            self.assertNotEqual(snap["effectiveState"], "compacting")

    def test_post_compact_context_metrics_followup_planner_wins(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            tp = Path(td) / "transcript.jsonl"
            now = time.time()
            iso = lambda offset: telemetry.datetime.fromtimestamp(now + offset, tz=telemetry.timezone.utc).isoformat()
            lines = [
                {
                    "step_index": 1,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-600),
                    "model": "gemini-4-neon-high",
                    "input_tokens": 18603,
                    "cache_read_tokens": 0,
                    "output_tokens": 100,
                },
                {
                    "step_index": 604,
                    "type": "CHECKPOINT",
                    "status": "DONE",
                    "created_at": iso(-30),
                    "input_tokens": 540547,
                    "cache_read_tokens": 2156,
                    "output_tokens": 6325,
                    "content": "# Summary",
                },
                {
                    "step_index": 606,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-5),
                    "model": "gemini-4-neon-high",
                    "input_tokens": 12710,
                    "cache_read_tokens": 16407,
                    "output_tokens": 524,
                },
            ]
            tp.write_text("\n".join(json.dumps(x) for x in lines) + "\n", encoding="utf-8")

            ctx = telemetry.read_context_metrics(
                {"transcriptPath": str(tp), "conversationId": "c1", "modelName": "gemini-4-neon-high"},
                {},
            )
            self.assertTrue(ctx["available"])
            self.assertEqual(ctx["usedTokens"], 29641)
            self.assertEqual(ctx["source"], "transcript.jsonl (ref limit)")

    def test_post_compact_context_metrics_running_checkpoint_keeps_precompact(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            tp = Path(td) / "transcript.jsonl"
            now = time.time()
            iso = lambda offset: telemetry.datetime.fromtimestamp(now + offset, tz=telemetry.timezone.utc).isoformat()
            lines = [
                {
                    "step_index": 1,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-600),
                    "model": "gemini-4-neon-high",
                    "input_tokens": 18603,
                    "cache_read_tokens": 0,
                    "output_tokens": 100,
                },
                {
                    "step_index": 602,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-10),
                    "model": "gemini-helium-high",
                    "input_tokens": 2388,
                    "cache_read_tokens": 421402,
                    "output_tokens": 420,
                },
                {
                    "step_index": 604,
                    "type": "CHECKPOINT",
                    "status": "RUNNING",
                    "created_at": iso(-2),
                    "input_tokens": 462727,
                    "cache_read_tokens": 0,
                    "output_tokens": 0,
                },
            ]
            tp.write_text("\n".join(json.dumps(x) for x in lines) + "\n", encoding="utf-8")

            ctx = telemetry.read_context_metrics(
                {"transcriptPath": str(tp), "conversationId": "c2", "modelName": "gemini-helium-high"},
                {},
            )
            self.assertTrue(ctx["available"])
            self.assertEqual(ctx["usedTokens"], 424210)
            self.assertEqual(ctx["checkpointStatus"], "RUNNING")

    def test_post_compact_context_metrics_edge_cases_no_checkpoint_input_leak(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            # Case A: CHECKPOINT only in file (no PLANNER_RESPONSE at all)
            tp_only_dir = Path(td) / "case_a"
            tp_only_dir.mkdir()
            tp_only = tp_only_dir / "transcript.jsonl"
            tp_only.write_text(
                json.dumps(
                    {
                        "step_index": 10,
                        "type": "CHECKPOINT",
                        "status": "DONE",
                        "created_at": "2026-12-22T13:02:55Z",
                        "input_tokens": 462727,
                        "cache_read_tokens": 0,
                        "output_tokens": 4330,
                        "content": "# Summary",
                    }
                )
                + "\n",
                encoding="utf-8",
            )
            ctx_a = telemetry.read_context_metrics(
                {"transcriptPath": str(tp_only), "conversationId": "ca", "modelName": "gemini-4-neon-high"},
                {},
            )
            self.assertTrue(ctx_a["available"])
            self.assertEqual(ctx_a["usedTokens"], 4330)
            self.assertEqual(ctx_a["inputTokens"], 0)

            # Case B: High-token PLANNER_RESPONSE at step_index > 5 is not treated as baseline
            tp_mid_dir = Path(td) / "case_b"
            tp_mid_dir.mkdir()
            tp_mid = tp_mid_dir / "transcript.jsonl"
            tp_mid.write_text(
                "\n".join(
                    json.dumps(x)
                    for x in [
                        {
                            "step_index": 40,
                            "type": "PLANNER_RESPONSE",
                            "status": "DONE",
                            "created_at": "2026-12-22T12:00:00Z",
                            "model": "gemini-4-neon-high",
                            "input_tokens": 12000,
                            "cache_read_tokens": 0,
                            "output_tokens": 100,
                        },
                        {
                            "step_index": 50,
                            "type": "CHECKPOINT",
                            "status": "DONE",
                            "created_at": "2026-12-22T13:00:00Z",
                            "input_tokens": 400000,
                            "cache_read_tokens": 0,
                            "output_tokens": 3000,
                        },
                    ]
                )
                + "\n",
                encoding="utf-8",
            )
            ctx_b = telemetry.read_context_metrics(
                {"transcriptPath": str(tp_mid), "conversationId": "cb", "modelName": "gemini-4-neon-high"},
                {},
            )
            self.assertEqual(ctx_b["usedTokens"], 3000)
            self.assertEqual(ctx_b["inputTokens"], 0)

            # Case C: Missing output_tokens falls back to len(content) // 4, never input_tokens
            tp_fb_dir = Path(td) / "case_c"
            tp_fb_dir.mkdir()
            tp_fb = tp_fb_dir / "transcript.jsonl"
            content = "A" * 4000
            tp_fb.write_text(
                json.dumps(
                    {
                        "step_index": 12,
                        "type": "CHECKPOINT",
                        "status": "DONE",
                        "created_at": "2026-12-22T13:02:55Z",
                        "input_tokens": 462727,
                        "content": content,
                    }
                )
                + "\n",
                encoding="utf-8",
            )
            ctx_c = telemetry.read_context_metrics(
                {"transcriptPath": str(tp_fb), "conversationId": "cc", "modelName": "gemini-4-neon-high"},
                {},
            )
            self.assertEqual(ctx_c["usedTokens"], 1000)
            self.assertEqual(ctx_c["outputTokens"], 1000)

    def test_high_context_usage_without_compaction_does_not_show_compacting(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            data_dir = root / "data"
            ann_dir = root / "annotations"
            data_dir.mkdir()
            ann_dir.mkdir()
            cid = "cccccccc-dddd-eeee-ffff-111111111111"
            tp_dir = root / "brain" / cid / ".system_generated/logs"
            tp_dir.mkdir(parents=True)
            tp = tp_dir / "transcript.jsonl"
            now = time.time()
            iso = lambda offset: telemetry.datetime.fromtimestamp(now + offset, tz=telemetry.timezone.utc).isoformat()
            lines = [
                {
                    "step_index": 500,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-5),
                    "model": "gemini-helium-high",
                    "input_tokens": 500000,
                    "cache_read_tokens": 20000,
                    "output_tokens": 600,
                },
                {
                    "step_index": 501,
                    "type": "USER_INPUT",
                    "status": "DONE",
                    "created_at": iso(-2),
                    "content": "please continue checking the logs",
                },
            ]
            tp.write_text("\n".join(json.dumps(x) for x in lines) + "\n", encoding="utf-8")

            shared_io.atomic_write_json(
                data_dir / "usage_cache.json",
                {"fetchedAt": now, "groups": [{"name": "Gemini", "buckets": []}]},
            )
            shared_io.atomic_write_json(
                data_dir / "state.json",
                {
                    "state": "thinking",
                    "event": "PreInvocation",
                    "conversationId": cid,
                    "modelName": "gemini-helium-high",
                    "transcriptPath": str(tp),
                    "updatedAt": now - 1.0,
                },
            )
            snap = telemetry.build_snapshot(data_dir=data_dir, annotations_dir=ann_dir)
            self.assertTrue(snap["context"]["available"])
            self.assertGreaterEqual(snap["context"]["usedRatio"], 0.94)
            self.assertTrue(snap["alerts"]["contextHigh"])
            self.assertEqual(snap["effectiveState"], "thinking")
            self.assertEqual(snap["mood"], "thinking")

    def test_live_and_stale_running_checkpoint_compacting_state(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            data_dir = root / "data"
            ann_dir = root / "annotations"
            data_dir.mkdir()
            ann_dir.mkdir()
            cid = "dddddddd-eeee-ffff-1111-222222222222"
            tp_dir = root / "brain" / cid / ".system_generated/logs"
            tp_dir.mkdir(parents=True)
            tp = tp_dir / "transcript.jsonl"
            now = time.time()
            iso = lambda offset: telemetry.datetime.fromtimestamp(now + offset, tz=telemetry.timezone.utc).isoformat()
            base_lines = [
                {
                    "step_index": 602,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-10),
                    "model": "gemini-helium-high",
                    "input_tokens": 490000,
                    "cache_read_tokens": 10000,
                    "output_tokens": 400,
                },
                {
                    "step_index": 604,
                    "type": "CHECKPOINT",
                    "status": "RUNNING",
                    "created_at": iso(-2),
                    "input_tokens": 500000,
                    "cache_read_tokens": 0,
                    "output_tokens": 0,
                },
            ]
            tp.write_text("\n".join(json.dumps(x) for x in base_lines) + "\n", encoding="utf-8")

            shared_io.atomic_write_json(
                data_dir / "usage_cache.json",
                {"fetchedAt": now, "groups": [{"name": "Gemini", "buckets": []}]},
            )
            shared_io.atomic_write_json(
                data_dir / "state.json",
                {
                    "state": "thinking",
                    "event": "PreInvocation",
                    "conversationId": cid,
                    "modelName": "gemini-helium-high",
                    "transcriptPath": str(tp),
                    "updatedAt": now - 1.0,
                },
            )
            snap_live = telemetry.build_snapshot(data_dir=data_dir, annotations_dir=ann_dir)
            self.assertEqual(snap_live["effectiveState"], "compacting")
            self.assertEqual(snap_live["mood"], "compacting")

            # Once a newer step exists after a stale RUNNING checkpoint, do not stay stuck in compacting
            stale_lines = base_lines + [
                {
                    "step_index": 605,
                    "type": "USER_INPUT",
                    "status": "DONE",
                    "created_at": iso(-1),
                    "content": "next turn",
                }
            ]
            tp.write_text("\n".join(json.dumps(x) for x in stale_lines) + "\n", encoding="utf-8")
            snap_stale = telemetry.build_snapshot(data_dir=data_dir, annotations_dir=ann_dir)
            self.assertEqual(snap_stale["effectiveState"], "thinking")
            self.assertEqual(snap_stale["mood"], "thinking")

    def test_round2_animation_and_stage_runtime_fixes(self) -> None:
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        stage_entry = (REPO_ROOT / "ui-src/src/stageEntry.ts").read_text(encoding="utf-8")
        i18n_src = (REPO_ROOT / "ui-src/src/i18n.ts").read_text(encoding="utf-8")

        # 1. Stage runtime ReferenceError fixes & scoped hcAffection binding
        self.assertIn("const patBtn = document.getElementById('btnPat')", stage_entry)
        self.assertNotIn("void refresh(true)", stage_entry)
        self.assertIn("async function triggerQuotaRefresh()", stage_entry)
        self.assertIn("const hcAffection = container.querySelector('#hcAffection')", pet_view)

        # 2. Forward cyclic playback on closed 18f think/sleepy strips (zero reverse-time triangle ping-pong)
        self.assertNotIn("const tri = 1 - Math.abs(2 * p - 1)", pet_view)
        self.assertNotIn("const tri = 1 - Math.abs(2 * p - 1)", stage_entry)

        # 3. Click/Bond interaction plays 18f greet/celebrate strips when available, and celebrate avoids double-jump stacking
        flash_block = pet_view.split("function brieflyFlashHappyPose(", 1)[1].split("function triggerPetInteraction(", 1)[0]
        self.assertIn("startSmoothClip(happyAction", flash_block)
        cel_block = pet_view.split("function startCelebrateJump(", 1)[1].split("function startSummonPulse(", 1)[0]
        self.assertIn("actor.style.transform = 'translate3d(0px, 0px, 0) scale(1, 1)'", cel_block)

        # 4. Neutral global drawing fallback labels (no Nano Banana leak into Claude history/fallbacks)
        mood_labels_block = pet_view.split("export const MOOD_LABELS", 1)[1].split("};", 1)[0]
        self.assertNotIn("香蕉", mood_labels_block)
        mood_i18n_block = i18n_src.split("export const MOOD_I18N", 1)[1].split("export const CLAUDE_BUBBLES_I18N", 1)[0]
        self.assertNotIn("香蕉", mood_i18n_block)
        self.assertNotIn("Banana", mood_i18n_block)

    def test_session_switching_s1_to_s8_and_engine_e1_e2_e4(self) -> None:
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        mesh_src = (REPO_ROOT / "ui-src/src/petMeshRenderer.ts").read_text(encoding="utf-8")
        stage_entry = (REPO_ROOT / "ui-src/src/stageEntry.ts").read_text(encoding="utf-8")
        build_mjs = (REPO_ROOT / "ui-src/build.mjs").read_text(encoding="utf-8")
        mcp_src = (REPO_ROOT / "server/hajimi_mcp.py").read_text(encoding="utf-8")
        swift_src = (REPO_ROOT / "overlay/HajimiOverlay.swift").read_text(encoding="utf-8")
        previews_src = (REPO_ROOT / "scripts/build_readme_previews.py").read_text(encoding="utf-8")

        # S1: switchedConversation computed BEFORE autoRoleFlip & nextBubble, guards autoRoleFlip + pendingLiveHandoff + stopHandoffMorph
        upd_block = pet_view.split("function update(snap: TelemetrySnapshot", 1)[1].split("function setEdgeLayout(", 1)[0]
        idx_switch = upd_block.index("const switchedConversation =")
        idx_next_bubble = upd_block.index("const nextBubble =")
        idx_role_flip = upd_block.index("const autoRoleFlip =")
        self.assertLess(idx_switch, idx_next_bubble)
        self.assertLess(idx_switch, idx_role_flip)
        self.assertIn("&& !switchedConversation", upd_block.split("const autoRoleFlip =", 1)[1].split(";", 1)[0])
        self.assertIn("stopHandoffMorph();", upd_block.split("if (switchedConversation)", 1)[1].split("const nextBubble =", 1)[0])
        self.assertIn("!nextPreviewMode && !switchedConversation && (mood === 'handoff_commander'", upd_block)

        # S2: stageEntry visible-state polling timer; hajimi_mcp preserves DATA_DIR host derivation (no forced host_focus="auto")
        self.assertIn("function startStagePoller()", stage_entry)
        self.assertIn("stopStagePoller();", stage_entry)
        self.assertIn("startStagePoller();", stage_entry)
        self.assertNotIn('host_focus="auto"', mcp_src)

        # S3: hook_state retains up to 24 sessions & records createdAt
        hook_src = (REPO_ROOT / "scripts/hook_state.py").read_text(encoding="utf-8")
        self.assertIn("if len(sessions) > 24:", hook_src)
        self.assertIn('"createdAt": created_at', hook_src)

        # S3: _pick_display_model honors selected_model when hook_event == ""
        self.assertEqual(
            telemetry._pick_display_model(
                selected_model="Claude Opus 4",
                hook_model="Gemini Neon",
                ctx_model="Gemini Neon",
                selected_step=10,
                latest_planner_step=8,
                hook_event="",
            ),
            "Claude Opus 4",
        )

        # S3 + S4 + S6 + S8 behavioral tests in temp dir
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "antigravity"
            ddir = root / "plugin_data" / "hajimi-starlight"
            ann_dir = root / "annotations"
            brain_dir = root / "brain"
            ddir.mkdir(parents=True)
            ann_dir.mkdir()
            brain_dir.mkdir()
            now = time.time()
            (ddir / "usage_cache.json").write_text(
                json.dumps({"fetchedAt": now, "groups": []}), encoding="utf-8"
            )

            # S3a: blank newly viewed conversation without transcript.jsonl is still selected
            cid_old = "a" * 36
            cid_blank = "b" * 36
            tp_old = brain_dir / cid_old / ".system_generated" / "logs" / "transcript.jsonl"
            tp_old.parent.mkdir(parents=True)
            tp_old.write_text(
                json.dumps({"type": "PLANNER_RESPONSE", "step_index": 1, "input_tokens": 100, "output_tokens": 20, "model": "Gemini Neon"}) + "\n",
                encoding="utf-8",
            )
            (ann_dir / f"{cid_old}.pbtxt").write_text(
                f'title:"Old" last_user_view_time:{{seconds:{int(now - 20)} nanos:0}}\n', encoding="utf-8"
            )
            (ann_dir / f"{cid_blank}.pbtxt").write_text(
                f'title:"Blank New" last_user_view_time:{{seconds:{int(now)} nanos:0}}\n', encoding="utf-8"
            )
            (ddir / "state.json").write_text(
                json.dumps({
                    "conversationId": cid_old,
                    "state": "coding",
                    "event": "PreToolUse",
                    "updatedAt": now - 2,
                    "transcriptPath": str(tp_old),
                    "sessions": {
                        cid_old: {
                            "conversationId": cid_old,
                            "state": "coding",
                            "event": "PreToolUse",
                            "updatedAt": now - 2,
                            "createdAt": now - 300,
                            "transcriptPath": str(tp_old),
                        }
                    },
                }),
                encoding="utf-8",
            )
            cands = telemetry._collect_host_candidates("app", ddir, ann_dir, brain_dir, None, now, scan_annotations=True)
            self.assertEqual(cands["activeConvId"], cid_blank)
            self.assertEqual(cands["activeRaw"]["state"], "idle")

            # S3b: hookless synthesized session recovers thinking from recent USER_INPUT (even with zero input_tokens yet)
            cid_hookless = "c" * 36
            tp_h = brain_dir / cid_hookless / ".system_generated" / "logs" / "transcript.jsonl"
            tp_h.parent.mkdir(parents=True)
            iso_now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now - 5))
            tp_h.write_text(
                json.dumps({"type": "USER_INPUT", "step_index": 1, "created_at": iso_now, "text": "hello"}) + "\n",
                encoding="utf-8",
            )
            (ann_dir / f"{cid_hookless}.pbtxt").write_text(
                f'title:"Hookless" last_user_view_time:{{seconds:{int(now + 2)} nanos:0}}\n', encoding="utf-8"
            )
            snap_h = telemetry.build_snapshot(data_dir=ddir, plugin_root=REPO_ROOT, annotations_dir=ann_dir)
            self.assertEqual(snap_h["activeConversationId"], cid_hookless)
            self.assertEqual(snap_h["effectiveState"], "thinking")

            # S3c: hookless synthesized session recovers working from recent PLANNER_RESPONSE with tool_calls
            tp_h.write_text(
                json.dumps({
                    "type": "PLANNER_RESPONSE",
                    "step_index": 2,
                    "created_at": iso_now,
                    "input_tokens": 500,
                    "output_tokens": 40,
                    "model": "Gemini Carbon",
                    "tool_calls": [{"name": "read_file"}],
                }) + "\n",
                encoding="utf-8",
            )
            snap_w = telemetry.build_snapshot(data_dir=ddir, plugin_root=REPO_ROOT, annotations_dir=ann_dir)
            self.assertEqual(snap_w["activeConversationId"], cid_hookless)
            self.assertEqual(snap_w["effectiveState"], "working")

            # S4: background unannotated session ticking PreToolUse updatedAt must NOT hijack user-clicked annotated session
            cid_bg = "d" * 36
            cid_clicked = "e" * 36
            sessions_map = {
                cid_clicked: {"conversationId": cid_clicked, "state": "idle", "event": "Stop", "updatedAt": now - 60, "createdAt": now - 600},
                cid_bg: {"conversationId": cid_bg, "state": "running", "event": "PreToolUse", "updatedAt": now - 0.5, "createdAt": now - 120},
            }
            ann_map = {
                cid_clicked: (False, "Clicked", now - 2.0, False),
                cid_bg: (False, "", 0.0, False),
            }
            picked = telemetry._pick_viewed_conversation(sessions_map, ann_map, {cid_clicked: int(now * 1e9)}, ddir, now)
            self.assertEqual(picked, cid_clicked)

            # S4b: brand-new SessionStart with fresh createdAt IS allowed when no newer annotated click occurred
            cid_start = "f" * 36
            sessions_map[cid_start] = {
                "conversationId": cid_start,
                "state": "idle",
                "event": "SessionStart",
                "updatedAt": now - 1.0,
                "createdAt": now - 1.0,
            }
            ann_map[cid_start] = (False, "", 0.0, False)
            picked_start = telemetry._pick_viewed_conversation(sessions_map, ann_map, {cid_clicked: int(now * 1e9)}, ddir, now)
            self.assertEqual(picked_start, cid_start)

            # S6: _choose_dual_host with preferred_host="app" keeps app when switching to browser (idle CLI does not steal)
            app_info = {"hostKind": "app", "hasSession": True, "activeUpdatedAt": now - 20, "activeRaw": {"state": "idle"}, "sortScore": now - 20, "liveLockedCount": 0}
            cli_info = {"hostKind": "cli", "hasSession": True, "activeUpdatedAt": now - 5, "activeRaw": {"state": "coding"}, "sortScore": now - 5, "liveLockedCount": 1}
            self.assertEqual(telemetry._choose_dual_host("auto", app_info, cli_info, now, preferred_host="app")["hostKind"], "app")
            # ...unless other host is freshly active (<=3s) while preferred host is idle
            cli_fresh = dict(cli_info, activeUpdatedAt=now - 1.0)
            self.assertEqual(telemetry._choose_dual_host("auto", app_info, cli_fresh, now, preferred_host="app")["hostKind"], "cli")

            # S8: read_context_metrics expands past 128 KiB to 1 MiB when last line is a 200 KiB tool result
            tp_big = root / "big" / "transcript.jsonl"
            tp_big.parent.mkdir(parents=True)
            usage_line = json.dumps({
                "type": "PLANNER_RESPONSE",
                "step_index": 5,
                "input_tokens": 12000,
                "cache_read_tokens": 3000,
                "output_tokens": 250,
                "model": "Gemini Neon",
                "created_at": iso_now,
            })
            giant_line = json.dumps({"type": "GENERIC", "step_index": 6, "content": "x" * 204800})
            tp_big.write_text(usage_line + "\n" + giant_line + "\n", encoding="utf-8")
            ctx_big = telemetry.read_context_metrics(
                {"transcriptPath": str(tp_big), "conversationId": "g" * 36, "modelName": "Gemini Neon"},
                {},
                brain_dir=brain_dir,
            )
            self.assertTrue(ctx_big["available"])
            self.assertEqual(ctx_big["usedTokens"], 15250)
            self.assertEqual(ctx_big["model"], "Gemini Neon")

        # S5, S6, S7 static checks on HajimiOverlay.swift
        self.assertNotIn("bestArea", swift_src.split("private func findAntigravityWindowFrame()", 1)[1].split("private func allScreensUnion()", 1)[0])
        self.assertIn("private var lastKnownHostSource: String", swift_src)
        self.assertIn('out["lastHost"] = lastKnownHostSource', swift_src)
        self.assertIn("cancelTranscriptWatchers()", swift_src.split("private func updateTranscriptWatcher(", 1)[1].split("private func fetchTelemetry(", 1)[0])
        self.assertIn("ensureDirectoryWatchersAttached()", swift_src)

        # S8 frontend checks: slotKey includes convId & toolName; renderClones takes silentImmediate on conversation switch
        self.assertIn("${effConv}|${personaId}|${mood}|${festKey}|${toolName}", pet_view)
        self.assertIn("renderClones(liveSubs, snap.subagentCount || liveSubs.length, switchedConversation)", pet_view)

        # E1, E2, E4 checks
        self.assertIn("run: {", mesh_src.split("export const MESH_PROFILES", 1)[1])
        patrol_block = pet_view.split("function startPatrolGait(", 1)[1].split("function stopRunLoop(", 1)[0]
        self.assertIn("drawMeshFrame(runStrip.img", patrol_block)
        self.assertIn("frame_count = 17 if cols == 18 else cols", previews_src)
        self.assertIn("assertNoUndeclaredCalls", build_mjs)

    def test_bg_drone_slots_do_not_overlap_bubble_or_each_other(self) -> None:
        import re
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        css_block = pet_view.split("export const PET_SHARED_CSS = `", 1)[1].split("`;", 1)[0]
        self.assertIn("function syncBgBubbleClearance(", pet_view)
        self.assertIn("--bg-bubble-bottom", pet_view)
        self.assertIn("bottom: var(--bg-bubble-bottom, 175px);", css_block)
        self.assertIn("bottom: var(--bg-bubble-bottom, 238px);", css_block)
        self.assertIn("bottom: var(--bg-bubble-bottom, 276px);", css_block)

        def _parse_slots(const_name: str) -> dict[int, list[tuple[int, int]]]:
            block = pet_view.split(f"const {const_name}:", 1)[1].split("};", 1)[0]
            out: dict[int, list[tuple[int, int]]] = {}
            for line in block.splitlines():
                m_row = re.match(r"\s*(\d+)\s*:\s*\[(.*)\]\s*,?\s*$", line)
                if not m_row:
                    continue
                cnt = int(m_row.group(1))
                pts = [(int(x), int(b)) for x, b in re.findall(r"\{\s*x:\s*(-?\d+),\s*b:\s*(-?\d+)\s*\}", m_row.group(2))]
                self.assertEqual(len(pts), cnt, f"{const_name}[{cnt}] length mismatch")
                out[cnt] = pts
            self.assertEqual(sorted(out.keys()), [1, 2, 3, 4, 5, 6])
            return out

        solo = _parse_slots("BG_SLOTS_SOLO")
        elev = _parse_slots("BG_SLOTS_ELEVATED")
        drone_h = 42

        # 1..3 solo background tasks must stay strictly below the default 175px bubble bottom
        for cnt in (1, 2, 3):
            for x, b in solo[cnt]:
                self.assertLess(b + drone_h, 175, f"BG_SLOTS_SOLO[{cnt}] gear ({x},{b}) reaches bubble bottom")

        # Pairwise non-overlap across all 1..6 counts in both solo and elevated modes
        for name, table in (("BG_SLOTS_SOLO", solo), ("BG_SLOTS_ELEVATED", elev)):
            for cnt, pts in table.items():
                for i in range(len(pts)):
                    for j in range(i + 1, len(pts)):
                        dx = abs(pts[i][0] - pts[j][0])
                        db = abs(pts[i][1] - pts[j][1])
                        self.assertFalse(
                            dx < 64 and db < drone_h,
                            f"{name}[{cnt}] overlap between {pts[i]} and {pts[j]}",
                        )

        # In elevated mode, the fallback CSS defaults must clear all gears intersecting |x| < 130
        for cnt in (1, 2, 3, 4):
            max_top = max(b + drone_h for x, b in elev[cnt] if abs(x) < 130)
            self.assertLessEqual(max_top + 10, 238, f"BG_SLOTS_ELEVATED[{cnt}] exceeds 238px default clearance")
        for cnt in (5, 6):
            max_top = max(b + drone_h for x, b in elev[cnt] if abs(x) < 130)
            self.assertLessEqual(max_top + 10, 276, f"BG_SLOTS_ELEVATED[{cnt}] exceeds 276px default clearance")

    def test_thermal_and_gpu_power_optimizations(self) -> None:
        # 1. Theme SVG wallpapers default to static zero-repaint (no infinite CSS animations) while keeping --living option
        wp_builder = (REPO_ROOT / "scripts/build_wallpapers.py").read_text(encoding="utf-8")
        self.assertIn('"--living"', wp_builder)
        for svg_name in (
            "chat-dark.svg",
            "chat-light.svg",
            "home-dark.svg",
            "home-light.svg",
            "home-mist.svg",
            "chat-mist.svg",
            "starlight-snow.svg",
            "starlight-snow-light.svg",
        ):
            svg_txt = (REPO_ROOT / "assets" / svg_name).read_text(encoding="utf-8")
            self.assertNotIn("@keyframes", svg_txt, f"{svg_name} should have zero infinite @keyframes by default")
            self.assertNotIn("infinite", svg_txt, f"{svg_name} should have zero infinite animations by default")

        # 2. State-adaptive FPS throttling + sleepy companion pause + hover-only collapsed orb pulse + 20fps gallery
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        stage_entry = (REPO_ROOT / "ui-src/src/stageEntry.ts").read_text(encoding="utf-8")
        self.assertIn("function getAdaptiveFrameIntervalMs(", pet_view)
        self.assertIn("return 125;", pet_view)
        self.assertIn("return 55;", pet_view)
        self.assertIn("return 16;", pet_view)
        self.assertIn("GALLERY_FRAME_INTERVAL_MS = 50", stage_entry)
        css_block = pet_view.split("export const PET_SHARED_CSS = `", 1)[1].split("`;", 1)[0]
        self.assertIn('.pet-stage[data-mood="sleepy"]:not(:hover) .bf-wrap', css_block)
        self.assertIn(".pet-stage.collapsed .pet-orb:hover", css_block)
        orb_css = css_block.split(".pet-orb {", 1)[1].split("}", 1)[0]
        self.assertNotIn("hjOrbPulse", orb_css)

        # 3 & 4. Zero cross-window backdrop-filter and zero per-frame canvas/star drop-shadow
        self.assertNotIn("backdrop-filter", css_block)
        canvas_css = css_block.split(".pet-canvas,\n  .pet-gl-canvas {", 1)[1].split("}", 1)[0]
        self.assertNotIn("drop-shadow", canvas_css)
        clone_cv_css = css_block.split(".pet-clone .c-cv {", 1)[1].split("}", 1)[0]
        self.assertNotIn("drop-shadow", clone_cv_css)
        buddy_svg_css = css_block.split(".pet-buddy-svg {", 1)[1].split("}", 1)[0]
        self.assertNotIn("drop-shadow", buddy_svg_css)
        star_breathe_kf = css_block.split("@keyframes hjStarBreathe {", 1)[1].split("}\n", 1)[0]
        self.assertNotIn("drop-shadow", star_breathe_kf)

        # 5. Native macOS global mouseMoved bounding-box short-circuit & throttling
        swift_src = (REPO_ROOT / "overlay/HajimiOverlay.swift").read_text(encoding="utf-8")
        for tok in (
            "cachedWindowFrame",
            "cachedHitBoundsInScreen",
            "recomputeCachedHitGeometry()",
            "lastGlobalMoveCheckAt",
            "!self.cachedHitBoundsInScreen.contains(loc)",
        ):
            self.assertIn(tok, swift_src)

    def test_right_prop_sew_animations_face_operated_prop(self) -> None:
        try:
            import numpy as np
            from PIL import Image
        except ImportError:
            self.skipTest("Pillow/NumPy not installed in this Python interpreter")

        # 1. Commander Sonnet sew: astrolabe is on viewer-right; side ribbon bow must sit on viewer-left (x < 56)
        cmd_sonnet = np.asarray(Image.open(REPO_ROOT / "assets/pet/strips/commander/sonnet/sew.webp").convert("RGBA"))
        f0_s = cmd_sonnet[:, :160, :]
        # Cream side-ribbon bow region (y=46..68): opaque cream pixels on viewer-left (x=38..54), none on old right (x=103..112)
        left_bow = (f0_s[46:68, 38:54, 3] > 120) & (f0_s[46:68, 38:54, 1] > 205) & (f0_s[46:68, 38:54, 2] > 185)
        old_right_bow = (f0_s[46:66, 103:112, 3] > 120) & (f0_s[46:66, 103:112, 1] > 205) & (f0_s[46:66, 103:112, 2] > 185)
        self.assertGreater(int(left_bow.sum()), 20, "commander/sonnet/sew side bow should be on viewer-left when facing right astrolabe")
        self.assertEqual(int(old_right_bow.sum()), 0, "commander/sonnet/sew old right-side bow remnant found")

        # 2. Carbon right-wheel sew strips: gold visor sits on viewer-left eye (x < neck_x) while facing right star-wheel
        carbon_cases = [
            ("assets/pet/strips/carbon/sew.webp", 76),
            ("assets/pet/strips/christmas/carbon/sew.webp", 67),
            ("assets/pet/strips/spring/carbon/sew.webp", 66),
            ("assets/pet/strips/halloween/carbon/sew.webp", 65),
        ]
        for rel_path, neck_x in carbon_cases:
            arr = np.asarray(Image.open(REPO_ROOT / rel_path).convert("RGBA"))
            f0 = arr[:, :160, :].astype(np.float32)
            eye_band = f0[50:69, :, :]
            gold_visor = (eye_band[:, :, 3] > 150) & (eye_band[:, :, 0] > 190) & (eye_band[:, :, 1] > 155) & ((eye_band[:, :, 1] - eye_band[:, :, 2]) > 45)
            xs = np.where(gold_visor)[1]
            self.assertGreater(len(xs), 15, f"{rel_path} missing gold visor pixels")
            self.assertLess(float(np.median(xs)), float(neck_x), f"{rel_path} visor should be on viewer-left when facing right wheel")


    def test_goal_and_sew_animations_have_no_truncated_border_walls(self) -> None:
        try:
            import numpy as np
            from PIL import Image
        except ImportError:
            self.skipTest("Pillow/NumPy not installed in this Python interpreter")

        # 1. Right-beam and star-emblem goal strips must have zero vertical cut walls at x=4 / x=155
        de_truncated_goals = (
            "commander/hydrogen/goal",
            "christmas/hydrogen/goal",
            "halloween/hydrogen/goal",
            "christmas/helium/goal",
            "midautumn/helium/goal",
            "spring/helium/goal",
            "halloween/helium/goal",
            "commander/sonnet/goal",
            "sonnet/goal",
            "spring/carbon/goal",
            "midautumn/carbon/goal",
            "halloween/carbon/goal",
            "carbon/goal",
            "spring/neon/goal",
            "christmas/neon/goal",
            "halloween/neon/goal",
        )
        for key in de_truncated_goals:
            arr = np.asarray(Image.open(REPO_ROOT / f"assets/pet/strips/{key}.webp").convert("RGBA"))
            self.assertEqual(arr.shape, (160, 18 * 160, 4), key)
            max_l4 = max(int((arr[:, i * 160 + 4, 3] > 40).sum()) for i in range(18))
            max_r4 = max(int((arr[:, i * 160 + 155, 3] > 40).sum()) for i in range(18))
            self.assertLessEqual(max_l4, 10, f"{key} still has left vertical cut wall (L4={max_l4})")
            self.assertLessEqual(max_r4, 10, f"{key} still has right vertical cut wall (R4={max_r4})")

        # 2. commander/sonnet/goal f05 has a complete symmetric left starburst (both left and right halves populated)
        cs = np.asarray(Image.open(REPO_ROOT / "assets/pet/strips/commander/sonnet/goal.webp").convert("RGBA"))
        f05 = cs[:, 5 * 160 : 6 * 160, :]
        warm_star = (f05[:, :62, 3] > 80) & (f05[:, :62, 0] > 210) & (f05[:, :62, 1] > 120)
        _, sxs = np.where(warm_star)
        med_cx = float(np.median(sxs))
        self.assertGreaterEqual(int(sxs.min()), 4, "commander/sonnet/goal starburst touches left border")
        self.assertGreater(int((sxs < med_cx - 2.5).sum()), 200, "commander/sonnet/goal missing reconstructed left half of starburst")
        self.assertGreater(int((sxs > med_cx + 2.5).sum()), 200, "commander/sonnet/goal missing right half of starburst")

        # 3. Wheel/aura sew & read strips no longer have 40..99px straight border walls
        for key in (
            "halloween/helium/sew",
            "christmas/helium/sew",
            "spring/helium/sew",
            "midautumn/helium/sew",
            "hydrogen/sew",
            "helium/sew",
            "spring/helium/read",
        ):
            arr = np.asarray(Image.open(REPO_ROOT / f"assets/pet/strips/{key}.webp").convert("RGBA"))
            max_l4 = max(int((arr[:, i * 160 + 4, 3] > 40).sum()) for i in range(18))
            max_r4 = max(int((arr[:, i * 160 + 155, 3] > 40).sum()) for i in range(18))
            self.assertLessEqual(max_l4, 12, f"{key} left aura wall too hard (L4={max_l4})")
            self.assertLessEqual(max_r4, 12, f"{key} right aura wall too hard (R4={max_r4})")

        # 4. De-truncation must never fade solid catgirl tails or commander capes into semi-transparent blur
        for key, y0, y1, x0, x1, min_px in (
            ("christmas/helium/sew", 85, 136, 122, 155, 1800),
            ("christmas/neon/goal", 96, 138, 126, 156, 1800),
            ("halloween/neon/goal", 96, 138, 126, 156, 1800),
            ("commander/sonnet/goal", 82, 132, 124, 153, 1200),
        ):
            arr = np.asarray(Image.open(REPO_ROOT / f"assets/pet/strips/{key}.webp").convert("RGBA"))
            cells = arr.reshape(160, 18, 160, 4).transpose(1, 0, 2, 3)
            tail_box = cells[:, y0:y1, x0:x1, 3]
            nz = tail_box[tail_box > 25]
            self.assertGreater(len(nz), min_px, f"{key} missing right-side tail/cape pixels")
            self.assertGreaterEqual(float(np.median(nz)), 245.0, f"{key} tail/cape is faded/blurry (median alpha={np.median(nz):.1f})")

        # 5. All left-star & right-star 4-point Gemini stars must have complete, needle-sharp, symmetric outer spikes
        def _measure_4pt_wings(frame: np.ndarray, x0: int, x1: int, cx0: int, cx1: int) -> tuple[int, int]:
            fi = frame.astype(np.int32)
            core_sub = fi[:, cx0:cx1, :]
            core = (core_sub[:, :, 3] > 160) & ((core_sub[:, :, 0] + core_sub[:, :, 1] + core_sub[:, :, 2]) > 560)
            spans = [
                int(np.where(core[:, x])[0].max() - np.where(core[:, x])[0].min() + 1)
                if int(core[:, x].sum()) >= 5
                else 0
                for x in range(core_sub.shape[1])
            ]
            cx = cx0 + int(np.argmax(spans))
            cys = np.where(core[:, cx - cx0])[0]
            self.assertGreater(len(cys), 0, f"missing vertical star axis in [{cx0}, {cx1})")
            cy = int(np.median(cys))
            band = fi[max(0, cy - 8) : min(160, cy + 9), x0:x1, :]
            wing = (band[:, :, 3] > 60) & ((band[:, :, 0] + band[:, :, 1] + band[:, :, 2]) > 380)
            wxs = x0 + np.where(wing)[1]
            return cx - int(wxs.min()), int(wxs.max()) - cx

        for key, x0, x1, cx0, cx1 in (
            ("christmas/neon/goal", 0, 66, 20, 52),
            ("halloween/neon/goal", 0, 72, 20, 56),
            ("spring/neon/goal", 0, 58, 18, 48),
            ("midautumn/neon/goal", 0, 56, 20, 52),
            ("carbon/goal", 0, 48, 16, 40),
            ("commander/carbon/goal", 0, 72, 24, 60),
            ("christmas/carbon/goal", 0, 66, 24, 56),
            ("spring/carbon/goal", 0, 62, 20, 50),
            ("midautumn/carbon/goal", 0, 68, 24, 56),
            ("halloween/carbon/goal", 0, 68, 24, 56),
        ):
            arr = np.asarray(Image.open(REPO_ROOT / f"assets/pet/strips/{key}.webp").convert("RGBA"))
            r_outer, r_inner = _measure_4pt_wings(arr[:, 5 * 160 : 6 * 160, :], x0, x1, cx0, cx1)
            self.assertGreaterEqual(r_outer, 18, f"{key} f05 outer left 4-point star spike truncated (R_outer={r_outer})")
            self.assertGreaterEqual(
                r_outer / max(1, r_inner),
                0.85,
                f"{key} f05 left 4-point star spike blunted vs inner right spike ({r_outer} vs {r_inner})",
            )

        for key, x0, x1, cx0, cx1 in (
            ("christmas/helium/goal", 96, 160, 108, 142),
            ("midautumn/helium/goal", 96, 160, 108, 142),
            ("spring/helium/goal", 96, 160, 108, 142),
            ("halloween/helium/goal", 98, 160, 110, 144),
            ("commander/hydrogen/goal", 98, 160, 108, 142),
            ("christmas/hydrogen/goal", 98, 160, 108, 142),
            ("halloween/hydrogen/goal", 98, 160, 108, 142),
            ("spring/hydrogen/goal", 104, 160, 112, 144),
            ("midautumn/hydrogen/goal", 106, 160, 114, 146),
        ):
            arr = np.asarray(Image.open(REPO_ROOT / f"assets/pet/strips/{key}.webp").convert("RGBA"))
            r_inner, r_outer = _measure_4pt_wings(arr[:, 5 * 160 : 6 * 160, :], x0, x1, cx0, cx1)
            self.assertGreaterEqual(r_outer, 18, f"{key} f05 outer right 4-point star spike truncated (R_outer={r_outer})")
            self.assertGreaterEqual(
                r_outer / max(1, r_inner),
                0.85,
                f"{key} f05 right 4-point star spike blunted vs inner left spike ({r_outer} vs {r_inner})",
            )

        # 6. Global 4-edge completeness invariant across ALL 360 18-frame WebP strips (top, bottom, left, right)
        for sp in sorted((REPO_ROOT / "assets/pet/strips").rglob("*.webp")):
            rel = sp.relative_to(REPO_ROOT / "assets/pet/strips").as_posix()
            cells = np.asarray(Image.open(sp).convert("RGBA")).reshape(160, 18, 160, 4).transpose(1, 0, 2, 3)
            a = cells[:, :, :, 3] > 35
            e1 = max(
                max(int(a[i, :, 1].sum()) for i in range(18)),
                max(int(a[i, :, 158].sum()) for i in range(18)),
                max(int(a[i, 1, :].sum()) for i in range(18)),
                max(int(a[i, 158, :].sum()) for i in range(18)),
            )
            e4 = max(
                max(int(a[i, :, 4].sum()) for i in range(18)),
                max(int(a[i, :, 155].sum()) for i in range(18)),
                max(int(a[i, 4, :].sum()) for i in range(18)),
                max(int(a[i, 155, :].sum()) for i in range(18)),
            )
            self.assertLess(e1, 4, f"{rel} has 1px outer-perimeter truncation (e1={e1})")
            self.assertLess(e4, 10, f"{rel} has 4px inward border wall/truncation (e4={e4})")

        # 7. sonnet/goal 8-ray golden Claude starburst must stay symmetric & unclipped across peak scaling frames (f05..f13)
        sg = np.asarray(Image.open(REPO_ROOT / "assets/pet/strips/sonnet/goal.webp").convert("RGBA"))
        for fi in (5, 8, 11, 13):
            fr = sg[:, fi * 160 : (fi + 1) * 160, :].astype(np.int32)
            star_sub = fr[:, 88:156, :]
            warm = (star_sub[:, :, 3] > 140) & (star_sub[:, :, 0] > 200) & (star_sub[:, :, 1] > 110)
            spans = [
                int(np.where(warm[:, x])[0].max() - np.where(warm[:, x])[0].min() + 1)
                if int(warm[:, x].sum()) >= 5
                else 0
                for x in range(star_sub.shape[1])
            ]
            ci = int(np.argmax(spans))
            cx = 88 + ci
            vspan = max(spans)
            self.assertGreaterEqual(vspan, 45, f"sonnet/goal f{fi:02d} top/bottom starburst rays chopped (vspan={vspan})")
            cys = np.where(warm[:, ci])[0]
            cy = int(np.median(cys))
            hband = fr[max(0, cy - 6) : min(160, cy + 7), 88:156, :]
            cols = ((hband[:, :, 3] > 100) & (hband[:, :, 0] > 200) & (hband[:, :, 1] > 120)).any(axis=0)
            lx = ci
            while lx > 0 and (cols[lx - 1] or (lx > 1 and cols[lx - 2])):
                lx -= 1
            rx = ci
            while rx < len(cols) - 1 and (cols[rx + 1] or (rx < len(cols) - 2 and cols[rx + 2])):
                rx += 1
            r_left = ci - lx
            r_right = rx - ci
            self.assertGreaterEqual(r_right, 20, f"sonnet/goal f{fi:02d} right starburst ray clipped (r_right={r_right})")
            self.assertGreaterEqual(
                r_right / max(1, r_left),
                0.88,
                f"sonnet/goal f{fi:02d} starburst asymmetric ({r_left} vs {r_right})",
            )
            self.assertLessEqual(88 + rx, 152, f"sonnet/goal f{fi:02d} starburst touches right edge ({88 + rx})")

        # 8. carbon/goal & neon/goal: symmetric 4-point star spikes across all peak frames + zero ghost stars in quiet frames
        cg = np.asarray(Image.open(REPO_ROOT / "assets/pet/strips/carbon/goal.webp").convert("RGBA"))
        for fi in (5, 8, 11, 13):
            r_l, r_r = _measure_4pt_wings(cg[:, fi * 160 : (fi + 1) * 160, :], 0, 74, 24, 52)
            self.assertGreaterEqual(r_l, 22, f"carbon/goal f{fi:02d} left 4-point spike clipped (r_l={r_l})")
            self.assertGreaterEqual(
                r_l / max(1, r_r),
                0.88,
                f"carbon/goal f{fi:02d} left spike blunted vs right spike ({r_l} vs {r_r})",
            )
        for fi in (0, 16, 17):
            left_edge = cg[:, fi * 160 : fi * 160 + 22, 3] > 35
            self.assertEqual(int(left_edge.sum()), 0, f"carbon/goal f{fi:02d} has stray ghost star on left edge")

        ng = np.asarray(Image.open(REPO_ROOT / "assets/pet/strips/neon/goal.webp").convert("RGBA"))
        for fi in range(18):
            left_pad = ng[:, fi * 160 : fi * 160 + 6, 3] > 35
            self.assertEqual(int(left_pad.sum()), 0, f"neon/goal f{fi:02d} star touches left border")

        # 9. Zero stray disconnected ghost stars near far right edge on quiet frames of Helium/Hydrogen festival goals
        for key, x_cut in (
            ("christmas/helium/goal", 138),
            ("midautumn/helium/goal", 138),
            ("halloween/helium/goal", 144),
            ("commander/hydrogen/goal", 138),
            ("christmas/hydrogen/goal", 138),
            ("spring/hydrogen/goal", 138),
            ("midautumn/hydrogen/goal", 138),
        ):
            arr = np.asarray(Image.open(REPO_ROOT / f"assets/pet/strips/{key}.webp").convert("RGBA"))
            for fi in (0, 16):
                far_r = arr[:, fi * 160 + x_cut : (fi + 1) * 160, 3] > 35
                self.assertEqual(int(far_r.sum()), 0, f"{key} f{fi:02d} has stray right-edge ghost star (x>={x_cut})")

        # 10. Non-goal clip restorations: commander/neon/think floating crystal & midautumn/helium/sew rounded wheel aura
        cnt = np.asarray(Image.open(REPO_ROOT / "assets/pet/strips/commander/neon/think.webp").convert("RGBA"))
        for fi in (5, 7, 9, 11, 13):
            right_pad = cnt[:, fi * 160 + 154 : (fi + 1) * 160, 3] > 35
            self.assertEqual(int(right_pad.sum()), 0, f"commander/neon/think f{fi:02d} floating crystal clipped at right edge")

        mhs = np.asarray(Image.open(REPO_ROOT / "assets/pet/strips/midautumn/helium/sew.webp").convert("RGBA"))
        for fi in (3, 5, 7, 9, 11):
            col9 = int((mhs[:, fi * 160 + 9, 3] > 40).sum())
            col8 = int((mhs[:, fi * 160 + 8, 3] > 40).sum())
            if col9 >= 15:
                self.assertGreaterEqual(col8, 10, f"midautumn/helium/sew f{fi:02d} has abrupt vertical cut wall at x=9")

        # 11. UI & WebGL scaling clip safeguards for companion star/Claude SVG and mesh deformation
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        css_block = pet_view.split("export const PET_SHARED_CSS = `", 1)[1].split("`;", 1)[0]
        buddy_svg_css = css_block.split(".pet-buddy-svg {", 1)[1].split("}", 1)[0]
        self.assertIn("transform-origin: 50% 50%;", buddy_svg_css)
        self.assertIn("overflow: visible;", buddy_svg_css)
        buddy_btn_css = css_block.split(".pet-buddy-btn {", 1)[1].split("}", 1)[0]
        self.assertIn("overflow: visible;", buddy_btn_css)
        mesh_src = (REPO_ROOT / "ui-src/src/petMeshRenderer.ts").read_text(encoding="utf-8")
        goal_mesh_block = mesh_src.split("goal: {", 1)[1].split("},", 1)[0]
        self.assertIn("tailSide: -1", goal_mesh_block)
        self.assertIn("edgeGuard", mesh_src)

    def test_opus_head_and_body_size_consistency_across_all_outfits(self) -> None:
        try:
            import numpy as np
            from PIL import Image
        except ImportError:
            self.skipTest("Pillow/NumPy not installed in this Python interpreter")

        sys.path.insert(0, str(REPO_ROOT / "scripts"))
        import normalize_pet_sizes as nps

        # 1. All 5 non-daily opus/think strips must keep overhead halo separated so body CC top sits at y in [15, 19] (h in [129, 133])
        for fid in ("commander", "christmas", "spring", "midautumn", "halloween"):
            arr = np.asarray(Image.open(REPO_ROOT / f"assets/pet/strips/{fid}/opus/think.webp").convert("RGBA"))
            f0 = arr[:, :160, :]
            bb = nps.largest_cc_bbox(f0[:, :, 3] > 25)
            self.assertIsNotNone(bb, f"{fid}/opus/think empty")
            y0, y1, _, _, _ = bb
            self.assertGreaterEqual(y0, 15, f"{fid}/opus/think halo merged into body CC (y0={y0})")
            self.assertLessEqual(y0, 19, f"{fid}/opus/think body crown too low / shrunken (y0={y0})")
            self.assertIn(y1 - y0 + 1, range(128, 134), f"{fid}/opus/think unexpected body height {y1 - y0 + 1}")
            # Overhead halo remains visible above y=15
            self.assertGreater(int((f0[:15, :, 3] > 35).sum()), 20, f"{fid}/opus/think lost overhead starlight halo")

        # 2. Daily opus head width across summon/coding/think/compact/spin matches idle within natural hair/pose spread (>= 52px)
        for act in ("idle", "think", "coding", "compact", "summon", "spin"):
            arr = np.asarray(Image.open(REPO_ROOT / f"assets/pet/strips/opus/{act}.webp").convert("RGBA"))
            f0 = arr[:, :160, :]
            head_band = f0[22:66, 38:122, 3] > 40
            hw = max((int(np.where(head_band[r])[0].max() - np.where(head_band[r])[0].min() + 1) if np.any(head_band[r]) else 0) for r in range(head_band.shape[0]))
            self.assertGreaterEqual(hw, 52, f"opus/{act}.webp head still shrunken (head_w={hw})")

        # 3. halloween/opus/celebrate standing start/end frames are grounded and full height (not floating at y_bot=131 / h=119)
        cel = np.asarray(Image.open(REPO_ROOT / "assets/pet/strips/halloween/opus/celebrate.webp").convert("RGBA"))
        for fi in (0, 1, 16, 17):
            ys = np.where(cel[:, fi * 160 : (fi + 1) * 160, 3] > 25)[0]
            self.assertGreaterEqual(int(ys.max()), 145, f"halloween/opus/celebrate f{fi:02d} floating (y_bot={ys.max()})")
            self.assertGreaterEqual(int(ys.max() - ys.min() + 1), 129, f"halloween/opus/celebrate f{fi:02d} shrunken")

    def test_head_to_body_proportion_consistency_across_all_outfits(self) -> None:
        try:
            import numpy as np
            from PIL import Image
        except ImportError:
            self.skipTest("Pillow/NumPy not installed in this Python interpreter")

        sys.path.insert(0, str(REPO_ROOT / "scripts"))
        import normalize_pet_sizes as nps

        def _measure_chin_and_face(f0: np.ndarray) -> tuple[float, int, int]:
            bb = nps.largest_cc_bbox(f0[:, :, 3] > 25)
            self.assertIsNotNone(bb)
            y0, y1, _, _, cx = bb
            char_h = y1 - y0 + 1
            r, g, b = f0[:, :, 0].astype(np.int16), f0[:, :, 1].astype(np.int16), f0[:, :, 2].astype(np.int16)
            a = f0[:, :, 3] > 160
            skin = a & (r >= 200) & (g >= 158) & (b >= 130) & ((r - b) >= 12) & ((r - g) >= 3) & ((r - g) <= 70) & ((g - b) >= -6)
            icx = int(round(cx))
            fx0, fx1 = max(0, icx - 32), min(160, icx + 33)
            sy0, sy1 = max(0, y0 + int(char_h * 0.16)), min(160, y0 + int(char_h * 0.62))
            row_cnt = np.zeros(160, dtype=np.int32)
            row_span = np.zeros(160, dtype=np.int32)
            row_cx = np.full(160, float(icx))
            for y in range(sy0, sy1):
                xs = np.nonzero(skin[y, fx0:fx1])[0]
                if len(xs) >= 5:
                    xs = xs + fx0
                    med = float(np.median(xs))
                    core = xs[np.abs(xs - med) <= 22]
                    if len(core) >= 5:
                        row_span[y] = int(core.max() - core.min() + 1)
                        row_cnt[y] = int(len(core))
                        row_cx[y] = float(np.mean(core))
            sm = np.convolve(row_cnt.astype(float), [0.25, 0.5, 0.25], mode="same")
            cheek_y = int(np.argmax(sm[sy0:sy1])) + sy0
            face_w = int(row_span[max(sy0, cheek_y - 3) : min(sy1, cheek_y + 3)].max())
            face_cx = float(row_cx[cheek_y])
            f_l = max(0, int(round(face_cx)) - max(8, face_w // 2))
            f_r = min(160, int(round(face_cx)) + max(8, face_w // 2) + 1)
            chin_y = cheek_y
            prev_cnt = row_cnt[cheek_y]
            for y in range(cheek_y + 1, min(159, cheek_y + 12)):
                cnt = int(skin[y, f_l:f_r].sum())
                mid = (
                    0.3 * r[y, max(0, int(face_cx) - 4) : min(160, int(face_cx) + 5)]
                    + 0.6 * g[y, max(0, int(face_cx) - 4) : min(160, int(face_cx) + 5)]
                    + 0.1 * b[y, max(0, int(face_cx) - 4) : min(160, int(face_cx) + 5)]
                ).mean()
                if cnt < max(3, int(face_w * 0.22)):
                    break
                if y >= cheek_y + 3 and mid < 165 and cnt < int(face_w * 0.60):
                    chin_y = y
                    break
                if y >= cheek_y + 4 and cnt > prev_cnt + 3 and prev_cnt < int(face_w * 0.65):
                    break
                chin_y = y
                prev_cnt = cnt
            heads = float(y1 - y0 + 1) / max(1.0, float(chin_y - y0 + 1))
            return heads, face_w, cheek_y

        # 1. All 30 festival think strips maintain uniform chibi proportions (neither tall/slender nor over-inflated) & crispness
        for fid in ("commander", "christmas", "spring", "midautumn", "halloween"):
            for pid in ("neon", "carbon", "helium", "hydrogen", "opus", "sonnet"):
                arr = np.asarray(Image.open(REPO_ROOT / f"assets/pet/strips/{fid}/{pid}/think.webp").convert("RGBA"))
                f0 = arr[:, :160, :]
                heads, face_w, cheek_y = _measure_chin_and_face(f0)
                self.assertLessEqual(heads, 2.40, f"{fid}/{pid}/think too tall/slender (heads={heads:.2f})")
                self.assertGreaterEqual(face_w, 27, f"{fid}/{pid}/think face too narrow (face_w={face_w})")
                self.assertLessEqual(face_w, 46, f"{fid}/{pid}/think face over-inflated (face_w={face_w})")
                self.assertGreaterEqual(nps.frame_laplacian_var(f0), 1500.0, f"{fid}/{pid}/think lost sharpness")

        # Specifically guard midautumn/neon/think face size parity against midautumn/neon/bg (within +/-4px width & +/-4px cheek Y)
        mnt_f0 = np.asarray(Image.open(REPO_ROOT / "assets/pet/strips/midautumn/neon/think.webp").convert("RGBA"))[:, :160, :]
        mnb_f0 = np.asarray(Image.open(REPO_ROOT / "assets/pet/strips/midautumn/neon/bg.webp").convert("RGBA"))[:, :160, :]
        _, mnt_fw, mnt_cy = _measure_chin_and_face(mnt_f0)
        _, mnb_fw, mnb_cy = _measure_chin_and_face(mnb_f0)
        self.assertLessEqual(abs(mnt_fw - mnb_fw), 4, f"midautumn/neon/think face_w={mnt_fw} diverges from bg face_w={mnb_fw}")
        self.assertLessEqual(abs(mnt_cy - mnb_cy), 4, f"midautumn/neon/think cheek_y={mnt_cy} diverges from bg cheek_y={mnb_cy}")

        # 2. Previously tall Mid-Autumn standing strips, perched compact poses & opus/helium summon match chibi proportions
        for key, max_heads, min_fw, max_fw in (
            ("midautumn/neon/bg", 2.30, 28, 36),
            ("midautumn/neon/goal", 2.30, 28, 36),
            ("midautumn/neon/read", 2.30, 27, 36),
            ("midautumn/neon/draw", 2.30, 28, 36),
            ("midautumn/neon/compact", 2.35, 25, 35),
            ("midautumn/helium/bg", 2.30, 27, 38),
            ("midautumn/helium/draw", 2.40, 28, 42),
            ("midautumn/helium/read", 2.30, 27, 38),
            ("midautumn/hydrogen/bg", 2.30, 27, 38),
            ("neon/compact", 2.25, 24, 34),
            ("carbon/compact", 2.30, 25, 35),
            ("hydrogen/compact", 2.25, 23, 34),
            ("opus/summon", 2.25, 32, 42),
            ("helium/summon", 2.30, 27, 38),
        ):
            f0 = np.asarray(Image.open(REPO_ROOT / f"assets/pet/strips/{key}.webp").convert("RGBA"))[:, :160, :]
            heads, face_w, _ = _measure_chin_and_face(f0)
            self.assertLessEqual(heads, max_heads, f"{key} head-to-body ratio drifted tall (heads={heads:.2f})")
            self.assertGreaterEqual(face_w, min_fw, f"{key} face too narrow (face_w={face_w})")
            self.assertLessEqual(face_w, max_fw, f"{key} face over-inflated (face_w={face_w})")
        opus_sum_f0 = np.asarray(Image.open(REPO_ROOT / "assets/pet/strips/opus/summon.webp").convert("RGBA"))[:, :160, :]
        self.assertGreaterEqual(nps.frame_laplacian_var(opus_sum_f0), 700.0, "opus/summon sharpness regressed")


class TestSessionAndBgTaskMismatchRegressions(unittest.TestCase):
    def test_bg_tasks_cleared_on_timestamped_cancel_multiline_checkpoint_and_dormant_turn(self) -> None:
        cid = "11112222-3333-4444-5555-666677778888"
        now = time.time()
        past_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now - 36000))
        now_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now))

        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            tr = root / "transcript.jsonl"
            # 1. Compaction CHECKPOINT with multi-line timer Prompt containing braces + timestamped manage_task kills
            cp_content = (
                "# Summary\nCompacted.\n"
                "# Running Background Tasks\n"
                + json.dumps({
                    "taskId": f"{cid}/task-2",
                    "toolName": "run_command",
                    "toolSummary": "Run clip script",
                    "description": "bash run-clip-agy.sh",
                    "isDaemon": False,
                    "startTime": past_iso,
                })
                + "\n"
                + json.dumps({
                    "taskId": f"{cid}/task-59",
                    "toolName": "schedule",
                    "toolSummary": "Check clip status",
                    "description": "Timer: 8m, Prompt: Check clip progress\nIf {done: true}, summarize results.",
                    "isDaemon": False,
                    "startTime": past_iso,
                })
                + "\n"
                + json.dumps({
                    "taskId": f"{cid}/task-61",
                    "toolName": "schedule",
                    "toolSummary": "Check clip upload",
                    "description": "Cron: */8 * * * *, Prompt: Check clip queue\nReport status",
                    "isDaemon": False,
                    "startTime": now_iso,
                })
            )
            lines = [
                json.dumps({"type": "CHECKPOINT", "step_index": 62, "status": "DONE", "created_at": past_iso, "content": cp_content}),
                # task-59 (multi-line Timer: 8m from 10h ago) must auto-expire; task-2 & task-61 remain before cleanup
            ]
            tr.write_text("\n".join(lines) + "\n", encoding="utf-8")
            tasks_mid, _ = telemetry._extract_bg_tasks_from_transcript(tr, {})
            self.assertEqual([t["taskId"] for t in tasks_mid], [f"{cid}/task-2", f"{cid}/task-61"])

            # Now assistant cleans up task-2 (timestamped GENERIC "Task ... cancelled.") and task-61 (manage_task kill with shortId)
            lines.extend([
                json.dumps({
                    "type": "PLANNER_RESPONSE",
                    "step_index": 63,
                    "created_at": now_iso,
                    "tool_calls": [
                        {"name": "manage_task", "args": {"Action": "kill", "TaskId": f"{cid}/task-2"}},
                        {"name": "manage_task", "args": {"Action": "kill", "TaskId": "task-61"}},
                    ],
                }),
                json.dumps({
                    "type": "GENERIC",
                    "step_index": 64,
                    "status": "DONE",
                    "created_at": now_iso,
                    "content": f'Created At: {now_iso}\nCompleted At: {now_iso}\nTask "{cid}/task-2" cancelled.',
                }),
                json.dumps({
                    "type": "GENERIC",
                    "step_index": 65,
                    "status": "DONE",
                    "created_at": now_iso,
                    "content": f"Created At: {now_iso}\nCompleted At: {now_iso}\nTerminated requested task.",
                }),
            ])
            tr.write_text("\n".join(lines) + "\n", encoding="utf-8")
            tasks_clean, _ = telemetry._extract_bg_tasks_from_transcript(tr, {})
            self.assertEqual(tasks_clean, [])

            # 2. Even if an orphaned task never emitted a cancel/finish line, a concluded turn dormant >2h settles to sleepy (0 BG tasks)
            ag_home = root / "antigravity"
            ddir = ag_home / "plugin_data/hajimi-starlight"
            ann_dir = ag_home / "annotations"
            brain_dir = ag_home / "brain"
            ddir.mkdir(parents=True)
            ann_dir.mkdir(parents=True)
            tp_dormant = brain_dir / cid / ".system_generated/logs/transcript.jsonl"
            tp_dormant.parent.mkdir(parents=True)
            tp_dormant.write_text(
                "\n".join([
                    json.dumps({
                        "type": "PLANNER_RESPONSE",
                        "step_index": 1,
                        "created_at": past_iso,
                        "model": "claude-sonnet-5-5",
                        "input_tokens": 5000,
                        "output_tokens": 200,
                        "tool_calls": [{"name": "run_command", "args": {"toolSummary": "Run clip script"}}],
                    }),
                    json.dumps({
                        "type": "GENERIC",
                        "step_index": 2,
                        "status": "RUNNING",
                        "created_at": past_iso,
                        "content": f"Created At: {past_iso}\nTool is running as a background task with task id: {cid}/task-2",
                    }),
                    json.dumps({
                        "type": "PLANNER_RESPONSE",
                        "step_index": 3,
                        "created_at": past_iso,
                        "model": "claude-sonnet-5-5",
                        "input_tokens": 6000,
                        "output_tokens": 180,
                        "content": "我已经清理了所有后台任务。",
                        "tool_calls": [],
                    }),
                ]) + "\n",
                encoding="utf-8",
            )
            os.utime(tp_dormant, (now - 36000, now - 36000))
            (ann_dir / f"{cid}.pbtxt").write_text(
                f'title: "Run YouTube Clip Script And Summarize"\nlast_user_view_time: {{\n  seconds: {int(now)}\n}}\n',
                encoding="utf-8",
            )
            shared_io.atomic_write_json(
                ddir / "usage_cache.json",
                {"fetchedAt": now, "groups": [{"name": "Claude", "buckets": []}]},
            )
            snap = telemetry.build_snapshot(
                data_dir=ddir,
                plugin_root=REPO_ROOT,
                annotations_dir=ann_dir,
            )
            self.assertEqual(snap["activeConversationId"], cid)
            self.assertEqual(snap["bgTaskCount"], 0)
            self.assertEqual(snap["bgTasks"], [])
            self.assertEqual(snap["effectiveState"], "sleepy")

            # 3. hook_state.py PostToolUse manage_task clears bgTasks with Created At timestamp headers and short TaskId
            env = {**os.environ, "PLUGIN_DATA": str(ddir)}
            for payload in (
                {
                    "hookEventName": "PostToolUse",
                    "conversationId": cid,
                    "modelName": "claude-sonnet-5-5",
                    "transcriptPath": str(tp_dormant),
                    "toolCall": {"name": "run_command", "args": {"toolSummary": "Run clip script"}},
                    "result": f"Created At: {now_iso}\nTool is running as a background task with task id: {cid}/task-2",
                },
                {
                    "hookEventName": "PostToolUse",
                    "conversationId": cid,
                    "modelName": "claude-sonnet-5-5",
                    "transcriptPath": str(tp_dormant),
                    "toolCall": {"name": "schedule", "args": {"Prompt": "Check clip"}},
                    "result": f"Created At: {now_iso}\nTool is running as a background task with task id: {cid}/task-61",
                },
            ):
                subprocess.run(
                    [sys.executable, str(REPO_ROOT / "scripts/hook_state.py")],
                    input=json.dumps(payload),
                    env=env,
                    capture_output=True,
                    text=True,
                    check=True,
                )
            st_mid = shared_io.load_json(ddir / "state.json")
            self.assertEqual(set(st_mid["sessions"][cid]["bgTasks"].keys()), {f"{cid}/task-2", f"{cid}/task-61"})

            for kill_payload in (
                {
                    "hookEventName": "PostToolUse",
                    "conversationId": cid,
                    "modelName": "claude-sonnet-5-5",
                    "transcriptPath": str(tp_dormant),
                    "toolCall": {"name": "manage_task", "args": {"Action": "status", "TaskId": f"{cid}/task-2"}},
                    "result": f'Created At: {now_iso}\nCompleted At: {now_iso}\nTask "{cid}/task-2" cancelled.',
                },
                {
                    "hookEventName": "PostToolUse",
                    "conversationId": cid,
                    "modelName": "claude-sonnet-5-5",
                    "transcriptPath": str(tp_dormant),
                    "toolCall": {"name": "manage_task", "args": {"Action": "kill", "TaskId": "61"}},
                    "result": f"Created At: {now_iso}\nCompleted At: {now_iso}\nKilled.",
                },
            ):
                subprocess.run(
                    [sys.executable, str(REPO_ROOT / "scripts/hook_state.py")],
                    input=json.dumps(kill_payload),
                    env=env,
                    capture_output=True,
                    text=True,
                    check=True,
                )
            st_end = shared_io.load_json(ddir / "state.json")
            self.assertEqual(st_end["sessions"][cid]["bgTasks"], {})

    def test_session_switch_handles_prototext_spaces_unmount_skew_and_churn(self) -> None:
        now = time.time()
        cid_running = "aaaaaaaa-1111-2222-3333-444444444444"
        cid_selected = "bbbbbbbb-1111-2222-3333-444444444444"
        cid_big_sub = "cccccccc-1111-2222-3333-444444444444"
        now_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now))
        past_iso = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now - 36000))

        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            ddir = root / "data"
            ann_dir = root / "annotations"
            brain_dir = root / "brain"
            ddir.mkdir()
            ann_dir.mkdir()

            # >4KB first-line subagent transcript must still be recognized as a subagent
            tp_sub = brain_dir / cid_big_sub / ".system_generated/logs/transcript.jsonl"
            tp_sub.parent.mkdir(parents=True)
            tp_sub.write_text(
                json.dumps({"type": "SYSTEM_MESSAGE", "content": "S" * 16384}) + "\n",
                encoding="utf-8",
            )
            self.assertTrue(shared_io.is_subagent_transcript(tp_sub))

            tp_run = brain_dir / cid_running / ".system_generated/logs/transcript.jsonl"
            tp_run.parent.mkdir(parents=True)
            tp_run.write_text(
                "\n".join([
                    json.dumps({
                        "type": "PLANNER_RESPONSE",
                        "step_index": 1,
                        "created_at": now_iso,
                        "model": "claude-sonnet-5-5",
                        "input_tokens": 4000,
                        "output_tokens": 100,
                        "tool_calls": [{"name": "run_command", "args": {"toolSummary": "Run clip script"}}],
                    }),
                    json.dumps({
                        "type": "GENERIC",
                        "step_index": 2,
                        "status": "RUNNING",
                        "created_at": now_iso,
                        "content": f"Created At: {now_iso}\nTool is running as a background task with task id: {cid_running}/task-1",
                    }),
                ]) + "\n",
                encoding="utf-8",
            )

            tp_sel = brain_dir / cid_selected / ".system_generated/logs/transcript.jsonl"
            tp_sel.parent.mkdir(parents=True)
            tp_sel.write_text(
                json.dumps({
                    "type": "PLANNER_RESPONSE",
                    "step_index": 4,
                    "created_at": past_iso,
                    "model": "claude-sonnet-5-5",
                    "input_tokens": 8000,
                    "output_tokens": 300,
                    "content": "Done 10h ago.",
                    "tool_calls": [],
                }) + "\n",
                encoding="utf-8",
            )
            os.utime(tp_sel, (now - 36000, now - 36000))

            shared_io.atomic_write_json(
                ddir / "usage_cache.json",
                {"fetchedAt": now, "groups": [{"name": "Claude", "buckets": []}]},
            )
            shared_io.atomic_write_json(
                ddir / "state.json",
                {
                    "conversationId": cid_running,
                    "state": "bg_tasks",
                    "event": "PostToolUse",
                    "modelName": "claude-sonnet-5-5",
                    "updatedAt": now - 2.0,
                    "transcriptPath": str(tp_run),
                    "sessions": {
                        cid_running: {
                            "conversationId": cid_running,
                            "state": "bg_tasks",
                            "event": "PostToolUse",
                            "modelName": "claude-sonnet-5-5",
                            "updatedAt": now - 2.0,
                            "createdAt": now - 120.0,
                            "transcriptPath": str(tp_run),
                        }
                    },
                },
            )

            base_sec = int(now) - 20
            # Initially user is viewing cid_running
            (ann_dir / f"{cid_running}.pbtxt").write_text(
                f'title: "Run YouTube Clip Script and Summarize" last_user_view_time: {{ seconds: {base_sec} nanos: 0 }} plan_execute: false\n',
                encoding="utf-8",
            )
            snap1 = telemetry.build_snapshot(
                data_dir=ddir,
                plugin_root=REPO_ROOT,
                annotations_dir=ann_dir,
                cli_data_dir=root / "cli_data",
                cli_annotations_dir=root / "cli_ann",
                cli_presence_dir=root / "cli_pres",
                cli_brain_dir=root / "cli_brain",
                host_focus="app",
            )
            # Patch brain_dir lookup via DEFAULT_APP_HOME or state.json transcriptPath; verify initial running session
            self.assertEqual(snap1["activeConversationId"], cid_running)
            self.assertEqual(snap1["effectiveState"], "bg_tasks")
            self.assertEqual(snap1["bgTaskCount"], 1)

            # Now user clicks cid_selected (10h old, not in state.json['sessions']), using Go prototext multiline/spaces,
            # AND cid_running flushes an unmount timestamp 40ms AFTER cid_selected's mount timestamp!
            click_sec = int(now)
            p_sel = ann_dir / f"{cid_selected}.pbtxt"
            p_sel.write_text(
                f'title: "Run YouTube Clip Script And Summarize"\nlast_user_view_time {{\n  seconds: {click_sec}\n  nanos: 100000000\n}}\nplan_execute: false\n',
                encoding="utf-8",
            )
            p_run = ann_dir / f"{cid_running}.pbtxt"
            p_run.write_text(
                f'title: "Run YouTube Clip Script and Summarize" last_user_view_time: {{ seconds: {click_sec} nanos: 140000000 }} plan_execute: false\n',
                encoding="utf-8",
            )
            # Plus 30 subagent/background pbtxt files get newer mtimes without user view time
            for idx in range(30):
                p_churn = ann_dir / f"99999999-0000-0000-0000-{idx:012d}.pbtxt"
                p_churn.write_text(f'title: "Bg {idx}"\n', encoding="utf-8")

            orig_find = telemetry._find_latest_transcript

            def find_in_temp_brain(state_tp: str, conv_id: str = "", brain_dir: Path | None = None) -> Path | None:
                return orig_find(state_tp, conv_id, brain_dir=root / "brain")

            with unittest.mock.patch.object(telemetry, "_find_latest_transcript", side_effect=find_in_temp_brain):
                snap2 = telemetry.build_snapshot(
                    data_dir=ddir,
                    plugin_root=REPO_ROOT,
                    annotations_dir=ann_dir,
                    cli_data_dir=root / "cli_data",
                    cli_annotations_dir=root / "cli_ann",
                    cli_presence_dir=root / "cli_pres",
                    cli_brain_dir=root / "cli_brain",
                    host_focus="app",
                )
                self.assertEqual(snap2["activeConversationId"], cid_selected)
                self.assertEqual(snap2["activeSessionTitle"], "Run YouTube Clip Script And Summarize")
                self.assertEqual(snap2["bgTaskCount"], 0)
                self.assertEqual(snap2["effectiveState"], "sleepy")


class TestHolidayOrchestratorHandoffTransition(unittest.TestCase):
    def test_christmas_auto_commander_neon_to_executor_helium_lifecycle(self) -> None:
        """Reproduce 2026-12-25 auto-outfit Commander(Neon) -> Executor(Helium) handoff without Neon-Christmas leak."""
        cid = "303ca073-dd23-40fe-8b58-460e6dcf44e4"
        with tempfile.TemporaryDirectory() as td:
            root = Path(td) / "antigravity"
            ddir = root / "plugin_data/hajimi-starlight"
            ann_dir = root / "annotations"
            brain_dir = root / "brain"
            ddir.mkdir(parents=True)
            ann_dir.mkdir(parents=True)
            tp = brain_dir / cid / ".system_generated/logs/transcript.jsonl"
            tp.parent.mkdir(parents=True)
            (ann_dir / f"{cid}.pbtxt").write_text(
                'title: "Plan Execute Holiday Test" plan_execute: true\n',
                encoding="utf-8",
            )
            shared_io.atomic_write_json(
                ddir / "usage_cache.json",
                {"fetchedAt": time.time(), "groups": []},
            )
            tp.write_text(
                "\n".join(
                    [
                        json.dumps({"type": "USER_INPUT", "step_index": 0, "content": "Implement feature"}),
                        json.dumps(
                            {
                                "type": "PLANNER_RESPONSE",
                                "step_index": 1,
                                "model": "gemini-4-neon-high",
                                "input_tokens": 1000,
                                "output_tokens": 120,
                                "tool_calls": [{"name": "exit_plan_mode"}],
                            }
                        ),
                    ]
                )
                + "\n",
                encoding="utf-8",
            )

            env = {**os.environ, "PLUGIN_DATA": str(ddir), "HAJIMI_DATE_OVERRIDE": "2026-12-25"}

            def fire_hook(payload: dict) -> None:
                proc = subprocess.run(
                    [sys.executable, str(REPO_ROOT / "scripts/hook_state.py")],
                    input=json.dumps(payload),
                    env=env,
                    capture_output=True,
                    text=True,
                    check=True,
                )
                self.assertEqual(proc.returncode, 0)

            def snap() -> dict:
                with mock.patch.dict(os.environ, {"HAJIMI_DATE_OVERRIDE": "2026-12-25"}):
                    return telemetry.build_snapshot(
                        data_dir=ddir,
                        plugin_root=REPO_ROOT,
                        annotations_dir=ann_dir,
                    )

            # 1. Commander (Neon) calls exit_plan_mode -> still Commander outfit & Neon
            fire_hook(
                {
                    "hookEventName": "PreToolUse",
                    "conversationId": cid,
                    "modelName": "gemini-4-neon-high",
                    "transcriptPath": str(tp),
                    "toolCall": {"name": "exit_plan_mode"},
                }
            )
            s1 = snap()
            self.assertEqual(s1["personaId"], "neon")
            self.assertEqual(s1["orchestrator"]["role"], "commander")
            self.assertEqual(s1["festival"]["activeFestival"], "commander")
            self.assertFalse(s1["orchestrator"]["modelPending"])

            # 2. exit_plan_mode finishes (PostToolUse still carries Commander's neon model; transcript marks Plan mode off)
            with tp.open("a", encoding="utf-8") as f:
                f.write(json.dumps({"type": "GENERIC", "step_index": 2, "content": "Plan mode is off."}) + "\n")
                f.write(
                    json.dumps(
                        {
                            "type": "SYSTEM_MESSAGE",
                            "step_index": 3,
                            "content": "Plan mode is off: this turn runs on the execution model.",
                        }
                    )
                    + "\n"
                )
            fire_hook(
                {
                    "hookEventName": "PostToolUse",
                    "conversationId": cid,
                    "modelName": "gemini-4-neon-high",
                    "transcriptPath": str(tp),
                    "toolCall": {"name": "exit_plan_mode"},
                }
            )
            st_after_exit = shared_io.load_json(ddir / "state.json")["sessions"][cid]
            self.assertEqual(st_after_exit["state"], "handoff_executor")
            self.assertEqual(st_after_exit["plannerModel"], "gemini-4-neon-high")
            self.assertEqual(st_after_exit["executorModel"], "")
            self.assertTrue(st_after_exit["handoffPendingModel"])

            s2 = snap()
            self.assertEqual(s2["mood"], "handoff_executor")
            self.assertEqual(s2["orchestrator"]["role"], "executor")
            self.assertEqual(s2["orchestrator"]["executorModel"], "")
            self.assertTrue(s2["orchestrator"]["modelPending"])
            self.assertEqual(s2["festival"]["activeFestival"], "christmas")

            # 3. Trailing PostInvocation (~55ms later, still Commander's neon model) must NOT wipe handoff or pollute executorModel
            fire_hook(
                {
                    "hookEventName": "PostInvocation",
                    "conversationId": cid,
                    "modelName": "gemini-4-neon-high",
                    "transcriptPath": str(tp),
                }
            )
            st_after_post_inv = shared_io.load_json(ddir / "state.json")["sessions"][cid]
            self.assertEqual(st_after_post_inv["state"], "handoff_executor")
            self.assertEqual(st_after_post_inv["executorModel"], "")
            self.assertTrue(st_after_post_inv["handoffPendingModel"])

            # 4. PreInvocation starts Executor turn (even if modelName is empty/stale) & transcript writes helium PLANNER_RESPONSE
            fire_hook(
                {
                    "hookEventName": "PreInvocation",
                    "conversationId": cid,
                    "modelName": "",
                    "transcriptPath": str(tp),
                }
            )
            st_after_pre_inv = shared_io.load_json(ddir / "state.json")["sessions"][cid]
            self.assertEqual(st_after_pre_inv["state"], "handoff_executor")
            self.assertEqual(st_after_pre_inv["executorModel"], "")
            self.assertTrue(st_after_pre_inv["handoffPendingModel"])

            with tp.open("a", encoding="utf-8") as f:
                f.write(
                    json.dumps(
                        {
                            "type": "PLANNER_RESPONSE",
                            "step_index": 4,
                            "model": "gemini-helium-high",
                            "input_tokens": 1500,
                            "output_tokens": 180,
                            "tool_calls": [{"name": "write_file"}],
                        }
                    )
                    + "\n"
                )
            s4 = snap()
            self.assertEqual(s4["mood"], "handoff_executor")
            self.assertEqual(s4["personaId"], "helium")
            self.assertEqual(s4["orchestrator"]["executorModel"], "gemini-helium-high")
            self.assertFalse(s4["orchestrator"]["modelPending"])
            self.assertEqual(s4["festival"]["activeFestival"], "christmas")

            # 5. Executor tool execution records executorModel; subsequent enter_plan_mode returns to Neon immediately without clobbering plannerModel
            fire_hook(
                {
                    "hookEventName": "PreToolUse",
                    "conversationId": cid,
                    "modelName": "gemini-helium-high",
                    "transcriptPath": str(tp),
                    "toolCall": {"name": "write_file"},
                }
            )
            fire_hook(
                {
                    "hookEventName": "PostToolUse",
                    "conversationId": cid,
                    "modelName": "gemini-helium-high",
                    "transcriptPath": str(tp),
                    "toolCall": {"name": "enter_plan_mode"},
                }
            )
            s5 = snap()
            self.assertEqual(s5["mood"], "handoff_commander")
            self.assertEqual(s5["personaId"], "neon")
            self.assertEqual(s5["orchestrator"]["role"], "commander")
            self.assertEqual(s5["orchestrator"]["plannerModel"], "gemini-4-neon-high")
            self.assertEqual(s5["orchestrator"]["executorModel"], "gemini-helium-high")
            self.assertFalse(s5["orchestrator"]["modelPending"])
            self.assertEqual(s5["festival"]["activeFestival"], "commander")

            # 6. Second exit_plan_mode immediately resolves directly to Helium (already remembered!) with modelPending=False
            fire_hook(
                {
                    "hookEventName": "PostToolUse",
                    "conversationId": cid,
                    "modelName": "gemini-4-neon-high",
                    "transcriptPath": str(tp),
                    "toolCall": {"name": "exit_plan_mode"},
                }
            )
            s6 = snap()
            self.assertEqual(s6["mood"], "handoff_executor")
            self.assertEqual(s6["personaId"], "helium")
            self.assertEqual(s6["orchestrator"]["role"], "executor")
            self.assertFalse(s6["orchestrator"]["modelPending"])
            self.assertEqual(s6["festival"]["activeFestival"], "christmas")

    def test_frontend_handoff_redirects_midflight_persona_and_guards_deferred_handoff(self) -> None:
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        overlay_html = (REPO_ROOT / "ui/overlay.html").read_text(encoding="utf-8")
        stage_html = (REPO_ROOT / "ui/stage.html").read_text(encoding="utf-8")

        # 1. switchPersonaIfNeeded updates activeHandoffTarget mid-flight (pid, src, nonDaily, modelPending)
        sw_block = pet_view.split("function switchPersonaIfNeeded(", 1)[1].split("function setPersonaOverride(", 1)[0]
        self.assertIn("if (handoffRaf !== null && activeHandoffTarget)", sw_block)
        self.assertIn("activeHandoffTarget.pid = target;", sw_block)
        self.assertIn("activeHandoffTarget.src = nextIdle;", sw_block)
        self.assertIn("activeHandoffTarget.modelPending = false;", sw_block)
        self.assertIn("getStripFor(target, 'spin', true);", sw_block)

        # 2. startHandoffMorph reads live curToPid from activeHandoffTarget and holds in starlight silhouette while modelPending
        hm_block = pet_view.split("function startHandoffMorph(", 1)[1].split("function startHandoffPreviewLoop(", 1)[0]
        self.assertIn("const curToPid = (activeHandoffTarget?.pid || toPid) as HandoffPersonaId;", hm_block)
        self.assertIn("const stillPendingModel = Boolean(activeHandoffTarget?.modelPending);", hm_block)
        self.assertIn("renderMode: 'silhouette'", hm_block)
        self.assertIn("toPid: curToPid,", hm_block)

        # 3. update() preloads today's holiday pack in Orchestrator sessions, computes fromSrc from pre-handoff (persona, festival),
        #    and never prematurely re-renders the new outfit while pendingLiveHandoff is waiting on the 3s floor
        upd_block = pet_view.split("function update(snap: TelemetrySnapshot", 1)[1].split("function setEdgeLayout(", 1)[0]
        self.assertIn("const todayFest = snap.festival?.detectedToday;", upd_block)
        self.assertIn("void ensureFestivalPack(todayFest);", upd_block)
        self.assertIn("getSpritesFor(prevPersona, prevFestivalBeforeUpdate)", upd_block)
        self.assertIn("&& pendingLiveHandoff === null", upd_block)

        # 4. applyMoodTransition never lets a follow-up mood overwrite a queued handoff waiting on the 3s floor
        amt_block = pet_view.split("function applyMoodTransition(", 1)[1].split("function setCollapsed(", 1)[0]
        self.assertIn("pendingTransition && isHandoffMood(pendingTransition.mood) && !isHandoffMood(mood)", amt_block)
        self.assertIn("postHandoffTransition = { mood, snap, bubble, previewMode };", amt_block)
        self.assertIn("if (handoffRaf !== null) return;", amt_block)

        # 5. Built UI artifacts include the compiled mid-flight target sync
        self.assertIn("HANDOFF_MODEL_WAIT_MAX_MS", pet_view)
        self.assertIn("modelPending", overlay_html)
        self.assertIn("modelPending", stage_html)

    def test_solo_neon_christmas_research_subagent_inherits_neon_without_hydrogen_flash(self) -> None:
        """Solo Neon (non-orchestrator) summoning research subagent on Christmas auto must never flash Hydrogen."""
        # 1. Unit checks for _fallback_sub_model defaults & explicit overrides
        self.assertEqual(telemetry._fallback_sub_model("research", "", "gemini-4-neon-xhigh"), "gemini-4-neon-xhigh")
        self.assertEqual(telemetry._fallback_sub_model("research", "inherit", "gemini-4-neon-xhigh"), "gemini-4-neon-xhigh")
        self.assertEqual(telemetry._fallback_sub_model("image-generator", "", "gemini-4-neon-xhigh"), "gemini-4-neon-xhigh")
        self.assertEqual(telemetry._fallback_sub_model("browser", "", "gemini-4-neon-xhigh"), "gemini-helium")
        self.assertEqual(telemetry._fallback_sub_model("research", "flash_lite", "gemini-4-neon-xhigh"), "gemini-hydrogen")
        self.assertEqual(telemetry._fallback_sub_model("research", "flash", "gemini-4-neon-xhigh"), "gemini-helium")
        self.assertEqual(telemetry._fallback_sub_model("research", "pro", "gemini-4-neon-xhigh"), "gemini-carbon")

        # 2. End-to-end hook + transcript + build_snapshot replay before & after child PLANNER_RESPONSE
        parent_cid = "34e9001b-8950-417b-92a1-a6176d725f27"
        child_cid = "bcf73906-c721-4c73-b244-919fedb92daa"
        with tempfile.TemporaryDirectory() as td:
            root = Path(td) / "antigravity"
            ddir = root / "plugin_data/hajimi-starlight"
            ann_dir = root / "annotations"
            brain_dir = root / "brain"
            ddir.mkdir(parents=True)
            ann_dir.mkdir(parents=True)
            parent_tp = brain_dir / parent_cid / ".system_generated/logs/transcript.jsonl"
            parent_tp.parent.mkdir(parents=True)
            child_tp = brain_dir / child_cid / ".system_generated/logs/transcript.jsonl"
            child_tp.parent.mkdir(parents=True)

            (ann_dir / f"{parent_cid}.pbtxt").write_text(
                'title: "Solo Neon Subagent Test" plan_execute: false\n',
                encoding="utf-8",
            )
            shared_io.atomic_write_json(
                ddir / "usage_cache.json",
                {"fetchedAt": time.time(), "groups": []},
            )
            parent_tp.write_text(
                "\n".join(
                    [
                        json.dumps({"type": "USER_INPUT", "step_index": 0, "content": "Audit codebase"}),
                        json.dumps(
                            {
                                "type": "PLANNER_RESPONSE",
                                "step_index": 1,
                                "model": "gemini-4-neon-xhigh",
                                "input_tokens": 1200,
                                "output_tokens": 90,
                                "tool_calls": [
                                    {
                                        "name": "invoke_subagent",
                                        "args": {"TypeName": '"research"', "Role": '"Codebase Auditor"'},
                                    }
                                ],
                            }
                        ),
                        json.dumps(
                            {
                                "type": "GENERIC",
                                "step_index": 2,
                                "created_at": "2026-12-25T01:55:00Z",
                                "content": f'Created At: 2026-12-25T01:55:00Z\nCompleted At: 2026-12-25T01:55:00Z\nCreated the following subagent: {{"conversationId": "{child_cid}"}}',
                            }
                        ),
                    ]
                )
                + "\n",
                encoding="utf-8",
            )
            # Child transcript starts with SYSTEM_MESSAGE only (no PLANNER_RESPONSE yet!)
            child_tp.write_text(
                json.dumps({"type": "SYSTEM_MESSAGE", "step_index": 0, "content": "You are a research subagent."}) + "\n",
                encoding="utf-8",
            )

            env = {**os.environ, "PLUGIN_DATA": str(ddir), "HAJIMI_DATE_OVERRIDE": "2026-12-25"}

            def fire_hook(payload: dict) -> None:
                proc = subprocess.run(
                    [sys.executable, str(REPO_ROOT / "scripts/hook_state.py")],
                    input=json.dumps(payload),
                    env=env,
                    capture_output=True,
                    text=True,
                    check=True,
                )
                self.assertEqual(proc.returncode, 0)

            def snap() -> dict:
                with mock.patch.dict(os.environ, {"HAJIMI_DATE_OVERRIDE": "2026-12-25"}):
                    return telemetry.build_snapshot(
                        data_dir=ddir,
                        plugin_root=REPO_ROOT,
                        annotations_dir=ann_dir,
                    )

            fire_hook(
                {
                    "hookEventName": "PostToolUse",
                    "conversationId": parent_cid,
                    "modelName": "gemini-4-neon-xhigh",
                    "transcriptPath": str(parent_tp),
                    "toolCall": {"name": "invoke_subagent", "args": {"TypeName": "research", "Role": "Codebase Auditor"}},
                    "result": f'Created the following subagent: {{"conversationId": "{child_cid}"}}',
                }
            )
            s1 = snap()
            self.assertFalse(s1["orchestrator"]["enabled"])
            self.assertEqual(s1["personaId"], "neon")
            self.assertEqual(s1["festival"]["activeFestival"], "christmas")
            self.assertEqual(len(s1["subagents"]), 1)
            self.assertEqual(s1["subagents"][0]["personaId"], "neon")

            # Child PreInvocation reports a concrete hook model BEFORE any child PLANNER_RESPONSE:
            # cache must not pin stale fallback; hookModel must take effect immediately!
            fire_hook(
                {
                    "hookEventName": "PreInvocation",
                    "conversationId": child_cid,
                    "rootConversationId": parent_cid,
                    "modelName": "gemini-helium-high",
                    "transcriptPath": str(child_tp),
                }
            )
            s2 = snap()
            self.assertEqual(s2["subagents"][0]["personaId"], "helium")

            # Once child writes its own PLANNER_RESPONSE, child transcript remains authoritative
            with child_tp.open("a", encoding="utf-8") as f:
                f.write(
                    json.dumps(
                        {
                            "type": "PLANNER_RESPONSE",
                            "step_index": 1,
                            "model": "gemini-4-neon-xhigh",
                            "tool_calls": [{"name": "read_file"}],
                        }
                    )
                    + "\n"
                )
            s3 = snap()
            self.assertEqual(s3["subagents"][0]["personaId"], "neon")
            self.assertEqual(s3["subagents"][0]["state"], "reading")

        # 3. Frontend pendingSpawnQueue refreshes queued clones in-place & updates FX on persona change
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        self.assertIn("const qIdx = pendingSpawnQueue.findIndex((q) => q.conversationId === c.conversationId);", pet_view)
        self.assertIn("pendingSpawnQueue[qIdx] = c;", pet_view)
        self.assertIn("existing.dataset.state !== c.state || existing.dataset.pid !== pid", pet_view)


class TestCacheHitRateMetricsAndUi(unittest.TestCase):
    def test_cache_hit_rate_metrics_session_latest_incremental_and_post_compact(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            tp = Path(td) / "transcript.jsonl"
            now = time.time()
            iso = lambda offset: telemetry.datetime.fromtimestamp(now + offset, tz=telemetry.timezone.utc).isoformat()

            # 1. Missing transcript -> unavailable
            missing_ctx = telemetry.read_context_metrics({"transcriptPath": str(tp), "conversationId": "c-miss"}, {})
            self.assertFalse(missing_ctx["cache"]["available"])
            self.assertFalse(missing_ctx["cache"]["latestAvailable"])
            self.assertEqual(missing_ctx["cache"]["turnCount"], 0)

            # 2. Cold first turn (0% hit) + non-PLANNER GENERIC noise containing "input_tokens"
            turn1 = [
                {
                    "step_index": 1,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-120),
                    "model": "gemini-4-neon-xhigh",
                    "input_tokens": 20000,
                    "cache_read_tokens": 0,
                    "output_tokens": 300,
                },
                {
                    "step_index": 2,
                    "type": "GENERIC",
                    "status": "DONE",
                    "created_at": iso(-115),
                    "content": '{"input_tokens": 999999, "cache_read_tokens": 999999}',
                },
            ]
            tp.write_text("\n".join(json.dumps(x) for x in turn1) + "\n", encoding="utf-8")
            ctx1 = telemetry.read_context_metrics({"transcriptPath": str(tp), "conversationId": "c-1"}, {})
            c1 = ctx1["cache"]
            self.assertTrue(c1["available"])
            self.assertTrue(c1["latestAvailable"])
            self.assertEqual(c1["turnCount"], 1)
            self.assertEqual(c1["sessionCacheReadTokens"], 0)
            self.assertEqual(c1["sessionTotalInputTokens"], 20000)
            self.assertEqual(c1["sessionHitPercent"], 0)
            self.assertEqual(c1["latestHitPercent"], 0)

            # 3. Incremental append: two high-hit turns -> both session cumulative & latest update cleanly
            more_turns = [
                {
                    "step_index": 5,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-60),
                    "model": "gemini-4-neon-xhigh",
                    "input_tokens": 10000,
                    "cache_read_tokens": 20000,
                    "output_tokens": 400,
                },
                {
                    "step_index": 9,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-30),
                    "model": "gemini-4-neon-xhigh",
                    "input_tokens": 5000,
                    "cache_read_tokens": 45000,
                    "output_tokens": 250,
                },
            ]
            with tp.open("a", encoding="utf-8") as f:
                for row in more_turns:
                    f.write(json.dumps(row) + "\n")
            ctx2 = telemetry.read_context_metrics({"transcriptPath": str(tp), "conversationId": "c-1"}, {})
            c2 = ctx2["cache"]
            self.assertEqual(c2["turnCount"], 3)
            self.assertEqual(c2["sessionCacheReadTokens"], 65000)
            self.assertEqual(c2["sessionTotalInputTokens"], 100000)
            self.assertEqual(c2["sessionHitPercent"], 65)
            self.assertAlmostEqual(c2["sessionHitRatio"], 0.65, places=4)
            self.assertTrue(c2["latestAvailable"])
            self.assertEqual(c2["latestCacheReadTokens"], 45000)
            self.assertEqual(c2["latestTotalInputTokens"], 50000)
            self.assertEqual(c2["latestHitPercent"], 90)

            # 4. Append RUNNING CHECKPOINT (ignored) + completed CHECKPOINT (counted & attributed to preceding exact model)
            cp_running = {
                "step_index": 11,
                "type": "CHECKPOINT",
                "status": "RUNNING",
                "created_at": iso(-12),
                "input_tokens": 50000,
                "cache_read_tokens": 0,
            }
            cp_row = {
                "step_index": 12,
                "type": "CHECKPOINT",
                "status": "DONE",
                "created_at": iso(-10),
                "input_tokens": 20000,
                "cache_read_tokens": 80000,
                "output_tokens": 2500,
                "content": "# Summary",
            }
            with tp.open("a", encoding="utf-8") as f:
                f.write(json.dumps(cp_running) + "\n")
                f.write(json.dumps(cp_row) + "\n")
            ctx3 = telemetry.read_context_metrics({"transcriptPath": str(tp), "conversationId": "c-1"}, {})
            c3 = ctx3["cache"]
            self.assertTrue(c3["available"])
            self.assertTrue(c3["latestAvailable"])
            self.assertEqual(c3["turnCount"], 4)
            self.assertEqual(c3["sessionCacheReadTokens"], 145000)
            self.assertEqual(c3["sessionTotalInputTokens"], 200000)
            self.assertEqual(c3["sessionHitPercent"], 72)
            self.assertEqual(c3["latestCacheReadTokens"], 80000)
            self.assertEqual(c3["latestTotalInputTokens"], 100000)
            self.assertEqual(c3["latestHitPercent"], 80)
            self.assertEqual(c3["latestModel"], "gemini-4-neon-xhigh")
            self.assertEqual(len(c3["byModel"]), 1)
            self.assertEqual(c3["byModel"][0]["model"], "gemini-4-neon-xhigh")
            self.assertEqual(c3["byModel"][0]["turnCount"], 4)

            # 5. Follow-up PLANNER_RESPONSE after compaction updates totals & latest (cache miss 0% on rebuild)
            post_cp_turn = {
                "step_index": 14,
                "type": "PLANNER_RESPONSE",
                "status": "DONE",
                "created_at": iso(-2),
                "model": "gemini-4-neon-xhigh",
                "input_tokens": 50000,
                "cache_read_tokens": 0,
                "output_tokens": 200,
            }
            with tp.open("a", encoding="utf-8") as f:
                f.write(json.dumps(post_cp_turn) + "\n")
            ctx4 = telemetry.read_context_metrics({"transcriptPath": str(tp), "conversationId": "c-1"}, {})
            c4 = ctx4["cache"]
            self.assertTrue(c4["available"])
            self.assertTrue(c4["latestAvailable"])
            self.assertEqual(c4["turnCount"], 5)
            self.assertEqual(c4["sessionCacheReadTokens"], 145000)
            self.assertEqual(c4["sessionTotalInputTokens"], 250000)
            self.assertEqual(c4["sessionHitPercent"], 58)
            self.assertEqual(c4["latestHitPercent"], 0)

            # 6. In-place rewrite with larger content & same inode invalidates incremental signature and rescans cleanly
            rewritten = [
                {
                    "step_index": i + 1,
                    "type": "PLANNER_RESPONSE",
                    "status": "DONE",
                    "created_at": iso(-20 + i),
                    "model": "claude-sonnet-5-5-medium",
                    "input_tokens": 1000,
                    "cache_read_tokens": 9000,
                    "output_tokens": 100,
                    "content": "x" * 200,
                }
                for i in range(6)
            ]
            tp.write_text("\n".join(json.dumps(x) for x in rewritten) + "\n", encoding="utf-8")
            ctx5 = telemetry.read_context_metrics({"transcriptPath": str(tp), "conversationId": "c-1"}, {})
            c5 = ctx5["cache"]
            self.assertEqual(c5["turnCount"], 6)
            self.assertEqual(c5["sessionCacheReadTokens"], 54000)
            self.assertEqual(c5["sessionTotalInputTokens"], 60000)
            self.assertEqual(c5["sessionHitPercent"], 90)
            self.assertEqual(c5["latestHitPercent"], 90)
            self.assertEqual(c5["byModel"][0]["model"], "claude-sonnet-5-5-medium")

    def test_cache_hit_rate_per_model_exact_id_subagents_and_compaction(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            brain = Path(td)
            now = time.time()
            iso = lambda offset: telemetry.datetime.fromtimestamp(now + offset, tz=telemetry.timezone.utc).isoformat()

            def write_tp(cid: str, rows: list[dict]) -> Path:
                p = brain / cid / ".system_generated" / "logs" / "transcript.jsonl"
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text("\n".join(json.dumps(r) for r in rows) + "\n", encoding="utf-8")
                return p

            parent_cid = "11111111-1111-1111-1111-111111111111"
            sub_a_cid = "22222222-2222-2222-2222-222222222222"
            sub_b_cid = "33333333-3333-3333-3333-333333333333"
            sub_c_cid = "44444444-4444-4444-4444-444444444444"
            unrelated_cid = "99999999-9999-9999-9999-999999999999"

            # Unrelated top-level conversation (NOT a subagent) mentioned inside GENERIC tool stdout
            write_tp(
                unrelated_cid,
                [
                    {"step_index": 1, "type": "USER_INPUT", "content": "<USER_REQUEST>unrelated</USER_REQUEST>"},
                    {
                        "step_index": 2,
                        "type": "PLANNER_RESPONSE",
                        "status": "DONE",
                        "created_at": iso(-50),
                        "model": "claude-opus-5-5-high",
                        "input_tokens": 500000,
                        "cache_read_tokens": 500000,
                    },
                ],
            )

            # Grandchild subagent B (spawned recursively by subagent A)
            write_tp(
                sub_b_cid,
                [
                    {"step_index": 1, "type": "SYSTEM_MESSAGE", "source": "SYSTEM", "content": f"[Message] sender={sub_a_cid}"},
                    {
                        "step_index": 2,
                        "type": "PLANNER_RESPONSE",
                        "status": "DONE",
                        "created_at": iso(-40),
                        "model": "claude-sonnet-5-5-medium",
                        "input_tokens": 10000,
                        "cache_read_tokens": 40000,
                    },
                ],
            )

            # Child subagent A (uses 30-char exact model ID + spawns grandchild B)
            write_tp(
                sub_a_cid,
                [
                    {"step_index": 1, "type": "SYSTEM_MESSAGE", "source": "SYSTEM", "content": f"[Message] sender={parent_cid}"},
                    {
                        "step_index": 2,
                        "type": "PLANNER_RESPONSE",
                        "status": "DONE",
                        "created_at": iso(-70),
                        "model": "gemini-4-hydrogen-tiered-xhigh",
                        "input_tokens": 20000,
                        "cache_read_tokens": 180000,
                    },
                    {
                        "step_index": 3,
                        "type": "GENERIC",
                        "status": "DONE",
                        "created_at": iso(-65),
                        "content": f'Created At: x\nCompleted At: y\nCreated the following subagent: {{"conversationId": "{sub_b_cid}"}}',
                    },
                ],
            )

            # Live subagent C (only referenced via raw_subagents hook map so far)
            sub_c_tp = write_tp(
                sub_c_cid,
                [
                    {"step_index": 1, "type": "SYSTEM_MESSAGE", "source": "SYSTEM", "content": f"[Message] sender={parent_cid}"},
                    {
                        "step_index": 2,
                        "type": "PLANNER_RESPONSE",
                        "status": "DONE",
                        "created_at": iso(-20),
                        "model": "gemini-3.5-flash-lite",
                        "input_tokens": 15000,
                        "cache_read_tokens": 15000,
                    },
                ],
            )

            # Parent conversation uses two distinct exact Neon IDs + CHECKPOINT + spawns sub A + prints unrelated UUID
            parent_tp = write_tp(
                parent_cid,
                [
                    {"step_index": 1, "type": "USER_INPUT", "content": "<USER_REQUEST>multi model test</USER_REQUEST>"},
                    {
                        "step_index": 2,
                        "type": "PLANNER_RESPONSE",
                        "status": "DONE",
                        "created_at": iso(-100),
                        "model": "gemini-4-neon-high",
                        "input_tokens": 10000,
                        "cache_read_tokens": 90000,
                    },
                    {
                        "step_index": 3,
                        "type": "GENERIC",
                        "status": "DONE",
                        "created_at": iso(-95),
                        "content": f'ls output: {unrelated_cid} found in brain/',
                    },
                    {
                        "step_index": 4,
                        "type": "GENERIC",
                        "status": "DONE",
                        "created_at": iso(-90),
                        "content": f'Created At: x\nCompleted At: y\nCreated the following subagent: {{"conversationId": "{sub_a_cid}"}}',
                    },
                    {
                        "step_index": 5,
                        "type": "PLANNER_RESPONSE",
                        "status": "DONE",
                        "created_at": iso(-55),
                        "model": "gemini-4-neon-xhigh",
                        "input_tokens": 30000,
                        "cache_read_tokens": 120000,
                    },
                    {
                        "step_index": 6,
                        "type": "CHECKPOINT",
                        "status": "DONE",
                        "created_at": iso(-30),
                        "input_tokens": 10000,
                        "cache_read_tokens": 90000,
                        "content": "# Summary",
                    },
                ],
            )

            raw_subs = {sub_c_cid: {"rootConversationId": parent_cid, "state": "running"}}
            ctx = telemetry.read_context_metrics(
                {"transcriptPath": str(parent_tp), "conversationId": parent_cid},
                {},
                brain_dir=brain,
                raw_subagents=raw_subs,
            )
            c = ctx["cache"]
            self.assertTrue(c["available"])
            self.assertEqual(c["subagentCount"], 3)
            self.assertEqual(c["turnCount"], 6)
            # Parent: neon-high 100k (90k), neon-xhigh 150k+100k=250k (210k); subA: 200k (180k); subB: 50k (40k); subC: 30k (15k)
            # Total: 630k, cache: 535k -> 85%
            self.assertEqual(c["sessionTotalInputTokens"], 630000)
            self.assertEqual(c["sessionCacheReadTokens"], 535000)
            self.assertEqual(c["sessionHitPercent"], 85)
            # Chronologically newest call is sub_c at iso(-20)
            self.assertEqual(c["latestModel"], "gemini-3.5-flash-lite")
            self.assertEqual(c["latestHitPercent"], 50)

            # Exact model IDs preserved separately (neon-high vs neon-xhigh NOT merged) and sorted by total tokens desc
            by_model = c["byModel"]
            self.assertEqual(
                [m["model"] for m in by_model],
                [
                    "gemini-4-neon-xhigh",
                    "gemini-4-hydrogen-tiered-xhigh",
                    "gemini-4-neon-high",
                    "claude-sonnet-5-5-medium",
                    "gemini-3.5-flash-lite",
                ],
            )
            self.assertNotIn("claude-opus-5-5-high", [m["model"] for m in by_model])
            m_map = {m["model"]: m for m in by_model}
            self.assertEqual(m_map["gemini-4-neon-xhigh"]["turnCount"], 2)  # PLANNER + CHECKPOINT
            self.assertEqual(m_map["gemini-4-neon-xhigh"]["sessionHitPercent"], 84)
            self.assertEqual(m_map["gemini-4-neon-xhigh"]["latestHitPercent"], 90)
            self.assertEqual(m_map["gemini-4-hydrogen-tiered-xhigh"]["personaId"], "hydrogen")
            self.assertEqual(m_map["gemini-4-hydrogen-tiered-xhigh"]["sessionHitPercent"], 90)
            self.assertEqual(m_map["claude-sonnet-5-5-medium"]["personaId"], "sonnet")
            self.assertEqual(m_map["claude-sonnet-5-5-medium"]["sessionHitPercent"], 80)

            # Live subagent append WITHOUT touching parent transcript must refresh cache metrics despite parent cache hit
            with sub_c_tp.open("a", encoding="utf-8") as f:
                f.write(
                    json.dumps(
                        {
                            "step_index": 4,
                            "type": "PLANNER_RESPONSE",
                            "status": "DONE",
                            "created_at": iso(-5),
                            "model": "gemini-3.5-flash-lite",
                            "input_tokens": 5000,
                            "cache_read_tokens": 65000,
                        }
                    )
                    + "\n"
                )
            ctx_live = telemetry.read_context_metrics(
                {"transcriptPath": str(parent_tp), "conversationId": parent_cid},
                {},
                brain_dir=brain,
                raw_subagents=raw_subs,
            )
            cl = ctx_live["cache"]
            self.assertEqual(cl["turnCount"], 7)
            self.assertEqual(cl["sessionTotalInputTokens"], 700000)
            self.assertEqual(cl["sessionCacheReadTokens"], 600000)
            self.assertEqual(cl["latestModel"], "gemini-3.5-flash-lite")
            self.assertEqual(cl["latestHitPercent"], 93)
            m_live = {m["model"]: m for m in cl["byModel"]}
            self.assertEqual(m_live["gemini-3.5-flash-lite"]["turnCount"], 2)
            self.assertEqual(m_live["gemini-3.5-flash-lite"]["sessionHitPercent"], 80)

    def test_cache_hit_rate_ui_perch_detail_card_and_stage_bundles(self) -> None:
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        css_block = pet_view.split("export const PET_SHARED_CSS = `", 1)[1].split("`;", 1)[0]
        perch_css = css_block.split(".perch {", 1)[1].split("}", 1)[0]
        # Perch stays strictly 192px wide with symmetrical 3-column layout
        self.assertIn("width: 192px;", perch_css)
        self.assertIn("grid-template-columns: 1fr 1px 1fr 1px 1fr;", perch_css)
        self.assertIn("transform: translateZ(0);", perch_css)
        perch_hover_css = css_block.split(".perch:hover,", 1)[1].split("}", 1)[0]
        self.assertNotIn("translateY(", perch_hover_css)
        perch_tip_css = css_block.split(".perch-cache-tip {", 1)[1].split("}", 1)[0]
        self.assertIn("top: calc(100% + 7px);", perch_tip_css)
        self.assertIn(".pet-stage.tip-above .perch-cache-tip", css_block)
        build_mjs = (REPO_ROOT / "ui-src/build.mjs").read_text(encoding="utf-8")
        self.assertNotIn(".hero-stage-box:has(.pet-stage.show-card)", build_mjs)

        overlay_html = (REPO_ROOT / "ui/overlay.html").read_text(encoding="utf-8")
        stage_html = (REPO_ROOT / "ui/stage.html").read_text(encoding="utf-8")
        for bundle_name, bundle in (("overlay.html", overlay_html), ("stage.html", stage_html)):
            for token in (
                'id="numCache"',
                'id="barCache"',
                'id="tickCacheLast"',
                'id="perchCacheLbl"',
                'id="hcCacheRow"',
                'id="hcCacheVal"',
                'id="hcCachePct"',
                'id="hcCacheLast"',
                'id="hcCacheBar"',
                'id="hcCacheTick"',
                'id="perchCacheCell"',
                'id="perchCacheTip"',
                'id="hcCacheWrap"',
                'id="hcCacheModels"',
                'id="hcCacheTip"',
                'cache-tip-models',
            ):
                self.assertIn(token, bundle, f"{bundle_name} missing {token}")

        for token in (
            'id="kCacheCard"',
            'id="kCacheName"',
            'id="kCachePct"',
            'id="kCacheVal"',
            'id="kCacheSub"',
            'id="kCacheTip"',
            'kt-models',
            "repeat(4, minmax(0, 1fr))",
        ):
            self.assertIn(token, stage_html, f"stage.html missing {token}")

        # Verify open_hajimi_stage summary includes cache hit rate when mcp is available
        try:
            sys.path.insert(0, str(REPO_ROOT / "server"))
            import hajimi_mcp  # type: ignore
        except Exception:
            return
        fake_snap = {
            "mood": "coding",
            "bubble": "Writing code ⌨️",
            "profile": {"lang": "zh"},
            "context": {
                "available": True,
                "usedRatio": 0.25,
                "cache": {
                    "available": True,
                    "sessionHitPercent": 88,
                    "latestAvailable": True,
                    "latestHitPercent": 77,
                    "byModel": [
                        {"model": "gemini-4-neon-xhigh", "sessionHitPercent": 94},
                        {"model": "gemini-helium-high", "sessionHitPercent": 82},
                    ],
                },
            },
            "quota": {
                "fiveHour": {"available": True, "remainingPercent": 63},
                "weekly": {"available": True, "remainingPercent": 91},
            },
        }
        with mock.patch.object(telemetry, "build_snapshot", return_value=fake_snap):
            res_zh = hajimi_mcp.open_hajimi_stage()
            self.assertIn("缓存命中 88%（上次 77%；gemini-4-neon-xhigh 94%、gemini-helium-high 82%）", res_zh.content[0].text)
            fake_snap["profile"]["lang"] = "en"
            res_en = hajimi_mcp.open_hajimi_stage()
            self.assertIn("cache hit 88% (last 77%; gemini-4-neon-xhigh 94%, gemini-helium-high 82%)", res_en.content[0].text)

    def test_swift_overlay_perch_hit_priority_and_global_click_release(self) -> None:
        swift_src = (REPO_ROOT / "overlay/HajimiOverlay.swift").read_text(encoding="utf-8")
        self.assertIn('let priority = ["card", "buddy", "perch", "actor", "orb", "clone"]', swift_src)
        self.assertIn("for pad in [CGFloat(0), CGFloat(6)]", swift_src)
        self.assertIn("private func handleClickRelease(", swift_src)
        self.assertEqual(swift_src.count("self.handleClickRelease("), 2)
        self.assertIn("hypot(dx, dy) > 5.0", swift_src)
        self.assertIn("private func updateCacheHover(", swift_src)
        self.assertIn("__HAJIMI_SET_CACHE_HOVER__", swift_src)
        self.assertIn('body["cacheHoverRects"]', swift_src)
        self.assertIn("(petBottom - sf.minY) < 220", swift_src)

    def test_stop_does_not_celebrate_while_finite_bg_task_or_subagent_is_running(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td) / "antigravity"
            data_dir = root / "plugin_data/hajimi-starlight"
            brain_dir = root / "brain"
            ann_dir = root / "annotations"
            data_dir.mkdir(parents=True)
            brain_dir.mkdir(parents=True)
            ann_dir.mkdir(parents=True)

            now = time.time()
            iso = lambda offset: telemetry.datetime.fromtimestamp(now + offset, tz=telemetry.timezone.utc).isoformat()
            cid = "55555555-5555-5555-5555-555555555555"
            sub_cid = "66666666-6666-6666-6666-666666666666"
            tp = brain_dir / cid / ".system_generated" / "logs" / "transcript.jsonl"
            tp.parent.mkdir(parents=True, exist_ok=True)
            (ann_dir / f"{cid}.pbtxt").write_text('title: "BG Stop Test" plan_execute: false\n', encoding="utf-8")

            # 1. Finite background task still running when Stop (celebrate) fires -> stay bg_tasks, never celebrate
            tp.write_text(
                "\n".join(
                    json.dumps(r)
                    for r in [
                        {
                            "step_index": 1,
                            "type": "PLANNER_RESPONSE",
                            "status": "DONE",
                            "created_at": iso(-20),
                            "model": "gemini-4-neon-xhigh",
                            "tool_calls": [
                                {"name": "run_command", "args": {"CommandLine": "./install.sh", "toolSummary": "Install plugin"}}
                            ],
                        },
                        {
                            "step_index": 2,
                            "type": "GENERIC",
                            "status": "RUNNING",
                            "created_at": iso(-15),
                            "content": f"Created At: {iso(-15)}\nTool is running as a background task with task id: {cid}/task-2\nTask Description: ./install.sh",
                        },
                    ]
                )
                + "\n",
                encoding="utf-8",
            )
            (data_dir / "state.json").write_text(
                json.dumps(
                    {
                        "conversationId": cid,
                        "state": "celebrate",
                        "event": "Stop",
                        "updatedAt": now - 1.0,
                        "modelName": "gemini-4-neon-xhigh",
                        "transcriptPath": str(tp),
                        "sessions": {
                            cid: {
                                "conversationId": cid,
                                "state": "celebrate",
                                "event": "Stop",
                                "updatedAt": now - 1.0,
                                "modelName": "gemini-4-neon-xhigh",
                                "transcriptPath": str(tp),
                            }
                        },
                    }
                ),
                encoding="utf-8",
            )
            with mock.patch.object(
                telemetry,
                "read_quota_metrics",
                return_value={"available": False, "fiveHour": {}, "weekly": {}, "allGroups": []},
            ):
                snap_bg = telemetry.build_snapshot(data_dir=data_dir, plugin_root=REPO_ROOT, annotations_dir=ann_dir)
                self.assertEqual(snap_bg["bgTaskCount"], 1)
                self.assertEqual(snap_bg["effectiveState"], "bg_tasks")
                self.assertEqual(snap_bg["mood"], "bg_tasks")
                self.assertEqual(snap_bg["settleState"], "")

                # 2. Background task finishes -> Stop celebrates normally
                with tp.open("a", encoding="utf-8") as f:
                    f.write(
                        json.dumps(
                            {
                                "step_index": 3,
                                "type": "SYSTEM_MESSAGE",
                                "status": "DONE",
                                "created_at": iso(-2),
                                "content": f'Task id "{cid}/task-2" finished with result: OK',
                            }
                        )
                        + "\n"
                    )
                snap_done = telemetry.build_snapshot(data_dir=data_dir, plugin_root=REPO_ROOT, annotations_dir=ann_dir)
                self.assertEqual(snap_done["bgTaskCount"], 0)
                self.assertEqual(snap_done["effectiveState"], "celebrate")
                self.assertEqual(snap_done["mood"], "celebrate")
                self.assertEqual(snap_done["settleState"], "idle")

                # 3. Daemon-only background task -> still celebrates then settles to bg_tasks
                tp.write_text(
                    "\n".join(
                        json.dumps(r)
                        for r in [
                            {
                                "step_index": 1,
                                "type": "PLANNER_RESPONSE",
                                "status": "DONE",
                                "created_at": iso(-20),
                                "model": "gemini-4-neon-xhigh",
                                "tool_calls": [
                                    {"name": "run_command", "args": {"CommandLine": "npm run dev", "IsDaemon": True, "toolSummary": "Dev server"}}
                                ],
                            },
                            {
                                "step_index": 2,
                                "type": "GENERIC",
                                "status": "RUNNING",
                                "created_at": iso(-15),
                                "content": f"Created At: {iso(-15)}\nTool is running as a background task with task id: {cid}/task-9\nTask Description: npm run dev",
                            },
                        ]
                    )
                    + "\n",
                    encoding="utf-8",
                )
                snap_daemon = telemetry.build_snapshot(data_dir=data_dir, plugin_root=REPO_ROOT, annotations_dir=ann_dir)
                self.assertEqual(snap_daemon["bgTaskCount"], 1)
                self.assertEqual(snap_daemon["effectiveState"], "celebrate")
                self.assertEqual(snap_daemon["mood"], "celebrate")
                self.assertEqual(snap_daemon["settleState"], "bg_tasks")

                # 4. Active subagent running when parent Stop fires -> suppress celebrate, stay working
                sub_tp = brain_dir / sub_cid / ".system_generated" / "logs" / "transcript.jsonl"
                sub_tp.parent.mkdir(parents=True, exist_ok=True)
                sub_tp.write_text(
                    json.dumps({"step_index": 1, "type": "SYSTEM_MESSAGE", "content": "Subagent started"}) + "\n",
                    encoding="utf-8",
                )
                tp.write_text(
                    "\n".join(
                        json.dumps(r)
                        for r in [
                            {
                                "step_index": 1,
                                "type": "PLANNER_RESPONSE",
                                "status": "DONE",
                                "created_at": iso(-12),
                                "model": "gemini-4-neon-xhigh",
                                "tool_calls": [
                                    {"name": "invoke_subagent", "args": {"TypeName": "research", "Role": "Auditor"}}
                                ],
                            },
                            {
                                "step_index": 2,
                                "type": "GENERIC",
                                "status": "DONE",
                                "created_at": iso(-10),
                                "content": f'Created At: {iso(-10)}\nCompleted At: {iso(-10)}\nCreated the following subagent: {{"conversationId": "{sub_cid}"}}',
                            },
                        ]
                    )
                    + "\n",
                    encoding="utf-8",
                )
                snap_sub = telemetry.build_snapshot(data_dir=data_dir, plugin_root=REPO_ROOT, annotations_dir=ann_dir)
                self.assertEqual(snap_sub["subagentCount"], 1)
                self.assertEqual(snap_sub["effectiveState"], "working")
                self.assertEqual(snap_sub["mood"], "working")
                self.assertEqual(snap_sub["settleState"], "")

    def test_weekly_quota_low_threshold_is_ten_percent(self) -> None:
        self.assertEqual(telemetry.WEEKLY_LOW_THRESHOLD_PCT, 10)
        healthy_5h = {"available": True, "remainingFraction": 0.80, "remainingPercent": 80, "resetText": "4h"}
        healthy_ctx = {"available": True, "usedRatio": 0.20}

        # 11% weekly remaining should NOT trigger alert
        mood_11, alerts_11, bubble_11 = telemetry.compute_alerts(
            "idle",
            healthy_ctx,
            {"fiveHour": healthy_5h, "weekly": {"available": True, "remainingFraction": 0.11, "remainingPercent": 11, "resetText": "2d"}},
            lang="zh",
        )
        self.assertEqual(mood_11, "idle")
        self.assertFalse(alerts_11["lowWeekly"])
        self.assertFalse(alerts_11["quotaLow"])
        self.assertEqual(bubble_11, "")

        # 10% weekly remaining (exact boundary) MUST trigger alert
        mood_10, alerts_10, bubble_10 = telemetry.compute_alerts(
            "idle",
            healthy_ctx,
            {"fiveHour": healthy_5h, "weekly": {"available": True, "remainingFraction": 0.10, "remainingPercent": 10, "resetText": "2d"}},
            lang="zh",
        )
        self.assertEqual(mood_10, "quota_warn")
        self.assertTrue(alerts_10["lowWeekly"])
        self.assertTrue(alerts_10["quotaLow"])
        self.assertIn("周配额剩10%", bubble_10)

        # 6% weekly remaining (between old 5% and new 10%) MUST trigger alert
        mood_6, alerts_6, _ = telemetry.compute_alerts(
            "idle",
            healthy_ctx,
            {"fiveHour": healthy_5h, "weekly": {"available": True, "remainingFraction": 0.06, "remainingPercent": 6, "resetText": "2d"}},
            lang="en",
        )
        self.assertEqual(mood_6, "quota_warn")
        self.assertTrue(alerts_6["lowWeekly"])
        self.assertTrue(alerts_6["quotaLow"])
        self.assertIn("Weekly quota 6% left", alerts_6["quotaMessage"])

        # UI sources and built bundles use the same <= 10 weekly threshold
        pet_view_src = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        stage_entry_src = (REPO_ROOT / "ui-src/src/stageEntry.ts").read_text(encoding="utf-8")
        self.assertIn("bw.remainingPercent <= 10", pet_view_src)
        self.assertIn("wkPct <= 10", pet_view_src)
        self.assertNotIn("remainingPercent <= 5", pet_view_src)
        self.assertNotIn("wkPct <= 5", pet_view_src)
        self.assertIn("bw.remainingPercent <= 10", stage_entry_src)
        self.assertNotIn("remainingPercent <= 5", stage_entry_src)

    def test_swift_overlay_sysctl_kinfo_proc_and_coalesced_invisible_sync(self) -> None:
        swift_src = (REPO_ROOT / "overlay/HajimiOverlay.swift").read_text(encoding="utf-8")
        # Bug 1 regression: sysctl KERN_PROC_ALL preserves setuid-root /usr/bin/login ancestor chain
        self.assertIn("private static func listAllProcs() -> [kinfo_proc]", swift_src)
        self.assertIn("KERN_PROC_ALL", swift_src)
        self.assertIn("kp.kp_eproc.e_ppid", swift_src)
        find_agy_block = swift_src.split("private func findInteractiveAgyPids(", 1)[1].split("private func updateCliPidWatchers(", 1)[0]
        self.assertNotIn("PROC_PIDTBSDINFO", find_agy_block)
        # Bug 2 regression: coalesced scheduleTelemetryFetch must upgrade & clear allowInvisibleSync
        self.assertIn("private var unifiedTelemetryAllowInvisibleSync: Bool = false", swift_src)
        cancel_block = swift_src.split("private func cancelUnifiedTelemetryDebounce()", 1)[1].split("private func scheduleTelemetryFetch(", 1)[0]
        self.assertIn("unifiedTelemetryAllowInvisibleSync = false", cancel_block)
        sched_block = swift_src.split("private func scheduleTelemetryFetch(", 1)[1].split("func applicationDidFinishLaunching(", 1)[0]
        self.assertLess(
            sched_block.index("unifiedTelemetryAllowInvisibleSync = true"),
            sched_block.index("if unifiedTelemetryDebounceWork != nil"),
        )
        self.assertIn("let canSyncInvisible = self.unifiedTelemetryAllowInvisibleSync", sched_block)
        self.assertIn("if canSyncInvisible {", sched_block)

    def test_pet_star_duets_cat_traits_model_isolation_and_clip_bounds(self) -> None:
        pet_view = (REPO_ROOT / "ui-src/src/petView.ts").read_text(encoding="utf-8")
        mesh_src = (REPO_ROOT / "ui-src/src/petMeshRenderer.ts").read_text(encoding="utf-8")
        stage_entry = (REPO_ROOT / "ui-src/src/stageEntry.ts").read_text(encoding="utf-8")

        # 1. WebGL mesh rig supports gaze tracking, directional cat radar-ear swivel, purrBoost, and pounce/swat/poise modes
        for tok in ("uLookTarget", "radarL", "radarR", "purrBoost", "poiseSilkBoost", "uTouchMode >= 3.5", "uTouchMode >= 4.5"):
            self.assertIn(tok, mesh_src)

        # 2. Idle duet pools strictly separate 4 Gemini catgirls (cat-*) from Claude scholars (claude-*)
        pool_block = pet_view.split("const IDLE_DUET_POOLS: Record<PersonaId, readonly StarDuetKind[]> = {", 1)[1].split("};", 1)[0]
        for line in pool_block.splitlines():
            stripped = line.strip()
            if not stripped or stripped.startswith("//"):
                continue
            persona = stripped.split(":", 1)[0].strip()
            if persona in ("neon", "carbon", "helium", "hydrogen"):
                self.assertIn("cat-", stripped, f"{persona} should use cat-trait duets")
                self.assertNotIn("claude-", stripped, f"{persona} must not use Claude-only duets")
            elif persona in ("opus", "sonnet"):
                self.assertIn("claude-", stripped, f"{persona} should use Claude scholarly/poetic duets")
                self.assertNotIn("cat-", stripped, f"{persona} must never use cat-trait duets")

        # 3. Runtime guard enforces catgirl vs Claude isolation and safe clip-free overlay bounds
        for tok in (
            "if (isClaude && kind.startsWith('cat-')) return;",
            "if (!isClaude && kind.startsWith('claude-')) return;",
            "Math.max(-110, Math.min(4, bx))",
            "Math.max(-52, Math.min(12, by))",
            "if (activeDuet?.isIdleSkit) clearBuddyTrick();",
        ):
            self.assertIn(tok, pet_view)

        # 4. Persona-differentiated active/rest mood choreography & dual click/pat/poke reactions
        for tok in (
            "hjBuddySteadyWork",
            "hjBuddyThinkTurbo",
            "hjBuddyThinkAgile",
            "hjBuddyThinkTitan",
            "hjBuddyClaudeAlert",
            "MOOD_ORBIT_SUPPORTED",
            "startMoodCompanionLoop",
            "stopMoodCompanionLoop",
            "flashDuetPose",
            "mood-orbit",
            "Math.max(-108, Math.min(4, bx))",
            "playPokeStarReaction",
            "notifyPetStarClicked",
            "react-poke-dart",
            "react-poke-nuzzle",
            "react-poke-swat",
            "react-poke-chime",
            "react-pet-snuggle",
            "react-pet-claude",
            "react-star-click",
            "playIdleDuet: playIdleDuetNow",
        ):
            self.assertIn(tok, pet_view)
        self.assertIn("pet.playIdleDuet()", stage_entry)
        self.assertIn("pet.triggerPetInteraction('pet', 0.5, 0.30)", stage_entry)
        self.assertIn("startGalleryTicker();\napplyStagePreview(false);", stage_entry)
        self.assertIn("t-star t-star-", stage_entry)

        build_mjs = (REPO_ROOT / "ui-src/build.mjs").read_text(encoding="utf-8")
        for tok in (".t-star {", ".t-star.is-claude {", "hjTileStarIdle", "hjTileStarThinkTurbo", ".action-tile .t-star"):
            self.assertIn(tok, build_mjs)

        # 5. Built bundles include the duet engine, active-mood orbit loop, and carrier wrapper
        for html_name in ("ui/stage.html", "ui/overlay.html"):
            html_txt = (REPO_ROOT / html_name).read_text(encoding="utf-8")
            for tok in ("bfCarrier", "mood-orbit", "cat-laser-pounce", "cat-cheek-nuzzle", "cat-paw-swat", "claude-astrolabe-orbit", "claude-waltz-glide"):
                self.assertIn(tok, html_txt, f"{html_name} missing {tok}")
        self.assertIn("t-star", (REPO_ROOT / "ui/stage.html").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()

