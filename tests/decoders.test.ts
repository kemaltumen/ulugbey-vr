import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const required = [
  'public/decoders/draco/gltf/draco_decoder.js',
  'public/decoders/draco/gltf/draco_decoder.wasm',
  'public/decoders/draco/gltf/draco_wasm_wrapper.js',
  'public/decoders/basis/basis_transcoder.js',
  'public/decoders/basis/basis_transcoder.wasm',
  'public/.nojekyll',
];

describe('vendored decoder files', () => {
  it('ships Draco and Basis runtimes for subpath hosting', () => {
    for (const relativePath of required) {
      expect(existsSync(resolve(relativePath)), relativePath).toBe(true);
    }
  });
});
