import { M1_OBSERVATION } from './m1-observation.js';
import { equatorialToHorizontal, type PropagatedStar } from './m1-sky.js';
export const MERIDIAN_RADIUS_M = 40.2;
export const MIN_ALTITUDE_DEG = 19;
export const MAX_ALTITUDE_DEG = 80;
export const DEFAULT_CART_ALTITUDE_DEG = 44;
export const DEG = Math.PI / 180;
/** Interpretative reconstruction matching the documented arc radius and likely 19â€“80 degree range.
 * glTF axes: X east, Y up, Z south. Centre is [0,0,-19]. */
export function cartPose(altitudeDeg: number) {
  const altitude = Math.max(MIN_ALTITUDE_DEG, Math.min(MAX_ALTITUDE_DEG, altitudeDeg));
  const t = altitude * DEG;
  return { altitudeDeg: altitude, position: [0, -MERIDIAN_RADIUS_M * Math.sin(t) + 0.055,
    -19 + MERIDIAN_RADIUS_M * Math.cos(t)] as const, rotationX: (altitude - 90) * DEG };
}
/** Meridian upper culmination, for an astronomical star of date, not its altitude at 22:00. */
export function upperCulmination(star: PropagatedStar) {
  const horiz = equatorialToHorizontal(star.raDegDate, star.decDegDate, star.raDegDate, M1_OBSERVATION.latitudeDeg);
  const south = Math.abs(((horiz.azDeg - 180 + 540) % 360) - 180) < 1;
  return { ...horiz, south, measurable: south && horiz.altDeg >= MIN_ALTITUDE_DEG && horiz.altDeg <= MAX_ALTITUDE_DEG };
}
export function millimetresPerArcminute(): number { return MERIDIAN_RADIUS_M * 1000 * DEG / 60; }
