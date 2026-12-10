import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // 解析処理が DOMParser と innerText を使うため happy-dom を使う（jsdom は innerText 非対応）
    environment: 'happy-dom',
    include: ['tests/**/*.test.js'],
    setupFiles: ['tests/setup.js'],
  },
});
