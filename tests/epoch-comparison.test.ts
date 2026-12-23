import { describe, expect, it } from 'vitest';
import { gregorianJulianDay, HISTORICAL_EPOCH, todayEpoch, seasonalEpoch, propagateAtEpoch, compareStar, horizontalSeparationDeg } from '../src/science/epoch-comparison.js';
import { julianDayJulianCalendar, propagateStar, type CatalogStar } from '../src/science/m1-sky.js';
const polaris: CatalogStar = {id:11767,hip:11767,proper:'Polaris',bayer:'Alpha UMi',raHoursJ2000:2.5303,decDegJ2000:89.2641,pmRaMasYr:44.22,pmDecMasYr:-11.74,mag:1.97,colorIndexBV:0.636};
describe('M1.2 epoch comparison',()=>{
 it('keeps J2000 and historical calendar conversion correct',()=>{
  expect(gregorianJulianDay(2000,1,1,12)).toBe(2451545);
  expect(gregorianJulianDay(1437,7,14,17.535)).toBeCloseTo(julianDayJulianCalendar(1437,7,5,17.535),8);
  expect(propagateAtEpoch(polaris,HISTORICAL_EPOCH)).toEqual(propagateStar(polaris));
 });
 it('uses Samarkand LMT date rather than browser timezone',()=>{
  expect(todayEpoch(new Date('2026-12-22T21:00:00Z')).date).toBe('2026-12-23');
  expect(todayEpoch(new Date('2026-12-22T21:00:00Z')).jdUt).toBeCloseTo(gregorianJulianDay(2026,12,23,17.535),8);
  expect(seasonalEpoch(new Date('2026-12-22T21:00:00Z')).date).toBe('2026-07-14');
 });
 it('computes symmetric spherical distances and preserves star identity',()=>{
  const c=compareStar(polaris,todayEpoch(new Date('2026-12-23T10:00:00Z')));
  expect(c.historical.catalog.id).toBe(c.modern.catalog.id);
  expect(c.separationDeg).toBeGreaterThan(0);
  expect(c.separationDeg).toBeLessThanOrEqual(180);
  expect(horizontalSeparationDeg(c.modern,c.historical)).toBeCloseTo(c.separationDeg,10);
  expect(horizontalSeparationDeg(c.historical,c.historical)).toBeCloseTo(0,10);
 });
});
