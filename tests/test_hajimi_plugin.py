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
        self.assertIn("localizedBubbleForMood(mood, snap.bubble || MOOD_LABELS[mood].bubble, snap.toolName || '', targetPersona)", pet_view)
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
        install_sh = (REPO_ROOT / "install.sh").read_text(encoding="utf-8")
        self.assertNotIn("strips/neon/think.webp", install_sh)

        # Verify ALL 6 outfits: 6 personas x 14 daily actions (84) + 5 non-daily outfits x 6 personas x 7 actions (210) = 294 strips
        for pid in ("neon", "carbon", "helium", "hydrogen", "opus", "sonnet"):
            for act in ("idle", "think", "coding", "read", "sew", "draw", "compact", "bg", "summon", "celebrate", "greet", "goal", "sleepy", "error"):
                sp = REPO_ROOT / "assets/pet/strips" / pid / f"{act}.webp"
                self.assertTrue(sp.is_file() and sp.stat().st_size > 40_000, f"missing/tiny strip {pid}/{act}")
            for outfit in ("commander", "christmas", "spring", "midautumn", "halloween"):
                for act in ("sew", "coding", "read", "think", "compact", "bg", "draw"):
                    csp = REPO_ROOT / "assets/pet/strips" / outfit / pid / f"{act}.webp"
                    self.assertTrue(csp.is_file() and csp.stat().st_size > 40_000, f"missing/tiny {outfit} strip {pid}/{act}")

        # Ensure rebuilt bundles exist and are non-empty
        self.assertGreater((REPO_ROOT / "ui/overlay.html").stat().st_size, 500_000)
        self.assertGreater((REPO_ROOT / "ui/stage.html").stat().st_size, 500_000)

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

        res_bad = hajimi_mcp.get_hajimi_strip("../etc", "read", "normal")
        self.assertIsNone(res_bad.structuredContent["dataUri"])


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

        for fname in ("hajimi-starlight-dark.json", "hajimi-starlight-light.json"):
            theme = json.loads((REPO_ROOT / "themes" / fname).read_text(encoding="utf-8"))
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
                if slot == "chat":
                    self.assertIn("min-aspect-ratio: 14/9", svg_text)
                    self.assertIn("edgeMask", svg_text)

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


if __name__ == "__main__":
    unittest.main()
