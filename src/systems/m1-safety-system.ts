import { LocomotionSystem, Vector3, createSystem } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import {
  SEATED_EYE_M,
  STANDING_EYE_M,
  resolveSafePose,
  type PlayerPose,
} from '../science/movement-safety.js';

export class M1SafetySystem extends createSystem({
  state: { required: [M1ExperienceState] },
}) {
  private readonly target = new Vector3();
  private restoredHint = '';

  public lastRestoreHint(): string {
    return this.restoredHint;
  }

  public override update(): void {
    const state = this.queries.state.entities.values().next().value;
    if (state == null) {
      return;
    }
    const player = this.world.player.position;
    const pose: PlayerPose = { x: player.x, y: player.y, z: player.z };
    const lastSafe: PlayerPose = {
      x: Number(state.getValue(M1ExperienceState, 'lastSafeX')),
      y: Number(state.getValue(M1ExperienceState, 'lastSafeY')),
      z: Number(state.getValue(M1ExperienceState, 'lastSafeZ')),
    };
    const resolved = resolveSafePose(pose, lastSafe);
    if (resolved.restored || resolved.slid) {
      this.target.set(resolved.pose.x, resolved.pose.y, resolved.pose.z);
      const locomotion = this.world.getSystem(LocomotionSystem);
      if (locomotion) {
        locomotion.setPlayerPosition(this.target);
      } else {
        this.world.player.position.copy(this.target);
      }
      this.restoredHint = resolved.restored
        ? 'Son guvenli konuma donuldu.'
        : 'Duvar sinirinda kaydirildi.';
    }
    if (!resolved.restored) {
      state.setValue(M1ExperienceState, 'lastSafeX', resolved.pose.x);
      state.setValue(M1ExperienceState, 'lastSafeY', resolved.floor.floorY);
      state.setValue(M1ExperienceState, 'lastSafeZ', resolved.pose.z);
      if (!resolved.slid) {
        this.restoredHint = '';
      }
    }

    const seated = Boolean(state.getValue(M1ExperienceState, 'seated'));
    const review = Boolean(state.getValue(M1ExperienceState, 'reviewMode'));
    const eye = seated ? SEATED_EYE_M : STANDING_EYE_M;
    if (!this.world.session && !review) {
      this.world.camera.position.y = eye;
    }
  }
}
