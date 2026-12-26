import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { compareStar, HISTORICAL_EPOCH, propagateAtEpoch, todayEpoch } from '../src/science/epoch-comparison.js';
import { epochWithHourOffset } from '../src/science/sky-clock.js';
import { historicalCataloguePosition, compareZij, type ZijRow } from '../src/science/zij-comparison.js';
import { type CatalogStar } from '../src/science/m1-sky.js';

interface MenuPage {
  id: string;
  routes?: string[];
  controls?: string[];
}

interface MenuRoutes {
  pages: MenuPage[];
}

const polaris: CatalogStar = {
  id: 11767,
  hip: 11767,
  proper: 'Polaris',
  bayer: 'Alpha UMi',
  raHoursJ2000: 2.5303,
  decDegJ2000: 89.2641,
  pmRaMasYr: 44.22,
  pmDecMasYr: -11.74,
  mag: 1.97,
  colorIndexBV: 0.636,
};

describe('sky and menu contract', () => {
  it('maps every packaged Btn control once and keeps back/close', () => {
    const routes = JSON.parse(readFileSync(resolve('public/data/menu-routes.json'), 'utf8')) as MenuRoutes;
    const ui = readFileSync(resolve('public/ui/m1-observe.uikitml'), 'utf8');
    const packaged = routes.pages.flatMap((page) => page.controls ?? []);
    expect(new Set(packaged).size).toBe(packaged.length);
    expect(packaged.length).toBeGreaterThan(60);
    for (const id of packaged) {
      const matches = ui.split(`id="${id}"`).length - 1;
      expect(matches, id).toBe(1);
    }
    expect(ui.includes('id="Btn_MenuBack"')).toBe(true);
    expect(ui.includes('id="Btn_MenuClose"')).toBe(true);
    expect(ui.includes('id="Page_home"')).toBe(true);
    for (const page of routes.pages) {
      const count = (page.routes?.length ?? 0) + (page.controls?.length ?? 0);
      expect(count).toBeLessThanOrEqual(6);
    }
    const sky = readFileSync(resolve('src/systems/m1-sky-system.ts'), 'utf8');
    expect(sky.includes('depthTest:true')).toBe(true);
    expect(sky.includes('depthTest:false')).toBe(false);
    expect(sky.includes('AdditiveBlending')).toBe(false);
    expect(sky.includes('renderOrder=-1000')).toBe(true);
  });

  it('applies the same hour offset to both comparison epochs', () => {
    const modern = todayEpoch(new Date('2026-12-23T10:00:00Z'));
    const shiftedHistorical = epochWithHourOffset(HISTORICAL_EPOCH, 1);
    const shiftedModern = epochWithHourOffset(modern, 1);
    const base = compareStar(polaris, modern, HISTORICAL_EPOCH);
    const shifted = compareStar(polaris, shiftedModern, shiftedHistorical);
    expect(shifted.historical.azDeg).not.toBeCloseTo(base.historical.azDeg, 3);
    expect(propagateAtEpoch(polaris, shiftedHistorical).altDeg).toBeCloseTo(shifted.historical.altDeg, 8);
  });

  it('places Zij coordinates at the selected 1437 hour', () => {
    const row: ZijRow = {
      u: 1,
      hip: 11767,
      copied: false,
      longitudeDeg: 80,
      latitudeDeg: 66,
      identityFlag: 1,
      publishedDistanceArcmin: 12,
    };
    const base = historicalCataloguePosition(row, polaris, HISTORICAL_EPOCH);
    const later = historicalCataloguePosition(row, polaris, epochWithHourOffset(HISTORICAL_EPOCH, 1));
    expect(later.azDeg).not.toBeCloseTo(base.azDeg, 3);
    const residual = compareZij(row, polaris, epochWithHourOffset(HISTORICAL_EPOCH, 1));
    expect(residual.modern.altDeg).toBeCloseTo(
      propagateAtEpoch(polaris, epochWithHourOffset(HISTORICAL_EPOCH, 1)).altDeg,
      8,
    );
  });
});
