<template>
  <!-- ログ全文の「条件で選ぶ」。条件に当てはまる行を数えて見せ、選ぶ行を LogEditor に渡す -->
  <el-dialog v-model="visible" title="条件で選ぶ" width="520px" append-to-body class="select-by-condition">
    <p class="select-by-condition__note">指定した条件をすべて満たす行を選びます。見出しと、出力しないタブの行は選びません。本文は、大文字・小文字を区別せず、空白・改行の続きは1つの空白として比べます。</p>
    <el-form label-width="100px" @submit.prevent>
      <el-form-item label="発言者">
        <el-select v-model="condition.names" multiple filterable clearable collapse-tags collapse-tags-tooltip placeholder="すべての発言者" style="width:100%">
          <el-option v-for="name in names" :key="name" :label="name" :value="name" />
        </el-select>
      </el-form-item>
      <el-form-item label="タブ">
        <el-select v-model="condition.tabs" multiple clearable collapse-tags collapse-tags-tooltip placeholder="すべてのタブ" style="width:100%">
          <el-option v-for="tab in tabs" :key="tab" :label="tab" :value="tab" />
        </el-select>
      </el-form-item>
      <el-form-item label="本文">
        <div class="select-by-condition__text">
          <el-radio-group v-model="condition.textMode" size="small">
            <el-radio-button value="partial">部分一致</el-radio-button>
            <el-radio-button value="exact">完全一致</el-radio-button>
            <el-radio-button value="blank">空白の行</el-radio-button>
          </el-radio-group>
          <el-input v-model="condition.text" clearable :disabled="condition.textMode == 'blank'" :placeholder="textPlaceholder" />
        </div>
      </el-form-item>
      <el-form-item label="行の種類">
        <el-radio-group v-model="condition.kind" size="small">
          <el-radio-button value="all">すべて</el-radio-button>
          <el-radio-button value="dice">ダイスの行</el-radio-button>
          <el-radio-button value="not_dice">ダイス以外</el-radio-button>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <template #footer>
      <div class="select-by-condition__footer">
        <span class="select-by-condition__count">{{ matched.length }}行が当てはまります</span>
        <span>
          <el-button @click="clearCondition">条件をクリア</el-button>
          <el-button :disabled="matched.length == 0" @click="select(true)">今の選択に足す</el-button>
          <el-button type="primary" :disabled="matched.length == 0" @click="select(false)">選ぶ</el-button>
        </span>
      </div>
    </template>
  </el-dialog>
</template>

<script>
  import { matchRows } from '../classes/row_condition';

  const emptyCondition = () => ({ names: [], tabs: [], text: '', textMode: 'partial', kind: 'all' });

  export default {
    name: "SelectByCondition",
    props: {
      // 選ぶ対象の行（出力するタブの行。見出しを含んでいてもよい）
      rows: {
        type: Array,
        default: () => []
      },
    },
    emits: ['select'],
    data() {
      return {
        visible: false,
        // 前に指定した条件は、開き直しても残す（少しずつ条件を変えて選び直せるように）
        condition: emptyCondition(),
      }
    },
    computed: {
      // 発言者・タブの選択肢（ログに出てくる順）
      names() {
        return [...new Set(this.rows.filter(row => !row.is_divider).map(row => row.name))];
      },
      tabs() {
        return [...new Set(this.rows.filter(row => !row.is_divider).map(row => row.replaced_tab_name))];
      },
      textPlaceholder() {
        return {
          partial: 'この文字を含む行',
          exact: '本文がこの文字だけの行（前後の空白・改行は無視）',
          blank: '本文が空か、空白・改行だけの行',
        }[this.condition.textMode];
      },
      matched() {
        // 開いていないときは数えない（ログ全文を変えるたびに数え直さないため）
        if (!this.visible) return [];
        return matchRows(this.rows, this.condition);
      },
    },
    methods: {
      open() {
        // ログが変わって無くなった発言者・タブは、条件から外す
        this.condition.names = this.condition.names.filter(name => this.names.includes(name));
        this.condition.tabs = this.condition.tabs.filter(tab => this.tabs.includes(tab));
        this.visible = true;
      },
      clearCondition() {
        this.condition = emptyCondition();
      },
      // 当てはまる行を選ぶ（isAdd なら今の選択に足す）
      select(isAdd) {
        this.$emit('select', this.matched, isAdd);
        this.visible = false;
      },
    },
  }
</script>

<style>
.select-by-condition__note {
  margin: 0 0 16px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
.select-by-condition__text {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}
.select-by-condition__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.select-by-condition__count {
  font-weight: bold;
  color: var(--el-color-primary);
}
</style>
