import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const glbPath = resolve('public/models/m0_diagnostic_pbr_token.glb');
const reportPath = resolve('reports/assets/m0_diagnostic_pbr_token_report.json');

function readGlbJson(path: string): {
  asset: { version: string };
  meshes: unknown[];
  materials: unknown[];
} {
  const buffer = readFileSync(path);
  expect(buffer.subarray(0, 4).toString('utf8')).toBe('glTF');
  expect(buffer.readUInt32LE(4)).toBe(2);
  const jsonLength = buffer.readUInt32LE(12);
  const json = buffer.subarray(20, 20 + jsonLength).toString('utf8');
  return JSON.parse(json) as {
    asset: { version: string };
    meshes: unknown[];
    materials: unknown[];
  };
}

describe('diagnostic GLB pipeline output', () => {
  it('exists and is a glTF 2.0 binary with meshes and materials', () => {
    expect(existsSync(glbPath)).toBe(true);
    const gltf = readGlbJson(glbPath);
    expect(gltf.asset.version).toBe('2.0');
    expect(gltf.meshes.length).toBeGreaterThan(0);
    expect(gltf.materials.length).toBeGreaterThan(0);
  });

  it('is recorded as a non-production diagnostic asset', () => {
    expect(existsSync(reportPath)).toBe(true);
    const report = JSON.parse(readFileSync(reportPath, 'utf8')) as {
      productionReady: boolean;
      role: string;
      fileSizeBytes: number;
    };
    expect(report.productionReady).toBe(false);
    expect(report.role).toBe('diagnostic-pipeline-validation');
    expect(report.fileSizeBytes).toBeGreaterThan(0);
  });
});
