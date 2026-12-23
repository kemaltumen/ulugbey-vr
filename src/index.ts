import { VisibilityState, World } from '@iwsdk/core';
import projectOptions from 'virtual:iwsdk-project';
import './styles/launch.css';
import assets from './assets.js';
import { formatBuildId } from './app/build-id.js';
import { probeCapabilities } from './app/capabilities.js';
import { configureLocalDecoders } from './app/decoders.js';
import { enableReviewMode, isReviewMode } from './app/review-mode.js';
import {
  bindXrButtons,
  setEnterEnabled,
  setImmersiveUi,
  setMessage,
  setText,
} from './app/status.js';
import { isolateM0Diagnostic } from './scenes/m0-isolation.js';
import { buildM0ValidationScene } from './scenes/m0-validation-scene.js';
import { prepareM1Runtime } from './scenes/m1-runtime-scene.js';
import { DiagnosticSelectSystem } from './systems/diagnostic-select-system.js';
import { M1AstrolabeSystem } from './systems/m1-astrolabe-system.js';
import { M1AudioSystem } from './systems/m1-audio-system.js';
import { M1ComfortSystem } from './systems/m1-comfort-system.js';
import { M1SafetySystem } from './systems/m1-safety-system.js';
import { M1SelectSystem } from './systems/m1-select-system.js';
import { M1SkySystem } from './systems/m1-sky-system.js';
import { M1UiSystem } from './systems/m1-ui-system.js';
import { checkIdle, keepOfflineCopy, startOffline } from './offline.js';

function container(): HTMLDivElement {
  const element = document.getElementById('scene-container');
  if (!(element instanceof HTMLDivElement)) {
    throw new Error('Missing #scene-container.');
  }
  return element;
}

function isM0Diagnostic(): boolean {
  return new URLSearchParams(window.location.search).has('m0');
}

let runtimeWorld: World | undefined;
const isIdle = (): boolean =>
  runtimeWorld?.visibilityState.peek() === VisibilityState.NonImmersive;

async function boot(): Promise<void> {
  if (import.meta.env.PROD) {
    startOffline(isIdle);
  }
  setText('status-build', formatBuildId());
  const capabilities = await probeCapabilities();
  setText('status-secure', capabilities.secureContext ? 'evet' : 'hayir');
  setText(
    'status-webxr',
    capabilities.immersiveVr ? 'destekleniyor' : 'yok / emulator gerekli',
  );

  if (!capabilities.webgl2) {
    setMessage(capabilities.messages.join(' '), 'error');
    return;
  }

  const world = await World.create(container(), projectOptions);
  runtimeWorld = world;
  configureLocalDecoders(world, assets);

  if (isM0Diagnostic()) {
    world.registerSystem(DiagnosticSelectSystem);
    isolateM0Diagnostic(world);
    try {
      await buildM0ValidationScene(world);
      setText('status-glb', 'M0 tani GLB yuklendi');
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setText('status-glb', 'basarisiz');
      setMessage(detail, 'error');
      return;
    }
  } else {
    world.registerSystem(M1SkySystem);
    world.registerSystem(M1AstrolabeSystem);
    world.registerSystem(M1UiSystem);
    world.registerSystem(M1SelectSystem);
    world.registerSystem(M1ComfortSystem);
    world.registerSystem(M1SafetySystem);
    world.registerSystem(M1AudioSystem);
    try {
      await prepareM1Runtime(world);
      setText('status-glb', 'M1.2 rasathane sahnede');
      document.title = 'M1.2 hazir';
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      setText('status-glb', 'basarisiz');
      setMessage(detail, 'error');
      const heading = document.querySelector('h1');
      if (heading != null) {
        heading.textContent = detail;
      }
      return;
    }
    if (isReviewMode()) {
      const launch = document.getElementById('launch-screen');
      if (launch != null) {
        launch.dataset.immersive = 'true';
      }
      enableReviewMode(world);
    }
  }

  const canEnter = capabilities.secureContext && capabilities.immersiveVr;
  setEnterEnabled(canEnter);
  if (canEnter) {
    setMessage(
      isM0Diagnostic()
        ? 'Hazir. Enter VR ile immersive-vr oturumu acin. Bu surum M0 tani sahnesidir.'
        : 'Hazir. Enter VR ile immersive-vr oturumu acin. Bu surum M1.2 rasathane incelemesidir.',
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
        setMessage(`XR oturumu baslatilamadi: ${detail}`, 'error');
      }
    },
    () => {
      world.getSystem(M1AudioSystem)?.stopAll();
      world.exitXR();
    },
  );

  world.visibilityState.subscribe((state) => {
    const immersive = state !== VisibilityState.NonImmersive;
    setImmersiveUi(immersive);
    setText('status-session', immersive ? `acik (${state})` : 'kapali');
    checkIdle();
  });
  if (import.meta.env.PROD) {
    keepOfflineCopy(isIdle);
  }

  window.addEventListener('pagehide', () => {
    if (world.session) {
      world.exitXR();
    }
  });
}

boot().catch((error: unknown) => {
  const detail = error instanceof Error ? error.message : String(error);
  setMessage(`Baslatma hatasi: ${detail}`, 'error');
});
