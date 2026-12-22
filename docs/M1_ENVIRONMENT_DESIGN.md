# M1 environment design

## Intent

One compact observation terrace for seated and standing VR. Real-world meters. The player origin stays clear. Observation faces the open balustrade and night sky. The worktable and astrolabe sit to the player's left.

## Layout

| Zone | Approximate size | Role |
| --- | --- | --- |
| Terrace floor | 12.0 m × 8.0 m | Walkable observation surface |
| Rear wall and doors | 12.0 m × 4.6 m | Entrance composition |
| Pointed arches | three bays, span about 2.8 m | Monumental silhouette |
| Side walls | 7.6 m deep, 3.4 m high | Enclosure without sealing the sky |
| Balustrade | 11.4 m along the open edge | Safe visual edge for observation |
| Worktable | 1.70 m × 0.85 m × 0.76 m | Astrolabe and manuscript station |
| Distant skyline | about 40 m wide, 34 m beyond the open balustrade | Depth cue only. Runtime yaw 180° places the exported mesh on the observation side. |

Player spawn: `[0, 0, 0.4]`, yaw 180°, looking toward the open edge. Observation point: `[0, 0, 2.6]`.

## Asset groups

| ID | Asset | Construction |
| --- | --- | --- |
| A01 | Observation terrace | Floor, side walls, rear wall, ceramic band |
| A02 | Timurid pointed arches | Two-centred arch rings with ceramic inner rings |
| A03 | Geometric ceramic tiles | Wall panels |
| A04 | Stone columns | Lathed shafts with marble bases and capitals |
| A05 | Stone balustrade | Rail, base, turned balusters |
| A06 | Carved wooden doors | Leaves, recessed panels, brass bosses and hinges |
| A07 | Brass lanterns | Lathed body, warm glass, cage bars |
| A08 | Worktable | Top, apron, turned legs |
| A09 | Interactive astrolabe | Named Mater, Limb, Plate, Rete, Alidade, Pivot, SuspensionRing |
| A10 | Manuscript objects | Bound volumes on the table |
| A11 | Distant skyline | Interpretive domes and minarets |

## Lighting

Night sky `#091321`. Warm lantern point lights, cool moon key, hemisphere fill. Exposure is kept readable for headset viewing. Stars are runtime catalog points, not painted into lightmaps.

## Comfort

Seated and standing observation use the same floor. Teleport uses IWSDK locomotion on the terrace `LocomotionEnvironment`. Snap turning is enabled. There is no forced camera travel and no continuous artificial locomotion requirement.

## Review cameras

Developer review mode (`?review=1`) provides eight presets: entrance, panorama, observation, architecture, astrolabe, worktable, sky, and spatial UI.
