import { LocomotionSystem, Vector3, createSystem, type World } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';

export const OBSERVATION_POINTS = {
  'terrace-center': { position: [0, 0, 0.4] as const, yaw: Math.PI },
  entrance: { position: [0, 0, -2.4] as const, yaw: Math.PI },
  observe: { position: [0, 0, 2.6] as const, yaw: Math.PI },
  table: { position: [-1.15, 0, 0.85] as const, yaw: Math.PI / 4 },
} as const;

export type ObservationPointId = keyof typeof OBSERVATION_POINTS;

export class M1ComfortSystem extends createSystem({
  state: { required: [M1ExperienceState] },
}) {
  private lastPoint = '';
  private readonly teleportTarget = new Vector3();

  public teleportToPoint(world: World, id: ObservationPointId): void {
    const point = OBSERVATION_POINTS[id];
    this.teleportTarget.set(point.position[0], point.position[1], point.position[2]);
    const locomotion = world.getSystem(LocomotionSystem);
    if (locomotion != null) {
      locomotion.setPlayerPosition(this.teleportTarget);
    } else {
      world.player.position.copy(this.teleportTarget);
    }
    world.player.rotation.set(0, point.yaw, 0);
    world.camera.rotation.set(0, point.yaw, 0);
  }

  public override update(): void {
    const entity = this.queries.state.entities.values().next().value;
    if (entity == null) {
      return;
    }
    const point = entity.getValue(M1ExperienceState, 'observationPoint') ?? '';
    if (point.length === 0 || point === this.lastPoint) {
      return;
    }
    if (point in OBSERVATION_POINTS) {
      this.teleportToPoint(this.world, point as ObservationPointId);
      this.lastPoint = point;
    }
  }
}
