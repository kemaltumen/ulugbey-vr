"""Create a downloadable M1 review zip without credentials or node_modules."""
from __future__ import annotations

import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "reports" / "m1" / "ulugbey-vr-m1-review.zip"
SKIP_DIRS = {
    "node_modules",
    "dist",
    ".git",
    ".iwsdk",
    "__pycache__",
    "coverage",
}
SKIP_SUFFIXES = {".blend1", ".pyc"}
SKIP_NAMES = {".env", ".env.local", ".env.production"}


def include(path: Path) -> bool:
    rel = path.relative_to(ROOT)
    if any(part in SKIP_DIRS for part in rel.parts):
        return False
    if path.name in SKIP_NAMES or path.suffix in SKIP_SUFFIXES:
        return False
    if path.name.startswith(".tmp-"):
        return False
    if rel.as_posix() == "reports/m1/ulugbey-vr-m1-review.zip":
        return False
    if rel.parts[:2] == ("data", "catalogs") and path.suffix in {".csv", ".bin", ".gz"}:
        return False
    unused = {
        "public/textures/m1/external/metal_plate_Diffuse.jpg",
        "public/textures/m1/external/metal_plate_Metal.jpg",
        "public/textures/m1/external/metal_plate_Rough.jpg",
        "public/textures/m1/external/metal_plate_nor_gl.jpg",
        "public/textures/m1/external/old_sandstone_02_AO.jpg",
        "public/textures/m1/external/old_sandstone_02_Diffuse.jpg",
        "public/textures/m1/external/old_sandstone_02_Rough.jpg",
        "public/textures/m1/external/old_sandstone_02_nor_gl.jpg",
        "public/textures/m1/external/marble_01_diff_1k.jpg",
        "public/textures/m1/external/wood_table_worn_diff_1k.jpg",
    }
    return rel.as_posix() not in unused


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(OUT, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for path in ROOT.rglob("*"):
            if path.is_file() and include(path):
                archive.write(path, path.relative_to(ROOT).as_posix())
    print(OUT, OUT.stat().st_size)


if __name__ == "__main__":
    main()
