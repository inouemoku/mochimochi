<template>
  <el-card shadow="never" class="mb-3">
    <template #header>
      <div class="clearfix">
        <span>発言者の色  <el-tooltip
          effect="dark"  placement="top-start">
          <template #content>発言者ごとに文字色を変えられます。その発言者のすべての行の色が変わります。<br/>1行だけ変えたいときは、ログ全文で名前をクリックしてください。<br/>「本文の文字色を設定する」がオンのときは、名前の色だけが変わります。<br/>Ctrl+Z（Mac は ⌘+Z）で元に戻せます。</template>
          <el-button icon="QuestionFilled" link type="primary"></el-button>
        </el-tooltip></span>
      </div>
    </template>
    <div class="speaker-color-list">
      <div v-for="speaker in speakers" :key="speaker.name" class="inline-row">
        <el-color-picker
          class="mr-2"
          size="small"
          :model-value="speaker.color"
          :predefine="predefineColors"
          :clearable="false"
          @change="changeColor(speaker.name, $event)">
        </el-color-picker>
        <span class="small" :style="{ color: speaker.color }">{{ speaker.name || '（名前なし）' }}</span>
        <!-- ログの途中で色を変えていたときは、ほかの色も小さく出す -->
        <span v-if="speaker.colors.length > 1" class="ml-1 inline-row">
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
  </el-card>
</template>

<script>
  import common from "../mixins/common";
  import CcfoliaLog from '../classes/ccfolia_log';
  import EditHistory, { changeRowsColor } from '../classes/edit_history';

  export default {
    name: "SpeakerColorSetting",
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
    methods: {
      // 発言者のすべての行の色を変える
      changeColor(name, color) {
        if (!color) return;
        const entry = changeRowsColor('発言者の色の変更', this.ccfoliaLog.rowsOfSpeaker(name), color.toLowerCase());
        if (entry) this.history.record(entry);
      },
    },
  }
</script>

<style>
.speaker-color-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 6px 12px;
}
.speaker-color-swatch {
  display: inline-block;
  width: 10px;
  height: 10px;
  margin-right: 2px;
  border-radius: 50%;
  border: 1px solid #dcdfe6;
}
</style>
