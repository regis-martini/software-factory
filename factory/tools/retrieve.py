#!/usr/bin/env python3
"""Keyword retrieval over repo docs, ADRs, past trail decisions and platform/.

Usage: retrieve.py "<query>" [--limit N] [--json] [--root DIR]
Produces relevance-ranked snippets + a context version (git SHA + doc hashes)
that the runner records on every agent call (see trail audit records).
Stdlib-only: TF-style term overlap, no embeddings service required.
"""
from __future__ import annotations
import argparse, hashlib, json, re, subprocess, sys
from pathlib import Path

STOP = set("the a an and or of to in for on is are be with as at by from this that it".split())
def tokens(s): return [t for t in re.findall(r"[a-z0-9_/-]+", s.lower()) if t not in STOP and len(t) > 2]

def git_sha(root: Path) -> str:
    try:
        return subprocess.run(["git", "rev-parse", "HEAD"], cwd=root, capture_output=True,
                              text=True, timeout=10).stdout.strip() or "no-git"
    except Exception:
        return "no-git"

def collect(root: Path) -> list[Path]:
    pats = ["AGENTS.md", "DOMAIN.md", "docs/**/*.md", "specs/**/*.md", "trail/decisions.jsonl",
            "trail/runs/*/design.md", "platform/**/*"]
    files = []
    for pat in pats:
        for f in root.glob(pat):
            if f.is_file() and f.suffix not in {".pyc"} and "__pycache__" not in str(f):
                files.append(f)
    return sorted(set(files))

def retrieve(query: str, root: Path, limit: int = 8):
    q = set(tokens(query)); results = []
    for f in collect(root):
        try: text = f.read_text(encoding="utf-8", errors="ignore")
        except OSError: continue
        lines = text.splitlines()
        scored = []
        for i, line in enumerate(lines):
            lt = set(tokens(line)); score = len(q & lt)
            if score:
                lo, hi = max(0, i - 1), min(len(lines), i + 2)
                scored.append((score, i, "\n".join(lines[lo:hi])))
        if scored:
            scored.sort(key=lambda x: -x[0])
            # dedupe near-duplicate snippets by line proximity
            picked, used = [], set()
            for score, i, snip in scored:
                if any(abs(i - u) <= 2 for u in used): continue
                used.add(i); picked.append({"file": str(f.relative_to(root)), "line": i + 1,
                                            "score": score, "snippet": snip[:600]})
                if len(picked) >= 2: break
            results.extend(picked)
    results.sort(key=lambda r: -r["score"])
    top = results[:limit]
    version = {"git_sha": git_sha(root),
               "docs": {r["file"]: hashlib.sha256((root / r["file"]).read_bytes()).hexdigest()[:12] for r in top}}
    return {"query": query, "context_version": version, "snippets": top}

def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("query"); p.add_argument("--limit", type=int, default=8)
    p.add_argument("--json", action="store_true"); p.add_argument("--root", default=".")
    a = p.parse_args(argv)
    root = Path(a.root).resolve()
    out = retrieve(a.query, root, a.limit)
    if a.json:
        print(json.dumps(out, indent=2, sort_keys=True))
    else:
        print(f"context_version: {json.dumps(out['context_version'])}")
        for r in out["snippets"]:
            print(f"\n--- {r['file']}:{r['line']} (score {r['score']}) ---\n{r['snippet']}")
        if not out["snippets"]: print("(no relevant snippets; domain docs are the baseline context)")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
