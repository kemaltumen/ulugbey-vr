import { InputComponent, Vector3, Visibility, createSystem } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { M1CatalogSystem } from './m1-catalog-system.js';
import { M1SkySystem, findNearestStar } from './m1-sky-system.js';
import { rayHitsPanel, readAimRay } from '../quest-polish/xr-ray.js';

export class M1SelectSystem extends createSystem({
  state: { required: [M1ExperienceState] },
}) {
  private readonly rayDir = new Vector3();
  private readonly rayOrigin = new Vector3();
  private leftWasDown = false;
  private rightWasDown = false;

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

  private panelVisible(id: string): boolean {
    const entity = this.world.getSceneEntity(id);
    if (entity != null) return entity.getValue(Visibility, 'isVisible') === true;
    const object = this.world.getSceneObject(id) ?? this.world.scene.getObjectByName(id);
    return object?.visible === true;
  }

  private menuOpen(): boolean {
    return this.panelVisible('ObservePanel');
  }

  public override update(): void {
    if (this.menuOpen()) {
      this.leftWasDown = this.triggerDown('left');
      this.rightWasDown = this.triggerDown('right');
      return;
    }
    for (const hand of ['left', 'right'] as const) {
      const down = this.triggerDown(hand);
      const was = hand === 'left' ? this.leftWasDown : this.rightWasDown;
      if (hand === 'left') this.leftWasDown = down;
      else this.rightWasDown = down;
      if (!down || was) continue;
      readAimRay(this.world, this.rayOrigin, this.rayDir, hand);
      if (this.aimHitsUi()) return;
      const catalog = this.world.getSystem(M1CatalogSystem);
      const hit = catalog?.hoverStar() ?? catalog?.pickFromRay(this.rayOrigin, this.rayDir) ?? null;
      if (hit == null) continue;
      this.choose(hit.id, hit.name);
      return;
    }
  }

  private triggerDown(hand: 'left' | 'right'): boolean {
    const pad = hand === 'left' ? this.input.xr.gamepads.left : this.input.xr.gamepads.right;
    return (
      pad?.getSelectStart() === true ||
      pad?.getButtonDown(InputComponent.Trigger) === true ||
      (pad?.getButtonValue(InputComponent.Trigger) ?? 0) > 0.55
    );
  }

  private aimHitsUi(): boolean {
    const ids: Array<[string, number, number]> = [
      ['ObservePanel', 0.42, 0.3],
      ['StarPanel', 0.56, 0.32],
    ];
    for (const [id, hw, hh] of ids) {
      if (!this.panelVisible(id)) continue;
      const object = this.world.getSceneObject(id) ?? this.world.scene.getObjectByName(id);
      if (object == null) continue;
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

  public override init(): void {
    window.addEventListener('pointerdown', this.onPointer);
    this.cleanupFuncs.push(() => {
      window.removeEventListener('pointerdown', this.onPointer);
    });
  }
}
