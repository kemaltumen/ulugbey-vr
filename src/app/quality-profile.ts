import type { World } from '@iwsdk/core';

export type QualityProfile = 'quest2' | 'quest3' | 'review';

export function detectQualityProfile(): QualityProfile {
  const params = new URLSearchParams(window.location.search);
  const forced = params.get('quality');
  if (forced === 'quest2' || forced === 'quest3' || forced === 'review') {
    return forced;
  }
  return params.has('review') ? 'review' : 'quest3';
}

export function applyQualityProfile(world: World, profile: QualityProfile): void {
  const skyline = world.getSceneObject('a11-skyline');
  const terrain = world.getSceneObject('heritage-terrain');
  if (profile === 'quest2') {
    if (skyline) {
      skyline.visible = false;
    }
    if (terrain) {
      terrain.visible = true;
    }
    world.renderer.setPixelRatio(1);
    return;
  }
  if (skyline) {
    skyline.visible = true;
  }
  if (profile === 'review') {
    world.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  }
}
