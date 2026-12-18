<template>
  <el-card shadow="never" class="mb-4 log-editor">
    <template #header>
      <div class="clearfix">
        <span>ログ全文  <el-tooltip
          effect="dark"  placement="top-start">
          <el-button icon="QuestionFilled" link type="primary"></el-button>
          <template #content>+ボタンを押すとログに見出しを追加することができます。ヘッダーにもリンクが追加されます。<br/>行ごと掴んで順序を入れ替えることができます。<br/>名前をクリックすると文字色を変えられます。<br/>磁石ボタンを押すと2回目に押した磁石ボタンまでの間にある同じタブ名の行をまとめることができます。<br/>Ctrl+Z（Mac は ⌘+Z）で操作を元に戻せます。やり直すときは Ctrl+Shift+Z（⌘+Shift+Z）を押します。</template>
        </el-tooltip>
        </span>
      </div>
    </template>
    <!-- 行は掴んで並べ替える。見出しの入力欄は、文字を選べるよう掴む対象から外す。
         ブラウザ標準のドラッグは掴んだ行の画像が遅れてついてくるため、行の複製をマウスに合わせて動かす（force-fallback）。
         複製はログ全文の枠で切れないよう body に置く（fallback-on-body）。
         入れ替えのアニメーションは、入れ替わるたびに全行の位置を調べるため、行が多いときは止める -->
    <draggable
      :list="ccfoliaLog.rows"
      :item-key="rowKey"
      handle=".handle"
      filter=".log-divider__input"
      :prevent-on-filter="false"
      :animation="ccfoliaLog.rows.length > 1000 ? 0 : 150"
      :force-fallback="true"
      :fallback-tolerance="4"
      :fallback-on-body="true"
      :scroll-sensitivity="60"
      @start="startEdit"
      @end="endDrag"
    >
      <template #item="{ element: row, index }">
        <div class="log-editor__item">
          <!-- 整形したログと同じく、タブの背景色と左端のライン色を付ける。タブ名・名前・本文は 1 行に並べる -->
          <div v-if="!row.is_divider" v-show="selectedOutputTabs.includes(row.replaced_tab_name)" :style="rowStyle(row)" :data-row-key="rowKey(row)" class="draggable handle log-row">
            <!-- ログの行数が多いと Element Plus のコンポーネントでは表示が重くなるため、
                 el-button・el-tag と同じクラスを付けた普通の要素で描く（見た目は Element Plus の CSS のまま） -->
            <div class="log-row__actions">
            <button type="button" class="el-button el-button--small log-row__btn" title="この行の前に見出しを追加" @click="addRow(index)"><span>+</span></button>
            <button type="button" :class="['el-button', 'el-button--small', 'log-row__btn', attractButtonClass(index), { 'is-disabled': isAttractDisabled(index) }]" :disabled="isAttractDisabled(index)" :title="attractFrom == null ? '同じタブの行をまとめる（2回目に押した行までの間から集める）' : 'ここまでの間から集める'" @click="attract(index)">
              <i class="el-icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><path fill="currentColor" d="M832 320V192H704v320a192 192 0 1 1-384 0V192H192v128h128v64H192v128a320 320 0 0 0 640 0V384H704v-64zM640 512V128h256v384a384 384 0 1 1-768 0V128h256v384a128 128 0 1 0 256 0"/></svg></i>
            </button>
            <button type="button" class="el-button el-button--small log-row__btn" title="この行を削除" @click="removeRow(index)">
              <i class="el-icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><path fill="currentColor" d="M160 256H96a32 32 0 0 1 0-64h256V95.936a32 32 0 0 1 32-32h256a32 32 0 0 1 32 32V192h256a32 32 0 1 1 0 64h-64v672a32 32 0 0 1-32 32H192a32 32 0 0 1-32-32zm448-64v-64H416v64zM224 896h576V256H224zm192-128a32 32 0 0 1-32-32V416a32 32 0 0 1 64 0v320a32 32 0 0 1-32 32m192 0a32 32 0 0 1-32-32V416a32 32 0 0 1 64 0v320a32 32 0 0 1-32 32"/></svg></i>
            </button>
            </div>
            <div class="log-row__content">
              <div class="log-row__meta">
                <span class="log-row__tab" :title="`タブ: ${row.tab_name}`">{{ row.replaced_tab_name }}</span>
                <span class="log-row__name speaker-name" title="クリックで文字色を変更" @click="openColorPopover($event, row)">{{ row.name }}</span>
              </div>
              <div class="log-row__body"><span :style="bodyStyle" v-html="row.body"></span><span v-if="row.is_secret" class="el-tag el-tag--warning el-tag--small el-tag--light log-row__secret"><span class="el-tag__content">シークレットダイス</span></span></div>
            </div>
          </div>
          <!-- 見出しの行。ボタンの位置はほかの行にそろえ、見出しは出力と同じ色の太字で、触れたときだけ入力欄の枠を出す -->
          <div v-if="row.is_divider" :data-row-key="rowKey(row)" class="draggable handle log-row log-divider">
            <div class="log-row__actions">
              <button type="button" class="el-button el-button--small log-row__btn" title="この見出しの前に見出しを追加" @click="addRow(index)"><span>+</span></button>
              <span class="log-row__btn-space"></span>
              <button type="button" class="el-button el-button--small log-row__btn" title="この見出しを削除" @click="removeRow(index)">
                <i class="el-icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><path fill="currentColor" d="M160 256H96a32 32 0 0 1 0-64h256V95.936a32 32 0 0 1 32-32h256a32 32 0 0 1 32 32V192h256a32 32 0 1 1 0 64h-64v672a32 32 0 0 1-32 32H192a32 32 0 0 1-32-32zm448-64v-64H416v64zM224 896h576V256H224zm192-128a32 32 0 0 1-32-32V416a32 32 0 0 1 64 0v320a32 32 0 0 1-32 32m192 0a32 32 0 0 1-32-32V416a32 32 0 0 1 64 0v320a32 32 0 0 1-32 32"/></svg></i>
              </button>
            </div>
            <div class="log-row__content">
              <span class="log-divider__badge">見出し</span>
              <input v-model="row.body" class="log-divider__input log-divider__title" :style="{ color: ccfoliaLog.divider_color }" placeholder="見出しの文字（例: 1日目）" aria-label="見出しの文字" @focus="startEdit" @change="endEdit('見出しの編集')" />
              <label class="log-divider__link">リンク名
                <input v-model="row.name" class="log-divider__input" placeholder="例: 1日目" title="ヘッダーに並ぶリンクの文字" @focus="startEdit" @change="endEdit('見出しの編集')" />
              </label>
            </div>
          </div>
        </div>
      </template>
    </draggable>
    <!-- 名前をクリックしたときに出す文字色の設定。行ごとに置くと重くなるため、1つだけ置いてクリックした名前の位置に出す -->
    <el-popover
      :visible="colorPopover.visible"
      virtual-triggering
      :virtual-ref="colorPopover.target"
      placement="bottom-start"
      :width="300"
      popper-class="speaker-color-popover mochi-color-popper"
    >
      <!-- 選んでいる途中の色はクリックした行にすぐ反映する（色コードの入力欄は Enter を待たずに反映する） -->
      <div v-if="colorPopover.row" @input="handleColorInput">
        <!-- 誰の色かと、元の色（押すと戻す）・今の色の見本 -->
        <div class="mochi-color-head">
          <span class="mochi-color-head__title">「{{ colorPopover.row.name }}」の文字色</span>
          <span class="mochi-color-compare">
            <button type="button" class="mochi-color-compare__before" :style="{ backgroundColor: colorPopover.before }" title="元の色に戻す" aria-label="元の色に戻す" @click="colorPopover.color = colorPopover.before"></button>
            <span :style="{ backgroundColor: colorPopover.color }" title="選んでいる色"></span>
          </span>
        </div>
        <el-color-picker-panel v-model="colorPopover.color" :predefine="predefineColors" :border="false" />
        <div class="mochi-color-actions">
          <el-button size="small" @click="closeColorPopover">キャンセル</el-button>
          <el-button size="small" @click="applyColor(false)">この行だけ</el-button>
          <el-button size="small" type="primary" @click="applyColor(true)">この発言者のすべての行（{{ speakerRowCount }}行）</el-button>
        </div>
      </div>
    </el-popover>
  </el-card>
</template>

<script>
  import { toRaw } from 'vue';
  import draggable from 'vuedraggable';
  // 行のボタンとタグは el-button・el-tag のクラスだけを使うため、CSS を明示して読み込む
  import 'element-plus/es/components/button/style/css';
  import 'element-plus/es/components/tag/style/css';
  import common from "../mixins/common";
  import CcfoliaLog from '../classes/ccfolia_log';
  import LogRow from '../classes/log_row';
  import EditHistory, { snapshotRows, rowsEntry, changeRowsColor, undoKeyLabel } from '../classes/edit_history';
  import { normalizeColorCode } from '../classes/color_code';
  import { ElMessage } from 'element-plus';
  import 'element-plus/es/components/message/style/css';

  // 並べ替えても変わらない行の key（vuedraggable の item-key に使う）
  const rowIds = new WeakMap();
  let nextRowId = 0;
  function rowKey(row) {
    const raw = toRaw(row);
    if (!rowIds.has(raw)) rowIds.set(raw, nextRowId++);
    return rowIds.get(raw);
  }

  export default {
    name: "TabSetting",
    mixins: [common],
    components: {
      draggable,
    },
    props: {
      initialCcfoliaLog: {
        type: CcfoliaLog,
        default: CcfoliaLog.fromObject()
      },
      selectedOutputTabs: {
        type: Array,
        default: () => []
      },
      dividerRows: {
        type: Array,
        default: () => []
      },
      // 元に戻す・やり直すための履歴（CcfoliaFormatter が持つ）
      history: {
        type: EditHistory,
        default: () => new EditHistory()
      },
    },
    data() {
      return {
        ccfoliaLog: this.initialCcfoliaLog,
        attractFrom: null,
        dogs: [],
        // 名前をクリックしたときの文字色の設定（target はクリックした名前の要素）
        colorPopover: { visible: false, target: null, row: null, color: '', before: '' },
      }
    },
    emits: ['changeCcFoliaLog'],
    created() {
      // ドラッグ・見出しの入力を始める前の状態（画面に出さないため data に入れない）
      this.editBefore = null;
      // 文字色の設定を開く前の、クリックした行の色
      this.colorBefore = null;
    },
    mounted() {
      document.addEventListener('mousedown', this.closeColorPopoverOutside, true);
      document.addEventListener('keydown', this.closeColorPopoverByKey);
    },
    beforeUnmount() {
      document.removeEventListener('mousedown', this.closeColorPopoverOutside, true);
      document.removeEventListener('keydown', this.closeColorPopoverByKey);
    },
    methods: {
      rowKey,
      // その行が見えるまでスクロールし、どの行か分かるよう一瞬枠を付ける（ダイス結果の一覧と、ヘッダーの見本のリンクから使う）
      scrollToRow(row) {
        const el = this.$el.querySelector(`[data-row-key="${rowKey(row)}"]`);
        // 出力しないタブの行は表示していない（v-show）
        if (!el || el.offsetParent === null) {
          ElMessage({ type: 'info', message: 'この行は出力するタブに含まれていないため、ログ全文に表示されていません', grouping: true });
          return;
        }
        el.classList.remove('is-flash');
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        // 遠い行はスクロールに時間がかかるため、スクロールが止まってから枠を付ける
        // （scrollend は Safari が対応していないため、行の位置が動かなくなったかで調べる）
        const token = Symbol();
        this.flashToken = token;
        let lastTop = null;
        let stillFrames = 0;
        const startedAt = performance.now();
        const waitScrollEnd = () => {
          if (this.flashToken !== token) return; // 別の行へ移ったら、この行には枠を付けない
          const top = el.getBoundingClientRect().top;
          stillFrames = top === lastTop ? stillFrames + 1 : 0;
          lastTop = top;
          if (stillFrames < 5 && performance.now() - startedAt < 3000) {
            requestAnimationFrame(waitScrollEnd);
            return;
          }
          el.classList.add('is-flash');
          el.addEventListener('animationend', () => el.classList.remove('is-flash'), { once: true });
        };
        requestAnimationFrame(waitScrollEnd);
      },
      // 行を変更する操作を行い、元に戻せるよう履歴に記録する
      editRows(label, mutate) {
        const before = snapshotRows(this.ccfoliaLog);
        mutate();
        this.history.record(rowsEntry(label, this.ccfoliaLog, before, snapshotRows(this.ccfoliaLog)));
      },
      // ドラッグ・見出しの入力を始める前の状態を覚えておく
      startEdit() {
        this.editBefore = snapshotRows(this.ccfoliaLog);
      },
      // ドラッグ・見出しの入力が終わったら、始める前の状態と合わせて履歴に記録する
      endEdit(label) {
        if (!this.editBefore) return;
        this.history.record(rowsEntry(label, this.ccfoliaLog, this.editBefore, snapshotRows(this.ccfoliaLog)));
        this.editBefore = null;
      },
      // ドラッグで並べ替えた（同じ位置に戻したときは記録しない）
      endDrag(event) {
        if (event.oldIndex === event.newIndex) {
          this.editBefore = null;
          return;
        }
        this.endEdit('並べ替え');
      },
      // 元に戻す・やり直したときに、磁石の選択を取り消す（行の位置が変わるため）
      resetSelection() {
        this.attractFrom = null;
        this.dogs = [];
        this.closeColorPopover();
      },
      // 名前をクリックしたら文字色の設定を出す（同じ名前をもう一度クリックしたら閉じる）
      openColorPopover(event, row) {
        const isSameName = this.colorPopover.visible && this.colorPopover.target === event.currentTarget;
        this.closeColorPopover();
        if (isSameName) return;
        this.colorBefore = row.color;
        this.colorPopover = { visible: true, target: event.currentTarget, row, color: row.color, before: row.color };
      },
      // 選んでいる途中の色を、色コードとして読めればクリックした行に反映する（履歴には記録しない）
      previewColor(value) {
        const { visible, row } = this.colorPopover;
        const color = normalizeColorCode(value);
        if (!visible || !row || !color || color === normalizeColorCode(row.color)) return;
        row.color = color;
      },
      handleColorInput(event) {
        if (event.target instanceof HTMLInputElement) this.previewColor(event.target.value);
      },
      // 閉じる。「この行だけ」などを押さずに閉じたら、クリックした行を開く前の色に戻す
      closeColorPopover() {
        if (!this.colorPopover.visible) return;
        const row = this.colorPopover.row;
        if (row && row.color !== this.colorBefore) row.color = this.colorBefore;
        this.colorPopover = { ...this.colorPopover, visible: false };
      },
      // 文字色の設定と名前以外の場所を押したら閉じる
      closeColorPopoverOutside(event) {
        if (!this.colorPopover.visible) return;
        if (event.target.closest?.('.speaker-color-popover, .speaker-name')) return;
        this.closeColorPopover();
      },
      // Esc で閉じる。元に戻す・やり直す（Ctrl+Z など。window で受けているためこちらが先に動く）の前にも、
      // 選んでいる途中の色を戻して閉じる（戻さないと、元に戻したあとで閉じたときに上書きしてしまう）
      closeColorPopoverByKey(event) {
        const key = event.key.toLowerCase();
        if (event.key === 'Escape' || ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y'))) this.closeColorPopover();
      },
      // 選んだ色をクリックした行だけ、またはその発言者のすべての行に付ける
      applyColor(isAllRows) {
        const { row } = this.colorPopover;
        const color = normalizeColorCode(this.colorPopover.color);
        if (!row || !color) return;
        // 途中で反映した色をいったん戻してから付け直し、開く前の色を履歴に残す
        row.color = this.colorBefore;
        const rows = isAllRows ? this.ccfoliaLog.rowsOfSpeaker(row.name) : [row];
        const entry = changeRowsColor(isAllRows ? '発言者の色の変更' : '文字色の変更', rows, color);
        if (entry) this.history.record(entry);
        this.colorBefore = row.color;
        this.closeColorPopover();
      },
      // 行を追加
      addRow(index) {
        this.editRows('見出しの追加', () => {
          this.ccfoliaLog.rows.splice(index, 0, LogRow.fromObject({ is_divider: true, name: '', body: '', key: this.dividerRows.length }));
        });
      },
      // 行を削除する。Ctrl+Z で元に戻せるため確認はせず、戻し方をメッセージで知らせる
      removeRow(index) {
        const isDivider = this.ccfoliaLog.rows[index].is_divider;
        this.editRows(isDivider ? '見出しの削除' : '行の削除', () => this.ccfoliaLog.rows.splice(index, 1));
        ElMessage({
          type: 'info',
          message: `${isDivider ? '見出し' : '行'}を削除しました（${undoKeyLabel()} で元に戻せます）`,
          duration: 2000,
          grouping: true,
        });
      },
      // 結合
      attract(attractEnd) {
        if (this.attractFrom === attractEnd) {
          this.attractFrom = null;
          this.dogs = [];
          return;
        }
        if (this.attractFrom === null) {
          this.attractFrom = attractEnd;
          return;
        }
        if(this.dogs.includes(attractEnd)) {
          this.dogs = this.dogs.filter(x => x != attractEnd)
          return;
        }
        if (this.ccfoliaLog.rows[this.attractFrom].tab_name != this.ccfoliaLog.rows[attractEnd].tab_name) {
          this.dogs.push(attractEnd);
          return;
        }
        this.editRows('タブをまとめる', () => {
          const rows = this.ccfoliaLog.rows;
          const tabName = rows[this.attractFrom].tab_name;
          const dogs = this.dogs;
          for (let i = this.attractFrom + 1; i <= attractEnd; i++) {
            if (!dogs.includes(i) && rows[i].tab_name !== tabName) continue;
            rows.splice(this.attractFrom + 1, 0, rows.splice(i, 1)[0]);
            this.attractFrom++;
          }
        });
        this.attractFrom = null;
        this.dogs = [];
      },
      // 結合ボタンのタイプ
      attractButtonType(index) {
        if(this.attractFrom == index) return 'info';
        if(this.dogs.includes(index)) return 'warning';
        if(this.attractFrom == null || index < this.attractFrom || this.ccfoliaLog.rows[index].tab_name != this.ccfoliaLog.rows[this.attractFrom].tab_name) return '';
        return 'primary';
      },
      // 結合ボタンの種類に合わせた el-button のクラス
      attractButtonClass(index) {
        const type = this.attractButtonType(index);
        return type ? `el-button--${type}` : '';
      },
      // 結合ボタンを押せないか（結合の始点より前の行）
      isAttractDisabled(index) {
        return !!(this.attractFrom && index < this.attractFrom);
      },
      // 行の背景色
      // 行のタブの設定（旧形式の main・info・other はメイン・情報・雑談として扱う）
      tabOf(tabName) {
        const fixedName = { main: 'メイン', info: '情報', other: '雑談' }[tabName] ?? tabName;
        return this.ccfoliaLog.tabs.find(x => x.name == fixedName);
      },
      // 行の文字色・背景色・左端のライン色
      rowStyle(row) {
        const tab = this.tabOf(row.tab_name);
        return { color: row.color, backgroundColor: tab?.background_color, borderLeftColor: tab?.line_color };
      },
    },
    computed: {
      // 文字色の設定を出している発言者の行数
      speakerRowCount() {
        const row = this.colorPopover.row;
        return row ? this.ccfoliaLog.rowsOfSpeaker(row.name).length : 0;
      },
      bodyStyle() {
        return this.ccfoliaLog.is_change_default_body_color
          ? { color: this.ccfoliaLog.default_body_color }
          : {}
      }
    },
    watch: {
      initialCcfoliaLog: function(val) {
        this.ccfoliaLog = val;
      },
      ccfoliaLog: function(val) {
        this.$emit('changeCcFoliaLog', val);
      },
      'colorPopover.color'(value) {
        this.previewColor(value);
      },
    },
  }
</script>
<style>
/* 上に固定したバーの下に、見出しごと収まる高さにして、行は枠の中でスクロールする */
.log-editor {
  display: flex;
  flex-direction: column;
  height: calc(100vh - var(--mochi-toolbar-height, 0px));
  min-height: 320px;
}
.log-editor > .el-card__body {
  flex: 1;
  min-height: 0;
  overflow-y: scroll;
}
/* ログ全文の 1 行（行の間を少し空ける） */
.log-editor__item {
  margin: 4px 0;
}
/* 行を掴んで動かすとき、通った行の文字が選択されないようにする（見出しの入力欄は文字を選べるようにしておく） */
.log-editor .handle {
  -webkit-user-select: none;
  user-select: none;
}
.log-editor .log-divider__input {
  -webkit-user-select: text;
  user-select: text;
}
/* ドラッグ中、行を置く場所は点線の枠にして、中身を薄くする */
.log-editor__item.sortable-ghost {
  border-radius: 4px;
  outline: 2px dashed var(--el-color-primary-light-5);
  outline-offset: -1px;
}
.log-editor__item.sortable-ghost > * {
  opacity: 0.3;
}
/* マウスについてくる行の複製（Sortable が body に置く） */
.log-editor__item.sortable-fallback {
  overflow: hidden;
  background-color: #fff;
  border-radius: 4px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
  opacity: 0.95 !important;
  cursor: grabbing;
}
/* 名前をクリックすると文字色を変えられる（行はドラッグ用の手のカーソルのため、名前だけ指のカーソルにする） */
.speaker-name {
  cursor: pointer;
}
.speaker-name:hover {
  text-decoration: underline;
}
</style>
