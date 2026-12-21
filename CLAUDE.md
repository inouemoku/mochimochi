# CLAUDE.md

## 言語

- ユーザーとのやり取り、コード内コメント、コミットメッセージはすべて **日本語** で書く。
- UI に表示する文言も日本語で書く。

## プロジェクト概要

MochiMochi は、ココフォリア（TRPG オンラインセッションツール）から出力したログ HTML を読み込み、整形・ダウンロードするための Web アプリ。
サーバーを持たない静的サイトとして **GitHub Pages** で公開しており、処理はすべてブラウザ内で完結する。

## 技術スタック

- Vue 3（Options API）＋ Vite
- UI: Element Plus（日本語ロケール。`unplugin-vue-components` で使うコンポーネントだけ読み込む）、Bootstrap 4（CSS のみ）、vuedraggable 4（Vue 3 版）
- Lint: ESLint 9（`eslint.config.js`。`flat/essential` + `eslint:recommended`）
- テスト: Vitest + happy-dom（設定は `vite.config.js` の `test`）
- TypeScript への移行や、新しいライブラリの追加は、指示がない限り行わない。

## パッケージ管理

- **yarn v1（`yarn.lock`）** で管理する。npm は使わない（`package-lock.json` は置かない）。
- yarn が入っていない環境では `npx yarn@1 <コマンド>` で実行する。
- yarn v1 は peer dependency を自動で入れないため、必要なもの（`vite`、`vue-eslint-parser` など）は package.json に明示している。

## コマンド

```
yarn install --frozen-lockfile  # 依存関係のインストール
yarn serve                      # 開発サーバー起動
yarn build                      # 本番ビルド（出力先は docs/）
yarn preview                    # ビルド結果（docs/）をローカルで確認
yarn lint                       # Lint
yarn test                       # テスト
yarn test:update                # スナップショットを更新
```

- 変更後は `yarn test`・`yarn lint`・`yarn build` が通ることを確認する。
- 動作確認のためだけにビルドするときは、`docs/` を上書きしないよう `npx vite build --outDir <一時フォルダ> --emptyOutDir` で出力先を変える。
- 画面の変更は、テストだけでなく実際のブラウザでも確認する（`yarn serve` で開き、コンソールに Vue / Element Plus の警告が出ていないかも見る）。

## テスト

- `tests/format.test.js` — `tests/fixtures/` のログを、画面でファイルを読み込んだときと同じ流れで解析・出力し、結果をスナップショットと比べる。
  - 解析結果は `tests/__snapshots__/format.test.js.snap`、出力 HTML は `tests/__snapshots__/<形式>/<名前>.*.html` に保存される。
- `tests/fixtures/` — テスト用のログ（`old/` 旧形式、`new/` 新形式、`mochimochi/` 整形済み）。詳細は `tests/fixtures/README.md`。
  - 実際のセッションのログは置かない。名前と本文を書き換えた短いログだけを置く。
- `tests/setup.js` — happy-dom とブラウザの違い（`style.color` の形式）を補正している。
  - happy-dom の `innerText` と `Attr.nodeValue` はブラウザと違う値を返すため、解析処理では使わず `textContent` と `getAttribute` を使う。
  - テストで不具合らしい動きが出たら、アプリの不具合と決める前に、ブラウザ（ヘッドレス Chrome など）でも同じになるか確かめる。
- テストでは `'vitest'` を import せず、グローバルの `describe`・`it`・`expect`・`vi` などを使う（`test.globals: true`）。Windows で小文字のドライブ文字から起動すると vitest が二重に読み込まれ、「Vitest failed to find the runner」で失敗するため。
- スナップショットの差分は、意図した変更かどうかを確認してから `yarn test:update` で更新する。リファクタリングや移行では差分が出てはいけない。

## ディレクトリ構成

- `index.html` — ページの HTML（Vite のエントリ。OGP や Google Analytics のタグもここ）
- `src/main.js` — エントリポイント（使うアイコンの登録）
- `src/App.vue` — ページの外枠（`el-config-provider` で Element Plus の日本語ロケールを設定）
- `src/components/CcfoliaFormatter.vue` — メイン画面。他のコンポーネントをまとめる
  - `SystemForm` / `OutputSetting`（出力するタブ）/ `HeaderSetting`・`TabSetting`（見た目）/ `SpeakerColorSetting`（この 4 つは「設定」タブに並べる） / `LogEditor` / `LogSeconds` / `DiceResult` / `Histories` / `LogPreview`（整形結果を iframe で表示する）
  - `ColorField` — 設定の色選択。選んでいる途中の色もすぐ反映し、「OK」で確定、キャンセル・外のクリック・Esc で開く前の色に戻す（el-color-picker は OK を押すまで反映されず、確定せずに閉じたことも分からないため自作している）
  - `TabCheckboxGroup` — 「すべて」付きのタブの選択（出力するタブとダイス結果の対象のタブで使う）
  - `SelectByCondition` — ログ全文の「条件で選ぶ」のダイアログ（発言者・タブ・本文の文字〈部分一致・完全一致・空白の行〉・行の種類で行を選ぶ）。ログ全文の行の選択（クリック・Shift・Ctrl）と一括操作（削除・文字色・まとめて移動）は `LogEditor` にある
- `src/classes/ccfolia_log.js` — ログ全体を表すクラス（設定値と出力 HTML の生成）
- `src/classes/log_row.js` — ログ 1 行を表すクラス
- `src/classes/color_code.js` — 入力された文字列を色コード（`#rrggbb`）として読む
- `src/classes/dice_summary.js` — ダイス結果の集計（発言者ごと・結果ごとの回数、成功率、コピー用のテキスト、ロールの本文からの技能名の取り出し）
- `src/classes/row_condition.js` — 「条件で選ぶ」で行が条件に当てはまるかの判定（本文はタグを外した見えている文字で比べる）
- `src/classes/log_continuation.js` — ログの追加で、追加するログのどこからが読み込み済みのログの続きかを探す（末尾の行と同じ並びを探す）
- `src/mixins/analyze.js` — ココフォリアのログ HTML の解析、ダイス結果の判定
- `src/mixins/common.js` — 共通定数（色のプリセット、対応 TRPG システムとダイス判定の定義）
- `src/styles/theme.css` — 画面の配色（favicon のふくろうに合わせた緑）。Element Plus の色は CSS 変数で上書きしているため、コンポーネントの CSS にも色を直接書かず `var(--el-color-primary)` などを使う。塗りつぶしの緑のボタン（`type="primary"`）は、ここで葉っぱの形（向かい合う角だけ丸める）にしている
- `src/styles/log-row.css` — ログの 1 行の見た目（ログ全文と、ログの追加のダイアログで共通）
- `src/styles/color-panel.css` — 色の選択のパネルの見た目（ColorField と、ログ全文の名前の色の選択で共通。el-popover の popper-class に `mochi-color-popper` を付けて使う）
- `public/` — そのまま docs/ にコピーされる静的ファイル。`image.png`（ふくろうの透過画像）はタイトル横の画像に、`mochimochi.png`（同じ画像に背景色を付けたもの）は X などのカード（OGP）に使う。`favicon.ico` は `image.png` を 16・32・48px に縮めて作っている（画像を差し替えたら favicon も作り直す）
- `vite.config.js` — ビルド（出力先 docs/、相対パス）とテストの設定
- `docs/` — **ビルド成果物**。GitHub Pages の公開元

## GitHub Pages での公開

- `vite.config.js` で `build.outDir: 'docs'`、`base: './'` を指定している。GitHub Pages は main ブランチの `docs/` を配信する。
- 公開には `yarn build` を実行し、`src/` の変更と `docs/` の成果物を **同じコミット** に含める。
- ファイル名にハッシュが付くため、ビルドのたびに `docs/assets/index-*.js` などが入れ替わる。古い成果物が削除されるのは正常。
- `docs/` 内のファイルを直接編集しない。必ず `src/` を変更してビルドし直す。
- 相対パス（`base: './'`）で配信しているため、アセットを絶対パス（`/xxx`）で参照しない。ただし `index.html` のカード（`og:image`・`twitter:image`）の画像は、X などが読めるよう `https://inouemoku.github.io/mochimochi/mochimochi.png` と完全な URL で書く。
- バックエンドや API キーを必要とする機能は追加できない。外部サービスへの通信も原則行わない（ログはユーザーの手元から外に出さない）。

## 開発上のルール

- 既存のコードスタイルに合わせる（Options API、mixins、`src/classes` のクラス）。
- Element Plus のコンポーネントは、テンプレートに書けば自動で読み込まれる（import 不要）。テンプレート外で使う API（`ElMessage` など）は自動で読み込まれないため、`import { ElMessage } from 'element-plus'` と CSS（`element-plus/es/components/message/style/css`）を明示して読み込む。`this.$message` などのグローバル API は使えない。
- Element Plus のアイコンは `icon="Delete"` のように名前で指定している。新しいアイコンを使うときは `src/main.js` の登録に追加する（全アイコンを登録するとバンドルが大きくなる）。
- ログの 1 行ごとに描く部分（`LogEditor.vue`・`LogSeconds.vue` の行）には Element Plus のコンポーネントを置かない。ログは 1 万行近くになることがあり、コンポーネントの数だけ表示が重くなる。el-button などと同じクラスを付けた普通の要素で描く（アイコンは SVG を直接書く）。
- ログ全文の行を変更する操作は、Ctrl+Z で元に戻せるよう履歴（`src/classes/edit_history.js`）に記録する。`LogEditor.vue` では `editRows(操作名, 変更処理)` で囲む。履歴は行の参照を持つだけなので、見出し以外の行の中身を画面で書き換える機能を足すときは、記録する内容も見直す（文字色は `changeRowsColor` で変える前の色を覚えている。色を選びながら行に反映する場合は、確定したときに `rowsColorEntry` や `changeRowsColor` で 1 件だけ記録する。色を選んでいる途中に Ctrl+Z を押されたら、元に戻す前に途中の色を戻して閉じる）。
- `v-for` やドラッグで並べ替える行の key に配列の位置（index）を使わない。行を挿入・並べ替えたときに表示がずれる（`LogEditor.vue` の `rowKey` を参照）。
- 対応 TRPG システム（現在は coc6 / coc7 / emoklore / insane / shinobigami / futarisousa / magicalogia / other）を追加・変更するときは、`src/mixins/common.js` の `systems` と `src/mixins/analyze.js` のダイス判定を合わせて更新する。ログを読み込んだあとにシステムを変えたときは、本文から判定し直している（`judgeDiceRows`）ため、判定は本文だけから決まるようにする。
- ココフォリアのログ形式は、旧形式と新形式（タブ名の表記など）の両方に対応している。解析処理を変更するときは、どちらの形式も壊さないようにする。
- ユーザーから見える機能追加や不具合修正をしたら、`src/components/Histories.vue` の `histories` の **先頭** に `{ date: 'YYYY-MM-DD', text: '変更内容' }` を追加する（先頭の日付が「最終更新」として表示される）。

## コミット

- コミットメッセージは日本語で、変更内容を簡潔に 1 行で書く（例: 「追加したタブの色が反映されない不具合修正」）。
- コミットやプッシュは、ユーザーに頼まれたときだけ行う。
