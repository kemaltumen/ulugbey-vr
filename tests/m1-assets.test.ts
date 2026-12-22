import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ids = ['a01', 'a02', 'a03', 'a04', 'a05', 'a06', 'a07', 'a08', 'a09', 'a10', 'a11'];

function readGlbJson(path: string): {
  asset: { version: string };
  meshes?: { primitives?: { attributes?: Record<string, number> }[] }[];
  nodes?: { name?: string }[];
} {
  const buffer = readFileSync(path);
  expect(buffer.subarray(0, 4).toString('utf8')).toBe('glTF');
  expect(buffer.readUInt32LE(4)).toBe(2);
  const jsonLength = buffer.readUInt32LE(12);
  return JSON.parse(buffer.subarray(20, 20 + jsonLength).toString('utf8')) as {
    asset: { version: string };
    meshes?: { primitives?: { attributes?: Record<string, number> }[] }[];
    nodes?: { name?: string }[];
  };
}

describe('M1 production GLB assets', () => {
  it('exports A01-A11 as glTF 2.0 binaries', () => {
    let total = 0;
    for (const id of ids) {
      const path = resolve(`public/models/m1/${id}.glb`);
      expect(existsSync(path)).toBe(true);
      const gltf = readGlbJson(path);
      expect(gltf.asset.version).toBe('2.0');
      expect((gltf.meshes ?? []).length).toBeGreaterThan(0);
      if (id === 'a01') {
        const attributes = new Set<string>();
        for (const mesh of gltf.meshes ?? []) {
          const primitives = mesh.primitives ?? [];
          for (const primitive of primitives) {
            Object.keys(primitive.attributes ?? {}).forEach((name) => attributes.add(name));
          }
        }
        expect(attributes.has('TEXCOORD_1')).toBe(true);
      }
      total += statSync(path).size;
    }
    expect(total).toBeLessThan(30 * 1024 * 1024);
  });

  it('keeps named astrolabe nodes for interaction', () => {
    const gltf = readGlbJson(resolve('public/models/m1/a09.glb'));
    const names = new Set((gltf.nodes ?? []).map((node) => node.name));
    for (const required of ['Mater', 'Limb', 'Plate', 'Rete', 'Alidade', 'Pivot', 'SuspensionRing']) {
      expect(names.has(required)).toBe(true);
    }
  });
});
