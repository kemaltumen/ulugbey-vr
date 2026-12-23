/**
 * Low-precision solar-system directions for education.
 * Formulae follow Jean Meeus, Astronomical Algorithms, truncated terms.
 * These are calculated geometric directions, not an almanac and not Stellarium output.
 */

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export interface BodyDirection {
  name: string;
  raDeg: number;
  decDeg: number;
  illuminatedFraction: number | null;
}

function wrapDeg(value: number): number {
  return ((value % 360) + 360) % 360;
}

function centuries(jdUt: number): number {
  return (jdUt - 2451545) / 36525;
}

function equatorialFromEcliptic(
  lonDeg: number,
  latDeg: number,
  obliquityDeg: number,
): { raDeg: number; decDeg: number } {
  const lon = lonDeg * DEG2RAD;
  const lat = latDeg * DEG2RAD;
  const eps = obliquityDeg * DEG2RAD;
  const ra = Math.atan2(
    Math.sin(lon) * Math.cos(eps) - Math.tan(lat) * Math.sin(eps),
    Math.cos(lon),
  );
  const dec = Math.asin(
    Math.sin(lat) * Math.cos(eps) + Math.cos(lat) * Math.sin(eps) * Math.sin(lon),
  );
  return { raDeg: wrapDeg(ra * RAD2DEG), decDeg: dec * RAD2DEG };
}

export function meanObliquityDeg(jdUt: number): number {
  const t = centuries(jdUt);
  return 23.439291111 - (46.815 * t + 0.00059 * t * t - 0.001813 * t * t * t) / 3600;
}

export function sunDirection(jdUt: number): BodyDirection {
  const t = centuries(jdUt);
  const l0 = wrapDeg(280.46646 + 36000.76983 * t + 0.0003032 * t * t);
  const m = wrapDeg(357.52911 + 35999.05029 * t - 0.0001537 * t * t) * DEG2RAD;
  const c =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(m) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * m) +
    0.000289 * Math.sin(3 * m);
  const trueLon = wrapDeg(l0 + c);
  const eq = equatorialFromEcliptic(trueLon, 0, meanObliquityDeg(jdUt));
  return { name: 'Gunes', raDeg: eq.raDeg, decDeg: eq.decDeg, illuminatedFraction: 1 };
}

export function moonDirection(jdUt: number): BodyDirection {
  const t = centuries(jdUt);
  const lp = wrapDeg(218.3164477 + 481267.88123421 * t);
  const d = wrapDeg(297.8501921 + 445267.1114034 * t) * DEG2RAD;
  const m = wrapDeg(357.5291092 + 35999.0502909 * t) * DEG2RAD;
  const mp = wrapDeg(134.9633964 + 477198.8675055 * t) * DEG2RAD;
  const f = wrapDeg(93.272095 + 483202.0175233 * t) * DEG2RAD;
  const lon =
    lp +
    6.289 * Math.sin(mp) +
    1.274 * Math.sin(2 * d - mp) +
    0.658 * Math.sin(2 * d) +
    0.214 * Math.sin(2 * mp) -
    0.186 * Math.sin(m);
  const lat = 5.128 * Math.sin(f);
  const eq = equatorialFromEcliptic(wrapDeg(lon), lat, meanObliquityDeg(jdUt));
  const sun = sunDirection(jdUt);
  const elong = Math.acos(
    Math.min(
      1,
      Math.max(
        -1,
        Math.sin(eq.decDeg * DEG2RAD) * Math.sin(sun.decDeg * DEG2RAD) +
          Math.cos(eq.decDeg * DEG2RAD) *
            Math.cos(sun.decDeg * DEG2RAD) *
            Math.cos((eq.raDeg - sun.raDeg) * DEG2RAD),
      ),
    ),
  );
  const illuminatedFraction = (1 - Math.cos(elong)) / 2;
  return {
    name: 'Ay',
    raDeg: eq.raDeg,
    decDeg: eq.decDeg,
    illuminatedFraction,
  };
}

interface PlanetElements {
  name: string;
  n: number;
  a: number;
  e: number;
  i: number;
  L: number;
  w: number;
  omega: number;
}

const PLANETS: readonly PlanetElements[] = [
  { name: 'Merkur', n: 4.09233445, a: 0.387098, e: 0.205635, i: 7.00487, L: 252.25084, w: 77.45645, omega: 48.33167 },
  { name: 'Venus', n: 1.60213034, a: 0.723332, e: 0.006773, i: 3.39471, L: 181.97973, w: 131.53298, omega: 76.68069 },
  { name: 'Mars', n: 0.52402068, a: 1.523688, e: 0.093405, i: 1.84969, L: 355.45332, w: 336.04084, omega: 49.57854 },
  { name: 'Jupiter', n: 0.08308529, a: 5.20256, e: 0.048498, i: 1.303, L: 34.40438, w: 14.75385, omega: 100.55615 },
  { name: 'Saturn', n: 0.03344414, a: 9.55475, e: 0.055546, i: 2.4886, L: 49.94432, w: 92.43194, omega: 113.71504 },
];

function heliocentric(el: PlanetElements, jdUt: number): { x: number; y: number; z: number } {
  const d = jdUt - 2451545;
  const m = wrapDeg(el.L - el.w + el.n * d) * DEG2RAD;
  const e = el.e;
  let ecc = m;
  for (let i = 0; i < 6; i += 1) {
    ecc = m + e * Math.sin(ecc);
  }
  const xv = el.a * (Math.cos(ecc) - e);
  const yv = el.a * Math.sqrt(1 - e * e) * Math.sin(ecc);
  const v = Math.atan2(yv, xv);
  const r = Math.hypot(xv, yv);
  const vw = v + el.w * DEG2RAD;
  const o = el.omega * DEG2RAD;
  const i = el.i * DEG2RAD;
  return {
    x: r * (Math.cos(o) * Math.cos(vw) - Math.sin(o) * Math.sin(vw) * Math.cos(i)),
    y: r * (Math.sin(o) * Math.cos(vw) + Math.cos(o) * Math.sin(vw) * Math.cos(i)),
    z: r * (Math.sin(vw) * Math.sin(i)),
  };
}

export function planetDirections(jdUt: number): BodyDirection[] {
  const earth = heliocentric(
    { name: 'Yer', n: 0.98564736, a: 1.000001, e: 0.016709, i: 0.00005, L: 100.46435, w: 102.94719, omega: 0 },
    jdUt,
  );
  const eps = meanObliquityDeg(jdUt);
  return PLANETS.map((planet) => {
    const p = heliocentric(planet, jdUt);
    const x = p.x - earth.x;
    const y = p.y - earth.y;
    const z = p.z - earth.z;
    const lon = wrapDeg(Math.atan2(y, x) * RAD2DEG);
    const lat = Math.atan2(z, Math.hypot(x, y)) * RAD2DEG;
    const eq = equatorialFromEcliptic(lon, lat, eps);
    return { name: planet.name, raDeg: eq.raDeg, decDeg: eq.decDeg, illuminatedFraction: null };
  });
}

export function solarSystemDirections(jdUt: number): BodyDirection[] {
  return [sunDirection(jdUt), moonDirection(jdUt), ...planetDirections(jdUt)];
}
