// ログ全文の操作（見出しの追加・削除、行の削除、並べ替え、ログの追加など）を元に戻す・やり直すための履歴

// 覚えておく操作の数。1 件ごとに行の並び（行への参照）を 2 つ持つため、上限を設ける
const MAX_ENTRIES = 50;

export default class EditHistory {
  constructor() {
    this.undoStack = [];
    this.redoStack = [];
  }

  /**
   * 操作を記録する。新しい操作をすると、やり直せる操作は消える
   * @param {{label: string, undo: Function, redo: Function}} entry 操作の名前と、戻す・やり直す処理
   */
  record(entry) {
    this.undoStack.push(entry);
    if (this.undoStack.length > MAX_ENTRIES) this.undoStack.shift();
    this.redoStack = [];
  }

  /**
   * 最後の操作を元に戻す
   * @returns {string|null} 戻した操作の名前。戻せる操作が無ければ null
   */
  undo() {
    const entry = this.undoStack.pop();
    if (!entry) return null;
    entry.undo();
    this.redoStack.push(entry);
    return entry.label;
  }

  /**
   * 元に戻した操作をやり直す
   * @returns {string|null} やり直した操作の名前。やり直せる操作が無ければ null
   */
  redo() {
    const entry = this.redoStack.pop();
    if (!entry) return null;
    entry.redo();
    this.undoStack.push(entry);
    return entry.label;
  }
}

/**
 * 元に戻すキーの表記（Mac は ⌘+Z、ほかは Ctrl+Z）
 * @returns {string}
 */
export function undoKeyLabel() {
  return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘+Z' : 'Ctrl+Z';
}

/**
 * ログの行の並びと見出しの名前を記録する。行そのものは複製せず参照を持つ
 * （見出し以外の行は中身を書き換えないため。文字色の変更は changeRowsColor で別に記録する）
 * @param {CcfoliaLog} ccfoliaLog
 */
export function snapshotRows(ccfoliaLog) {
  const rows = ccfoliaLog.rows.slice();
  const dividers = rows.filter(x => x.is_divider).map(row => ({ row, name: row.name, body: row.body }));
  return { rows, dividers };
}

/**
 * snapshotRows で記録した状態に戻す
 * @param {CcfoliaLog} ccfoliaLog
 * @param {{rows: LogRow[], dividers: Object[]}} snapshot
 */
export function restoreRows(ccfoliaLog, snapshot) {
  snapshot.dividers.forEach(({ row, name, body }) => {
    row.name = name;
    row.body = body;
  });
  ccfoliaLog.rows = snapshot.rows.slice();
}

/**
 * 行の文字色を変え、元に戻すための履歴を作る
 * （snapshotRows は行の中身を覚えないため、変える前の色を行ごとに覚えておく）
 * @param {string} label 操作の名前（「文字色の変更」など）
 * @param {LogRow[]} rows 色を変える行
 * @param {string} color 新しい色
 * @returns {{label: string, undo: Function, redo: Function}|null} 色が変わる行が無ければ null
 */
export function changeRowsColor(label, rows, color) {
  const entry = rowsColorEntry(label, rows, rows.map(row => row.color), color);
  entry?.redo();
  return entry;
}

/**
 * 行の文字色を変えた操作の履歴を作る（色は変えない）。
 * 色を選びながらプレビューに反映したあと確定したときのように、行の色をすでに変えてあるときに使う
 * @param {string} label 操作の名前
 * @param {LogRow[]} rows 色を変える行
 * @param {string[]} beforeColors 変える前の色（rows と同じ順）
 * @param {string} color 新しい色
 * @returns {{label: string, undo: Function, redo: Function}|null} 色が変わる行が無ければ null
 */
export function rowsColorEntry(label, rows, beforeColors, color) {
  const targets = [];
  const before = [];
  rows.forEach((row, i) => {
    if (beforeColors[i] === color) return;
    targets.push(row);
    before.push(beforeColors[i]);
  });
  if (targets.length == 0) return null;
  return {
    label,
    undo: () => targets.forEach((row, i) => { row.color = before[i]; }),
    redo: () => targets.forEach(row => { row.color = color; }),
  };
}

/**
 * 行を変更する操作の履歴を作る
 * @param {string} label 操作の名前（「見出しの追加」など）
 * @param {CcfoliaLog} ccfoliaLog
 * @param {Object} before 操作の前の snapshotRows
 * @param {Object} after 操作の後の snapshotRows
 */
export function rowsEntry(label, ccfoliaLog, before, after) {
  return {
    label,
    undo: () => restoreRows(ccfoliaLog, before),
    redo: () => restoreRows(ccfoliaLog, after),
  };
}
