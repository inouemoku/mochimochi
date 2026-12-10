import js from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';

export default [
  { ignores: ['docs/**', 'node_modules/**'] },
  js.configs.recommended,
  ...pluginVue.configs['flat/essential'],
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser },
    },
    rules: {
      // 既存のコンポーネント名（Histories など）をそのまま使う
      'vue/multi-word-component-names': 'off',
    },
  },
  {
    files: ['*.config.js', 'tests/**/*.js'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
  {
    // テストは vitest のグローバル（describe・it・expect・vi など）を使う
    files: ['tests/**/*.js'],
    languageOptions: {
      globals: { ...globals.vitest },
    },
  },
];
