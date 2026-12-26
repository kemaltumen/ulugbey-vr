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
  'a09-astrolabe': {
    name: 'A09 Interactive brass astrolabe',
    type: AssetType.GLTF,
    url: publicAssetUrl('models/m1/a09.glb'),
    priority: 'critical',
  },
  'm1-panel-launch': {
    name: 'M1 launch panel',
    type: AssetType.UIKitML,
    url: publicAssetUrl('ui/m1-launch.uikitml'),
    priority: 'critical',
  },
  'nasa-milky-way': {
    name: 'NASA SVS 4851 Milky Way 2020 celestial',
    type: AssetType.Texture,
    url: publicAssetUrl('textures/sky/nasa_milkyway_2020_celestial_4k.jpg'),
    priority: 'lazy',
  },
  'm1-panel-observe': {
    name: 'M1 observation panel',
    type: AssetType.UIKitML,
    url: publicAssetUrl('ui/m1-observe.uikitml'),
    priority: 'critical',
  },
  'a01-terrace': { name: 'a01-terrace', type: AssetType.GLTF, url: publicAssetUrl('models/heritage/walkable_levels.glb'), priority: 'lazy' },
  'a02-arches': { name: 'a02-arches', type: AssetType.GLTF, url: publicAssetUrl('models/heritage/observatory_cylinder.glb'), priority: 'lazy' },
  'heritage-interior': { name: 'heritage-interior', type: AssetType.GLTF, url: publicAssetUrl('models/heritage/interior_galleries.glb'), priority: 'lazy' },
  'heritage-meridian': { name: 'heritage-meridian', type: AssetType.GLTF, url: publicAssetUrl('models/heritage/meridian_arc.glb'), priority: 'lazy' },
  'heritage-cart': { name: 'heritage-cart', type: AssetType.GLTF, url: publicAssetUrl('models/heritage/meridian_cart.glb'), priority: 'lazy' },
  'a08-table': { name: 'a08-table', type: AssetType.GLTF, url: publicAssetUrl('models/heritage/scholar_room.glb'), priority: 'lazy' },
  'heritage-roof-instruments': { name: 'heritage-roof-instruments', type: AssetType.GLTF, url: publicAssetUrl('models/heritage/roof_instruments.glb'), priority: 'lazy' },
  'heritage-terrain': { name: 'heritage-terrain', type: AssetType.GLTF, url: publicAssetUrl('models/heritage/kuhak_terrain.glb'), priority: 'lazy' },
  'a11-skyline': { name: 'a11-skyline', type: AssetType.GLTF, url: publicAssetUrl('models/heritage/timurid_samarkand.glb'), priority: 'lazy' },
  'heritage-nav-roof': { name: 'heritage-nav-roof', type: AssetType.GLTF, url: publicAssetUrl('models/heritage/nav_roof.glb'), priority: 'lazy' },
  'heritage-nav-galleries': { name: 'heritage-nav-galleries', type: AssetType.GLTF, url: publicAssetUrl('models/heritage/nav_galleries.glb'), priority: 'lazy' },
  'ulugh-beg-seated': { name: 'ulugh-beg-seated', type: AssetType.GLTF, url: publicAssetUrl('models/quest-polish/ulugh_beg_seated.glb'), priority: 'lazy' },
  'ulugh-beg-realistic': { name: 'ulugh-beg-realistic', type: AssetType.GLTF, url: publicAssetUrl('models/heritage-integration/ulugh_beg_realistic.glb'), priority: 'lazy' },
  'ornate-celestial-globe': { name: 'ornate-celestial-globe', type: AssetType.GLTF, url: publicAssetUrl('models/heritage-integration/ornate_celestial_globe.glb'), priority: 'lazy' },
  'ornate-celestial-globe-lod1': { name: 'ornate-celestial-globe-lod1', type: AssetType.GLTF, url: publicAssetUrl('models/heritage-integration/ornate_celestial_globe_lod1.glb'), priority: 'lazy' },
  'carved-stool': { name: 'carved-stool', type: AssetType.GLTF, url: publicAssetUrl('models/heritage-integration/carved_stool.glb'), priority: 'lazy' },
  'bound-manuscripts': { name: 'bound-manuscripts', type: AssetType.GLTF, url: publicAssetUrl('models/heritage-integration/bound_manuscripts.glb'), priority: 'lazy' },
  'open-folio-and-ink': { name: 'open-folio-and-ink', type: AssetType.GLTF, url: publicAssetUrl('models/heritage-integration/open_folio_and_ink.glb'), priority: 'lazy' },
  'ornate-reading-table': { name: 'ornate-reading-table', type: AssetType.GLTF, url: publicAssetUrl('models/heritage-integration/ornate_reading_table.glb'), priority: 'lazy' },
  'samarkand-walk': { name: 'samarkand-walk', type: AssetType.GLTF, url: publicAssetUrl('models/quest-polish/samarkand_walk.glb'), priority: 'lazy' },
  'samarkand-nav': { name: 'samarkand-nav', type: AssetType.GLTF, url: publicAssetUrl('models/quest-polish/samarkand_nav.glb'), priority: 'lazy' },
});
