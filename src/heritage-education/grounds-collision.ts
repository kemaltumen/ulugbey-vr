import { GROUNDS_FLOOR_Y, GROUNDS_RADIUS_M } from '../science/movement-safety.js';
import type { Triangle } from './observatory-collision.js';

function pushQuad(
  out: Triangle[],
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  c: readonly [number, number, number],
  d: readonly [number, number, number],
): void {
  out.push(
    { ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], cx: c[0], cy: c[1], cz: c[2] },
    { ax: a[0], ay: a[1], az: a[2], bx: c[0], by: c[1], bz: c[2], cx: d[0], cy: d[1], cz: d[2] },
  );
}

/** Flat Kuhak pad around the observatory. Decorative terrain is not walkable.
 * The ring stays outside the cylinder so a gallery hole cannot snap to grounds. */
export function groundsFloorTriangles(): Triangle[] {
  const y = GROUNDS_FLOOR_Y;
  const inner = 21.15;
  const outer = GROUNDS_RADIUS_M;
  const steps = 48;
  const out: Triangle[] = [];
  for (let i = 0; i < steps; i += 1) {
    const a0 = (i / steps) * Math.PI * 2;
    const a1 = ((i + 1) / steps) * Math.PI * 2;
    const i0: [number, number, number] = [Math.cos(a0) * inner, y, Math.sin(a0) * inner];
    const i1: [number, number, number] = [Math.cos(a1) * inner, y, Math.sin(a1) * inner];
    const o0: [number, number, number] = [Math.cos(a0) * outer, y, Math.sin(a0) * outer];
    const o1: [number, number, number] = [Math.cos(a1) * outer, y, Math.sin(a1) * outer];
    pushQuad(out, i0, o0, o1, i1);
  }
  return out;
}

export function groundsWallTriangles(): Triangle[] {
  const y0 = GROUNDS_FLOOR_Y;
  const y1 = GROUNDS_FLOOR_Y + 2.4;
  const r = GROUNDS_RADIUS_M;
  const out: Triangle[] = [];
  pushQuad(out, [-r, y0, -r], [r, y0, -r], [r, y1, -r], [-r, y1, -r]);
  pushQuad(out, [r, y0, r], [-r, y0, r], [-r, y1, r], [r, y1, r]);
  pushQuad(out, [-r, y0, r], [-r, y0, -r], [-r, y1, -r], [-r, y1, r]);
  pushQuad(out, [r, y0, -r], [r, y0, r], [r, y1, r], [r, y1, -r]);
  return out;
}

/** Study navmesh hole under the reading table. Authored floor stays at Y=-10. */
export function studyHoleFloorTriangles(): Triangle[] {
  const y = -9.997;
  return [
    { ax: 10.4, ay: y, az: 3.4, bx: 14.2, by: y, bz: 3.4, cx: 14.2, cy: y, cz: 6.3 },
    { ax: 10.4, ay: y, az: 3.4, bx: 14.2, by: y, bz: 6.3, cx: 10.4, cy: y, cz: 6.3 },
  ];
}
