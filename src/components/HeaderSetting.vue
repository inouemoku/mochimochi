<template>
  <div class="setting-pane">
    <!-- 色の選択を上に横並びにし、その下に出力されるヘッダーの見本を置く（狭い画面では色の行が折り返す）。
         タイトルは見本の中で書き換える -->
    <div class="setting-section">
      <div class="setting-section__label">ヘッダー</div>
      <div class="setting-section__body">
        <div class="header-setting__colors">
          <label class="header-setting__color">背景（上）
            <color-field v-model="headerColor1" label="ヘッダーの背景（上）" />
          </label>
          <label class="header-setting__color">背景（下）
            <color-field v-model="headerColor2" label="ヘッダーの背景（下）" />
          </label>
          <label class="header-setting__color">文字
            <color-field v-model="linkColor" label="ヘッダーの文字" />
          </label>
        </div>
        <div class="header-preview" :style="{ background: `linear-gradient(${headerColor1},${headerColor2})`, color: linkColor }">
          <input v-model="title" class="header-preview__title" placeholder="タイトルを入力" title="クリックしてタイトルを書き換える" />
          <div class="header-preview__menu">
            <!-- 押すとログ全文のその見出しへ移る。状態を持たないため、位置を key にしてよい（見出しの key は重複することがある） -->
            <button
              v-for="(dividerRow, index) in dividerRows"
              :key="index"
              type="button"
              class="header-preview__link"
              :title="`ログ全文の「${dividerRow.body}」へ移動`"
              @click="$emit('jump', dividerRow)"
            >{{ dividerRow.name }}</button>
            <span v-if="dividerRows.length == 0" class="header-preview__empty">（ログ全文で見出しを追加すると、ここにリンクが並びます）</span>
          </div>
        </div>
      </div>
    </div>
    <!-- 本文の見出し（「1日目」など）の文字色 -->
    <div class="setting-section">
      <div class="setting-section__label">本文の見出し</div>
      <div class="setting-section__body inline-row">
        <color-field v-model="dividerColor" label="本文の見出しの文字" />
      </div>
    </div>
  </div>
</template>

<script>
  import ColorField from './ColorField.vue';
  import common from "../mixins/common.js"

  export default {
    name: "HeaderSetting",
    components: { ColorField },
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
    // jump: 見本のリンクを押した（ログ全文のその見出しへ移る）
    emits: ['changeHeaderColor1', 'changeHeaderColor2', 'changeLinkColor', 'changeDividerColor', 'changeTitle', 'jump'],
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
.header-preview {
  padding: 10px;
}
/* 見本の中のタイトルの入力欄。普段は文字だけに見せ、触れたときに枠を出す */
.header-preview__title {
  width: 100%;
  padding: 2px 4px;
  font-size: 18px;
  color: inherit;
  background: transparent;
  border: 1px dashed transparent;
  border-radius: 4px;
  outline: none;
}
.header-preview__title:hover,
.header-preview__title:focus {
  border-color: currentColor;
}
.header-preview__title::placeholder {
  color: inherit;
  opacity: 0.6;
}
.header-preview__menu {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  padding: 4px 14px 0;
  font-size: 14px;
}
.header-preview__link {
  padding: 0;
  font: inherit;
  color: inherit;
  background: none;
  border: none;
  cursor: pointer;
}
.header-preview__link:hover,
.header-preview__link:focus-visible {
  text-decoration: underline;
}
.header-preview__empty {
  opacity: 0.6;
  font-size: 12px;
}
/* 色の選択は見本の上に横並びにする（狭い画面では折り返す） */
.header-setting__colors {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 16px;
  /* 左の見出し（行の高さ 32px）と高さをそろえる */
  min-height: 32px;
  margin-bottom: 8px;
}
.header-setting__color {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0;
  font-size: 12px;
  color: var(--el-text-color-regular);
  white-space: nowrap;
}
</style>
