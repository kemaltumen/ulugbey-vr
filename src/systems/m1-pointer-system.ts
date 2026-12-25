import {
  Mesh,
  MeshBasicMaterial,
  RayDisplayMode,
  RingGeometry,
  Vector3,
  createSystem,
} from '@iwsdk/core';
import { readAimRay, rayHitsPanel } from '../quest-polish/xr-ray.js';

type RayVisual = {
  rayDisplayMode: number;
  ray?: { visible: boolean };
};

type RayHandle = {
  ray?: { visual?: RayVisual };
};

const PANELS: Array<[string, number, number]> = [
  ['ObservePanel', 0.42, 0.3],
  ['LaunchPanel', 0.5, 0.32],
  ['StarPanel', 0.56, 0.32],
];

/** Keep both controller selection rays visible and mark the menu contact point. */
export class M1PointerSystem extends createSystem({}) {
  private readonly origin = new Vector3();
  private readonly direction = new Vector3();
  private readonly hit = new Vector3();
  private readonly normal = new Vector3();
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
    const left = this.world.input.xr.multiPointers.left as unknown as RayHandle;
    const right = this.world.input.xr.multiPointers.right as unknown as RayHandle;
    for (const pointer of [left, right]) {
      const visual = pointer.ray?.visual;
      if (visual == null) continue;
      visual.rayDisplayMode = RayDisplayMode.Visible;
      if (visual.ray != null) visual.ray.visible = true;
    }
    this.placeCursor('left');
    this.placeCursor('right');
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

  private placeCursor(hand: 'left' | 'right'): void {
    const cursor = this.cursors[hand];
    readAimRay(this.world, this.origin, this.direction, hand);
    for (const [id, halfW, halfH] of PANELS) {
      const panel = this.world.getSceneObject(id) ?? this.world.scene.getObjectByName(id);
      if (panel == null || !panel.visible) continue;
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
      return;
    }
    cursor.visible = false;
  }
}
