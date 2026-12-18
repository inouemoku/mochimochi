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
            <!-- ログの途中で色を変えていたときは、ほかの色も小さく出す -->
            <span v-if="speaker.colors.length > 1" class="inline-row">
              <span
                v-for="other in speaker.colors.slice(1)"
                :key="other.color"
                class="speaker-color-swatch"
                :style="{ backgroundColor: other.color }"
                :title="`${other.color}（${other.count}行）`"
              ></span>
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
      // 元に戻す・やり直すための履歴（CcfoliaFormatter が持つ）
      history: {
        type: EditHistory,
        default: () => new EditHistory()
      },
    },
    computed: {
      speakers() {
        return this.ccfoliaLog.speakers();
      },
    },
    created() {
      // 色を選んでいる発言者の行と、変える前の色（画面に出さないため data に入れない）
      this.editing = null;
    },
    methods: {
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
.speaker-color-swatch {
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 2px;
  border-radius: 50%;
  border: 1px solid var(--el-border-color);
}
</style>
