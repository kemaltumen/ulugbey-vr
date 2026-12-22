import { AssetManager } from '@iwsdk/core';
import type { Object3D } from '@iwsdk/core';

export async function instantiateDiagnosticGlb(): Promise<Object3D> {
  await AssetManager.loadGLTFById('m0-diagnostic-token');
  const gltf = AssetManager.getGLTF('m0-diagnostic-token');
  if (gltf == null) {
    throw new Error(
      'Diagnostic GLB failed to load. Run npm run assets:diagnostic and confirm public/models/m0_diagnostic_pbr_token.glb exists.',
    );
  }
  const root = gltf.scene;
  root.name = 'm0-diagnostic-pbr-token';
  root.traverse((object) => {
    object.castShadow = false;
    object.receiveShadow = false;
  });
  return root;
}
