# Heritage observatory acceptance report

Date: 2026-12-23  
Delivery: M1.1 visually accepted baseline plus `UlugBey_Heritage_VR_Package.zip`  
Engineering PASS and Visual PASS are reported separately.  
Visual PASS: not granted. User visual acceptance of this delivery: **NOT TESTED**.  
Physical Quest items: **NOT TESTED**.  
Modern Stellarium cross-check: **NOT TESTED**.

Statuses: PASS, FAIL, BLOCKED, NOT TESTED.

## Rollback

- Accepted M1.1 checkpoint: `46afb83` (`m1.1-accepted`)
- Previous terrace package was not used as the active scene

## Package intake

Read `README_TR.md`. Dry-run then real `integration/install.py`.  
Approved A09 SHA-256 remains `60464548decdef6c475de23528ef6a4becb6c9d0025b03d1f82b9a94a383aba4`.  
No new models. No new Blender renders. M0 diagnostic path remains `?m0=1`.

## Runtime evidence

Managed emulator, Meta Quest 3 profile. Not a physical headset.

| Item | Status | Evidence |
| --- | --- | --- |
| Heritage GLBs load | PASS | 11 GLBs in `public/models/heritage/`; review cameras 1/3/5 |
| A09 placement | PASS | `[12, -9.18, 5]`, rotation 0 |
| Roof locomotion | PASS | Player Y ≈ 0.013 at `[11, 0, 4]` |
| Gallery / table locomotion | PASS | Table point `[12, -9.99, 6.65]` |
| 1437 / today / compare / sidereal | PASS | Epoch labels updated from panel input |
| Star select and comparison | PASS | Polaris; 1437 vs today separation shown as calculated, not measurement error |
| Pure sky on/off | PASS | Architecture hidden, then restored; gallery locomotion disabled while hidden |
| Meridian cart | PASS | 44° → 45°; Polaris transit refused as north / out of 19–80° south range |
| A09 grab / rotate / reset | PASS | Plate grabbed, rotated, reset to identity |
| Sources panel | PASS | ICOMOS / UNESCO / HYG citation text |
| Zîc | PASS | VizieR Verbunt & van Gent 2012, 1018 rows, SHA-256 `e1c6921233fa87bc0bb17f4f69da1801a1b376f52da4fdd502d79b7be320adf8`. Polaris HIP 11767 → `Zic U1`, published 26.7 arcmin, secure match |
| M0 | PASS | Local `?m0=1` hid the heritage observatory, restored the diagnostic floor, markers, and token; status `M0 tani GLB yuklendi` |
| `npm run check` | PASS | typecheck, lint, 20 tests, production build |
| Physical Quest launch / stereo / tracking / re-entry | NOT TESTED | No headset session observed |
| Quest FPS / thermal | NOT TESTED | No device measurement |

## Runtime images

- `reports/heritage/01-observatory.png` — review camera 1
- `reports/heritage/02-meridian.png` — review camera 3
- `reports/heritage/03-astrolabe.png` — review camera 5

## Notes

Architecture is a source-based approximate reconstruction, not a surveyed replica.  
Sky positions are calculated HYG 4.4 directions. Zîc rows are published catalogue values, not newly invented measurements.  
Original repository `https://github.com/sevinctumen-wq/ulugbey_gokyuzu` was not modified.  
Live review origin: `https://kemaltumen.github.io/ulugbey-vr/`
