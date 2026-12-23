const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export interface LookDirection {
  azDeg: number;
  altDeg: number;
}

export function lookFromDirection(x: number, y: number, z: number): LookDirection {
  const length = Math.hypot(x, y, z);
  if (length < 1e-9) {
    return { azDeg: 0, altDeg: 0 };
  }
  const nx = x / length;
  const ny = y / length;
  const nz = z / length;
  return {
    azDeg: (Math.atan2(nx, -nz) * RAD2DEG + 360) % 360,
    altDeg: Math.asin(Math.max(-1, Math.min(1, ny))) * RAD2DEG,
  };
}

export function separationFromLooks(a: LookDirection, b: LookDirection): number {
  const ua = unit(a);
  const ub = unit(b);
  const cx = ua[1] * ub[2] - ua[2] * ub[1];
  const cy = ua[2] * ub[0] - ua[0] * ub[2];
  const cz = ua[0] * ub[1] - ua[1] * ub[0];
  const dot = ua[0] * ub[0] + ua[1] * ub[1] + ua[2] * ub[2];
  return Math.atan2(Math.hypot(cx, cy, cz), dot) * RAD2DEG;
}

function unit(look: LookDirection): [number, number, number] {
  const az = look.azDeg * DEG2RAD;
  const alt = look.altDeg * DEG2RAD;
  return [
    Math.cos(alt) * Math.sin(az),
    Math.sin(alt),
    -Math.cos(alt) * Math.cos(az),
  ];
}
