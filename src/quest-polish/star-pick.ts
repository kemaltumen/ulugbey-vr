/** Angular star targeting. Directions are unit vectors; science coordinates stay unchanged. */
import { QUEST_POLISH, angle, azAltDirection, type V3 } from './quest-polish.js';

export type PickStar = {
  id: number;
  name: string;
  azDeg: number;
  altDeg: number;
  direction: V3;
};

const BIN_DEG = 5;

function binKey(azDeg: number, altDeg: number): string {
  const az = ((azDeg % 360) + 360) % 360;
  return `${Math.floor(az / BIN_DEG)}:${Math.floor((altDeg + 90) / BIN_DEG)}`;
}

export class StarPickIndex {
  private bins = new Map<string, PickStar[]>();
  private byId = new Map<number, PickStar>();
  private signature = '';

  public rebuild(stars: readonly { id: number; name: string; azDeg: number; altDeg: number }[], signature: string): void {
    if (signature === this.signature) return;
    this.signature = signature;
    this.bins = new Map();
    this.byId = new Map();
    for (const star of stars) {
      if (!(star.altDeg >= 0) || !Number.isFinite(star.azDeg) || !Number.isFinite(star.altDeg)) continue;
      const item: PickStar = {
        id: star.id,
        name: star.name,
        azDeg: star.azDeg,
        altDeg: star.altDeg,
        direction: azAltDirection({ azDeg: star.azDeg, altDeg: star.altDeg }),
      };
      this.byId.set(item.id, item);
      const key = binKey(item.azDeg, item.altDeg);
      const bucket = this.bins.get(key);
      if (bucket) bucket.push(item);
      else this.bins.set(key, [item]);
    }
  }

  public get(id: number): PickStar | undefined {
    return this.byId.get(id);
  }

  public nearest(
    ray: V3,
    blocked: (direction: V3) => boolean,
    currentId: number | null,
  ): PickStar | null {
    const n = Math.hypot(ray[0], ray[1], ray[2]);
    if (!(n > 0)) return null;
    const dir: V3 = [ray[0] / n, ray[1] / n, ray[2] / n];
    const altDeg = (Math.asin(Math.max(-1, Math.min(1, dir[1]))) * 180) / Math.PI;
    const azDeg = ((Math.atan2(dir[0], -dir[2]) * 180) / Math.PI + 360) % 360;
    const radius = QUEST_POLISH.markerHitRadiusDeg;
    const hold = radius + QUEST_POLISH.markerHysteresisDeg;
    let best: PickStar | null = null;
    let bestAngle: number = radius;
    const az0 = Math.floor(azDeg / BIN_DEG);
    const alt0 = Math.floor((altDeg + 90) / BIN_DEG);
    for (let da = -1; da <= 1; da += 1) {
      for (let db = -1; db <= 1; db += 1) {
        const azBin = (az0 + da + 72) % 72;
        const bucket = this.bins.get(`${azBin}:${alt0 + db}`);
        if (bucket == null) continue;
        for (const star of bucket) {
          const a = angle(dir, star.direction);
          if (a < bestAngle && !blocked(star.direction)) {
            best = star;
            bestAngle = a;
          }
        }
      }
    }
    if (currentId != null) {
      const current = this.byId.get(currentId);
      if (current != null && current.altDeg >= 0 && !blocked(current.direction)) {
        const held = angle(dir, current.direction);
        if (held <= hold && (best == null || held <= bestAngle + QUEST_POLISH.markerHysteresisDeg)) {
          return current;
        }
      }
    }
    return best;
  }
}
