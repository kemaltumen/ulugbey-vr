/** Engine-independent math/state helpers from the Quest polish package.
 * Angles are degrees; no duplicated astronomy or catalogue values. */
export type V3 = readonly [number, number, number];
export type Horizontal = { azDeg: number; altDeg: number };
export type MarkerInput = {
  id: number;
  hip: number | null;
  name: string;
  zijNo: number;
  mag: number;
  horizontal: Horizontal;
  featured: boolean;
};
export type Marker = MarkerInput & {
  direction: V3;
  label: string;
  angleDeg: number;
  showLabel: boolean;
};

export const SPEED_PRESETS = { precision: 1.2, medium: 2.4, normal: 3.2 } as const;
export type SpeedPresetId = keyof typeof SPEED_PRESETS;

export const QUEST_POLISH = Object.freeze({
  defaultSpeed: 'medium' as const,
  markerVisualDiameterDeg: 0.62,
  markerHitRadiusDeg: 1.55,
  markerHysteresisDeg: 0.45,
  markerLabelSeparationDeg: 3.5,
  markerMaxLabels: 18,
  panelDistanceM: 1.4,
  panelMinDistanceM: 1.3,
  panelMaxDistanceM: 1.5,
  panelWidthM: 1.04,
  panelMaxHeightM: 0.57,
  panelDropM: 0.18,
  hitTargetMinM: 0.065,
  milkyStrength: 0.022,
  followDeadzoneM: 0.28,
  followYawDeadzoneRad: 0.32,
  followHysteresisRad: 0.18,
  followLerp: 6.5,
  cityOrigin: [-270, -55, 216] as V3,
  cityGroundY: -55,
});

export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function unit(v: V3): V3 {
  const n = Math.hypot(v[0], v[1], v[2]);
  if (!(n > 0)) throw new Error('zero direction');
  return [v[0] / n, v[1] / n, v[2] / n];
}

export const angle = (a: V3, b: V3): number =>
  (Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))) * 180) / Math.PI;

export function azAltDirection(p: Horizontal): V3 {
  const az = (p.azDeg * Math.PI) / 180;
  const alt = (p.altDeg * Math.PI) / 180;
  // North = -Z, east = +X, Y up. Matches horizontalToDirection at radius 1.
  return [Math.cos(alt) * Math.sin(az), Math.sin(alt), -Math.cos(alt) * Math.cos(az)];
}

export function visibleMarkers(
  entries: readonly MarkerInput[],
  view: V3,
  selected: number | null,
  hover: number | null,
  fovDeg = 100,
  blocked: (d: V3) => boolean = () => false,
): Marker[] {
  const unique = new Set<number>();
  const result: Marker[] = [];
  for (const s of entries) {
    if (
      !Number.isFinite(s.horizontal.azDeg) ||
      !Number.isFinite(s.horizontal.altDeg) ||
      s.horizontal.altDeg < 0 ||
      unique.has(s.id)
    ) {
      continue;
    }
    unique.add(s.id);
    const d = azAltDirection(s.horizontal);
    const a = angle(d, view);
    if (a > fovDeg / 2 + 4 || blocked(d)) continue;
    result.push({
      ...s,
      direction: d,
      label: s.name.trim() || `Zîc U${s.zijNo}`,
      angleDeg: a,
      showLabel: true,
    });
  }
  const priority = (s: Marker): number =>
    s.id === selected ? 0 : s.id === hover ? 1 : s.featured ? 2 : 3;
  result.sort(
    (a, b) =>
      priority(a) - priority(b) || a.mag - b.mag || a.angleDeg - b.angleDeg || a.id - b.id,
  );
  return result;
}

export function pickMarker(
  entries: readonly Marker[],
  ray: V3,
  occluded: (d: V3) => boolean = () => false,
): Marker | null {
  let best: Marker | null = null;
  let score: number = QUEST_POLISH.markerHitRadiusDeg;
  for (const s of entries) {
    const a = angle(ray, s.direction);
    if (a < score && !occluded(s.direction)) {
      best = s;
      score = a;
    }
  }
  return best;
}

export function stepStar(
  ids: readonly number[],
  selected: number | null,
  delta: 1 | -1,
): number | null {
  if (ids.length === 0) return null;
  const i = selected === null ? -1 : ids.indexOf(selected);
  if (i < 0) return delta === 1 ? (ids[0] ?? null) : (ids[ids.length - 1] ?? null);
  return ids[(i + delta + ids.length) % ids.length] ?? null;
}

export function horizontalSeparation(a: Horizontal, b: Horizontal): number {
  return angle(azAltDirection(a), azAltDirection(b));
}

export function formatHorizontal(p: Horizontal | null): string {
  if (p == null) return 'Doğrulanmış kayıt yok';
  const fmt = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${fmt.format(p.azDeg)}° A · ${fmt.format(p.altDeg)}° Y`;
}

export const CITY_ZONE = {
  spawn: [0, 0.03, 14] as V3,
  market: [0, 0.03, 5] as V3,
  north: [0, 0.03, -12] as V3,
  navBounds: { minX: -3.5, maxX: 3.5, minZ: -17.5, maxZ: 17.5, floorY: 0.03 },
};

export function cityFloorWorldY(): number {
  return QUEST_POLISH.cityOrigin[1] + CITY_ZONE.navBounds.floorY;
}

export function cityWorldPoint(local: V3): V3 {
  return [
    QUEST_POLISH.cityOrigin[0] + local[0],
    QUEST_POLISH.cityOrigin[1] + local[1],
    QUEST_POLISH.cityOrigin[2] + local[2],
  ];
}

export function inCityZone(x: number, z: number): boolean {
  const ox = QUEST_POLISH.cityOrigin[0];
  const oz = QUEST_POLISH.cityOrigin[2];
  return (
    x >= ox + CITY_ZONE.navBounds.minX - 0.4 &&
    x <= ox + CITY_ZONE.navBounds.maxX + 0.4 &&
    z >= oz + CITY_ZONE.navBounds.minZ - 0.4 &&
    z <= oz + CITY_ZONE.navBounds.maxZ + 0.4
  );
}

export type RidePhase = 'idle' | 'mounted' | 'moving' | 'arrived' | 'dismounting';

export function rideTransition(
  state: RidePhase,
  event: 'board' | 'go' | 'stop' | 'exit' | 'reset',
): RidePhase {
  if (event === 'reset') return 'idle';
  if (state === 'idle' && event === 'board') return 'mounted';
  if ((state === 'mounted' || state === 'arrived') && event === 'go') return 'moving';
  if (state === 'moving' && event === 'stop') return 'arrived';
  if ((state === 'mounted' || state === 'arrived') && event === 'exit') return 'dismounting';
  return state;
}

export function speedValue(id: string): number {
  if (id === 'precision') return SPEED_PRESETS.precision;
  if (id === 'normal') return SPEED_PRESETS.normal;
  return SPEED_PRESETS.medium;
}

export function speedLabel(id: string): string {
  if (id === 'precision') return 'Hassas';
  if (id === 'normal') return 'Hızlı';
  return 'Normal';
}

export function clampStick(x: number, y: number): { x: number; y: number; mag: number } {
  const mag = Math.hypot(x, y);
  if (!(mag > 0)) return { x: 0, y: 0, mag: 0 };
  if (mag <= 1) return { x, y, mag };
  return { x: x / mag, y: y / mag, mag: 1 };
}

export function wrapAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
