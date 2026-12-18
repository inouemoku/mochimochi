<template>
  <!-- 「すべて」付きのタブの選択（出力するタブ・ダイス結果の対象のタブで同じものを使う） -->
  <div class="tab-checkbox-group">
    <el-checkbox
      class="mr-3"
      :model-value="isAllSelected"
      :indeterminate="modelValue.length > 0 && !isAllSelected"
      @change="selectAll"
    >すべて</el-checkbox>
    <el-checkbox-group :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)">
      <el-checkbox v-for="tab in tabs" :key="tab.name" :value="tab.name" :label="tab.name"></el-checkbox>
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
    },
    emits: ['update:modelValue'],
    computed: {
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
</style>
