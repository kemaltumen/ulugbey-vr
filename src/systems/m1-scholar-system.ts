import {
  AssetManager,
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
  createSystem,
  type Object3D,
} from '@iwsdk/core';
import { M1SafetySystem } from './m1-safety-system.js';

const STUDY_FLOOR_Y = -10;
const TABLE_ORIGIN = new Vector3(12, STUDY_FLOOR_Y, 5);
const TABLE_SURFACE_Y = STUDY_FLOOR_Y + 0.82;
const GLOBE_NEAR_M = 4;
const GLOBE_FAR_M = 5;

function asObject3D(value: unknown): Object3D | undefined {
  if (value == null || typeof value !== 'object') return undefined;
  const candidate = value as Object3D & { scene?: unknown; object3D?: unknown };
  if (typeof candidate.traverse === 'function') return candidate;
  if (candidate.scene != null) return asObject3D(candidate.scene);
  if (candidate.object3D != null) return asObject3D(candidate.object3D);
  return undefined;
}

async function loadScene(id: string): Promise<Object3D | null> {
  try {
    await AssetManager.loadGLTFById(id);
    return asObject3D(AssetManager.getGLTF(id)) ?? null;
  } catch {
    return null;
  }
}

function place(
  scene: Object3D,
  x: number,
  y: number,
  z: number,
  yaw: number,
  name: string,
): Object3D {
  scene.position.set(x, y, z);
  scene.rotation.set(0, yaw, 0);
  scene.name = name;
  scene.userData.interpretive = true;
  return scene;
}

function addCollider(
  root: Group,
  name: string,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
): void {
  const mesh = new Mesh(
    new BoxGeometry(sx, sy, sz),
    new MeshBasicMaterial({ visible: false }),
  );
  mesh.position.set(x, y + sy * 0.5, z);
  mesh.name = name;
  mesh.visible = false;
  root.add(mesh);
}

function addReservedAnchor(root: Group, name: string, x: number, y: number, z: number): void {
  const anchor = new Group();
  anchor.name = name;
  anchor.position.set(x, y, z);
  anchor.userData.pendingCharacterMesh = true;
  root.add(anchor);
}

export class M1ScholarSystem extends createSystem({}) {
  private started = false;
  private loaded = false;
  private globeNear: Object3D | null = null;
  private globeFar: Object3D | null = null;
  private globeNearVisible = true;
  private readonly eye = new Vector3();
  private readonly globeFocus = new Vector3(10.95, STUDY_FLOOR_Y + 1.04, 3.4);

  public override update(): void {
    if (!this.started) {
      const player = this.world.player.position;
      if (player.y < -6 && player.y > -14) {
        this.started = true;
        void this.loadStudy();
      }
      return;
    }
    if (!this.loaded || this.globeNear == null || this.globeFar == null) return;
    this.world.camera.getWorldPosition(this.eye);
    const dist = this.eye.distanceTo(this.globeFocus);
    if (this.globeNearVisible && dist > GLOBE_FAR_M) {
      this.globeNear.visible = false;
      this.globeFar.visible = true;
      this.globeNearVisible = false;
    } else if (!this.globeNearVisible && dist < GLOBE_NEAR_M) {
      this.globeNear.visible = true;
      this.globeFar.visible = false;
      this.globeNearVisible = true;
    }
  }

  private async loadStudy(): Promise<void> {
    let table = this.world.getSceneObject('a08-table');
    for (let i = 0; i < 40 && table == null; i += 1) {
      await new Promise((resolve) => {
        window.setTimeout(resolve, 150);
      });
      table = this.world.getSceneObject('a08-table');
    }
    if (table != null) {
      table.updateWorldMatrix(true, true);
      table.getWorldPosition(TABLE_ORIGIN);
    }

    const [
      character,
      globeNear,
      globeFar,
      stool,
      books,
      folio,
    ] = await Promise.all([
      loadScene('ulugh-beg-realistic'),
      loadScene('ornate-celestial-globe'),
      loadScene('ornate-celestial-globe-lod1'),
      loadScene('carved-stool'),
      loadScene('bound-manuscripts'),
      loadScene('open-folio-and-ink'),
    ]);

    const floorY = TABLE_ORIGIN.y;
    const tableX = TABLE_ORIGIN.x;
    const tableZ = TABLE_ORIGIN.z;
    const colliders = new Group();
    colliders.name = 'heritage-study-colliders';

    if (character != null) {
      // Existing table right edge is x=12.94. Stand clear of the desktop and
      // the east wall, facing the scientific table.
      const x = tableX + 1.52;
      const z = tableZ + 0.08;
      this.world.createTransformEntity(
        place(character, x, floorY, z, -Math.PI / 2.15, 'ulugh-beg-realistic'),
      );
      addCollider(colliders, 'ulugh-beg-collider', x, floorY, z, 0.7, 1.75, 0.56);
    }

    if (globeNear != null) {
      const x = tableX - 1.05;
      const z = tableZ - 1.6;
      this.world.createTransformEntity(
        place(globeNear, x, floorY, z, 0.35, 'ornate-celestial-globe'),
      );
      this.globeNear = globeNear;
      this.globeFocus.set(x, floorY + 1.04, z);
      addCollider(colliders, 'globe-collider', x, floorY, z, 1.8, 2.08, 1.76);
    }
    if (globeFar != null) {
      const x = tableX - 1.05;
      const z = tableZ - 1.6;
      this.world.createTransformEntity(
        place(globeFar, x, floorY, z, 0.35, 'ornate-celestial-globe-lod1'),
      );
      globeFar.visible = globeNear == null;
      this.globeFar = globeFar;
      this.globeNearVisible = globeNear != null;
      if (globeNear != null) globeNear.visible = true;
    }

    if (stool != null) {
      const x = tableX - 1.18;
      const z = tableZ + 0.78;
      this.world.createTransformEntity(
        place(stool, x, floorY, z, 0.4, 'carved-stool'),
      );
      addCollider(colliders, 'stool-collider', x, floorY, z, 0.5, 0.48, 0.44);
    }

    if (books != null) {
      this.world.createTransformEntity(
        place(books, tableX + 0.48, TABLE_SURFACE_Y, tableZ - 0.12, -0.2, 'bound-manuscripts'),
      );
    }
    if (folio != null) {
      this.world.createTransformEntity(
        place(folio, tableX - 0.42, TABLE_SURFACE_Y, tableZ + 0.08, 0.15, 'open-folio-and-ink'),
      );
    }

    const reserved = new Group();
    reserved.name = 'heritage-study-reserved-scholars';
    addReservedAnchor(reserved, 'reserved-scribe', tableX - 1.18, floorY, tableZ + 0.78);
    addReservedAnchor(reserved, 'reserved-assistant', tableX - 0.35, floorY, tableZ - 0.75);
    addReservedAnchor(reserved, 'reserved-senior-scholar', tableX + 1.0, floorY, tableZ - 0.25);
    this.world.createTransformEntity(reserved);

    if (colliders.children.length > 0) {
      this.world.createTransformEntity(colliders);
      this.world.getSystem(M1SafetySystem)?.rebindPhysics();
    }
    this.loaded = true;
  }
}
