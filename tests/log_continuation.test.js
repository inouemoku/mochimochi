// ログの追加で、続きの位置を探す処理のテスト
import { findContinuation } from '../src/classes/log_continuation';
import LogRow from '../src/classes/log_row';

function row(name, body, tab_name = 'main') {
  return LogRow.fromObject({ name, tab_name, body });
}
function divider(body) {
  return LogRow.fromObject({ is_divider: true, name: '1', body });
}

const first = [
  divider('1日目'),
  row('A', 'こんにちは'),
  row('B', 'はい'),
  row('A', '探索します'),
  row('B', 'はい'),
];

describe('ログの続きの位置', () => {
  it('読み込み済みの末尾と同じ並びの次の行を続きとする（見出しは比べない）', () => {
    const second = [
      row('A', 'こんにちは'),
      row('B', 'はい'),
      row('A', '探索します'),
      row('B', 'はい'),
      row('A', '続き'),
      row('B', 'はい'),
    ];
    // 最後の行（B「はい」）だけなら index 5 にも一致するが、末尾 3 行の並びで探す
    expect(findContinuation(first, second)).toEqual({ matchedIndex: 3, startIndex: 4 });
  });

  it('タブ名の表記・本文のタグや空白が違っても同じ行とみなす', () => {
    const second = [
      row('A', '探索<br>します', 'メイン'),
      row('B', 'はい\n', 'メイン'),
      row('C', '新しい発言', 'メイン'),
    ];
    expect(findContinuation(first, second)).toEqual({ matchedIndex: 1, startIndex: 2 });
  });

  it('末尾の並びが見つからなければ、行数を減らして探す', () => {
    // 読み込み済みのログの末尾に、追加するログにない行がある（画面で並べ替えたなど）
    const edited = [...first.slice(0, 4), row('C', '後から足した行'), row('B', 'はい')];
    const second = [row('X', 'x'), row('B', 'はい'), row('Y', 'y')];
    expect(findContinuation(edited, second)).toEqual({ matchedIndex: 1, startIndex: 2 });
  });

  it('すべて読み込み済みなら startIndex は null', () => {
    const second = [row('A', '探索します'), row('B', 'はい')];
    expect(findContinuation(first, second)).toEqual({ matchedIndex: 1, startIndex: null });
  });

  it('重なる行がなければ null', () => {
    expect(findContinuation(first, [row('C', '別のセッション')])).toBeNull();
    expect(findContinuation([], [row('C', 'a')])).toBeNull();
  });
});
