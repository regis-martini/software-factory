# Human gate packet — test-trivial-run (pre_merge)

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
      "status": "PASS",
      "detail": "all changed platform files allowed"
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
- 2026-12-28T12:50:01Z design designer wrote design []
- 2026-12-28T12:50:01Z design human paused at human gate [awaiting_human]
- 2026-12-28T12:50:01Z design tester human decision: approve [approve]
- 2026-12-28T12:50:01Z plan planner wrote plan []
- 2026-12-28T12:50:01Z implementation coder dry-run placeholder []
- 2026-12-28T12:50:01Z verification quality-gatekeeper ran quality gates [pass]
- 2026-12-28T12:50:01Z review reviewer reviewed diff [pass]
- 2026-12-28T12:50:01Z pre_merge human paused at human gate [awaiting_human]
- 2026-12-28T12:50:01Z pre_merge tester human decision: approve [approve]
- 2026-12-28T12:50:01Z merge traceability-recorder finalised run [merged]
- 2026-12-28T13:01:21Z intake traceability-recorder run created; context snapshot taken []
- 2026-12-28T13:01:21Z intake spec-analyst extracted requirements [pass]
- 2026-12-28T13:01:21Z analysis spec-analyst wrote analysis [pass]
- 2026-12-28T13:01:21Z design designer wrote design []
- 2026-12-28T13:01:21Z design human paused at human gate [awaiting_human]
- 2026-12-28T13:01:21Z design tester human decision: approve [approve]
- 2026-12-28T13:01:21Z plan planner wrote plan []
- 2026-12-28T13:01:21Z implementation coder dry-run placeholder []
- 2026-12-28T13:01:21Z verification quality-gatekeeper ran quality gates [pass]
- 2026-12-28T13:01:21Z review reviewer reviewed diff [pass]
