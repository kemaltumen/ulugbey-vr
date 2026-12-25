import { Vector3, type Object3D, type World } from '@iwsdk/core';

/** Controller target-ray when XR is active; otherwise the viewer camera. */
export function readAimRay(
  world: World,
  origin: Vector3,
  direction: Vector3,
  hand: 'left' | 'right' = 'right',
): void {
  const ray = world.player.raySpaces[hand] as Object3D | undefined;
  if (world.session != null && ray != null) {
    ray.getWorldPosition(origin);
    ray.getWorldDirection(direction);
    // Three.js Object3D.getWorldDirection returns +Z; XR rays point along -Z.
    direction.negate();
    return;
  }
  world.camera.getWorldPosition(origin);
  world.camera.getWorldDirection(direction);
}

export function rayHitsPanel(
  panel: Object3D,
  origin: Vector3,
  direction: Vector3,
  halfWidth: number,
  halfHeight: number,
): boolean {
  const worldPos = new Vector3();
  const worldDir = new Vector3();
  panel.getWorldPosition(worldPos);
  panel.getWorldDirection(worldDir);
  const denom = direction.dot(worldDir);
  if (Math.abs(denom) < 1e-5) return false;
  const t = worldPos.clone().sub(origin).dot(worldDir) / denom;
  if (!(t > 0.05) || t > 4) return false;
  const hit = origin.clone().addScaledVector(direction, t);
  const local = panel.worldToLocal(hit);
  return Math.abs(local.x) <= halfWidth && Math.abs(local.y) <= halfHeight;
}
