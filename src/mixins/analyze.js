import CcfoliaLog from '../classes/ccfolia_log';
import LogRow, { DICE_RESULT, REPEAT_ROLL } from '../classes/log_row';

// 読み込んだログの文書は画面に描画されないため、テキストは innerText ではなく textContent で取る
// （描画されない文書では、ブラウザの innerText も textContent と同じ値を返す）

// メイン・情報・雑談のタブ（ログには日本語名と英語名のどちらでも書かれる）。
// 色はココフォリアのログを読み込んだときの既定値。
const FIXED_TABS = new Map([
  ['メイン', { key: 'main', name: 'メイン', line_color: '#fff', background_color: '#fff' }],
  ['情報', { key: 'info', name: '情報', line_color: '#aaa', background_color: '#fafafa' }],
  ['雑談', { key: 'other', name: '雑談', line_color: '#bbb', background_color: '#f7f7f7' }],
]);
const FIXED_TAB_ALIASES = new Map([['main', 'メイン'], ['info', '情報'], ['other', '雑談']]);

// タブ名がメイン・情報・雑談なら、その定義を返す
function fixedTab(tabName) {
  return FIXED_TABS.get(FIXED_TAB_ALIASES.get(tabName) ?? tabName);
}

// タブの並び順（メイン・情報・雑談が先頭、ほかは出てきた順）
const TAB_ORDER = new Map([['メイン', 0], ['情報', 1], ['雑談', 2]]);

// ログに出てくるタブ名を、重複なく並び順どおりに返す
function uniqueTabNames(rows) {
  return [...new Set(rows.map(x => x.replaced_tab_name))]
    .filter(e => e)
    .sort((a, b) => (TAB_ORDER.get(a) ?? 99) - (TAB_ORDER.get(b) ?? 99));
}

// ダイスを振った人の名前を、重複なく出てきた順に返す
function diceRollerNames(rows) {
  return [...new Set(rows.filter(x => x.dice_type != null).map(x => x.name))];
}

// 文字列を HTML に埋め込めるようエスケープする
function htmlSpecialChars(unsafeText) {
  const p = document.createElement('p');
  p.appendChild(document.createTextNode(unsafeText));
  return p.innerHTML;
}

// 整形済みログの行からタブ名を取り出す
function tabNameMochi(tag) {
  if (tag.hasAttribute('tab-name')) return tag.getAttribute('tab-name');
  if (tag.classList[0] == null) return 'メイン';
  if (tag.classList[0] == 'info') return '情報';
  if (tag.classList[0] == 'other') return '雑談';
  if (tag.classList[0] == 'secret') return tag.classList[1];
}

// 整形済みログの本文からダイスの種類（dice 要素のクラス）を取り出す。ダイスの行でなければ null
function diceTypeMochi(text) {
  const dice = text.children[1];
  if (dice == null || dice.nodeName == 'BR') return null;
  return dice.classList[1] ?? 'dice';
}

// CSS の文字列を [{ key: セレクタ, contents: { プロパティ: 値 } }] に変換する
function parseCssToObject(inputString) {
  const blocks = inputString.match(/(.*){([^{}]+)}/g) ?? [];
  return blocks.flatMap((block) => {
    const match = block.match(/(.*)\s*{([^}]*)}/);
    if (!match) return [];
    const contents = {};
    match[2].trim().split(';').forEach((property) => {
      const parts = property.replace(/\r?\n? /g, '').split(':');
      if (parts[0].length == 0) return;
      contents[parts[0].trim()] = parts[1].trim();
    });
    return [{ key: match[1].trim(), contents }];
  });
}

// 整形で付けたダイスの枠（「<br>\n<span class="dice …">…</span>」）を外し、整形前の本文に戻す。
// 以前の版は普通の発言にも枠を付けることがあり、読み込み直して整形するたびに入れ子が深くなっていた。
// 本物のダイスなら、整形し直すときにまた枠が付く。内側の枠から順に外す
function unwrapDiceSpans(html) {
  const innermost = /<br>\n<span class="dice[^"]*">((?:(?!<span)[\s\S])*?)<\/span>/;
  let result = html;
  for (let prev = null; prev !== result;) {
    prev = result;
    result = result.replace(innermost, '$1');
  }
  return result;
}

// rgb(r, g, b) の形の色を #rrggbb に変換する
function rgbTo16(col) {
  return '#' + col.match(/\d+/g).map(a => ('0' + parseInt(a).toString(16)).slice(-2)).join('');
}

// 16 進数 2 桁の色の成分を、白と alpha の割合で混ぜる
function compositeColor(code, alpha) {
  const colorCode = parseInt(code, 16) * alpha + 255 * (1 - alpha);
  return Math.floor(colorCode).toString(16);
}

// #rrggbb の色を、白と混ぜた薄い色にする
function convertToPaleColorSharp(colorCodeSharp, alpha) {
  const colorCode = colorCodeSharp.slice(1);
  const codes = [colorCode.slice(0, 2), colorCode.slice(2, 4), colorCode.slice(4, 6)];
  return '#' + codes.map(code => compositeColor(code, alpha)).join('');
}

// メイン・情報・雑談以外のタブの色を決める。
// 色が指定されていなければ、そのタブで発言した人の最初の行の文字色から作る
function tabColors(rows, name, lineColor = null, backgroundColor = null, key = 'tab0') {
  if (lineColor != null && backgroundColor != null) {
    return { name, line_color: lineColor, background_color: backgroundColor, key };
  }
  // KP, GM, DL を含む発言者と、システムの文字色（#222222・#888888）の行は判定に使用しない
  const firstRow = rows.find(x => !x.is_divider && x.tab_name === name && x.color !== '#222222' && x.color !== '#888888' && !x.name.match(/GM|KP|DL/));
  if (firstRow == null) {
    return { name, line_color: '#aaa', background_color: '#f7f7f7', key };
  }
  return { name, line_color: firstRow.color, background_color: convertToPaleColorSharp(firstRow.color, 0.05), key };
}

// システムごとのダイス判定用の正規表現（行ごとに作り直さないよう保存しておく）
const dicePatternCache = new WeakMap();
function dicePatterns(system) {
  if (!dicePatternCache.has(system)) {
    const names = system.diceTypes.map(x => x.name).join('|');
    dicePatternCache.set(system, {
      // 旧形式のログは「コマンド」の次の行に「システム名 : (ダイス) ＞ 結果」が書かれる
      hasDiceText: new RegExp(`.*${system.diceText} :.*＞.*`),
      oneline: new RegExp(`.*＞ (${names})`),
      multiline: new RegExp(`.*${system.diceText} :.*＞ (${names})`),
      types: system.diceTypes.map(d => ({ diceType: d, pattern: new RegExp(d.name) })),
    });
  }
  return dicePatternCache.get(system);
}

// 1 行のダイスの結果「… ＞ 成功」から、ダイスの種類を求める。結果の文字が無ければ undefined
function onelineDiceType(patterns, text) {
  const row = text.match(patterns.oneline);
  if (!row) return undefined;
  return patterns.types.find(t => t.pattern.test(row[1]))?.diceType;
}

// 繰り返しロール（x5 CCB<=50 など）の 1 回ずつの結果を取り出す。繰り返しロールでなければ null
function repeatRolls(patterns, body) {
  const rolls = [...body.matchAll(REPEAT_ROLL)].map(m => ({
    number: m[1],
    result: m[2].trim(),
    dice_type: onelineDiceType(patterns, m[2]) ?? null,
  }));
  return rolls.length > 0 ? rolls : null;
}

export default {
  methods: {
    // ココフォリアから出力したログを解析する
    analyzeHtmlCcfolia(doc) {
      const ccfoliaLog = CcfoliaLog.fromObject();
      const rows = Array.from(doc.getElementsByTagName('p')).map((p) => {
        const body = p.children[2].innerHTML;
        const { isOneline, diceType, isSecret, diceRolls } = this.diceType(body);
        return LogRow.fromObject({
          color: p.getAttribute('style').match(/color:(.*);/)[1],
          tab_name: p.children[0].textContent.replace(/^ \[(.*)\]/, '$1'),
          name: p.children[1].textContent,
          body,
          dice_type: diceType,
          is_oneline: isOneline,
          is_secret: isSecret,
          dice_rolls: diceRolls,
        });
      });
      const names = diceRollerNames(rows);
      const uniqTabs = uniqueTabNames(rows);
      let index = 0;
      ccfoliaLog.tabs = uniqTabs.map((x) => {
        const fixed = fixedTab(x);
        if (fixed) return { ...fixed };
        index++;
        return tabColors(rows, x, null, null, `tab${index}`);
      });
      // 先頭に「1日目」の見出しを入れる
      const dayLine = LogRow.fromObject({
        key: 0,
        is_divider: true,
        name: '1',
        body: '1日目',
      });
      ccfoliaLog.rows = [dayLine, ...rows];
      return { ccfoliaLog, names, selectedNameTabs: [...names], uniqTabs };
    },
    // MochiMochiで整形したログを解析する
    analyzeHtmlMochiMochi(doc) {
      const ccfoliaLog = CcfoliaLog.fromObject();
      const header = Array.from(doc.getElementById('header').children);
      ccfoliaLog.title = header[0].textContent;
      const menus = Array.from(header[1].children).map((menu) => {
        return { key: menu.hash.slice(1), name: menu.textContent };
      });
      const tags = Array.from(doc.getElementsByClassName('main')[0].children);
      const css = parseCssToObject(doc.getElementsByTagName('style')[0].textContent);
      const getContent = (key) => css.find(c => c.key === key)?.contents || {};
      // ヘッダー背景色
      const headerColor = getContent('#header').background.match(/linear-gradient\((#.*),(#.*)\)/);
      ccfoliaLog.header_color1 = headerColor[1];
      ccfoliaLog.header_color2 = headerColor[2];
      ccfoliaLog.divider_color = getContent('.day').color ?? '#000';
      const defaultBodyColor = getContent('.text').color;
      if (defaultBodyColor) {
        ccfoliaLog.is_change_default_body_color = true;
        ccfoliaLog.default_body_color = defaultBodyColor;
      }
      ccfoliaLog.rows = tags.filter(tag => tag.className != 'day-line').map((tag) => {
        if (tag.className == 'day') {
          const key = tag.id.slice(3);
          return LogRow.fromObject({
            key,
            is_divider: true,
            name: menus.find(m => m.key.slice(3) == key).name,
            body: tag.textContent,
          });
        }
        const text = tag.children[1];
        // ダイスの行は、整形で付けたタグを外して元の文字列に戻す。
        // それ以外の行も、間違って付いたダイスの枠があれば外す
        const body = diceTypeMochi(text) == null ? unwrapDiceSpans(text.innerHTML) : htmlSpecialChars(text.textContent);
        const { isOneline, diceType, isSecret, diceRolls } = this.diceType(body);
        return LogRow.fromObject({
          color: rgbTo16(tag.style.color),
          tab_name: tabNameMochi(tag),
          name: tag.children[0].children[0].textContent.slice(0, -2),
          body,
          dice_type: diceType,
          is_oneline: isOneline,
          is_secret: isSecret,
          dice_rolls: diceRolls,
        });
      });
      const names = diceRollerNames(ccfoliaLog.rows);
      const uniqTabs = uniqueTabNames(ccfoliaLog.rows);
      const getLineColor = (content) => content['border-left']?.match(/.*(#.*)/)?.[1];
      const getBackgroundColor = (content) => content['background-color'];
      let index = 0;
      ccfoliaLog.tabs = uniqTabs.map((x) => {
        const fixed = fixedTab(x);
        if (fixed) {
          // CSS に書かれた色を使い、無ければ既定値にする。
          // ※ key の先頭に「.」が付くことと、雑談の線の色の既定値が #888 なのは以前からの動き
          //   （メイン・情報・雑談の key は出力に使っていない）
          const content = getContent(`.${fixed.key}`);
          const defaultLine = fixed.key == 'other' ? '#888' : fixed.line_color;
          return {
            key: `.${fixed.key}`,
            name: fixed.name,
            line_color: getLineColor(content) ?? defaultLine,
            background_color: getBackgroundColor(content) ?? fixed.background_color,
          };
        }
        // タブのクラス名は出力した時期によって tab0 始まり・tab1 始まりがあるため、
        // そのタブの行に実際に付いているクラス名（secret tabN）から求める
        const tag = tags.find(t => t.classList[0] == 'secret' && tabNameMochi(t) == x);
        const key = tag?.classList[1] ?? `tab${index}`;
        index++;
        const content = getContent(`.${key}`);
        return tabColors(ccfoliaLog.rows, x, getLineColor(content), getBackgroundColor(content), key);
      });
      return { ccfoliaLog, names, selectedNameTabs: [...names], uniqTabs };
    },
    // 行のダイスの判定を、いまのシステム（this.system）でやり直す。
    // 本文はシステムによらないため、読み込んだあとにシステムを変えても、読み込み直したときと同じ判定になる
    judgeDiceRows(rows) {
      rows.forEach((row) => {
        if (row.is_divider) return;
        const { isOneline, diceType, isSecret, diceRolls } = this.diceType(row.body);
        row.dice_type = diceType ?? null;
        row.is_oneline = isOneline;
        row.is_secret = isSecret;
        row.dice_rolls = diceRolls ?? null;
      });
    },
    // 本文から、1 行のダイスか・ダイスの種類・シークレットダイスかを判定する
    diceType(body) {
      const { system } = this;
      const patterns = dicePatterns(system);
      const isSecret = /\n\s*[sS]/.test(body);
      const isOneline = !patterns.hasDiceText.test(body);
      const isDiceRoll = DICE_RESULT.test(body);
      if (isOneline) {
        // 繰り返しロールは 1 回ずつ判定し、行のダイスの種類は最初に判定できた結果にする
        const diceRolls = repeatRolls(patterns, body);
        if (diceRolls) {
          const diceType = diceRolls.find(r => r.dice_type)?.dice_type;
          return { isOneline: true, diceType, isSecret, diceRolls };
        }
        const rowO = body.match(patterns.oneline);
        if (rowO) {
          const diceType = patterns.types.find(t => t.pattern.test(rowO[1]))?.diceType;
          return { isOneline: true, diceType, isSecret };
        }
        if (isDiceRoll) return { isOneline: true, diceType: null, isSecret };
        return { isOneline: true, diceType: null, isSecret: false };
      }
      const row = body.match(patterns.multiline);
      if (row) {
        const diceType = system.diceTypes.find(d => d.name === row[1]);
        return { isOneline: false, diceType, isSecret };
      }
      if (isDiceRoll) return { isOneline: false, diceType: null, isSecret };
      return { isOneline: false, diceType: null, isSecret: false };
    },
  }
}
