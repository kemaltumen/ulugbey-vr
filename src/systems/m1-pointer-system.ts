import {
  Mesh,
  MeshBasicMaterial,
  RayDisplayMode,
  RingGeometry,
  Vector3,
  Visibility,
  createSystem,
} from '@iwsdk/core';
import { readAimRay, rayHitsPanel } from '../quest-polish/xr-ray.js';
import { M1CatalogSystem } from './m1-catalog-system.js';
import { SKY_RADIUS } from './heritage-layout.js';
import { azAltDirection } from '../quest-polish/quest-polish.js';

type RayVisual = {
  rayDisplayMode: number;
  ray?: { visible: boolean; scale?: { z: number; setZ?: (z: number) => void } };
};

type RayHandle = {
  ray?: { visual?: RayVisual };
};

const PANELS: Array<[string, number, number]> = [
  ['ObservePanel', 0.42, 0.3],
  ['StarPanel', 0.56, 0.32],
];

/** Keep both controller selection rays visible and mark the contact point. */
export class M1PointerSystem extends createSystem({}) {
  private readonly origin = new Vector3();
  private readonly direction = new Vector3();
  private readonly hit = new Vector3();
  private readonly normal = new Vector3();
  private readonly center = new Vector3();
  private readonly cursors: Record<'left' | 'right', Mesh> = {
    left: this.makeCursor('left'),
    right: this.makeCursor('right'),
  };

  public override init(): void {
    this.world.createTransformEntity(this.cursors.left);
    this.world.createTransformEntity(this.cursors.right);
  }

  public override update(): void {
    if (this.world.session == null) {
      this.cursors.left.visible = false;
      this.cursors.right.visible = false;
      return;
    }
    this.world.camera.getWorldPosition(this.center);
    const left = this.world.input.xr.multiPointers.left as unknown as RayHandle;
    const right = this.world.input.xr.multiPointers.right as unknown as RayHandle;
    this.placeCursor('left', left);
    this.placeCursor('right', right);
  }

  private makeCursor(hand: 'left' | 'right'): Mesh {
    const cursor = new Mesh(
      new RingGeometry(0.012, 0.02, 20),
      new MeshBasicMaterial({
        color: 0xf3c889,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      }),
    );
    cursor.name = `heritage-ray-cursor-${hand}`;
    cursor.visible = false;
    cursor.frustumCulled = false;
    cursor.renderOrder = 20;
    cursor.raycast = () => undefined;
    return cursor;
  }

  private placeCursor(hand: 'left' | 'right', pointer: RayHandle): void {
    const cursor = this.cursors[hand];
    readAimRay(this.world, this.origin, this.direction, hand);
    const visual = pointer.ray?.visual;
    for (const [id, halfW, halfH] of PANELS) {
      const entity = this.world.getSceneEntity(id);
      if (entity != null && entity.getValue(Visibility, 'isVisible') !== true) continue;
      const panel = this.world.getSceneObject(id) ?? this.world.scene.getObjectByName(id);
      if (panel == null) continue;
      if (!rayHitsPanel(panel, this.origin, this.direction, halfW, halfH)) continue;
      panel.getWorldPosition(this.hit);
      panel.getWorldDirection(this.normal);
      const denom = this.direction.dot(this.normal);
      if (Math.abs(denom) < 1e-5) continue;
      const t = this.hit.sub(this.origin).dot(this.normal) / denom;
      if (!(t > 0.05)) continue;
      cursor.position.copy(this.origin).addScaledVector(this.direction, t);
      cursor.position.addScaledVector(this.normal, 0.008);
      cursor.lookAt(this.origin);
      cursor.visible = true;
      this.setRay(visual, true, Math.min(8, t));
      return;
    }
    const hover = this.world.getSystem(M1CatalogSystem)?.hoverStar() ?? null;
    if (hover != null) {
      const dir = azAltDirection({ azDeg: hover.azDeg, altDeg: hover.altDeg });
      const radius = SKY_RADIUS - 14;
      cursor.position.set(
        this.center.x + dir[0] * radius,
        this.center.y + dir[1] * radius,
        this.center.z + dir[2] * radius,
      );
      cursor.lookAt(this.center);
      cursor.visible = true;
      this.setRay(visual, true, 6);
      return;
    }
    cursor.visible = false;
    this.setRay(visual, this.direction.y < 0.15, 2.4);
  }

  private setRay(visual: RayVisual | undefined, visible: boolean, length: number): void {
    if (visual == null) return;
    visual.rayDisplayMode = RayDisplayMode.Visible;
    if (visual.ray != null) {
      visual.ray.visible = visible;
      if (visual.ray.scale != null) visual.ray.scale.z = length;
    }
  }
}
