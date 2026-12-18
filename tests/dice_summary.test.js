// ダイス結果の集計のテスト
import { diceRolls, summarizeDice, successRate, diceSummaryText, skillName, skillNames } from '../src/classes/dice_summary';
import LogRow from '../src/classes/log_row';

const critical = { resultKey: 'critical', name: '決定的成功', class: 'success' };
const success = { resultKey: 'success', name: '成功', class: 'success' };
const failed = { resultKey: 'failed', name: '失敗', class: 'failed' };
const diceResults = [
  { key: 'critical', name: '決定的成功' },
  { key: 'famble', name: '致命的失敗' },
  { key: 'success', name: '成功' },
  { key: 'failed', name: '失敗' },
];

function createRows() {
  return [
    LogRow.fromObject({ key: 0, is_divider: true, name: '1', body: '1日目' }),
    LogRow.fromObject({ name: 'A', tab_name: 'main', body: 'a1', dice_type: critical }),
    LogRow.fromObject({ name: 'B', tab_name: 'メイン', body: 'b1', dice_type: failed }),
    LogRow.fromObject({ name: 'A', tab_name: 'main', body: 'a2', dice_type: failed }),
    LogRow.fromObject({ name: 'A', tab_name: 'main', body: '判定なし' }),
    LogRow.fromObject({ name: 'A', tab_name: 'other', body: 'a3', dice_type: success }),
    LogRow.fromObject({ name: 'C', tab_name: '雑談', body: 'c1', dice_type: success }),
  ];
}

describe('ダイス結果の集計', () => {
  it('対象のタブの、判定の付いたロールだけを取り出す（旧形式のタブ名も同じに扱う）', () => {
    const rolls = diceRolls(createRows(), ['メイン']);
    expect(rolls.map(x => [x.name, x.resultKey, x.isSuccess, x.body])).toEqual([
      ['A', 'critical', true, 'a1'],
      ['B', 'failed', false, 'b1'],
      ['A', 'failed', false, 'a2'],
    ]);
    expect(diceRolls(createRows(), ['メイン', '雑談']).length).toBe(5);
  });

  it('発言者ごとと合計を、結果の種類ごとに数える', () => {
    const summary = summarizeDice(diceRolls(createRows(), ['メイン', '雑談']), diceResults);
    expect(summary.speakers).toEqual([
      { name: 'A', counts: { critical: 1, famble: 0, success: 1, failed: 1 }, total: 3, success: 2 },
      { name: 'B', counts: { critical: 0, famble: 0, success: 0, failed: 1 }, total: 1, success: 0 },
      { name: 'C', counts: { critical: 0, famble: 0, success: 1, failed: 0 }, total: 1, success: 1 },
    ]);
    expect(summary.total).toEqual({ name: '合計', counts: { critical: 1, famble: 0, success: 2, failed: 2 }, total: 5, success: 3 });
  });

  it('成功率は、判定の付いたロールのうち class が success のものの割合（ロールが無ければ null）', () => {
    expect(successRate({ total: 3, success: 2 })).toBe(67);
    expect(successRate({ total: 0, success: 0 })).toBeNull();
  });

  it('集計をテキストにする', () => {
    const summary = summarizeDice(diceRolls(createRows(), ['メイン']), diceResults);
    expect(diceSummaryText(summary, diceResults, '【CoC】テスト', ['メイン'])).toBe([
      'ダイス結果：【CoC】テスト（メイン）',
      'A：決定的成功 1 / 致命的失敗 0 / 成功 0 / 失敗 1（2回・成功率 50%）',
      'B：決定的成功 0 / 致命的失敗 0 / 成功 0 / 失敗 1（1回・成功率 0%）',
      '合計：決定的成功 1 / 致命的失敗 0 / 成功 0 / 失敗 2（3回・成功率 33%）',
    ].join('\n'));
  });
});

describe('技能名の取り出し', () => {
  it('コマンドの後ろから、ダイスの式・結果の手前までを技能名にする（括弧は外す）', () => {
    expect(skillName('CCB&lt;=70 【目星】 (1D100&lt;=70) ＞ 12 ＞ スペシャル')).toBe('目星');
    expect(skillName('\n    sCCB&lt;=(13*5)-20 【EDU】 \n\n(1D100&lt;=45) ＞ 56 ＞ 失敗\n  ')).toBe('EDU');
    expect(skillName('CCB&lt;=12*5 APP×5 私服チェック (1D100&lt;=60) ＞ 84 ＞ 失敗')).toBe('APP×5 私服チェック');
    expect(skillName('x5 CCB&lt;=50 目星 #1 (1D100&lt;=50) ＞ 59 ＞ 失敗')).toBe('目星');
    expect(skillName('CCB&lt;=50<br>Cthulhu : (1D100&lt;=50) ＞ 2 ＞ 成功')).toBe('');
    expect(skillName('CCB&lt;=50 (1D100&lt;=50) ＞ 2 ＞ 成功')).toBe('');
  });

  it('重複を除き、出てきた順に並べる', () => {
    const rolls = ['CCB&lt;=70 【目星】 (1D100&lt;=70) ＞ 1', 'CCB&lt;=50 (1D100&lt;=50) ＞ 2', 'CCB&lt;=50 【聞き耳】 (1D100&lt;=50) ＞ 3', 'CCB&lt;=70 【目星】 (1D100&lt;=70) ＞ 4']
      .map(body => ({ body }));
    expect(skillNames(rolls)).toEqual(['目星', '聞き耳']);
  });
});
