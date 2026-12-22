import { M1_OBSERVATION } from './m1-observation.js';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export interface CatalogStar {
  id: number;
  hip: number | null;
  proper: string | null;
  bayer: string | null;
  raHoursJ2000: number;
  decDegJ2000: number;
  pmRaMasYr: number;
  pmDecMasYr: number;
  mag: number;
  colorIndexBV: number | null;
}

export interface PropagatedStar {
  catalog: CatalogStar;
  raDegDate: number;
  decDegDate: number;
  azDeg: number;
  altDeg: number;
}

export function julianDayJulianCalendar(
  year: number,
  month: number,
  day: number,
  hours: number,
): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    hours / 24 -
    1524.5
  );
}

export function applyProperMotion(
  raDeg: number,
  decDeg: number,
  pmRaMasYr: number,
  pmDecMasYr: number,
  years: number,
): { raDeg: number; decDeg: number } {
  const cosDec = Math.cos(decDeg * DEG2RAD);
  const dRa =
    Math.abs(cosDec) < 1e-12 ? 0 : (pmRaMasYr * years) / (3.6e6 * cosDec);
  const dDec = (pmDecMasYr * years) / 3.6e6;
  return { raDeg: raDeg + dRa, decDeg: decDeg + dDec };
}

export function precessJ2000(
  raDeg: number,
  decDeg: number,
  centuries: number,
): { raDeg: number; decDeg: number } {
  const t = centuries;
  const zeta =
    ((2306.2181 * t + 0.30188 * t * t + 0.017998 * t * t * t) / 3600) * DEG2RAD;
  const z =
    ((2306.2181 * t + 1.09468 * t * t + 0.018203 * t * t * t) / 3600) * DEG2RAD;
  const theta =
    ((2004.3109 * t - 0.42665 * t * t - 0.041833 * t * t * t) / 3600) * DEG2RAD;
  const ra = raDeg * DEG2RAD;
  const dec = decDeg * DEG2RAD;
  const a = Math.cos(dec) * Math.sin(ra + zeta);
  const b =
    Math.cos(theta) * Math.cos(dec) * Math.cos(ra + zeta) -
    Math.sin(theta) * Math.sin(dec);
  const c =
    Math.sin(theta) * Math.cos(dec) * Math.cos(ra + zeta) +
    Math.cos(theta) * Math.sin(dec);
  return {
    raDeg: ((Math.atan2(a, b) + z) * RAD2DEG + 360) % 360,
    decDeg: Math.asin(Math.min(1, Math.max(-1, c))) * RAD2DEG,
  };
}

export function gmstDeg(jd: number): number {
  const t = (jd - 2451545) / 36525;
  const gmst =
    280.46061837 +
    360.98564736629 * (jd - 2451545) +
    0.000387933 * t * t -
    (t * t * t) / 38710000;
  return ((gmst % 360) + 360) % 360;
}

export function equatorialToHorizontal(
  raDeg: number,
  decDeg: number,
  lstDeg: number,
  latDeg: number,
): { azDeg: number; altDeg: number } {
  const ha = (((lstDeg - raDeg) % 360) + 360) % 360 * DEG2RAD;
  const dec = decDeg * DEG2RAD;
  const lat = latDeg * DEG2RAD;
  const sinAlt =
    Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(ha);
  const alt = Math.asin(Math.min(1, Math.max(-1, sinAlt)));
  const cosAlt = Math.cos(alt);
  let az = 0;
  if (Math.abs(cosAlt) >= 1e-12) {
    const sinAz = (-Math.cos(dec) * Math.sin(ha)) / cosAlt;
    const cosAz =
      (Math.sin(dec) - Math.sin(alt) * Math.sin(lat)) /
      (cosAlt * Math.cos(lat));
    az = (Math.atan2(sinAz, cosAz) * RAD2DEG + 360) % 360;
  }
  return { azDeg: az, altDeg: alt * RAD2DEG };
}

export function bvToRgb(bv: number | null): [number, number, number] {
  const t = bv == null ? 0.6 : Math.min(2, Math.max(-0.4, bv));
  if (t < 0) {
    return [0.72, 0.8, 1];
  }
  if (t < 0.4) {
    return [0.86, 0.9, 1];
  }
  if (t < 0.8) {
    return [1, 0.96, 0.86];
  }
  if (t < 1.4) {
    return [1, 0.84, 0.62];
  }
  return [1, 0.7, 0.48];
}

export function propagateStar(star: CatalogStar): PropagatedStar {
  const jd = M1_OBSERVATION.julianDayUt;
  const years = (jd - 2451545) / 365.25;
  const moved = applyProperMotion(
    star.raHoursJ2000 * 15,
    star.decDegJ2000,
    star.pmRaMasYr,
    star.pmDecMasYr,
    years,
  );
  const ofDate = precessJ2000(moved.raDeg, moved.decDeg, (jd - 2451545) / 36525);
  const lst = (gmstDeg(jd) + M1_OBSERVATION.longitudeDeg) % 360;
  const horiz = equatorialToHorizontal(
    ofDate.raDeg,
    ofDate.decDeg,
    lst,
    M1_OBSERVATION.latitudeDeg,
  );
  return {
    catalog: star,
    raDegDate: ofDate.raDeg,
    decDegDate: ofDate.decDeg,
    azDeg: horiz.azDeg,
    altDeg: horiz.altDeg,
  };
}

export function horizontalToDirection(
  azDeg: number,
  altDeg: number,
  radius: number,
): [number, number, number] {
  const az = azDeg * DEG2RAD;
  const alt = altDeg * DEG2RAD;
  const x = radius * Math.cos(alt) * Math.sin(az);
  const y = radius * Math.sin(alt);
  const z = -radius * Math.cos(alt) * Math.cos(az);
  return [x, y, z];
}
