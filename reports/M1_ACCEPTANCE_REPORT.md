# M1 acceptance report

Date: 2026-12-22  
Milestone: M1 — Premium Historical Astronomy Vertical Slice  
Engineering PASS and Visual PASS are reported separately.  
Visual PASS: not granted. User visual acceptance: **NOT TESTED**.  
Physical Quest items: **NOT TESTED**.

Statuses: PASS, FAIL, BLOCKED, NOT TESTED.

## Live review target

- Repository: `https://github.com/kemaltumen/ulugbey-vr`
- Pages: `https://kemaltumen.github.io/ulugbey-vr/`
- Developer review: `?review=1`
- M0 diagnostic remains at `?m0=1`

The original repository `https://github.com/sevinctumen-wq/ulugbey_gokyuzu` was not modified. Remote HEAD remained `56e5f3af4ff3cb8c717c0e3f566fead404b865f1`.

## Acceptance matrix

| Item | Status | Evidence |
| --- | --- | --- |
| Original project unchanged | PASS | `git ls-remote` HEAD `56e5f3af4ff3cb8c717c0e3f566fead404b865f1` |
| M0 regression | PASS | M0 scene, diagnostic GLB, and `?m0=1` boot path remain. Existing M0 tests passed. Live M0 headset path is not re-tested here. |
| Production geometry/materials | PASS | A01–A11 GLBs exist with PBR maps. Assets remain `productionReady: false`. |
| Lightmap pipeline | PASS | AO maps for A01–A08, A10, A11. A01 GLB contains `TEXCOORD_1`. Runtime applies `aoMap`. |
| Historical docs | PASS | `docs/M1_HISTORICAL_REFERENCE.md`, `docs/M1_ENVIRONMENT_DESIGN.md` |
| Scientific sky | PASS | Stellarium agreement within ~0.031°. `docs/M1_SCIENTIFIC_SKY_VALIDATION.md` |
| Interactive astrolabe | PASS | Named Plate/Rete/Alidade with `OneHandGrabbable` rotate-only. Close review camera shows the instrument. |
| Controller interactions | NOT TESTED | Emulator showed controllers. Grab, ray star pick, and snap turn were not exercised on a physical headset. |
| Teleport | PASS | Emulator XR: `observationPoint=table` moved the player to `[-1.15, 0.03, 0.85]`. Physical Quest teleport: NOT TESTED. |
| Snap turning | NOT TESTED | Configured in `iwsdk.config.json`. No headset snap-turn session was observed. |
| Spatial UI | PASS | Observe panel readable in `reports/m1/runtime/08-ui.png`. Labels are ASCII-folded Turkish. |
| Desktop visual review | PASS | Eight review cameras captured. Quality limits are listed in `reports/M1_VISUAL_REVIEW.md`. |
| Runtime screenshots | PASS | `reports/m1/runtime/01`–`09` plus XR emulator captures |
| Licensing | PASS | `assets/registry.json` records original, CC0, CC BY-SA 4.0, Apache-2.0, and OFL assets. |
| Production build | PASS | `tsc`, lint, 14 tests, Pages-base Vite build succeeded locally. |
| Automated tests | PASS | 14 tests passed, including M1 sky and GLB checks. |
| Pages deploy | PASS | Tag `m1-review` was rejected by github-pages environment protection. Fast-forward of `main` to `925cf14` deployed successfully: https://github.com/kemaltumen/ulugbey-vr/actions/runs/51173259847 |
| Remote asset loading | PASS | Live origin returned M1 GLBs, catalog, lightmap, scene JSON, UI, and Draco decoder. Launch UI: `M1 · 925cf14`, `M1 varliklari sahnede`. Review URL `?review=1` showed the terrace and camera 5 showed the astrolabe. `?m0=1` still reported `M0 tani GLB yuklendi`. |
| Physical Quest launch | NOT TESTED | No headset session observed. |
| Physical Quest stereo | NOT TESTED | No headset session observed. |
| Physical Quest controllers | NOT TESTED | No headset session observed. |
| Physical Quest performance | NOT TESTED | No FPS or thermal measurement. |
| Physical Quest comfort | NOT TESTED | No headset session observed. |
| User visual acceptance | NOT TESTED | Requires user review. |

## Local checks

```text
npm run typecheck  pass
npm run lint       pass
npm run test       14 passed
GITHUB_PAGES_BASE=/ulugbey-vr/ ULUGBEY_MILESTONE=M1 npm run build  pass
```

Desktop diagnostics are not Quest performance. Review overlay examples: 48–83 draw calls, about 27k–57k rendered triangles depending on viewpoint.

## Stop

M2 has not started. Await user approval after the review deploy.
