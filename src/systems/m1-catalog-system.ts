import {
  CanvasTexture,
  Group,
  InputComponent,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
  createSystem,
} from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { FEATURED_STARS } from '../science/featured-stars.js';
import type { CatalogStar } from '../science/m1-sky.js';
import {
  QUEST_POLISH,
  angle,
  azAltDirection,
  pickMarker,
  visibleMarkers,
  type Marker,
  type MarkerInput,
} from '../quest-polish/quest-polish.js';
import { SKY_RADIUS } from './heritage-layout.js';
import { M1SafetySystem } from './m1-safety-system.js';
import { M1SkySystem } from './m1-sky-system.js';
import { ensureTurkishFonts } from '../quest-polish/fonts.js';
import { readAimRay } from '../quest-polish/xr-ray.js';

const featuredHips = new Set(FEATURED_STARS.map((star) => star.hip));

export class M1CatalogSystem extends createSystem({
  state: { required: [M1ExperienceState] },
}) {
  private readonly root = new Group();
  private readonly center = new Vector3();
  private readonly view = new Vector3();
  private readonly rayDir = new Vector3();
  private readonly rayOrigin = new Vector3();
  private markers: Marker[] = [];
  private hoverId: number | null = null;
  private lastToggle = false;
  private haloPool: Mesh[] = [];
  private labelPool: Sprite[] = [];
  private readonly labelKeys: string[] = [];
  private starByHip = new Map<number, CatalogStar>();
  private catalogSize = -1;
  private fontsReady = false;
  private ring = new RingGeometry(0.72, 1, 24);

  private stateEntity() {
    return this.queries.state.entities.values().next().value;
  }

  public override init(): void {
    this.root.name = 'heritage-catalog-markers';
    this.world.createTransformEntity(this.root);
    void ensureTurkishFonts().then(() => {
      this.fontsReady = true;
      this.labelKeys.fill('');
    });
    for (let i = 0; i < 128; i += 1) {
      const halo = new Mesh(
        this.ring,
        new MeshBasicMaterial({
          color: 0x89cde2,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          depthTest: true,
        }),
      );
      halo.visible = false;
      halo.frustumCulled = false;
      this.root.add(halo);
      this.haloPool.push(halo);
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 128;
      const sprite = new Sprite(
        new SpriteMaterial({
          map: new CanvasTexture(canvas),
          transparent: true,
          depthWrite: false,
          depthTest: false,
        }),
      );
      sprite.visible = false;
      this.root.add(sprite);
      this.labelPool.push(sprite);
      this.labelKeys.push('');
    }
  }

  public markersNow(): readonly Marker[] {
    return this.markers;
  }

  public hover(): number | null {
    return this.hoverId;
  }

  private occluded(direction: readonly [number, number, number]): boolean {
    // High stars cannot be hidden by terrace architecture; skip the wall march.
    if (direction[1] > 0.34) return false;
    const safety = this.world.getSystem(M1SafetySystem);
    if (safety == null) return false;
    for (const t of [2.4, 8]) {
      const x = this.center.x + direction[0] * t;
      const y = this.center.y + direction[1] * t;
      const z = this.center.z + direction[2] * t;
      if (safety.physicsAdapter().headBlocked(x, y, z)) return true;
    }
    return false;
  }

  private rebuildIndex(): void {
    const sky = this.world.getSystem(M1SkySystem);
    if (sky == null) return;
    const stars = sky.catalogStars();
    if (stars.length === this.catalogSize) return;
    this.starByHip = new Map();
    for (const star of stars) {
      if (star.hip == null || this.starByHip.has(star.hip)) continue;
      this.starByHip.set(star.hip, star);
    }
    this.catalogSize = stars.length;
  }

  private inputs(): MarkerInput[] {
    const sky = this.world.getSystem(M1SkySystem);
    if (sky == null) return [];
    this.rebuildIndex();
    const rows = sky.zijRows();
    const out: MarkerInput[] = [];
    const seen = new Set<number>();
    for (const row of rows) {
      if (row.hip == null) continue;
      const star = this.starByHip.get(row.hip);
      if (star == null) continue;
      if (seen.has(star.id)) continue;
      seen.add(star.id);
      const placed = sky.propagated(star.id);
      if (placed == null) continue;
      out.push({
        id: star.id,
        hip: star.hip,
        name: star.proper ?? star.bayer ?? `Zîc U${row.u}`,
        zijNo: row.u,
        mag: star.mag,
        horizontal: { azDeg: placed.azDeg, altDeg: placed.altDeg },
        featured: featuredHips.has(star.hip ?? -1),
      });
    }
    return out;
  }

  public pickFromRay(_origin: Vector3, direction: Vector3): Marker | null {
    const ray: [number, number, number] = [direction.x, direction.y, direction.z];
    const hit = pickMarker(this.markers, ray);
    if (hit == null || this.occluded(hit.direction)) return null;
    return hit;
  }

  public override update(): void {
    const state = this.stateEntity();
    const sky = this.world.getSystem(M1SkySystem);
    if (state == null || sky == null) return;
    const right = this.input.xr.gamepads.right;
    const pressed = right?.getButtonDown(InputComponent.A_Button) === true;
    if (pressed && !this.lastToggle) {
      const next = state.getValue(M1ExperienceState, 'catalogMarkers') !== true;
      state.setValue(M1ExperienceState, 'catalogMarkers', next);
    }
    this.lastToggle = pressed;

    const enabled = state.getValue(M1ExperienceState, 'catalogMarkers') === true;
    this.root.visible = enabled;
    this.world.camera.getWorldPosition(this.center);
    this.root.position.copy(this.center);
    this.world.camera.getWorldDirection(this.view);
    if (!enabled) {
      this.markers = [];
      this.hoverId = null;
      return;
    }
    const view: [number, number, number] = [this.view.x, this.view.y, this.view.z];
    this.markers = visibleMarkers(
      this.inputs(),
      view,
      sky.selectedId,
      this.hoverId,
      100,
      (d) => this.occluded(d),
    ).slice(0, this.haloPool.length);
    readAimRay(this.world, this.rayOrigin, this.rayDir);
    const picked = this.pickFromRay(this.rayOrigin, this.rayDir);
    this.hoverId = picked?.id ?? null;

    const haloScale = Math.tan(((0.62 / 2) * Math.PI) / 180) * (SKY_RADIUS - 14);
    const labeled = this.readableLabels(sky.selectedId);
    const labelH = Math.tan((1.85 * Math.PI) / 180) * (SKY_RADIUS - 18);
    const labelW = labelH * 4;
    const lift = Math.tan((2.2 * Math.PI) / 180) * (SKY_RADIUS - 18);
    for (let i = 0; i < this.haloPool.length; i += 1) {
      const halo = this.haloPool[i];
      const label = this.labelPool[i];
      const marker = this.markers[i];
      if (halo == null || label == null) continue;
      if (marker == null) {
        halo.visible = false;
        label.visible = false;
        continue;
      }
      const dir = azAltDirection(marker.horizontal);
      halo.visible = true;
      halo.position.set(dir[0] * (SKY_RADIUS - 14), dir[1] * (SKY_RADIUS - 14), dir[2] * (SKY_RADIUS - 14));
      halo.lookAt(0, 0, 0);
      halo.scale.setScalar(haloScale);
      const mat = halo.material as MeshBasicMaterial;
      mat.color.setHex(marker.id === sky.selectedId ? 0xe2c38a : marker.id === this.hoverId ? 0x89cde2 : 0xb7d4de);
      if (!labeled.has(marker.id)) {
        label.visible = false;
        continue;
      }
      const map = label.material.map;
      const canvas = map?.image instanceof HTMLCanvasElement ? map.image : undefined;
      const ctx = canvas?.getContext('2d');
      const key = `${this.fontsReady ? '1' : '0'}|${marker.label}`;
      if (canvas != null && ctx != null && this.labelKeys[i] !== key) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#091321ee';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#f3c889';
        ctx.font = '56px "Noto Sans", sans-serif';
        ctx.fillText(marker.label, 20, 82);
        if (map != null) map.needsUpdate = true;
        this.labelKeys[i] = key;
      }
      label.visible = true;
      label.position.set(
        dir[0] * (SKY_RADIUS - 18),
        dir[1] * (SKY_RADIUS - 18) + lift,
        dir[2] * (SKY_RADIUS - 18),
      );
      label.scale.set(labelW, labelH, 1);
    }
  }

  private readableLabels(selectedId: number | null): Set<number> {
    const chosen: Marker[] = [];
    for (const marker of this.markers) {
      const forced = marker.id === selectedId || marker.id === this.hoverId;
      const crowded = chosen.some(
        (other) => angle(marker.direction, other.direction) < QUEST_POLISH.markerLabelSeparationDeg,
      );
      if (!forced && (crowded || chosen.length >= QUEST_POLISH.markerMaxLabels)) continue;
      chosen.push(marker);
    }
    return new Set(chosen.map((marker) => marker.id));
  }
}
