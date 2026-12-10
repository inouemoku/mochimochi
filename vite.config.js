import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import Components from 'unplugin-vue-components/vite';
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers';

export default defineConfig({
  // GitHub Pages のサブパスでも動くよう相対パスで出力する
  base: './',
  plugins: [
    vue(),
    // テンプレートで使っている Element Plus のコンポーネントとその CSS だけを自動で読み込む
    Components({
      resolvers: [ElementPlusResolver()],
      dts: false,
    }),
  ],
  build: {
    // GitHub Pages は main ブランチの docs/ を配信する
    outDir: 'docs',
    emptyOutDir: true,
  },
  test: {
    // 解析処理が DOMParser を使うため、ブラウザの DOM を再現する happy-dom を使う
    environment: 'happy-dom',
    include: ['tests/**/*.test.js'],
    setupFiles: ['tests/setup.js'],
    // テストから 'vitest' を import しない。Windows で vitest を小文字のドライブ文字（e:\…）で起動すると、
    // テスト側の import は大文字（E:/…）のパスになって vitest が二重に読み込まれ、
    // 「Vitest failed to find the runner」で失敗する（vitest 5.1.2 の不具合）。
    globals: true,
  },
});
