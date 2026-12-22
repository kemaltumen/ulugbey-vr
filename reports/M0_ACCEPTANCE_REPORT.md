# M0 acceptance report

Date: 2026-12-22  
Milestone: M0 — Technical foundation and reference audit  
Engineering status: foundation accepted; physical Quest gate deferred to the GitHub Pages review path  
Visual PASS: not applicable. M0 produced a diagnostic validation scene only.

M0.1 follow-up: public deployment is documented in `reports/M0.1_DEPLOYMENT_REPORT.md`. Localhost and LAN HTTPS are no longer the primary physical-device test path.

Statuses used: PASS, FAIL, BLOCKED, NOT TESTED.

## Acceptance gate

| Item | Status | Evidence |
| --- | --- | --- |
| Original project unchanged | PASS | GitHub HEAD remained `56e5f3af4ff3cb8c717c0e3f566fead404b865f1`. Original files were not edited, published, or restructured. |
| Reference audit complete | PASS | `docs/REFERENCE_APP_AUDIT.md`, `docs/SCIENTIFIC_DATA_AUDIT.md` |
| Dependency compatibility verified | PASS | Official IWSDK 1.2.0, `three` as `npm:super-three@0.185.0`, Node 24.21.0 inside documented engines. See `docs/TECHNOLOGY_MATRIX.md`. |
| Project compilation successful | PASS | `npm run typecheck` and `npm run build` succeeded. Vite production build completed. |
| Automated tests successful | PASS | Vitest 4.1.12: 3 files, 7 tests, all passed. `npm run lint` succeeded. |
| WebXR initialization functional | PASS | Managed IWSDK browser over `https://localhost:8081/`: secure context `evet`, `immersive-vr` `destekleniyor`, session offered and entered. Runtime kind: IWER emulator, not a physical headset. |
| Blender pipeline functional | PASS | Headless Blender 4.2.23 LTS generated the diagnostic PBR token, maps, previews, and report. |
| GLB import functional | PASS | Launch UI reported `TANI GLB / yüklendi`. The token is visible on the launch-screen canvas. GLB is glTF 2.0, 238832 bytes, Draco, HTTPS 200. |
| HTTPS device testing ready | PASS | Server running at `https://localhost:8081/` and `https://192.168.1.13:8081/`. Strict TLS without accepting the IWSDK local certificate failed as expected. Quest method is documented in `docs/DEVICE_TEST_GUIDE.md`. |
| Physical Quest launch | NOT TESTED | No physical headset session was observed. |
| Stereo rendering | NOT TESTED | No physical headset evidence. IWER side-by-side stereo was observed and is recorded below; it is not physical acceptance. |
| Head tracking | NOT TESTED | No physical headset evidence. IWER headset pose changed and the view updated; not physical acceptance. |
| Controller tracking | NOT TESTED | No physical controller evidence. IWER right-controller pose changed, ray hover, and select of `m0-marker-center` were observed; not physical acceptance. |
| XR session exit and re-entry | NOT TESTED | No physical headset evidence. IWER exit returned to the launch screen; a second `immersive-vr` session then started and exited. |

## Engineering versus visual

- Engineering M0: source, docs, lockfile, pipeline, build, tests, HTTPS method, and desktop/IWER XR validation are in place.
- Visual PASS: withheld. The M0 scene is diagnostic. The Blender token is marked `productionReady: false`. Contact-sheet lighting is dark and is not production art.

## Commands and runtime evidence

```text
npm run check
  typecheck: pass
  lint: pass
  test: 7 passed
  build: pass (Vite chunk-size warning only)

HTTPS
  curl -k https://localhost:8081/ -> 200
  curl -k https://localhost:8081/models/m0_diagnostic_pbr_token.glb -> 200, Content-Length 238832
  curl without accepting the local certificate -> exit 60

IWER / managed browser
  https://localhost:8081/
  Enter XR -> sessionMode immersive-vr, sessionActive true
  stereoEnabled true -> side-by-side screenshot
  headset moved to (0.35, 1.70, 0.20)
  right controller aimed and selected m0-marker-center
  Exit XR -> launch screen, session kapalı
  re-enter immersive-vr -> screenshot, then exit
```

Screenshots:

- `reports/runtime/m0_launch_screen.png`
- `reports/runtime/m0_xr_session.png`
- `reports/runtime/m0_xr_stereo.png`
- `reports/runtime/m0_xr_controller_aim.png`
- `reports/runtime/m0_after_exit.png`
- `reports/runtime/m0_xr_reentry.png`

## Scientific audit summary

Reference parameters preserved: Samarkand, 39.654 N, 66.975 E, 5 July 1437, 22:00 local. Calendar convention and time scale are undeclared.

The two reference HTML files disagree on 1437 horizontal coordinates. Deployed `index.html` catalog offsets are illustrative. Live Polaris placement is incompatible with a ~3.8° 1437 polar distance. No catalog files, Stellarium exports, models, audio, or repository license are present.

M0 did not ingest those tables as production sky data.

## Blockers and residual risks

- Physical Quest validation is still required.
- Headset model is unknown, so graphics budgets are not finalized.
- Calendar, time scale, catalog provenance, and Stellarium revalidation remain M1/M2 science work.
- KTX2/Basis tooling was not present.
- Diagnostic preview lighting is dark.
- Production build emits a Vite chunk-size warning; not an M0 compile failure.

## User actions

M0 engineering acceptance is recorded. Physical Quest testing uses the live Pages URL `https://kemaltumen.github.io/ulugbey-vr/`. Physical Quest acceptance remains NOT TESTED. See `docs/DEVICE_TEST_GUIDE.md` and `reports/M0.1_DEPLOYMENT_REPORT.md`.

## M1 prerequisites

- Explicit user approval
- Physical Quest available and model recorded
- Physical XR acceptance attempted
- Stellarium revalidation of the 1437 timestamp and sample stars
- Decision to discard conflicting reference star tables
- Production art pipeline beyond the diagnostic token
