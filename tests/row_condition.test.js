// ログ全文の「条件で選ぶ」の判定のテスト
import { matchRows, plainText, isDiceRow } from '../src/classes/row_condition';
import LogRow from '../src/classes/log_row';

function createRows() {
  return [
    LogRow.fromObject({ is_divider: true, name: '1', body: '1日目' }),
    LogRow.fromObject({ name: 'KP', tab_name: 'main', body: '雨が降っている。<br>静かな朝。' }),
    LogRow.fromObject({ name: 'AAA', tab_name: 'メイン', body: 'CCB&lt;=50 【目星】 (1D100&lt;=50) ＞ 12 ＞ 成功', dice_type: { resultKey: 'success' } }),
    LogRow.fromObject({ name: 'AAA', tab_name: 'other', body: '休憩します' }),
    LogRow.fromObject({ name: 'BBB', tab_name: '雑談', body: '1d100 (1D100) ＞ 42' }),
    LogRow.fromObject({ name: 'BBB', tab_name: '秘匿', body: 'Rest も Ok' }),
    // 空白の行（空、空白・改行だけ、<br> だけ）
    LogRow.fromObject({ name: 'CCC', tab_name: 'main', body: '' }),
    LogRow.fromObject({ name: 'CCC', tab_name: 'main', body: '\n    　 \n' }),
    LogRow.fromObject({ name: 'CCC', tab_name: 'main', body: '<br><br> ' }),
  ];
}
const bodies = (rows) => rows.map(row => row.body);

describe('条件で選ぶ', () => {
  it('本文の HTML を見えている文字にする', () => {
    expect(plainText('a<br>b &lt;=50 &amp; <b>c</b>')).toBe('a\nb <=50 & c');
  });

  it('ダイスの行（判定の付かないロールも含む）を見分ける', () => {
    const rows = createRows();
    expect(rows.map(isDiceRow)).toEqual([false, false, true, false, true, false, false, false, false]);
  });

  it('条件を指定しなければ、見出し以外のすべての行', () => {
    expect(matchRows(createRows()).length).toBe(8);
  });

  it('発言者・タブ（旧形式のタブ名も同じに扱う）', () => {
    const rows = createRows();
    expect(bodies(matchRows(rows, { names: ['AAA', 'BBB'], tabs: ['雑談'] }))).toEqual(['休憩します', '1d100 (1D100) ＞ 42']);
    // main と メイン の行（空白の行 3 行を含む）
    expect(bodies(matchRows(rows, { tabs: ['メイン'] })).length).toBe(5);
  });

  it('本文に含む文字（タグと文字の参照を除いた文字で、空白・改行の続きは 1 つの空白、大文字・小文字は区別しない）', () => {
    const rows = createRows();
    expect(bodies(matchRows(rows, { text: '降っている。 静か' }))).toEqual(['雨が降っている。<br>静かな朝。']);
    expect(matchRows(rows, { text: '<=50' }).length).toBe(1);
    expect(matchRows(rows, { text: 'rest' }).length).toBe(1);
    expect(matchRows(rows, { text: '  ' }).length).toBe(8);
  });

  it('本文の完全一致（前後の空白・改行は無視する）', () => {
    const rows = [...createRows(), LogRow.fromObject({ name: 'DDD', tab_name: 'main', body: '\n    休憩します \n' })];
    expect(bodies(matchRows(rows, { text: '休憩', textMode: 'exact' }))).toEqual([]);
    expect(matchRows(rows, { text: '休憩します', textMode: 'exact' }).length).toBe(2);
    expect(matchRows(rows, { text: 'rest も ok', textMode: 'exact' }).length).toBe(1);
    // 文字を入れなければ本文は問わない
    expect(matchRows(rows, { text: '', textMode: 'exact' }).length).toBe(9);
  });

  it('空白の行（本文が空か、空白・改行・<br> だけ。text は使わない）', () => {
    const rows = createRows();
    expect(matchRows(rows, { textMode: 'blank' }).map(row => row.name)).toEqual(['CCC', 'CCC', 'CCC']);
    expect(matchRows(rows, { textMode: 'blank', text: '休憩' }).length).toBe(3);
  });

  it('行の種類', () => {
    const rows = createRows();
    expect(matchRows(rows, { kind: 'dice' }).length).toBe(2);
    expect(bodies(matchRows(rows, { kind: 'not_dice', names: ['AAA'] }))).toEqual(['休憩します']);
  });
});
