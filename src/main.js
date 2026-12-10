import { createApp } from 'vue'
import App from './App.vue'
import { Delete, MagicStick, Magnet, QuestionFilled, UploadFilled } from '@element-plus/icons-vue';
import 'bootstrap/dist/css/bootstrap.css';

// Element Plus のコンポーネントは unplugin-vue-components が使う分だけ自動で読み込む（vite.config.js）
const app = createApp(App);
// アイコンを icon="Delete" のように名前で指定できるよう、使うアイコンだけ登録する
for (const [name, component] of Object.entries({ Delete, MagicStick, Magnet, QuestionFilled, UploadFilled })) {
  app.component(name, component);
}
app.mount('#app');
