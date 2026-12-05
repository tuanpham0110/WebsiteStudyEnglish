// ESLint flat config. Type checking itself is done by `tsc -b`; this adds the
// correctness rules TypeScript does not cover (React hooks, unused code, etc.).
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    {
        ignores: ['dist', 'dist-e2e', '.wrangler', 'node_modules', 'coverage', 'test-results', 'playwright-report', 'e2e-screens'],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        rules: {
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
            'no-empty': ['error', { allowEmptyCatch: true }],
        },
    },
    {
        files: ['src/**/*.{ts,tsx}'],
        languageOptions: { globals: globals.browser },
        plugins: { 'react-hooks': reactHooks },
        rules: {
            'react-hooks/rules-of-hooks': 'error',
            'react-hooks/exhaustive-deps': 'error',
        },
    },
    {
        files: ['server/**/*.ts', 'functions/**/*.ts', 'workers/**/*.ts', 'shared/**/*.ts'],
        languageOptions: { globals: globals.worker },
    },
    {
        files: ['scripts/**/*.mjs', 'e2e/**/*.ts', 'supabase/tests/**/*.ts', '*.config.{js,ts}'],
        languageOptions: { globals: globals.node },
    },
    {
        // In-memory fakes close over `this` and read loosely typed JSON responses.
        files: ['server/test/**/*.ts', 'supabase/tests/**/*.ts', 'e2e/**/*.ts', '**/*.test.{ts,tsx}'],
        rules: {
            '@typescript-eslint/no-this-alias': 'off',
            '@typescript-eslint/no-explicit-any': 'off',
        },
    },
    {
        files: ['public/sw.js'],
        languageOptions: { globals: globals.serviceworker },
    },
    {
        files: ['public/**/*.js'],
        ignores: ['public/sw.js'],
        languageOptions: { globals: { ...globals.browser, ...globals.audioWorklet } },
    },
);
