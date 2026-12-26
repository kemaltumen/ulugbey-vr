import {
  AssetManager,
  OneHandGrabbable,
  RayInteractable,
  type Object3D,
  type World,
} from '@iwsdk/core';
import { applyQualityProfile, detectQualityProfile } from '../app/quality-profile.js';
import { M1ExperienceState } from '../components/m1-state.js';
import { M1SkySystem } from '../systems/m1-sky-system.js';

const MOVABLE = ['Rete', 'Alidade', 'Plate'] as const;
function asObject3D(value: unknown): Object3D | undefined {
  if (value == null || typeof value !== 'object') {
    return undefined;
  }
  const candidate = value as Object3D & {
    scene?: unknown;
    object3D?: unknown;
  };
  if (typeof candidate.traverse === 'function') {
    return candidate;
  }
  if (candidate.scene != null) {
    return asObject3D(candidate.scene);
  }
  if (candidate.object3D != null) {
    return asObject3D(candidate.object3D);
  }
  return undefined;
}

async function loadGltfScene(id: string): Promise<Object3D> {
  await AssetManager.loadGLTFById(id);
  const loaded = asObject3D(AssetManager.getGLTF(id));
  if (loaded == null) {
    throw new Error(`M1 asset failed to load: ${id}`);
  }
  return loaded;
}

function findAstrolabe(world: World): Object3D | undefined {
  const named = [
    asObject3D(world.getSceneObject('a09-astrolabe')),
    asObject3D(world.scene.getObjectByName('A09 Interactive brass astrolabe')),
    asObject3D(world.scene.getObjectByName('A09_Astrolabe')),
  ];
  for (const candidate of named) {
    if (candidate != null) {
      return candidate;
    }
  }
  let found: Object3D | undefined;
  world.scene.traverse((child) => {
    if (found != null) {
      return;
    }
    if (child.getObjectByName('Rete') != null && child.getObjectByName('Alidade') != null) {
      found = child;
    }
  });
  return found;
}

async function waitForAstrolabe(world: World): Promise<Object3D> {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const found = findAstrolabe(world);
    if (found != null) {
      return found;
    }
    await new Promise((resolve) => {
      window.setTimeout(resolve, 50);
    });
  }
  return loadGltfScene('a09-astrolabe');
}

function bindMovableParts(world: World, astrolabe: Object3D): void {
  const parentEntity = world.getSceneEntity('a09-astrolabe');
  const parentObject = parentEntity?.object3D ?? astrolabe;
  const movables: Object3D[] = [];
  astrolabe.traverse((child) => {
    if (MOVABLE.includes(child.name as (typeof MOVABLE)[number])) {
      movables.push(child);
    }
  });
  for (const child of movables) {
    const localPosition = child.position.clone();
    const localQuaternion = child.quaternion.clone();
    const localScale = child.scale.clone();
    const entity =
      parentEntity != null
        ? world.createTransformEntity(child, parentEntity)
        : world.createTransformEntity(child);
    if (child.parent !== parentObject) {
      parentObject.add(child);
    }
    child.position.copy(localPosition);
    child.quaternion.copy(localQuaternion);
    child.scale.copy(localScale);
    entity.addComponent(OneHandGrabbable, { translate: false, rotate: true });
    entity.addComponent(RayInteractable);
  }
}



async function waitForSky(world: World): Promise<void> {
  const sky = world.getSystem(M1SkySystem);
  if (sky == null) {
    return;
  }
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (sky.stars.length > 0) {
      return;
    }
    await new Promise((resolve) => {
      window.setTimeout(resolve, 50);
    });
  }
}

function mark(step: string): void {
  document.title = `M1.2 ${step}`;
  const load = document.getElementById('status-load');
  if (load != null) {
    load.textContent = `Yukleme: ${step}`;
  }
}

export async function prepareM1Runtime(world: World): Promise<void> {
  mark('find-astrolabe');
  const astrolabe = await waitForAstrolabe(world);
  mark('bind-astrolabe');
  bindMovableParts(world, astrolabe);
  mark('state');
  const stateRoot = world.createTransformEntity();
  stateRoot.addComponent(M1ExperienceState, {
    selectedStar: '',
    selectedStarInfo: '',
    astrolabeResetToken: 0,
    observationPoint: 'terrace-center',
    reviewMode: new URLSearchParams(window.location.search).has('review'),
    skyOnly: false,
    experienceMode: 'free',
    showHistoricalSky: true,
    showModernSky: false,
    showZijSky: false,
    showStarNames: false,
    menusHidden: true,
    seated: false,
    magnifyDifferences: false,
    timePlaying: false,
    timeScale: 1,
    hourOffset: 0,
    audioMuted: false,
    audioPaused: false,
    audioVolume: 0.35,
    showAtmosphere: true,
    showMilkyWay: true,
    lightPollution: 0.15,
    precessionT: 0,
    tourStep: 0,
    quizIndex: 0,
    experimentIndex: 0,
    measurementReady: false,
    lastSafeX: 11,
    lastSafeY: 0,
    lastSafeZ: 4,
    walkSpeed: window.localStorage.getItem('ulugbey-walk-speed-v2') ?? 'medium',
    hoverStar: '',
    fpsVisible: new URLSearchParams(window.location.search).has('fps'),
    catalogMarkers: false,
    starPanelOpen: false,
    panelRecenter: 0,
    cityActive: false,
    offlineReady: false,
  });
  applyQualityProfile(world, detectQualityProfile());
  mark('sky');
  await waitForSky(world);
  mark('ready');
}
