"""Build the M1 naked-eye subset from the HYG v4.4 catalog."""
from __future__ import annotations

import csv
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "data" / "catalogs" / "hyg_v44.csv"
GZ = ROOT / "data" / "catalogs" / "hyg_download.bin"
OUT = ROOT / "public" / "data" / "m1_bright_stars.json"
PROV = ROOT / "public" / "data" / "m1_bright_stars.provenance.json"
MAG_LIMIT = 6.2
NAMED = {
    "Polaris",
    "Vega",
    "Deneb",
    "Arcturus",
    "Rasalhague",
    "Antares",
    "Spica",
}


def parse_float(value: str) -> float | None:
    value = value.strip()
    if value == "":
        return None
    return float(value)


def main() -> None:
    stars: list[dict] = []
    named_found: dict[str, dict] = {}
    with SRC.open(encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            mag = parse_float(row["mag"])
            ra_hours = parse_float(row["ra"])
            dec = parse_float(row["dec"])
            if mag is None or ra_hours is None or dec is None:
                continue
            proper = (row.get("proper") or "").strip()
            if mag > MAG_LIMIT and proper not in NAMED:
                continue
            star = {
                "id": int(row["id"]),
                "hip": int(row["hip"]) if row["hip"].strip() else None,
                "proper": proper or None,
                "bayer": (row.get("bf") or "").strip() or None,
                "raHoursJ2000": ra_hours,
                "decDegJ2000": dec,
                "pmRaMasYr": parse_float(row["pmra"]) or 0.0,
                "pmDecMasYr": parse_float(row["pmdec"]) or 0.0,
                "mag": mag,
                "colorIndexBV": parse_float(row["ci"]),
            }
            stars.append(star)
            if proper in NAMED:
                named_found[proper] = star

    missing = sorted(NAMED - set(named_found))
    if missing:
        raise SystemExit(f"Named validation stars missing from HYG subset: {missing}")

    stars.sort(key=lambda item: item["mag"])
    payload = {
        "catalog": "HYG",
        "version": "4.4",
        "epoch": "J2000.0",
        " equinox": "J2000.0",
        "magnitudeLimit": MAG_LIMIT,
        "count": len(stars),
        "stars": stars,
    }
    # Fix accidental space in key if I introduced one.
    payload["equinox"] = "J2000.0"
    payload.pop(" equinox", None)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    provenance = {
        "sourceName": "HYG Database v4.4",
        "authors": "David Nash / Astronomy Nexus, compiled from Hipparcos, Yale Bright Star Catalog, and Gliese",
        "license": "CC BY-SA 4.0",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
        "sourceUrl": "https://codeberg.org/astronexus/hyg",
        "downloadUrl": "https://codeberg.org/astronexus/hyg/media/branch/main/data/hyg/CURRENT/hyg_v44.csv.gz",
        "downloadSha256": hashlib.sha256(GZ.read_bytes()).hexdigest() if GZ.exists() else None,
        "epoch": "J2000.0",
        "modifications": "Subset to visual magnitude <= 6.2 plus the seven named validation stars. Fields reduced to identity, J2000 position, proper motion, magnitude, and B-V color index.",
        "namedStars": named_found,
        "count": len(stars),
        "output": "public/data/m1_bright_stars.json",
        "credit": "Credit: ESA Hipparcos; HYG Database, David Nash, CC BY-SA 4.0.",
    }
    PROV.write_text(json.dumps(provenance, indent=2), encoding="utf-8")
    print(json.dumps({"count": len(stars), "named": {k: named_found[k]["hip"] for k in named_found}}, indent=2))


if __name__ == "__main__":
    main()
