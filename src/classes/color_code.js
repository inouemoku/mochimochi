// 色コード（#f00・#ff0000 など）の判定

const COLOR_CODE = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * 色コードとして読めれば「#rrggbb」（小文字）にそろえて返す。読めなければ null
 * @param {string|null} value 入力された文字（「#f00」「ff0000」など）
 * @returns {string|null}
 */
export function normalizeColorCode(value) {
  const m = COLOR_CODE.exec((value ?? '').trim());
  if (!m) return null;
  const hex = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
  return `#${hex.toLowerCase()}`;
}
