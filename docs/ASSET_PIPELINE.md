# Asset pipeline — M0 foundation

## Command

```sh
npm run assets:diagnostic
```

This runs headless Blender 4.2 through `tools/blender/run_pipeline.py`.

Set `BLENDER_PATH` if Blender is not at:

`C:\Program Files\Blender Foundation\Blender 4.2\blender.exe`

## What M0 implements

- Headless Blender execution
- Python procedural modeling
- PBR material assignment
- UV unwrap and 0–1 validation
- Albedo, roughness, and normal maps
- GLB export with Draco mesh compression
- Preview renders and a contact sheet
- Polygon / file-size report
- License and provenance registry entry

## Outputs

| Path | Role |
| --- | --- |
| `assets/source/m0_diagnostic_pbr_token.blend` | Source scene |
| `assets/generated/textures/*.png` | Generated maps |
| `public/models/m0_diagnostic_pbr_token.glb` | Runtime GLB |
| `reports/assets/m0_diagnostic_pbr_token_report.json` | Asset report |
| `reports/assets/m0_diagnostic_pbr_token_*.png` | Previews |
| `assets/registry.json` | Provenance registry |

The diagnostic token is marked `productionReady: false`.

## Not yet in M0

- Production historical instruments or architecture
- LOD chain
- KTX2/Basis conversion (`toktx` / Basis Universal were not installed)
- Meshopt
- Ambient-occlusion bake of production assets
- Licensed third-party decorative assets
- AI-generated 3D assets

KTX2 remains a later pipeline step after a compatible encoder is approved and installed.

## Runtime import

The WebXR app loads the diagnostic GLB through IWSDK `AssetManager`. IWSDK’s glTF loader includes a Draco decoder, matching the exported `KHR_draco_mesh_compression` asset.

## Hybrid strategy going forward

A. Parametric Blender models for scientific instruments and architecture  
B. Verified licensed professional decorative assets  
C. AI 3D only when externally supplied or generated through an explicitly authorized service  
D. Custom GPU shaders for astronomical rendering
