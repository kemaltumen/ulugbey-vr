import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  horizontalAngularSeparationDeg,
  measurementCsv,
  polarDistanceDeg,
  signedCircularDifferenceDeg,
  signedErrorDeg,
  summariseRepeated,
  type Measurement,
} from '../src/heritage-education/measurement.js';
import { NavigationGuard } from '../src/heritage-education/navigation-guard.js';
import {
  poseIsSafe,
  sweepIsSafe,
  transitionIsSafe,
  type CollisionWorld,
  type Triangle,
} from '../src/heritage-education/observatory-collision.js';
import { preserveTurkish } from '../src/heritage-education/content.js';

function sha256(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

const floor: Triangle = {
  ax: -2, ay: 0, az: -2,
  bx: 2, by: 0, bz: -2,
  cx: 0, cy: 0, cz: 2,
};
const wall: Triangle = {
  ax: 1.1, ay: 0, az: -1,
  bx: 1.1, by: 2, bz: -1,
  cx: 1.1, cy: 1, cz: 1,
};
const world: CollisionWorld = { floors: [floor], walls: [wall] };

describe('heritage education package', () => {
  it('keeps A09, Zic row count, and sixteen unique audio hashes', () => {
    expect(sha256(resolve('public/models/m1/a09.glb'))).toBe(
      '60464548decdef6c475de23528ef6a4becb6c9d0025b03d1f82b9a94a383aba4',
    );
    const zij = JSON.parse(readFileSync(resolve('public/data/ulughbeg-zij.json'), 'utf8')) as {
      count: number;
      rows: unknown[];
    };
    expect(zij.count).toBe(1018);
    expect(zij.rows).toHaveLength(1018);
    const audioDir = resolve('public/data/heritage-education/audio');
    const files = readdirSync(audioDir).filter((name) => name.endsWith('.mp3'));
    expect(files).toHaveLength(16);
    const hashes = new Set(files.map((name) => sha256(resolve(audioDir, name))));
    expect(hashes.size).toBe(16);
    const content = JSON.parse(
      readFileSync(resolve('public/data/heritage-education/content.tr.json'), 'utf8'),
    ) as { starCards: unknown[]; tour: unknown[]; quiz: unknown[]; experiments: unknown[] };
    expect(content.starCards).toHaveLength(7);
    expect(content.tour).toHaveLength(4);
    expect(content.quiz).toHaveLength(8);
    expect(content.experiments).toHaveLength(4);
    const raw = readFileSync(resolve('public/data/heritage-education/content.tr.json'), 'utf8');
    expect(raw.includes('Uluğ Bey')).toBe(true);
    expect(raw.includes('gökyüzü')).toBe(true);
    expect(raw.includes('usturlap')).toBe(true);
    expect(raw.includes('Semerkant')).toBe(true);
    expect(raw.includes('ölçüm')).toBe(true);
    expect(raw.includes('aksam')).toBe(false);
    expect(/\bgokyuzu\b/.test(raw)).toBe(false);
    expect(raw.includes('Ulug Bey')).toBe(false);
  });

  it('computes wrap-around angles, polar distance, CSV injection, and epoch distinction', () => {
    expect(signedCircularDifferenceDeg(1, 359)).toBeCloseTo(2, 9);
    expect(horizontalAngularSeparationDeg({ azDeg: 359, altDeg: 0 }, { azDeg: 1, altDeg: 0 })).toBeCloseTo(2, 9);
    expect(polarDistanceDeg(86.2)).toBeCloseTo(3.8, 9);
    expect(summariseRepeated([29, 30, 31]).mean).toBe(30);
    const row: Measurement = {
      id: '=1+1',
      recordedUtc: '2026-12-23T01:00:00Z',
      quantity: 'altitude',
      comparison: 'measurement-vs-computed',
      starHip: 91262,
      secondStarHip: null,
      observedDeg: 20,
      referenceDeg: 21,
      resolutionDeg: 0.2,
      frame: {
        calendar: 'julian',
        jdUt: 2246108.23,
        timeScale: 'LMT',
        latitudeDeg: 39.654,
        longitudeDeg: 66.975,
        refraction: 'none',
        coordinateSystem: 'horizontal',
        alignment: 'same-time',
        catalogSource: 'test',
      },
      secondFrame: null,
      instrumentId: 'quadrant',
      source: 'demo',
      qualityFlag: 'test',
      note: '=1+1',
    };
    const csv = measurementCsv([row]);
    expect(csv.includes('"\'=1+1"')).toBe(true);
    expect(() =>
      signedErrorDeg({ ...row, comparison: 'computed1437-vs-computedModern' }),
    ).toThrow();
    expect(preserveTurkish('Uluğ Bey')).toBe('Uluğ Bey');
    expect(preserveTurkish('akşam gökyüzü ölçüm usturlap Semerkant')).toBe(
      'akşam gökyüzü ölçüm usturlap Semerkant',
    );
  });

  it('rejects wall overlap, unsupported shaft poses, and unverified floor changes', () => {
    expect(poseIsSafe(world, { x: 0, y: 0, z: 0, floorId: 'roof' })).toBe(true);
    expect(poseIsSafe(world, { x: 1.05, y: 0, z: 0, floorId: 'roof' })).toBe(false);
    expect(poseIsSafe(world, { x: 8, y: 0, z: 0, floorId: 'roof' })).toBe(false);
    expect(poseIsSafe(world, { x: 0, y: Number.NaN, z: 0, floorId: 'roof' })).toBe(false);
    expect(sweepIsSafe(world, { x: 0, y: 0, z: 0, floorId: 'roof' }, { x: 0.2, y: 0, z: 0, floorId: 'roof' })).toBe(true);
    expect(
      transitionIsSafe(
        world,
        { x: 0, y: 0, z: 0, floorId: 'roof' },
        { x: 0, y: -10, z: 0, floorId: 'study' },
      ),
    ).toBe(false);
  });

  it('keeps NavigationGuard from promoting a fall or illegal floor transfer', () => {
    const safe = (p: { x: number; y: number; z: number; floorId: string }) =>
      Number.isFinite(p.y) &&
      p.x >= 0 &&
      p.x < 8 &&
      p.z >= 0 &&
      p.z < 8 &&
      !(p.x >= 3 && p.x <= 4 && p.z >= 3 && p.z <= 4) &&
      ((p.floorId === 'roof' && p.y === 0) || (p.floorId === 'gallery' && p.y === -10));
    const adapter = {
      safe,
      sweep: (a: { x: number; z: number }, b: { x: number; z: number }) =>
        Math.abs(a.x - b.x) < 2 && Math.abs(a.z - b.z) < 2 && !(a.x < 2 && b.x >= 2 && b.z < 2),
      transition: (_a: { floorId: string }, b: { floorId: string; x: number; z: number }) =>
        b.floorId === 'gallery' && b.x === 1 && b.z === 5,
    };
    const guard = new NavigationGuard(adapter, { x: 1, y: 0, z: 1, floorId: 'roof' });
    const blocked = guard.move({ x: 2.5, y: 0, z: 1, floorId: 'roof' });
    expect(blocked.x).toBeGreaterThanOrEqual(1);
    expect(blocked.x).toBeLessThan(2);
    expect(guard.move({ x: 1, y: -10, z: 1, floorId: 'gallery' }).floorId).toBe('roof');
    expect(guard.recover({ x: 1, y: -1000, z: 1, floorId: 'roof' }).y).toBe(0);
    expect(guard.teleport({ x: 3.5, y: -10, z: 3.5, floorId: 'gallery' }).floorId).toBe('roof');
    expect(guard.teleport({ x: 1, y: -10, z: 5, floorId: 'gallery' }).floorId).toBe('gallery');
  });
});
