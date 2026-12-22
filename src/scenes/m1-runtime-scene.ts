import {
  AssetManager,
  Mesh,
  MeshStandardMaterial,
  OneHandGrabbable,
  RayInteractable,
  SphereGeometry,
  TextureLoader,
  type Object3D,
  type World,
} from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { M1SkySystem } from '../systems/m1-sky-system.js';

const MOVABLE = ['Rete', 'Alidade', 'Plate'] as const;
const LIGHTMAP_IDS = [
  'a01-terrace',
  'a02-arches',
  'a03-tiles',
  'a04-columns',
  'a05-balustrade',
  'a06-doors',
  'a07-lanterns',
  'a08-table',
  'a10-manuscripts',
  'a11-skyline',
] as const;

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

async function applyLightmaps(world: World): Promise<void> {
  const loader = new TextureLoader();
  for (const id of LIGHTMAP_IDS) {
    const object = asObject3D(world.getSceneObject(id));
    if (object == null) {
      continue;
    }
    const file = id.split('-')[0];
    const url = `${import.meta.env.BASE_URL}lightmaps/m1/${file}_ao.png`;
    try {
      const texture = await loader.loadAsync(url);
      texture.channel = 1;
      texture.flipY = false;
      object.traverse((child) => {
        if (!(child instanceof Mesh)) {
          return;
        }
        const materials = Array.isArray(child.material)
          ? child.material
          : [child.material];
        for (const material of materials) {
          if (material instanceof MeshStandardMaterial) {
            material.aoMap = texture;
            material.aoMapIntensity = 0.72;
            material.needsUpdate = true;
          }
        }
      });
    } catch {
      // Missing lightmaps stay non-fatal; runtime then uses direct PBR only.
    }
  }
}

function addStarPickTargets(world: World): void {
  const sky = world.getSystem(M1SkySystem);
  if (sky == null) {
    return;
  }
  const geometry = new SphereGeometry(0.55, 8, 8);
  const material = new MeshStandardMaterial({
    color: 0x091321,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  for (const star of sky.stars) {
    if (star.catalog.proper == null && star.catalog.mag > 1.5) {
      continue;
    }
    const mesh = new Mesh(geometry, material);
    const label = star.catalog.proper ?? star.catalog.bayer ?? `HYG ${star.catalog.id}`;
    mesh.name = `star-pick-${label}`;
    const [x, y, z] = [
      70 * Math.cos((star.altDeg * Math.PI) / 180) * Math.sin((star.azDeg * Math.PI) / 180),
      70 * Math.sin((star.altDeg * Math.PI) / 180),
      -70 * Math.cos((star.altDeg * Math.PI) / 180) * Math.cos((star.azDeg * Math.PI) / 180),
    ];
    mesh.position.set(x, y, z);
    mesh.userData.starLabel = label;
    mesh.userData.starInfo = `mag ${star.catalog.mag.toFixed(2)}  az ${star.azDeg.toFixed(1)}  alt ${star.altDeg.toFixed(1)}  kaynak HYG 4.4 / J2000 ilerletildi`;
    const entity = world.createTransformEntity(mesh);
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
  document.title = `M1 ${step}`;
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
  });
  mark('lightmaps');
  void applyLightmaps(world);
  mark('sky');
  await waitForSky(world);
  mark('star-picks');
  try {
    addStarPickTargets(world);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.warn(`Star pick targets skipped: ${detail}`);
  }
  mark('ready');
}
