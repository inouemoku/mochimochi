<template>
  <!-- 色の選択。選んでいる途中の色もすぐ反映し（プレビューで確かめられる）、
       「OK」で確定、「キャンセル」・外のクリック・Esc で開く前の色に戻す -->
  <el-popover
    v-model:visible="visible"
    trigger="click"
    placement="bottom-start"
    :width="264"
    popper-class="color-field__popper mochi-color-popper"
  >
    <template #reference>
      <button type="button" :class="['color-field', `color-field--${size}`]" :aria-label="label" :title="label">
        <span class="color-field__color" :style="{ backgroundColor: modelValue || 'transparent' }"></span>
      </button>
    </template>
    <!-- 色コードの入力欄は Enter を押すまで色を変えないため、入力のたびに色コードとして読めるか調べて反映する -->
    <div @input="handleInput">
      <!-- 何の色かと、元の色（押すと戻す）・今の色の見本 -->
      <div class="mochi-color-head">
        <span class="mochi-color-head__title">{{ label }}</span>
        <span class="mochi-color-compare">
          <button type="button" class="mochi-color-compare__before" :style="{ backgroundColor: originalColor }" title="元の色に戻す" aria-label="元の色に戻す" @click="draft = originalColor"></button>
          <span :style="{ backgroundColor: draft }" title="選んでいる色"></span>
        </span>
      </div>
      <el-color-picker-panel v-if="visible" v-model="draft" :predefine="predefineColors" :border="false" />
      <div class="mochi-color-actions">
        <el-button size="small" @click="cancel">キャンセル</el-button>
        <el-button size="small" type="primary" @click="confirm">OK</el-button>
      </div>
    </div>
  </el-popover>
</template>

<script>
  import common from "../mixins/common";
  import { normalizeColorCode } from '../classes/color_code';

  export default {
    name: "ColorField",
    mixins: [common],
    props: {
      modelValue: {
        type: String,
        default: ''
      },
      // ボタンの大きさ（small: 24px、default: 32px）
      size: {
        type: String,
        default: 'small'
      },
      // 読み上げ・ツールチップに使う名前（「背景（上）」など）
      label: {
        type: String,
        default: '色を選ぶ'
      },
    },
    // open: 開いた / update:modelValue: 選んでいる途中の色・キャンセルで戻した色 /
    // change: OK で確定した / cancel: 確定せずに閉じた
    emits: ['open', 'update:modelValue', 'change', 'cancel'],
    data() {
      return {
        visible: false,
        // 色選択パネルで選んでいる色
        draft: '',
        // 開く前の色（元の色の見本に出す）
        originalColor: '',
      }
    },
    created() {
      // 開く前の色、いま反映している色、OK を押したか（画面に出さないため data に入れない）
      this.original = null;
      this.current = null;
      this.confirmed = false;
      this.active = false;
      // 見本の色を押すとフォーカスが外れるため、キー操作は開いている間だけページ全体で受ける。
      // Esc で閉じる。元に戻す・やり直す（Ctrl+Z など。window で受けているためこちらが先に動く）の前にも、
      // 選んでいる途中の色を戻して閉じる（戻さないと、元に戻したあとで閉じたときに上書きしてしまう）
      this.handleKeydown = (event) => {
        const key = event.key.toLowerCase();
        if (event.key === 'Escape' || ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y'))) this.cancel();
      };
    },
    beforeUnmount() {
      document.removeEventListener('keydown', this.handleKeydown);
    },
    watch: {
      visible(val) {
        if (val) this.start();
        else this.finish();
      },
      draft(val) {
        if (this.visible) this.preview(val);
      },
    },
    methods: {
      start() {
        this.original = this.modelValue;
        this.current = this.modelValue;
        this.confirmed = false;
        this.draft = this.modelValue;
        this.originalColor = this.modelValue;
        this.active = true;
        document.addEventListener('keydown', this.handleKeydown);
        this.$emit('open');
      },
      // 色コードとして読めれば、確定する前でも反映する
      preview(value) {
        const color = normalizeColorCode(value);
        if (!color || color === normalizeColorCode(this.current)) return;
        this.current = color;
        this.$emit('update:modelValue', color);
      },
      handleInput(event) {
        if (event.target instanceof HTMLInputElement) this.preview(event.target.value);
      },
      confirm() {
        this.confirmed = true;
        this.$emit('change', this.current);
        this.finish();
        this.visible = false;
      },
      cancel() {
        this.finish();
        this.visible = false;
      },
      // 閉じる。OK を押さずに閉じたら、開く前の色に戻す（その場で戻すため、visible の監視を待たない）
      finish() {
        if (!this.active) return;
        this.active = false;
        document.removeEventListener('keydown', this.handleKeydown);
        if (this.confirmed) return;
        if (this.current !== this.original) this.$emit('update:modelValue', this.original);
        this.current = this.original;
        this.$emit('cancel');
      },
    },
  }
</script>

<style>
/* Element Plus の色選択のボタンと同じ見た目にする */
.color-field {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  padding: 3px;
  background-color: #fff;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
  cursor: pointer;
}
.color-field:hover {
  border-color: var(--el-border-color-darker);
}
.color-field--small {
  width: 24px;
  height: 24px;
}
.color-field--default {
  width: 32px;
  height: 32px;
}
.color-field__color {
  display: block;
  width: 100%;
  height: 100%;
  border: 1px solid var(--el-text-color-secondary);
  border-radius: 2px;
}
</style>
