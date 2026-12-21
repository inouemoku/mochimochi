// ログ全文の「条件で選ぶ」で、行が条件に当てはまるかを調べる
import { DICE_RESULT } from './log_row';

// 文字の参照（&lt; など）を元の文字に戻す
const ENTITIES = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&amp;': '&' };

/**
 * 本文（HTML）を、画面に見えている文字にする（タグを外し、<br> は改行にする）
 * @param {string} body
 * @returns {string}
 */
export function plainText(body) {
  return (body ?? '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(lt|gt|quot|#39|nbsp|amp);/g, (entity) => ENTITIES[entity]);
}

/**
 * 比べるための文字にする。入力欄では改行を打てないため、空白・改行の続きは 1 つの空白にし、前後の空白は除く。
 * 大文字・小文字は区別しない
 * @param {string} text
 * @returns {string}
 */
export function normalizeText(text) {
  return text.replace(/\s+/g, ' ').trim().toLowerCase();
}

// 本文を行ごとに何度も変換しないよう、変換した文字を覚えておく（本文が変わったら変換し直す）
const plainTextCache = new WeakMap();
function cachedPlainText(row) {
  const cached = plainTextCache.get(row);
  if (cached && cached.body === row.body) return cached.text;
  const text = normalizeText(plainText(row.body));
  plainTextCache.set(row, { body: row.body, text });
  return text;
}

/**
 * ダイスの行か（判定の付いたロールと、判定の付かないロール「(1D100) ＞ 42」など）
 * @param {LogRow} row
 * @returns {boolean}
 */
export function isDiceRow(row) {
  return row.dice_type != null || row.dice_rolls != null || DICE_RESULT.test(row.body ?? '');
}

/**
 * 条件に当てはまる行を返す。指定した条件はすべて満たす行にする（指定していない条件は問わない）。見出しは含めない
 * @param {LogRow[]} rows
 * @param {{names?: string[], tabs?: string[], text?: string, textMode?: 'partial'|'exact'|'blank', kind?: 'all'|'dice'|'not_dice'}} condition
 *   names: 発言者（どれか）、tabs: タブ（どれか。メイン・情報・雑談は日本語の名前）、
 *   text: 本文の文字（空白・改行の続きは 1 つの空白として、大文字・小文字は区別せずに比べる）、
 *   textMode: 本文の比べ方（partial: text を含む、exact: text と同じ、blank: 本文が空か空白・改行だけ。blank のときは text を使わない）、
 *   kind: 行の種類
 * @returns {LogRow[]}
 */
export function matchRows(rows, { names = [], tabs = [], text = '', textMode = 'partial', kind = 'all' } = {}) {
  const nameSet = new Set(names);
  const tabSet = new Set(tabs);
  const keyword = normalizeText(text);
  const matchText = {
    partial: (body) => !keyword || body.includes(keyword),
    exact: (body) => !keyword || body === keyword,
    blank: (body) => body === '',
  }[textMode];
  return rows.filter((row) => {
    if (row.is_divider) return false;
    if (nameSet.size > 0 && !nameSet.has(row.name)) return false;
    if (tabSet.size > 0 && !tabSet.has(row.replaced_tab_name)) return false;
    if (kind === 'dice' && !isDiceRow(row)) return false;
    if (kind === 'not_dice' && isDiceRow(row)) return false;
    if (!matchText(cachedPlainText(row))) return false;
    return true;
  });
}
