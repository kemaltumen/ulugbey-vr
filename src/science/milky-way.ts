/**
 * NASA SVS Deep Star Maps 2020 celestial plate carree mapping.
 * RA is centred at 0h and increases to the left, as documented by NASA/GSFC SVS 4851.
 * Texture v = 0 is the south pole after Three.js flipY.
 */

export function wrapDeg(value: number): number {
  return ((value % 360) + 360) % 360;
}

export function raDecFromNasaCelestialUv(
  u: number,
  v: number,
): { raDeg: number; decDeg: number } {
  return {
    raDeg: wrapDeg((0.5 - u) * 360),
    decDeg: (v - 0.5) * 180,
  };
}

export function nasaCelestialUvFromRaDec(
  raDeg: number,
  decDeg: number,
): { u: number; v: number } {
  const ra = wrapDeg(raDeg);
  const signed = ra > 180 ? ra - 360 : ra;
  return {
    u: 0.5 - signed / 360,
    v: decDeg / 180 + 0.5,
  };
}
