import {
  AnimationMixer,
  AssetManager,
  LoopRepeat,
  Vector3,
  createSystem,
  type Object3D,
} from '@iwsdk/core';

function asObject3D(value: unknown): Object3D | undefined {
  if (value == null || typeof value !== 'object') return undefined;
  const candidate = value as Object3D & { scene?: unknown; object3D?: unknown };
  if (typeof candidate.traverse === 'function') return candidate;
  if (candidate.scene != null) return asObject3D(candidate.scene);
  if (candidate.object3D != null) return asObject3D(candidate.object3D);
  return undefined;
}

export class M1ScholarSystem extends createSystem({}) {
  private mixer: AnimationMixer | null = null;
  private root: Object3D | null = null;
  private readonly eye = new Vector3();

  public override init(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    await AssetManager.loadGLTFById('ulugh-beg-seated');
    const gltf = AssetManager.getGLTF('ulugh-beg-seated') as
      | { scene?: Object3D; animations?: unknown[] }
      | undefined;
    const scene = asObject3D(gltf);
    if (scene == null) return;
    let table = this.world.getSceneObject('a08-table');
    for (let i = 0; i < 40 && table == null; i += 1) {
      await new Promise((resolve) => {
        window.setTimeout(resolve, 150);
      });
      table = this.world.getSceneObject('a08-table');
    }
    const tableOrigin = new Vector3(12, -10, 5);
    if (table != null) {
      table.updateWorldMatrix(true, true);
      table.getWorldPosition(tableOrigin);
    }
    // scholar_room.glb is the whole A08 room, not the desktop. Folio sits near
    // local z=0.04; the seated figure faces +Z, so place the origin behind the
    // writing surface instead of using the room bounding box.
    scene.position.set(tableOrigin.x, tableOrigin.y, tableOrigin.z - 0.52);
    scene.rotation.set(0, 0, 0);
    scene.name = 'ulugh-beg-seated';
    scene.userData.interpretive = true;
    this.world.createTransformEntity(scene);
    this.root = scene;
    const animations = Array.isArray(gltf?.animations) ? gltf.animations : [];
    if (animations.length > 0) {
      this.mixer = new AnimationMixer(scene);
      for (const clip of animations) {
        const action = this.mixer.clipAction(clip as Parameters<AnimationMixer['clipAction']>[0]);
        if (action == null) continue;
        action.setLoop(LoopRepeat, Infinity);
        action.play();
      }
    }
  }

  public override update(delta: number): void {
    if (this.mixer == null || this.root == null) return;
    this.world.camera.getWorldPosition(this.eye);
    const dist = this.eye.distanceTo(this.root.position);
    if (dist > 28) return;
    this.mixer.update(delta);
  }
}
