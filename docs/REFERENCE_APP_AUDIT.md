# Reference application audit

Audit date: 2026-12-22. Mode: read-only.

## Access verification

| Item | Result |
| --- | --- |
| Website | https://sevinctumen-wq.github.io/ulugbey_gokyuzu/ reachable |
| Repository | https://github.com/sevinctumen-wq/ulugbey_gokyuzu reachable, public |
| Default branch | `main` |
| HEAD | `56e5f3af4ff3cb8c717c0e3f566fead404b865f1` |
| Last commit | 2026-12-14 10:47:00 +0300, rename of secondary HTML file |
| License file | none |
| Original project modified by this work | no |

A local clone was made only at `C:\Users\Miray\Documents\_readonly_audit_ulugbey_gokyuzu` for inspection. The GitHub HEAD remained `56e5f3af4ff3cb8c717c0e3f566fead404b865f1` after the audit.

## Repository contents

The repository contains two files only:

1. `index.html` — currently published GitHub Pages app
2. `semerkant_1437_vr14_12_index.html26.html` — earlier/alternate single-file build

No separate datasets, modules, tests, models, or audio files are present.

## Framework and graphics

| Topic | Finding |
| --- | --- |
| Framework | Static HTML/CSS/JS, no bundler |
| Graphics | Three.js r128 from cdnjs |
| `index.html` extras | Tailwind CDN, Google Fonts |
| Rendering | Sky dome / textured sphere, sprites, HTML labels |
| “VR” mode | Side-by-side stereoscopic phone/Cardboard view, no WebXR, no 6DoF, no controllers |
| Sensors | `DeviceOrientationEvent` gyroscope look |
| Fallback | `index.html` can drop to a 2D canvas projection if WebGL/Three fails |

This VR mode is incompatible with the UlugBeyVR product requirement and must not be reused.

## Astronomical content

Both files state:

- Site: Samarkand / Semerkant
- Date/time: 5 July 1437, 22:00 local
- Sky claimed to be computed with Stellarium
- Star positions claimed to be modern Hipparcos data propagated to 1437
- Featured stars: Vega, Deneb, Arcturus, Rasalhague, Antares, Spica; Polaris added as a north marker

`index.html` also states coordinates `39.654° N, 66.975° E` and display `39°39′K 66°58′D`.

### Deployed `index.html` featured table

Hard-coded horizontal coordinates for the seven stars, plus a second `azCat`/`altCat` pair and a claimed difference of about 0.46°–0.54°.

The source comment for Vega says the catalog comparison position is constructed to *represent* a ~0.48° difference. Computed separations of those az/alt pairs do not match the printed `diffDeg` values. These catalog comparison markers are not published ecliptic catalog coordinates.

Background “stars”: 1,600 procedural points from a seeded RNG. They are not a catalog.

### Secondary HTML file

Contains:

- A 4096×2048 JPEG sky panorama embedded as base64
- A six-star analysis table citing “this project’s analysis (Knobel 1917; Hipparcos)”
- Fields: `az`, `alt`, `uaz`, `ualt`, `dl`, `db` (arcminutes), `d` (arcminutes)
- Catalog offsets drawn at 30× magnification
- Polaris at az 4.8°, alt 38.9°, with a note that 1437 polar distance was about 3.8° and that Polaris was not catalog-compared

The az/alt separations in this file are consistent with the reported `d` values to a few tenths of an arcminute. The underlying Knobel/Hipparcos source tables are not in the repository, so the numbers cannot be independently recomputed from repo data alone.

## Cross-file scientific conflict

The two HTML files do **not** share the same 1437 horizontal coordinates. Examples:

| Star | `index.html` az/alt | Secondary file az/alt |
| --- | --- | --- |
| Vega | 68.4 / 62.8 | 93.93 / 80.42 |
| Spica | 234.8 / 24.3 | 249.55 / 11.01 |
| Polaris | 0.0 / 39.7 | 4.8 / 38.9 |

The live site currently serves `index.html`. UlugBeyVR must not treat the deployed table as validated.

`index.html` places Polaris at azimuth 0.0° and altitude 39.7°, i.e. on the meridian at the site latitude. That is incompatible with a 1437 polar distance of ~3.8°.

## Assets and licenses

| Asset | Location | License / provenance |
| --- | --- | --- |
| Three.js r128 | CDN | MIT, not vendored |
| Tailwind CDN | `index.html` | third-party CDN |
| Inter / Cormorant fonts | Google Fonts | third-party |
| Embedded sky JPEG | secondary HTML | photographer/Stellarium export provenance not documented; do not reuse as production sky |
| Audio | none | — |
| 3D models | none | — |
| Repository license | none | reuse of text/code needs owner permission; scientific facts can be re-derived from cited sources |

Hipparcos/Tycho: ESA, CC BY-NC 3.0 IGO, credit “ESA”.
Knobel 1917: public-domain edition of the Ulugh Beg catalogue.
Verbunt & van Gent 2012, A&A 544, A31 / CDS `J/A+A/544/A31`: machine-readable catalogue candidate for later ingestion.

## Reuse versus rebuild

| Item | Decision | Reason |
| --- | --- | --- |
| Observation site, date, local time, displayed coordinates | Reuse as audit inputs | Repeated in both files; still require calendar/time-scale declaration |
| Turkish interpretive star notes | Reuse after scientific rewrite | Useful historical/educational voice |
| Knobel 1917 + Hipparcos comparison method | Rebuild from primary/secondary scholarly sources | Repo does not include the source tables |
| Secondary-file `dl`/`db`/`d` values | Candidate working notes only | Internally consistent; not yet revalidated |
| Deployed `index.html` az/alt and catalog offsets | Do not reuse | Conflicts with secondary file; catalog offsets appear illustrative |
| Procedural 1,600-star background | Rebuild | Not a catalog |
| Embedded Stellarium-like JPEG sky | Do not reuse as production sky | Provenance incomplete; not a 6,000-star catalog renderer |
| Three.js r128 / CDN app architecture | Rebuild | IWSDK + current Three.js required |
| Cardboard stereo + gyro | Do not reuse | Product requires Quest WebXR |
| HTML overlay UI | Rebuild as spatial VR UI later | Mobile UI is prohibited in production VR |
| Stellarium / Hipparcos / Knobel citations | Reuse as source leads | Must be completed with actual datasets and licenses |

## Reusable modules

There are no extractable modules. Useful portable ideas:

- Horizontal coordinate convention: azimuth 0° north, 90° east; altitude 0° horizon
- Scene axes: +X east, +Y up, −Z north
- Catalog comparison as a distinct layer from the computed sky
- Explicit statement that the displayed sky is computed, not taken from Ulugh Beg’s catalogue

## Issues requiring correction before production science

See `docs/SCIENTIFIC_DATA_AUDIT.md`.
