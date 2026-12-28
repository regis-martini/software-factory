# Fix: coder emits text instead of using write/edit tools (T-6 failure)

Run: 20261226-012113-part2-platform-specification-d42810
Triage: coder produced NO file changes for T-6 (Mocked Payment Provider) after 2 attempts.

## Root cause (evidence-based)

The model *is* tool-capable: spec-analyst, designer and planner ran in the same
`opencode run` setup and successfully used read/edit tools (their hash checks in
`factory/runner.py` passed). Only the coder failed, and only it has this permission:

`.opencode/agents/coder.md`:
```
- action: shell
  resource: "*"
  effect: ask        # <-- only agent with shell:ask (grep: 1 match, coder only)
- action: shell
  resource: "git add *"    effect: allow
  ... git commit/status/diff ...
```

In headless `opencode run` (how `runner.py:93` invokes agents) an `ask`
permission cannot be answered by a human, so shell use is blocked/denied.
A weak local model that plans to create files via shell heredocs then falls
back to narrating the script as chat text — exactly the failure transcript:
a bash block with `cat > Makefile << EOF ...` and "This implementation: ..."
instead of tool calls. The prompt's "use write/edit tools" warning alone
cannot override a permission model that pushes the model toward shell.

Secondary bug: `runner.py:114` opens `agent-<name>.log` with `"w"` on every
call, so each task/retry clobbers the previous coder log — the T-6 evidence
(transcript) was destroyed, leaving a 4-line log. That is why the run looked
mysterious afterwards.

## Apply

This planner session is read-only outside the run trail (edit/write to factory
files are permission-denied), so the fix is packaged as a self-verifying script:

    python3 trail/runs/20261226-012113-part2-platform-specification-d42810/apply-fix.py
    python3 -m pytest tests/ -q

`apply-fix.py` performs the exact-match replacements for F-1..F-4 below and
aborts listing any anchor that does not match exactly once.

## Fix tasks (one commit each, apply in order)

### F-1: coder.md — deny generic shell in headless runs (files: .opencode/agents/coder.md)
- Change `shell "*"` from `effect: ask` to `effect: deny`. Keep the explicit
  allows after it: `git add *`, `git commit *`, `git status *`, `git diff *`
  (optionally add `git log *`). Last-match-wins ordering must keep allows last.
- Body: add literal rules:
  - "Create/modify files ONLY with the write/edit tools. Never use shell
    redirection, heredocs, `cat >`, `echo >`, or `mkdir/touch` to make files."
  - "Your FIRST tool call must be a write. Shell is only for the final
    `git add`/`git commit`. If any tool call is denied, retry with the write
    tool — never narrate code or shell scripts as your answer."
- Raise `steps: 30` -> `steps: 50` (room for read->write->commit->fix loop).
- Outcome: `grep -A2 'action: shell' .opencode/agents/coder.md` shows deny for
  `"*"` and no `effect: ask` anywhere in the file.

### F-2: runner.py — never clobber agent logs (files: factory/runner.py)
- In `call_agent`, open log with `"a"` instead of `"w"` and write a header
  line first: timestamp, agent, model, cwd, and first 200 chars of prompt.
- Outcome: two consecutive coder calls leave both transcripts in
  `agent-coder.log` (regression-testable with a fake `opencode` on PATH).

### F-3: runner.py — coder prompt: ban shell-created files explicitly (files: factory/runner.py)
In `stage_implementation` coder prompt, add verbatim:
"Do NOT create files with shell heredocs/redirection/cat/echo/mkdir/touch.
Your first tool call must be a write tool call creating a file under platform/.
Use shell ONLY for git add/commit after the files exist on disk."
Keep the existing "chat text is NOT implementation" and retry note.
Outcome: captured prompt (unit test with fake call_agent) contains
"heredoc" and "first tool call must be a write".

### F-4: regression tests (files: tests/test_factory.py)
- `test_coder_shell_not_ask`: coder.md contains no `effect: ask`; shell `"*"`
  is `effect: deny`; git allows still present after it.
- `test_agent_log_appended_not_clobbered`: fake opencode (`/bin/true` via
  patched `shutil.which`/`subprocess.Popen`) called twice -> log contains
  two headers.
- Extend `test_live_coder_no_code_is_failure` pattern: fake call_agent that
  writes one platform file on first call; assert stage completes and the
  recorded prompt contains the F-3 warnings.
Outcome: `python3 -m pytest tests/ -q` green.

### F-5: verify live, then resume run (no code files)
1. Probe: one-file smoke test —
   `opencode run --agent coder --model ollama/qwen3:8b "create platform/probe.txt containing ok using write tool, do not commit"` in a scratch worktree; assert file exists.
2. Resume failed run at implementation:
   `./factory-run run --resume 20261226-012113-part2-platform-specification-d42810 --human request-changes --human-id <you> --live`
   (escalation gate routes to implementation per runner.py resume table).
Outcome: T-6 produces file changes on attempt 1; run proceeds to verification.

## Parallel-safe
F-1, F-2, F-3 independent (different files/sections); F-4 depends on F-1..F-3;
F-5 depends on all. No platform/ edits in F-1..F-4 (factory code only) —
this respects "planner: no platform/ edits" and the coder-only rule for platform/.

## Verification (2026-12-26, build agent)
- apply-fix.py applied F-1..F-4; corrected test bug (`- action: shell` prefix) and made new tests idempotent (clean run dirs first); worktree coder.md synced byte-for-byte with repo copy.
- `python3 -m unittest discover -s tests` — 16 tests OK, twice in a row (pytest not installed; unittest is the suite runner).
- F-5 live probe in scratch repo: `opencode run --agent coder --model ollama/qwen3:8b "Create platform/probe.txt ..."` -> first tool call was Write, file created with content `ok`. Model is tool-capable; fix works live.
- Ready to resume: ./factory-run run --resume 20261226-012113-part2-platform-specification-d42810 --human request-changes --human-id regis --live
