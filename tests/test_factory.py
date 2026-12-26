import json, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "factory"))
from miniyaml import parse as yaml_parse          # noqa: E402
import trail as trail_mod                          # noqa: E402
import quality_gates                              # noqa: E402

def run_cli(*args):
    return subprocess.run([sys.executable, str(ROOT / "factory" / "runner.py"), *args],
                          cwd=ROOT, capture_output=True, text=True, timeout=300)

class TestFactory(unittest.TestCase):
    def test_pipeline_yaml_stages(self):
        doc = yaml_parse((ROOT / "factory" / "pipeline.yaml").read_text())
        names = [s["name"] for s in doc["stages"]]
        self.assertEqual(names, ["intake", "analysis", "design", "plan", "implementation",
                                 "verification", "review", "human_gate", "merge"])
        self.assertEqual({s["name"]: s.get("agent") for s in doc["stages"]}["reviewer"] if False else doc["stages"][6]["agent"], "reviewer")
        self.assertIn("failure_policies", doc)

    def test_agents_frontmatter_and_readonly(self):
        agents = {
            "spec-analyst": "primary", "designer": "primary", "planner": "primary",
            "coder": "primary", "test-engineer": "primary", "reviewer": "subagent",
            "quality-gatekeeper": "subagent", "traceability-recorder": "subagent",
            "failure-triage": "subagent"}
        for name, mode in agents.items():
            txt = (ROOT / ".opencode" / "agents" / f"{name}.md").read_text()
            self.assertIn("description:", txt, name)
            self.assertIn(f"mode: {mode}", txt, name)
            self.assertRegex(txt, r"model: \S+/\S+", name)
            self.assertIn("permissions:", txt, name)
        rev = (ROOT / ".opencode" / "agents" / "reviewer.md").read_text()
        self.assertIn('resource: "*"\n    effect: deny', rev)  # broad deny incl. edit
        self.assertNotIn('resource: "platform/**"\n    effect: allow', rev)
        self.assertTrue((ROOT / "platform").exists())
        code = [p for p in (ROOT / "platform").rglob("*") if p.is_file() and p.name != ".gitkeep"]
        self.assertEqual(code, [], "platform/ must be empty at Step 1")

    def test_hash_chain_and_tamper(self):
        with tempfile.TemporaryDirectory() as td:
            td = Path(td)
            trail_mod.append_record("audit", {"run_id": "r1", "action": "x"}, td)
            trail_mod.append_record("audit", {"run_id": "r1", "action": "y"}, td)
            ok, _ = trail_mod.verify_chain("audit", td)
            self.assertTrue(ok)
            p = td / "audit.jsonl"
            p.write_text(p.read_text().replace('"x"', '"z"'))
            ok, _ = trail_mod.verify_chain("audit", td)
            self.assertFalse(ok)

    def test_float_money_gate(self):
        with tempfile.TemporaryDirectory() as td:
            plat = Path(td) / "platform"; plat.mkdir()
            (plat / "bad.py").write_text("premium_cents = 12.50\n")
            res = quality_gates.evaluate(ROOT, None, platform=plat)
            ch = {c["check"]: c["status"] for c in res["checks"]}
            self.assertEqual(ch["float_money"], "FAIL")
            self.assertFalse(res["passed"])

    def test_dry_run_pauses_and_resumes(self):
        rid = "test-trivial-run"
        shutil.rmtree(ROOT / "trail" / "runs" / rid, ignore_errors=True)
        try:
            r = run_cli("run", "--spec", "examples/trivial-spec.md", "--dry-run", "--run-id", rid)
            self.assertEqual(r.returncode, 3, r.stdout + r.stderr)
            run_dir = ROOT / "trail" / "runs" / rid
            self.assertTrue((run_dir / "gate-packet.md").exists())
            self.assertTrue((run_dir / "design.md").exists())
            state = json.loads((run_dir / "state.json").read_text())
            self.assertEqual(state["status"], "awaiting_human")
            # Greenfield (empty platform/) => mandatory design gate fires BEFORE any coding.
            self.assertEqual(state["gate"], "design")
            r1b = run_cli("run", "--resume", rid, "--human", "approve", "--human-id", "tester")
            self.assertEqual(r1b.returncode, 3, r1b.stdout + r1b.stderr)  # now pauses at pre-merge gate
            state = json.loads((run_dir / "state.json").read_text())
            self.assertEqual(state["gate"], "pre_merge")
            self.assertTrue((run_dir / "quality-gate.json").exists())
            r2 = run_cli("run", "--resume", rid, "--human", "approve", "--human-id", "tester")
            self.assertEqual(r2.returncode, 0, r2.stdout + r2.stderr)
            rows = trail_mod.query(run_id=rid)
            self.assertTrue(any(x.get("actor") == "tester" for x in rows))
            self.assertTrue(any(x.get("gate_outcome") == "merged" for x in rows))
        finally:
            pass  # keep run artifacts as evidence

    def test_ambiguous_stops_with_question(self):
        rid = "test-ambiguous-run"
        shutil.rmtree(ROOT / "trail" / "runs" / rid, ignore_errors=True)
        r = run_cli("run", "--ticket", "examples/ambiguous-ticket.md", "--dry-run", "--run-id", rid)
        self.assertEqual(r.returncode, 3, r.stdout + r.stderr)
        self.assertIn("PAUSED at human gate (ambiguity)", r.stdout)
        self.assertIn("EDIT BEFORE RESUMING:", r.stdout)
        self.assertIn(str(ROOT / "trail" / "runs" / rid / "requirements.md"), r.stdout)
        self.assertIn("File to edit before resuming:", (ROOT / "trail" / "runs" / rid / "gate-packet.md").read_text())
        state = json.loads((ROOT / "trail" / "runs" / rid / "state.json").read_text())
        self.assertEqual(state["gate"], "ambiguity")
        self.assertTrue(state["ambiguities"])

    def test_part2_spec_present_and_aligned(self):
        spec = (ROOT / "specs" / "part2-platform-specification.md").read_text()
        for needle in ("HOME_BASIC", "HOME_COMFORT", "ratePerThousand",
                       "added to the **first** installment", "rounded half-up",
                       "mocked payment provider", "audit trail", "one command"):
            self.assertIn(needle, spec)
        # factory-wide guidance must not contradict the spec's remainder rule
        agents = (ROOT / "AGENTS.md").read_text()
        self.assertIn("**first** installment", agents)
        self.assertNotIn("remainder (difference) goes in the", agents)

    def test_live_coder_no_code_is_failure(self):
        import runner as runner_mod
        run = runner_mod.Run.__new__(runner_mod.Run)
        run.run_id = "test-nocode"; run.mode = "live"; run.cfg = {}; run.pipeline = {}
        run.risk = "normal"; run.worktree_flag = False
        run.dir = ROOT / "trail" / "runs" / "test-nocode"; run.dir.mkdir(parents=True, exist_ok=True)
        run.state_path = run.dir / "state.json"
        wt = run.dir / "worktree"; (wt / "platform").mkdir(parents=True, exist_ok=True)
        run.state = {"cost_usd": 0.0, "tokens": 0, "history": [], "retries": 0, "worktree": str(wt), "spec_relative": ""}
        (run.dir / "plan.md").write_text("plan"); (run.dir / "design.md").write_text("design")
        (run.dir / "requirements.md").write_text("# R\n- AC-1: x\n")
        run.call_agent = lambda agent, prompt: "text only, no files"
        run.audit = lambda *a, **k: None
        with self.assertRaises(RuntimeError):
            runner_mod.stage_implementation(run)

    def test_live_intake_invokes_spec_analyst(self):
        import runner as runner_mod
        run = runner_mod.Run.__new__(runner_mod.Run)
        run.run_id = "test-live-intake"; run.mode = "live"; run.cfg = {}; run.pipeline = {}
        run.risk = "normal"; run.worktree_flag = False
        run.dir = ROOT / "trail" / "runs" / "test-live-intake"; run.dir.mkdir(parents=True, exist_ok=True)
        run.state_path = run.dir / "state.json"
        run.state = {"cost_usd": 0.0, "tokens": 0, "history": [], "retries": 0}
        calls = []
        def fake_agent(agent, prompt):
            calls.append(agent)
            (run.dir / "requirements.md").write_text(
                "# Requirements\n## Acceptance criteria\n- AC-1: accounts CRUD\n- AC-2: premium half-up\n"
                "## Ambiguities / questions for human\n- How are optional coverages priced?\n")
            return "ok"
        run.call_agent = fake_agent
        run.audit = lambda *a, **k: None
        spec = run.dir / "spec.md"; spec.write_text("# S\n- Accounts can be created and must validate email.\n")
        runner_mod.stage_intake(run, spec)
        self.assertEqual(calls, ["spec-analyst"])
        self.assertEqual(run.state["acceptance_criteria"], ["AC-1", "AC-2"])
        self.assertTrue(any("optional coverages" in a for a in run.state["ambiguities"]))

    def test_live_designer_no_write_is_failure(self):
        import runner as runner_mod
        run = runner_mod.Run.__new__(runner_mod.Run)
        run.run_id = "test-design-nowrite"; run.mode = "live"; run.cfg = {}; run.pipeline = {}
        run.risk = "normal"; run.worktree_flag = False
        run.dir = ROOT / "trail" / "runs" / "test-design-nowrite"; run.dir.mkdir(parents=True, exist_ok=True)
        run.state_path = run.dir / "state.json"
        run.state = {"cost_usd": 0.0, "tokens": 0, "history": [], "retries": 0, "spec_relative": "specs/part2-platform-specification.md"}
        (run.dir / "requirements.md").write_text("# Requirements\n- AC-1: x\n")
        run.call_agent = lambda agent, prompt: '{"name":"read","arguments":{}}'  # emits text, writes nothing
        run.audit = lambda *a, **k: None
        with self.assertRaises(RuntimeError):
            runner_mod.stage_design(run)

    def test_ambiguity_request_changes_goes_to_design(self):
        rid = "test-amb-reqchg"
        shutil.rmtree(ROOT / "trail" / "runs" / rid, ignore_errors=True)
        r = run_cli("run", "--ticket", "examples/ambiguous-ticket.md", "--dry-run", "--run-id", rid)
        self.assertEqual(r.returncode, 3, r.stdout + r.stderr)
        req = ROOT / "trail" / "runs" / rid / "requirements.md"
        req.write_text(req.read_text() + "\n## Human answers\n- Refund calculated by billing; notice 30 days.\n")
        r2 = run_cli("run", "--resume", rid, "--human", "request-changes", "--human-id", "tester")
        self.assertEqual(r2.returncode, 3, r2.stdout + r2.stderr)  # pauses again, at the next gate
        state = json.loads((ROOT / "trail" / "runs" / rid / "state.json").read_text())
        self.assertEqual(state["gate"], "design")  # designer stage ran and read the edited requirements

    def test_plan_tasks_parsed_from_plan_md(self):
        import runner as runner_mod
        run = runner_mod.Run.__new__(runner_mod.Run)
        run.dir = ROOT / "trail" / "runs" / "test-live-intake"
        (run.dir / "plan.md").write_text("# Plan\n## Scaffolding\n1. Init project structure\n2. Load config\n## Accounts\n3. Create account\n")
        (run.dir / "tasks.json").write_text(json.dumps([{"id": "T-1", "title": "Implement AC-1"}]))  # stub -> ignored
        tasks = runner_mod._plan_tasks(run)
        self.assertEqual([t["title"] for t in tasks],
                         ["Scaffolding: Init project structure", "Scaffolding: Load config", "Accounts: Create account"])


    def test_coder_shell_not_ask(self):
        # Headless `opencode run` cannot answer permission "ask"; coder must deny
        # generic shell (explicit git allows retained) so it uses write/edit tools.
        lines = (ROOT / ".opencode" / "agents" / "coder.md").read_text().splitlines()
        self.assertNotIn("effect: ask", "\n".join(lines))
        for i, ln in enumerate(lines):
            if ln.strip() == 'resource: "*"' and lines[i - 1].strip().endswith("action: shell"):
                self.assertIn("effect: deny", lines[i + 1]); break
        else:
            self.fail('coder.md has no shell "*" rule')
        self.assertIn('resource: "git add *"', "\n".join(lines))

    def test_agent_log_appended_not_clobbered(self):
        import runner as runner_mod
        from unittest.mock import patch
        rid = "test-log-append"
        run = runner_mod.Run.__new__(runner_mod.Run)
        run.run_id = rid; run.mode = "live"; run.cfg = {}; run.pipeline = {}
        run.risk = "normal"; run.worktree_flag = False
        run.dir = ROOT / "trail" / "runs" / rid; shutil.rmtree(run.dir, ignore_errors=True); run.dir.mkdir(parents=True, exist_ok=True)
        run.state_path = run.dir / "state.json"
        run.state = {"cost_usd": 0.0, "tokens": 0, "history": [], "retries": 0}
        with patch.object(runner_mod.shutil, "which", return_value="/bin/true"):
            run.call_agent("coder", "first prompt")
            run.call_agent("coder", "second prompt")
        log = (run.dir / "agent-coder.log").read_text()
        self.assertEqual(log.count("# agent=coder"), 2)
        self.assertIn("first prompt", log); self.assertIn("second prompt", log)

    def test_live_coder_prompt_bans_heredocs(self):
        import runner as runner_mod
        run = runner_mod.Run.__new__(runner_mod.Run)
        run.run_id = "test-coder-prompt"; run.mode = "live"; run.cfg = {}; run.pipeline = {}
        run.risk = "normal"; run.worktree_flag = False
        run.dir = ROOT / "trail" / "runs" / "test-coder-prompt"; shutil.rmtree(run.dir, ignore_errors=True); run.dir.mkdir(parents=True, exist_ok=True)
        run.state_path = run.dir / "state.json"
        wt = run.dir / "worktree"; (wt / "platform").mkdir(parents=True, exist_ok=True)
        run.state = {"cost_usd": 0.0, "tokens": 0, "history": [], "retries": 0, "worktree": str(wt), "spec_relative": ""}
        (run.dir / "plan.md").write_text("plan"); (run.dir / "design.md").write_text("design")
        (run.dir / "requirements.md").write_text("# R\n- AC-1: x\n")
        prompts = []
        def fake_agent(agent, prompt):
            prompts.append(prompt)
            (wt / "platform" / "probe.txt").write_text("ok")
            return "ok"
        run.call_agent = fake_agent
        run.audit = lambda *a, **k: None
        runner_mod.stage_implementation(run)
        self.assertIn("heredoc", prompts[0])
        self.assertIn("first tool call must be a write", prompts[0])

    def _fake_run(self, rid):
        import runner as runner_mod
        run = runner_mod.Run.__new__(runner_mod.Run)
        run.run_id = rid; run.mode = "live"; run.cfg = {}; run.pipeline = {}
        run.risk = "normal"; run.worktree_flag = False
        run.dir = ROOT / "trail" / "runs" / rid; shutil.rmtree(run.dir, ignore_errors=True); run.dir.mkdir(parents=True, exist_ok=True)
        run.state_path = run.dir / "state.json"
        wt = run.dir / "worktree"; (wt / "platform").mkdir(parents=True, exist_ok=True)
        run.state = {"cost_usd": 0.0, "tokens": 0, "history": [], "retries": 0, "worktree": str(wt), "spec_relative": ""}
        (run.dir / "plan.md").write_text("plan"); (run.dir / "design.md").write_text("design")
        (run.dir / "requirements.md").write_text("# R\n- AC-1: x\n")
        run.audit = lambda *a, **k: None
        return runner_mod, run, wt

    def _git(self, wt, *args):
        env = dict(__import__("os").environ, GIT_AUTHOR_NAME="T", GIT_AUTHOR_EMAIL="t@t",
                   GIT_COMMITTER_NAME="T", GIT_COMMITTER_EMAIL="t@t")
        return subprocess.run(["git", "-C", str(wt), *args], capture_output=True, text=True, env=env, timeout=60)

    def test_resume_skips_committed_tasks_and_autocommits(self):
        # T-8 failure mode: coder writes files but turn ends before commit, and
        # resumed runs re-invoke already-committed tasks. Runner must skip
        # committed T-n and auto-commit platform changes it detects.
        runner_mod, run, wt = self._fake_run("test-skip-commit")
        self.assertEqual(self._git(wt, "init", "-q").returncode, 0)
        (wt / "platform" / ".gitkeep").write_text("")
        self.assertEqual(self._git(wt, "add", "-A").returncode, 0)
        self.assertEqual(self._git(wt, "commit", "-qm", "T-1: already done (test-skip-commit)").returncode, 0)
        self.assertEqual(runner_mod._committed_task_ids(wt), {"T-1"})
        agents = []
        def fake_agent(agent, prompt):
            agents.append(agent)
            (wt / "platform" / "probe.txt").write_text("ok")  # writes, never commits (truncated-turn simulation)
            return "ok"
        run.call_agent = fake_agent
        runner_mod.stage_implementation(run)
        self.assertNotIn("coder", agents)  # T-1 skipped: already committed

        # Second scenario: uncommitted task -> runner auto-commits coder's files.
        runner_mod, run, wt = self._fake_run("test-autocommit")
        self.assertEqual(self._git(wt, "init", "-q").returncode, 0)
        (wt / "platform" / ".gitkeep").write_text("")
        self._git(wt, "add", "-A"); self._git(wt, "commit", "-qm", "init")
        prompts = []
        def fake2(agent, prompt):
            prompts.append(prompt)
            (wt / "platform" / "probe.txt").write_text("ok")
            return "ok"
        run.call_agent = fake2
        runner_mod.stage_implementation(run)
        self.assertIn("250 lines", prompts[0])  # small-writes instruction (T-8 truncation fix)
        log = self._git(wt, "log", "--format=%s").stdout
        self.assertIn("T-1:", log)  # auto-committed by runner despite coder never committing
        self.assertEqual(self._git(wt, "status", "--porcelain", "--", "platform").stdout.strip(), "")

    def test_retrieval(self):
        sys.path.insert(0, str(ROOT / "factory"))
        from tools.retrieve import retrieve
        out = retrieve("integer cents rounding premium", ROOT, limit=5)
        self.assertTrue(out["snippets"])
        self.assertIn("git_sha", out["context_version"])

if __name__ == "__main__":
    unittest.main()
