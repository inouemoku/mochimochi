<template>
  <!-- 「すべて」付きのタブの選択（出力するタブ・ダイス結果の対象のタブで同じものを使う） -->
  <div class="tab-checkbox-group">
    <el-checkbox
      :class="['mr-3', { 'is-partial': modelValue.length > 0 && !isAllSelected }]"
      :model-value="isAllSelected"
      :indeterminate="modelValue.length > 0 && !isAllSelected"
      @change="selectAll"
    >すべて<span v-if="counts" class="tab-checkbox-group__count">{{ totalCount }}</span></el-checkbox>
    <el-checkbox-group :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)">
      <el-checkbox
        v-for="tab in tabs"
        :key="tab.name"
        :value="tab.name"
        :class="{ 'is-empty': counts && !counts[tab.name] }"
      >{{ tab.name }}<span v-if="counts" class="tab-checkbox-group__count">{{ counts[tab.name] ?? 0 }}</span></el-checkbox>
    </el-checkbox-group>
  </div>
</template>

<script>
  export default {
    name: "TabCheckboxGroup",
    props: {
      // 選んでいるタブの名前
      modelValue: {
        type: Array,
        default: () => []
      },
      // 選べるタブ（ccfoliaLog.tabs）
      tabs: {
        type: Array,
        default: () => []
      },
      // タブごとの件数（ダイス結果ではロールの回数）。渡したときだけタブ名の横に出し、0 件のタブは薄くする
      counts: {
        type: Object,
        default: null
      },
    },
    emits: ['update:modelValue'],
    computed: {
      // 全タブの件数の合計（「すべて」の横に出す）
      totalCount() {
        return this.tabs.reduce((sum, tab) => sum + (this.counts?.[tab.name] ?? 0), 0);
      },
      // タブをすべて選んでいるか
      isAllSelected() {
        return this.tabs.length > 0 && this.tabs.every(tab => this.modelValue.includes(tab.name));
      },
    },
    methods: {
      // 「すべて」でまとめて選ぶ・外す
      selectAll(checked) {
        this.$emit('update:modelValue', checked ? this.tabs.map(tab => tab.name) : []);
      },
    },
  }
</script>

<style>
.tab-checkbox-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}
.tab-checkbox-group__count {
  margin-left: 6px;
  padding: 0 6px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  line-height: 16px;
  color: var(--el-text-color-secondary);
  background-color: var(--el-fill-color);
  border-radius: 8px;
}
.tab-checkbox-group .el-checkbox.is-checked .tab-checkbox-group__count,
.tab-checkbox-group .el-checkbox.is-partial .tab-checkbox-group__count {
  color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
}
/* 件数が 0 のタブは薄くする（選ぶことはできる） */
.tab-checkbox-group .el-checkbox.is-empty .el-checkbox__label {
  color: var(--el-text-color-placeholder);
}
</style>
