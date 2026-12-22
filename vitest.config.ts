import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: {
    __ULUGBEY_MILESTONE__: JSON.stringify('M0.1-test'),
    __ULUGBEY_COMMIT__: JSON.stringify('testhash'),
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    reporters: ['default'],
  },
});
