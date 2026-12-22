import { AssetType, defineAssets } from '@iwsdk/core';

const publicAssetUrl = (filePath: string): string =>
  `${import.meta.env.BASE_URL}${filePath.replace(/^\/+/u, '')}`;

export default defineAssets({
  'm0-diagnostic-token': {
    name: 'M0 Diagnostic PBR Token',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m0_diagnostic_pbr_token.glb'),
    priority: 'critical',
  },
});
