#!/usr/bin/env python3
"""OpenCode custom-tool wrapper: exposes factory/tools/retrieve.py for agent use.
Agents can also just run: python3 factory/tools/retrieve.py "<query>" --json"""
import subprocess, sys
from pathlib import Path
if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    raise SystemExit(subprocess.call([sys.executable, str(root / "factory" / "tools" / "retrieve.py"), *sys.argv[1:]], cwd=root))
