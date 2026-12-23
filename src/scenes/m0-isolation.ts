import {
  LocomotionEnvironment,
  Vector3,
  Visibility,
  type World,
} from '@iwsdk/core';

const HERITAGE_SCENE_IDS = [
  'a01-terrace',
  'a02-arches',
  'heritage-interior',
  'heritage-meridian',
  'heritage-cart',
  'a08-table',
  'heritage-roof-instruments',
  'heritage-terrain',
  'a11-skyline',
  'heritage-nav-roof',
  'heritage-nav-galleries',
  'a09-astrolabe',
  'LaunchPanel',
  'ObservePanel',
] as const;

const M0_CAMERA_POSITION: readonly [number, number, number] = [0, 1.6, 2.4];
const M0_CAMERA_TARGET: readonly [number, number, number] = [0, 1.1, 0];

const worldPosition = new Vector3();
const worldTarget = new Vector3();

function hideHeritageNode(world: World, id: string): void {
  const entity = world.getSceneEntity(id);
  if (entity == null) {
    return;
  }
  entity.setValue(Visibility, 'isVisible', false);
  if (entity.hasComponent(LocomotionEnvironment)) {
    entity.removeComponent(LocomotionEnvironment);
  }
}

export function isolateM0Diagnostic(world: World): void {
  for (const id of HERITAGE_SCENE_IDS) {
    hideHeritageNode(world, id);
  }

  applyM0Camera(world);
  world.camera.far = 80;
  world.camera.updateProjectionMatrix();
}

export function applyM0Camera(world: World): void {
  world.player.position.set(0, 0, 0);
  world.player.rotation.set(0, 0, 0);

  const camera = world.camera;
  worldPosition.set(
    M0_CAMERA_POSITION[0],
    M0_CAMERA_POSITION[1],
    M0_CAMERA_POSITION[2],
  );
  worldTarget.set(
    M0_CAMERA_TARGET[0],
    M0_CAMERA_TARGET[1],
    M0_CAMERA_TARGET[2],
  );
  if (camera.parent != null) {
    camera.parent.updateWorldMatrix(true, false);
    camera.position.copy(camera.parent.worldToLocal(worldPosition));
  } else {
    camera.position.copy(worldPosition);
  }
  camera.lookAt(worldTarget);
}
