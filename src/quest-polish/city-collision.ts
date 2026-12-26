import type { Triangle } from '../heritage-education/observatory-collision.js';
import { QUEST_POLISH } from './quest-polish.js';

interface BoxCollider {
  center: readonly [number, number, number];
  size: readonly [number, number, number];
}

const CITY_BOXES: readonly BoxCollider[] = [
  { center: [-3.5, 1.53, 0], size: [0.15, 3, 35] },
  { center: [3.5, 1.53, 0], size: [0.15, 3, 35] },
  { center: [0, 1.53, -17.5], size: [7, 3, 0.15] },
  { center: [0, 1.53, 17.5], size: [7, 3, 0.15] },
];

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

function boxWalls(box: BoxCollider, ox: number, oy: number, oz: number, out: Triangle[]): void {
  const hx = box.size[0] / 2;
  const hy = box.size[1] / 2;
  const hz = box.size[2] / 2;
  const cx = ox + box.center[0];
  const cy = oy + box.center[1];
  const cz = oz + box.center[2];
  const x0 = cx - hx;
  const x1 = cx + hx;
  const y0 = cy - hy;
  const y1 = cy + hy;
  const z0 = cz - hz;
  const z1 = cz + hz;
  pushQuad(out, [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]);
  pushQuad(out, [x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1]);
  pushQuad(out, [x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]);
  pushQuad(out, [x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]);
}

export function cityWallTriangles(): Triangle[] {
  const out: Triangle[] = [];
  const ox = QUEST_POLISH.cityOrigin[0];
  const oy = QUEST_POLISH.cityOrigin[1];
  const oz = QUEST_POLISH.cityOrigin[2];
  for (const box of CITY_BOXES) {
    boxWalls(box, ox, oy, oz, out);
  }
  return out;
}

export function cityFloorTriangles(): Triangle[] {
  const ox = QUEST_POLISH.cityOrigin[0];
  const oz = QUEST_POLISH.cityOrigin[2];
  const y = QUEST_POLISH.cityOrigin[1] + 0.03;
  const x0 = ox - 3.5;
  const x1 = ox + 3.5;
  const z0 = oz - 17.5;
  const z1 = oz + 17.5;
  return [
    { ax: x0, ay: y, az: z0, bx: x1, by: y, bz: z0, cx: x1, cy: y, cz: z1 },
    { ax: x0, ay: y, az: z0, bx: x1, by: y, bz: z1, cx: x0, cy: y, cz: z1 },
  ];
}
