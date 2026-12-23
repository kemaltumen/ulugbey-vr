# Navigation fix — IWER baseline and after

Rollback: tag `nav-pre-fix` at `a124820`.
Runtime: IWSDK managed IWER, Meta Quest 3 emulator, `?navdebug=1`.
Physical Quest comfort, FPS, stereo, tracking, re-entry: NOT TESTED.

## Measured cause of the baseline lock

The stick continued to produce candidate motion. The locomotor lowered the rig onto authored nav triangles until Y left the guard floor band (`abs(y - floorY) <= 0.45`). After that, every candidate, including reverse, was rejected because the old guard required the whole candidate pose to be safe. `setPlayerPosition` restored the last in-band pose; the locomotor immediately proposed another out-of-band Y.

Recorded examples:

- Terrace south edge: lock at `[11, -0.445, 18.125]`, reverse rejected.
- Study: lock at `[12, -10.449, 4.905]`, reverse rejected.
- Meridian: lock at `[4.503, -20.449, 3.300]`, reverse rejected.

A separate wall contact at interior west blocked further `-X` while reverse still worked once Y was in band.

Same-floor named teleport from west `[-11, 0, -4]` to terrace `[11, 0, 4]` failed on baseline: the player stayed at west while `observationPoint` became `terrace-center`.

Installed IWSDK `LocomotionSystem` default `slidingSpeed` is 5 m/s. Config had no override. `setPlayerPosition` copies the player pose and teleports the locomotor when initialized. Floors are `LocomotionEnvironment`; walls are custom guard geometry.

Left stick mapping in this IWER session: WebXR axes `[null, null, X, Y]`. `Y=-1` is forward, `Y=+1` is back. At terrace yaw 180, `X=+1` moves world `-X`.

## Results

| Check | Baseline | After |
| --- | --- | --- |
| Open-field free speed p50 / p95 | 2.74 / 3.63 m/s | 0.69 / 0.95 m/s |
| Open-field 2 s forward | +5.83 m Z | +1.47 m Z |
| Terrace edge reverse | FAIL, 0 m | PASS, Z 18.357 -> 18.081 |
| Interior west reverse | PASS after wall contact | PASS, X 4.395 -> 4.510 |
| Study reverse after Y drop | FAIL | PASS, Z 4.406 -> 4.782 |
| Meridian reverse after Y drop | FAIL | PASS, X 4.320 -> 4.508 |
| Gallery walk / reverse | PASS, stayed on gallery | PASS, stayed on gallery |
| West -> terrace named teleport | FAIL | PASS |
| Panel reopen distance | 1.20 m | 1.20 m |
| Floor id change during walks | none observed | none observed |

The 1.2 m/s walking profile is applied (`slidingSpeed.value = 1.2`). Measured open-field speed stayed below the ideal 2.4 m / 2 s target; constant-speed p95 was 0.95 m/s in this headless IWER session. That is a measured remainder, not a Quest result.

Y still reaches the 0.45 m floor-band edge on terrace, study, and meridian because the locomotor follows the authored nav mesh. After the patch, reverse and strafe remain possible from that pose.

Package analytic tests: 11/11 PASS. Project `npm run check`: PASS.

Trace files: `reports/nav/BASELINE.json`, `reports/nav/AFTER.json`.
