// 元に戻す・やり直すための履歴のテスト
import EditHistory, { snapshotRows, rowsEntry } from '../src/classes/edit_history';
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
