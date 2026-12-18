<template>
  <!-- 閉じているときは画面の右端にプレビューを開くつまみを出す -->
  <button v-if="!visible && available" type="button" class="log-preview-tab" @click="$emit('update:visible', true)">プレビュー</button>
  <div v-if="visible" class="log-preview" :style="{ width: isNarrow ? '100vw' : `${width}px` }">
    <div v-if="!isNarrow" class="log-preview__resizer" title="ドラッグで幅を変更" @mousedown.prevent="startResize"></div>
    <div class="log-preview__header">
      <span>プレビュー  <el-tooltip
        effect="dark" placement="bottom-start">
        <template #content>「整形！」でダウンロードされるファイルの見た目です。<br/>設定やログ全文を変えると自動で更新されます。<br/>左端をドラッグすると幅を変えられます。</template>
        <el-button icon="QuestionFilled" link type="primary"></el-button>
      </el-tooltip></span>
      <el-button icon="Close" link aria-label="プレビューを閉じる" @click="$emit('update:visible', false)"></el-button>
    </div>
    <!-- サイトの CSS と混ざらないよう iframe に出す。ログに含まれるスクリプトは動かさない。
         srcdoc だと見出しへのリンク（#key0）が親ページの URL で解決され、このページ自体を読み込んでしまうため、Blob URL で渡す -->
    <iframe
      ref="frame"
      class="log-preview__frame"
      :class="{ 'is-resizing': resizing }"
      title="整形結果のプレビュー"
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      :src="src"
      @load="restoreScroll"
    ></iframe>
  </div>
</template>

<script>
  import CcfoliaLog from '../classes/ccfolia_log';

  // 設定やログを変えてから、プレビューを作り直すまでの待ち時間（ミリ秒）
  const UPDATE_DELAY = 400;
  // これより狭い画面では、プレビューを画面いっぱいに出す
  const NARROW_WIDTH = 768;
  const MIN_WIDTH = 320;

  export default {
    name: "LogPreview",
    props: {
      visible: {
        type: Boolean,
        default: false
      },
      // ログを読み込んでいるか（読み込む前は開くつまみを出さない）
      available: {
        type: Boolean,
        default: false
      },
      ccfoliaLog: {
        type: CcfoliaLog,
        default: CcfoliaLog.fromObject()
      },
      selectedOutputTabs: {
        type: Array,
        default: () => []
      },
      isHideSecretDice: {
        type: Boolean,
        default: false
      },
    },
    emits: ['update:visible'],
    data() {
      return {
        // 表示している整形結果の Blob URL
        src: 'about:blank',
        width: Math.max(MIN_WIDTH, Math.round(window.innerWidth * 0.45)),
        isNarrow: window.innerWidth < NARROW_WIDTH,
        resizing: false,
      }
    },
    created() {
      // 画面に出さない値（data に入れない）
      this.stopWatchingLog = null;
      this.updateTimer = null;
      this.scrollY = 0;
      this.html = '';
    },
    mounted() {
      window.addEventListener('resize', this.handleWindowResize);
    },
    beforeUnmount() {
      window.removeEventListener('resize', this.handleWindowResize);
      this.stopPreview();
      this.stopResize();
    },
    methods: {
      // 開いている間だけ、整形結果が変わるのを見張って作り直す
      startPreview() {
        if (this.stopWatchingLog) return;
        this.scrollY = 0;
        this.stopWatchingLog = this.$watch(
          () => this.ccfoliaLog.format(this.selectedOutputTabs, this.isHideSecretDice),
          // 開いたときはすぐに出し、その後の変更は少し待ってから反映する
          (html, oldHtml) => {
            if (oldHtml === undefined) this.showHtml(html);
            else this.scheduleUpdate(html);
          },
          { immediate: true },
        );
      },
      stopPreview() {
        this.stopWatchingLog?.();
        this.stopWatchingLog = null;
        clearTimeout(this.updateTimer);
        this.showHtml('');
      },
      // 整形結果を iframe に出す（前の Blob URL は読み込み済みなので解放してよい）
      showHtml(html) {
        if (this.src.startsWith('blob:')) URL.revokeObjectURL(this.src);
        this.html = html;
        this.src = html ? URL.createObjectURL(new Blob([html], { type: 'text/html' })) : 'about:blank';
      },
      // 続けて変更したときに何度も作り直さないよう、少し待ってから反映する
      scheduleUpdate(html) {
        clearTimeout(this.updateTimer);
        this.updateTimer = setTimeout(() => {
          if (html === this.html) return;
          this.saveScroll();
          this.showHtml(html);
        }, UPDATE_DELAY);
      },
      // 作り直してもスクロール位置が変わらないようにする
      saveScroll() {
        this.scrollY = this.$refs.frame?.contentWindow?.scrollY ?? 0;
      },
      restoreScroll() {
        this.$refs.frame?.contentWindow?.scrollTo(0, this.scrollY);
      },
      // 開いている間は、ページの右側をプレビューの幅だけ空けて隠れないようにする
      updatePageMargin() {
        document.body.style.marginRight = this.visible && !this.isNarrow ? `${this.width}px` : '';
      },
      handleWindowResize() {
        this.isNarrow = window.innerWidth < NARROW_WIDTH;
        this.width = this.clampWidth(this.width);
      },
      clampWidth(width) {
        return Math.round(Math.min(Math.max(width, MIN_WIDTH), window.innerWidth * 0.8));
      },
      // 左端をドラッグして幅を変える
      startResize(event) {
        this.resizing = true;
        this.resizeStart = { x: event.clientX, width: this.width };
        window.addEventListener('mousemove', this.resize);
        window.addEventListener('mouseup', this.stopResize);
      },
      resize(event) {
        this.width = this.clampWidth(this.resizeStart.width + this.resizeStart.x - event.clientX);
      },
      stopResize() {
        this.resizing = false;
        window.removeEventListener('mousemove', this.resize);
        window.removeEventListener('mouseup', this.stopResize);
      },
    },
    watch: {
      visible: {
        handler(val) {
          if (val) this.startPreview();
          else this.stopPreview();
          this.updatePageMargin();
        },
        immediate: true,
      },
      width() {
        this.updatePageMargin();
      },
      isNarrow() {
        this.updatePageMargin();
      },
    },
    unmounted() {
      document.body.style.marginRight = '';
    },
  }
</script>

<style>
.log-preview {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  background-color: #fff;
  border-left: 1px solid #dcdfe6;
  box-shadow: -2px 0 8px rgba(0, 0, 0, 0.08);
}
.log-preview__resizer {
  position: absolute;
  top: 0;
  bottom: 0;
  left: -3px;
  width: 6px;
  cursor: col-resize;
  z-index: 1;
}
.log-preview__resizer:hover {
  background-color: rgba(64, 158, 255, 0.4);
}
.log-preview__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  border-bottom: 1px solid #ebeef5;
}
.log-preview__frame {
  flex: 1;
  width: 100%;
  border: none;
}
/* ドラッグ中に iframe がマウスの動きを受け取らないようにする */
.log-preview__frame.is-resizing {
  pointer-events: none;
}
.log-preview-tab {
  position: fixed;
  top: 50%;
  right: 0;
  z-index: 1000;
  transform: translateY(-50%);
  writing-mode: vertical-rl;
  padding: 12px 6px;
  font-size: 13px;
  color: #fff;
  background-color: #409eff;
  border: none;
  border-radius: 4px 0 0 4px;
  box-shadow: -1px 1px 4px rgba(0, 0, 0, 0.15);
  cursor: pointer;
}
.log-preview-tab:hover {
  background-color: #79bbff;
}
</style>
