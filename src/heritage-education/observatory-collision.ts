/** Capsule and floor tests against authored walk/wall triangles. Fail closed. */
import { CAPSULE_RADIUS_M, CITY_FLOOR_Y, FLOOR_VOLUMES, floorForHeight } from '../science/movement-safety.js';
import type { FootPose } from './navigation-guard.js';

export interface Triangle {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  cx: number;
  cy: number;
  cz: number;
}

export interface CollisionWorld {
  floors: Triangle[];
  walls: Triangle[];
}

export const FLOOR_SUPPORT_TOLERANCE_M = 0.28;
export const SWEEP_STEP_M = 0.12;
export const TELEPORT_TARGETS: readonly FootPose[] = [
  { x: 11, y: 0, z: 4, floorId: 'roof' },
  { x: -11, y: 0, z: -4, floorId: 'roof' },
  { x: 12, y: -10, z: 6.65, floorId: 'study' },
  { x: 5.35, y: -20, z: 3.3, floorId: 'meridian' },
  { x: -10, y: -30, z: 15, floorId: 'gallery' },
  { x: -270, y: -54.97, z: 230, floorId: 'city' },
  { x: -270, y: -54.97, z: 221, floorId: 'city' },
  { x: -270, y: -54.97, z: 204, floorId: 'city' },
  { x: 24, y: -29.96, z: 0, floorId: 'grounds' },
];

export function floorIdForHeight(y: number): string {
  return floorForHeight(y).id;
}

export function expectedFloorY(floorId: string): number | null {
  if (floorId === 'city') return CITY_FLOOR_Y;
  const floor = FLOOR_VOLUMES.find((item) => item.id === floorId);
  return floor?.floorY ?? null;
}

export const FLOOR_BAND_M = 0.45;

/** Lift a same-floor pose back onto authored support after navmesh contact.
 * Drops beyond the 0.45 m floor band stay unsapped so the guard can reject them. */
export function snapFeetToSupport(world: CollisionWorld, p: FootPose): FootPose {
  const expected = expectedFloorY(p.floorId);
  if (expected == null) return p;
  if (Math.abs(p.y - expected) > FLOOR_BAND_M) return p;
  const support = floorSupportY(world, p.x, p.z, expected);
  if (support == null) return p;
  const delta = Math.abs(p.y - support);
  // Leave ordinary navmesh contact alone so slidingSpeed is not fought every frame.
  if (delta < 0.08 || delta > FLOOR_BAND_M) return p;
  return { ...p, y: support };
}

const FLAT_SUPPORT_M = 0.04;
const STAIR_STEP_M = 0.12;

/** One authoritative foot pose. Horizontal wall contact never changes Y. */
export function authoritativeFeet(
  world: CollisionWorld,
  proposed: FootPose,
  last: FootPose,
): FootPose {
  const expected = expectedFloorY(proposed.floorId);
  const support = expected == null ? null : floorSupportY(world, proposed.x, proposed.z, expected);
  const wallNow = capsuleHitsWalls(world, { ...proposed, y: last.y });
  const wallAhead = capsuleHitsWalls(world, proposed);
  if (wallNow || wallAhead) {
    return { ...proposed, y: last.y };
  }
  if (support == null) return proposed;
  const supportDelta = Math.abs(support - last.y);
  const expectedFlat = expected != null && Math.abs(support - expected) <= FLAT_SUPPORT_M;
  if (expectedFlat || supportDelta < STAIR_STEP_M) {
    return { ...proposed, y: support };
  }
  return { ...proposed, y: support };
}

function finitePose(p: FootPose): boolean {
  return [p.x, p.y, p.z].every(Number.isFinite) && p.floorId.length > 0;
}

function barycentricY(
  tri: Triangle,
  x: number,
  z: number,
): number | null {
  const v0x = tri.cx - tri.ax;
  const v0z = tri.cz - tri.az;
  const v1x = tri.bx - tri.ax;
  const v1z = tri.bz - tri.az;
  const v2x = x - tri.ax;
  const v2z = z - tri.az;
  const dot00 = v0x * v0x + v0z * v0z;
  const dot01 = v0x * v1x + v0z * v1z;
  const dot02 = v0x * v2x + v0z * v2z;
  const dot11 = v1x * v1x + v1z * v1z;
  const dot12 = v1x * v2x + v1z * v2z;
  const denom = dot00 * dot11 - dot01 * dot01;
  if (Math.abs(denom) < 1e-12) return null;
  const u = (dot11 * dot02 - dot01 * dot12) / denom;
  const v = (dot00 * dot12 - dot01 * dot02) / denom;
  if (u < -1e-5 || v < -1e-5 || u + v > 1 + 1e-5) return null;
  return tri.ay + v * (tri.by - tri.ay) + u * (tri.cy - tri.ay);
}

export function floorSupportY(world: CollisionWorld, x: number, z: number, nearY: number): number | null {
  let best: number | null = null;
  let bestDelta = FLOOR_SUPPORT_TOLERANCE_M;
  for (const tri of world.floors) {
    const y = barycentricY(tri, x, z);
    if (y == null) continue;
    const delta = Math.abs(y - nearY);
    if (delta <= bestDelta) {
      best = y;
      bestDelta = delta;
    }
  }
  return best;
}

function closestPointOnTriangle(
  px: number,
  py: number,
  pz: number,
  tri: Triangle,
): [number, number, number] {
  const abx = tri.bx - tri.ax;
  const aby = tri.by - tri.ay;
  const abz = tri.bz - tri.az;
  const acx = tri.cx - tri.ax;
  const acy = tri.cy - tri.ay;
  const acz = tri.cz - tri.az;
  const apx = px - tri.ax;
  const apy = py - tri.ay;
  const apz = pz - tri.az;
  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return [tri.ax, tri.ay, tri.az];
  const bpx = px - tri.bx;
  const bpy = py - tri.by;
  const bpz = pz - tri.bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return [tri.bx, tri.by, tri.bz];
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    return [tri.ax + v * abx, tri.ay + v * aby, tri.az + v * abz];
  }
  const cpx = px - tri.cx;
  const cpy = py - tri.cy;
  const cpz = pz - tri.cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return [tri.cx, tri.cy, tri.cz];
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    return [tri.ax + w * acx, tri.ay + w * acy, tri.az + w * acz];
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return [tri.bx + w * (tri.cx - tri.bx), tri.by + w * (tri.cy - tri.by), tri.bz + w * (tri.cz - tri.bz)];
  }
  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  return [tri.ax + abx * v + acx * w, tri.ay + aby * v + acy * w, tri.az + abz * v + acz * w];
}

export function capsuleHitsWalls(world: CollisionWorld, p: FootPose): boolean {
  const samples = [0.35, 0.9, 1.45];
  const radius = CAPSULE_RADIUS_M;
  for (const height of samples) {
    const px = p.x;
    const py = p.y + height;
    const pz = p.z;
    for (const tri of world.walls) {
      const minY = Math.min(tri.ay, tri.by, tri.cy);
      const maxY = Math.max(tri.ay, tri.by, tri.cy);
      if (py < minY - radius || py > maxY + radius) continue;
      const [cx, cy, cz] = closestPointOnTriangle(px, py, pz, tri);
      const dx = px - cx;
      const dy = py - cy;
      const dz = pz - cz;
      if (dx * dx + dy * dy + dz * dz < radius * radius) return true;
    }
  }
  return false;
}

/** Contact normal near the last validated capsule; never changes capsule radius. */
export function wallSlideNormal(world: CollisionWorld, from: FootPose, to: FootPose): { x: number; z: number } | null {
  const limit = CAPSULE_RADIUS_M + Math.min(0.3, Math.hypot(to.x - from.x, to.z - from.z)) + 0.03;
  let best = limit * limit;
  let normal: { x: number; z: number } | null = null;
  for (const height of [0.35, 0.9, 1.45]) {
    const py = from.y + height;
    for (const tri of world.walls) {
      if (py < Math.min(tri.ay, tri.by, tri.cy) - limit || py > Math.max(tri.ay, tri.by, tri.cy) + limit) continue;
      if (from.x < Math.min(tri.ax, tri.bx, tri.cx) - limit || from.x > Math.max(tri.ax, tri.bx, tri.cx) + limit ||
          from.z < Math.min(tri.az, tri.bz, tri.cz) - limit || from.z > Math.max(tri.az, tri.bz, tri.cz) + limit) continue;
      const [cx, cy, cz] = closestPointOnTriangle(from.x, py, from.z, tri);
      const dx = from.x - cx;
      const dy = py - cy;
      const dz = from.z - cz;
      const distance = dx * dx + dy * dy + dz * dz;
      const horizontal = Math.hypot(dx, dz);
      if (distance >= best || horizontal < 1e-6) continue;
      const nx = dx / horizontal;
      const nz = dz / horizontal;
      if ((to.x - from.x) * nx + (to.z - from.z) * nz >= 0) continue;
      best = distance;
      normal = { x: nx, z: nz };
    }
  }
  return normal;
}

export function poseIsSafe(world: CollisionWorld, p: FootPose): boolean {
  if (!finitePose(p) || world.floors.length === 0) return false;
  const expected = expectedFloorY(p.floorId);
  if (expected == null) return false;
  if (Math.abs(p.y - expected) > FLOOR_BAND_M) return false;
  const support = floorSupportY(world, p.x, p.z, expected);
  if (support == null) return false;
  if (capsuleHitsWalls(world, p)) return false;
  return true;
}

export function sweepIsSafe(world: CollisionWorld, from: FootPose, to: FootPose): boolean {
  const groundsSwap =
    (from.floorId === 'gallery' && to.floorId === 'grounds') ||
    (from.floorId === 'grounds' && to.floorId === 'gallery');
  if (from.floorId !== to.floorId && !groundsSwap) return false;
  const dist = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  const steps = Math.max(1, Math.ceil(dist / SWEEP_STEP_M));
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const sample: FootPose = {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
      z: from.z + (to.z - from.z) * t,
      floorId: t < 0.5 ? from.floorId : to.floorId,
    };
    if (!poseIsSafe(world, sample)) return false;
  }
  return true;
}

export function isTeleportTarget(p: FootPose): boolean {
  return TELEPORT_TARGETS.some(
    (target) =>
      target.floorId === p.floorId &&
      Math.hypot(target.x - p.x, target.z - p.z) < 0.45 &&
      Math.abs(target.y - p.y) < 0.45,
  );
}

export function transitionIsSafe(world: CollisionWorld, from: FootPose, to: FootPose): boolean {
  if (!poseIsSafe(world, to)) return false;
  if (isTeleportTarget(to)) return true; // explicit named safe destination, even across a same-floor wall
  return from.floorId === to.floorId && sweepIsSafe(world, from, to);
}

export function headNearWall(world: CollisionWorld, x: number, y: number, z: number): boolean {
  const radius = 0.22;
  for (const tri of world.walls) {
    const [cx, cy, cz] = closestPointOnTriangle(x, y, z, tri);
    const dx = x - cx;
    const dy = y - cy;
    const dz = z - cz;
    if (dx * dx + dy * dy + dz * dz < radius * radius) return true;
  }
  return false;
}
