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
import { SpatialPanelFollower, targetPanelPose } from '../src/quest-polish/spatial-panel.js';
import { headerDateLine } from '../src/quest-polish/star-science.js';
import { cityFloorTriangles, cityWallTriangles } from '../src/quest-polish/city-collision.js';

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
    expect(SPEED_PRESETS.normal).toBe(5);
    expect(SPEED_PRESETS.precision).toBe(1.2);
    expect(SPEED_PRESETS.medium).toBe(2.5);
  });

  it('places a following panel 1.3-1.5 m ahead and freezes on trigger', () => {
    const pose = targetPanelPose({
      headX: 11,
      headY: 1.65,
      headZ: 4,
      headYaw: Math.PI,
      triggerHeld: false,
      forceRecenter: true,
      blocked: () => false,
    });
    const dist = Math.hypot(pose.x - 11, pose.z - 4);
    expect(dist).toBeGreaterThanOrEqual(1.3);
    expect(dist).toBeLessThanOrEqual(1.5);
    expect(pose.y).toBeCloseTo(1.47, 5);
    const follow = new SpatialPanelFollower();
    const first = follow.update(0.016, {
      headX: 11,
      headY: 1.65,
      headZ: 4,
      headYaw: Math.PI,
      triggerHeld: false,
      forceRecenter: true,
      blocked: () => false,
    });
    const frozen = follow.update(0.016, {
      headX: 12.2,
      headY: 1.65,
      headZ: 4,
      headYaw: Math.PI,
      triggerHeld: true,
      forceRecenter: false,
      blocked: () => false,
    });
    expect(frozen.x).toBeCloseTo(first.x, 5);
  });

  it('updates the default 1437 header and builds city collision', () => {
    expect(headerDateLine('1437', 0, 'historical')).toBe(
      'Semerkant · 5 Temmuz 1437 · Yerel saat 22:00',
    );
    expect(cityFloorTriangles()).toHaveLength(2);
    expect(cityWallTriangles().length).toBeGreaterThan(8);
  });

  it('keeps every visible menu button wired and uses the 0.075 Milky Way strength', () => {
    const ui = readFileSync(resolve('public/ui/m1-observe.uikitml'), 'utf8');
    const launch = readFileSync(resolve('public/ui/m1-launch.uikitml'), 'utf8');
    const handlers = readFileSync(resolve('src/systems/m1-ui-system.ts'), 'utf8');
    const ids = [...ui.matchAll(/id="((?:Btn_|Nav_)[^"]+)"/g)].map((match) => match[1]);
    expect(ids.length).toBeGreaterThan(60);
    for (const id of ids) {
      expect(handlers.includes(`'${id}'`), id).toBe(true);
    }
    expect(launch.includes('Btn_ShowMenus')).toBe(true);
    expect(handlers.includes('Btn_ShowMenus')).toBe(true);
    const sky = readFileSync(resolve('src/systems/m1-sky-system.ts'), 'utf8');
    expect(sky.includes('skyStrength:{value:0.075}')).toBe(true);
    expect(sky.includes('0.075*(1-0.75*pollution)')).toBe(true);
    expect(sky.includes('0.12')).toBe(false);
  });
});
