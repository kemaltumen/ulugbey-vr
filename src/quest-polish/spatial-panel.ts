import { QUEST_POLISH } from './quest-polish.js';

export interface PanelPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface PlaceInput {
  headX: number;
  headY: number;
  headZ: number;
  headYaw: number;
  blocked: (x: number, y: number, z: number) => boolean;
}

/** Place a world-locked panel in front of the viewer. Horizontal aim only. */
export function targetPanelPose(input: PlaceInput, distance = 1.2): PanelPose {
  const clamped = Math.min(1.5, Math.max(1.15, distance));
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

/** Holds the pose chosen when a panel opens. Walking or turning does not move it. */
export class WorldLockedPanel {
  private placed = false;
  private current: PanelPose = { x: 0, y: 1.4, z: -1.4, yaw: 0 };

  public pose(): PanelPose {
    return { ...this.current };
  }

  public isPlaced(): boolean {
    return this.placed;
  }

  public reset(): void {
    this.placed = false;
  }

  public place(input: PlaceInput): PanelPose {
    this.current = targetPanelPose(input);
    this.placed = true;
    return this.pose();
  }
}
