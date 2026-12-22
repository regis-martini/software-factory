---
name: swarm
description: Run the Software Factory pipeline (Skillflow-style YAML DAG) on a spec or ticket — intake through human gate to merge, with quality gates, retries and hash-chained trail.
---

# /swarm — factory pipeline skill

Use when asked to run the factory on a spec/ticket (`./factory-run run --spec …|--ticket …`).

1. Read `factory/pipeline.yaml` and `docs/FACTORY.md` first.
2. Dry run first for never-seen tickets: `./factory-run run --ticket <path> --dry-run`
   — it must pause at the correct human gate (ambiguity/design/pre-merge).
3. Live run: `./factory-run run --ticket <path> --live` invokes OpenCode agents per stage
   (spec-analyst → designer → planner → coder/test-engineer → quality-gatekeeper → reviewer).
4. Present the gate packet (`trail/runs/<run-id>/gate-packet.md`) to the human; resume with
   `./factory-run run --resume <run-id> --human approve|reject|request-changes --human-id <id>`.
5. Never bypass quality gates or hand-edit platform/. On failure, follow failure_policies
   in pipeline.yaml (retry ≤ max, then failure-triage + human escalation).
