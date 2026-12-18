<template>
  <div class="setting-pane">
    <div class="setting-section">
      <div class="setting-section__label">発言者の色</div>
      <div class="setting-section__body">
        <div class="speaker-color-list">
          <div v-for="speaker in speakers" :key="speaker.name" class="speaker-color-item">
            <!-- 選んでいる途中の色はその発言者の行にすぐ反映し、OK で履歴に記録、キャンセルで元の色に戻す -->
            <color-field
              :label="`${speaker.name}の色`"
              :model-value="speaker.color"
              @open="startEdit(speaker.name)"
              @update:model-value="previewColor"
              @change="commitColor"
              @cancel="cancelEdit"
            />
            <span class="speaker-color-name" :style="{ color: speaker.color }" :title="speaker.name">{{ speaker.name || '（名前なし）' }}</span>
            <!-- ログの途中で色を変えていたときは、ほかの色も小さく出す。押すとログ全文のその色の行へ移る（押すたびに次の行へ） -->
            <span v-if="speaker.colors.length > 1" class="inline-row">
              <button
                v-for="other in speaker.colors.slice(1)"
                :key="other.color"
                type="button"
                class="speaker-color-swatch"
                :title="`${other.color}（${other.count}行）\n${other.count > 1 ? '押すたびに、ログ全文のこの色の行へ順に移動' : '押すと、ログ全文のこの色の行へ移動'}`"
                :aria-label="`${speaker.name}の${other.color}の行へ移動`"
                @click="jumpToColor(speaker.name, other.color)"
              ><span :style="{ backgroundColor: other.color }"></span></button>
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
  import ColorField from './ColorField.vue';
  import common from "../mixins/common";
  import CcfoliaLog from '../classes/ccfolia_log';
  import EditHistory, { rowsColorEntry } from '../classes/edit_history';

  export default {
    name: "SpeakerColorSetting",
    components: { ColorField },
    mixins: [common],
    props: {
      ccfoliaLog: {
        type: CcfoliaLog,
        default: CcfoliaLog.fromObject()
      },
      // 出力するタブ（出力しないタブの行はログ全文に出ないため、移る先から外す）
      selectedOutputTabs: {
        type: Array,
        default: () => []
      },
      // 元に戻す・やり直すための履歴（CcfoliaFormatter が持つ）
      history: {
        type: EditHistory,
        default: () => new EditHistory()
      },
    },
    // jump: ほかの色の丸を押した（ログ全文のその行へ移る）
    emits: ['jump'],
    computed: {
      speakers() {
        return this.ccfoliaLog.speakers();
      },
    },
    created() {
      // 色を選んでいる発言者の行と、変える前の色（画面に出さないため data に入れない）
      this.editing = null;
      // ほかの色の丸を押したときに、次に移る行（発言者と色ごと。画面に出さないため data に入れない）
      this.jumpIndexes = new Map();
    },
    methods: {
      // 発言者のその色の行へ移る。押すたびに次の行へ移り、最後まで行ったら最初に戻る
      jumpToColor(name, color) {
        const rows = this.ccfoliaLog.rowsOfSpeaker(name).filter(row => (row.color ?? '').toLowerCase() === color);
        const visibleRows = rows.filter(row => this.selectedOutputTabs.includes(row.replaced_tab_name));
        // 出力するタブに 1 行もなければ、ログ全文側で「表示されていません」と知らせる
        if (visibleRows.length == 0) {
          if (rows.length > 0) this.$emit('jump', rows[0]);
          return;
        }
        const key = `${name}\n${color}`;
        const index = (this.jumpIndexes.get(key) ?? 0) % visibleRows.length;
        this.jumpIndexes.set(key, index + 1);
        this.$emit('jump', visibleRows[index]);
      },
      startEdit(name) {
        const rows = this.ccfoliaLog.rowsOfSpeaker(name);
        this.editing = { rows, before: rows.map(row => row.color), changed: false };
      },
      // 選んでいる途中の色を、その発言者のすべての行にすぐ反映する（履歴にはまだ記録しない）
      previewColor(color) {
        if (!this.editing || !color) return;
        this.editing.rows.forEach(row => { row.color = color; });
        this.editing.changed = true;
      },
      // OK で確定したら、変える前の色から確定した色への変更として履歴に記録する
      commitColor(color) {
        const editing = this.editing;
        this.editing = null;
        if (!editing?.changed) return;
        const entry = rowsColorEntry('発言者の色の変更', editing.rows, editing.before, color);
        if (entry) this.history.record(entry);
      },
      // 確定せずに閉じたら、行ごとに変える前の色に戻す
      cancelEdit() {
        const editing = this.editing;
        this.editing = null;
        editing?.rows.forEach((row, i) => { row.color = editing.before[i]; });
      },
    },
  }
</script>

<style>
.speaker-color-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 6px 16px;
}
/* 色の見本と名前を並べる。長い名前は省略する */
.speaker-color-item {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.speaker-color-name {
  overflow: hidden;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* ほかの色の丸。押しやすいよう、丸の周りも押せる範囲にする */
.speaker-color-swatch {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  background: none;
  border: none;
  border-radius: 50%;
  cursor: pointer;
}
.speaker-color-swatch > span {
  display: block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1px solid var(--el-border-color);
  transition: transform 0.1s;
}
.speaker-color-swatch:hover > span,
.speaker-color-swatch:focus-visible > span {
  transform: scale(1.3);
}
.speaker-color-swatch:focus-visible {
  outline: 2px solid var(--el-color-primary);
}
</style>
