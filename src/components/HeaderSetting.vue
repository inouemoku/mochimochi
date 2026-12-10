<template>
  <el-card shadow="never" class="mb-3">
    <template #header>
      <div class="clearfix">
        <span>ヘッダー設定  <el-tooltip
          effect="dark"  placement="top-start">
          <template #content>ヘッダー色とタイトルの設定ができます。<br/>色は左と真ん中が背景色、右が文字色です。</template>
          <el-button icon="QuestionFilled" link type="primary"></el-button>
        </el-tooltip></span>
      </div>
    </template>
    <el-color-picker
      v-model="headerColor1"
      :predefine="predefineColors">
    </el-color-picker>
    <el-color-picker
      v-model="headerColor2"
      :predefine="predefineColors">
    </el-color-picker>
    <el-color-picker
      v-model="linkColor"
      :predefine="predefineColors">
    </el-color-picker>
    <el-input v-model="title" class="mb-2"></el-input>
    <div class="mb-3" :style="`background:linear-gradient(${headerColor1},${headerColor2});color:${linkColor}`">
      <div class="p-2">{{title}}</div>
      <div class="p-2"><span v-for="dividerRow in dividerRows" :key="dividerRow.name">{{dividerRow.name}} </span></div>
    </div>
    <div class="inline-row">
      <el-color-picker
        class="mr-2"
        v-model="dividerColor"
        :predefine="predefineColors">
      </el-color-picker>
      <div class="small">見出し文字色</div>
    </div>
  </el-card>
</template>

<script>
  import common from "../mixins/common.js"

  export default {
    name: "DiceResult",
    mixins: [common],
    props: {
      initialHeaderColor1: {
        type: String,
        default: ""
      },
      initialHeaderColor2: {
        type: String,
        default: ""
      },
      initialLinkColor: {
        type: String,
        default: ""
      },
      initialDividerColor: {
        type: String,
        default: ""
      },
      dividerRows: {
        type: Array,
        default: () => []
      }
    },
    emits: ['changeHeaderColor1', 'changeHeaderColor2', 'changeLinkColor', 'changeDividerColor', 'changeTitle'],
    data() {
      return {
        headerColor1: this.initialHeaderColor1,
        headerColor2: this.initialHeaderColor2,
        linkColor: this.initialLinkColor,
        dividerColor: this.initialDividerColor,
        title: '',
      }
    },
    methods: {
      reset(val) {
        this.title = val.title;
        this.headerColor1 = val.header_color1;
        this.headerColor2 = val.header_color2;
        this.linkColor = val.link_color;
        this.dividerColor = val.divider_color;
      },
    },
    watch: {
      headerColor1(val) {
        this.$emit('changeHeaderColor1', val);
      },
      headerColor2(val) {
        this.$emit('changeHeaderColor2', val);
      },
      linkColor(val) {
        this.$emit('changeLinkColor', val);
      },
      dividerColor(val) {
        this.$emit('changeDividerColor', val);
      },
      title(val) {
        this.$emit('changeTitle', val);
      }
    }
  }
</script>
<style>
.inline-row {
  display: flex;
  align-items: center;
}
</style>