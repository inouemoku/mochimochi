<template>
  <div class="setting-pane">
    <div class="setting-section">
      <div class="setting-section__label">出力するタブ</div>
      <div class="setting-section__body">
        <tab-checkbox-group v-model="selectedOutputTabs" :tabs="ccfoliaLog.tabs" />
      </div>
    </div>
    <div class="setting-section">
      <div class="setting-section__label">シークレットダイス</div>
      <div class="setting-section__body">
        <el-checkbox v-model="isHideSecretDice" label="結果を隠す"></el-checkbox>
      </div>
    </div>
  </div>
</template>

<script>
  import CcfoliaLog from '../classes/ccfolia_log';
  import TabCheckboxGroup from './TabCheckboxGroup.vue';

  export default {
    name: "OutputSetting",
    components: { TabCheckboxGroup },
    props: {
      ccfoliaLog: {
        type: CcfoliaLog,
        default: CcfoliaLog.fromObject()
      },
      initialSelectedOutputTabs: {
        type: Array,
        default: () => []
      },
      initialIsHideSecretDice: {
        type: Boolean,
        default: false
      },
    },
    emits: ['changeSelectedOutputTabs', 'changeIsHideSecretDice'],
    data() {
      return {
        selectedOutputTabs: this.initialSelectedOutputTabs,
        isHideSecretDice: this.initialIsHideSecretDice,
      }
    },
    watch: {
      initialSelectedOutputTabs(val) {
        this.selectedOutputTabs = val;
      },
      selectedOutputTabs(val) {
        this.$emit('changeSelectedOutputTabs', val);
      },
      isHideSecretDice(val) {
        this.$emit('changeIsHideSecretDice', val);
      },
    },
  }
</script>
