import {
  AssetManager,
  type AssetManifest,
  type World,
} from '@iwsdk/core';

function publicUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/u, '')}`;
}

export function configureLocalDecoders(
  world: World,
  manifest: AssetManifest,
): void {
  // World.create initializes AssetManager with the IWSDK CDN decoder fallback.
  // Re-init points Draco/KTX2 at same-origin files, then the manifest must be
  // registered again because init() clears the previous catalog.
  AssetManager.init(world.renderer, world, {
    dracoDecoderPath: publicUrl('decoders/draco/gltf/'),
    ktx2TranscoderPath: publicUrl('decoders/basis/'),
  });
  AssetManager.registerManifest(manifest);
}
