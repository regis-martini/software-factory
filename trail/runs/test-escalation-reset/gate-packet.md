# Human gate packet — test-escalation-reset (pre_merge)

## Decision needed
Gate: pre_merge. Respond: approve | reject | request-changes
- approve = my written answers/edits are accepted; proceed to the next stage (use this after answering questions).
- reject = close this run (trail preserved).
- request-changes = I edited artifacts and want the consuming stage re-run (ambiguity→design, design→plan, pre-merge→implementation).
File to edit before resuming: (none required — review evidence below, then approve/reject/request-changes)
Resume with: ./factory-run run --resume <run-id> --human <decision> --human-id <you> [--live if the run is live]

## Quality gate
{
  "passed": true,
  "checks": [
    {
      "check": "float_money",
      "status": "PASS",
      "detail": "0 finding(s)"
    },
    {
      "check": "acceptance_criteria",
      "status": "PASS",
      "detail": "3 criteria, missing evidence: []"
    },
    {
      "check": "tests",
      "status": "SKIP",
      "detail": "not configured in factory/config/factory.yaml"
    },
    {
      "check": "lint",
      "status": "SKIP",
      "detail": "not configured in factory/config/factory.yaml"
    },
    {
      "check": "typecheck",
      "status": "SKIP",
      "detail": "not configured in factory/config/factory.yaml"
    },
    {
      "check": "coverage",
      "status": "SKIP",
      "detail": "no coverage.json"
    },
    {
      "check": "diff_size",
      "status": "PASS",
      "detail": "platform files=0/50 diff lines=0/2000"
    },
    {
      "check": "allowlist",
      "status": "SKIP",
      "detail": "no allowlist.txt in run dir"
    }
  ],
  "note": "SKIP = not applicable/configured; FAIL blocks the human gate."
}

## Review
# Review (dry-run stub)
No findings (dry-run). Live mode invokes reviewer subagent.


## Diff (git status/diff-stat)
```


```
## Trail (this run)
- 2026-12-28T12:25:34Z pre_merge human paused at human gate [awaiting_human]
- 2026-12-28T12:50:19Z intake traceability-recorder run created; context snapshot taken []
- 2026-12-28T12:50:19Z intake spec-analyst extracted requirements [pass]
- 2026-12-28T12:50:19Z analysis spec-analyst wrote analysis [pass]
- 2026-12-28T12:50:19Z design designer wrote design []
- 2026-12-28T12:50:19Z design human paused at human gate [awaiting_human]
- 2026-12-28T12:50:19Z escalation tester human decision: request-changes [request-changes]
- 2026-12-28T12:50:19Z implementation coder dry-run placeholder []
- 2026-12-28T12:50:20Z verification quality-gatekeeper ran quality gates [pass]
- 2026-12-28T12:50:20Z review reviewer reviewed diff [pass]
- 2026-12-28T12:50:20Z pre_merge human paused at human gate [awaiting_human]
- 2026-12-28T13:01:39Z intake traceability-recorder run created; context snapshot taken []
- 2026-12-28T13:01:39Z intake spec-analyst extracted requirements [pass]
- 2026-12-28T13:01:39Z analysis spec-analyst wrote analysis [pass]
- 2026-12-28T13:01:39Z design designer wrote design []
- 2026-12-28T13:01:39Z design human paused at human gate [awaiting_human]
- 2026-12-28T13:01:40Z escalation tester human decision: request-changes [request-changes]
- 2026-12-28T13:01:40Z implementation coder dry-run placeholder []
- 2026-12-28T13:01:40Z verification quality-gatekeeper ran quality gates [pass]
- 2026-12-28T13:01:40Z review reviewer reviewed diff [pass]
