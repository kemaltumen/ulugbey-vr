"""Run the headless Blender diagnostic pipeline and validate the exported GLB."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = Path(__file__).resolve().parent / "generate_diagnostic_asset.py"
VALIDATE = Path(__file__).resolve().parent / "validate_glb.py"
DEFAULT_BLENDER = Path(r"C:\Program Files\Blender Foundation\Blender 4.2\blender.exe")


def find_blender() -> Path:
    env = os.environ.get("BLENDER_PATH")
    if env and Path(env).exists():
        return Path(env)
    which = shutil.which("blender")
    if which:
        return Path(which)
    if DEFAULT_BLENDER.exists():
        return DEFAULT_BLENDER
    raise FileNotFoundError(
        "Blender executable not found. Install Blender 4.2 LTS or set BLENDER_PATH."
    )


def main() -> int:
    blender = find_blender()
    env = os.environ.copy()
    env["ULUGBEY_ROOT"] = str(ROOT)
    cmd = [
        str(blender),
        "--background",
        "--python",
        str(SCRIPT),
    ]
    print("Running:", " ".join(cmd))
    completed = subprocess.run(cmd, cwd=ROOT, env=env, check=False)
    if completed.returncode != 0:
        return completed.returncode
    glb = ROOT / "public" / "models" / "m0_diagnostic_pbr_token.glb"
    validate = subprocess.run([sys.executable, str(VALIDATE), str(glb)], cwd=ROOT, check=False)
    return validate.returncode


if __name__ == "__main__":
    raise SystemExit(main())
