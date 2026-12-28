[0m
> reviewer · qwen3:8b
[93m[1m! [0mretrying (attempt 2): ECONNRESET: The socket connection was closed unexpectedly. For more information, pass `verbose: true` in the second argument to fetch()
[93m[1m! [0mretrying (attempt 3): ECONNREFUSED: Unable to connect. Is the computer able to access the url?
[0m→ [0mRead .factory/20261226-012113-part2-platform-specification-d42810/requirements.md 
[0m→ [0mRead .factory/20261226-012113-part2-platform-specification-d42810/design.md 
[0m$ [0mgit diff HEAD
diff --git a/.opencode/agents/coder.md b/.opencode/agents/coder.md
index 3ce250c..150d30d 100644
--- a/.opencode/agents/coder.md
+++ b/.opencode/agents/coder.md
@@ -57,4 +57,7 @@ write/edit tools. Never use shell redirection, heredocs, `cat >`, `echo >`, `mkd
 under platform/. Use shell ONLY for the final `git add`/`git commit`. Generic shell is
 denied in headless runs, so shell-created files will fail silently. If any tool call is
 denied, retry with the write tool — never narrate code or shell scripts as your answer,
-and never end your turn with code blocks instead of files on disk.
+and never end your turn with code blocks instead of files on disk. Keep EVERY write small
+(under ~250 lines): one huge tool call gets truncated and silently discarded. Split large
+files/specs into several smaller files, or write a large file in sequential parts — first
+part via write, later parts via edit appends — and commit after each part if unsure.
> reviewer · qwen3:8b
# Review Findings for Run 20261226-012113-part2-platform-specification-d42810

## High Severity (Gate Failures)
**No high-severity issues found** in the diff against requirements/design. The changes to `coder.md` only refine tool usage patterns (small file writes, no shell redirection) and do not affect domain logic.

---

## Medium Severity
**No medium-severity issues found** in the diff. The changes are tooling-related and do not impact financial calculations, audit trails, or API contracts.

---

## Low Severity
**No low-severity issues found**. The diff contains only documentation refinements for code generation workflows.

---

## Summary
The diff contains no violations of:
- **Money as integer cents** (DOMAIN.md rule)
- **Rounding rules** (half-up for positive amounts)
- **Installment calculation** (floor division + first installment remainder)
- **Security** (no hardcoded secrets, environment variables only)
- **Audit trail** (append-only, traceable changes)
- **Scope creep** (changes confined to tooling documentation)

No missing tests or regressions were detected in the diff.
