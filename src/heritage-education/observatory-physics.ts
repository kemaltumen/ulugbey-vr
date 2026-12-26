import type { BufferGeometry, Object3D, World } from '@iwsdk/core';
import type { FootPose, PhysicsAdapter } from './navigation-guard.js';
import { inCityZone } from '../quest-polish/quest-polish.js';
import { cityFloorTriangles, cityWallTriangles } from '../quest-polish/city-collision.js';
import { groundsFloorTriangles, groundsWallTriangles, studyHoleFloorTriangles } from './grounds-collision.js';
import { CYLINDER_CENTER, GROUNDS_RADIUS_M } from '../science/movement-safety.js';
import {
  authoritativeFeet,
  capsuleHitsWalls,
  floorIdForHeight,
  expectedFloorY,
  floorSupportY,
  headNearWall,
  poseIsSafe,
  snapFeetToSupport,
  sweepIsSafe,
  transitionIsSafe,
  wallSlideNormal,
  type CollisionWorld,
  type Triangle,
} from './observatory-collision.js';

const FLOOR_IDS = ['heritage-nav-roof', 'heritage-nav-galleries'] as const;
const WALL_IDS = ['a02-arches', 'heritage-interior', 'heritage-meridian', 'heritage-study-colliders'] as const;

function meshGeometry(object: Object3D): BufferGeometry | undefined {
  const candidate = object as Object3D & { isMesh?: boolean; geometry?: BufferGeometry };
  return candidate.isMesh === true ? candidate.geometry : undefined;
}

function pushMeshTriangles(mesh: Object3D, out: Triangle[], wallsOnly: boolean): void {
  const geometry = meshGeometry(mesh);
  if (geometry == null) return;
  const position = geometry.getAttribute('position');
  mesh.updateWorldMatrix(true, false);
  const matrix = mesh.matrixWorld;
  const index = geometry.getIndex();
  const ax = { x: 0, y: 0, z: 0 };
  const bx = { x: 0, y: 0, z: 0 };
  const cx = { x: 0, y: 0, z: 0 };
  const read = (i: number, target: { x: number; y: number; z: number }): void => {
    target.x = position.getX(i);
    target.y = position.getY(i);
    target.z = position.getZ(i);
    const e = matrix.elements;
    const x = target.x;
    const y = target.y;
    const z = target.z;
    target.x = e[0] * x + e[4] * y + e[8] * z + e[12];
    target.y = e[1] * x + e[5] * y + e[9] * z + e[13];
    target.z = e[2] * x + e[6] * y + e[10] * z + e[14];
  };
  const emit = (ia: number, ib: number, ic: number): void => {
    read(ia, ax);
    read(ib, bx);
    read(ic, cx);
    if (wallsOnly) {
      const minY = Math.min(ax.y, bx.y, cx.y);
      const maxY = Math.max(ax.y, bx.y, cx.y);
      if (maxY - minY < 0.35) return;
    }
    out.push({
      ax: ax.x,
      ay: ax.y,
      az: ax.z,
      bx: bx.x,
      by: bx.y,
      bz: bx.z,
      cx: cx.x,
      cy: cx.y,
      cz: cx.z,
    });
  };
  if (index != null) {
    for (let i = 0; i < index.count; i += 3) {
      emit(index.getX(i), index.getX(i + 1), index.getX(i + 2));
    }
    return;
  }
  for (let i = 0; i < position.count; i += 3) {
    emit(i, i + 1, i + 2);
  }
}

function collectTriangles(root: Object3D | undefined, out: Triangle[], wallsOnly: boolean): void {
  if (root == null) return;
  root.traverse((child) => {
    if (meshGeometry(child) != null) {
      pushMeshTriangles(child, out, wallsOnly);
    }
  });
}

export class ObservatoryPhysics implements PhysicsAdapter {
  private worldData: CollisionWorld = { floors: [], walls: [] };
  private ready = false;

  public bindWorld(world: World): boolean {
    const floors: Triangle[] = [];
    const walls: Triangle[] = [];
    for (const id of FLOOR_IDS) {
      collectTriangles(world.getSceneObject(id) ?? undefined, floors, false);
    }
    for (const id of WALL_IDS) {
      collectTriangles(
        world.getSceneObject(id) ?? world.scene.getObjectByName(id) ?? undefined,
        walls,
        true,
      );
    }
    if (floors.length === 0 || walls.length === 0) {
      this.ready = false;
      return false;
    }
    floors.push(...studyHoleFloorTriangles(), ...groundsFloorTriangles());
    walls.push(...groundsWallTriangles());
    if (
      world.getSceneObject('samarkand-nav') != null ||
      world.scene.getObjectByName('samarkand-nav') != null
    ) {
      floors.push(...cityFloorTriangles());
      walls.push(...cityWallTriangles());
    }
    this.worldData = { floors, walls };
    this.ready = true;
    return true;
  }

  public rebind(world: World): boolean {
    this.ready = false;
    return this.bindWorld(world);
  }

  public isReady(): boolean {
    return this.ready;
  }

  public collisionWorld(): CollisionWorld {
    return this.worldData;
  }

  public poseFromPlayer(x: number, y: number, z: number, lastFloorId?: string): FootPose {
    if (inCityZone(x, z)) return { x, y, z, floorId: 'city' };
    const radial = Math.hypot(x - CYLINDER_CENTER.x, z - CYLINDER_CENTER.z);
    if (radial > 21.2 && radial <= GROUNDS_RADIUS_M + 0.2 && y > -31.2 && y < -28.4) {
      return { x, y, z, floorId: 'grounds' };
    }
    if (lastFloorId != null && lastFloorId !== 'city') {
      return { x, y, z, floorId: lastFloorId };
    }
    return { x, y, z, floorId: floorIdForHeight(y) };
  }

  public snapToSupport(p: FootPose): FootPose {
    return this.ready ? snapFeetToSupport(this.worldData, p) : p;
  }

  public supportY(p: FootPose): number | null {
    if (!this.ready) return null;
    const expected = expectedFloorY(p.floorId) ?? p.y;
    return floorSupportY(this.worldData, p.x, p.z, expected);
  }

  public wallContact(p: FootPose): boolean {
    return this.ready && capsuleHitsWalls(this.worldData, p);
  }

  public authoritative(proposed: FootPose, last: FootPose): FootPose {
    return this.ready ? authoritativeFeet(this.worldData, proposed, last) : proposed;
  }

  public safe(p: FootPose): boolean {
    return this.ready && poseIsSafe(this.worldData, p);
  }

  public sweep(from: FootPose, to: FootPose): boolean {
    return this.ready && sweepIsSafe(this.worldData, from, to);
  }

  public slideNormal(from: FootPose, to: FootPose): { x: number; z: number } | null {
    return this.ready ? wallSlideNormal(this.worldData, from, to) : null;
  }

  public transition(from: FootPose, to: FootPose): boolean {
    return this.ready && transitionIsSafe(this.worldData, from, to);
  }

  public headBlocked(x: number, y: number, z: number): boolean {
    return this.ready && headNearWall(this.worldData, x, y, z);
  }
}
