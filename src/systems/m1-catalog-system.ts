import {
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Vector3,
  Visibility,
  createSystem,
} from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { QUEST_POLISH, azAltDirection } from '../quest-polish/quest-polish.js';
import { StarPickIndex, type PickStar } from '../quest-polish/star-pick.js';
import { SKY_RADIUS } from './heritage-layout.js';
import { M1SafetySystem } from './m1-safety-system.js';
import { M1SkySystem } from './m1-sky-system.js';
import { readAimRay } from '../quest-polish/xr-ray.js';

export class M1CatalogSystem extends createSystem({
  state: { required: [M1ExperienceState] },
}) {
  private readonly center = new Vector3();
  private readonly rayDir = new Vector3();
  private readonly rayOrigin = new Vector3();
  private readonly index = new StarPickIndex();
  private hover: PickStar | null = null;
  private ring: Mesh | null = null;
  private lastSignature = '';

  private stateEntity() {
    return this.queries.state.entities.values().next().value;
  }

  public override init(): void {
    this.ring = new Mesh(
      new RingGeometry(0.72, 1, 24),
      new MeshBasicMaterial({
        color: 0xf3c889,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        depthTest: true,
      }),
    );
    this.ring.name = 'heritage-star-pointer';
    this.ring.visible = false;
    this.ring.frustumCulled = false;
    this.ring.raycast = () => undefined;
    this.world.createTransformEntity(this.ring);
  }

  public hoverStar(): PickStar | null {
    return this.hover;
  }

  public pickFromRay(_origin: Vector3, direction: Vector3): PickStar | null {
    this.refreshIndex();
    const ray: [number, number, number] = [direction.x, direction.y, direction.z];
    const current = this.hover?.id ?? null;
    return this.index.nearest(ray, (d) => this.occluded(d), current);
  }

  private occluded(direction: readonly [number, number, number]): boolean {
    if (direction[1] <= 0) return true;
    const indoor = this.center.y < -1;
    if (!indoor && direction[1] > 0.34) return false;
    const safety = this.world.getSystem(M1SafetySystem);
    if (safety == null) return false;
    for (const t of [1.6, 2.4, 4.5, 8, 14]) {
      const x = this.center.x + direction[0] * t;
      const y = this.center.y + direction[1] * t;
      const z = this.center.z + direction[2] * t;
      if (safety.physicsAdapter().headBlocked(x, y, z)) return true;
    }
    return false;
  }

  private refreshIndex(): void {
    const sky = this.world.getSystem(M1SkySystem);
    if (sky == null) return;
    const historical = sky.showHistoricalSky && sky.mode !== 'today';
    const source = historical ? sky.stars : sky.modernVisibleStars();
    const signature = `${sky.mode}|${sky.hourOffset}|${sky.precessionT}|${historical ? 'h' : 'm'}|${source.length}`;
    if (signature === this.lastSignature) return;
    this.lastSignature = signature;
    this.index.rebuild(
      source.map((star) => ({
        id: star.catalog.id,
        name: star.catalog.proper ?? star.catalog.bayer ?? `HYG ${star.catalog.id}`,
        azDeg: star.azDeg,
        altDeg: star.altDeg,
      })),
      signature,
    );
  }

  public override update(): void {
    const state = this.stateEntity();
    const sky = this.world.getSystem(M1SkySystem);
    if (state == null || sky == null || this.ring == null) return;
    this.world.camera.getWorldPosition(this.center);
    this.refreshIndex();
    const menu = this.world.getSceneEntity('ObservePanel');
    const menuOpen = menu?.getValue(Visibility, 'isVisible') === true;
    if (menuOpen) {
      this.hover = null;
      this.ring.visible = false;
      state.setValue(M1ExperienceState, 'hoverStar', '');
      return;
    }
    let picked: PickStar | null = null;
    for (const hand of ['right', 'left'] as const) {
      readAimRay(this.world, this.rayOrigin, this.rayDir, hand);
      const hit = this.pickFromRay(this.rayOrigin, this.rayDir);
      if (hit != null) {
        picked = hit;
        break;
      }
    }
    this.hover = picked;
    state.setValue(M1ExperienceState, 'hoverStar', picked?.name ?? '');
    if (picked == null) {
      this.ring.visible = false;
      return;
    }
    const dir = azAltDirection({ azDeg: picked.azDeg, altDeg: picked.altDeg });
    const radius = SKY_RADIUS - 14;
    this.ring.visible = true;
    this.ring.position.set(
      this.center.x + dir[0] * radius,
      this.center.y + dir[1] * radius,
      this.center.z + dir[2] * radius,
    );
    this.ring.lookAt(this.center);
    const scale = Math.tan(((QUEST_POLISH.markerVisualDiameterDeg / 2) * Math.PI) / 180) * radius;
    this.ring.scale.setScalar(scale);
  }
}
