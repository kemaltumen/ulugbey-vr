import { InputComponent, Vector3, Visibility, createSystem } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { SpatialPanelFollower } from '../quest-polish/spatial-panel.js';
import { M1SafetySystem } from './m1-safety-system.js';

export class M1PanelSystem extends createSystem({
  state: { required: [M1ExperienceState] },
}) {
  private readonly follow = new SpatialPanelFollower();
  private readonly head = new Vector3();
  private readonly dir = new Vector3();
  private lastPoint = '';
  private lastYaw = 0;
  private lastRecenter = 0;
  private lastSkyOnly = false;

  private stateEntity() {
    return this.queries.state.entities.values().next().value;
  }

  private setVisible(id: string, visible: boolean): void {
    const entity = this.world.getSceneEntity(id);
    if (entity) {
      entity.setValue(Visibility, 'isVisible', visible);
      return;
    }
    const object = this.world.getSceneObject(id);
    if (object) object.visible = visible;
  }

  public override update(delta: number): void {
    const state = this.stateEntity();
    if (state == null) return;
    const skyOnly = Boolean(state.getValue(M1ExperienceState, 'skyOnly'));
    const menusHidden = Boolean(state.getValue(M1ExperienceState, 'menusHidden'));
    const starOpen = Boolean(state.getValue(M1ExperienceState, 'starPanelOpen'));
    const point = state.getValue(M1ExperienceState, 'observationPoint') ?? '';
    const recenter = state.getValue(M1ExperienceState, 'panelRecenter') ?? 0;
    this.world.camera.getWorldPosition(this.head);
    this.world.camera.getWorldDirection(this.dir);
    const yaw = Math.atan2(-this.dir.x, -this.dir.z);
    const yawJump = Math.abs(yaw - this.lastYaw) > 0.45;
    const teleported = point.length > 0 && point !== this.lastPoint && this.lastPoint.length > 0;
    const force =
      teleported || yawJump || recenter !== this.lastRecenter || skyOnly !== this.lastSkyOnly;
    this.lastPoint = point;
    this.lastYaw = yaw;
    this.lastRecenter = recenter;
    this.lastSkyOnly = skyOnly;

    if (skyOnly) {
      this.setVisible('ObservePanel', false);
      this.setVisible('LaunchPanel', false);
      this.setVisible('StarPanel', false);
      this.follow.reset();
      return;
    }

    this.setVisible('LaunchPanel', menusHidden && !starOpen);
    this.setVisible('ObservePanel', !menusHidden);
    this.setVisible('StarPanel', starOpen && menusHidden);

    const activeId = !menusHidden ? 'ObservePanel' : starOpen ? 'StarPanel' : 'LaunchPanel';
    const panel =
      this.world.getSceneObject(activeId) ?? this.world.scene.getObjectByName(activeId) ?? null;
    if (panel == null) return;
    const right = this.input.xr.gamepads.right;
    const left = this.input.xr.gamepads.left;
    const triggerHeld =
      right?.getButtonPressed(InputComponent.Trigger) === true ||
      left?.getButtonPressed(InputComponent.Trigger) === true;
    const safety = this.world.getSystem(M1SafetySystem);
    const pose = this.follow.update(delta, {
      headX: this.head.x,
      headY: this.head.y,
      headZ: this.head.z,
      headYaw: yaw,
      triggerHeld,
      forceRecenter: force,
      blocked: (x, y, z) => safety?.physicsAdapter().headBlocked(x, y, z) === true,
    });
    if (triggerHeld && !force) {
      return;
    }
    panel.position.set(pose.x, pose.y, pose.z);
    panel.lookAt(this.head);
  }
}
