const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Great-circle separation of two horizontal coordinates, in degrees. */
export function angularSeparationDeg(
  az1Deg: number,
  alt1Deg: number,
  az2Deg: number,
  alt2Deg: number,
): number {
  const alt1 = alt1Deg * DEG2RAD;
  const alt2 = alt2Deg * DEG2RAD;
  const dAz = (az2Deg - az1Deg) * DEG2RAD;
  const cosD = clamp(
    Math.sin(alt1) * Math.sin(alt2) +
      Math.cos(alt1) * Math.cos(alt2) * Math.cos(dAz),
    -1,
    1,
  );
  return Math.acos(cosD) * RAD2DEG;
}
