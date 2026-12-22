import { describe, expect, it } from 'vitest';
import { angularSeparationDeg } from '../src/science/angular.js';

describe('angularSeparationDeg', () => {
  it('returns 0 for identical horizontal coordinates', () => {
    expect(angularSeparationDeg(12, 34, 12, 34)).toBeCloseTo(0, 10);
  });

  it('returns 90 degrees between zenith and the horizon', () => {
    expect(angularSeparationDeg(0, 90, 0, 0)).toBeCloseTo(90, 8);
  });

  it('matches the secondary reference Vega az/alt catalog offset within 0.3 arcmin', () => {
    const separationArcmin =
      angularSeparationDeg(93.93, 80.42, 91.95, 80.08) * 60;
    expect(separationArcmin).toBeGreaterThan(28.3);
    expect(separationArcmin).toBeLessThan(29.0);
  });
});
