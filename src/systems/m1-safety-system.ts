import { LocomotionSystem, Vector3, createSystem } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { NavigationGuard } from '../heritage-education/navigation-guard.js';
import { NavTrace } from '../heritage-education/nav-trace.js';
import { ObservatoryPhysics } from '../heritage-education/observatory-physics.js';
import {
  SEATED_EYE_M,
  STANDING_EYE_M,
} from '../science/movement-safety.js';
import { speedValue } from '../quest-polish/quest-polish.js';

export class M1SafetySystem extends createSystem({
  state: { required: [M1ExperienceState] },
}) {
  private readonly target = new Vector3();
  private readonly physics = new ObservatoryPhysics();
  private guard: NavigationGuard | null = null;
  private readonly navTrace = new NavTrace();
  private restoredHint = '';
  private vignette: HTMLDivElement | null = null;

  public lastRestoreHint(): string {
    return this.restoredHint;
  }

  public physicsAdapter(): ObservatoryPhysics {
    return this.physics;
  }

  public guardOrNull(): NavigationGuard | null {
    return this.guard;
  }

  public rebindPhysics(): boolean {
    const ok = this.physics.rebind(this.world);
    this.guard = null;
    return ok;
  }

  public teleportFeet(x: number, y: number, z: number): boolean {
    if (this.guard == null && this.physics.isReady()) {
      const state = this.queries.state.entities.values().next().value;
      const initial = this.physics.poseFromPlayer(
        state?.getValue(M1ExperienceState, 'lastSafeX') ?? 11,
        state?.getValue(M1ExperienceState, 'lastSafeY') ?? 0,
        state?.getValue(M1ExperienceState, 'lastSafeZ') ?? 4,
      );
      try {
        this.guard = new NavigationGuard(this.physics, initial);
      } catch {
        return false;
      }
    }
    if (this.guard == null) {
      return false;
    }
    const next = this.physics.poseFromPlayer(x, y, z);
    const accepted = this.guard.teleport(next);
    const ok =
      Math.hypot(accepted.x - next.x, accepted.z - next.z) < 0.05 &&
      accepted.floorId === next.floorId && Math.abs(accepted.y - next.y) < 0.05;
    if (ok) {
      this.applyPose(accepted.x, accepted.y, accepted.z);
      this.writeLastSafe(accepted.x, accepted.y, accepted.z);
    }
    return ok;
  }

  public override init(): void {
    const locomotion = this.world.getSystem(LocomotionSystem);
    const stored = window.localStorage.getItem('ulugbey-walk-speed') ?? 'normal';
    if (locomotion) locomotion.config.slidingSpeed.value = speedValue(stored);
    const vignette = document.createElement('div');
    vignette.id = 'comfort-vignette';
    vignette.style.cssText =
      'pointer-events:none;position:fixed;inset:0;z-index:20;opacity:0;transition:opacity 120ms linear;background:radial-gradient(circle at center, transparent 42%, rgba(9,19,33,.78) 100%)';
    document.body.appendChild(vignette);
    this.vignette = vignette;
    this.cleanupFuncs.push(() => {
      vignette.remove();
    });
  }

  public override update(): void {
    const state = this.queries.state.entities.values().next().value;
    if (state == null) {
      return;
    }
    if (!this.physics.isReady()) {
      this.physics.bindWorld(this.world);
    }
    const locomotion = this.world.getSystem(LocomotionSystem);
    const speedId = state.getValue(M1ExperienceState, 'walkSpeed') ?? 'normal';
    if (locomotion) locomotion.config.slidingSpeed.value = speedValue(speedId);
    const player = this.world.player.position;
    const navmesh = { x: player.x, y: player.y, z: player.z };
    if (this.guard == null && this.physics.isReady()) {
      const initial = this.physics.poseFromPlayer(
        Number(state.getValue(M1ExperienceState, 'lastSafeX')),
        Number(state.getValue(M1ExperienceState, 'lastSafeY')),
        Number(state.getValue(M1ExperienceState, 'lastSafeZ')),
      );
      try {
        this.guard = new NavigationGuard(this.physics, initial);
      } catch {
        this.restoredHint = 'Baslangic zemini henuz guvenli degil.';
        return;
      }
    }
    if (this.guard == null) {
      return;
    }

    const raw = this.physics.poseFromPlayer(player.x, player.y, player.z);
    const last = this.guard.current;
    const physicsPose = this.physics.authoritative(raw, last);
    const wallLocked =
      this.physics.wallContact(physicsPose) ||
      this.physics.wallContact(raw) ||
      this.physics.wallContact({ ...physicsPose, y: last.y });
    const candidate = wallLocked
      ? { ...physicsPose, y: last.y }
      : this.physics.snapToSupport(physicsPose);
    const before = this.guard.current;
    const accepted = this.guard.move(candidate);
    const moved =
      Math.hypot(accepted.x - player.x, accepted.z - player.z) > 1e-4 ||
      Math.abs(accepted.y - player.y) > 1e-4;
    if (moved) {
      this.applyPose(accepted.x, accepted.y, accepted.z);
      this.restoredHint = this.physics.safe(candidate)
        ? 'Duvar veya zemin sinirinda duruldu.'
        : 'Son guvenli konuma donuldu.';
    } else {
      this.restoredHint = '';
    }
    this.writeLastSafe(accepted.x, accepted.y, accepted.z);
    state.setValue(M1ExperienceState, 'lastSafeX', accepted.x);
    state.setValue(M1ExperienceState, 'lastSafeY', accepted.y);
    state.setValue(M1ExperienceState, 'lastSafeZ', accepted.z);

    const head = this.world.camera.getWorldPosition(this.target);
    if (this.navTrace.enabled) {
      const inputs = Array.from(this.world.session?.inputSources ?? [], (source) => ({
        handedness: source.handedness,
        axes: Array.from(source.gamepad?.axes ?? []),
      }));
      this.navTrace.record(
        before,
        candidate,
        accepted,
        this.world.player.position,
        head,
        this.physics.safe(candidate),
        inputs,
        {
          rigY: this.world.player.position.y,
          hmdLocalY: this.world.camera.position.y,
          navmesh,
          physics: physicsPose,
          floorY: this.physics.supportY(accepted),
          wallContact: this.physics.wallContact(accepted) || this.physics.wallContact(raw),
          sweepSafe: this.physics.sweep(before, candidate),
        },
      );
    }
    if (this.vignette != null) {
      this.vignette.style.opacity = this.physics.headBlocked(head.x, head.y, head.z)
        ? '1'
        : '0';
    }

    const seated = Boolean(state.getValue(M1ExperienceState, 'seated'));
    const review = Boolean(state.getValue(M1ExperienceState, 'reviewMode'));
    const eye = seated ? SEATED_EYE_M : STANDING_EYE_M;
    if (!this.world.session && !review) {
      this.world.camera.position.y = eye;
    }
  }

  private applyPose(x: number, y: number, z: number): void {
    this.target.set(x, y, z);
    const locomotion = this.world.getSystem(LocomotionSystem);
    if (locomotion) {
      locomotion.setPlayerPosition(this.target);
    } else {
      this.world.player.position.copy(this.target);
    }
  }

  private writeLastSafe(x: number, y: number, z: number): void {
    const state = this.queries.state.entities.values().next().value;
    if (state == null) return;
    state.setValue(M1ExperienceState, 'lastSafeX', x);
    state.setValue(M1ExperienceState, 'lastSafeY', y);
    state.setValue(M1ExperienceState, 'lastSafeZ', z);
  }
}
