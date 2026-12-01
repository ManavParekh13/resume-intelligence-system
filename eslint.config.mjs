// ESLint flat config for the whole monorepo (run from the repo root: `npm run lint`).
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', 'bin/**', 'storage/**', 'apps/client/*.config.js'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      // Intentionally unused names must be marked with a leading underscore
      // (e.g. Express's 4-arg error handler signature: `_next`).
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Ratchet, not an exemption: the codebase still has ~340 `any`s. They are reported as
      // warnings and `npm run lint` caps the warning count (--max-warnings) so it can only go down.
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
  {
    files: ['apps/server/**/*.ts', 'e2e/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
  {
    // Plain CommonJS Node scripts (test runners, Tectonic warm-up, local Postgres, e2e runner)
    files: ['apps/server/scripts/**/*.js', 'e2e/**/*.js'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    files: ['apps/client/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: { ...reactHooks.configs.recommended.rules },
  },
);
