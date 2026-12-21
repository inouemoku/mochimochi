import { createApp } from 'vue'
import App from './App.vue'
import { ArrowDown, ArrowUp, Close, Delete, FolderOpened, QuestionFilled } from '@element-plus/icons-vue';
import 'bootstrap/dist/css/bootstrap.css';
import './styles/theme.css';
import './styles/log-row.css';
import './styles/color-panel.css';

// Element Plus のコンポーネントは unplugin-vue-components が使う分だけ自動で読み込む（vite.config.js）
const app = createApp(App);
// アイコンを icon="Delete" のように名前で指定できるよう、使うアイコンだけ登録する
for (const [name, component] of Object.entries({ ArrowDown, ArrowUp, Close, Delete, FolderOpened, QuestionFilled })) {
  app.component(name, component);
}
app.mount('#app');
