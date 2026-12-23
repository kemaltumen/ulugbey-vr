import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FEATURED_STARS } from '../src/science/featured-stars.js';
import { moonDirection, sunDirection } from '../src/science/ephemeris.js';
import { measurementsToCsv, formatAngle } from '../src/science/measurements.js';
import { resolveSafePose } from '../src/science/movement-safety.js';
import { M1_OBSERVATION } from '../src/science/m1-observation.js';
import { lookFromDirection, separationFromLooks } from '../src/science/look-measure.js';
import { nasaCelestialUvFromRaDec, raDecFromNasaCelestialUv } from '../src/science/milky-way.js';
import { interpolateHistoricalToToday } from '../src/science/sky-clock.js';
import { propagateStar, type CatalogStar } from '../src/science/m1-sky.js';

interface CatalogFile {
  stars: CatalogStar[];
}

const STELLARIUM_1437: Record<string, { azDeg: number; altDeg: number }> = {
  Polaris: { azDeg: 4.76355941551719, altDeg: 38.87321696041323 },
  Vega: { azDeg: 93.81383902649128, altDeg: 80.42430977317977 },
  Deneb: { azDeg: 69.05303413895534, altDeg: 57.71304129483648 },
  Arcturus: { azDeg: 266.1979479477949, altDeg: 40.72572393677946 },
  Rasalhague: { azDeg: 190.88148869778482, altDeg: 63.09494574102386 },
  Antares: { azDeg: 202.84047284179647, altDeg: 21.73638169918628 },
  Spica: { azDeg: 249.55832280454078, altDeg: 11.005361998319474 },
};

describe('completion science and safety', () => {
  it('keeps the seven featured HIP identities', () => {
    expect(FEATURED_STARS.map((star) => star.hip)).toEqual([
      91262, 102098, 69673, 86032, 80763, 65474, 11767,
    ]);
  });

  it('computes bounded solar and lunar directions', () => {
    const sun = sunDirection(M1_OBSERVATION.julianDayUt);
    const moon = moonDirection(M1_OBSERVATION.julianDayUt);
    expect(sun.raDeg).toBeGreaterThanOrEqual(0);
    expect(sun.raDeg).toBeLessThan(360);
    expect(moon.illuminatedFraction).toBeGreaterThanOrEqual(0);
    expect(moon.illuminatedFraction).toBeLessThanOrEqual(1);
  });

  it('restores a fallen player to the last safe roof pose', () => {
    const result = resolveSafePose(
      { x: 11, y: -4, z: 4 },
      { x: 11, y: 0, z: 4 },
    );
    expect(result.restored).toBe(true);
    expect(result.pose.y).toBe(0);
  });

  it('slides a roof pose back inside the cylinder instead of falling through', () => {
    const result = resolveSafePose(
      { x: 40, y: 0.2, z: 0 },
      { x: 11, y: 0, z: 4 },
    );
    expect(result.restored).toBe(false);
    expect(result.slid).toBe(true);
    expect(Math.hypot(result.pose.x, result.pose.z)).toBeLessThan(21.4);
  });

  it('measures look separation and keeps NASA UV mapping invertible', () => {
    const north = lookFromDirection(0, 1, 0);
    const east = lookFromDirection(1, 0, 0);
    expect(north.altDeg).toBeCloseTo(90, 6);
    expect(separationFromLooks(north, east)).toBeCloseTo(90, 5);
    const uv = nasaCelestialUvFromRaDec(0, 0);
    const back = raDecFromNasaCelestialUv(uv.u, uv.v);
    expect(back.raDeg).toBeCloseTo(0, 6);
    expect(back.decDeg).toBeCloseTo(0, 6);
    expect(interpolateHistoricalToToday(0).jdUt).toBe(M1_OBSERVATION.julianDayUt);
  });

  it('formats angles and CSV without inventing rows', () => {
    expect(formatAngle(1.5)).toContain('1°');
    const csv = measurementsToCsv([]);
    expect(csv.split('\n')).toHaveLength(1);
  });

  it('matches Stellarium 26.3 geometric az/alt for the seven featured stars', () => {
    const catalog = JSON.parse(
      readFileSync(resolve('public/data/m1_bright_stars.json'), 'utf8'),
    ) as CatalogFile;
    for (const featured of FEATURED_STARS) {
      const star = catalog.stars.find((item) => item.hip === featured.hip);
      const expected = STELLARIUM_1437[featured.name];
      expect(star).toBeDefined();
      expect(expected).toBeDefined();
      if (star == null || expected == null) {
        continue;
      }
      const propagated = propagateStar(star);
      const azDelta = Math.abs(((propagated.azDeg - expected.azDeg + 540) % 360) - 180);
      expect(azDelta).toBeLessThan(0.08);
      expect(Math.abs(propagated.altDeg - expected.altDeg)).toBeLessThan(0.05);
    }
  });
});
