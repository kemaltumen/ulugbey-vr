/** Conservative walk volumes for the heritage cylinder. Not a surveyed collision mesh. */

export const CYLINDER_CENTER = { x: 0, z: 0 } as const;
export const CAPSULE_RADIUS_M = 0.28;
export const STANDING_EYE_M = 1.65;
export const SEATED_EYE_M = 1.2;

export interface FloorVolume {
  id: 'roof' | 'study' | 'meridian' | 'gallery' | 'grounds';
  floorY: number;
  radiusM: number;
}

export const FLOOR_VOLUMES: readonly FloorVolume[] = [
  { id: 'roof', floorY: 0, radiusM: 21.4 },
  { id: 'study', floorY: -10, radiusM: 20.2 },
  { id: 'meridian', floorY: -20, radiusM: 20.2 },
  { id: 'gallery', floorY: -30, radiusM: 20.2 },
  { id: 'grounds', floorY: -29.96, radiusM: 28.4 },
];

export const GROUNDS_FLOOR_Y = -29.96;
export const GROUNDS_RADIUS_M = 28.4;

export interface PlayerPose {
  x: number;
  y: number;
  z: number;
}

export const CITY_FLOOR_Y = -54.97;

export function floorForHeight(y: number): FloorVolume {
  let best = FLOOR_VOLUMES[0] as FloorVolume;
  let bestDelta = Math.abs(y - best.floorY);
  for (const floor of FLOOR_VOLUMES) {
    const delta = Math.abs(y - floor.floorY);
    if (delta < bestDelta) {
      best = floor;
      bestDelta = delta;
    }
  }
  return best;
}

export function isInsideFloor(pose: PlayerPose, floor: FloorVolume): boolean {
  const dx = pose.x - CYLINDER_CENTER.x;
  const dz = pose.z - CYLINDER_CENTER.z;
  const radial = Math.hypot(dx, dz);
  const onFloor = pose.y >= floor.floorY - 0.35 && pose.y <= floor.floorY + 2.4;
  return onFloor && radial <= floor.radiusM - CAPSULE_RADIUS_M;
}

export function clampToFloor(pose: PlayerPose, floor: FloorVolume): PlayerPose {
  const dx = pose.x - CYLINDER_CENTER.x;
  const dz = pose.z - CYLINDER_CENTER.z;
  const radial = Math.hypot(dx, dz);
  const maxR = floor.radiusM - CAPSULE_RADIUS_M;
  let x = pose.x;
  let z = pose.z;
  if (radial > maxR && radial > 1e-6) {
    const scale = maxR / radial;
    x = CYLINDER_CENTER.x + dx * scale;
    z = CYLINDER_CENTER.z + dz * scale;
  }
  const y = Math.min(floor.floorY + 2.4, Math.max(floor.floorY, pose.y));
  return { x, y, z };
}

export function resolveSafePose(
  pose: PlayerPose,
  lastSafe: PlayerPose,
): { pose: PlayerPose; restored: boolean; slid: boolean; floor: FloorVolume } {
  const floor = floorForHeight(pose.y);
  const onFloorBand =
    pose.y >= floor.floorY - 0.35 && pose.y <= floor.floorY + 2.4;
  if (onFloorBand && pose.y >= floor.floorY - 0.05) {
    const clamped = clampToFloor(pose, floor);
    const slid =
      Math.hypot(clamped.x - pose.x, clamped.z - pose.z) > 1e-4 ||
      Math.abs(clamped.y - pose.y) > 1e-4;
    return { pose: clamped, restored: false, slid, floor };
  }
  const safeFloor = floorForHeight(lastSafe.y);
  return {
    pose: clampToFloor(lastSafe, safeFloor),
    restored: true,
    slid: false,
    floor: safeFloor,
  };
}
