import { createApp } from 'vue'
import App from './App.vue'
import ElementPlus from 'element-plus';
import ja from 'element-plus/es/locale/lang/ja';
import { Delete, MagicStick, Magnet, QuestionFilled, UploadFilled } from '@element-plus/icons-vue';
import 'element-plus/dist/index.css';
import 'bootstrap/dist/css/bootstrap.css';

const app = createApp(App);
app.use(ElementPlus, { locale: ja });
// アイコンを icon="Delete" のように名前で指定できるよう、使うアイコンだけ登録する
for (const [name, component] of Object.entries({ Delete, MagicStick, Magnet, QuestionFilled, UploadFilled })) {
  app.component(name, component);
}
app.mount('#app');
