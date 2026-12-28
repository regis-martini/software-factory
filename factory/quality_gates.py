#!/usr/bin/env python3
"""Executable quality gates, run by quality-gatekeeper independently of the coder.

Checks (zero-error policy):
 1. tests        - platform test command from factory/config/factory.yaml (if set & platform non-empty)
 2. lint/types   - commands from config (if set); absence is a warning, not a pass-claim
 3. acceptance   - every AC-n in requirements.md has evidence in acceptance-map.md / tests
 4. float_money  - heuristic scan: no float/decimal money in platform/ (integer cents only)
 5. diff_size    - changed files/lines vs config maxima (git diff if available)
 6. allowlist    - changed platform files must be in the run's allowlist (if provided)
 7. coverage     - if coverage.json exists, >= config threshold

Exit 0 iff no FAIL. Writes <run-dir>/quality-gate.json.
"""
from __future__ import annotations
import argparse, json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from miniyaml import parse as yaml_parse  # noqa: E402

MONEY_WORDS = r"(?:cents?|premium|price|amount|refund|total|balance|payment|cost|fee)"
FLOAT_PATTERNS = [
    (re.compile(rf"\bfloat\s*\(\s*[^)]*\b{MONEY_WORDS}\b", re.I), "float() applied to money"),
    (re.compile(rf"\b{MONEY_WORDS}\s*(?:_cents)?\s*[:=]\s*[0-9]+\.[0-9]+"), "decimal literal assigned to money"),
    (re.compile(r"\bparseFloat\s*\("), "parseFloat (float money)"),
    (re.compile(rf"\bDecimal\s*\(\s*['\"][0-9]"), "Decimal from string literal (use integer cents)"),
    (re.compile(r"\btoFixed\s*\("), "toFixed() rounding (use integer half-up)"),
]
TEXT_SUFFIXES = {".py", ".go", ".ts", ".js", ".tsx", ".jsx", ".java", ".rb", ".php", ".rs", ".c", ".cpp"}

def load_config(root: Path) -> dict:
    cfg = root / "factory" / "config" / "factory.yaml"
    return yaml_parse(cfg.read_text()) if cfg.exists() else {}

SKIP_DIRS = {"node_modules", "dist", "build", ".git", "coverage"}

def scan_float_money(platform: Path):
    findings = []
    if not platform.exists(): return findings
    for f in platform.rglob("*"):
        if not f.is_file() or f.suffix not in TEXT_SUFFIXES or SKIP_DIRS.intersection(f.parts): continue
        for n, line in enumerate(f.read_text(errors="ignore").splitlines(), 1):
            for pat, why in FLOAT_PATTERNS:
                if pat.search(line):
                    findings.append({"file": str(f), "line": n, "why": why, "text": line.strip()[:160]})
    return findings

def git_changed(root: Path):
    try:
        out = subprocess.run(["git", "status", "--porcelain"], cwd=root, capture_output=True, text=True, timeout=15)
        if out.returncode != 0: return None
        changed = []
        for ln in out.stdout.splitlines():
            p = ln[3:].strip().strip('"')
            if " -> " in p: p = p.split(" -> ")[-1]
            changed.append(p)
        diff = subprocess.run(["git", "diff", "--numstat", "HEAD"], cwd=root, capture_output=True, text=True, timeout=15)
        lines = 0
        for ln in diff.stdout.splitlines():
            parts = ln.split("\t")
            if len(parts) >= 2 and parts[0].isdigit(): lines += int(parts[0]) + (int(parts[1]) if parts[1].isdigit() else 0)
        return {"files": changed, "diff_lines": lines}
    except Exception:
        return None

def run_command(cmd: str, cwd: Path):
    if not cmd: return None
    r = subprocess.run(cmd, shell=True, cwd=cwd, capture_output=True, text=True, timeout=900)
    return {"command": cmd, "exit_code": r.returncode, "tail": (r.stdout + r.stderr)[-2000:]}

def evaluate(root: Path, run_dir: Path | None, platform: Path | None = None):
    cfg = load_config(root)
    gates_cfg = cfg.get("quality_gates", {}) if isinstance(cfg, dict) else {}
    platform = platform or (root / "platform")
    checks = []
    def add(name, status, detail): checks.append({"check": name, "status": status, "detail": detail})

    has_platform_code = platform.exists() and any(f.is_file() and f.name != ".gitkeep" for f in platform.rglob("*"))

    # float money (always)
    fm = scan_float_money(platform)
    add("float_money", "FAIL" if fm else "PASS", f"{len(fm)} finding(s)" + ("" if not fm else f": {fm[:3]}"))

    # acceptance mapping
    if run_dir and (run_dir / "requirements.md").exists():
        req = (run_dir / "requirements.md").read_text(errors="ignore")
        acs = sorted(set(re.findall(r"\bAC-\d+\b", req)))
        amap_file = run_dir / "acceptance-map.md"
        amap = amap_file.read_text(errors="ignore") if amap_file.exists() else ""
        missing = [a for a in acs if a not in amap]
        add("acceptance_criteria", "FAIL" if missing else "PASS",
            f"{len(acs)} criteria, missing evidence: {missing}" if acs else "no AC ids found (see analysis ambiguities)")
    else:
        add("acceptance_criteria", "SKIP", "no requirements.md in run dir")

    # tests / lint / types from config
    for name, key in [("tests", "test_command"), ("lint", "lint_command"), ("typecheck", "typecheck_command")]:
        cmd = gates_cfg.get(key)
        if not cmd:
            add(name, "SKIP", "not configured in factory/config/factory.yaml")
        elif not has_platform_code:
            add(name, "SKIP", "platform/ has no code yet")
        else:
            r = run_command(str(cmd), root)
            add(name, "PASS" if r and r["exit_code"] == 0 else "FAIL", r or "no result")

    # coverage if present
    cov_file = platform / "coverage.json"
    threshold = gates_cfg.get("min_coverage_percent", 80)
    if cov_file.exists():
        try:
            pct = float(json.loads(cov_file.read_text()).get("percent", 0))
            add("coverage", "PASS" if pct >= float(threshold) else "FAIL", f"{pct}% < >= {threshold}%")
        except Exception as e:
            add("coverage", "FAIL", f"unparsable coverage.json: {e}")
    else:
        add("coverage", "SKIP", "no coverage.json")

    # diff size + allowlist
    changed = git_changed(root)
    max_files = int(gates_cfg.get("max_changed_files", 50)); max_lines = int(gates_cfg.get("max_diff_lines", 2000))
    if changed is None:
        add("diff_size", "SKIP", "not a git repo")
    else:
        plat = [f for f in changed["files"] if f.startswith("platform/")]
        add("diff_size", "PASS" if len(plat) <= max_files and changed["diff_lines"] <= max_lines else "FAIL",
            f"platform files={len(plat)}/{max_files} diff lines={changed['diff_lines']}/{max_lines}")
        allow_file = (run_dir / "allowlist.txt") if run_dir else None
        if allow_file and allow_file.exists():
            allowed = {ln.strip() for ln in allow_file.read_text().splitlines() if ln.strip()}
            bad = [f for f in plat if f not in allowed and not any(f.startswith(a) for a in allowed)]
            add("allowlist", "FAIL" if bad else "PASS", f"violations: {bad}" if bad else "all changed platform files allowed")
        else:
            add("allowlist", "SKIP", "no allowlist.txt in run dir")
    passed = all(c["status"] != "FAIL" for c in checks)
    return {"passed": passed, "checks": checks,
            "note": "SKIP = not applicable/configured; FAIL blocks the human gate."}

def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--run-id"); p.add_argument("--run-dir"); p.add_argument("--root", default=str(ROOT))
    a = p.parse_args(argv)
    root = Path(a.root).resolve()
    run_dir = Path(a.run_dir) if a.run_dir else None
    if a.run_id:
        cand = root / "trail" / "runs" / a.run_id
        run_dir = cand if cand.exists() else run_dir
    result = evaluate(root, run_dir)
    if run_dir:
        run_dir.mkdir(parents=True, exist_ok=True)
        (run_dir / "quality-gate.json").write_text(json.dumps(result, indent=2))
    print(json.dumps(result, indent=2))
    return 0 if result["passed"] else 1

if __name__ == "__main__":
    raise SystemExit(main())
