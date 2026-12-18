<template>
  <!-- 「見た目」のタブの中で、本文の文字色とタブの色を設定する（出力するタブの選択は OutputSetting） -->
  <div class="setting-pane">
    <div class="setting-section">
      <div class="setting-section__label">本文の文字色</div>
      <div class="setting-section__body inline-row">
        <el-checkbox
          class="mr-2"
          :model-value="isChangeDefaultBodyColor"
          @update:model-value="$emit('changeIsChangeDefaultBodyColor', $event)"
          label="設定する"
        />
        <color-field
          v-if="isChangeDefaultBodyColor"
          label="本文の文字"
          :model-value="defaultBodyColor"
          @update:model-value="$emit('changeDefaultBodyColor', $event)"
        />
      </div>
    </div>
    <div v-if="ccfoliaLog.tabs.length > 0" class="setting-section">
      <div class="setting-section__label">タブの色</div>
      <div class="setting-section__body">
        <!-- タブの色の見本を横に並べる（見本の下に、ラインの色と背景色を選ぶ）。出力しないタブは出さない -->
        <div class="tab-color-list">
          <div v-for="tab in ccfoliaLog.tabs" :key="tab.name" v-show="selectedOutputTabs.includes(tab.name)">
            <div class="tab-color-sample" :style="{ backgroundColor: tab.background_color, borderLeftColor: tab.line_color }">
              <span :style="bodyStyle">{{ tab.name }}</span>
            </div>
            <div class="inline-row mt-1">
              <template v-if="tab.name != 'メイン'">
                <color-field v-model="tab.line_color" :label="`${tab.name}のライン`" />
                <span class="tab-color-label mr-2">ライン</span>
              </template>
              <color-field v-model="tab.background_color" :label="`${tab.name}の背景`" />
              <span class="tab-color-label">背景</span>
            </div>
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
  export default {
    name: "TabSetting",
    components: { ColorField },
    mixins: [common],
    props: {
      ccfoliaLog: {
        type: CcfoliaLog,
        default: CcfoliaLog.fromObject()
      },
      // 出力するタブ（出力しないタブの色は出さない）
      selectedOutputTabs: {
        type: Array,
        default: () => []
      },
      isChangeDefaultBodyColor: {
        type: Boolean,
        default: false
      },
      defaultBodyColor: {
        type: String,
        default: ''
      }
    },
    emits: ['changeIsChangeDefaultBodyColor', 'changeDefaultBodyColor'],
    computed: {
      bodyStyle() {
        return this.ccfoliaLog.is_change_default_body_color
          ? { color: this.ccfoliaLog.default_body_color }
          : {}
      }
    },
  }
</script>

<style>
.tab-color-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 12px 16px;
}
.tab-color-sample {
  padding: 8px;
  font-size: 13px;
  border-left: 2px solid transparent;
  /* 背景が白いタブ（メインなど）も見本の範囲がわかるよう、薄い枠を付ける */
  box-shadow: 0 0 0 1px var(--el-border-color-lighter);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tab-color-label {
  margin-left: 2px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
