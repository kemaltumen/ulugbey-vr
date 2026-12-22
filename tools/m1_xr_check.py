"""Enter and exit the emulated XR session and record status."""
from __future__ import annotations

import json
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
NPX = "npx.cmd" if sys.platform == "win32" else "npx"
OUT = ROOT / "reports" / "m1" / "runtime"


def cli(*args: str, payload: dict | None = None) -> dict:
    cmd = [NPX, "@iwsdk/cli", *args]
    if payload is not None:
        cmd.extend(["--input-json", json.dumps(payload)])
    completed = subprocess.run(cmd, cwd=ROOT, check=False, capture_output=True, text=True)
    text = completed.stdout.strip() or completed.stderr.strip()
    data = json.loads(text[text.find("{") :])
    if not data.get("ok", False):
        raise RuntimeError(json.dumps(data, indent=2))
    return data


def main() -> int:
    cli("browser", "reload", payload={})
    time.sleep(7)
    snap = cli("browser", "snapshot", payload={})
    elements = snap["data"]["result"]["elements"]
    exit_link = next((el for el in elements if el.get("name") == "Incelemeden cik"), None)
    if exit_link is not None:
        cli("browser", "interact", payload={"steps": [{"action": "click", "ref": exit_link["ref"]}, {"action": "wait", "durationMs": 2500}]})
        time.sleep(6)
        snap = cli("browser", "snapshot", payload={})
        elements = snap["data"]["result"]["elements"]
    enter = next((el for el in elements if el.get("name") == "Enter VR"), None)
    evidence = {"before": cli("xr", "status", payload={})["data"]["result"]}
    if enter is None:
        evidence["error"] = "Enter VR not found"
        (OUT / "xr_emulator_check.json").write_text(json.dumps(evidence, indent=2), encoding="utf-8")
        print(json.dumps(evidence, indent=2))
        return 1
    cli("xr", "enter", payload={})
    time.sleep(3)
    evidence["during"] = cli("xr", "status", payload={})["data"]["result"]
    cli("browser", "screenshot", "--output-file", str(OUT / "xr-emulator.png"), payload={})
    cli("xr", "exit", payload={})
    time.sleep(2)
    evidence["after"] = cli("xr", "status", payload={})["data"]["result"]
    (OUT / "xr_emulator_check.json").write_text(json.dumps(evidence, indent=2), encoding="utf-8")
    print(json.dumps({
        "beforeActive": evidence["before"].get("sessionActive"),
        "duringActive": evidence["during"].get("sessionActive"),
        "afterActive": evidence["after"].get("sessionActive"),
        "runtimeKind": evidence["during"].get("runtimeKind"),
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
