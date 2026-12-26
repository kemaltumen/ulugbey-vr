import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SPEED_PRESETS,
  azAltDirection,
  horizontalSeparation,
  pickMarker,
  rideTransition,
  stepStar,
  visibleMarkers,
} from '../src/quest-polish/quest-polish.js';
import { WorldLockedPanel, targetPanelPose } from '../src/quest-polish/spatial-panel.js';
import { headerDateLine } from '../src/quest-polish/star-science.js';
import { cityFloorTriangles, cityWallTriangles } from '../src/quest-polish/city-collision.js';
import { StarPickIndex } from '../src/quest-polish/star-pick.js';
import { clampStick } from '../src/quest-polish/quest-polish.js';
import { groundsFloorTriangles } from '../src/heritage-education/grounds-collision.js';

const row = (
  id: number,
  az: number,
  alt: number,
  featured = false,
) => ({
  id,
  hip: id,
  name: `Star ${id}`,
  zijNo: id,
  mag: 2,
  horizontal: { azDeg: az, altDeg: alt },
  featured,
});

describe('quest polish helpers', () => {
  it('keeps north/-Z and zenith conventions', () => {
    expect(azAltDirection({ azDeg: 0, altDeg: 0 })).toEqual([0, 0, -1]);
    expect(azAltDirection({ azDeg: 90, altDeg: 0 })[0]).toBeGreaterThan(0.999);
    expect(azAltDirection({ azDeg: 0, altDeg: 90 })[1]).toBeGreaterThan(0.999);
  });

  it('culls horizon, duplicates, and occluded markers', () => {
    const markers = visibleMarkers(
      [row(1, 0, 1, true), row(1, 0, 2), row(2, 0, -0.01), row(3, 180, 0), row(4, 30, 10)],
      [0, 0, -1],
      null,
      null,
      100,
      (d) => d[0] > 0.4,
    );
    expect(markers.map((item) => item.id)).toEqual([1]);
    expect(markers[0]?.showLabel).toBe(true);
  });

  it('picks the nearest unoccluded star and steps a list', () => {
    const markers = visibleMarkers([row(1, 0, 5), row(2, 1, 5)], [0, 0, -1], null, null);
    expect(pickMarker(markers, azAltDirection({ azDeg: 0.9, altDeg: 5 }))?.id).toBe(2);
    expect(pickMarker(markers, [0, 0, 1])).toBeNull();
    expect(stepStar([2, 4, 6], 2, -1)).toBe(6);
    expect(Math.abs(horizontalSeparation({ azDeg: 359, altDeg: 0 }, { azDeg: 1, altDeg: 0 }) - 2)).toBeLessThan(1e-6);
  });

  it('keeps ride transitions and speed presets', () => {
    expect(rideTransition('idle', 'go')).toBe('idle');
    expect(rideTransition('mounted', 'go')).toBe('moving');
    expect(rideTransition('moving', 'exit')).toBe('moving');
    expect(SPEED_PRESETS.normal).toBe(3.2);
    expect(SPEED_PRESETS.precision).toBe(1.2);
    expect(SPEED_PRESETS.medium).toBe(2.4);
  });

  it('places a world-locked panel 1.2 m ahead and does not follow later motion', () => {
    const pose = targetPanelPose({
      headX: 11,
      headY: 1.65,
      headZ: 4,
      headYaw: Math.PI,
      blocked: () => false,
    });
    const dist = Math.hypot(pose.x - 11, pose.z - 4);
    expect(dist).toBeCloseTo(1.2, 5);
    expect(pose.y).toBeCloseTo(1.47, 5);
    const lock = new WorldLockedPanel();
    const first = lock.place({
      headX: 11,
      headY: 1.65,
      headZ: 4,
      headYaw: Math.PI,
      blocked: () => false,
    });
    expect(lock.isPlaced()).toBe(true);
    expect(lock.pose().x).toBeCloseTo(first.x, 5);
    expect(lock.pose().z).toBeCloseTo(first.z, 5);
  });

  it('updates the default 1437 header and builds city collision', () => {
    expect(headerDateLine('1437', 0, 'historical')).toBe(
      'Semerkant · 5 Temmuz 1437 · Yerel saat 22:00',
    );
    expect(cityFloorTriangles()).toHaveLength(2);
    expect(cityWallTriangles().length).toBeGreaterThan(8);
  });

  it('keeps every visible menu button wired and uses the reduced Milky Way strength', () => {
    const ui = readFileSync(resolve('public/ui/m1-observe.uikitml'), 'utf8');
    const handlers = readFileSync(resolve('src/systems/m1-ui-system.ts'), 'utf8');
    const ids = [...ui.matchAll(/id="((?:Btn_|Nav_)[^"]+)"/g)].map((match) => match[1]);
    expect(ids.length).toBeGreaterThan(55);
    for (const id of ids) {
      expect(handlers.includes(`'${id}'`), id).toBe(true);
    }
    expect(ui.includes('Btn_Names')).toBe(false);
    expect(ui.includes('Btn_TourStop')).toBe(true);
    expect(ui.includes('Btn_TourClose')).toBe(true);
    const sky = readFileSync(resolve('src/systems/m1-sky-system.ts'), 'utf8');
    expect(sky.includes('QUEST_POLISH.milkyStrength')).toBe(true);
    expect(sky.includes('buildNames')).toBe(false);
    expect(sky.includes('pickMeshes')).toBe(false);
    expect(sky.includes('0.12')).toBe(false);
  });

  it('picks catalog stars by angle, holds hysteresis, and ignores the horizon', () => {
    const index = new StarPickIndex();
    index.rebuild(
      [
        { id: 1, name: 'A', azDeg: 10, altDeg: 40 },
        { id: 2, name: 'B', azDeg: 11.2, altDeg: 40 },
        { id: 3, name: 'Low', azDeg: 10, altDeg: -2 },
      ],
      't1',
    );
    const ray = azAltDirection({ azDeg: 10.1, altDeg: 40 });
    expect(index.nearest(ray, () => false, null)?.id).toBe(1);
    const drifted = azAltDirection({ azDeg: 10.7, altDeg: 40 });
    expect(index.nearest(drifted, () => false, null)?.id).toBe(2);
    expect(index.nearest(drifted, () => false, 1)?.id).toBe(1);
    expect(index.nearest(azAltDirection({ azDeg: 10, altDeg: -1 }), () => false, null)).toBeNull();
    expect(index.get(3)).toBeUndefined();
  });

  it('clamps diagonal stick input and keeps grounds support outside the cylinder', () => {
    const stick = clampStick(0.8, 0.8);
    expect(stick.mag).toBeCloseTo(1, 5);
    const floors = groundsFloorTriangles();
    expect(floors.length).toBe(96);
    const inside = floors.some((tri) => {
      const cx = (tri.ax + tri.bx + tri.cx) / 3;
      const cz = (tri.az + tri.bz + tri.cz) / 3;
      return Math.hypot(cx, cz) < 18;
    });
    expect(inside).toBe(false);
  });
});
