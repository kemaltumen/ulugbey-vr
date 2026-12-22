import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { M1_OBSERVATION } from '../src/science/m1-observation.js';
import {
  julianDayJulianCalendar,
  propagateStar,
  type CatalogStar,
} from '../src/science/m1-sky.js';

interface CatalogFile {
  stars: CatalogStar[];
}

describe('M1 scientific sky foundation', () => {
  it('declares Julian calendar and local mean time', () => {
    expect(M1_OBSERVATION.calendar).toBe('julian');
    expect(M1_OBSERVATION.timeScale).toBe('local-mean-time');
    const utHours = 22 - 66.975 / 15;
    expect(
      julianDayJulianCalendar(1437, 7, 5, utHours),
    ).toBeCloseTo(M1_OBSERVATION.julianDayUt, 6);
  });

  it('places Polaris off the pole in 1437', () => {
    const catalog = JSON.parse(
      readFileSync(resolve('public/data/m1_bright_stars.json'), 'utf8'),
    ) as CatalogFile;
    const polaris = catalog.stars.find((star) => star.proper === 'Polaris');
    expect(polaris).toBeDefined();
    const propagated = propagateStar(polaris as CatalogStar);
    const polarDistance = 90 - propagated.decDegDate;
    expect(polarDistance).toBeGreaterThan(3.4);
    expect(polarDistance).toBeLessThan(4.2);
    expect(propagated.altDeg).toBeGreaterThan(35);
    expect(propagated.altDeg).toBeLessThan(43);
  });

  it('keeps named validation stars in the catalog subset', () => {
    const catalog = JSON.parse(
      readFileSync(resolve('public/data/m1_bright_stars.json'), 'utf8'),
    ) as CatalogFile;
    for (const name of [
      'Polaris',
      'Vega',
      'Deneb',
      'Arcturus',
      'Rasalhague',
      'Antares',
      'Spica',
    ]) {
      expect(catalog.stars.some((star) => star.proper === name)).toBe(true);
    }
  });
});
