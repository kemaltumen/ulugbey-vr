"""Capture M1 runtime review viewpoints through the managed IWSDK browser."""
from __future__ import annotations

import json
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "reports" / "m1" / "runtime"
NPX = "npx.cmd" if sys.platform == "win32" else "npx"


def cli(*args: str, payload: dict | None = None) -> dict:
    cmd = [NPX, "@iwsdk/cli", *args]
    if payload is not None:
        cmd.extend(["--input-json", json.dumps(payload)])
    completed = subprocess.run(cmd, cwd=ROOT, check=False, capture_output=True, text=True)
    text = completed.stdout.strip() or completed.stderr.strip()
    try:
        data = json.loads(text[text.find("{") :])
    except json.JSONDecodeError as exc:
        raise RuntimeError(text) from exc
    if not data.get("ok", False):
        raise RuntimeError(json.dumps(data, indent=2))
    return data


def screenshot(name: str) -> Path:
    path = OUT / name
    cli("browser", "screenshot", "--output-file", str(path), payload={})
    return path


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    cli("browser", "reload", payload={})
    time.sleep(8)
    snap = cli("browser", "snapshot", payload={})
    elements = snap["data"]["result"]["elements"]
    review = next((el for el in elements if el.get("name") == "Gelistirici inceleme" or "inceleme" in (el.get("name") or "").lower()), None)
    if review is None:
        review = next((el for el in elements if el.get("ref") and "review" in (el.get("text") or "").lower()), None)
    if review is None:
        # Fall back to the explicit review link text with Turkish diacritics.
        review = next((el for el in elements if "nceleme" in (el.get("name") or "")), None)
    if review is None:
        raise RuntimeError("Review link not found in snapshot.")
    cli("browser", "interact", payload={"steps": [{"action": "click", "ref": review["ref"]}, {"action": "wait", "durationMs": 2500}]})
    time.sleep(4)
    presets = [
        ("01-entrance.png", "1"),
        ("02-panorama.png", "2"),
        ("03-observation.png", "3"),
        ("04-architecture.png", "4"),
        ("05-astrolabe.png", "5"),
        ("06-worktable.png", "6"),
        ("07-sky.png", "7"),
        ("08-ui.png", "8"),
    ]
    for filename, key in presets:
        cli("browser", "interact", payload={"steps": [{"action": "press", "key": key}, {"action": "wait", "durationMs": 600}]})
        time.sleep(0.8)
        screenshot(filename)
        print(filename)
    cli("browser", "interact", payload={"steps": [{"action": "press", "key": "d"}, {"action": "wait", "durationMs": 400}]})
    screenshot("09-diagnostics.png")
    print("09-diagnostics.png")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
