import { InputComponent, Pressed, RayInteractable, Vector3, Visibility, createSystem } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { M1CatalogSystem } from './m1-catalog-system.js';
import { M1SkySystem, findNearestStar } from './m1-sky-system.js';
import { rayHitsPanel, readAimRay } from '../quest-polish/xr-ray.js';

export class M1SelectSystem extends createSystem({
  state: { required: [M1ExperienceState] },
  pressed: { required: [RayInteractable, Pressed] },
}) {
  private readonly rayDir = new Vector3();
  private readonly rayOrigin = new Vector3();

  private choose(id: number, name: string): void {
    const state = this.queries.state.entities.values().next().value;
    const sky = this.world.getSystem(M1SkySystem);
    if (!state || !sky) return;
    sky.setSelected(id);
    state.setValue(M1ExperienceState, 'selectedStar', name);
    state.setValue(M1ExperienceState, 'selectedStarInfo', sky.selectionInfo(id));
    if (state.getValue(M1ExperienceState, 'menusHidden') === true) {
      state.setValue(M1ExperienceState, 'starPanelOpen', true);
    }
  }

  private menuOpen(): boolean {
    const menu = this.world.getSceneEntity('ObservePanel');
    return menu?.getValue(Visibility, 'isVisible') === true;
  }

  public override init(): void {
    this.queries.pressed.subscribe('qualify', (entity) => {
      if (entity.object3D?.userData.panelAction != null) return;
      if (this.menuOpen()) return;
      const id: unknown = entity.object3D?.userData.starId;
      const name: unknown = entity.object3D?.userData.starLabel;
      if (typeof id === 'number' && typeof name === 'string') this.choose(id, name);
    });
    window.addEventListener('pointerdown', this.onPointer);
    this.cleanupFuncs.push(() => {
      window.removeEventListener('pointerdown', this.onPointer);
    });
  }

  public override update(): void {
    const state = this.queries.state.entities.values().next().value;
    if (state?.getValue(M1ExperienceState, 'catalogMarkers') !== true) return;
    if (this.menuOpen()) return;
    const right = this.input.xr.gamepads.right;
    const left = this.input.xr.gamepads.left;
    const pressed =
      right?.getSelectStart() === true ||
      right?.getButtonDown(InputComponent.Trigger) === true ||
      left?.getSelectStart() === true ||
      left?.getButtonDown(InputComponent.Trigger) === true;
    if (!pressed) {
      return;
    }
    for (const hand of ['left', 'right'] as const) {
      readAimRay(this.world, this.rayOrigin, this.rayDir, hand);
      if (this.aimHitsUi()) return;
      const catalog = this.world.getSystem(M1CatalogSystem);
      const hit = catalog?.pickFromRay(this.rayOrigin, this.rayDir);
      if (hit == null) continue;
      this.choose(hit.id, hit.label);
      return;
    }
  }

  private aimHitsUi(): boolean {
    const ids: Array<[string, number, number]> = [
      ['ObservePanel', 0.42, 0.3],
      ['LaunchPanel', 0.5, 0.32],
      ['StarPanel', 0.56, 0.32],
    ];
    for (const [id, hw, hh] of ids) {
      const object = this.world.getSceneObject(id) ?? this.world.scene.getObjectByName(id);
      if (object == null || !object.visible) continue;
      if (rayHitsPanel(object, this.rayOrigin, this.rayDir, hw, hh)) return true;
    }
    return false;
  }

  private onPointer = (): void => {
    if (!new URLSearchParams(location.search).has('review')) return;
    const sky = this.world.getSystem(M1SkySystem);
    if (!sky) return;
    const camera = this.world.camera;
    const d = camera.getWorldDirection(camera.position.clone().set(0, 0, 0));
    const az = ((Math.atan2(d.x, -d.z) * 180) / Math.PI + 360) % 360;
    const alt = (Math.asin(Math.max(-1, Math.min(1, d.y))) * 180) / Math.PI;
    const s = findNearestStar(sky.stars, az, alt);
    if (s) this.choose(s.catalog.id, s.catalog.proper ?? s.catalog.bayer ?? `HYG ${s.catalog.id}`);
  };
}
