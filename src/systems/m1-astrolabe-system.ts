import { Grabbed, OneHandGrabbable, createSystem } from '@iwsdk/core';
import type { Object3D } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';

const MOVABLE = new Set(['Rete', 'Alidade', 'Plate']);

function findAstrolabeRoot(worldScene: Object3D): Object3D | undefined {
  return (
    worldScene.getObjectByName('A09 Interactive brass astrolabe') ??
    worldScene.getObjectByName('A09_Astrolabe') ??
    undefined
  );
}

export class M1AstrolabeSystem extends createSystem({
  held: { required: [OneHandGrabbable, Grabbed] },
  state: { required: [M1ExperienceState] },
}) {
  private rest = new Map<string, { x: number; y: number; z: number }>();
  private lastToken = 0;

  public override init(): void {
    const root = findAstrolabeRoot(this.world.scene);
    if (root != null) {
      root.traverse((child) => {
        if (!MOVABLE.has(child.name)) {
          return;
        }
        this.rest.set(child.name, {
          x: child.rotation.x,
          y: child.rotation.y,
          z: child.rotation.z,
        });
      });
    }
    this.queries.state.subscribe('qualify', () => {
      this.reset();
    });
  }

  public reset(): void {
    const root = findAstrolabeRoot(this.world.scene);
    if (root == null) {
      return;
    }
    root.traverse((child: Object3D) => {
      const rest = this.rest.get(child.name);
      if (rest != null) {
        child.rotation.set(rest.x, rest.y, rest.z);
      }
    });
  }

  public override update(): void {
    const state = this.queries.state.entities.values().next().value;
    if (state != null) {
      const token = state.getValue(M1ExperienceState, 'astrolabeResetToken') ?? 0;
      if (token !== this.lastToken) {
        this.lastToken = token;
        this.reset();
      }
    }
    for (const entity of this.queries.held.entities) {
      const object = entity.object3D;
      if (object == null || !MOVABLE.has(object.name)) {
        continue;
      }
      object.rotation.z += 0;
    }
  }
}
