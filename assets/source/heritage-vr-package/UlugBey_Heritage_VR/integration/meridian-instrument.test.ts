import { describe, expect, it } from 'vitest';
import { cartPose, millimetresPerArcminute, MERIDIAN_RADIUS_M, upperCulmination } from '../src/science/meridian-instrument.js';
import { type PropagatedStar } from '../src/science/m1-sky.js';
describe('historically grounded meridian model', () => {
  it('clamps and lies on a 40.2 m circle', () => {
    expect(cartPose(0).altitudeDeg).toBe(19);
    expect(cartPose(90).altitudeDeg).toBe(80);
    for (const a of [19, 30, 44, 65, 80]) {
      const p = cartPose(a).position;
      expect(Math.hypot(p[1] - 0.055, p[2] + 19)).toBeCloseTo(MERIDIAN_RADIUS_M, 8);
    }
    expect(millimetresPerArcminute()).toBeCloseTo(11.693, 2);
  });
  it('uses meridian culmination, not current altitude', () => {
    const s = { raDegDate: 90, decDegDate: 0 } as PropagatedStar;
    const transit = upperCulmination(s);
    expect(transit.altDeg).toBeCloseTo(50.346, 6);
    expect(transit.measurable).toBe(true);
    expect(upperCulmination({...s, decDegDate: 85}).measurable).toBe(false);
  });
});
