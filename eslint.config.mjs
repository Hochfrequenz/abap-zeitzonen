import { builtinModules } from 'node:module';
import js from '@eslint/js';
import globals from 'globals';

const rules = {
  eqeqeq: 'error',
  'prefer-const': 'error',
  'no-var': 'error',
  curly: ['error', 'multi-line'],
  'no-shadow': 'error',
};

export default [
  { ignores: ['build/', 'site/', 'node_modules/'] },
  {
    files: ['*.mjs', 'tools/**/*.mjs'],
    ...js.configs.recommended,
    languageOptions: { globals: globals.node },
  },
  {
    files: ['site-src/**/*.mjs'],
    ...js.configs.recommended,
    languageOptions: { globals: globals.browser },
  },
  {
    // page.evaluate() callbacks run in the browser.
    files: ['tools/smoke/**/*.mjs'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    files: ['*.mjs', 'tools/**/*.mjs', 'site-src/**/*.mjs'],
    rules,
  },
  {
    // Runs in the browser and in Node: no Node-only imports, no dynamic imports.
    files: ['site-src/match-case.mjs', 'site-src/ok-code.mjs', 'site-src/picker.mjs', 'site-src/result-cells.mjs'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [{ group: ['node:*'] }],
          paths: builtinModules,
        },
      ],
      'no-restricted-syntax': [
        'error',
        { selector: 'ImportExpression', message: 'keine dynamischen Importe' },
      ],
    },
  },
];
