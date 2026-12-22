export interface RuntimeCapabilities {
  secureContext: boolean;
  webgl2: boolean;
  webxrApi: boolean;
  immersiveVr: boolean;
  messages: string[];
}

export async function probeCapabilities(): Promise<RuntimeCapabilities> {
  const messages: string[] = [];
  const secureContext = window.isSecureContext;
  if (!secureContext) {
    messages.push(
      'WebXR requires a secure context. Open this page over HTTPS or http://localhost. An HTTP LAN address is not sufficient for immersive VR.',
    );
  }

  const canvas = document.createElement('canvas');
  const webgl2 = canvas.getContext('webgl2') !== null;
  if (!webgl2) {
    messages.push('WebGL 2 is required and was not available in this browser.');
  }

  const webxrApi = 'xr' in navigator && navigator.xr !== undefined;
  let immersiveVr = false;
  if (!webxrApi) {
    messages.push(
      'navigator.xr is missing. Use Meta Quest Browser on a headset, or the IWSDK IWER desktop emulator on localhost.',
    );
  } else if (navigator.xr) {
    try {
      immersiveVr = await navigator.xr.isSessionSupported('immersive-vr');
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      messages.push(`immersive-vr support check failed: ${detail}`);
    }
    if (!immersiveVr) {
      messages.push(
        'This browser does not currently offer immersive-vr. On desktop, open the localhost URL so IWER can emulate a Quest. On Quest, use the headset browser over HTTPS.',
      );
    }
  }

  return { secureContext, webgl2, webxrApi, immersiveVr, messages };
}
