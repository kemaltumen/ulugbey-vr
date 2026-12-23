import { equatorialToHorizontal, gmstDeg } from './m1-sky.js';
import { M1_OBSERVATION } from './m1-observation.js';
import { meanObliquityDeg } from './ephemeris.js';

export function lstDeg(jdUt: number): number {
  return (gmstDeg(jdUt) + M1_OBSERVATION.longitudeDeg) % 360;
}

export function equatorialGridPoints(
  jdUt: number,
  radius: number,
): number[] {
  const lst = lstDeg(jdUt);
  const lat = M1_OBSERVATION.latitudeDeg;
  const out: number[] = [];
  for (let ra = 0; ra < 360; ra += 6) {
    const a = equatorialToHorizontal(ra, 0, lst, lat);
    const b = equatorialToHorizontal(ra + 6, 0, lst, lat);
    pushHorizon(out, a.azDeg, a.altDeg, b.azDeg, b.altDeg, radius);
  }
  return out;
}

export function eclipticGridPoints(jdUt: number, radius: number): number[] {
  const lst = lstDeg(jdUt);
  const lat = M1_OBSERVATION.latitudeDeg;
  const eps = (meanObliquityDeg(jdUt) * Math.PI) / 180;
  const out: number[] = [];
  const point = (lonDeg: number) => {
    const lon = (lonDeg * Math.PI) / 180;
    const ra = Math.atan2(Math.sin(lon) * Math.cos(eps), Math.cos(lon));
    const dec = Math.asin(Math.sin(lon) * Math.sin(eps));
    return equatorialToHorizontal(
      ((ra * 180) / Math.PI + 360) % 360,
      (dec * 180) / Math.PI,
      lst,
      lat,
    );
  };
  for (let lon = 0; lon < 360; lon += 6) {
    const a = point(lon);
    const b = point(lon + 6);
    pushHorizon(out, a.azDeg, a.altDeg, b.azDeg, b.altDeg, radius);
  }
  return out;
}

export function meridianPoints(radius: number): number[] {
  const out: number[] = [];
  for (let alt = -10; alt < 90; alt += 3) {
    pushHorizon(out, 0, alt, 0, alt + 3, radius);
    pushHorizon(out, 180, alt, 180, alt + 3, radius);
  }
  return out;
}

export function horizonPoints(radius: number): number[] {
  const out: number[] = [];
  for (let az = 0; az < 360; az += 4) {
    pushHorizon(out, az, 0, az + 4, 0, radius);
  }
  return out;
}

function pushHorizon(
  out: number[],
  az1: number,
  alt1: number,
  az2: number,
  alt2: number,
  radius: number,
): void {
  if (alt1 < -1 && alt2 < -1) {
    return;
  }
  const a = direction(az1, Math.max(alt1, 0), radius);
  const b = direction(az2, Math.max(alt2, 0), radius);
  out.push(a[0], a[1], a[2], b[0], b[1], b[2]);
}

function direction(azDeg: number, altDeg: number, radius: number): [number, number, number] {
  const az = (azDeg * Math.PI) / 180;
  const alt = (altDeg * Math.PI) / 180;
  return [
    radius * Math.cos(alt) * Math.sin(az),
    radius * Math.sin(alt),
    -radius * Math.cos(alt) * Math.cos(az),
  ];
}

export const CARDINAL_MARKS = [
  { label: 'K', azDeg: 0 },
  { label: 'D', azDeg: 90 },
  { label: 'G', azDeg: 180 },
  { label: 'B', azDeg: 270 },
] as const;
