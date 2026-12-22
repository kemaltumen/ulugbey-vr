import { AssetType, defineAssets } from '@iwsdk/core';

const publicAssetUrl = (filePath: string): string =>
  `${import.meta.env.BASE_URL}${filePath.replace(/^\/+/u, '')}`;

export default defineAssets({
  'm0-diagnostic-token': {
    name: 'M0 Diagnostic PBR Token',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m0_diagnostic_pbr_token.glb'),
    priority: 'lazy',
  },
  'a01-terrace': {
    name: 'A01 Observation terrace',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m1/a01.glb'),
    priority: 'critical',
  },
  'a02-arches': {
    name: 'A02 Timurid pointed arches',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m1/a02.glb'),
    priority: 'critical',
  },
  'a03-tiles': {
    name: 'A03 Geometric ceramic tiles',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m1/a03.glb'),
    priority: 'critical',
  },
  'a04-columns': {
    name: 'A04 Stone columns',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m1/a04.glb'),
    priority: 'critical',
  },
  'a05-balustrade': {
    name: 'A05 Stone balustrade',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m1/a05.glb'),
    priority: 'critical',
  },
  'a06-doors': {
    name: 'A06 Carved wooden doors',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m1/a06.glb'),
    priority: 'lazy',
  },
  'a07-lanterns': {
    name: 'A07 Brass lanterns',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m1/a07.glb'),
    priority: 'critical',
  },
  'a08-table': {
    name: 'A08 Astronomer worktable',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m1/a08.glb'),
    priority: 'critical',
  },
  'a09-astrolabe': {
    name: 'A09 Interactive brass astrolabe',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m1/a09.glb'),
    priority: 'critical',
  },
  'a10-manuscripts': {
    name: 'A10 Manuscript objects',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m1/a10.glb'),
    priority: 'lazy',
  },
  'a11-skyline': {
    name: 'A11 Distant Samarkand skyline',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m1/a11.glb'),
    priority: 'lazy',
  },
  'm1-panel-launch': {
    name: 'M1 launch panel',
    type: AssetType.UIKitML,
    url: publicAssetUrl('ui/m1-launch.uikitml'),
    priority: 'critical',
  },
  'm1-panel-observe': {
    name: 'M1 observation panel',
    type: AssetType.UIKitML,
    url: publicAssetUrl('ui/m1-observe.uikitml'),
    priority: 'critical',
  },
});
