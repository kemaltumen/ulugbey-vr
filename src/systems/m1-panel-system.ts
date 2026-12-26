import { Vector3, Visibility, createSystem } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { WorldLockedPanel } from '../quest-polish/spatial-panel.js';
import { M1SafetySystem } from './m1-safety-system.js';

export class M1PanelSystem extends createSystem({
  state: { required: [M1ExperienceState] },
}) {
  private readonly lock = new WorldLockedPanel();
  private readonly head = new Vector3();
  private readonly dir = new Vector3();
  private lastActive = '';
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

  public override update(): void {
    const state = this.stateEntity();
    if (state == null) return;
    const skyOnly = Boolean(state.getValue(M1ExperienceState, 'skyOnly'));
    const menusHidden = Boolean(state.getValue(M1ExperienceState, 'menusHidden'));
    const starOpen = Boolean(state.getValue(M1ExperienceState, 'starPanelOpen'));
    const recenter = state.getValue(M1ExperienceState, 'panelRecenter') ?? 0;

    if (skyOnly) {
      this.setVisible('ObservePanel', false);
      this.setVisible('LaunchPanel', false);
      this.setVisible('StarPanel', false);
      this.lock.reset();
      this.lastActive = '';
      this.lastSkyOnly = true;
      return;
    }

    this.setVisible('LaunchPanel', false);
    this.setVisible('ObservePanel', !menusHidden);
    this.setVisible('StarPanel', starOpen && menusHidden);

    const activeId = !menusHidden ? 'ObservePanel' : starOpen ? 'StarPanel' : '';
    const opened = activeId !== this.lastActive || skyOnly !== this.lastSkyOnly;
    const recentered = recenter !== this.lastRecenter;
    this.lastActive = activeId;
    this.lastRecenter = recenter;
    this.lastSkyOnly = skyOnly;
    if (!opened && !recentered && this.lock.isPlaced()) {
      return;
    }

    if (activeId.length === 0) {
      this.lock.reset();
      return;
    }
    const panel =
      this.world.getSceneObject(activeId) ?? this.world.scene.getObjectByName(activeId) ?? null;
    if (panel == null) return;
    this.world.camera.getWorldPosition(this.head);
    this.world.camera.getWorldDirection(this.dir);
    const yaw = Math.atan2(-this.dir.x, -this.dir.z);
    const safety = this.world.getSystem(M1SafetySystem);
    const pose = this.lock.place({
      headX: this.head.x,
      headY: this.head.y,
      headZ: this.head.z,
      headYaw: yaw,
      blocked: (x, y, z) => safety?.physicsAdapter().headBlocked(x, y, z) === true,
    });
    panel.position.set(pose.x, pose.y, pose.z);
    panel.lookAt(this.head.x, pose.y, this.head.z);
  }
}
