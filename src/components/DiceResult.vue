<template>
  <el-card shadow="never" class="mb-3" v-if="visible">
    <template #header>
      <div class="dice-result__header">
        <span>ダイス結果  <el-tooltip
          effect="dark"  placement="top-start">
          <template #content>判定の付いたダイスを、発言者ごと・結果ごとに数えます。<br/>表の数字を押すと、そのロールの一覧が表の下に出ます。<br/>発言者の名前を押すとその人のすべてのロール、列の見出しを押すと全員分のその結果が出ます。<br/>成功率は、判定の付いたロールのうち成功（決定的成功などを含む）の割合です。</template>
          <el-button icon="QuestionFilled" link type="primary"></el-button>
        </el-tooltip></span>
        <el-button size="small" :disabled="summary.speakers.length == 0" @click="copySummary">結果をコピー</el-button>
      </div>
    </template>
    <div class="dice-result__tabs">
      <small class="mr-3">対象のタブ</small>
      <el-checkbox
        class="mr-3"
        :model-value="isAllTabsSelected"
        :indeterminate="selectedDiceTabs.length > 0 && !isAllTabsSelected"
        @change="selectAllTabs"
      >すべて</el-checkbox>
      <el-checkbox-group v-model="selectedDiceTabs">
        <el-checkbox v-for="tab in ccfoliaLog.tabs" :key="tab.name" :value="tab.name" :label="tab.name"></el-checkbox>
      </el-checkbox-group>
    </div>
    <div v-if="summary.speakers.length == 0" class="small text-muted my-2">対象のタブに、判定の付いたダイスはありません。</div>
    <template v-else>
      <div class="dice-result__table-wrap">
        <table class="dice-result__table">
          <thead>
            <tr>
              <th></th>
              <th v-for="r in system.diceResults" :key="r.key" :class="emphasisClass(r.key)">
                <button type="button" :class="cellClass(null, r.key)" @click="select(null, r.key)">{{ r.name }}</button>
              </th>
              <th>合計</th>
              <th>成功率</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in summary.speakers" :key="s.name">
              <th class="dice-result__name">
                <button type="button" :class="cellClass(s.name, null)" @click="select(s.name, null)">{{ s.name }}</button>
              </th>
              <td v-for="r in system.diceResults" :key="r.key" :class="emphasisClass(r.key)">
                <button type="button" :class="cellClass(s.name, r.key, s.counts[r.key])" :disabled="s.counts[r.key] == 0" @click="select(s.name, r.key)">{{ s.counts[r.key] }}</button>
              </td>
              <td><button type="button" :class="cellClass(s.name, null)" @click="select(s.name, null)">{{ s.total }}</button></td>
              <td class="dice-result__rate">{{ rateText(s) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <th>合計</th>
              <td v-for="r in system.diceResults" :key="r.key" :class="emphasisClass(r.key)">
                <button type="button" :class="cellClass(null, r.key, summary.total.counts[r.key])" :disabled="summary.total.counts[r.key] == 0" @click="select(null, r.key)">{{ summary.total.counts[r.key] }}</button>
              </td>
              <td><button type="button" :class="cellClass(null, null)" @click="select(null, null)">{{ summary.total.total }}</button></td>
              <td class="dice-result__rate">{{ rateText(summary.total) }}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div class="mt-3 mb-1 dice-result__list-header">
        <span class="small">{{ selectedTitle }}（{{ selectedRolls.length }}回）</span>
        <el-tooltip placement="top-start">
          <template #content>この一覧のロールから技能名だけを取り出し、重複を除いて「、」でつないでコピーします。<br/>{{ selectedSkills.length > 0 ? selectedSkills.join('、') : '技能名の書かれたロールがありません' }}</template>
          <el-button size="small" class="ml-2" :disabled="selectedSkills.length == 0" @click="copySkills">技能をコピー（{{ selectedSkills.length }}件）</el-button>
        </el-tooltip>
      </div>
      <div v-for="(roll, index) in selectedRolls" :key="index" :style="`color:${roll.row.color}`">
        [{{ roll.row.tab_name }}] {{ roll.name }}： <span v-html="roll.body" />
      </div>
    </template>
  </el-card>
</template>

<script>
  // テンプレート外で使う Element Plus の API は自動で読み込まれないため、CSS と一緒に読み込む
  import { ElMessage } from 'element-plus';
  import 'element-plus/es/components/message/style/css';
  import CcfoliaLog from '../classes/ccfolia_log';
  import { diceRolls, summarizeDice, successRate, diceSummaryText, skillNames } from '../classes/dice_summary';

  // 目立たせる結果の列（決定的成功・クリティカルなどは青、ファンブルは赤）
  const EMPHASIS = {
    critical: 'is-good',
    special: 'is-good',
    miracle: 'is-good',
    catastrophe: 'is-good',
    famble: 'is-bad',
  };

  export default {
    name: "DiceResult",
    props: {
      visible: {
        type: Boolean,
        default: false
      },
      system: {
        type: Object,
        default: () => ({})
      },
      ccfoliaLog: {
        type: CcfoliaLog,
        default: CcfoliaLog.fromObject()
      },
    },
    data() {
      return {
        selectedDiceTabs: ['メイン'],
        // 一覧に出すロール（null はすべて）
        selected: { name: null, resultKey: null },
      }
    },
    computed: {
      diceResults() {
        return this.system.diceResults ?? [];
      },
      // 対象のタブをすべて選んでいるか
      isAllTabsSelected() {
        const tabs = this.ccfoliaLog.tabs;
        return tabs.length > 0 && tabs.every(tab => this.selectedDiceTabs.includes(tab.name));
      },
      rolls() {
        return diceRolls(this.ccfoliaLog.rows, this.selectedDiceTabs);
      },
      summary() {
        return summarizeDice(this.rolls, this.diceResults);
      },
      selectedRolls() {
        const { name, resultKey } = this.selected;
        return this.rolls.filter(x => (name === null || x.name === name) && (resultKey === null || x.resultKey === resultKey));
      },
      // 一覧のロールの技能名（重複なし）
      selectedSkills() {
        return skillNames(this.selectedRolls);
      },
      selectedTitle() {
        const { name, resultKey } = this.selected;
        const result = this.diceResults.find(r => r.key === resultKey)?.name ?? 'すべてのロール';
        return `${name ?? '全員'}の${result}`;
      },
    },
    watch: {
      system: {
        handler() {
          this.selected = { name: null, resultKey: this.diceResults[0]?.key ?? null };
        },
        immediate: true,
      },
    },
    methods: {
      // 「すべて」で対象のタブをまとめて選ぶ・外す
      selectAllTabs(checked) {
        this.selectedDiceTabs = checked ? this.ccfoliaLog.tabs.map(tab => tab.name) : [];
      },
      select(name, resultKey) {
        this.selected = { name, resultKey };
      },
      emphasisClass(resultKey) {
        return EMPHASIS[resultKey] ?? '';
      },
      // 表のボタンのクラス（選んでいるマスと、0 回のマス）
      cellClass(name, resultKey, count = null) {
        return {
          'dice-result__cell': true,
          'is-selected': this.selected.name === name && this.selected.resultKey === resultKey,
          'is-zero': count === 0,
        };
      },
      rateText(summary) {
        const rate = successRate(summary);
        return rate === null ? '—' : `${rate}%`;
      },
      // 集計をテキストでクリップボードにコピーする
      copySummary() {
        const text = diceSummaryText(this.summary, this.diceResults, this.ccfoliaLog.title, this.selectedDiceTabs);
        this.copyText(text, 'ダイス結果をコピーしました');
      },
      // 一覧の技能名を「、」でつないでコピーする
      copySkills() {
        this.copyText(this.selectedSkills.join('、'), `技能をコピーしました（${this.selectedSkills.length}件）`);
      },
      async copyText(text, message) {
        try {
          await navigator.clipboard.writeText(text);
          ElMessage({ type: 'success', message, duration: 1500, grouping: true });
        } catch (e) {
          console.error(e);
          ElMessage({ type: 'error', message: 'コピーできませんでした' });
        }
      },
    },
  }
</script>

<style>
.dice-result__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.dice-result__rate {
  padding: 6px 10px !important;
  color: #606266;
}
.dice-result__list-header {
  display: flex;
  align-items: center;
}
.dice-result__tabs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}
.dice-result__table-wrap {
  overflow-x: auto;
}
.dice-result__table {
  border-collapse: collapse;
  font-size: 13px;
}
.dice-result__table th,
.dice-result__table td {
  padding: 0;
  text-align: center;
  border-bottom: 1px solid #ebeef5;
  white-space: nowrap;
}
.dice-result__table thead th {
  font-weight: normal;
  color: #909399;
}
.dice-result__table tfoot th,
.dice-result__table tfoot td {
  border-top: 2px solid #dcdfe6;
  border-bottom: none;
}
.dice-result__table th.dice-result__name,
.dice-result__table tfoot th {
  text-align: left;
  font-weight: normal;
}
.dice-result__cell {
  width: 100%;
  min-width: 56px;
  padding: 6px 10px;
  font: inherit;
  color: inherit;
  text-align: inherit;
  background: none;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}
.dice-result__cell:hover:not(:disabled) {
  background-color: #ecf5ff;
}
.dice-result__cell.is-selected {
  color: #fff;
  background-color: #409eff;
}
.dice-result__cell.is-zero {
  color: #c0c4cc;
  cursor: default;
}
.dice-result__table .is-good {
  color: #409eff;
}
.dice-result__table .is-bad {
  color: #f56c6c;
}
.dice-result__table tbody .is-good,
.dice-result__table tfoot .is-good {
  background-color: #f4f9ff;
}
.dice-result__table tbody .is-bad,
.dice-result__table tfoot .is-bad {
  background-color: #fef6f6;
}
</style>
