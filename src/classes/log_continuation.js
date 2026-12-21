// ログの追加で、追加するログのどこからが続きかを探す。
// 同じ部屋のログを後から出力し直すと、前に読み込んだ部分も含まれるため、
// 読み込み済みのログの末尾の行と同じ並びを探し、その次の行を続きとみなす。

// 末尾の何行の並びで探すか（多いほど間違いにくいが、末尾を編集していると見つからない）
const MAX_TAIL_ROWS = 3;

// 比べるための文字列。整形したログを読み込んだときとココフォリアのログとで、
// 本文のタグや空白・改行の表記が違うことがあるため、タグと空白を除いて比べる
export function rowKey(row) {
  const body = (row.body ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, '');
  return `${row.replaced_tab_name}\u0000${row.name}\u0000${body}`;
}

/**
 * 追加するログの、続きと思われる位置を返す
 * @param {LogRow[]} rows 読み込み済みのログの行
 * @param {LogRow[]} secondRows 追加するログの行
 * @returns {{matchedIndex: number, startIndex: number|null}|null}
 *   matchedIndex: 読み込み済みのログの最後の行と同じ行（追加するログの位置）
 *   startIndex: 続きの最初の行（すべて読み込み済みなら null）
 *   重なる行が見つからなければ null
 */
export function findContinuation(rows, secondRows) {
  // 見出しは画面で足したものなので比べない
  const tail = rows.filter(row => !row.is_divider).map(rowKey);
  const second = secondRows
    .map((row, index) => ({ index, key: row.is_divider ? null : rowKey(row) }))
    .filter(x => x.key != null);
  if (tail.length == 0 || second.length == 0) return null;

  // 末尾の行数を減らしながら、後ろから同じ並びを探す
  for (let count = Math.min(MAX_TAIL_ROWS, tail.length); count >= 1; count--) {
    const keys = tail.slice(-count);
    for (let end = second.length - 1; end >= count - 1; end--) {
      if (keys.every((key, i) => second[end - count + 1 + i].key == key)) {
        const matchedIndex = second[end].index;
        const startIndex = matchedIndex + 1 < secondRows.length ? matchedIndex + 1 : null;
        return { matchedIndex, startIndex };
      }
    }
  }
  return null;
}
