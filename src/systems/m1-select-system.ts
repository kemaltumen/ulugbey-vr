import { Pressed, RayInteractable, createSystem } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { M1SkySystem, findNearestStar } from './m1-sky-system.js';

export class M1SelectSystem extends createSystem({
  state: { required: [M1ExperienceState] },
  pressed: { required: [RayInteractable, Pressed] },
}) {
  public override init(): void {
    this.queries.pressed.subscribe('qualify', (entity) => {
      const object = entity.object3D;
      const label: unknown = object?.userData.starLabel;
      const info: unknown = object?.userData.starInfo;
      if (typeof label !== 'string' || typeof info !== 'string') {
        return;
      }
      const state = this.queries.state.entities.values().next().value;
      if (state == null) {
        return;
      }
      state.setValue(M1ExperienceState, 'selectedStar', label);
      state.setValue(M1ExperienceState, 'selectedStarInfo', info);
    });

    window.addEventListener('pointerdown', this.onPointer);
    this.cleanupFuncs.push(() => {
      window.removeEventListener('pointerdown', this.onPointer);
    });
  }

  private onPointer = (): void => {
    const sky = this.world.getSystem(M1SkySystem);
    const state = this.queries.state.entities.values().next().value;
    if (sky == null || state == null || sky.stars.length === 0) {
      return;
    }
    const camera = this.world.camera;
    const direction = camera.getWorldDirection(camera.position.clone().set(0, 0, 0));
    const az = ((Math.atan2(direction.x, -direction.z) * 180) / Math.PI + 360) % 360;
    const alt =
      (Math.asin(Math.min(1, Math.max(-1, direction.y))) * 180) / Math.PI;
    const star = findNearestStar(sky.stars, az, alt);
    if (star == null) {
      return;
    }
    const label = star.catalog.proper ?? star.catalog.bayer ?? `HYG ${star.catalog.id}`;
    state.setValue(M1ExperienceState, 'selectedStar', label);
    state.setValue(
      M1ExperienceState,
      'selectedStarInfo',
      `mag ${star.catalog.mag.toFixed(2)}  az ${star.azDeg.toFixed(1)}  alt ${star.altDeg.toFixed(1)}  kaynak HYG 4.4 / J2000 ilerletildi`,
    );
  };
}
