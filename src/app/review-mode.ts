import { Vector3, type World } from '@iwsdk/core';

export const REVIEW_PRESETS = [
  { id: '1', name: 'Giris', position: [0, 1.7, -2.35], target: [0, 1.45, 8] },
  { id: '2', name: 'Panorama', position: [4.6, 2.5, -2.8], target: [-0.4, 1.5, 1.6] },
  { id: '3', name: 'Gozlem', position: [0, 1.65, 2.45], target: [0, 1.4, 14] },
  { id: '4', name: 'Mimari', position: [0.0, 1.72, -1.35], target: [0.0, 2.4, -3.6] },
  { id: '5', name: 'Usturlab', position: [-1.18, 1.26, 0.92], target: [-1.6, 0.86, 0.4] },
  { id: '6', name: 'Masa', position: [-0.55, 1.38, 0.95], target: [-1.55, 0.82, 0.4] },
  { id: '7', name: 'Gokyuzu', position: [0, 1.7, 2.55], target: [0, 9.5, 10] },
  { id: '8', name: 'Arayuz', position: [1.15, 1.4, 0.85], target: [1.55, 1.35, 1.7] },
] as const;

let activePreset = 0;
let diagnostics = false;

const worldPosition = new Vector3();
const worldTarget = new Vector3();
const cameraWorld = new Vector3();

function lookAt(
  world: World,
  position: readonly [number, number, number],
  target: readonly [number, number, number],
): void {
  const camera = world.camera;
  worldPosition.set(position[0], position[1], position[2]);
  worldTarget.set(target[0], target[1], target[2]);
  if (camera.parent != null) {
    camera.parent.updateWorldMatrix(true, false);
    camera.position.copy(camera.parent.worldToLocal(worldPosition));
  } else {
    camera.position.copy(worldPosition);
  }
  camera.lookAt(worldTarget);
}

export function isReviewMode(): boolean {
  const params = new URLSearchParams(window.location.search);
  return params.has('review');
}

export function applyReviewPreset(world: World, index: number): void {
  const preset = REVIEW_PRESETS[index];
  if (preset == null) {
    return;
  }
  activePreset = index;
  lookAt(world, preset.position, preset.target);
}

function rendererStats(world: World): string {
  const renderer = world.renderer;
  const info = renderer.info;
  world.camera.getWorldPosition(cameraWorld);
  return `cizim ${info.render.calls}  ucgen ${info.render.triangles}  doku ${info.memory.textures}  geo ${info.memory.geometries}  kamera ${cameraWorld.x.toFixed(2)} ${cameraWorld.y.toFixed(2)} ${cameraWorld.z.toFixed(2)}`;
}

export function enableReviewMode(world: World): void {
  const launchPanel = world.getSceneObject('LaunchPanel');
  if (launchPanel != null) {
    launchPanel.visible = false;
  }

  const banner = document.createElement('div');
  banner.id = 'review-banner';
  banner.style.cssText =
    'position:fixed;z-index:30;left:12px;top:12px;padding:8px 10px;background:rgba(9,19,33,.86);color:#f3c889;font:12px Georgia,serif;border:1px solid #b58a49;max-width:520px';
  document.body.appendChild(banner);

  const exit = document.createElement('a');
  exit.id = 'review-exit';
  exit.href = window.location.pathname;
  exit.textContent = 'Incelemeden cik';
  exit.style.cssText =
    'position:fixed;z-index:30;right:12px;top:12px;padding:8px 10px;background:rgba(9,19,33,.86);color:#f3c889;font:12px Georgia,serif;border:1px solid #b58a49';
  document.body.appendChild(exit);

  const diag = document.createElement('div');
  diag.id = 'review-diagnostics';
  diag.style.cssText =
    'position:fixed;z-index:30;left:12px;bottom:12px;padding:8px 10px;background:rgba(9,19,33,.86);color:#c2a77d;font:12px Georgia,serif;border:1px solid #b58a49;max-width:520px;display:none';
  document.body.appendChild(diag);

  const refreshBanner = () => {
    const preset = REVIEW_PRESETS[activePreset];
    banner.textContent =
      preset == null
        ? 'Gelistirici gorsel inceleme kipi.'
        : `Inceleme: ${preset.id} ${preset.name}. 1-8 kamera, D tani, tuketici uygulamasi degildir.`;
  };

  const apply = (index: number) => {
    applyReviewPreset(world, index);
    refreshBanner();
  };
  apply(0);

  window.addEventListener('keydown', (event) => {
    const idx = Number(event.key) - 1;
    if (idx >= 0 && idx < REVIEW_PRESETS.length) {
      apply(idx);
    }
    if (event.key === 'd' || event.key === 'D') {
      diagnostics = !diagnostics;
      diag.style.display = diagnostics ? 'block' : 'none';
    }
  });

  const tick = () => {
    const preset = REVIEW_PRESETS[activePreset];
    if (preset != null) {
      lookAt(world, preset.position, preset.target);
    }
    if (diagnostics) {
      diag.textContent = `${rendererStats(world)}. Varliklar: A01-A11, HYG 4.4, yerel dekoderler.`;
    }
    window.requestAnimationFrame(tick);
  };
  window.requestAnimationFrame(tick);
}
