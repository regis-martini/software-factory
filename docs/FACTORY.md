# FACTORY.md — Software Factory architecture & operation

## Orchestration choice
**Skillflow-style deterministic YAML DAG, implemented project-locally** (`factory/pipeline.yaml` +
stdlib-only `factory/runner.py`), with OpenCode as the per-stage agent runtime.
Rationale: the named off-the-shelf orchestrators (adaptive-swarm-pipeline, Skillflow,
open-refinery, NuraMesh) were not vendored as unverified external dependencies; the factory
needs the same properties — declarative DAG, human-in-the-loop checkpoints, immutable
hash-chained audit (NuraMesh ledger pattern), budgets, maker-checker (coder vs read-only
reviewer/gatekeeper), worktree isolation (`--worktree`) — in auditable, dependency-free code.
`opencode run --agent <agent>` is invoked per stage in `--live` mode; the project-local
`/swarm` skill (`.opencode/skills/swarm/`) is the in-OpenCode entrypoint.

```mermaid
flowchart LR
  S[spec/ticket] --> IN[Intake<br/>spec-analyst]
  IN --> AN[Analysis<br/>spec-analyst]
  AN -->|ambiguity| HG1{{Human gate:<br/>question}}
  AN --> DE[Design<br/>designer]
  DE -->|architectural| HG2{{Human gate:<br/>design}}
  DE --> PL[Plan<br/>planner]
  PL --> IM[Implementation<br/>coder + test-engineer<br/>platform/ only]
  IM --> VE[Verification<br/>quality-gatekeeper]
  VE -->|fail, retries left| IM
  VE -->|pass| RE[Review<br/>reviewer, read-only]
  RE -->|high severity| IM
  RE --> HG3{{Human gate:<br/>pre-merge, mandatory}}
  HG3 -->|approve| ME[Merge + trail finalisation]
  HG3 -->|request-changes| IM
  VE -->|retries exhausted| TR[failure-triage] --> HG3
  REC[traceability-recorder] -.->|hash-chained| T[(trail/audit.jsonl<br/>trail/decisions.jsonl)]
```

## Stages (pipeline.yaml)
1. **Intake** — spec-analyst → `requirements.md` (REQ/AC ids).
2. **Analysis** — ambiguities, missing info, domain/regulatory constraints → `analysis.md`. **Ambiguity gate**: stops with a written question.
3. **Design** — designer → `design.md`, ADR-style decisions/trade-offs. **Design human gate** when architectural/high-risk.
4. **Plan** — planner → `plan.md`, `tasks.json` (atomic, ordered, AC-mapped, file allowlist).
5. **Implementation** — coder + test-engineer in `platform/` only, one commit per task.
6. **Verification** — quality-gatekeeper (independent, read-only): `factory/quality_gates.py`.
7. **Review** — reviewer (read-only subagent): structured findings; high severity = fail.
   Second-model review of the reviewer runs when `FACTORY_REVIEWER_MODEL`/config budget allows.
8. **Human gate (pre-merge, mandatory)** — human sees `gate-packet.md` (diff, gate JSON, review, trail).
9. **Merge & trail finalisation** — merge recorded, final attributed audit record appended.

## Gates — where & why
- **Ambiguity gate** (after analysis): only a human can resolve a genuinely ambiguous requirement; the factory asks, never guesses.
- **Design gate**: mandatory for architectural/high-risk, skipped for low-risk — human judgment on trade-offs before code exists.
- **Pre-merge gate**: mandatory for every change — accountability for merging, with full evidence.
Everything else is unattended; failures loop back (verification/review → implementation, ≤ `retry.max_retries` in `factory/config/factory.yaml`), then escalate via failure-triage to a human.

## Answering a human gate (no agent restart)
While paused, edit the run artifacts directly — they are plain Markdown in `trail/runs/<run-id>/`:
- **Ambiguity gate:** add your answers under “Ambiguities / questions for human” in `requirements.md` (and/or fix `specs/…`).
- **Design gate:** amend decisions/trade-offs in `design.md`.
- **Pre-merge gate:** no edits — approve/reject/request-changes on the evidence in `gate-packet.md`.

Then resume (same command works live or dry-run; `--live` if that was the run mode):
```bash
./factory-run run --resume <run-id> --human approve --human-id <you> [--live]
./factory-run run --resume <run-id> --human reject --human-id <you>
./factory-run run --resume <run-id> --human request-changes --human-id <you>
```
No restart needed: each stage is a fresh `opencode run` invocation, OpenCode live-reloads agent definitions, and the next agent reads your edited files. On resume the runner snapshots your edited artifacts to `approved-<gate>/` and records their SHA-256 prefixes in the trail. Edits to `specs/…` are picked up by designer/planner stages that have not run yet; intake does not re-run unless you start a new run.

## Quality gates (`factory/quality_gates.py`, zero-error policy)
Unit/integration tests (from ACs, platform command in config), lint, typecheck, coverage ≥ threshold
(when `coverage.json` present), acceptance-criteria→evidence mapping, diff-size limits, file
allowlist, and **float-money detection** (integer cents enforced). FAIL blocks the human gate.

## Traceability
Append-only, hash-chained JSONL (`trail/audit.jsonl`, `trail/decisions.jsonl`): run_id, stage,
agent/human actor, action, inputs/outputs, model/provider, tokens/cost, timestamp, gate outcome,
context version (git SHA + retrieved-doc hashes), session ids. Per-run artifacts in
`trail/runs/<run-id>/`. Query: `python3 factory/trail.py query --run-id … | --agent … | --gate …`,
`… who "<term>"`, `… verify`.

## Context management
`AGENTS.md`/`DOMAIN.md` (domain rules, conventions) + `factory/tools/retrieve.py` (keyword
retrieval over docs/ADRs/decisions/platform) snapshot per run into `context.json`, recorded on
every audit record. Ticket runs (e.g. IP-101) load existing `platform/` + decisions the same way —
no hard-coded ticket knowledge.

## Failure policies (pipeline.yaml `failure_policies`)
ambiguous → human gate with question · repeated test failure → coder↔test-engineer loop then
failure-triage+human · off-track/scope creep → quality gate halts, human required · budget
exceeded → hard stop · quality-gate failure → retry with failure report injected, then escalate.

## How to run
```bash
./factory-run run --spec examples/trivial-spec.md --dry-run   # pauses at pre-merge gate, exit 3
./factory-run run --resume <run-id> --human approve --human-id alice
./factory-run run --ticket path/to/ticket.md --live           # real OpenCode agents
./factory-run run --ticket … --live --worktree                # isolated git worktree
python3 factory/trail.py query --run-id <id>; python3 factory/trail.py verify
python3 -m pytest tests/ -q   # or: python3 -m unittest discover -s tests
```
Env: see `.env.example` (`FACTORY_MODEL`, `FACTORY_HUMAN_ID`). No secrets in repo.

## Local models (Ollama) — default
All agents default to `ollama/qwen3:8b` served by Ollama on `http://127.0.0.1:11434`
(`.opencode/opencode.jsonc` → `providers.ollama.settings.baseURL`; OpenCode discovers pulled
completion models automatically, no account/key). Setup: `ollama serve && ollama pull qwen3:8b`.
Swap models via `FACTORY_MODEL` env or the agents' `model:` frontmatter. Default is
`ollama/qwen3:8b` because its Ollama chat template returns structured `tool_calls` (verified);
`qwen2.5-coder:14b` was retired as default — it returns tool calls as plain text, so agents
cannot read/write files. Local models remain slower/less precise than frontier cloud models,
mitigated by the quality gates + reviewer + human pre-merge gate. **Pre-flight:** before a live
run, confirm the model tool-calls (direct `/api/chat` tools test or a one-file `opencode run`
read test); the runner also fails any live stage whose agent doesn't actually overwrite its artifact.

## Numbers (Step 1 defaults, `factory/config/factory.yaml`)
Max cost/run $25 (config, est. only in live mode), max 400k tokens, verification/review retries 3,
min coverage 80% (when reported), max 50 changed platform files / 2000 diff lines per run.

## Known limitations
- Dry-run stubs do not invoke models; live mode depends on the OpenCode CLI + provider config.
- Float-money/coverage checks are heuristics until the platform's own toolchain lands (Part 2 sets test/lint/type commands in config).
- Merge in live mode is recorded, not auto-pushed; `--worktree` isolates implementation per adaptive-swarm pattern.
- Retrieval is keyword-based (no embeddings service); adequate for a single-repo factory.
- `platform/` is intentionally empty at Step 1 (only `.gitkeep`).
