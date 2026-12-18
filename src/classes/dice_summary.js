// ダイス結果の集計（発言者ごと・結果の種類ごとの回数と成功率）

/**
 * 判定の付いたロールを 1 回ずつ取り出す。繰り返しロール（x5 CCB<=50 など）は 1 回ずつに分ける
 * @param {LogRow[]} rows ログの行
 * @param {string[]} tabNames 対象のタブ（メイン・情報・雑談は日本語の名前）
 * @returns {{row: LogRow, name: string, resultKey: string, isSuccess: boolean, body: string}[]}
 */
export function diceRolls(rows, tabNames) {
  return rows
    .filter(row => !row.is_divider && tabNames.includes(row.replaced_tab_name))
    .flatMap(row => row.diceResultEntries()
      .filter(entry => entry.dice_type)
      .map(entry => ({
        row,
        name: row.name,
        resultKey: entry.dice_type.resultKey,
        // 成功系かどうかは、システムのダイス判定の定義（common.js の diceTypes）の class で決める
        isSuccess: entry.dice_type.class === 'success',
        body: entry.body,
      })));
}

/**
 * 発言者ごと（ログに出てくる順）と全員の合計を集計する
 * @param {Object[]} rolls diceRolls の結果
 * @param {{key: string}[]} diceResults システムの結果の種類（表の列）
 * @returns {{speakers: Object[], total: Object}} それぞれ { name, counts: {結果のキー: 回数}, total, success }
 */
export function summarizeDice(rolls, diceResults) {
  const empty = (name) => ({ name, counts: Object.fromEntries(diceResults.map(r => [r.key, 0])), total: 0, success: 0 });
  const add = (summary, roll) => {
    summary.counts[roll.resultKey] = (summary.counts[roll.resultKey] ?? 0) + 1;
    summary.total++;
    if (roll.isSuccess) summary.success++;
  };
  const speakers = new Map();
  const total = empty('合計');
  for (const roll of rolls) {
    if (!speakers.has(roll.name)) speakers.set(roll.name, empty(roll.name));
    add(speakers.get(roll.name), roll);
    add(total, roll);
  }
  return { speakers: [...speakers.values()], total };
}

/**
 * 成功率（判定の付いたロールのうち、class が success のものの割合）。ロールが無ければ null
 * @param {{total: number, success: number}} summary
 * @returns {number|null} 0〜100 の整数
 */
export function successRate(summary) {
  return summary.total > 0 ? Math.round(summary.success / summary.total * 100) : null;
}

/**
 * SNS などに貼れる集計のテキスト
 * @param {{speakers: Object[], total: Object}} summary summarizeDice の結果
 * @param {{key: string, name: string}[]} diceResults システムの結果の種類
 * @param {string} title ログのタイトル
 * @param {string[]} tabNames 対象のタブ
 * @returns {string}
 */
export function diceSummaryText(summary, diceResults, title, tabNames) {
  const line = (s) => {
    const counts = diceResults.map(r => `${r.name} ${s.counts[r.key]}`).join(' / ');
    const rate = successRate(s);
    return `${s.name}：${counts}（${s.total}回${rate === null ? '' : `・成功率 ${rate}%`}）`;
  };
  return [
    `ダイス結果：${title}（${tabNames.join('・')}）`,
    ...summary.speakers.map(line),
    line(summary.total),
  ].join('\n');
}

// 技能名を囲む括弧（【目星】〈調査〉など）
const SKILL_BRACKETS = /^[【〈《「『[]\s*(.*?)\s*[】〉》」』\]]$/;
// 繰り返しロールの回数（x5 CCB<=50 の「x5」）
const REPEAT_PREFIX = /^(x|rep|repeat)\d+$/i;

/**
 * ロールの本文から技能名を取り出す（「CCB<=70 【目星】 (1D100<=70) ＞ 12 ＞ スペシャル」なら「目星」）。
 * コマンドの後ろから、ダイスの式「 (1D100<=70)」・繰り返しの「#1」・改行・「＞」の手前までを技能名とする
 * @param {string} body ロールの本文（HTML）
 * @returns {string} 技能名。書かれていなければ空文字
 */
export function skillName(body) {
  // DOMParser で読んだ文書は画像の読み込みなどをしないため、本文の HTML を安全に文字にできる
  const doc = new DOMParser().parseFromString(body.replace(/<br\s*\/?>/gi, '\n'), 'text/html');
  const text = doc.body.textContent.trim();
  const end = text.search(/\n|\s#\d|＞|\s\(/);
  const tokens = (end < 0 ? text : text.slice(0, end)).trim().split(/\s+/);
  if (REPEAT_PREFIX.test(tokens[0])) tokens.shift();
  const skill = tokens.slice(1).join(' ');
  return skill.replace(SKILL_BRACKETS, '$1');
}

/**
 * ロールの技能名を、重複を除いて出てきた順に返す
 * @param {{body: string}[]} rolls diceRolls の結果
 * @returns {string[]}
 */
export function skillNames(rolls) {
  return [...new Set(rolls.map(roll => skillName(roll.body)).filter(x => x))];
}
