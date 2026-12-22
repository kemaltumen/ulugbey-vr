"""Run texture generation, Blender export, and GLB validation for M1."""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
BLENDER_SCRIPT = Path(__file__).resolve().parent / "generate_m1_assets.py"
TEXTURES = Path(__file__).resolve().parent / "make_textures.py"
VALIDATE = ROOT / "tools" / "blender" / "validate_glb.py"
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
    raise FileNotFoundError("Blender executable not found.")


def main() -> int:
    tex = subprocess.run([sys.executable, str(TEXTURES)], cwd=ROOT, check=False)
    if tex.returncode != 0:
        return tex.returncode
    env = os.environ.copy()
    env["ULUGBEY_ROOT"] = str(ROOT)
    blender = find_blender()
    cmd = [str(blender), "--background", "--python", str(BLENDER_SCRIPT)]
    print("Running:", " ".join(cmd))
    completed = subprocess.run(cmd, cwd=ROOT, env=env, check=False)
    if completed.returncode != 0:
        return completed.returncode
    models = sorted((ROOT / "public" / "models" / "m1").glob("*.glb"))
    if not models:
        print("No M1 GLB files exported.")
        return 1
    code = 0
    for glb in models:
        result = subprocess.run([sys.executable, str(VALIDATE), str(glb)], cwd=ROOT, check=False)
        code = code or result.returncode
    return code


if __name__ == "__main__":
    raise SystemExit(main())
