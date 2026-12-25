/** M1.2: calculated HYG sky comparison. NOT measurements from Ulugh Beg's original Zij. */
import { M1_OBSERVATION } from './m1-observation.js';
import {
  applyProperMotion, precessJ2000, gmstDeg, equatorialToHorizontal,
  propagateStar, type CatalogStar, type PropagatedStar,
} from './m1-sky.js';

export type SkyEpochMode = 'historical' | 'today' | 'compare' | 'seasonal' | 'sidereal';
export const REFERENCE_HIPS = [11767, 91262, 102098, 69673, 86032, 80763, 65474] as const;
const R = Math.PI / 180;
export interface Epoch {
  jdUt: number;
  label: string;
  date: string;
  localMeanTime: string;
  calendar: 'julian' | 'gregorian';
}
export const HISTORICAL_EPOCH: Epoch = {
  jdUt: M1_OBSERVATION.julianDayUt,
  label: '1437-07-05 (Jülyen), Semerkant 22:00 LMT',
  date: '1437-07-05', localMeanTime: '22:00', calendar: 'julian',
};
export function gregorianJulianDay(year: number, month: number, day: number, hours: number): number {
  let y = year; let m = month;
  if (m <= 2) { y -= 1; m += 12; }
  const a = Math.floor(y / 100);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1))
    + day + hours / 24 + 2 - a + Math.floor(a / 4) - 1524.5;
}
function modernEpoch(y: number, m: number, d: number, label: string): Epoch {
  const date = `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  return {
    jdUt: gregorianJulianDay(y,m,d,22 - M1_OBSERVATION.longitudeDeg / 15),
    label: `${label}: ${date}, Semerkant 22:00 LMT`,
    date, localMeanTime: '22:00', calendar: 'gregorian',
  };
}
/** Today is the date in Samarkand local mean solar time, independent of browser timezone.
 * It is a 22:00 observation that day, not the current clock instant. */
export function todayEpoch(now: Date = new Date()): Epoch {
  const local = new Date(now.getTime() + M1_OBSERVATION.longitudeDeg / 15 * 3600_000);
  return modernEpoch(local.getUTCFullYear(),local.getUTCMonth()+1,local.getUTCDate(),'Bugun');
}
/** Historical Julian July 5 corresponds to proleptic Gregorian July 14 in 1437.
 * Approximate same seasonal calendar day at the same local mean time; not exact same LST. */
export function seasonalEpoch(now: Date = new Date()): Epoch {
  const local = new Date(now.getTime() + M1_OBSERVATION.longitudeDeg / 15 * 3600_000);
  return modernEpoch(local.getUTCFullYear(),7,14,'Ayni mevsimsel tarih');
}
export function propagateAtEpoch(star: CatalogStar, epoch: Epoch): PropagatedStar {
  // Keep the validated historical implementation exactly unchanged.
  if (epoch.jdUt === M1_OBSERVATION.julianDayUt) return propagateStar(star);
  const years = (epoch.jdUt - 2451545) / 365.25;
  const moved = applyProperMotion(star.raHoursJ2000 * 15,star.decDegJ2000,star.pmRaMasYr,star.pmDecMasYr,years);
  const eq = precessJ2000(moved.raDeg,moved.decDeg,(epoch.jdUt-2451545)/36525);
  const horiz = equatorialToHorizontal(eq.raDeg,eq.decDeg,(gmstDeg(epoch.jdUt)+M1_OBSERVATION.longitudeDeg)%360,M1_OBSERVATION.latitudeDeg);
  return {catalog:star,raDegDate:eq.raDeg,decDegDate:eq.decDeg,azDeg:horiz.azDeg,altDeg:horiz.altDeg};
}
function unit(az: number, alt: number): [number,number,number] {
  const a=az*R,h=alt*R;
  return [Math.cos(h)*Math.sin(a),Math.sin(h),-Math.cos(h)*Math.cos(a)];
}
/** Stable great-circle angular distance, handles azimuth wrap and zenith. */
export function horizontalSeparationDeg(a: PropagatedStar,b: PropagatedStar): number {
  const u=unit(a.azDeg,a.altDeg),v=unit(b.azDeg,b.altDeg);
  const x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0];
  const dot=u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
  return Math.atan2(Math.hypot(x,y,z),dot)/R;
}
export interface StarComparison {
  historical: PropagatedStar;
  modern: PropagatedStar;
  modernEpoch: Epoch;
  separationDeg: number;
  historicalAboveHorizon: boolean;
  modernAboveHorizon: boolean;
}
export function compareStar(
  star: CatalogStar,
  epoch: Epoch = todayEpoch(),
  historicalEpoch: Epoch = HISTORICAL_EPOCH,
): StarComparison {
  const historical=propagateAtEpoch(star,historicalEpoch),modern=propagateAtEpoch(star,epoch);
  return {historical,modern,modernEpoch:epoch,separationDeg:horizontalSeparationDeg(historical,modern),
    historicalAboveHorizon:historical.altDeg>=0,modernAboveHorizon:modern.altDeg>=0};
}
export function azimuthDeltaDeg(fromAz: number, toAz: number): number {
  return ((toAz - fromAz + 540) % 360) - 180;
}
export function compareReferences(catalog: CatalogStar[],epoch: Epoch=todayEpoch()): StarComparison[] {
  return catalog.filter(s=>s.hip!==null && (REFERENCE_HIPS as readonly number[]).includes(s.hip)).map(s=>compareStar(s,epoch));
}
/** Exact equal GMST/LST to the historic observation within the modern seasonal date.
 * The inferred clock is deliberately labelled as sidereal-time aligned, not 22:00. */
export function sameSiderealEpoch(now: Date = new Date()): Epoch {
  const base = seasonalEpoch(now);
  const wrap = (x: number): number => ((x + 180) % 360 + 360) % 360 - 180;
  const jdUt = base.jdUt + wrap(gmstDeg(HISTORICAL_EPOCH.jdUt) - gmstDeg(base.jdUt)) / 360.98564736629;
  const local = new Date((jdUt - 2440587.5) * 86400000 + M1_OBSERVATION.longitudeDeg / 15 * 3600000);
  const day = local.toISOString().slice(0,10);
  const clock = local.toISOString().slice(11,16);
  return { ...base, jdUt, date: day, localMeanTime: clock, label: `Ayni yildiz zamani: ${day} ${clock} LMT` };
}
