# M1 astrolabe specification

## Status

Educational reconstruction of a planispheric astrolabe. The geometry is parametric and inspectable at close VR range. It is **not** claimed as a historically exact or metrically calibrated instrument.

## Dimensions

- Diameter about 0.29 m, sized for close inspection rather than a pocket instrument.
- Brass PBR response: high metalness, moderate roughness, warm albedo, light patina.

## Named components

| Node | Role | Movable in M1 |
| --- | --- | --- |
| Mater | Body / womb | no |
| Limb | Outer raised rim | no |
| LimbGraduations | Engraved degree ticks at 5° intervals | no |
| Plate | Climate plate | yes, grab/rotate |
| Rete | Star rete with pointers and ecliptic ring | yes, grab/rotate |
| Alidade | Sighting rule | yes, grab/rotate |
| Pivot | Central pin | no |
| Throne | Suspension throne | no |
| SuspensionRing | Ring | no |

Pivot origins follow the instrument centre. Grab uses `OneHandGrabbable` plus `RayInteractable`. Reset restores authored rest rotations.

## Historical caution

A working astrolabe needs latitude-specific plates, a correctly projected rete, and validated sighting calculations. M1 supplies recognizable parts and interaction only. Full measurement accuracy remains out of scope until geometry and calculations are independently validated.

## Interaction

- Controller ray or proximity grab on Plate, Rete, and Alidade.
- Spatial UI button: reset astrolabe.
- Close-up inspection is expected; keep silhouette and metal response readable.
