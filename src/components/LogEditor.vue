<template>
  <el-card shadow="never" class="mb-4 log-editor">
    <template #header>
      <div class="log-editor__header">
        <span>ログ全文  <el-tooltip
          effect="dark" placement="bottom-start" popper-class="log-editor-help">
          <el-button icon="QuestionFilled" link type="primary"></el-button>
          <!-- 横に長くならないよう、幅に上限を付けて（.log-editor-help）箇条書きにする -->
          <template #content>
            <ul class="log-editor-help__list">
              <li>＋ボタンで、その行の前に見出しを追加します（ヘッダーにもリンクが付きます）。</li>
              <li>行を掴んで、順序を入れ替えられます。</li>
              <li>名前をクリックすると、文字色を変えられます。</li>
              <li>磁石ボタンを押してから2回目に押した磁石ボタンまでの間にある、同じタブの行をまとめます。</li>
              <li>行をクリックすると選べます（Shift+クリックで範囲、{{ modKey }}+クリックで1行ずつ追加）。「条件で選ぶ」でもまとめて選べます。</li>
              <li>選んだ行は、まとめて削除・文字色の変更ができ、どれかを掴むとまとめて移動できます。↑↓ボタンで、選んだ行を順に見ていけます。</li>
              <li>Ctrl+Z（Mac は ⌘+Z）で元に戻し、Ctrl+Shift+Z（⌘+Shift+Z）でやり直します。</li>
            </ul>
          </template>
        </el-tooltip>
        </span>
        <!-- 選んだ行の一括操作 -->
        <div class="log-selection">
          <template v-if="selectedRows.length > 0">
            <span class="log-selection__count">{{ selectedRows.length }}行を選択中</span>
            <!-- 選んだ行のあいだを順に移動する（今いる行の位置 / 選んだ行の数） -->
            <span class="log-selection__nav">
              <el-button size="small" icon="ArrowUp" title="前の選んだ行へ" aria-label="前の選んだ行へ" @click="moveFocus(-1)" />
              <span class="log-selection__position">{{ focusIndex >= 0 ? focusIndex + 1 : '-' }} / {{ selectedRows.length }}</span>
              <el-button size="small" icon="ArrowDown" title="次の選んだ行へ" aria-label="次の選んだ行へ" @click="moveFocus(1)" />
            </span>
            <el-button size="small" class="log-selection__color" :disabled="selectedSpeechRows.length == 0" @click="openSelectionColorPopover">文字色</el-button>
            <el-button size="small" icon="Delete" @click="removeSelected">削除</el-button>
            <el-button size="small" link @click="clearSelection">選択を解除</el-button>
          </template>
          <span v-else class="log-selection__hint">行をクリックで選択（Shift+クリックで範囲、{{ modKey }}+クリックで追加）</span>
          <el-button size="small" @click="$refs.selectByCondition.open()">条件で選ぶ</el-button>
        </div>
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
      :class="{ 'is-multi-dragging': multiDragCount > 0 }"
      @choose="chooseDrag"
      @unchoose="unchooseDrag"
      @start="startDrag"
      @end="endDrag"
    >
      <template #item="{ element: row, index }">
        <div class="log-editor__item">
          <!-- 整形したログと同じく、タブの背景色と左端のライン色を付ける。タブ名・名前・本文は 1 行に並べる -->
          <div v-if="!row.is_divider" v-show="selectedOutputTabs.includes(row.replaced_tab_name)" :style="rowStyle(row)" :data-row-key="rowKey(row)" :class="['draggable', 'handle', 'log-row', { 'is-selected': selectedKeys.has(rowKey(row)), 'is-current': focusKey === rowKey(row) && selectedKeys.has(rowKey(row)) }]" @click="selectRow($event, row)">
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
          <div v-if="row.is_divider" :data-row-key="rowKey(row)" :class="['draggable', 'handle', 'log-row', 'log-divider', { 'is-selected': selectedKeys.has(rowKey(row)), 'is-current': focusKey === rowKey(row) && selectedKeys.has(rowKey(row)) }]" @click="selectRow($event, row)">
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
      <!-- 選んだ行の文字色（選択バーの「文字色」から開く）。行ごとに元の色が違うため、元の色の見本は出さない -->
      <div v-if="colorPopover.rows" @input="handleColorInput">
        <div class="mochi-color-head">
          <span class="mochi-color-head__title">選んだ{{ colorPopover.rows.length }}行の文字色</span>
          <span class="mochi-color-compare">
            <span :style="{ backgroundColor: colorPopover.color }" title="選んでいる色"></span>
          </span>
        </div>
        <el-color-picker-panel v-model="colorPopover.color" :predefine="predefineColors" :border="false" />
        <div class="mochi-color-actions">
          <el-button size="small" @click="closeColorPopover">キャンセル</el-button>
          <el-button size="small" type="primary" @click="applyColor('selection')">選んだ行をこの色にする</el-button>
        </div>
      </div>
      <div v-else-if="colorPopover.row" @input="handleColorInput">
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
          <el-button size="small" @click="applyColor('row')">この行だけ</el-button>
          <el-button size="small" type="primary" @click="applyColor('speaker')">この発言者のすべての行（{{ speakerRowCount }}行）</el-button>
        </div>
      </div>
    </el-popover>
    <select-by-condition ref="selectByCondition" :rows="visibleRows" @select="selectRows" />
  </el-card>
</template>

<script>
  import { toRaw } from 'vue';
  import draggable from 'vuedraggable';
  import SelectByCondition from './SelectByCondition.vue';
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
      SelectByCondition,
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
        // 名前をクリックしたときの文字色の設定（target はクリックした名前の要素）。
        // 選んだ行の文字色を変えるときは、row の代わりに rows に行を入れる（target は選択バーの「文字色」）
        colorPopover: { visible: false, target: null, row: null, rows: null, color: '', before: '' },
        // 選んでいる行（rowKey の集合）と、Shift+クリックで範囲を選ぶときの起点の行の rowKey
        selectedKeys: new Set(),
        selectAnchor: null,
        // 選んだ行のあいだを↑↓で移動するときの、今いる行の rowKey
        focusKey: null,
        // 選んだ行をまとめて動かしているときの行数（動かしていなければ 0。ほかの選んだ行を薄くするのに使う）
        multiDragCount: 0,
        // Mac は ⌘、ほかは Ctrl
        modKey: undoKeyLabel().startsWith('⌘') ? '⌘' : 'Ctrl',
      }
    },
    emits: ['changeCcFoliaLog'],
    created() {
      // ドラッグ・見出しの入力を始める前の状態（画面に出さないため data に入れない）
      this.editBefore = null;
      // 文字色の設定を開く前の、クリックした行の色
      this.colorBefore = null;
      // 選んだ行の文字色の設定を開く前の、それぞれの行の色（colorPopover.rows と同じ順）
      this.colorBefores = [];
      // 選んだ行の文字色の設定で、開いたときと違う色を選んだか
      this.isColorPicked = false;
      // 掴んだ行と一緒に動かす行数（chooseDrag で数え、startDrag で控えて endDrag で使う）
      this.chosenCount = 0;
      this.draggingCount = 0;
    },
    mounted() {
      document.addEventListener('mousedown', this.closeColorPopoverOutside, true);
      // 選択のキー操作を先に受ける（Esc で文字色の設定を閉じたとき、選択まで外さないため）
      document.addEventListener('keydown', this.handleSelectionKey);
      document.addEventListener('keydown', this.closeColorPopoverByKey);
    },
    beforeUnmount() {
      document.removeEventListener('mousedown', this.closeColorPopoverOutside, true);
      document.removeEventListener('keydown', this.closeColorPopoverByKey);
      document.removeEventListener('keydown', this.handleSelectionKey);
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
        // ページは、ログ全文の枠の上端が上に固定したバーのすぐ下に来る位置（scroll-margin-top）に合わせ、
        // 行へは枠の中だけをスクロールする。行の scrollIntoView はページごと動かすため、
        // 選択バー（↑↓）などの枠の見出しが画面の外に出てしまう
        this.$el.scrollIntoView({ block: 'start', behavior: 'smooth' });
        const body = this.$el.querySelector('.el-card__body');
        const top = body.scrollTop + el.getBoundingClientRect().top - body.getBoundingClientRect().top - Math.max(0, (body.clientHeight - el.offsetHeight) / 2);
        body.scrollTo({ top, behavior: 'smooth' });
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
      // 行を掴んだ（まだ動かしていない）。選んでいる行を掴んだら、選んだ行をまとめて動かす。
      // マウスについてくる行の複製は、動かし始めたときにこの行から作られるため、ここで行数の印を付けておく
      chooseDrag(event) {
        const row = this.ccfoliaLog.rows[event.oldIndex];
        const count = this.selectedKeys.has(rowKey(row)) ? this.selectedRows.length : 0;
        if (count < 2) return;
        this.chosenCount = count;
        event.item.dataset.dragCount = `${count}行`;
        event.item.classList.add('is-multi-drag');
      },
      // 行を離した（動かさずにクリックしただけのときも呼ばれる）
      unchooseDrag(event) {
        this.chosenCount = 0;
        this.multiDragCount = 0;
        delete event.item.dataset.dragCount;
        event.item.classList.remove('is-multi-drag');
      },
      // 動かし始めた。vuedraggable はイベントを後から出し、離したときは unchoose が end より先に届くため、
      // まとめて動かす行数はここで控えておく（ほかの選んだ行を薄くするのも、クリックで一瞬薄くならないよう動かしてから）
      startDrag() {
        this.draggingCount = this.chosenCount;
        this.multiDragCount = this.chosenCount;
        this.startEdit();
      },
      // ドラッグで並べ替えた（同じ位置に戻したときは記録しない）
      endDrag(event) {
        const multiDragCount = this.draggingCount;
        this.draggingCount = 0;
        if (event.oldIndex === event.newIndex) {
          this.editBefore = null;
          return;
        }
        if (multiDragCount > 1) {
          this.moveSelectedTo(this.ccfoliaLog.rows[event.newIndex]);
          this.endEdit('選んだ行の移動');
          return;
        }
        this.endEdit('並べ替え');
      },
      // 掴んで動かした行（選んでいる行の 1 つ）の位置に、選んだ行を元の並び順のまま集める
      moveSelectedTo(draggedRow) {
        const rows = this.ccfoliaLog.rows;
        const selected = new Set(this.selectedRows.map(toRaw));
        const isSelected = (row) => selected.has(toRaw(row));
        // 選んだ行は、動かす前の並び順にする
        const moving = this.editBefore.rows.filter(isSelected);
        const others = rows.filter(row => !isSelected(row));
        // 掴んだ行を置いた場所より前にある、選んでいない行の数
        const draggedIndex = rows.indexOf(draggedRow);
        const position = rows.slice(0, draggedIndex).filter(row => !isSelected(row)).length;
        this.ccfoliaLog.rows = [...others.slice(0, position), ...moving, ...others.slice(position)];
      },
      // 出力するタブの行か（出力しないタブの行は画面に出していないため、選ぶ対象にしない）
      isRowVisible(row) {
        return row.is_divider || this.selectedOutputTabs.includes(row.replaced_tab_name);
      },
      // 行をクリックして選ぶ。Shift+クリックで起点の行からの範囲、Ctrl（⌘）+クリックで 1 行ずつ足す・外す。
      // 何も押さずにクリックしたらその行だけを選ぶ（その行だけを選んでいたら外す）
      selectRow(event, row) {
        // ボタン・名前（文字色）・見出しの入力欄・本文のリンクを押したときは選ばない
        if (event.target.closest('button, input, label, a, .speaker-name')) return;
        const key = rowKey(row);
        // クリックした行を、↑↓で移動するときの今いる行にする（選びから外したときは、外れた行なので印は付かない）
        this.focusKey = key;
        const isAdd = event.ctrlKey || event.metaKey;
        const rows = this.ccfoliaLog.rows;
        const anchorIndex = this.selectAnchor == null ? -1 : rows.findIndex(x => rowKey(x) === this.selectAnchor);
        if (event.shiftKey && anchorIndex >= 0) {
          const index = rows.indexOf(row);
          const [from, to] = anchorIndex < index ? [anchorIndex, index] : [index, anchorIndex];
          const keys = rows.slice(from, to + 1).filter(this.isRowVisible).map(rowKey);
          this.selectedKeys = new Set(isAdd ? [...this.selectedKeys, ...keys] : keys);
          return;
        }
        this.selectAnchor = key;
        if (isAdd) {
          const keys = new Set(this.selectedKeys);
          if (keys.has(key)) keys.delete(key);
          else keys.add(key);
          this.selectedKeys = keys;
          return;
        }
        const isOnlyThis = this.selectedKeys.size === 1 && this.selectedKeys.has(key);
        this.selectedKeys = isOnlyThis ? new Set() : new Set([key]);
      },
      clearSelection() {
        this.selectedKeys = new Set();
        this.selectAnchor = null;
        this.focusKey = null;
      },
      // 選んだ行のあいだを移動する（step: 1 で次、-1 で前。端まで行ったら反対の端へ戻る）。
      // 今いる行が無ければ、次なら最初、前なら最後の選んだ行へ移る
      moveFocus(step) {
        const rows = this.selectedRows;
        if (rows.length === 0) return;
        const index = this.focusIndex;
        const next = index < 0
          ? (step > 0 ? 0 : rows.length - 1)
          : (index + step + rows.length) % rows.length;
        this.focusKey = rowKey(rows[next]);
        this.scrollToRow(rows[next]);
      },
      // 「条件で選ぶ」で当てはまった行を選ぶ（isAdd なら今の選択に足す）。最初の行まで移る
      selectRows(rows, isAdd) {
        const keys = rows.map(rowKey);
        this.selectedKeys = new Set(isAdd ? [...this.selectedKeys, ...keys] : keys);
        this.selectAnchor = keys[keys.length - 1] ?? null;
        this.focusKey = keys[0] ?? null;
        ElMessage({ type: 'success', message: `${rows.length}行を${isAdd ? '選択に足しました' : '選びました'}`, duration: 2000, grouping: true });
        if (rows.length > 0) this.$nextTick(() => this.scrollToRow(rows[0]));
      },
      // 選んだ行を削除する（Ctrl+Z で元に戻せる）
      removeSelected() {
        const count = this.selectedRows.length;
        if (count === 0) return;
        const selected = new Set(this.selectedRows.map(toRaw));
        this.editRows('選んだ行の削除', () => {
          this.ccfoliaLog.rows = this.ccfoliaLog.rows.filter(row => !selected.has(toRaw(row)));
        });
        this.clearSelection();
        ElMessage({
          type: 'info',
          message: `${count}行を削除しました（${undoKeyLabel()} で元に戻せます）`,
          duration: 2000,
          grouping: true,
        });
      },
      // 行を選んでいるときのキー操作。Delete（Mac は delete）で削除、Esc で選択を外す。
      // 入力欄で文字を消しているときや、文字色の設定を出しているときは何もしない
      handleSelectionKey(event) {
        if (this.selectedKeys.size === 0 || this.colorPopover.visible) return;
        // ダイアログ（「条件で選ぶ」など）の中のキー操作は、ダイアログに任せる
        if (event.target.closest?.('input, textarea, select, [contenteditable="true"], .el-overlay')) return;
        if (event.key === 'Escape') {
          this.clearSelection();
        } else if (event.key === 'Delete' || event.key === 'Backspace') {
          event.preventDefault();
          this.removeSelected();
        }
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
        this.colorPopover = { visible: true, target: event.currentTarget, row, rows: null, color: row.color, before: row.color };
      },
      // 選択バーの「文字色」を押したら、選んだ行（見出しは除く）の文字色の設定を出す（もう一度押したら閉じる）
      openSelectionColorPopover(event) {
        const isSameButton = this.colorPopover.visible && this.colorPopover.rows;
        this.closeColorPopover();
        if (isSameButton) return;
        const rows = this.selectedSpeechRows;
        if (rows.length === 0) return;
        this.colorBefores = rows.map(row => row.color);
        // 開いたときの色（1 行目の色）は、まだ選んだ色ではないため、ほかの色を選ぶまで行に反映しない
        this.isColorPicked = false;
        this.colorPopover = { visible: true, target: event.currentTarget, row: null, rows, color: rows[0].color, before: rows[0].color };
      },
      // 選んでいる途中の色を、色コードとして読めればクリックした行（選んだ行）に反映する（履歴には記録しない）
      previewColor(value) {
        const { visible, row, rows } = this.colorPopover;
        const color = normalizeColorCode(value);
        if (!visible || !color) return;
        if (rows) {
          if (!this.isColorPicked && color === normalizeColorCode(this.colorPopover.before)) return;
          this.isColorPicked = true;
          rows.forEach((x) => { x.color = color; });
          return;
        }
        if (!row || color === normalizeColorCode(row.color)) return;
        row.color = color;
      },
      handleColorInput(event) {
        if (event.target instanceof HTMLInputElement) this.previewColor(event.target.value);
      },
      // 閉じる。「この行だけ」などを押さずに閉じたら、クリックした行を開く前の色に戻す
      closeColorPopover() {
        if (!this.colorPopover.visible) return;
        const { row, rows } = this.colorPopover;
        if (rows) {
          rows.forEach((x, i) => { if (x.color !== this.colorBefores[i]) x.color = this.colorBefores[i]; });
        } else if (row && row.color !== this.colorBefore) {
          row.color = this.colorBefore;
        }
        this.colorPopover = { ...this.colorPopover, visible: false };
      },
      // 文字色の設定と、名前・選択バーの「文字色」以外の場所を押したら閉じる
      closeColorPopoverOutside(event) {
        if (!this.colorPopover.visible) return;
        if (event.target.closest?.('.speaker-color-popover, .speaker-name, .log-selection__color')) return;
        this.closeColorPopover();
      },
      // Esc で閉じる。元に戻す・やり直す（Ctrl+Z など。window で受けているためこちらが先に動く）の前にも、
      // 選んでいる途中の色を戻して閉じる（戻さないと、元に戻したあとで閉じたときに上書きしてしまう）
      closeColorPopoverByKey(event) {
        const key = event.key.toLowerCase();
        if (event.key === 'Escape' || ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y'))) this.closeColorPopover();
      },
      // 選んだ色を、クリックした行だけ（row）・その発言者のすべての行（speaker）・選んだ行（selection）に付ける
      applyColor(target) {
        const { row, rows } = this.colorPopover;
        const color = normalizeColorCode(this.colorPopover.color);
        if (!color) return;
        if (target === 'selection') {
          // 途中で反映した色をいったん戻してから付け直し、開く前の色を履歴に残す
          rows.forEach((x, i) => { x.color = this.colorBefores[i]; });
          const entry = changeRowsColor('選んだ行の文字色の変更', rows, color);
          if (entry) this.history.record(entry);
          this.colorBefores = rows.map(x => x.color);
          this.closeColorPopover();
          return;
        }
        const isAllRows = target === 'speaker';
        if (!row) return;
        // 途中で反映した色をいったん戻してから付け直し、開く前の色を履歴に残す
        row.color = this.colorBefore;
        const targetRows = isAllRows ? this.ccfoliaLog.rowsOfSpeaker(row.name) : [row];
        const entry = changeRowsColor(isAllRows ? '発言者の色の変更' : '文字色の変更', targetRows, color);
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
      // 選んでいる行（ログの並び順。出力しないタブの行は除く）
      selectedRows() {
        if (this.selectedKeys.size === 0) return [];
        return this.ccfoliaLog.rows.filter(row => this.selectedKeys.has(rowKey(row)) && this.isRowVisible(row));
      },
      // 出力するタブの行と見出し（「条件で選ぶ」の対象）
      visibleRows() {
        return this.ccfoliaLog.rows.filter(this.isRowVisible);
      },
      // 選んでいる行のうち、見出しでない行（文字色を変えられる行）
      // 今いる行が、選んだ行の何番目か（0 始まり。今いる行が選んだ行に無ければ -1）
      focusIndex() {
        if (this.focusKey == null) return -1;
        return this.selectedRows.findIndex(row => rowKey(row) === this.focusKey);
      },
      selectedSpeechRows() {
        return this.selectedRows.filter(row => !row.is_divider);
      },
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
        // 別のログを読み込んだら、選んでいた行を外す
        this.clearSelection();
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
/* 上に固定したバーの下に、見出しごと収まる高さにして、行は枠の中でスクロールする。
   枠の下端が画面の下端ぴったりだと、枠がまだ下に続いているように見えるため、下に少し余白を残す */
.log-editor {
  display: flex;
  flex-direction: column;
  height: calc(100vh - var(--mochi-toolbar-height, 0px) - 16px);
  min-height: 320px;
  /* 行へ移るとき、枠の上端をバーのすぐ下に合わせる（scrollToRow） */
  scroll-margin-top: var(--mochi-toolbar-height, 0px);
}
/* 枠の中を最後までスクロールしても、そのままページまでスクロールしない
   （ページがいちばん下まで動くと、見出しが上に固定したバーの下に隠れるため。最終更新の欄は、枠の外でスクロールすれば見られる） */
.log-editor > .el-card__body {
  flex: 1;
  min-height: 0;
  overflow-y: scroll;
  overscroll-behavior: contain;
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
/* ログ全文の「?」の説明。横に長くならないよう幅に上限を付ける（吹き出しは body に置かれる） */
.log-editor-help.el-popper {
  max-width: min(420px, calc(100vw - 32px));
  line-height: 1.6;
}
.log-editor-help__list {
  margin: 0;
  padding-left: 1.2em;
}
.log-editor-help__list li + li {
  margin-top: 4px;
}
/* 見出し。右に選んだ行の操作（選んでいないときは選び方の説明）を出す */
.log-editor__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 12px;
  min-height: 28px;
}
.log-selection {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.log-selection .el-button + .el-button {
  margin-left: 0;
}
.log-selection__count {
  font-size: 13px;
  font-weight: bold;
  color: var(--el-color-primary);
}
.log-selection__hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
/* 選んでいる行。タブの背景色の上に薄い緑を重ね、枠を付ける */
.log-editor .log-row.is-selected {
  background-image: linear-gradient(var(--el-color-primary-light-8), var(--el-color-primary-light-8));
  box-shadow: inset 0 0 0 2px var(--el-color-primary-light-3);
}
/* 選んだ行のうち、↑↓で移動したときの今いる行は、枠を濃く太くする */
.log-editor .log-row.is-selected.is-current {
  box-shadow: inset 0 0 0 3px var(--el-color-primary);
}
.log-selection__nav {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.log-selection__position {
  min-width: 4em;
  font-size: 12px;
  text-align: center;
  color: var(--el-text-color-regular);
  font-variant-numeric: tabular-nums;
}
/* 選んだ行をまとめて動かしている間は、掴んだ行のほかの選んだ行を薄くする */
.is-multi-dragging .log-editor__item:not(.sortable-ghost) .log-row.is-selected {
  opacity: 0.4;
}
/* まとめて動かすときは、マウスについてくる行に動かす行数を出す */
.log-editor__item.sortable-fallback.is-multi-drag {
  overflow: visible;
}
.log-editor__item.sortable-fallback.is-multi-drag::after {
  content: attr(data-drag-count);
  position: absolute;
  top: -10px;
  right: -10px;
  padding: 0 8px;
  font-size: 12px;
  line-height: 20px;
  color: #fff;
  background-color: var(--el-color-primary);
  border-radius: 10px;
}
/* 名前をクリックすると文字色を変えられる（行はドラッグ用の手のカーソルのため、名前だけ指のカーソルにする） */
.speaker-name {
  cursor: pointer;
}
.speaker-name:hover {
  text-decoration: underline;
}
</style>
