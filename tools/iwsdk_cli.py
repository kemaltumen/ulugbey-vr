"""Invoke IWSDK CLI with JSON files so PowerShell quoting cannot corrupt arguments."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> int:
    if len(sys.argv) < 2:
        print("usage: iwsdk_cli.py <cli args...> [--json-file path]", file=sys.stderr)
        return 2
    args = sys.argv[1:]
    json_file = None
    if "--json-file" in args:
        idx = args.index("--json-file")
        json_file = Path(args[idx + 1])
        del args[idx : idx + 2]
    npx = "npx.cmd" if sys.platform == "win32" else "npx"
    cmd = [npx, "@iwsdk/cli", *args]
    if json_file is not None:
        payload = json_file.read_text(encoding="utf-8")
        json.loads(payload)
        cmd.extend(["--input-json", payload])
    completed = subprocess.run(cmd, cwd=ROOT, check=False)
    return completed.returncode


if __name__ == "__main__":
    raise SystemExit(main())
