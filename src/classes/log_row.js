// 新クトゥルフ神話TRPG(7版)のロールで「(ダイス)」と「＞」の間に入る「ボーナス・ペナルティダイス[0]」
const BONUS_DICE = String.raw`(?:ボーナス・ペナルティダイス\[-?\d+\] *)?`;

// ダイスの結果「(ダイス) ＞ 結果」に一致する正規表現（$1: 前の文、$2: ダイス、$3: 空白、$4: 結果）。
// 「)」と「＞」の間は空白（7版は「ボーナス・ペナルティダイス[0]」も。$3 に含める）だけに限る。
// 普通の発言（「(黒)の場合…＜POW×3＞ をロール」など）をダイスと間違えて整形しないため。
// 「＜呪文名(基本000p)＞ 」のように、前の「＜」と対になる「＞」もダイスの結果とみなさない。
// 先頭の ^ は、カッコの多い長文で一致しないときに、開始位置を変えて何度も探して固まるのを防ぐため。
export const DICE_RESULT = new RegExp(String.raw`^(.*)\((.*)\)( *${BONUS_DICE})＞(?<!＜[^＞\n]*＞) (.*)`, 'm');

// 繰り返しロール（「x5 CCB<=50」など）の 1 回分「#番号 (ダイス) ＞ 結果」（$1: 番号、$2: 結果）。
// ココフォリアのログでは「#番号」と結果の間が改行、整形したログを読み込み直すと空白になる
// フタリソウサの結果は「DT(3,7) ＞ 成功」のようにコマンド名から始まるため、「(」の前の文字も許す
export const REPEAT_ROLL = new RegExp(String.raw`#(\d+)\s+([^\s(]*\(.*\) *${BONUS_DICE}＞ .*)`, 'g');

// フタリソウサの判定の結果「DT(3,7) ＞ 成功」「3AS10>=3[5](2,5,9) ＞ スペシャル（…）」（$1: 前の文、$2: 結果）。
// ログの本文では「>」が「&gt;」と書かれている
const FUTARISOUSA_RESULT = /^(.*?)(\d*(?:DT6?|AS(?:10)?)(?:(?:>|&gt;)=\d+)?(?:\[[\d,]+\])?\([\d,]+\) ＞ .*)/im;

// マギカロギアの結果「(2D6>=5) ＞ 12[6,6] ＞ 12 ＞ スペシャル(魔力1D6点か変調1つ回復) ＞ 闇の魔素2が発生」（$1: 前の文、$2: 結果）。
// スペシャルの説明の「(…)」のあとにも「＞」が続くため、最初の「(…) ＞」から枠にする
const MAGICALOGIA_RESULT = /^(.*?)(\([^()\n]*\) ＞(?<!＜[^＞\n]*＞) .*)/m;

// 整形するシステム（ほかのシステムは本文をそのまま出力する）
const FORMATTED_SYSTEMS = ['coc6', 'coc7', 'emoklore', 'insane', 'shinobigami', 'futarisousa', 'magicalogia'];

// 旧形式のログで、コマンドの次の行の先頭に書かれるシステム名
const OLD_FORMAT_DICE_TEXTS = { coc6: 'Cthulhu', coc7: 'Cthulhu7th' };

export default class LogRow {
  /**
   * コンストラクタ
   * @param {Object} log_row
   */
  constructor(log_row = null) {
    this._key        = this.paramFromObject(log_row, 'key');
    this._color      = this.paramFromObject(log_row, 'color');
    this._tab_name   = this.paramFromObject(log_row, 'tab_name');
    this._tab_type   = this.paramFromObject(log_row, 'tab_type');
    this._name       = this.paramFromObject(log_row, 'name');
    this._body       = this.paramFromObject(log_row, 'body');
    this._is_divider = this.paramFromObject(log_row, 'is_divider');
    this._dice_type  = this.paramFromObject(log_row, 'dice_type');
    this._is_oneline = this.paramFromObject(log_row, 'is_oneline');
    this._is_secret  = this.paramFromObject(log_row, 'is_secret');
    this._dice_rolls = this.paramFromObject(log_row, 'dice_rolls');
  }

  paramFromObject(log_row, param, initValue = null) {
    return (log_row == null || log_row[param] == null) ? initValue : log_row[param]
  }

  format(system, tabs, selectedOutputTabs, isHideSecretDice) {
    if(this.is_divider) {
      return `    <h2 id="key${this.key}" class="day">${this.body}</h2><hr class="day-line">
`
    }
    // 出力選択されていないタブの行は飛ばす
    if(!selectedOutputTabs.includes(this.replaced_tab_name)) return '';

    const body = this.formatBySystem(system, isHideSecretDice);
    return `      <div class="${this.class_name(tabs)}" style="color:${this.color};" tab-name="${this.htmlSpecialChars(this.tab_name)}">
        <span class="name-field"><span class="name"><span>${this.name}</span> :</span></span>
        <span class="text">${body}</span>
      </div>
`
  }

  htmlSpecialChars(unsafeText){
    var text = document.createTextNode(unsafeText);
    var p = document.createElement('p');
    p.appendChild(text);
    return p.innerHTML;
  }

  notFormat(selectedOutputTabs, isHideSecretDice, tabLang = null) {
    // 出力選択されていないタブの行は飛ばす
    if(!selectedOutputTabs.includes(this.replaced_tab_name)) return '';
    const body = (isHideSecretDice && this.is_secret) ? 'シークレットダイス' : this.body;
    
    return `    <p style="color:${this.color};">
      <span> [${this.tabName(tabLang)}]</span>
      <span>${this.name}</span> :
      <span>${body}</span>
    </p>
    
`
  }

  tabName(tabLang = null) {
    if(tabLang == 'japanese') return this.replaced_tab_name;
    if(tabLang == 'english') return this.replaced_eng_tab_name;
    return this.tab_name;
  }

  formatBySystem(system, isHideSecretDice) {
    if(isHideSecretDice && this.is_secret) return 'シークレットダイス';
    if(this.dice_rolls && FORMATTED_SYSTEMS.includes(system)) return this.formatRepeatRolls();
    const diceText = this.dice_type ? this.dice_type.class : '';
    if(system == "coc6" || system == "coc7") {
      if(this.is_oneline) {
        return this.body.replace(DICE_RESULT, `$1<br>\n<span class="dice ${diceText}">($2)$3＞ $4</span>`);
      } else {
        // 「Cthulhu : 」の空白を残す（整形したログを読み込み直したとき、この正規表現にまた一致させるため）
        const oldDiceText = OLD_FORMAT_DICE_TEXTS[system];
        return this.body.replace(new RegExp(`(.*)\\n${oldDiceText} : (.*)`), `$1<br>\n<span class="dice ${diceText}">${oldDiceText} : $2\n</span>`);
      }
    }
    if(system == "futarisousa" && FUTARISOUSA_RESULT.test(this.body)) {
      return this.body.replace(FUTARISOUSA_RESULT, `$1<br>\n<span class="dice ${diceText}">$2</span>`);
    }
    if(system == "magicalogia" && MAGICALOGIA_RESULT.test(this.body)) {
      return this.body.replace(MAGICALOGIA_RESULT, `$1<br>\n<span class="dice ${diceText}">$2</span>`);
    }
    if(FORMATTED_SYSTEMS.includes(system)) {
      const dareq = /(.*)\((.*)\) ＞ \((.*)\) ＞ (.*)/;
      if(dareq.test(this.body)) {
        return this.body.replace(dareq, `$1<br>\n<span class="dice ${diceText}">($2) ＞ ($3) ＞ $4</span>`);
      } else {
        return this.body.replace(DICE_RESULT, `$1<br>\n<span class="dice ${diceText}">($2)$3＞ $4</span>`);
      }
    }
    return this.body;
  }

  // 繰り返しロールを、コマンドの下に 1 回ずつ「#番号 (ダイス) ＞ 結果」の枠を並べて整形する。
  // 整形したログを読み込み直すと本文は「コマンド\n#1 (ダイス) ＞ 結果\n#2 …」になり、
  // 整形し直しても同じ出力になる
  formatRepeatRolls() {
    const { before, after } = this.splitRepeatRolls();
    const rolls = this.dice_rolls.map((roll) => {
      const diceText = roll.dice_type ? roll.dice_type.class : '';
      return `<br>\n<span class="dice ${diceText}">#${roll.number} ${roll.result}</span>`;
    });
    return `${before.trimEnd()}${rolls.join('')}${after}`;
  }

  // 繰り返しロールの本文を、最初の「#番号」より前（コマンド）と、最後の結果より後に分ける
  splitRepeatRolls() {
    const matches = [...this.body.matchAll(REPEAT_ROLL)];
    const first = matches[0];
    const last = matches[matches.length - 1];
    return {
      before: this.body.slice(0, first.index),
      after: this.body.slice(last.index + last[0].length),
    };
  }

  // ダイス結果の一覧に出す内容。繰り返しロールは 1 回ずつに分けて「コマンド #番号 結果」にする
  diceResultEntries() {
    if(!this.dice_rolls) return [{ dice_type: this.dice_type, body: this.body }];
    const command = this.splitRepeatRolls().before.trim();
    return this.dice_rolls.map(roll => ({
      dice_type: roll.dice_type,
      body: `${command} #${roll.number} ${roll.result}`,
    }));
  }

  class_name(tabs) {
    if(this.tab_name == 'メイン' || this.tab_name == 'main' || this.tab_name == null || this.tab_name == '') return '';
    if(this.tab_name == '雑談' || this.tab_name == 'other') return 'other';
    if(this.tab_name == '情報' || this.tab_name == 'info') return 'info';
    console.log(tabs)
    return `secret ${tabs.find(x => x.name == this.tab_name).key}`
  }
  
  /**
   * ObjectからLogRowクラスへ変換する
   * @param {Object} obj ログ行オブジェクト
   * @returns {LogRow} ログ行
   */
  static fromObject(obj = null) {
    return new LogRow(obj)
  }

  /**
   * key
   * @returns {string}
   */
  get key() { return this._key; }

  set key(value) { this._key = value; }

  /**
   * カラーコード
   * @returns {string}
   */
  get color() { return this._color; }

  set color(value) { this._color = value; }

  /**
   * タブ名
   * @returns {string}
   */
  get tab_name() { return this._tab_name; }

  set tab_name(value) { this._tab_name = value; }

  /**
   * 置換したタブ名
   * @returns {string}
   */
  get replaced_tab_name() {
    if(this._tab_name == 'main') return 'メイン';
    if(this._tab_name == 'info') return '情報';
    if(this._tab_name == 'other') return '雑談';
    return this._tab_name;
  }

  /**
   * 英語に置換したタブ名
   * @returns {string}
   */
  get replaced_eng_tab_name() {
    if(this._tab_name == 'メイン') return 'main';
    if(this._tab_name == '情報') return 'info';
    if(this._tab_name == '雑談') return 'other';
    return this._tab_name;
  }

  /**
   * タブタイプ
   * @returns {string}
   */
  get tab_type() { return this._tab_type; }

  set tab_type(value) { this._tab_type = value; }

  /**
   * 発言者名
   * @returns {string}
   */
  get name() { return this._name; }

  set name(value) { this._name = value; }

  /**
   * 本文
   * @returns {string}
   */
  get body() { return this._body; }

  set body(value) { this._body = value; }

  /**
   * 区切り行フラグ
   * @returns {boolean}
   */
  get is_divider() { return this._is_divider; }

  set is_divider(value) { this._is_divider = value; }

  /**
   * ダイス結果
   * @returns {string}
   */
  get dice_type() { return this._dice_type; }

  set dice_type(value) { this._dice_type = value; }

  /**
   * ダイス結果が一行か
   * @returns {boolean}
   */
  get is_oneline() { return this._is_oneline; }

  set is_oneline(value) { this._is_oneline = value; }

  /**
   * ダイス結果が一行か
   * @returns {boolean}
   */
  get is_secret() { return this._is_secret; }

  set is_secret(value) { this._is_secret = value; }

  /**
   * 繰り返しロール（x5 CCB<=50 など）の 1 回ずつの結果。繰り返しロールでなければ null
   * @returns {{number: string, result: string, dice_type: Object}[]|null}
   */
  get dice_rolls() { return this._dice_rolls; }

  set dice_rolls(value) { this._dice_rolls = value; }
}
