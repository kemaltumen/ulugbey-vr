import {
  Hovered,
  MeshStandardMaterial,
  Pressed,
  RayInteractable,
  createSystem,
} from '@iwsdk/core';
import type { Material, Object3D } from '@iwsdk/core';
import { setMessage } from '../app/status.js';
import { applyM0Camera } from '../scenes/m0-isolation.js';

function materialOf(object: Object3D): Material | Material[] | undefined {
  if (!('material' in object)) {
    return undefined;
  }
  return object.material as Material | Material[];
}

function firstStandardMaterial(object: Object3D): MeshStandardMaterial | undefined {
  const material = materialOf(object);
  if (material == null) {
    return undefined;
  }
  if (Array.isArray(material)) {
    const first = material[0];
    return first instanceof MeshStandardMaterial ? first : undefined;
  }
  return material instanceof MeshStandardMaterial ? material : undefined;
}

export class DiagnosticSelectSystem extends createSystem({
  hovered: { required: [RayInteractable, Hovered] },
  pressed: { required: [RayInteractable, Pressed] },
  selectable: { required: [RayInteractable] },
}) {
  public override init(): void {
    this.queries.pressed.subscribe('qualify', (entity) => {
      const object = entity.object3D;
      const label = object?.name && object.name.length > 0 ? object.name : 'unnamed';
      setMessage(`Controller ray selected: ${label}`, 'ok');
    });
  }

  public override update(): void {
    if (this.world.session == null) {
      applyM0Camera(this.world);
    }
    this.queries.selectable.entities.forEach((entity) => {
      const object = entity.object3D;
      if (object == null) {
        return;
      }
      const material = firstStandardMaterial(object);
      if (material == null) {
        return;
      }
      const hovered = entity.hasComponent(Hovered);
      material.emissiveIntensity = hovered ? 0.55 : 0.15;
    });
  }
}
