<template>
  <!-- 「設定」のタブの「見た目」の中で、本文の色とタブの色を設定する（出力するタブの選択は OutputSetting） -->
  <div class="setting-pane">
    <div class="setting-section">
      <div class="setting-section__label">本文</div>
      <div class="setting-section__body setting-fields">
        <!-- 見出し（「1日目」など）の文字色 -->
        <label class="setting-field">見出し
          <color-field
            label="本文の見出しの文字"
            :model-value="dividerColor"
            @update:model-value="$emit('changeDividerColor', $event)"
          />
        </label>
        <span class="setting-field">
          <el-checkbox
            :model-value="isChangeDefaultBodyColor"
            @update:model-value="$emit('changeIsChangeDefaultBodyColor', $event)"
            label="文字色を設定する"
          />
          <color-field
            v-if="isChangeDefaultBodyColor"
            label="本文の文字"
            :model-value="defaultBodyColor"
            @update:model-value="$emit('changeDefaultBodyColor', $event)"
          />
        </span>
      </div>
    </div>
    <div v-if="ccfoliaLog.tabs.length > 0" class="setting-section">
      <div class="setting-section__label">タブの色</div>
      <div class="setting-section__body">
        <!-- タブごとに、見本の右にラインの色と背景色を並べる。出力しないタブは出さない -->
        <div class="tab-color-list">
          <div v-for="tab in ccfoliaLog.tabs" :key="tab.name" v-show="selectedOutputTabs.includes(tab.name)" class="tab-color-item">
            <div class="tab-color-sample" :style="{ backgroundColor: tab.background_color, borderLeftColor: tab.line_color }" :title="tab.name">
              <span :style="bodyStyle">{{ tab.name }}</span>
            </div>
            <!-- メインにはラインがないため、位置がそろうよう場所だけ空けておく -->
            <label class="setting-field" :class="{ 'is-placeholder': tab.name == 'メイン' }">
              <color-field v-if="tab.name != 'メイン'" v-model="tab.line_color" :label="`${tab.name}のライン`" />
              <span v-else class="tab-color-space"></span>
              ライン
            </label>
            <label class="setting-field">
              <color-field v-model="tab.background_color" :label="`${tab.name}の背景`" />
              背景
            </label>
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
      },
      // 本文の見出しの文字色
      dividerColor: {
        type: String,
        default: ''
      }
    },
    emits: ['changeIsChangeDefaultBodyColor', 'changeDefaultBodyColor', 'changeDividerColor'],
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
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 8px 24px;
}
/* 見本・ライン・背景を 1 行に並べる */
.tab-color-item {
  display: flex;
  align-items: center;
  gap: 10px;
}
.tab-color-sample {
  flex: 1;
  min-width: 0;
  padding: 4px 8px;
  font-size: 13px;
  line-height: 22px;
  border-left: 3px solid transparent;
  /* 背景が白いタブ（メインなど）も見本の範囲がわかるよう、薄い枠を付ける */
  box-shadow: 0 0 0 1px var(--el-border-color-lighter);
  border-radius: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tab-color-space {
  width: 24px;
  height: 24px;
}
.setting-field.is-placeholder {
  visibility: hidden;
}
</style>
