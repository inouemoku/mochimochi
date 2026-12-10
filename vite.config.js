import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  // GitHub Pages のサブパスでも動くよう相対パスで出力する
  base: './',
  plugins: [vue()],
  build: {
    // GitHub Pages は main ブランチの docs/ を配信する
    outDir: 'docs',
    emptyOutDir: true,
  },
  test: {
    // 解析処理が DOMParser と innerText を使うため happy-dom を使う（jsdom は innerText 非対応）
    environment: 'happy-dom',
    include: ['tests/**/*.test.js'],
    setupFiles: ['tests/setup.js'],
  },
});
