import { VisibilityState, World } from '@iwsdk/core';
import projectOptions from 'virtual:iwsdk-project';
import './styles/launch.css';
import assets from './assets.js';
import { formatBuildId } from './app/build-id.js';
import { probeCapabilities } from './app/capabilities.js';
import { configureLocalDecoders } from './app/decoders.js';
import {
  bindXrButtons,
  setEnterEnabled,
  setImmersiveUi,
  setMessage,
  setText,
} from './app/status.js';
import { buildM0ValidationScene } from './scenes/m0-validation-scene.js';
import { DiagnosticSelectSystem } from './systems/diagnostic-select-system.js';

function container(): HTMLDivElement {
  const element = document.getElementById('scene-container');
  if (!(element instanceof HTMLDivElement)) {
    throw new Error('Missing #scene-container.');
  }
  return element;
}

async function boot(): Promise<void> {
  setText('status-build', formatBuildId());
  const capabilities = await probeCapabilities();
  setText('status-secure', capabilities.secureContext ? 'evet' : 'hayır');
  setText(
    'status-webxr',
    capabilities.immersiveVr ? 'destekleniyor' : 'yok / emülatör gerekli',
  );

  if (!capabilities.webgl2) {
    setMessage(capabilities.messages.join(' '), 'error');
    return;
  }

  const world = await World.create(container(), projectOptions);
  configureLocalDecoders(world, assets);
  world.registerSystem(DiagnosticSelectSystem);

  try {
    await buildM0ValidationScene(world);
    setText('status-glb', 'yüklendi');
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    setText('status-glb', 'başarısız');
    setMessage(detail, 'error');
    return;
  }

  const canEnter = capabilities.secureContext && capabilities.immersiveVr;
  setEnterEnabled(canEnter);
  if (canEnter) {
    setMessage(
      'Hazır. Enter XR ile immersive-vr oturumu açın. Kontrolcü ışını ile işaretçilere bakıp tetikleyin.',
      'ok',
    );
  } else {
    setMessage(capabilities.messages.join(' '), 'error');
  }

  bindXrButtons(
    () => {
      try {
        world.launchXR();
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        setMessage(`XR oturumu başlatılamadı: ${detail}`, 'error');
      }
    },
    () => {
      world.exitXR();
    },
  );

  world.visibilityState.subscribe((state) => {
    const immersive = state !== VisibilityState.NonImmersive;
    setImmersiveUi(immersive);
    setText('status-session', immersive ? `açık (${state})` : 'kapalı');
  });

  window.addEventListener('pagehide', () => {
    if (world.session) {
      world.exitXR();
    }
  });
}

boot().catch((error: unknown) => {
  const detail = error instanceof Error ? error.message : String(error);
  setMessage(`Başlatma hatası: ${detail}`, 'error');
});
