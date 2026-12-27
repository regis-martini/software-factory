#!/usr/bin/env python3
"""Software Factory runner.

Orchestration choice (see docs/FACTORY.md): Skillflow-style deterministic YAML DAG
(factory/pipeline.yaml) executed by this stdlib-only runner, invoking OpenCode
agents per stage in --live mode, or deterministic stub agents in --dry-run mode.
Supports pause/resume at human gates, automatic retry on quality-gate failure,
budget hard-stop, ambiguity stop, worktree isolation flag, and hash-chained trail.

Exit codes: 0 completed/merged · 1 failed · 2 usage/config · 3 paused at human
gate (resume with --resume) · 4 rejected by human.
"""
from __future__ import annotations
import argparse, hashlib, json, os, re, shutil, subprocess, sys, time, uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from miniyaml import parse as yaml_parse          # noqa: E402
from trail import append_record, query as trail_query  # noqa: E402
from tools.retrieve import retrieve, git_sha       # noqa: E402

STAGES = ["intake", "analysis", "design", "plan", "implementation",
          "verification", "review", "human_gate", "merge"]
AMBIG_MARKERS = ["tbd", "todo:", "???", "to be decided", "maybe", "somehow",
                 "as appropriate", "etc.", "and so on", "unspecified", "??"]
ARCH_MARKERS = ["architecture", "new service", "database schema", "data model",
                "api contract", "refactor", "migration", "new module"]

def load_yaml(p: Path):
    return yaml_parse(p.read_text(encoding="utf-8")) if p.exists() else {}

def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9-]+", "-", s.lower()).strip("-")[:40] or "run"

def now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

FALLBACK_MODEL = "ollama/qwen3:8b"

def _agent_models(cfg, agent: str, environ=None):
    """Ordered model list for an agent invocation (mixed-model strategy).

    Precedence: models.per_agent[agent] (config) > FACTORY_MODEL env >
    models.default. The local Ollama model is appended as an automatic
    fallback whenever the primary differs (fast cloud models can reject
    long tool loops, e.g. provider tool_choice limits). If nothing is
    configured, returns [None] = agent frontmatter default, with no fallback.
    """
    environ = os.environ if environ is None else environ
    models_cfg = (cfg or {}).get("models", {}) or {}
    primary = ((models_cfg.get("per_agent") or {}).get(agent)
               or environ.get("FACTORY_MODEL")
               or models_cfg.get("default") or None)
    if not primary:
        return [None]
    seq = [primary]
    if FALLBACK_MODEL not in seq:
        seq.append(FALLBACK_MODEL)
    return seq

class Run:
    def __init__(self, run_id: str, mode: str, cfg: dict, pipeline: dict,
                 risk: str = "normal", worktree: bool = False):
        self.run_id, self.mode, self.cfg, self.pipeline = run_id, mode, cfg, pipeline
        self.risk, self.worktree_flag = risk, worktree
        self.dir = ROOT / "trail" / "runs" / run_id
        self.dir.mkdir(parents=True, exist_ok=True)
        self.state_path = self.dir / "state.json"
        self.state = {"run_id": run_id, "mode": mode, "status": "running",
                      "stage_index": 0, "retries": 0, "cost_usd": 0.0, "tokens": 0,
                      "started_at": now(), "risk": risk, "history": []}

    def save(self):
        self.state_path.write_text(json.dumps(self.state, indent=2))

    def audit(self, stage, agent, action, outputs="", gate_outcome="", rationale="", decision=None, actor=None):
        ctx = self.state.get("context_version", {})
        rec = {"run_id": self.run_id, "stage": stage, "agent": agent,
               "actor": actor or agent, "action": action, "inputs": self.state.get("spec_relative", ""),
               "outputs": outputs, "model": os.environ.get("FACTORY_MODEL", self.cfg.get("models", {}).get("default", "")) if agent != "human" else "human",
               "provider": (os.environ.get("FACTORY_MODEL", self.cfg.get("models", {}).get("default", "")).split("/")[0] or "opencode") if agent != "human" else "human",
               "tokens": 0, "cost_usd": 0.0, "timestamp": now(),
               "gate_outcome": gate_outcome, "context_version": ctx,
               "parent_session": self.state.get("parent_session", ""), "session": str(uuid.uuid4())}
        if rationale: rec["rationale"] = rationale
        append_record("audit", rec)
        if decision or stage in ("design", "human_gate"):
            append_record("decision", {**rec, "decision": decision or action,
                                       "rationale": rationale or gate_outcome})
        self.state["history"].append({"stage": stage, "agent": agent, "action": action,
                                      "gate_outcome": gate_outcome, "at": now()})
        self.save()

    def budget_exceeded(self) -> bool:
        b = self.cfg.get("budgets", {})
        return (self.state["cost_usd"] > float(b.get("max_cost_usd", 1e18))
                or self.state["tokens"] > int(b.get("max_tokens", 10**18)))

    def charge(self, stage_text: str):
        if self.mode != "live": return
        toks = max(1, len(stage_text) // 4)
        per1k = float(self.cfg.get("budgets", {}).get("est_cost_per_1k_tokens_usd", 0) or 0)
        self.state["tokens"] += toks
        self.state["cost_usd"] += toks / 1000.0 * per1k

    def call_agent(self, agent: str, prompt: str) -> str:
        """Live mode: invoke OpenCode CLI. Dry-run: deterministic stub (no model call)."""
        self.charge(prompt)
        if self.mode != "live":
            return f"[dry-run stub:{agent}] no model invoked.\n"
        exe = shutil.which("opencode")
        if not exe:
            raise RuntimeError("opencode CLI not found; use --dry-run or install OpenCode")
        models = _agent_models(self.cfg, agent)
        model = models[0]
        # cwd by role: analysis/planning agents work on main-repo artifacts (spec, trail/runs)
        # so they run from ROOT; implementation/review agents work in the isolated worktree.
        if agent in ("coder", "test-engineer", "reviewer") and self.state.get("worktree"):
            cwd = Path(self.state["worktree"])
        else:
            cwd = ROOT
        log_path = self.dir / f"agent-{agent}.log"
        env = dict(os.environ)
        if agent == "coder":
            # Worktrees may have no git identity; inject env so plain `git commit` works
            # (env-prefixed shell commands would not match the coder's allowlist patterns).
            env.setdefault("GIT_AUTHOR_NAME", "Factory Bot")
            env.setdefault("GIT_AUTHOR_EMAIL", "factory@example.com")
            env.setdefault("GIT_COMMITTER_NAME", "Factory Bot")
            env.setdefault("GIT_COMMITTER_EMAIL", "factory@example.com")
        # Mixed-model strategy: fast primary (e.g. Muse) with automatic fallback to
        # the local Ollama model if the primary invocation fails (e.g. provider
        # tool_choice limits on long tool loops). Per-agent overrides in config pin
        # tool-heavy agents to the local model up front.
        for attempt_model in models:
            cmd = [exe, "run", "--agent", agent]
            if attempt_model: cmd += ["--model", attempt_model]
            cmd += [prompt]
            print(f"\n▶ agent '{agent}' ({attempt_model or 'agent default'}) starting in {cwd} … (streaming below; local models can take minutes on CPU)", flush=True)
            started = time.time()
            out_parts = []
            with log_path.open("a", encoding="utf-8") as log:
                log.write(f"\n# agent={agent} model={attempt_model} cwd={cwd} at={now()} prompt={prompt[:200]!r}\n"); log.flush()
                proc = subprocess.Popen(cmd, cwd=cwd, stdout=subprocess.PIPE, env=env,
                                        stderr=subprocess.STDOUT, text=True, bufsize=1)
                assert proc.stdout is not None
                for line in proc.stdout:
                    out_parts.append(line); log.write(line); log.flush()
                    sys.stdout.write(line); sys.stdout.flush()
                proc.wait(timeout=3600)
            elapsed = time.time() - started
            print(f"■ agent '{agent}' finished exit={proc.returncode} after {elapsed:.0f}s; log: {log_path}", flush=True)
            if proc.returncode == 0:
                return "".join(out_parts)
            if attempt_model != models[-1]:
                print(f"■ agent '{agent}' failed with {attempt_model}; retrying with fallback {models[-1]}", flush=True)
                continue
            raise RuntimeError(f"agent {agent} failed (exit {proc.returncode}); see {log_path}")
        raise RuntimeError(f"agent {agent} failed; see {log_path}")  # unreachable (models non-empty)

# ---------- stage helpers ----------
def extract(spec_text: str):
    acs = re.findall(r"\bAC-\d+\b[^\n]*", spec_text)
    if not acs:  # enumerate acceptance bullets / numbered criteria
        bullets = re.findall(r"^\s*(?:[-*]|\d+\.)\s+(.+)$", spec_text, re.M)
        crit = [b for b in bullets if any(k in b.lower() for k in
                ("must", "should", "shall", "accept", "return", "reject", "calculate", "charge", "refund"))]
        if len(crit) < 8:  # keyword filter starves most specs; fall back to all bullets (stub quality only)
            crit = bullets
        acs = [f"AC-{i+1}: {c.strip()}" for i, c in enumerate(crit[:25])]
    amb = []
    for line in spec_text.splitlines():
        low = line.lower()
        if any(m in low for m in AMBIG_MARKERS) or line.strip().endswith("?"):
            if line.strip(): amb.append(line.strip())
    if not acs:
        amb.append("No acceptance criteria found — spec must state testable acceptance criteria.")
    return acs, amb

def stage_intake(run: Run, spec_path: Path):
    text = spec_path.read_text(encoding="utf-8", errors="ignore")
    acs, amb = extract(text)
    (run.dir / "input" / spec_path.name).parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(spec_path, run.dir / "input" / spec_path.name)
    req = [f"# Requirements — {run.run_id}", f"\nSource: {spec_path}  Mode: {run.mode}", "\n## Acceptance criteria"]
    req += [f"- {a}" for a in acs] or ["- (none found)"]
    req += ["\n## Ambiguities / questions for human"]
    req += [f"- {a}" for a in amb] or ["- none"]
    (run.dir / "requirements.md").write_text("\n".join(req) + "\n")
    # acceptance evidence map stub (test-engineer fills in live mode; dry-run maps ACs to quality gate)
    amap = "\n".join(f"- {a.split(':')[0].strip()}: evidence = quality-gate.json + platform tests (live mode)" for a in acs)
    (run.dir / "acceptance-map.md").write_text(f"# Acceptance -> evidence\n{amap}\n")
    run.state["acceptance_criteria"] = [a.split(":")[0].strip() for a in acs]
    run.state["ambiguities"] = amb
    if run.mode == "live":
        # The stub above is only a safety net: in live mode the spec-analyst agent
        # must actually read the spec and write substantive requirements.
        req_before = hashlib.sha256((run.dir / "requirements.md").read_bytes()).hexdigest()
        run.call_agent("spec-analyst",
            f"Run {run.run_id}: FIRST read the spec file at {spec_path} with your read tool. "
            f"Then OVERWRITE {run.dir/'requirements.md'} with: numbered requirements (REQ-1..) covering ALL rules in the spec, "
            "testable acceptance criteria (AC-1..) covering accounts/products/quotes/policies/payments/NFRs, "
            "and a heading 'Ambiguities / questions for human' listing ONLY genuine ambiguities (e.g. how optional coverages are selected/priced, "
            "sum-insured API units, installment status/retry semantics) or '- none'. "
            "Money is integer cents; installment remainder cents go to the FIRST installment per spec. Reply one-paragraph summary.")
        if hashlib.sha256((run.dir / "requirements.md").read_bytes()).hexdigest() == req_before:
            raise RuntimeError("spec-analyst did not overwrite requirements.md (agent may have emitted tool-call text instead of using tools — check model tool-calling support)")
        new_text = (run.dir / "requirements.md").read_text(encoding="utf-8", errors="ignore")
        ids = list(dict.fromkeys(re.findall(r"\bAC-\d+\b", new_text)))
        if ids:
            run.state["acceptance_criteria"] = ids
            amap = "\n".join(f"- {i}: evidence = platform tests + quality-gate.json" for i in ids)
            (run.dir / "acceptance-map.md").write_text(f"# Acceptance -> evidence\n{amap}\n")
        m = re.search(r"Ambiguities[^\n]*(?:\n(.*))?(?=\n## |\Z)", new_text, re.S)
        amb_section = (m.group(1) or "") if m else ""
        amb2 = [ln.strip("- ").strip() for ln in amb_section.splitlines() if ln.strip() and ln.strip() not in ("- none", "none")]
        if not ids:
            amb2.append("Live spec-analyst produced no acceptance criteria — human must review requirements.md.")
        elif len(ids) < 5:
            amb2.append(f"Live spec-analyst produced only {len(ids)} acceptance criterion(a) ({', '.join(ids)}) — human must confirm coverage before design.")
        if m is None:
            amb2.append("Live spec-analyst output has no 'Ambiguities' section — human must confirm nothing is ambiguous.")
        run.state["ambiguities"] = amb2
        acs, amb = ids, amb2
    run.audit("intake", "spec-analyst", "extracted requirements", "requirements.md",
              gate_outcome="blocked" if amb else "pass",
              rationale=f"{len(acs)} acceptance criteria; {len(amb)} ambiguities")

def stage_analysis(run: Run):
    amb = run.state.get("ambiguities", [])
    txt = (f"# Analysis — {run.run_id}\n\n## Ambiguities\n" +
           ("\n".join(f"- {a}" for a in amb) or "- none") +
           "\n\n## Domain constraints (from DOMAIN.md)\n- Money integer cents, half-up rounding.\n"
           "- Synthetic data only; every change attributable in trail.\n"
           "- No float money anywhere in platform/.\n")
    (run.dir / "analysis.md").write_text(txt)
    run.audit("analysis", "spec-analyst", "wrote analysis", "analysis.md",
              gate_outcome="blocked" if amb else "pass")

def stage_design(run: Run):
    mocked_handlers = ["accounts", "products", "quotes", "policies", "payments"]
    runs = "Spec mentions domain areas: " + ", ".join(h for h in mocked_handlers if h in (run.dir / "requirements.md").read_text().lower()) + ".\n"
    (run.dir / "design.md").write_text(
        f"# Design — {run.run_id}\n\n{runs}\n## Architecture\nSee plan; platform/ generated in implementation stage.\n"
        "## Decisions (ADR-style)\n- ADR-1: integer-cent money, half-up rounding, installment remainder cents added to the first installment (Part 2 spec).\n"
        "- ADR-2: mocked payment provider behind an interface; audit record per payment/policy change.\n")
    if run.mode == "live":
        spec_path = run.state.get("spec_relative", "")
        design_before = hashlib.sha256((run.dir / "design.md").read_bytes()).hexdigest()
        run.call_agent("designer",
            f"Run {run.run_id}: FIRST read {(run.dir/'requirements.md')} and the spec at {spec_path} with your read tool. "
            f"Then OVERWRITE {run.dir/'design.md'} with a concrete design: stack choice (Go OR TypeScript/NestJS) WITH rationale, "
            "architecture/modules, data model, API contract (endpoints, request/response incl. money units in cents), "
            "premium/installment calculation rules, mocked payment provider design, audit trail design, ADR-style decisions with trade-offs, "
            "and open questions. Reply one-paragraph summary.")
        if hashlib.sha256((run.dir / "design.md").read_bytes()).hexdigest() == design_before:
            raise RuntimeError("designer did not overwrite design.md (stub unchanged; agent may have emitted tool-call text instead of using tools — check model tool-calling support). Refusing to present stub design at human gate.")
    req_text = (run.dir / "requirements.md").read_text().lower()
    plat = Path(run.state["worktree"]) / "platform" if run.state.get("worktree") else ROOT / "platform"
    greenfield = not (plat.exists() and any(p.is_file() and p.name != ".gitkeep" for p in plat.rglob("*")))
    design_text = (run.dir / "design.md").read_text(errors="ignore").lower()
    open_q = re.search(r"open questions?(?:\n(.*))?(?=\n# |\Z)", design_text, re.S)
    has_open_questions = bool(open_q and any(ln.strip() for ln in (open_q.group(1) or "").splitlines()
                                             if ln.strip() and ln.strip() not in ("- none", "none")))
    # Design gate is mandatory for greenfield builds (architecture-defining), high-risk work,
    # keyword/architecture signals, or a designer-flagged open question. Low-risk changes on an
    # existing codebase may skip it.
    arch = (greenfield or has_open_questions or run.risk == "high"
            or any(m in req_text for m in ARCH_MARKERS) or any(m in design_text for m in ARCH_MARKERS))
    run.state["architectural"] = arch
    run.state["design_gate_reason"] = ("greenfield" if greenfield else "open_questions" if has_open_questions
                                       else "risk_or_architecture" if arch else "skipped_low_risk")
    run.audit("design", "designer", "wrote design", "design.md",
              decision="design_proposed", rationale="architectural" if arch else "standard")

def stage_plan(run: Run):
    acs = run.state.get("acceptance_criteria", [])
    tasks = [{"id": f"T-{i+1}", "title": f"Implement {a}", "depends_on": [],
              "acceptance_criteria": [a], "files": ["platform/"]} for i, a in enumerate(acs)]
    (run.dir / "tasks.json").write_text(json.dumps(tasks, indent=2))
    (run.dir / "plan.md").write_text("# Plan\n" + "\n".join(f"- {t['id']}: {t['title']}" for t in tasks) + "\n")
    (run.dir / "allowlist.txt").write_text("platform/\n")
    if run.mode == "live":
        plan_before = hashlib.sha256((run.dir / "plan.md").read_bytes()).hexdigest()
        run.call_agent("planner",
            f"Run {run.run_id}: FIRST read {(run.dir/'design.md')} and {(run.dir/'requirements.md')} with your read tool. "
            f"Then OVERWRITE {run.dir/'plan.md'} with ordered atomic tasks (testable outcome per task, dependencies, AC ids covered) "
            f"and WRITE {run.dir/'tasks.json'} as a JSON array of objects with keys id,title,depends_on,acceptance_criteria,files. "
            "Cover scaffolding, config loading, accounts, quotes/premium math, policies, installments, mocked payments, audit, OpenAPI, one-command start, tests. "
            "Reply one-paragraph summary.")
        if hashlib.sha256((run.dir / "plan.md").read_bytes()).hexdigest() == plan_before:
            raise RuntimeError("planner did not overwrite plan.md (stub unchanged; agent may have emitted tool-call text instead of using tools)")
        try:
            parsed = json.loads((run.dir / "tasks.json").read_text())
            if isinstance(parsed, list) and parsed:
                files = sorted({f for t in parsed for f in (t.get("files") or ["platform/"])})
                (run.dir / "allowlist.txt").write_text("\n".join(files) + "\n")
        except Exception:
            pass  # keep stub plan; coder still gets design+requirements paths and must flag gaps
    run.audit("plan", "planner", "wrote plan", "plan.md,tasks.json")

def _stage_inputs(run: Run) -> Path:
    """Copy run artifacts into the agent workspace (.factory/<run-id>/) so worktree-cwd
    agents can read them without external_directory access to the main repo."""
    base = Path(run.state["worktree"]) if run.state.get("worktree") else ROOT
    stage_dir = base / ".factory" / run.run_id
    stage_dir.mkdir(parents=True, exist_ok=True)
    for name in ("requirements.md", "design.md", "plan.md", "tasks.json", "analysis.md"):
        src = run.dir / name
        if src.exists():
            shutil.copyfile(src, stage_dir / name)
    spec_rel = run.state.get("spec_relative", "")
    if spec_rel and (ROOT / spec_rel).exists():
        shutil.copyfile(ROOT / spec_rel, stage_dir / "spec.md")
    return stage_dir

def _plan_tasks(run: Run):
    """Tasks from tasks.json if the planner really wrote it (non-stub titles), else parsed
    from plan.md section/numbered headings, else a single whole-plan task."""
    tj = run.dir / "tasks.json"
    if tj.exists():
        try:
            parsed = json.loads(tj.read_text())
            if isinstance(parsed, list) and parsed and not all(re.fullmatch(r"Implement AC-\d+", str(t.get("title", ""))) for t in parsed if isinstance(t, dict)):
                return parsed
        except Exception:
            pass
    plan = (run.dir / "plan.md").read_text(errors="ignore") if (run.dir / "plan.md").exists() else ""
    plan = plan.replace("\\n", "\n")  # planner sometimes writes literal \n escapes instead of newlines
    tasks, section = [], ""
    for ln in plan.splitlines():
        m = re.match(r"^##\s+(.+)$", ln)
        if m:
            section = m.group(1).strip(); continue
        m = re.match(r"^\d+\.\s+(.+)$", ln)
        if m:
            tasks.append({"id": f"T-{len(tasks)+1}", "title": (f"{section}: " if section else "") + m.group(1).strip(),
                          "depends_on": [], "acceptance_criteria": [], "files": ["platform/"]})
    return tasks[:15] or [{"id": "T-1", "title": "Implement the plan in plan.md", "depends_on": [], "acceptance_criteria": [], "files": ["platform/"]}]

def _platform_snapshot(plat: Path):
    if not plat.exists():
        return {}
    return {str(p.relative_to(plat)): hashlib.sha256(p.read_bytes()).hexdigest()[:12]
            for p in plat.rglob("*") if p.is_file() and p.name != ".gitkeep"}

def _committed_task_ids(repo: Path, run_id: str = ""):
    """Task ids (T-n) already committed BY THIS RUN on the worktree branch, parsed
    from commit subjects like 'T-6: Mocked Payment Provider (<run-id>)'. Lets a
    resumed run skip finished tasks instead of re-invoking the coder for them.
    Scoped to subjects carrying this run's id: a fresh run's branch is based on a
    main that may already contain earlier runs' T-n commits — counting those would
    skip every task and complete vacuously (IP-101 run 20261226-152837 bug).
    Guarded by a .git check: without one in `repo` itself, git would walk up
    to a parent repo and report that repo's tasks (wrong skip)."""
    if not (repo / ".git").exists():
        return set()
    try:
        out = subprocess.run(["git", "-C", str(repo), "log", "--format=%s"], capture_output=True, text=True, timeout=30)
    except Exception:
        return set()
    ids = set()
    for ln in out.stdout.splitlines():
        # 'T-6: ...' (runner auto-commit / plan-parsed tasks) or '6: ...'
        # (coder commits for tasks.json numeric ids). Both forms map to both
        # id spellings so either task source matches.
        m = re.match(r"^(?:T-)?(\d+)[:\s]", ln.strip())
        if m and (not run_id or f"({run_id})" in ln):
            ids.add(m.group(1)); ids.add(f"T-{m.group(1)}")
    return ids

def _autocommit_task(repo: Path, plat: Path, task, run_id: str):
    """Runner-side commit safety net: the coder sometimes writes files but its
    turn ends (truncation/timeout) before git commit. If platform/ has uncommitted
    changes after the snapshot check passed, commit them deterministically.
    No-op outside a git worktree (e.g. unit tests with a fake worktree)."""
    if not (repo / ".git").exists():
        return
    try:
        st = subprocess.run(["git", "-C", str(repo), "status", "--porcelain", "--", "platform"],
                            capture_output=True, text=True, timeout=30)
        if st.returncode != 0 or not st.stdout.strip():
            return
        env = dict(os.environ, GIT_AUTHOR_NAME="Factory Bot", GIT_AUTHOR_EMAIL="factory@example.com",
                   GIT_COMMITTER_NAME="Factory Bot", GIT_COMMITTER_EMAIL="factory@example.com")
        subprocess.run(["git", "-C", str(repo), "add", "platform"], capture_output=True, timeout=60, env=env)
        msg = f"{task.get('id')}: {task.get('title')} ({run_id})"
        r = subprocess.run(["git", "-C", str(repo), "commit", "-m", msg], capture_output=True, text=True, timeout=60, env=env)
        print(f"implementation: auto-commit for {task.get('id')} -> exit {r.returncode}", flush=True)
    except Exception as e:
        print(f"implementation: auto-commit for {task.get('id')} skipped ({e})", flush=True)

def stage_implementation(run: Run):
    if run.mode == "live":
        sd = _stage_inputs(run)
        rel = f".factory/{run.run_id}"
        plat = Path(run.state["worktree"]) / "platform" if run.state.get("worktree") else ROOT / "platform"
        tasks = _plan_tasks(run)
        print(f"implementation: {len(tasks)} task(s); invoking coder per task", flush=True)
        # Local (non-global) git identity in the worktree/repo so commits never prompt/fail.
        try:
            ident = subprocess.run(["git", "-C", str(plat.parent), "config", "user.email"],
                                   capture_output=True, text=True, timeout=15)
            if ident.returncode != 0 or not ident.stdout.strip():
                for k, v in (("user.name", "Factory Bot"), ("user.email", "factory@example.com")):
                    subprocess.run(["git", "-C", str(plat.parent), "config", k, v], capture_output=True, timeout=15)
        except Exception:
            pass
        done_ids = _committed_task_ids(plat.parent, run.run_id) if run.state.get("worktree") else set()
        for task in tasks:
            if str(task.get("id")) in done_ids:  # tasks.json ids may be ints (1) vs strings ("T-1")
                print(f"implementation: skipping {task.get('id')} (already committed in worktree)", flush=True)
                continue
            before = _platform_snapshot(plat)
            for attempt in (1, 2):
                retry_note = (" This is a RETRY: the previous attempt created no files. Your FIRST action must be a write tool call creating a file under platform/."
                              if attempt == 2 else "")
                run.call_agent("coder", f"Run {run.run_id}: read {rel}/plan.md and {rel}/requirements.md with your read tool (read {rel}/spec.md or {rel}/design.md only if needed for this task). "
                                        f"Then implement ONLY task {task.get('id')}: {task.get('title')} (acceptance criteria: {task.get('acceptance_criteria')}). "
                                        "CRITICAL: your chat text is NOT implementation. You MUST use your write/edit tools to create the actual files under platform/ "
                                        "for THIS task, then commit with plain `git add platform` and `git commit` (git identity is already configured — do not run git config). "
                                        "Do not output code blocks as your answer and do not end your turn until the files exist on disk. "
                                        "Do NOT create files with shell heredocs/redirection/cat/echo/mkdir/touch — your first tool call must be a write tool call creating a file under platform/. "
                                        "Use shell ONLY for git add/commit after the files exist on disk. "
                                        "Keep EVERY write small (under ~250 lines): one huge tool call gets truncated and silently discarded — split large files/specs into several smaller files or write in sequential parts. "
                                        "Money math MUST be integer arithmetic on cents — never parseFloat, toFixed, or float division for money; half-up(numerator/denominator) = floor((2*numerator + denominator) / (2*denominator)) using integers. "
                                        f"Reply with a one-paragraph summary listing the files you created.{retry_note}")
                if _platform_snapshot(plat) != before:
                    break
            else:
                raise RuntimeError(f"coder produced NO file changes for task {task.get('id')} ({task.get('title')}) under {plat} after 2 attempts — agent replied with text instead of using write/edit tools. See agent-coder.log")
            _autocommit_task(plat.parent, plat, task, run.run_id)
        run.call_agent("test-engineer", f"Run {run.run_id}: FIRST read {rel}/requirements.md with your read tool. "
                                        f"Write tests for every acceptance criterion ONLY under platform/test/ (never create files at the platform/ root — allowlist violations fail verification), and update {rel}/acceptance-map.md mapping each AC-n to test evidence.")
        staged_map = sd / "acceptance-map.md"
        if staged_map.exists():
            shutil.copyfile(staged_map, run.dir / "acceptance-map.md")
    else:
        (run.dir / "implementation-notes.md").write_text(
            "# Implementation (dry-run)\nNo platform/ changes were made. In --live mode coder+test-engineer run here.\n")
    run.audit("implementation", "coder", "implemented tasks" if run.mode == "live" else "dry-run placeholder",
              "platform/" if run.mode == "live" else "implementation-notes.md")

def stage_verification(run: Run) -> bool:
    gate_root = Path(run.state["worktree"]) if run.state.get("worktree") else ROOT
    r = subprocess.run([sys.executable, str(ROOT / "factory" / "quality_gates.py"),
                        "--run-dir", str(run.dir), "--root", str(gate_root)],
                       capture_output=True, text=True, timeout=1200)
    ok = r.returncode == 0
    run.audit("verification", "quality-gatekeeper", "ran quality gates",
              "quality-gate.json", gate_outcome="pass" if ok else "fail",
              rationale=(r.stdout + r.stderr)[-500:])
    if not ok:
        (run.dir / "verification-failure.md").write_text(
            "# Verification failure (injected into retry context)\n```\n" + (r.stdout + r.stderr)[-4000:] + "\n```\n")
    return ok

def stage_review(run: Run) -> bool:
    if run.mode == "live":
        sd = _stage_inputs(run)
        rel = f".factory/{run.run_id}"
        out = run.call_agent("reviewer", f"Review run {run.run_id}: read {rel}/requirements.md and {rel}/design.md, inspect the diff (git diff HEAD) in your working directory, "
                                         "and reply with your full structured findings report (severity-ordered). Do not edit files; the runner saves your reply as review.md.")
        # Reviewer is read-only (edit denied): persist its reply ourselves if it didn't write the file.
        if not (run.dir / "review.md").exists() or "dry-run stub" in (run.dir / "review.md").read_text(errors="ignore"):
            (run.dir / "review.md").write_text(out or "# Review\n(empty reviewer output)\n")
    else:
        (run.dir / "review.md").write_text("# Review (dry-run stub)\nNo findings (dry-run). Live mode invokes reviewer subagent.\n")
    text = (run.dir / "review.md").read_text(errors="ignore")
    high = bool(re.search(r"(?im)^.*\bhigh\b.*finding|severity:\s*high", text)) and "no findings" not in text.lower()
    run.audit("review", "reviewer", "reviewed diff", "review.md",
              gate_outcome="fail" if high else "pass")
    return not high

def triage(run: Run, why: str):
    (run.dir / "triage.md").write_text(f"# Failure triage — {run.run_id}\n\nReason: {why}\n\n"
        "Classification: see pipeline failure_policies. Recovery: halt_for_human (retries exhausted / gate escalation).\n"
        "Question for human: approve a new approach, supply missing information, or abort this run?\n")
    run.audit("failure_triage", "failure-triage", "triaged failure", "triage.md",
              gate_outcome="escalated", rationale=why)
    run.state["status"] = "awaiting_human"; run.state["gate"] = "escalation"; run.save()

EDITABLE_AT_GATE = {"ambiguity": "requirements.md", "design": "design.md"}

def gate_packet(run: Run, gate: str):
    editable = EDITABLE_AT_GATE.get(gate)
    packet = [f"# Human gate packet — {run_id(run)} ({gate})", "",
              "## Decision needed", f"Gate: {gate}. Respond: approve | reject | request-changes",
              "- approve = my written answers/edits are accepted; proceed to the next stage (use this after answering questions).",
              "- reject = close this run (trail preserved).",
              "- request-changes = I edited artifacts and want the consuming stage re-run (ambiguity→design, design→plan, pre-merge→implementation).",
              ("File to edit before resuming: " + str(run.dir / editable) +
               (" — add your answers under 'Ambiguities / questions for human'." if gate == "ambiguity"
                else " — amend decisions/trade-offs directly.")) if editable else
              "File to edit before resuming: (none required — review evidence below, then approve/reject/request-changes)",
              "Resume with: ./factory-run run --resume <run-id> --human <decision> --human-id <you> [--live if the run is live]", "",
              "## Quality gate", (run.dir / "quality-gate.json").read_text()[:3000] if (run.dir / "quality-gate.json").exists() else "(not run yet)", "",
              "## Review", (run.dir / "review.md").read_text()[:3000] if (run.dir / "review.md").exists() else "(not run yet)", "",
              "## Diff (git status/diff-stat)", "```"]
    for cmd in (["git", "status", "--porcelain"], ["git", "diff", "--stat", "HEAD"]):
        try:
            packet.append(subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=30).stdout[:2000])
        except Exception as e:
            packet.append(f"(unavailable: {e})")
    packet.append("```\n## Trail (this run)")
    for r in trail_query(run_id=run.run_id)[-20:]:
        packet.append(f"- {r.get('timestamp')} {r.get('stage')} {r.get('actor')} {r.get('action')} [{r.get('gate_outcome')}]")
    (run.dir / "gate-packet.md").write_text("\n".join(packet) + "\n")
    run.state["status"] = "awaiting_human"; run.state["gate"] = gate; run.save()
    run.audit(gate, "human", "paused at human gate", "gate-packet.md", gate_outcome="awaiting_human",
              rationale=f"evidence in gate-packet.md; resume with --resume {run.run_id}")

def run_id(run: Run) -> str: return run.run_id

def pause_code(run: Run, gate: str) -> int:
    gate_packet(run, gate)
    print(f"PAUSED at human gate ({gate}). Run: {run.run_id}")
    print(f"Evidence: {run.dir}/gate-packet.md")
    editable = EDITABLE_AT_GATE.get(gate)
    if editable:
        hint = ("add your answers under 'Ambiguities / questions for human'" if gate == "ambiguity"
                else "amend decisions/trade-offs directly")
        print(f"✏️  EDIT BEFORE RESUMING: {run.dir / editable}  ({hint})")
    else:
        print("✏️  EDIT BEFORE RESUMING: (no file edit required — review the evidence, then decide)")
    if gate == "ambiguity":
        print("Question(s) for human:\n" + "\n".join(f"- {a}" for a in run.state.get("ambiguities", [])))
    print(f"Resume: ./factory-run run --resume {run.run_id} --human approve|reject|request-changes --human-id <you> [--live if the run is live]")
    return 3

def execute(run: Run, spec_path: Path | None, start: int = 0) -> int:
    max_retries = int(run.cfg.get("retry", {}).get("max_retries", 3))
    i = start
    while i < len(STAGES):
        stage = STAGES[i]
        print(f"\n══ stage {i+1}/{len(STAGES)}: {stage} (run {run.run_id}, retries={run.state['retries']}) ══", flush=True)
        run.state["stage_index"] = i; run.save()
        if run.budget_exceeded():
            run.state["status"] = "budget_exceeded"; run.save()
            run.audit(stage, "traceability-recorder", "budget hard stop", "", gate_outcome="fail",
                      rationale=f"cost={run.state['cost_usd']} tokens={run.state['tokens']}")
            print(f"BUDGET EXCEEDED — hard stop. Run: {run.run_id}", file=sys.stderr)
            return 1
        try:
            if stage == "intake":
                if spec_path is None: raise RuntimeError("no spec loaded")
                stage_intake(run, spec_path)
            elif stage == "analysis":
                stage_analysis(run)
                if run.state.get("ambiguities"):
                    return pause_code(run, "ambiguity")
            elif stage == "design":
                stage_design(run)
                if run.state.get("architectural"):
                    return pause_code(run, "design")
            elif stage == "plan":
                stage_plan(run)
            elif stage == "implementation":
                stage_implementation(run)
            elif stage == "verification":
                if not stage_verification(run):
                    if run.state["retries"] < max_retries:
                        run.state["retries"] += 1
                        run.audit(stage, "failure-triage", f"quality gate failed; retry {run.state['retries']}/{max_retries}",
                                  "verification-failure.md", gate_outcome="retry")
                        i = STAGES.index("implementation"); continue
                    triage(run, "verification failed after max retries")
                    print(f"ESCALATED to human after {max_retries} retries. See {run.dir}/triage.md")
                    print(f"Resume after fixing/answering: ./factory-run run --resume {run.run_id} --human request-changes --human-id <you>")
                    return 3
            elif stage == "review":
                if not stage_review(run):
                    if run.state["retries"] < max_retries:
                        run.state["retries"] += 1; i = STAGES.index("implementation"); continue
                    triage(run, "review high-severity findings after max retries"); return 3
            elif stage == "human_gate":
                return pause_code(run, "pre_merge")
            elif stage == "merge":
                note = "merged (dry-run simulated; no branch touched)" if run.mode != "live" else "merge recorded; use git to merge the run branch"
                (run.dir / "merge.md").write_text(f"# Merge\n{note}\n")
                run.audit("merge", "traceability-recorder", "finalised run", "merge.md",
                          gate_outcome="merged", decision="merged")
                run.state["status"] = "completed"; run.save()
                print(f"COMPLETED run {run.run_id}. Artifacts: {run.dir}")
                return 0
        except Exception as e:
            run.audit(stage, "failure-triage", f"stage error: {e}", "", gate_outcome="fail", rationale=str(e))
            triage(run, f"{stage} error: {e}")
            print(f"FAILED at {stage}: {e}\nSee {run.dir}/triage.md", file=sys.stderr)
            return 1
        i += 1
    return 0

def setup_worktree(run_id: str):
    dest = ROOT / "trail" / "runs" / run_id / "worktree"
    if dest.exists(): return dest
    r = subprocess.run(["git", "worktree", "add", str(dest), "-b", f"factory/{run_id}", "HEAD"],
                       cwd=ROOT, capture_output=True, text=True, timeout=120)
    if r.returncode != 0:
        print(f"warning: worktree creation failed: {r.stderr.strip()}", file=sys.stderr)
    return dest

def main(argv=None):
    p = argparse.ArgumentParser(prog="factory", description="Software Factory runner")
    p.add_argument("command", nargs="?", default="run", choices=["run"])
    p.add_argument("--spec"); p.add_argument("--ticket")
    p.add_argument("--dry-run", action="store_true", help="stub agents, no model calls (default)")
    p.add_argument("--live", action="store_true", help="invoke OpenCode agents per stage")
    p.add_argument("--resume", help="run-id to resume at its human gate")
    p.add_argument("--human", choices=["approve", "reject", "request-changes"])
    p.add_argument("--human-id", default=os.environ.get("FACTORY_HUMAN_ID", "human"))
    p.add_argument("--risk", choices=["normal", "high"], default="normal")
    p.add_argument("--worktree", action="store_true", help="isolate implementation in a git worktree")
    p.add_argument("--run-id", help="explicit run-id for a new run")
    a = p.parse_args(argv)

    cfg = load_yaml(ROOT / "factory" / "config" / "factory.yaml")
    pipeline = load_yaml(ROOT / "factory" / "pipeline.yaml")
    mode = "live" if a.live else "dry-run"

    if a.resume:
        run_dir = ROOT / "trail" / "runs" / a.resume
        if not (run_dir / "state.json").exists():
            print(f"no such run: {a.resume}", file=sys.stderr); return 2
        if not a.human:
            print("resuming requires --human approve|reject|request-changes", file=sys.stderr); return 2
        run = Run.__new__(Run)
        run.run_id, run.mode, run.cfg, run.pipeline = a.resume, mode, cfg, pipeline
        run.risk, run.worktree_flag, run.dir = "normal", False, run_dir
        run.state_path = run_dir / "state.json"
        run.state = json.loads(run.state_path.read_text())
        if a.live: run.mode = "live"
        gate = run.state.get("gate", "pre_merge")
        # Humans may edit run artifacts (requirements.md / design.md / spec) while paused.
        # Hash them at resume time so the exact versions approved are traceable in the trail.
        edited_hashes = {}
        for name in ("requirements.md", "design.md", "analysis.md"):
            p = run_dir / name
            if p.exists():
                edited_hashes[name] = hashlib.sha256(p.read_bytes()).hexdigest()[:16]
        spec_rel0 = run.state.get("spec_relative", "")
        if spec_rel0 and (ROOT / spec_rel0).exists():
            edited_hashes[spec_rel0] = hashlib.sha256((ROOT / spec_rel0).read_bytes()).hexdigest()[:16]
        snap = run_dir / f"approved-{gate}"
        snap.mkdir(exist_ok=True)
        for name in ("requirements.md", "design.md", "analysis.md"):
            if (run_dir / name).exists():
                shutil.copyfile(run_dir / name, snap / name)
        run.audit(gate, "human", f"human decision: {a.human}", "human-decision.json",
                  gate_outcome=a.human, decision=a.human, actor=a.human_id,
                  rationale=f"human {a.human_id} at {gate} gate; approved artifact sha256[:16]={edited_hashes}")
        (run_dir / "human-decision.json").write_text(json.dumps(
            {"gate": gate, "decision": a.human, "human": a.human_id, "at": now(),
             "approved_artifact_hashes": edited_hashes}, indent=2))
        if a.human == "reject":
            run.state["status"] = "rejected"; run.save()
            print(f"REJECTED by {a.human_id}. Run {a.resume} closed. Trail preserved in {run_dir}")
            return 4
        if a.human == "request-changes":
            if gate == "escalation":
                # A human intervening at escalation resets the automatic loop budget;
                # otherwise exhausted retries permanently brick a resumable run.
                run.state["retries"] = 0
            if run.state.get("retries", 0) >= int(cfg.get("retry", {}).get("max_retries", 3)):
                triage(run, "human requested changes but retries exhausted"); return 3
            run.state["retries"] = run.state.get("retries", 0) + 1
            run.state["status"] = "running"; run.save()
            spec_rel = run.state.get("spec_relative", "")
            spec_path = (ROOT / spec_rel) if spec_rel else None
            # Route back to the stage that consumes the human's edits (never re-run the
            # producing agent, which would overwrite them):
            #   ambiguity edits (requirements.md) -> designer reads them next
            #   design edits (design.md)          -> planner reads them next
            #   pre-merge/escalation              -> implementation loop
            start = {"pre_merge": "implementation", "escalation": "implementation",
                     "ambiguity": "design", "design": "plan"}.get(gate, "implementation")
            return execute(run, spec_path, start=STAGES.index(start))
        # approve
        run.state["status"] = "running"; run.save()
        spec_rel = run.state.get("spec_relative", "")
        spec_path = (ROOT / spec_rel) if spec_rel else None
        if gate == "ambiguity":
            print("Ambiguity approved by human: proceeding with documented assumptions in analysis.md", file=sys.stderr)
            run.audit("analysis", "human", "ambiguity accepted by human", "analysis.md",
                      gate_outcome="approve", actor=a.human_id)
            return execute(run, spec_path, start=STAGES.index("design"))
        if gate == "design":
            return execute(run, spec_path, start=STAGES.index("plan"))
        if gate == "escalation":
            return execute(run, spec_path, start=STAGES.index("implementation"))
        return execute(run, spec_path, start=STAGES.index("merge"))

    spec = a.spec or a.ticket
    if not spec:
        p.print_usage(sys.stderr); print("error: --spec <path> or --ticket <path> required", file=sys.stderr); return 2
    spec_path = Path(spec)
    if not spec_path.is_absolute(): spec_path = (Path.cwd() / spec_path).resolve()
    if not spec_path.exists():
        print(f"spec not found: {spec_path}", file=sys.stderr); return 2

    run_id = a.run_id or f"{time.strftime('%Y%m%d-%H%M%S')}-{slug(spec_path.stem)}-{uuid.uuid4().hex[:6]}"
    run = Run(run_id, mode, cfg, pipeline, risk=a.risk, worktree=a.worktree)
    try:
        run.state["spec_relative"] = str(spec_path.relative_to(ROOT))
    except ValueError:
        run.state["spec_relative"] = str(spec_path)
    ctx_limit = int(cfg.get("context", {}).get("retrieve_limit", 8))
    snapshot = retrieve(spec_path.read_text(errors="ignore")[:2000], ROOT, ctx_limit)
    (run.dir / "context.json").write_text(json.dumps(snapshot, indent=2))
    run.state["context_version"] = {"git_sha": git_sha(ROOT), "retrieved": sorted(snapshot["context_version"]["docs"]),
                                    "retrieved_hashes": snapshot["context_version"]["docs"]}
    run.state["parent_session"] = os.environ.get("OPENCODE_SESSION_ID", "")
    run.save()
    run.audit("intake", "traceability-recorder", "run created; context snapshot taken", "context.json",
              rationale=f"git_sha={run.state['context_version']['git_sha']}")
    if a.worktree:
        wt = setup_worktree(run_id)
        run.state["worktree"] = str(wt); run.save()
    print(f"Run {run_id} ({mode}) — stages: {' -> '.join(STAGES)}")
    if mode == "live":
        _preflight_warn()
    return execute(run, spec_path, start=0)

def _preflight_warn():
    """Warn (never block) about slow local-inference setups detected via Ollama /api/ps."""
    try:
        import urllib.request
        with urllib.request.urlopen("http://127.0.0.1:11434/api/ps", timeout=3) as r:
            models = json.loads(r.read()).get("models", [])
        for m in models:
            ctx = m.get("context_length", 0)
            if ctx and ctx < 8192:
                print(f"⚠ Ollama model {m.get('name')} context_length={ctx} (<8192): raise with OLLAMA_CONTEXT_LENGTH on the ollama server. "
                      "Agent prompts/tool calls may be truncated or slow.", flush=True)
            if m.get("size_vram", 1) == 0:
                print(f"⚠ Ollama model {m.get('name')} is CPU-only (size_vram=0): expect minutes per agent call. "
                      "Check GPU/ROCm/CUDA offload if available.", flush=True)
    except Exception:
        pass  # not Ollama / unreachable: agent call itself will surface any error

if __name__ == "__main__":
    raise SystemExit(main())
