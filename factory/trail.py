#!/usr/bin/env python3
"""Append-only, hash-chained audit trail + query CLI.

Every record gets: seq, timestamp, prev_hash, hash where
hash = sha256(prev_hash + canonical_json(record_without_hash)).
Tampering with any earlier record breaks the chain and is detected by `verify`.
"""
from __future__ import annotations
import argparse, hashlib, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TRAIL = ROOT / "trail"

def _canon(obj) -> str:
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), default=str)

def _last_hash(path: Path) -> str:
    if not path.exists():
        return "GENESIS"
    last = ""
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.strip():
            last = line
    if not last:
        return "GENESIS"
    try:
        return json.loads(last).get("hash", "GENESIS")
    except json.JSONDecodeError:
        return "GENESIS"

def append_record(kind: str, record: dict, trail_dir: Path | None = None) -> dict:
    """kind: 'audit' -> trail/audit.jsonl ; 'decision' -> trail/decisions.jsonl"""
    d = Path(trail_dir) if trail_dir else TRAIL
    d.mkdir(parents=True, exist_ok=True)
    path = d / ("audit.jsonl" if kind == "audit" else "decisions.jsonl")
    rec = dict(record)
    rec["seq"] = len(path.read_text(encoding="utf-8").splitlines()) if path.exists() else 0
    rec.setdefault("kind", kind)
    rec["prev_hash"] = _last_hash(path)
    rec["hash"] = hashlib.sha256((rec["prev_hash"] + _canon(rec)).encode()).hexdigest()
    with path.open("a", encoding="utf-8") as f:
        f.write(_canon(rec) + "\n")
    return rec

def read_records(kind: str, trail_dir: Path | None = None) -> list[dict]:
    d = Path(trail_dir) if trail_dir else TRAIL
    path = d / ("audit.jsonl" if kind == "audit" else "decisions.jsonl")
    if not path.exists():
        return []
    out = []
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.strip():
            out.append(json.loads(line))
    return out

def verify_chain(kind: str, trail_dir: Path | None = None) -> tuple[bool, str]:
    prev = "GENESIS"
    for rec in read_records(kind, trail_dir):
        if rec.get("prev_hash") != prev:
            return False, f"seq {rec.get('seq')}: prev_hash mismatch"
        expect = dict(rec); expect.pop("hash", None)
        calc = hashlib.sha256((prev + _canon(expect)).encode()).hexdigest()
        if calc != rec.get("hash"):
            return False, f"seq {rec.get('seq')}: hash mismatch"
        prev = rec["hash"]
    return True, "ok"

def query(run_id=None, agent=None, gate=None, kind="audit", trail_dir=None):
    rows = read_records(kind, trail_dir)
    def keep(r):
        return ((run_id is None or r.get("run_id") == run_id)
                and (agent is None or r.get("agent") == agent or r.get("actor") == agent)
                and (gate is None or gate in str(r.get("gate_outcome", "")) or r.get("stage") == gate))
    return [r for r in rows if keep(r)]

def main(argv=None):
    p = argparse.ArgumentParser(prog="trail.py", description=__doc__)
    sub = p.add_subparsers(dest="cmd", required=True)
    q = sub.add_parser("query", help="Query the trail")
    q.add_argument("--run-id"); q.add_argument("--agent"); q.add_argument("--gate")
    q.add_argument("--kind", default="audit", choices=["audit", "decision"])
    q.add_argument("--limit", type=int, default=50)
    v = sub.add_parser("verify", help="Verify hash chain")
    v.add_argument("--kind", default="audit", choices=["audit", "decision"])
    w = sub.add_parser("who", help='Answer "who decided X and why?" (decision search)')
    w.add_argument("term"); w.add_argument("--limit", type=int, default=20)
    a = p.parse_args(argv)
    if a.cmd == "query":
        rows = query(a.run_id, a.agent, a.gate, a.kind)[-a.limit:]
        for r in rows:
            print(json.dumps(r, indent=2, sort_keys=True))
        print(f"# {len(rows)} record(s)", file=sys.stderr)
        return 0
    if a.cmd == "verify":
        ok, why = verify_chain(a.kind)
        print(f"{a.kind}: {'OK' if ok else 'BROKEN'} ({why})")
        return 0 if ok else 1
    if a.cmd == "who":
        rows = [r for r in read_records("decision") + read_records("audit")
                if a.term.lower() in _canon(r).lower()]
        for r in rows[-a.limit:]:
            print(f"seq={r.get('seq')} run={r.get('run_id')} actor={r.get('actor') or r.get('agent')} "
                  f"stage={r.get('stage')} decision={r.get('decision') or r.get('action')} why={r.get('rationale') or r.get('outputs')}")
        return 0
    return 2

if __name__ == "__main__":
    raise SystemExit(main())
