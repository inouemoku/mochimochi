<template>
  <div class="setting-pane">
    <div class="setting-pane__help">ダイスのロールを、発言者ごと・結果ごとに数えます。<el-tooltip
          effect="dark"  placement="top-start" popper-class="setting-help-tooltip">
          <template #content><ul class="setting-help-list"><li>ダイスのロールを、発言者ごと・結果ごとに数えます。成功・失敗の判定が付かないロール（1D100 など）は「その他」に数えます。</li><li>表の数字を押すと、そのロールの一覧が表の下に出ます。</li><li>発言者の名前を押すとその人のすべてのロール、列の見出しを押すと全員分のその結果が出ます。</li><li>成功率は、判定の付いたロールのうち成功（決定的成功などを含む）の割合です。「その他」のロールは含めません。</li><li>一覧の行の先頭のアイコンを押すと、ログ全文のその行へ移動します。</li></ul></template>
          <el-button icon="QuestionFilled" link type="primary"></el-button>
        </el-tooltip>
    </div>
    <div class="setting-section">
      <div class="setting-section__label">対象のタブ</div>
      <div class="setting-section__body">
        <tab-checkbox-group v-model="selectedDiceTabs" :tabs="ccfoliaLog.tabs" :counts="rollCountsByTab" />
      </div>
    </div>
    <div v-if="summary.speakers.length == 0" class="small text-muted">対象のタブに、ダイスのロールはありません。</div>
    <template v-else>
      <!-- 集計の表 -->
      <section class="dice-result__block">
        <div class="dice-result__block-header">
          <span class="dice-result__block-title">集計</span>
          <el-button size="small" @click="copySummary">結果をコピー</el-button>
        </div>
        <div class="dice-result__table-wrap">
          <table :class="['dice-result__table', { 'is-compact': !hasJudge }]">
            <thead>
              <tr>
                <th class="dice-result__name-col">発言者</th>
                <th v-for="r in diceResults" :key="r.key" :class="emphasisClass(r.key)">
                  <button type="button" :class="cellClass(null, r.key)" @click="select(null, r.key)">{{ r.name }}</button>
                </th>
                <th>合計</th>
                <th v-if="hasJudge" class="dice-result__rate-col">成功率</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in summary.speakers" :key="s.name">
                <th class="dice-result__name-col">
                  <button type="button" :class="cellClass(s.name, null)" @click="select(s.name, null)">
                    <span class="dice-result__dot" :style="{ backgroundColor: speakerColors[s.name] }"></span>{{ s.name }}
                  </button>
                </th>
                <td v-for="r in diceResults" :key="r.key" :class="emphasisClass(r.key)">
                  <button type="button" :class="cellClass(s.name, r.key, s.counts[r.key])" :disabled="s.counts[r.key] == 0" @click="select(s.name, r.key)">{{ s.counts[r.key] }}</button>
                </td>
                <td class="dice-result__total"><button type="button" :class="cellClass(s.name, null)" @click="select(s.name, null)">{{ s.total }}</button></td>
                <td v-if="hasJudge" class="dice-result__rate-col"><span class="dice-result__rate"><span class="dice-result__rate-bar"><span :style="{ width: `${successRate(s) ?? 0}%` }"></span></span>{{ rateText(s) }}</span></td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <th class="dice-result__name-col">
                  <button type="button" :class="cellClass(null, null)" @click="select(null, null)">合計</button>
                </th>
                <td v-for="r in diceResults" :key="r.key" :class="emphasisClass(r.key)">
                  <button type="button" :class="cellClass(null, r.key, summary.total.counts[r.key])" :disabled="summary.total.counts[r.key] == 0" @click="select(null, r.key)">{{ summary.total.counts[r.key] }}</button>
                </td>
                <td class="dice-result__total"><button type="button" :class="cellClass(null, null)" @click="select(null, null)">{{ summary.total.total }}</button></td>
                <td v-if="hasJudge" class="dice-result__rate-col"><span class="dice-result__rate"><span class="dice-result__rate-bar"><span :style="{ width: `${successRate(summary.total) ?? 0}%` }"></span></span>{{ rateText(summary.total) }}</span></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
      <!-- 表で選んだロールの一覧 -->
      <section class="dice-result__block">
        <div class="dice-result__block-header">
          <span class="dice-result__block-title">{{ selectedTitle }}<span class="dice-result__count">{{ selectedRolls.length }}回</span></span>
          <span class="dice-result__block-actions">
            <el-tooltip placement="top-end">
              <template #content>この一覧のロールから技能名だけを取り出し、重複を除いて「、」でつないでコピーします。<br/>{{ selectedSkills.length > 0 ? selectedSkills.join('、') : '技能名の書かれたロールがありません' }}</template>
              <el-button size="small" :disabled="selectedSkills.length == 0" @click="copySkills">技能をコピー（{{ selectedSkills.length }}件）</el-button>
            </el-tooltip>
            <el-tooltip placement="top-end">
              <template #content>この一覧を、1 回のロールを 1 行の「[タブ名] 名前：本文」にしてコピーします。</template>
              <el-button size="small" :disabled="selectedRolls.length == 0" @click="copyRolls">ロールをコピー</el-button>
            </el-tooltip>
          </span>
        </div>
        <!-- 1 回のロールを 1 行で、発言者の色で出す。先頭のボタンでログ全文のその行へ移る（文字は選んでコピーできる）。
             ロールの数だけ並ぶため、Element Plus のコンポーネントは使わず、アイコン（Aim）の SVG を直接書く -->
        <ul v-if="selectedRolls.length > 0" class="dice-result__rolls" aria-label="ロールの一覧">
          <li v-for="(roll, index) in selectedRolls" :key="index" class="dice-result__roll" :style="{ color: roll.row.color }">
            <button type="button" class="dice-result__jump" title="ログ全文でこの行を見る" aria-label="ログ全文でこの行を見る" @click="$emit('jump', roll.row)">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" aria-hidden="true"><path fill="currentColor" d="M512 896a384 384 0 1 0 0-768 384 384 0 0 0 0 768m0 64a448 448 0 1 1 0-896 448 448 0 0 1 0 896"/><path fill="currentColor" d="M512 96a32 32 0 0 1 32 32v192a32 32 0 0 1-64 0V128a32 32 0 0 1 32-32m0 576a32 32 0 0 1 32 32v192a32 32 0 1 1-64 0V704a32 32 0 0 1 32-32M96 512a32 32 0 0 1 32-32h192a32 32 0 0 1 0 64H128a32 32 0 0 1-32-32m576 0a32 32 0 0 1 32-32h192a32 32 0 1 1 0 64H704a32 32 0 0 1-32-32"/></svg>
            </button>
            <span class="log-row__tab dice-result__tab">{{ roll.row.tab_name }}</span>
            <span class="dice-result__roll-text"><span class="dice-result__roll-name">{{ roll.name }}：</span>{{ selectedRollBodies[index] }}</span>
          </li>
        </ul>
        <div v-else class="dice-result__empty">この組み合わせのロールはありません。</div>
      </section>
    </template>
  </div>
</template>

<script>
  // テンプレート外で使う Element Plus の API は自動で読み込まれないため、CSS と一緒に読み込む
  import { ElMessage } from 'element-plus';
  import 'element-plus/es/components/message/style/css';
  import CcfoliaLog from '../classes/ccfolia_log';
  import TabCheckboxGroup from './TabCheckboxGroup.vue';
  import { diceRolls, summarizeDice, successRate, diceSummaryText, skillNames, rollText, rollBodyText, resultColumns } from '../classes/dice_summary';

  // 結果の列の色（成功の側は青、失敗の側は赤。決定的成功などと、ふつうの成功・失敗は見出しの印で分ける）
  const EMPHASIS = {
    critical: 'is-good',
    special: 'is-good',
    miracle: 'is-good',
    catastrophe: 'is-good',
    famble: 'is-bad',
    success: 'is-success',
    double: 'is-success',
    triple: 'is-success',
    failed: 'is-failed',
  };

  export default {
    name: "DiceResult",
    components: { TabCheckboxGroup },
    // jump: 一覧の行を押した（ログ全文のその行へ移る）
    emits: ['jump'],
    props: {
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
      // 表の列（システムの結果の種類と「その他」）
      diceResults() {
        return resultColumns(this.system.diceResults);
      },
      // 成功・失敗の判定があるシステムか（「その他」のシステムは判定が無いため、成功率を出さない）
      hasJudge() {
        return (this.system.diceResults ?? []).length > 0;
      },
      rolls() {
        return diceRolls(this.ccfoliaLog.rows, this.selectedDiceTabs);
      },
      // タブごとのロールの回数（対象のタブを選ぶときの目安に出す）
      rollCountsByTab() {
        const counts = {};
        diceRolls(this.ccfoliaLog.rows, this.ccfoliaLog.tabs.map(tab => tab.name))
          .forEach((roll) => { counts[roll.row.replaced_tab_name] = (counts[roll.row.replaced_tab_name] ?? 0) + 1; });
        return counts;
      },
      summary() {
        return summarizeDice(this.rolls, this.diceResults);
      },
      selectedRolls() {
        const { name, resultKey } = this.selected;
        return this.rolls.filter(x => (name === null || x.name === name) && (resultKey === null || x.resultKey === resultKey));
      },
      // 一覧のロールの本文を 1 回ずつ 1 行の文字にしたもの
      selectedRollBodies() {
        return this.selectedRolls.map(rollBodyText);
      },
      // 発言者の色（表の名前の前の点に使う。その人の最初のロールの行の色）
      speakerColors() {
        const colors = {};
        this.rolls.forEach((roll) => { colors[roll.name] ??= roll.row.color; });
        return colors;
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
          // 最初の列（決定的成功など）を選ぶ。判定の無いシステムはすべてのロール
          this.selected = { name: null, resultKey: this.hasJudge ? this.diceResults[0].key : null };
        },
        immediate: true,
      },
    },
    methods: {
      successRate,
      select(name, resultKey) {
        this.selected = { name, resultKey };
      },
      emphasisClass(resultKey) {
        return EMPHASIS[resultKey] ? ['has-tone', EMPHASIS[resultKey]] : '';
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
      // 一覧のロールをコピーする
      copyRolls() {
        this.copyText(this.selectedRolls.map(rollText).join('\n'), `ロールをコピーしました（${this.selectedRolls.length}回）`);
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
/* 集計とロールの一覧のまとまり。見出しの帯の右にコピーのボタンを置く */
/* 集計と一覧のまとまり。見出しは設定のタブの「出力」「見た目」と同じ書き方にし、中身だけを薄い枠で囲む */
.dice-result__block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dice-result__block-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
}
/* 見出しの右に、ボタンまで線を引く */
.dice-result__block-title {
  display: flex;
  /* 狭い画面では見出しを折り返さず、ボタンを次の行に送る */
  flex: 1 1 auto;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  white-space: nowrap;
  font-weight: 700;
  color: var(--mochi-ink);
}
.dice-result__block-title::after {
  content: '';
  flex: 1;
  min-width: 16px;
  border-top: 1px solid var(--el-border-color-lighter);
}
.dice-result__table-wrap,
.dice-result__rolls,
.dice-result__empty {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
}
.dice-result__count {
  font-size: 12px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
}
.dice-result__block-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.dice-result__block-actions .el-button + .el-button {
  margin-left: 0;
}
.dice-result__empty {
  padding: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

/* 集計の表 */
.dice-result__table-wrap {
  overflow-x: auto;
}
.dice-result__table {
  width: 100%;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  border-collapse: collapse;
}
/* 判定の無いシステムは列が少ないため、幅いっぱいに広げない */
.dice-result__table.is-compact {
  width: auto;
  min-width: 320px;
}
.dice-result__table th,
.dice-result__table td {
  padding: 2px 4px;
  text-align: center;
  white-space: nowrap;
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.dice-result__table thead th {
  font-size: 12px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
}
.dice-result__table tbody tr:hover {
  background-color: var(--el-fill-color-lighter);
}
.dice-result__table tfoot th,
.dice-result__table tfoot td {
  font-weight: 700;
  background-color: var(--el-fill-color-lighter);
  border-bottom: none;
}
.dice-result__table .dice-result__name-col {
  padding-left: 8px;
  text-align: left;
}
.dice-result__table tbody th {
  font-weight: 400;
}
.dice-result__total {
  font-weight: 700;
}
/* 名前の前の、発言者の色の点 */
.dice-result__dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 6px;
  vertical-align: 1px;
  border-radius: 50%;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.12);
}
/* 表のマス（押すとそのロールの一覧を出す） */
.dice-result__cell {
  width: 100%;
  min-width: 52px;
  padding: 5px 8px;
  font: inherit;
  color: inherit;
  text-align: inherit;
  background: none;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}
.dice-result__cell:hover:not(:disabled) {
  background-color: var(--el-color-primary-light-9);
}
.dice-result__cell.is-zero {
  color: var(--el-text-color-placeholder);
  font-weight: 400;
  cursor: default;
}
/* 選んだマスは、淡い背景と枠線で示す（列の色に合わせる） */
.dice-result__cell.is-selected {
  --dice-tone: var(--el-color-primary);
  color: var(--dice-tone);
  font-weight: 700;
  background-color: color-mix(in srgb, var(--dice-tone) 10%, #fff);
  box-shadow: inset 0 0 0 1.5px var(--dice-tone);
}
/* 良い結果（決定的成功など）は青、悪い結果は赤にする。画面の主色（緑）とは分け、ダイスの結果だと分かるようにする。
   列は塗らず、見出しに色の印（決定的成功などは点、成功・失敗は輪）を付け、0 回でない数字に色を付ける */
.dice-result__table .is-good {
  --dice-tone: #409eff;
}
.dice-result__table .is-bad {
  --dice-tone: var(--el-color-danger);
}
.dice-result__table .is-success {
  --dice-tone: #409eff;
}
.dice-result__table .is-failed {
  --dice-tone: var(--el-color-danger);
}
.dice-result__table .has-tone .dice-result__cell:not(.is-zero) {
  color: var(--dice-tone);
}
.dice-result__table thead .has-tone .dice-result__cell::before {
  content: '';
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-right: 5px;
  vertical-align: 2px;
  background-color: var(--dice-tone);
  border-radius: 50%;
}
.dice-result__table thead :is(.is-success, .is-failed) .dice-result__cell::before {
  background-color: transparent;
  box-shadow: inset 0 0 0 1.5px var(--dice-tone);
}
.dice-result__table .has-tone .dice-result__cell.is-selected {
  --dice-tone: inherit;
}
/* 成功率は、数字に細い棒を添える */
.dice-result__rate-col {
  width: 1%;
  padding-right: 12px !important;
}
.dice-result__rate {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 96px;
  font-weight: 400;
  color: var(--el-text-color-regular);
}
.dice-result__rate-bar {
  flex: 1;
  height: 4px;
  overflow: hidden;
  background-color: var(--el-fill-color-dark);
  border-radius: 2px;
}
.dice-result__rate-bar > span {
  display: block;
  height: 100%;
  background-color: var(--el-color-primary-light-3);
  border-radius: 2px;
}

/* ロールの一覧は小さめの文字にし、12 行を超えたら一覧の中でスクロールする */
.dice-result__rolls {
  max-height: calc(12 * 12px * 1.9 + 8px);
  margin: 0;
  padding: 4px 0;
  overflow-y: auto;
  font-size: 12px;
  line-height: 1.9;
  list-style: none;
}
/* 先頭のボタンとタブ名の分だけ、折り返した行を字下げする */
.dice-result__roll {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 0 12px 0 6px;
  overflow-wrap: anywhere;
}
.dice-result__roll:hover {
  background-color: var(--el-fill-color-lighter);
}
.dice-result__tab {
  margin-top: 2px;
  font-size: 10px;
  line-height: 16px;
}
.dice-result__roll-name {
  font-weight: 700;
}
.dice-result__jump {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 22px;
  padding: 0;
  color: var(--el-text-color-secondary);
  background: none;
  border: none;
  border-radius: 3px;
  cursor: pointer;
}
.dice-result__jump svg {
  width: 12px;
  height: 12px;
}
.dice-result__jump:hover,
.dice-result__jump:focus-visible {
  color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
}
.dice-result__jump:focus-visible {
  outline: 2px solid var(--el-color-primary);
  outline-offset: -2px;
}
</style>
