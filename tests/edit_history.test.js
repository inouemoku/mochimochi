// 元に戻す・やり直すための履歴のテスト
import EditHistory, { snapshotRows, rowsEntry, changeRowsColor, rowsColorEntry } from '../src/classes/edit_history';
import CcfoliaLog from '../src/classes/ccfolia_log';
import LogRow from '../src/classes/log_row';

function createLog() {
  return CcfoliaLog.fromObject({
    rows: [
      LogRow.fromObject({ key: 0, is_divider: true, name: '1', body: '1日目' }),
      LogRow.fromObject({ name: 'A', body: 'a' }),
      LogRow.fromObject({ name: 'B', body: 'b' }),
      LogRow.fromObject({ name: 'C', body: 'c' }),
    ],
  });
}

// 行の操作を履歴に記録しながら行う（LogEditor.vue の editRows と同じ）
function edit(history, log, label, mutate) {
  const before = snapshotRows(log);
  mutate();
  history.record(rowsEntry(label, log, before, snapshotRows(log)));
}

const bodies = (log) => log.rows.map(x => x.body);

describe('EditHistory', () => {
  it('行の削除・並べ替えを元に戻し、やり直せる', () => {
    const log = createLog();
    const history = new EditHistory();
    edit(history, log, '行の削除', () => log.rows.splice(2, 1));
    edit(history, log, '並べ替え', () => log.rows.splice(1, 0, log.rows.splice(2, 1)[0]));
    expect(bodies(log)).toEqual(['1日目', 'c', 'a']);

    expect(history.undo()).toBe('並べ替え');
    expect(bodies(log)).toEqual(['1日目', 'a', 'c']);
    expect(history.undo()).toBe('行の削除');
    expect(bodies(log)).toEqual(['1日目', 'a', 'b', 'c']);
    expect(history.undo()).toBeNull();

    expect(history.redo()).toBe('行の削除');
    expect(history.redo()).toBe('並べ替え');
    expect(bodies(log)).toEqual(['1日目', 'c', 'a']);
    expect(history.redo()).toBeNull();
  });

  it('見出しの名前の編集を元に戻せる', () => {
    const log = createLog();
    const history = new EditHistory();
    edit(history, log, '見出しの編集', () => { log.rows[0].name = '2'; log.rows[0].body = '2日目'; });
    history.undo();
    expect([log.rows[0].name, log.rows[0].body]).toEqual(['1', '1日目']);
    history.redo();
    expect([log.rows[0].name, log.rows[0].body]).toEqual(['2', '2日目']);
  });

  it('新しい操作をすると、やり直せる操作は消える', () => {
    const log = createLog();
    const history = new EditHistory();
    edit(history, log, '行の削除', () => log.rows.splice(1, 1));
    history.undo();
    edit(history, log, '行の削除', () => log.rows.splice(3, 1));
    expect(history.redo()).toBeNull();
    expect(bodies(log)).toEqual(['1日目', 'a', 'b']);
  });

  it('覚えておく操作は 50 件まで', () => {
    const log = createLog();
    const history = new EditHistory();
    for (let i = 0; i < 60; i++) edit(history, log, `操作${i}`, () => {});
    let count = 0;
    while (history.undo()) count++;
    expect(count).toBe(50);
  });
});

describe('文字色の変更', () => {
  function createColorLog() {
    return CcfoliaLog.fromObject({
      rows: [
        LogRow.fromObject({ key: 0, is_divider: true, name: 'A', body: '見出し' }),
        LogRow.fromObject({ name: 'A', body: 'a1', color: '#111111' }),
        LogRow.fromObject({ name: 'B', body: 'b1', color: '#222222' }),
        LogRow.fromObject({ name: 'A', body: 'a2', color: '#111111' }),
        LogRow.fromObject({ name: 'A', body: 'a3', color: '#333333' }),
      ],
    });
  }
  const colors = (log) => log.rows.filter(x => !x.is_divider).map(x => x.color);

  it('発言者ごとの色を、多い色から順にまとめる（見出しは数えない）', () => {
    const log = createColorLog();
    expect(log.speakers()).toEqual([
      { name: 'A', color: '#111111', count: 3, colors: [{ color: '#111111', count: 2 }, { color: '#333333', count: 1 }] },
      { name: 'B', color: '#222222', count: 1, colors: [{ color: '#222222', count: 1 }] },
    ]);
  });

  it('発言者のすべての行の色を変え、元に戻せる', () => {
    const log = createColorLog();
    const history = new EditHistory();
    history.record(changeRowsColor('発言者の色の変更', log.rowsOfSpeaker('A'), '#ff0000'));
    expect(colors(log)).toEqual(['#ff0000', '#222222', '#ff0000', '#ff0000']);
    expect(log.rows[0].color).toBeNull();

    expect(history.undo()).toBe('発言者の色の変更');
    expect(colors(log)).toEqual(['#111111', '#222222', '#111111', '#333333']);
    expect(history.redo()).toBe('発言者の色の変更');
    expect(colors(log)).toEqual(['#ff0000', '#222222', '#ff0000', '#ff0000']);
  });

  it('1 行だけ変えたあと行を削除しても、順に元に戻せる', () => {
    const log = createColorLog();
    const history = new EditHistory();
    history.record(changeRowsColor('文字色の変更', [log.rows[1]], '#00ff00'));
    edit(history, log, '行の削除', () => log.rows.splice(1, 1));
    history.undo();
    expect(colors(log)).toEqual(['#00ff00', '#222222', '#111111', '#333333']);
    history.undo();
    expect(colors(log)).toEqual(['#111111', '#222222', '#111111', '#333333']);
  });

  it('色が変わる行が無ければ記録しない', () => {
    const log = createColorLog();
    expect(changeRowsColor('文字色の変更', log.rowsOfSpeaker('B'), '#222222')).toBeNull();
  });
});

describe('色を選びながら反映したあとの履歴', () => {
  it('変える前の色を渡して履歴を作り、元に戻せる', () => {
    const rows = [LogRow.fromObject({ name: 'A', color: '#111111' }), LogRow.fromObject({ name: 'A', color: '#333333' })];
    const before = rows.map(x => x.color);
    // プレビューのため、先に色を変えてある
    rows.forEach(x => { x.color = '#ff0000'; });
    const history = new EditHistory();
    history.record(rowsColorEntry('発言者の色の変更', rows, before, '#ff0000'));
    history.undo();
    expect(rows.map(x => x.color)).toEqual(['#111111', '#333333']);
    history.redo();
    expect(rows.map(x => x.color)).toEqual(['#ff0000', '#ff0000']);
  });

  it('色が変わっていなければ null', () => {
    const rows = [LogRow.fromObject({ name: 'A', color: '#111111' })];
    expect(rowsColorEntry('発言者の色の変更', rows, ['#111111'], '#111111')).toBeNull();
  });
});
