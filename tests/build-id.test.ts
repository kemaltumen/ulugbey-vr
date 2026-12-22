import { describe, expect, it } from 'vitest';
import { formatBuildId } from '../src/app/build-id.js';

describe('build identity', () => {
  it('includes a milestone label and a commit token', () => {
    const value = formatBuildId();
    expect(value.includes('·')).toBe(true);
    expect(value.length).toBeGreaterThan(3);
  });
});
