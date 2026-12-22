"""Capture selected review presets after camera retunes."""
from __future__ import annotations

import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from m1_runtime_capture import cli, screenshot

def main() -> int:
    cli("browser", "reload", payload={})
    time.sleep(8)
    snap = cli("browser", "snapshot", payload={})
    elements = snap["data"]["result"]["elements"]
    review = next((el for el in elements if "nceleme" in (el.get("name") or "")), None)
    if review is None:
        raise RuntimeError("Review link not found.")
    cli("browser", "interact", payload={"steps": [{"action": "click", "ref": review["ref"]}, {"action": "wait", "durationMs": 2500}]})
    time.sleep(3)
    selected = sys.argv[1:] or ["1", "3", "4", "7"]
    mapping = {
        "1": "01-entrance.png",
        "2": "02-panorama.png",
        "3": "03-observation.png",
        "4": "04-architecture.png",
        "5": "05-astrolabe.png",
        "6": "06-worktable.png",
        "7": "07-sky.png",
        "8": "08-ui.png",
    }
    for key in selected:
        filename = mapping[key]
        cli("browser", "interact", payload={"steps": [{"action": "press", "key": key}, {"action": "wait", "durationMs": 700}]})
        time.sleep(0.6)
        screenshot(filename)
        print(filename)
    cli("browser", "interact", payload={"steps": [{"action": "press", "key": "d"}, {"action": "wait", "durationMs": 400}]})
    screenshot("09-diagnostics.png")
    print("09-diagnostics.png")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
