<template>
  <div>
    <el-dialog title="ログの追加" v-model="visible" width="80%" :close-on-click-modal="false" top="10vh" @opened="scrollToStart">
      <p class="log-seconds__guide">{{ guideText }}</p>
      <div ref="rows" style="height:60vh; overflow-y:scroll;">
        <div v-for="(row, index) in ccfoliaLog.rows" :key="index" class="my-1" :data-index="index">
          <div v-if="!row.is_divider" :style="`color:${row.color};background-color:${backgroundColor(index)}`" class="log-row">
            <!-- ログの行数が多いと Element Plus のコンポーネントでは表示が重くなるため、
                 el-button・el-tag と同じクラスを付けた普通の要素で描く（見た目は Element Plus の CSS のまま） -->
            <div class="log-row__actions">
            <button type="button" :class="['el-button', 'el-button--small', addButtonClass(index)]" @click="select(index)">
              <i class="el-icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><path fill="currentColor" d="M512 64h64v192h-64zm0 576h64v192h-64zM160 480v-64h192v64zm576 0v-64h192v64zM249.856 199.04l45.248-45.184L430.848 289.6 385.6 334.848 249.856 199.104zM657.152 606.4l45.248-45.248 135.744 135.744-45.248 45.248zM114.048 923.2 68.8 877.952l316.8-316.8 45.248 45.248zM702.4 334.848 657.152 289.6l135.744-135.744 45.248 45.248z"/></svg></i>
            </button>
            </div>
            <div class="log-row__content">
              <div class="log-row__meta">
                <span class="log-row__tab" :title="`タブ: ${row.tab_name}`">{{ row.replaced_tab_name }}</span>
                <span class="log-row__name">{{ row.name }}</span>
              </div>
              <div class="log-row__body"><span v-html="row.body"></span><span v-if="row.is_secret" class="el-tag el-tag--warning el-tag--small el-tag--light log-row__secret"><span class="el-tag__content">シークレットダイス</span></span></div>
            </div>
          </div>
          <div v-if="continuation && index == continuation.matchedIndex" class="log-seconds__matched">ここまでは読み込み済みのログと同じ</div>
        </div>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="visible = false">キャンセル</el-button>
          <el-button type="primary" :disabled="beforeIndex == null" @click="clickAddButton">選択範囲をログの末尾に追加する</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script>
  import common from "../mixins/common";
  import CcfoliaLog from '../classes/ccfolia_log';
  // 行のボタンとタグは el-button・el-tag のクラスだけを使うため、CSS を明示して読み込む
  import 'element-plus/es/components/button/style/css';
  import 'element-plus/es/components/tag/style/css';
  export default {
    name: "LogSeconds",
    mixins: [common],
    components: {
    },
    props: {
      initialCcfoliaLog: {
        type: CcfoliaLog,
        default: CcfoliaLog.fromObject()
      },
    },
    emits: ['addSelected'],
    data() {
      return {
        ccfoliaLog: this.initialCcfoliaLog,
        visible: false,
        fromIndex: null,
        toIndex: null,
        beforeIndex: null,
        // 続きと思われる位置（log_continuation.js の findContinuation の結果）
        continuation: null,
      }
    },
    computed: {
      guideText() {
        if (this.continuation == null) return '範囲の最初と最後の行のボタンを押して、追加する行を選んでください。';
        if (this.continuation.startIndex == null) return 'このログは、すべて読み込み済みのログと同じ行のようです。';
        return '読み込み済みのログの続きと思われる行から最後までを選んでいます。違うときは、行のボタンで選び直してください。';
      },
    },
    methods: {
      /**
       * ダイアログを開く。続きと思われる位置があれば、そこから最後までを選んでおく
       * @param {{matchedIndex: number, startIndex: number|null}|null} continuation
       * @param {number} rowCount 追加するログの行数
       */
      open(continuation, rowCount) {
        this.reset();
        this.continuation = continuation;
        if (continuation?.startIndex != null) {
          this.fromIndex = continuation.startIndex;
          this.toIndex = rowCount - 1;
          // 次にボタンを押した行から最後の行までを選ぶ（範囲の最初を選び直せる）
          this.beforeIndex = this.toIndex;
        }
        this.visible = true;
      },
      // 続きの最初の行（なければ読み込み済みと同じ最後の行）が見えるところまで動かす
      scrollToStart() {
        const index = this.continuation?.startIndex ?? this.continuation?.matchedIndex;
        if (index == null) return;
        const container = this.$refs.rows;
        const row = container?.querySelector(`[data-index="${index}"]`);
        if (row == null) return;
        // 直前の行も少し見えるようにする
        container.scrollTop += row.getBoundingClientRect().top - container.getBoundingClientRect().top - container.clientHeight / 3;
      },
      // リセットする
      reset() {
        this.fromIndex = null;
        this.toIndex = null;
        this.beforeIndex = null;
      },
      // 範囲選択ボタンをクリック
      select(index) {
        const beforeIndex = this.beforeIndex;
        this.beforeIndex = index;
        this.fromIndex = (beforeIndex == null || index < beforeIndex) ? index : beforeIndex;
        this.toIndex   = (beforeIndex == null || beforeIndex < index) ? index : beforeIndex;
      },
      // ボタンタイプを返す
      addButtonType(index) {
        if (this.fromIndex == index || this.toIndex == index) return 'primary';
        return '';
      },
      // ボタンタイプに合わせた el-button のクラス
      addButtonClass(index) {
        const type = this.addButtonType(index);
        return type ? `el-button--${type}` : '';
      },
      // 行の背景色を返す
      backgroundColor(index) {
        if (this.fromIndex == null && this.toIndex == null) return '';
        if (this.fromIndex <= index && index <= this.toIndex) return 'var(--el-color-primary-light-9)';
        return '';
      },
      clickAddButton() {
        this.addSelected();
        this.visible = false;
      },
      // 選択範囲をログの末尾に追加する
      addSelected() {
        this.$emit('addSelected', [this.fromIndex, this.toIndex]);
      },
    },
    watch: {
      initialCcfoliaLog: function(val) {
        this.ccfoliaLog = val;
      },
    },
  }
</script>

<style scoped>
.log-seconds__guide {
  margin: 0 0 8px;
  font-size: 0.9em;
  color: var(--el-text-color-secondary);
}
/* 読み込み済みのログと同じ最後の行の下に出す区切り */
.log-seconds__matched {
  margin-top: 4px;
  padding-top: 2px;
  border-top: 2px dashed var(--el-color-primary);
  font-size: 0.8em;
  color: var(--el-color-primary);
  text-align: center;
}
</style>
