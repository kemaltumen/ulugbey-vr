import { describe, expect, it } from 'vitest';
import { NavigationGuard, type FootPose } from '../src/heritage-education/navigation-guard.js';
import {
  authoritativeFeet,
  poseIsSafe,
  snapFeetToSupport,
  sweepIsSafe,
  transitionIsSafe,
  wallSlideNormal,
  type CollisionWorld,
  type Triangle,
} from '../src/heritage-education/observatory-collision.js';

const floors: Triangle[] = [
  { ax: -20, ay: 0, az: -20, bx: 20, by: 0, bz: -20, cx: 20, cy: 0, cz: 20 },
  { ax: -20, ay: 0, az: -20, bx: 20, by: 0, bz: 20, cx: -20, cy: 0, cz: 20 },
];
const wall: Triangle = {
  ax: 1.1,
  ay: 0,
  az: -1,
  bx: 1.1,
  by: 2,
  bz: -1,
  cx: 1.1,
  cy: 1,
  cz: 1,
};
const world: CollisionWorld = { floors, walls: [wall] };

function pose(x: number, z: number, y = 0, floorId = 'roof'): FootPose {
  return { x, y, z, floorId };
}

function adapter() {
  return {
    safe: (p: FootPose) => poseIsSafe(world, p),
    sweep: (from: FootPose, to: FootPose) => sweepIsSafe(world, from, to),
    transition: (from: FootPose, to: FootPose) => transitionIsSafe(world, from, to),
    slideNormal: (from: FootPose, to: FootPose) => wallSlideNormal(world, from, to),
  };
}

describe('navigation regression', () => {
  it('preserves tangential motion against a wall and allows reverse', () => {
    const physics = adapter();
    const start = pose(0.7, 0);
    expect(physics.safe(start)).toBe(true);
    const guard = new NavigationGuard(physics, start);
    const slid = guard.move(pose(0.95, 0.12));
    expect(physics.safe(slid)).toBe(true);
    expect(slid.x).toBeLessThan(0.82);
    expect(slid.z).toBeGreaterThan(0.05);
    const back = guard.move(pose(slid.x, slid.z - 0.08));
    expect(back.z).toBeLessThan(slid.z);
  });

  it('snaps a floor-band edge pose back onto support without hiding a drop', () => {
    const edge = pose(0, 0, -0.45);
    const snapped = snapFeetToSupport(world, edge);
    expect(snapped.y).toBe(0);
    expect(poseIsSafe(world, snapped)).toBe(true);
    expect(snapFeetToSupport(world, pose(0, 0, 0.013)).y).toBe(0.013);
    const guard = new NavigationGuard(adapter(), snapped);
    const back = guard.move(snapFeetToSupport(world, pose(0, -0.08, -0.45)));
    expect(back.z).toBeLessThan(-0.05);
    expect(back.y).toBe(0);
    expect(snapFeetToSupport(world, pose(0, 0, -1)).y).toBe(-1);
  });

  it('rejects a drop, NaN pose, and implicit floor change', () => {
    const guard = new NavigationGuard(adapter(), pose(0, 0));
    expect(guard.move(pose(0, 0, -1)).y).toBe(0);
    expect(guard.move({ x: Number.NaN, y: 0, z: 0, floorId: 'roof' }).x).toBe(0);
    expect(guard.move(pose(0, 0, -10, 'study')).floorId).toBe('roof');
  });

  it('keeps foot height unchanged during horizontal wall contact', () => {
    const last = pose(0.7, 0, 0);
    const proposed = pose(0.95, 0.04, -0.03);
    const locked = authoritativeFeet(world, proposed, last);
    expect(locked.y).toBe(0);
    expect(locked.x).toBe(0.95);
  });

  it('allows a named same-floor teleport even when a straight sweep would cross a wall', () => {
    const from = pose(-11, -4);
    const to = pose(11, 4);
    expect(transitionIsSafe(world, from, to)).toBe(true);
    expect(sweepIsSafe(world, from, pose(2, 0))).toBe(false);
    expect(transitionIsSafe(world, from, pose(2, 0))).toBe(false);
  });
});
