"""Validate a GLB container and required glTF 2.0 chunks."""
from __future__ import annotations

import json
import struct
import sys
from pathlib import Path


def read_glb(path: Path) -> dict:
    data = path.read_bytes()
    if len(data) < 20:
        raise ValueError("File is too small to be a GLB.")
    magic, version, length = struct.unpack_from("<4sII", data, 0)
    if magic != b"glTF":
        raise ValueError(f"Invalid GLB magic: {magic!r}")
    if version != 2:
        raise ValueError(f"Unsupported GLB version: {version}")
    if length != len(data):
        raise ValueError(f"GLB length header {length} does not match file size {len(data)}")

    offset = 12
    json_chunk = None
    bin_chunk = None
    while offset + 8 <= len(data):
        chunk_len, chunk_type = struct.unpack_from("<I4s", data, offset)
        offset += 8
        chunk = data[offset : offset + chunk_len]
        offset += chunk_len
        if chunk_type == b"JSON":
            json_chunk = json.loads(chunk.decode("utf-8"))
        elif chunk_type == b"BIN\x00":
            bin_chunk = chunk
    if json_chunk is None:
        raise ValueError("GLB is missing the JSON chunk.")
    return {
        "path": str(path),
        "bytes": len(data),
        "asset": json_chunk.get("asset", {}),
        "meshes": len(json_chunk.get("meshes", [])),
        "materials": len(json_chunk.get("materials", [])),
        "images": len(json_chunk.get("images", [])),
        "textures": len(json_chunk.get("textures", [])),
        "hasBin": bin_chunk is not None,
        "nodes": [node.get("name") for node in json_chunk.get("nodes", [])],
        "extensionsUsed": json_chunk.get("extensionsUsed", []),
    }


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: python tools/blender/validate_glb.py <file.glb>")
        return 2
    path = Path(sys.argv[1])
    if not path.exists():
        print(f"Missing GLB: {path}")
        return 1
    report = read_glb(path)
    errors = []
    if report["asset"].get("version") != "2.0":
        errors.append("glTF asset.version is not 2.0")
    if report["meshes"] < 1:
        errors.append("GLB contains no meshes")
    if report["materials"] < 1:
        errors.append("GLB contains no materials")
    if not report["hasBin"]:
        errors.append("GLB is missing the BIN chunk")
    out = path.with_suffix(".validation.json")
    payload = {"ok": not errors, "errors": errors, "report": report}
    out.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(json.dumps(payload, indent=2))
    return 0 if not errors else 1


if __name__ == "__main__":
    raise SystemExit(main())
