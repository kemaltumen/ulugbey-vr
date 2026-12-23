import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'coverage/**',
      '.iwsdk/**',
      '.agents/**',
      '.claude/**',
      '.codex/**',
      '.cursor/**',
      'public/decoders/**',
      'tools/**/*.mjs',
      'scripts/**',
      'src/offline.ts',
      'assets/source/**',
      '.tmp/**',
      'src/heritage-education/audio-controller.ts',
      'src/heritage-education/measurement.ts',
      'src/heritage-education/navigation-guard.ts',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        { allowNumber: true, allowBoolean: true },
      ],
    },
  },
);
