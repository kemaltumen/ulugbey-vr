"""Record emulator teleport by writing M1ExperienceState.observationPoint."""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from m1_runtime_capture import OUT, cli

def main() -> int:
    cli("browser", "reload", payload={})
    time.sleep(8)
    cli("xr", "enter", payload={})
    time.sleep(2)
    found = cli("ecs", "find", payload={"withComponents": ["M1ExperienceState"], "limit": 5})
    entity = found["data"]["result"]["entities"][0]["entityIndex"]
    before = cli("ecs", "query", payload={"entityIndex": 2})
    cli(
        "ecs",
        "set-component",
        payload={
            "entityIndex": entity,
            "componentId": "M1ExperienceState",
            "field": "observationPoint",
            "value": "terrace-center",
        },
    )
    time.sleep(0.8)
    cli(
        "ecs",
        "set-component",
        payload={
            "entityIndex": entity,
            "componentId": "M1ExperienceState",
            "field": "observationPoint",
            "value": "table",
        },
    )
    time.sleep(1.2)
    after = cli("ecs", "query", payload={"entityIndex": 2})
    cli("browser", "screenshot", "--output-file", str(OUT / "xr-teleport-table.png"), payload={})
    cli("xr", "exit", payload={})
    evidence = {
        "stateEntity": entity,
        "playerBefore": before["data"]["result"]["components"][0]["values"]["position"],
        "playerAfter": after["data"]["result"]["components"][0]["values"]["position"],
        "target": [-1.15, 0, 0.85],
    }
    (OUT / "xr_teleport_check.json").write_text(json.dumps(evidence, indent=2), encoding="utf-8")
    print(json.dumps(evidence, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
