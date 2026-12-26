import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const assets = [
  ['ulugh_beg_realistic.glb', 'a10f8b69ca4a50d696fdeada814eb2227eb624fefacb12e415aad3fe4d99bc62'],
  ['bound_manuscripts.glb', 'bb66bfee2ee92d1047e729fcb6de03ec99ac65893b064de3de9b8ef0cc87be46'],
  ['carved_stool.glb', '7e2453e9ef5eb181ba281687dc3bf2f36b2c98803f49d0deb4ffe87c156b1a6c'],
  ['open_folio_and_ink.glb', '94a2a535788b3ed7b303728a1b513d599cab12b8bcb0a59247a80deffd752af7'],
  ['ornate_celestial_globe.glb', '9e62652e3b18d5230465a0a79343e9a7de241bee96359d04967ed9b95079f797'],
  ['ornate_celestial_globe_lod1.glb', '125488d1cfefd215958c4a0ca73df9b0ef4321ebb7f7b62f9dfa1ae38b8a097e'],
  ['ornate_reading_table.glb', '5f42dc40ad7c67f30e1f51295750bc59548a6244ff1688a284e5a3f00a3939d6'],
] as const;

describe('Heritage integration GLBs', () => {
  it('keeps the supplied SHA-256 hashes and glTF 2 headers', () => {
    for (const [name, expected] of assets) {
      const buffer = readFileSync(resolve('public/models/heritage-integration', name));
      expect(buffer.subarray(0, 4).toString('utf8')).toBe('glTF');
      expect(buffer.readUInt32LE(4)).toBe(2);
      expect(buffer.readUInt32LE(8)).toBe(buffer.length);
      expect(createHash('sha256').update(buffer).digest('hex')).toBe(expected);
    }
  });

  it('does not load the old seated scholar from the study system', () => {
    const source = readFileSync(resolve('src/systems/m1-scholar-system.ts'), 'utf8');
    expect(source.includes('ulugh-beg-seated')).toBe(false);
    expect(source.includes('ulugh-beg-realistic')).toBe(true);
  });
});
