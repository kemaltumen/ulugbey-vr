import {
  CylinderGeometry,
  Group,
  LocomotionEnvironment,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RayInteractable,
  type World,
} from '@iwsdk/core';
import { instantiateDiagnosticGlb } from '../assets/load-diagnostic-glb.js';

const STONE = 0xc2a77d;
const BRASS = 0xb58a49;
const NIGHT = 0x091321;
const LANTERN = 0xf3c889;

function makeFloor(): Mesh {
  const floor = new Mesh(
    new PlaneGeometry(8, 8),
    new MeshStandardMaterial({
      color: STONE,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );
  floor.name = 'm0-floor';
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = false;
  return floor;
}

function makeMarker(name: string, x: number, z: number, color: number): Mesh {
  const marker = new Mesh(
    new CylinderGeometry(0.08, 0.08, 0.16, 20),
    new MeshStandardMaterial({
      color,
      roughness: 0.38,
      metalness: 0.72,
      emissive: NIGHT,
      emissiveIntensity: 0.15,
    }),
  );
  marker.name = name;
  marker.position.set(x, 0.08, z);
  return marker;
}

export async function buildM0ValidationScene(world: World): Promise<void> {
  const floor = makeFloor();
  const floorEntity = world.createTransformEntity(floor);
  floorEntity.addComponent(LocomotionEnvironment);

  const markers = [
    makeMarker('m0-marker-left', -0.7, -1.4, BRASS),
    makeMarker('m0-marker-center', 0, -1.6, LANTERN),
    makeMarker('m0-marker-right', 0.7, -1.4, BRASS),
  ];

  for (const marker of markers) {
    const entity = world.createTransformEntity(marker);
    entity.addComponent(RayInteractable);
  }

  const diagnosticRoot = new Group();
  diagnosticRoot.name = 'm0-diagnostic-root';
  const glb = await instantiateDiagnosticGlb();
  diagnosticRoot.add(glb);
  diagnosticRoot.position.set(0, 0.95, -1.35);
  const glbEntity = world.createTransformEntity(diagnosticRoot);
  glbEntity.addComponent(RayInteractable);
}
