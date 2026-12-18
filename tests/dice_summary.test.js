// ダイス結果の集計のテスト
import { diceRolls, summarizeDice, successRate, diceSummaryText, skillName, skillNames, rollsText, rollText, resultColumns, OTHER_RESULT } from '../src/classes/dice_summary';
import LogRow from '../src/classes/log_row';

const critical = { resultKey: 'critical', name: '決定的成功', class: 'success' };
const success = { resultKey: 'success', name: '成功', class: 'success' };
const failed = { resultKey: 'failed', name: '失敗', class: 'failed' };
const diceResults = resultColumns([
  { key: 'critical', name: '決定的成功' },
  { key: 'famble', name: '致命的失敗' },
  { key: 'success', name: '成功' },
  { key: 'failed', name: '失敗' },
]);

function createRows() {
  return [
    LogRow.fromObject({ key: 0, is_divider: true, name: '1', body: '1日目' }),
    LogRow.fromObject({ name: 'A', tab_name: 'main', body: 'a1', dice_type: critical }),
    LogRow.fromObject({ name: 'B', tab_name: 'メイン', body: 'b1', dice_type: failed }),
    LogRow.fromObject({ name: 'A', tab_name: 'main', body: 'a2', dice_type: failed }),
    LogRow.fromObject({ name: 'A', tab_name: 'main', body: 'ダイスではない発言' }),
    LogRow.fromObject({ name: 'B', tab_name: 'main', body: '1d100 (1D100) ＞ 62' }),
    LogRow.fromObject({ name: 'A', tab_name: 'other', body: 'a3', dice_type: success }),
    LogRow.fromObject({ name: 'C', tab_name: '雑談', body: 'c1', dice_type: success }),
  ];
}

describe('ダイス結果の集計', () => {
  it('対象のタブのロールを取り出す。判定の付かないロールは「その他」にする（旧形式のタブ名も同じに扱う）', () => {
    const rolls = diceRolls(createRows(), ['メイン']);
    expect(rolls.map(x => [x.name, x.resultKey, x.isJudged, x.isSuccess, x.body])).toEqual([
      ['A', 'critical', true, true, 'a1'],
      ['B', 'failed', true, false, 'b1'],
      ['A', 'failed', true, false, 'a2'],
      ['B', 'other', false, false, '1d100 (1D100) ＞ 62'],
    ]);
    expect(diceRolls(createRows(), ['メイン', '雑談']).length).toBe(6);
  });

  it('表の列は、システムの結果の種類の後ろに「その他」を足したもの（判定の無いシステムは「その他」だけ）', () => {
    expect(resultColumns([{ key: 'success', name: '成功' }])).toEqual([{ key: 'success', name: '成功' }, OTHER_RESULT]);
    expect(resultColumns([])).toEqual([OTHER_RESULT]);
    expect(resultColumns(undefined)).toEqual([OTHER_RESULT]);
  });

  it('繰り返しロールの判定の付かない回も「その他」にする', () => {
    const row = LogRow.fromObject({
      name: 'A', tab_name: 'main', body: 'x2 1d100 #1 (1D100) ＞ 12 #2 (1D100) ＞ 34',
      dice_rolls: [{ number: '1', result: '(1D100) ＞ 12', dice_type: null }, { number: '2', result: '(1D100) ＞ 34', dice_type: null }],
    });
    expect(diceRolls([row], ['メイン']).map(x => [x.resultKey, x.isJudged])).toEqual([['other', false], ['other', false]]);
  });

  it('発言者ごとと合計を、結果の種類ごとに数える', () => {
    const summary = summarizeDice(diceRolls(createRows(), ['メイン', '雑談']), diceResults);
    expect(summary.speakers).toEqual([
      { name: 'A', counts: { critical: 1, famble: 0, success: 1, failed: 1, other: 0 }, total: 3, judged: 3, success: 2 },
      { name: 'B', counts: { critical: 0, famble: 0, success: 0, failed: 1, other: 1 }, total: 2, judged: 1, success: 0 },
      { name: 'C', counts: { critical: 0, famble: 0, success: 1, failed: 0, other: 0 }, total: 1, judged: 1, success: 1 },
    ]);
    expect(summary.total).toEqual({ name: '合計', counts: { critical: 1, famble: 0, success: 2, failed: 2, other: 1 }, total: 6, judged: 5, success: 3 });
  });

  it('成功率は、判定の付いたロールのうち class が success のものの割合（「その他」は含めない。判定の付いたロールが無ければ null）', () => {
    expect(successRate({ total: 3, judged: 3, success: 2 })).toBe(67);
    expect(successRate({ total: 5, judged: 3, success: 2 })).toBe(67);
    expect(successRate({ total: 2, judged: 0, success: 0 })).toBeNull();
    expect(successRate({ total: 0, judged: 0, success: 0 })).toBeNull();
  });

  it('判定の無いシステムは「その他」だけを数え、成功率を出さない', () => {
    const columns = resultColumns([]);
    const rows = [LogRow.fromObject({ name: 'A', tab_name: 'main', body: '1d6 (1D6) ＞ 3' })];
    const summary = summarizeDice(diceRolls(rows, ['メイン']), columns);
    expect(diceSummaryText(summary, columns, 'テスト', ['メイン'])).toBe([
      'ダイス結果：テスト（メイン）',
      'A：その他 1（1回）',
      '合計：その他 1（1回）',
    ].join('\n'));
  });

  it('集計をテキストにする', () => {
    const summary = summarizeDice(diceRolls(createRows(), ['メイン']), diceResults);
    expect(diceSummaryText(summary, diceResults, '【CoC】テスト', ['メイン'])).toBe([
      'ダイス結果：【CoC】テスト（メイン）',
      'A：決定的成功 1 / 致命的失敗 0 / 成功 0 / 失敗 1 / その他 0（2回・成功率 50%）',
      'B：決定的成功 0 / 致命的失敗 0 / 成功 0 / 失敗 1 / その他 1（2回・成功率 0%）',
      '合計：決定的成功 1 / 致命的失敗 0 / 成功 0 / 失敗 2 / その他 1（4回・成功率 33%）',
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

describe('ロールの一覧のテキスト', () => {
  it('1 回のロールを 1 行の「[タブ名] 名前：本文」にし、HTML と改行を外す', () => {
    const rolls = [
      { row: { tab_name: 'main' }, name: 'AAA', body: 'CCB&lt;=70 【目星】 (1D100&lt;=70) ＞ 12 ＞ スペシャル' },
      { row: { tab_name: '雑談' }, name: 'BBB', body: '\n    sCCB&lt;=(13*5)-20 【EDU】 \n\n(1D100&lt;=45) ＞ 56 ＞ 失敗\n  ' },
      { row: { tab_name: '秘匿(PL1,KP)' }, name: 'CCC', body: 'CCB&lt;=50<br>Cthulhu : (1D100&lt;=50) ＞ 2 ＞ <b>成功</b>' },
    ];
    expect(rollsText(rolls)).toBe([
      '[main] AAA：CCB<=70 【目星】 (1D100<=70) ＞ 12 ＞ スペシャル',
      '[雑談] BBB：sCCB<=(13*5)-20 【EDU】 (1D100<=45) ＞ 56 ＞ 失敗',
      '[秘匿(PL1,KP)] CCC：CCB<=50 Cthulhu : (1D100<=50) ＞ 2 ＞ 成功',
    ].join('\n'));
  });

  it('1 回分は rollText で作る（一覧の 1 行と同じ）', () => {
    const roll = { row: { tab_name: 'main' }, name: 'AAA', body: 'CCB&lt;=3 【幸運】 (1D100&lt;=3) ＞ 3 ＞ 決定的成功' };
    expect(rollText(roll)).toBe('[main] AAA：CCB<=3 【幸運】 (1D100<=3) ＞ 3 ＞ 決定的成功');
    expect(rollsText([roll, roll])).toBe(`${rollText(roll)}\n${rollText(roll)}`);
  });

  it('ロールが無ければ空文字', () => {
    expect(rollsText([])).toBe('');
  });
});
