<template>
  <div>
    <el-dialog title="ログの追加" v-model="visible" width="80%" :close-on-click-modal="false" top="10vh">
      <div style="height:60vh; overflow-y:scroll;">
        <div v-for="(row, index) in ccfoliaLog.rows" :key="index" class="my-1">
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
      }
    },
    methods: {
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
      visible() {
        this.reset();
      }
    },
  }
</script>