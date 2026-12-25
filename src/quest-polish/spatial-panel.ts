import { QUEST_POLISH, wrapAngle } from './quest-polish.js';

export interface PanelPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface FollowInput {
  headX: number;
  headY: number;
  headZ: number;
  headYaw: number;
  triggerHeld: boolean;
  forceRecenter: boolean;
  blocked: (x: number, y: number, z: number) => boolean;
}

export function targetPanelPose(input: FollowInput, distance = QUEST_POLISH.panelDistanceM): PanelPose {
  const clamped = Math.min(
    QUEST_POLISH.panelMaxDistanceM,
    Math.max(QUEST_POLISH.panelMinDistanceM, distance),
  );
  let dist = clamped;
  const yaw = input.headYaw;
  const dirX = -Math.sin(yaw);
  const dirZ = -Math.cos(yaw);
  let x = input.headX + dirX * dist;
  const y = input.headY - QUEST_POLISH.panelDropM;
  let z = input.headZ + dirZ * dist;
  while (dist > 0.85 && input.blocked(x, y, z)) {
    dist -= 0.08;
    x = input.headX + dirX * dist;
    z = input.headZ + dirZ * dist;
  }
  if (dist < 0.85) {
    dist = 0.85;
    x = input.headX + dirX * dist;
    z = input.headZ + dirZ * dist;
  }
  return { x, y, z, yaw };
}

export class SpatialPanelFollower {
  private placed = false;
  private holdX = 0;
  private holdZ = 0;
  private holdYaw = 0;
  private current: PanelPose = { x: 0, y: 1.4, z: -1.4, yaw: 0 };

  public pose(): PanelPose {
    return { ...this.current };
  }

  public reset(): void {
    this.placed = false;
  }

  public update(dt: number, input: FollowInput): PanelPose {
    const target = targetPanelPose(input);
    if (!this.placed || input.forceRecenter) {
      this.current = target;
      this.holdX = input.headX;
      this.holdZ = input.headZ;
      this.holdYaw = input.headYaw;
      this.placed = true;
      return this.pose();
    }
    if (input.triggerHeld) {
      return this.pose();
    }
    const moved = Math.hypot(input.headX - this.holdX, input.headZ - this.holdZ);
    const yawDelta = Math.abs(wrapAngle(input.headYaw - this.holdYaw));
    const distNow = Math.hypot(this.current.x - input.headX, this.current.z - input.headZ);
    const tooClose = distNow < 0.85;
    const tooFar = distNow > 1.85;
    const shouldFollow =
      moved > QUEST_POLISH.followDeadzoneM ||
      yawDelta > QUEST_POLISH.followYawDeadzoneRad ||
      tooClose ||
      tooFar;
    if (!shouldFollow) {
      return this.pose();
    }
    const yawError = Math.abs(wrapAngle(target.yaw - this.current.yaw));
    if (
      yawDelta <= QUEST_POLISH.followHysteresisRad &&
      moved <= QUEST_POLISH.followDeadzoneM &&
      !tooClose &&
      !tooFar
    ) {
      return this.pose();
    }
    const alpha = 1 - Math.exp(-QUEST_POLISH.followLerp * Math.max(0, dt));
    this.current = {
      x: this.current.x + (target.x - this.current.x) * alpha,
      y: this.current.y + (target.y - this.current.y) * alpha,
      z: this.current.z + (target.z - this.current.z) * alpha,
      yaw: this.current.yaw + wrapAngle(target.yaw - this.current.yaw) * alpha,
    };
    if (
      Math.hypot(this.current.x - target.x, this.current.z - target.z) < 0.04 &&
      yawError < 0.04
    ) {
      this.holdX = input.headX;
      this.holdZ = input.headZ;
      this.holdYaw = input.headYaw;
    }
    return this.pose();
  }
}
