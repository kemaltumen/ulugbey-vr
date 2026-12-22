# M1 performance budget

These figures are provisional engineering targets, not measured Quest results.

| Budget | Target | M1 handling |
| --- | --- | --- |
| Visible triangles | 150,000–300,000 | Export total 51,918 triangles. Desktop review diagnostics showed about 57k rendered triangles. |
| Draw calls | Prefer < 100 | Desktop review diagnostics: 48–83 calls depending on viewpoint. |
| Main textures | 1024–2048 | Ceramic 2048; most others 1024 or 2K source maps |
| Hero 4096 maps | Only if justified | Not used |
| Initial transfer | Prefer < 30 MB | GLBs 13.52 MB. Project and CC0 maps about 11.7 MB. Lightmaps 1.30 MB. |
| Quest 3/3S | 90 Hz where supported | NOT TESTED on device |
| Fallback | Stable 72 Hz | NOT TESTED on device |
| Quest 2 | Evaluate later | NOT TESTED |

## Techniques used

- Shared modular GLB assets rather than one object per star
- GPU-batched star field
- Baked AO maps exported from Blender
- Frustum culling on the star field
- Local Draco/Basis decoders, no runtime CDN
- Lazy loading for manuscripts, doors, and skyline where marked lazy

## Techniques not available or incomplete

- KTX2/Basis encoding: encoder not available on this workstation; PNG/JPEG maps retained
- Draco mesh compression: not applied to M1 GLBs in this review build
- Physical Quest frame time, thermals, stereo, and tracking: NOT TESTED

Desktop browser timings do not represent Quest performance.

## Quality trade-off

Hero astrolabe geometry is kept inspectable. If a later device profile requires reduction, that change must be recorded rather than applied silently.
