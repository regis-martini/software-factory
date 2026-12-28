#!/usr/bin/env python3
"""Apply the T-6 tool-use fix (see fix-t6-tool-use.md). Exact-match, fail-loud.

Run from the repo root:  python3 trail/runs/<run-id>/apply-fix.py
Idempotent-ish: exits nonzero listing anything already applied / not found.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]


def patch(path: Path, pairs):
    txt = path.read_text(encoding="utf-8")
    for old, new in pairs:
        n = txt.count(old)
        if n != 1:
            sys.exit(f"ABORT {path.relative_to(ROOT)}: expected exactly 1 match, found {n} for:\n{old[:200]}")
        txt = txt.replace(old, new)
    path.write_text(txt, encoding="utf-8")
    print(f"patched {path.relative_to(ROOT)}")


# F-1: .opencode/agents/coder.md — shell "*" ask -> deny (headless `opencode run`
# cannot answer "ask", which pushed the model into narrating heredocs as text),
# add git log allow, steps 30 -> 50, write-tool-first rules in the body.
patch(ROOT / ".opencode" / "agents" / "coder.md", [
    ('  - action: shell\n    resource: "*"\n    effect: ask\n',
     '  - action: shell\n    resource: "*"\n    effect: deny\n'),
    ('  - action: shell\n    resource: "git diff *"\n    effect: allow\n',
     '  - action: shell\n    resource: "git diff *"\n    effect: allow\n'
     '  - action: shell\n    resource: "git log *"\n    effect: allow\n'),
    ('steps: 30\n', 'steps: 50\n'),
    ("reason to the run trail instead of guessing.\n",
     "reason to the run trail instead of guessing.\n\n"
     "TOOL USE (critical, learned from a failed run): Create and modify files ONLY with the\n"
     "write/edit tools. Never use shell redirection, heredocs, `cat >`, `echo >`, `mkdir`, or\n"
     "`touch` to create files. Your FIRST tool call must be a write tool call creating a file\n"
     "under platform/. Use shell ONLY for the final `git add`/`git commit`. Generic shell is\n"
     "denied in headless runs, so shell-created files will fail silently. If any tool call is\n"
     "denied, retry with the write tool — never narrate code or shell scripts as your answer,\n"
     "and never end your turn with code blocks instead of files on disk.\n"),
])

# The coder runs with cwd=<worktree>, so OpenCode reads the worktree's own
# (stale, HEAD) copy of the agent definition. Patch that copy too, if present.
_wt_coder = ROOT / "trail" / "runs" / "20261226-012113-part2-platform-specification-d42810" / "worktree" / ".opencode" / "agents" / "coder.md"
if _wt_coder.exists():
    patch(_wt_coder, [
        ('  - action: shell\n    resource: "*"\n    effect: ask\n',
         '  - action: shell\n    resource: "*"\n    effect: deny\n'),
        ('steps: 30\n', 'steps: 50\n'),
    ])
    print("patched worktree coder.md (stale HEAD copy used at runtime)")

# F-2 + F-3: factory/runner.py — append agent logs (never clobber a prior
# task/retry transcript) and ban shell-created files in the coder prompt.
patch(ROOT / "factory" / "runner.py", [
    ('        with log_path.open("w", encoding="utf-8") as log:\n',
     '        with log_path.open("a", encoding="utf-8") as log:\n'
     '            log.write(f"\\n# agent={agent} model={model} cwd={cwd} at={now()} prompt={prompt[:200]!r}\\n"); log.flush()\n'),
    ('"Do not output code blocks as your answer and do not end your turn until the files exist on disk. "\n',
     '                                         "Do not output code blocks as your answer and do not end your turn until the files exist on disk. "\n'
     '                                         "Do NOT create files with shell heredocs/redirection/cat/echo/mkdir/touch — your first tool call must be a write tool call creating a file under platform/. "\n'
     '                                         "Use shell ONLY for git add/commit after the files exist on disk. "\n'),
])

# F-4: tests/test_factory.py — regression tests for F-1..F-3, inserted before test_retrieval.
new_tests = '''
    def test_coder_shell_not_ask(self):
        # Headless `opencode run` cannot answer permission "ask"; coder must deny
        # generic shell (explicit git allows retained) so it uses write/edit tools.
        lines = (ROOT / ".opencode" / "agents" / "coder.md").read_text().splitlines()
        self.assertNotIn("effect: ask", "\\n".join(lines))
        for i, ln in enumerate(lines):
            if ln.strip() == 'resource: "*"' and lines[i - 1].strip() == "action: shell":
                self.assertIn("effect: deny", lines[i + 1]); break
        else:
            self.fail('coder.md has no shell "*" rule')
        self.assertIn('resource: "git add *"', "\\n".join(lines))

    def test_agent_log_appended_not_clobbered(self):
        import runner as runner_mod
        from unittest.mock import patch
        rid = "test-log-append"
        run = runner_mod.Run.__new__(runner_mod.Run)
        run.run_id = rid; run.mode = "live"; run.cfg = {}; run.pipeline = {}
        run.risk = "normal"; run.worktree_flag = False
        run.dir = ROOT / "trail" / "runs" / rid; run.dir.mkdir(parents=True, exist_ok=True)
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
        run.dir = ROOT / "trail" / "runs" / "test-coder-prompt"; run.dir.mkdir(parents=True, exist_ok=True)
        run.state_path = run.dir / "state.json"
        wt = run.dir / "worktree"; (wt / "platform").mkdir(parents=True, exist_ok=True)
        run.state = {"cost_usd": 0.0, "tokens": 0, "history": [], "retries": 0, "worktree": str(wt), "spec_relative": ""}
        (run.dir / "plan.md").write_text("plan"); (run.dir / "design.md").write_text("design")
        (run.dir / "requirements.md").write_text("# R\\n- AC-1: x\\n")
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

'''
patch(ROOT / "tests" / "test_factory.py", [
    ("    def test_retrieval(self):\n", new_tests + "    def test_retrieval(self):\n"),
])

print("OK: F-1..F-4 applied. Next: python3 -m pytest tests/ -q, then F-5 probe + resume the run.")
