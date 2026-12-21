// ログの解析・整形結果のスナップショットテスト
// tests/fixtures 以下のログを読み込み、画面でファイルを読み込んだときと同じ流れで解析・出力する。
// 移行やリファクタリングの前後で結果が変わっていないことを確かめるためのもの。
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';
// describe・it・expect・beforeAll・afterAll・vi は import せず、vitest が用意するグローバルを使う
// （理由は vite.config.js の test.globals を参照）
import analyze from '../src/mixins/analyze';
import common from '../src/mixins/common';
import LogRow from '../src/classes/log_row';

const fixturesDir = join(__dirname, 'fixtures');
const formats = ['old', 'new', 'mochimochi'];

// コンポーネントの代わりに、mixin のメソッドと選択中のシステムを持つオブジェクトを作る
function createContext(systemKey) {
  const { systems } = common.data();
  const system = systems.find((s) => s.key === systemKey);
  if (!system) throw new Error(`不明なシステム: ${systemKey}`);
  return { ...analyze.methods, system };
}

// CcfoliaFormatter.vue の analyzeHtmlFirst と同じ流れで解析する
function analyzeHtml(html, context, title) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const isMochiMochi = doc.getElementsByClassName('main').length > 0;
  const result = isMochiMochi ? context.analyzeHtmlMochiMochi(doc) : context.analyzeHtmlCcfolia(doc);
  result.ccfoliaLog.system = context.system.key;
  if (result.ccfoliaLog.title === '') result.ccfoliaLog.title = title;
  return result;
}

// スナップショット用に、解析結果を比較しやすい形にする
function toPlain({ ccfoliaLog, names, selectedNameTabs, uniqTabs }) {
  return {
    title: ccfoliaLog.title,
    system: ccfoliaLog.system,
    header_color1: ccfoliaLog.header_color1,
    header_color2: ccfoliaLog.header_color2,
    link_color: ccfoliaLog.link_color,
    divider_color: ccfoliaLog.divider_color,
    is_change_default_body_color: ccfoliaLog.is_change_default_body_color,
    default_body_color: ccfoliaLog.default_body_color,
    tabs: ccfoliaLog.tabs,
    names,
    selectedNameTabs,
    uniqTabs,
    rows: ccfoliaLog.rows.map((row) => ({
      key: row.key,
      is_divider: row.is_divider,
      color: row.color,
      tab_name: row.tab_name,
      replaced_tab_name: row.replaced_tab_name,
      name: row.name,
      body: row.body,
      dice_type: row.dice_type,
      is_oneline: row.is_oneline,
      is_secret: row.is_secret,
      dice_rolls: row.dice_rolls,
    })),
  };
}

const fixtures = formats.flatMap((format) =>
  readdirSync(join(fixturesDir, format))
    .filter((file) => file.endsWith('.html'))
    .map((file) => ({ format, file, name: basename(file, '.html') })),
);

beforeAll(() => {
  // 解析・整形処理の中のデバッグ用 console.log を抑える
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterAll(() => {
  vi.restoreAllMocks();
});

describe('ダイスの判定', () => {
  const judge = (body) => {
    const row = LogRow.fromObject({ body });
    createContext('coc6').judgeDiceRows([row]);
    return row.formatBySystem('coc6', false);
  };

  it('「＜呪文名(基本000p)＞」はダイスとして整形しない', () => {
    const body = '【NPC(詳細)】<br><br>＜テスト呪文(基本000p)＞ <br>実行毎に-1MP';
    expect(judge(body)).toBe(body);
  });

  it('技能名が＜＞で囲まれていても、ダイスは整形する', () => {
    expect(judge('CCB&lt;=50 ＜目星＞ (1D100&lt;=50) ＞ 25 ＞ 成功'))
      .toBe('CCB&lt;=50 ＜目星＞ <br>\n<span class="dice success">(1D100&lt;=50) ＞ 25 ＞ 成功</span>');
  });

  // BCDice の出力のうち、定義に足した結果
  const judgeType = (systemKey, body) => {
    const row = LogRow.fromObject({ body });
    createContext(systemKey).judgeDiceRows([row]);
    return row.dice_type?.resultKey;
  };

  it('6版の抵抗表ロールの「自動成功」「自動失敗」を判定する', () => {
    expect(judgeType('coc6', 'RESB(12) (1d100&lt;=110) ＞ 自動成功')).toBe('success');
    expect(judgeType('coc6', 'RESB(-10) (1d100&lt;=0) ＞ 自動失敗')).toBe('failed');
  });

  it('エモクロアのダイスの数が 0 以下のときの「確定失敗」を判定する', () => {
    expect(judgeType('emoklore', '1DM&lt;=5E-1 (1DM&lt;=5E-1) ＞ ダイス数が0以下 ＞ 確定失敗')).toBe('failed');
  });

  it('7版の「ボーナス・ペナルティダイス」の入ったロールを整形し、整形したログを読み込み直しても同じになる', () => {
    const body = 'CC1&lt;=60 【図書館】 (1D100&lt;=60) ボーナス・ペナルティダイス[1] ＞ 45, 75 ＞ 45 ＞ レギュラー成功';
    const row = LogRow.fromObject({ body });
    createContext('coc7').judgeDiceRows([row]);
    expect(row.dice_type.resultKey).toBe('regular_success');
    const formatted = row.formatBySystem('coc7', false);
    expect(formatted).toBe('CC1&lt;=60 【図書館】 <br>\n<span class="dice success">(1D100&lt;=60) ボーナス・ペナルティダイス[1] ＞ 45, 75 ＞ 45 ＞ レギュラー成功</span>');
    // 整形済みのログを読み込み直したときと同じく、枠を外した本文から整形し直す
    const reread = LogRow.fromObject({ body: formatted.replace(/<br>\n<span class="dice[^"]*">(.*)<\/span>/, '$1') });
    createContext('coc7').judgeDiceRows([reread]);
    expect(reread.formatBySystem('coc7', false)).toBe(formatted);
  });
});

describe.each(fixtures)('$format/$file', ({ format, file, name }) => {
  const systemKey = name.split('-')[0];
  const snapshotBase = `__snapshots__/${format}/${name}`;
  const html = readFileSync(join(fixturesDir, format, file), 'utf8');

  const parse = () => {
    const context = createContext(systemKey);
    return { context, result: analyzeHtml(html, context, `${context.system.prefix}${name}`) };
  };

  it('解析結果', () => {
    const { result } = parse();
    expect(toPlain(result)).toMatchSnapshot();
  });

  it('整形', async () => {
    const { result } = parse();
    const output = result.ccfoliaLog.format(result.uniqTabs, false);
    await expect(output).toMatchFileSnapshot(`${snapshotBase}.format.html`);
  });

  it('整形（シークレットダイスを隠す）', async () => {
    const { result } = parse();
    const output = result.ccfoliaLog.format(result.uniqTabs, true);
    await expect(output).toMatchFileSnapshot(`${snapshotBase}.format-hide-secret.html`);
  });

  it('整形しないでダウンロード', async () => {
    const { result } = parse();
    const output = result.ccfoliaLog.notFormat(result.uniqTabs, false);
    await expect(output).toMatchFileSnapshot(`${snapshotBase}.not-format.html`);
  });

  it('整形しないでダウンロード（タブ名を日本語に寄せる）', async () => {
    const { result } = parse();
    const output = result.ccfoliaLog.notFormat(result.uniqTabs, false, 'japanese');
    await expect(output).toMatchFileSnapshot(`${snapshotBase}.not-format-japanese.html`);
  });

  it('整形しないでダウンロード（タブ名を英語に寄せる）', async () => {
    const { result } = parse();
    const output = result.ccfoliaLog.notFormat(result.uniqTabs, false, 'english');
    await expect(output).toMatchFileSnapshot(`${snapshotBase}.not-format-english.html`);
  });

  // CcfoliaFormatter.vue の selectSystem と同じく、読み込んだあとにシステムを変えて判定し直す
  it.each(['other', 'emoklore'])('%s で読み込んでからシステムを変えると、そのシステムで読み込んだときと同じになる', (otherKey) => {
    // names・selectedNameTabs は読み込んだときの一覧で、画面では使っていないため比べない
    const plain = (r) => {
      const { names, selectedNameTabs, ...rest } = toPlain(r); // eslint-disable-line no-unused-vars
      return rest;
    };
    const expected = plain(parse().result);
    const result = analyzeHtml(html, createContext(otherKey), `${createContext(systemKey).system.prefix}${name}`);
    const context = createContext(systemKey);
    context.judgeDiceRows(result.ccfoliaLog.rows);
    result.ccfoliaLog.system = systemKey;
    expect(plain(result)).toEqual(expected);
  });

  it('整形したログを再度読み込んだ解析結果', () => {
    const { context, result } = parse();
    const output = result.ccfoliaLog.format(result.uniqTabs, false);
    expect(toPlain(analyzeHtml(output, context, ''))).toMatchSnapshot();
  });
});
