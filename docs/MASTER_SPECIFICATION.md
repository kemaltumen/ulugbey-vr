# ULUĞ BEY VR — Master Development Specification

This document records the approved product specification for the isolated UlugBeyVR project. M0 implements the technical foundation and reference audit. M0.1 prepares GitHub Pages as the primary remote review and physical Quest testing origin.

## Product intent

Premium, scientifically accurate, historically grounded immersive astronomy for Meta Quest, delivered as APK-free HTTPS WebXR.

Priorities:

1. Premium 3D visual quality
2. Scientific and historical accuracy
3. Fast, automated development
4. Stable physical-device VR performance
5. Maintainable modular architecture

## Reference project

- Website: https://sevinctumen-wq.github.io/ulugbey_gokyuzu/
- Repository: https://github.com/sevinctumen-wq/ulugbey_gokyuzu
- Policy: inspect read-only; never modify, overwrite, publish, or restructure the original project
- New project name: UlugBeyVR
- Intended independent repository: https://github.com/sevinctumen-wq/ulugbey-vr
- Intended Pages URL: https://sevinctumen-wq.github.io/ulugbey-vr/

## Mandatory stack

- TypeScript strict
- Three.js via IWSDK `super-three` alias
- Meta Immersive Web SDK (IWSDK)
- WebXR `immersive-vr`
- Vite / official IWSDK build system
- WebGL 2 baseline
- GLB/glTF 2.0
- Blender Python automation
- PBR, GLSL where required
- Git, automated tests, HTTPS deployment
- Service Worker offline caching in a later milestone

Forbidden: Unity, Unreal, Flutter, Android Studio, native wrappers, mandatory APK packaging, mobile/desktop production modes, phone/Cardboard VR.

## Final product scope

Immersive stereoscopic WebXR with 6DoF, optional hand tracking, teleport/snap turn/seated mode, spatial wrist menu, Samarkand observatory, night environment, astronomy museum, scientifically calculated 1437 sky, ~6,000 naked-eye stars after catalog validation, constellations, grids, time/epoch comparison, Moon and planets, star panels, Ulugh Beg catalog comparison, error analysis, meridian arc, astrolabe, armillary sphere, quadrant, student experiments, Turkish narration, guided jury presentation, free exploration, source panels, offline caching, HTTPS deployment.

## Art direction

Historical Cinematic Realism. Palette:

- Night sky `#091321`
- Turquoise tiles `#176B78`
- Natural stone `#C2A77D`
- Aged brass `#B58A49`
- Lantern light `#F3C889`

## Asset pipeline

Reproducible headless Blender Python pipeline: procedural modeling, GLB, PBR, UVs, maps, baking, LOD, compression, previews, reports, license registry.

Hybrid sources: parametric Blender models; verified licensed decorative assets; authorized AI 3D only; custom astronomical shaders.

## Science

Preserve verified historical observation parameters from the reference project after audit. Distinguish historical catalog measurements, modern catalog measurements, modern data propagated to the historical epoch, and simulated apparent sky positions. Do not compare incompatible frames. Validate against Stellarium. Never fabricate catalog values.

## Performance

GPU batched stars, baked lighting, batching, instancing, culling, LOD, compression, quality profiles. Quest model must be known before final budgets. 90 Hz on Quest 3/3S and 72 Hz on Quest 2 are targets, not measurements.

## Milestones

- M0 Technical foundation and reference audit
- M0.1 GitHub Pages deployment and remote VR testing
- M1 Premium vertical slice
- M2 Complete astronomy engine
- M3 Historical environments and instruments
- M4 VR interactions and measurement experiments
- M5 Narration, guided experience, offline caching, polish
- M6 Final validation and deployment

Each milestone requires explicit user approval before the next starts. Engineering PASS and Visual PASS are reported separately.
