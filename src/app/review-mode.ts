import { Vector3, type World } from '@iwsdk/core';

export const REVIEW_PRESETS = [
  {
    "id": "1",
    "name": "Rasathane dis gorunus",
    "position": [
      78,
      26,
      -83
    ],
    "target": [
      0,
      -11,
      0
    ]
  },
  {
    "id": "2",
    "name": "Acik gozlem catisi",
    "position": [
      11,
      1.66,
      -10
    ],
    "target": [
      -7,
      1.2,
      42
    ]
  },
  {
    "id": "3",
    "name": "Meridyen yayi",
    "position": [
      2.9,
      -31.7,
      -11
    ],
    "target": [
      0,
      -16.5,
      12
    ]
  },
  {
    "id": "4",
    "name": "Calisma galerisi",
    "position": [
      10.4,
      -8.35,
      7
    ],
    "target": [
      12,
      -9.15,
      4.8
    ]
  },
  {
    "id": "5",
    "name": "Usturlab",
    "position": [
      12,
      -8.65,
      5.77
    ],
    "target": [
      12,
      -9.14,
      5
    ]
  },
  {
    "id": "6",
    "name": "Kent panoramasi",
    "position": [
      -12,
      1.7,
      15
    ],
    "target": [
      -276,
      -43,
      268
    ]
  },
  {
    "id": "7",
    "name": "Gokyuzu",
    "position": [
      11,
      1.66,
      4
    ],
    "target": [
      11,
      17,
      28
    ]
  },
  {
    "id": "8",
    "name": "Bilim paneli",
    "position": [
      12,
      1.5,
      4.2
    ],
    "target": [
      13,
      1.15,
      5.75
    ]
  },
  {
    "id": "9",
    "name": "Samanyolu / Deneb yonu",
    "position": [
      11,
      1.66,
      4
    ],
    "target": [
      30.8,
      35.6,
      -3.6
    ]
  }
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

  const guide = document.createElement('div');
  guide.id = 'review-controls';
  guide.style.cssText =
    'position:fixed;z-index:30;right:12px;bottom:12px;padding:10px 12px;background:rgba(9,19,33,.9);color:#f4efe4;font:12px Georgia,serif;border:1px solid #b58a49;max-width:320px;line-height:1.45';
  guide.innerHTML =
    '<strong style="color:#f3c889">İnceleme kontrolleri</strong><br>Sol X / Y: menüyü aç-kapat<br>Sağ A: katalog hale ve adları<br>Sol/sağ tetik: işaretle ve seç<br>Sol çubuk: yürü · Sağ çubuk: dön<br>1-9 kamera · V yürüyüş · G tanı';
  document.body.appendChild(guide);

  const refreshBanner = () => {
    const preset = REVIEW_PRESETS[activePreset];
    banner.textContent =
      preset == null
        ? 'Gelistirici gorsel inceleme kipi.'
        : `Inceleme: ${preset.id} ${preset.name}. 1-9 kamera, V yuruyus, G tani.`;
  };

  const apply = (index: number) => {
    applyReviewPreset(world, index);
    refreshBanner();
  };
  apply(0);

  let walk = false;
  const keys = new Set<string>();
  window.addEventListener('keydown', (event) => {
    keys.add(event.key.toLowerCase());
    const idx = event.key === '9' ? 8 : Number(event.key) - 1;
    if (idx >= 0 && idx < REVIEW_PRESETS.length) {
      walk = false;
      apply(idx);
    }
    if (event.key === 'g' || event.key === 'G') {
      diagnostics = !diagnostics;
      diag.style.display = diagnostics ? 'block' : 'none';
    }
    if ((event.key === 'v' || event.key === 'V') && !event.repeat) {
      walk = !walk;
      banner.textContent = walk
        ? 'Inceleme yuruyusu: WASD, guvenlik kurallari acik. 1-8 kamera.'
        : banner.textContent;
    }
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
  });

  const tick = () => {
    if (walk) {
      const step = 0.12;
      if (keys.has('w')) world.player.position.z -= step;
      if (keys.has('s')) world.player.position.z += step;
      if (keys.has('a')) world.player.position.x -= step;
      if (keys.has('d')) world.player.position.x += step;
    } else {
      const preset = REVIEW_PRESETS[activePreset];
      if (preset != null) {
        lookAt(world, preset.position, preset.target);
      }
    }
    if (diagnostics) {
      diag.textContent = `${rendererStats(world)}. Heritage VR, HYG 4.4, yerel varliklar.`;
    }
    window.requestAnimationFrame(tick);
  };
  window.requestAnimationFrame(tick);
}
