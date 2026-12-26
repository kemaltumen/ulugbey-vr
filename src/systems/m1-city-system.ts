import {
  AssetManager,
  LocomotionEnvironment,
  MeshBasicMaterial,
  createSystem,
  type Mesh,
  type Object3D,
} from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { CITY_ZONE, QUEST_POLISH, cityWorldPoint } from '../quest-polish/quest-polish.js';
import { M1SafetySystem } from './m1-safety-system.js';

function asObject3D(value: unknown): Object3D | undefined {
  if (value == null || typeof value !== 'object') return undefined;
  const candidate = value as Object3D & { scene?: unknown; object3D?: unknown };
  if (typeof candidate.traverse === 'function') return candidate;
  if (candidate.scene != null) return asObject3D(candidate.scene);
  if (candidate.object3D != null) return asObject3D(candidate.object3D);
  return undefined;
}

function isMesh(object: Object3D): object is Mesh {
  return 'isMesh' in object && Boolean(object.isMesh);
}

export class M1CitySystem extends createSystem({
  state: { required: [M1ExperienceState] },
}) {
  private loaded = false;
  private fade: HTMLDivElement | null = null;

  public override init(): void {
    const fade = document.createElement('div');
    fade.id = 'city-fade';
    fade.style.cssText =
      'pointer-events:none;position:fixed;inset:0;z-index:18;opacity:0;transition:opacity 160ms linear;background:#091321';
    document.body.appendChild(fade);
    this.fade = fade;
    this.cleanupFuncs.push(() => {
      fade.remove();
    });
    void this.load();
  }

  private async load(): Promise<void> {
    await AssetManager.loadGLTFById('samarkand-walk');
    await AssetManager.loadGLTFById('samarkand-nav');
    const walk = asObject3D(AssetManager.getGLTF('samarkand-walk'));
    const nav = asObject3D(AssetManager.getGLTF('samarkand-nav'));
    if (walk == null || nav == null) return;
    const ox = QUEST_POLISH.cityOrigin[0];
    const oy = QUEST_POLISH.cityOrigin[1];
    const oz = QUEST_POLISH.cityOrigin[2];
    walk.position.set(ox, oy, oz);
    nav.position.set(ox, oy, oz);
    walk.name = 'samarkand-walk';
    nav.name = 'samarkand-nav';
    nav.traverse((child) => {
      if (!isMesh(child)) return;
      child.material = new MeshBasicMaterial({ visible: false });
    });
    const navEntity = this.world.createTransformEntity(nav);
    navEntity.addComponent(LocomotionEnvironment);
    this.world.createTransformEntity(walk);
    this.loaded = true;
    this.world.getSystem(M1SafetySystem)?.rebindPhysics();
  }

  public enter(kind: 'spawn' | 'market' | 'north' = 'spawn'): boolean {
    if (!this.loaded) return false;
    const local =
      kind === 'market' ? CITY_ZONE.market : kind === 'north' ? CITY_ZONE.north : CITY_ZONE.spawn;
    const worldPoint = cityWorldPoint(local);
    if (this.fade != null) this.fade.style.opacity = '1';
    const ok =
      this.world
        .getSystem(M1SafetySystem)
        ?.teleportFeet(worldPoint[0], worldPoint[1], worldPoint[2]) === true;
    window.setTimeout(() => {
      if (this.fade != null) this.fade.style.opacity = '0';
    }, 180);
    if (ok) {
      const state = this.queries.state.entities.values().next().value;
      state?.setValue(
        M1ExperienceState,
        'observationPoint',
        kind === 'market' ? 'city-market' : kind === 'north' ? 'city-north' : 'city-entry',
      );
      state?.setValue(M1ExperienceState, 'cityActive', true);
    }
    return ok;
  }
}
