<template>
  <el-config-provider :locale="ja">
  <div id="app">
    <div class="container-fluid">
      <header class="mochi-header">
        <img :src="iconUrl" alt="" class="mochi-header__icon" width="56" height="56">
        <h1 class="mochi-header__title">MochiMochi<span class="mochi-header__subtitle">ココフォリアログ整形ツール</span></h1>
      </header>
      <small class="mochi-header__description">
        自分用に作ったログ整形ツールです。ココフォリアのログファイルを読み込ませて「整形！」ボタンを押すとダウンロードできます。<br>
        「整形しないでダウンロード」ボタンを押すと元の形式のままダウンロードできます。選択したタブとシークレットダイスだけ反映されます。<br>
        システムに「その他」以外を選択した場合は、ダイス結果も見られます。
      </small>
      <div class="row mt-3">
        <div class="col-md-12">
          <ccfolia-formatter />
        </div>
      </div>
    </div>
  </div>
  </el-config-provider>
</template>

<script>
import ja from 'element-plus/es/locale/lang/ja';
import CcfoliaFormatter from './components/CcfoliaFormatter.vue'

export default {
  name: 'App',
  components: {
    CcfoliaFormatter
  },
  data() {
    // favicon は public/ にあり、相対パスで配信するため BASE_URL（./）から参照する
    return { ja, iconUrl: `${import.meta.env.BASE_URL}favicon.ico` };
  },
}
</script>

<style>
/* ページの見出し。favicon のふくろうを添える */
.mochi-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 16px 0 12px;
}
.mochi-header__icon {
  flex-shrink: 0;
}
.mochi-header__title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  color: var(--mochi-ink);
}
.mochi-header__subtitle {
  font-size: 15px;
  font-weight: 400;
  color: var(--el-text-color-regular);
}
.mochi-header__description {
  display: block;
  color: var(--el-text-color-regular);
}
</style>
