# M1.1 acceptance report

Date: 2026-12-23  
Milestone: M1.1 — Premium Astrolabe Integration  
Engineering PASS and Visual PASS are reported separately.  
Visual PASS: not granted. User visual acceptance: **NOT TESTED**.  
Physical Quest items: **NOT TESTED**.

Statuses: PASS, FAIL, BLOCKED, NOT TESTED.

## Rollback

- Accepted M1 checkpoint: `925cf14` (`m1-review`, live Pages before this review)
- Rollback tag: `m1.1-rollback` → `925cf14`
- Current M1 branch tip before M1.1 work: `feb441a`

## Package intake

Read `assets/source/m1.1-a09-review/README_TR.md` and `VALIDATION.json`.

Supplied `a09.glb` was copied unchanged:

- SHA-256 `60464548decdef6c475de23528ef6a4becb6c9d0025b03d1f82b9a94a383aba4`
- 4,672,812 bytes
- 41,184 triangles, 9 meshes, 5 materials, 21 primitives, 5 embedded textures
- Required nodes present: Mater, Limb, LimbGraduations, Plate, Rete, Alidade, Pivot, Throne, SuspensionRing
- New glTF root: `A09_Astrolabe`
- Package marks WebXR runtime and physical Quest as NOT TESTED; calibration not claimed

The supplied model was not modified or regenerated.

## Integration notes

The new root node `A09_Astrolabe` is not an ECS entity. Binding Plate/Rete/Alidade with `createTransformEntity` initially reparented those parts to LevelRoot. Runtime bind now parents the movable parts to scene entity `a09-astrolabe`. No other assets, astronomy calculations, or scene placements were changed.

## Comparison screenshots

Identical developer cameras:

| View | Before | After |
| --- | --- | --- |
| Camera 5 Usturlab | `reports/m1.1/before/05-astrolabe.png` | `reports/m1.1/after/05-astrolabe.png` |
| Camera 5 diagnostics | `reports/m1.1/before/05-astrolabe-diag.png` | `reports/m1.1/after/05-astrolabe-diag.png` |
| Camera 6 Masa | `reports/m1.1/before/06-worktable.png` | `reports/m1.1/after/06-worktable.png` |
| Camera 6 diagnostics | `reports/m1.1/before/06-worktable-diag.png` | `reports/m1.1/after/06-worktable-diag.png` |

Camera 5 world pose remained `[-1.18, 1.26, 0.92]`. Camera 6 remained `[-0.55, 1.38, 0.95]`.

Runtime camera 5 shows the supplied front face, rete, alidade, engraved scales, and table contact. Night lighting is darker than the package Blender studio renders. Those studio images are not WebXR evidence.

## Measurements

See `reports/m1.1/performance.json`.

| Metric | Before | After |
| --- | --- | --- |
| A09 file size | 618,856 B | 4,672,812 B |
| A09 asset triangles | 11,572 | 41,184 |
| Camera 5 draw calls | 34 | 46 |
| Camera 5 rendered triangles | 40,830 | 70,442 |
| Camera 6 draw calls | 37 | 49 |
| Camera 6 rendered triangles | 37,822 | 67,434 |
| All M1 GLB bytes | 13,518,748 | 17,572,704 |

Desktop managed-browser profile on camera 5, Intel HD Graphics 4000: p50 16.7 ms, p95 33.5 ms, 762 samples. Classification: host-browser diagnostic. This is not Quest performance.

XR target bounds after integration: Plate about 0.313 × 0.087 × 0.317 m, consistent with a ~0.29 m instrument plus tilt.

## Interaction

Emulated Quest 3 session, not a physical headset:

- Plate, Rete, and Alidade keep `OneHandGrabbable` rotate-only and `RayInteractable`
- Each part grabbed and rotated; local position stayed `[0,0,0]`
- Parts remained parented to `A09 Interactive brass astrolabe`
- Grab rotation followed the controller and was not locked to local Y
- Centre grab first selected Plate because Plate/Rete/Alidade overlap; Rete and Alidade grabbed from the rim/tip
- Reset restored all three parts to identity orientation after a hand press on `Btn_ResetAstrolabe`

Physical controller acceptance remains NOT TESTED.

## Checks

```text
npm run typecheck  pass
npm run lint       pass
npm run test       14 passed
GITHUB_PAGES_BASE=/ulugbey-vr/ ULUGBEY_MILESTONE=M1.1 npm run build  pass
```

Original repository `https://github.com/sevinctumen-wq/ulugbey_gokyuzu` HEAD remained `56e5f3af4ff3cb8c717c0e3f566fead404b865f1`.

## Acceptance matrix

| Item | Status | Evidence |
| --- | --- | --- |
| Package README and VALIDATION read | PASS | Extracted review package |
| M1 rollback point | PASS | Tag `m1.1-rollback` at `925cf14` |
| Only A09 GLB replaced | PASS | Unmodified supplied file; other GLBs unchanged |
| Scale, placement, orientation | PASS | Scene transform unchanged; camera 5/6 show table contact |
| Embedded textures/materials | PASS | Runtime camera 5 shows engraved face and brass response |
| Plate/Rete/Alidade interaction | PASS | Emulator grab/rotate; physical Quest NOT TESTED |
| Reset | PASS | Hand press restored identity rotations |
| Before/after screenshots | PASS | `reports/m1.1/before` and `reports/m1.1/after` |
| Automated tests and build | PASS | 14 tests; Pages-base production build |
| Live review deploy | PASS | https://kemaltumen.github.io/ulugbey-vr/ serves M1.1; live `a09.glb` is 4,672,812 bytes and matches the supplied SHA-256. Actions: https://github.com/kemaltumen/ulugbey-vr/actions/runs/51184768161 |
| User visual acceptance | NOT TESTED | Requires user review |
| Physical Quest launch/stereo/controllers/performance | NOT TESTED | No headset session observed |

## Stop

M2 has not started. No other assets were replaced. Await user approval.
