# CLAUDE.md

## 言語

- ユーザーとのやり取り、コード内コメント、コミットメッセージはすべて **日本語** で書く。
- UI に表示する文言も日本語で書く。

## プロジェクト概要

MochiMochi は、ココフォリア（TRPG オンラインセッションツール）から出力したログ HTML を読み込み、整形・ダウンロードするための Web アプリ。
サーバーを持たない静的サイトとして **GitHub Pages** で公開しており、処理はすべてブラウザ内で完結する。

## 技術スタック

- Vue 2（Options API）＋ Vue CLI 4（webpack 4）
- UI: Element UI（日本語ロケール）、Bootstrap 4 / BootstrapVue、vuedraggable
- Lint: ESLint（`plugin:vue/essential` + `eslint:recommended`）
- テスト: Vitest + happy-dom（アプリのビルドとは独立して動く）
- Vue 3 / Vite / TypeScript への移行や、新しいライブラリの追加は、指示がない限り行わない。

## パッケージ管理

- **yarn v1（`yarn.lock`）** で管理する。npm は使わない（`package-lock.json` は置かない）。
  - npm で入れると依存のバージョンが変わり、`browserslist` が上がって `??` などが変換されなくなり、webpack 4 のビルドが壊れる。
- yarn が入っていない環境では `npx yarn@1 <コマンド>` で実行する。
- yarn v1 は peer dependency を自動で入れないため、Vitest が必要とする `vite` は devDependencies に明示している。

## コマンド

```
yarn install --frozen-lockfile  # 依存関係のインストール
yarn serve                      # 開発サーバー起動
yarn build                      # 本番ビルド（出力先は docs/）
yarn lint --no-fix              # Lint（--no-fix を付けないと自動修正される）
yarn test                       # テスト
yarn test:update                # スナップショットを更新
```

- Node 17 以上では webpack 4 のビルドが `ERR_OSSL_EVP_UNSUPPORTED` で失敗するため、`NODE_OPTIONS=--openssl-legacy-provider` を付けて実行する。
- 変更後は `yarn test`・`yarn lint --no-fix`・`yarn build` が通ることを確認する。
- 動作確認のためだけにビルドするときは、`docs/` を上書きしないよう `npx vue-cli-service build --dest <一時フォルダ>` で出力先を変える。

## テスト

- `tests/format.test.js` — `tests/fixtures/` のログを、画面でファイルを読み込んだときと同じ流れで解析・出力し、結果をスナップショットと比べる。
  - 解析結果は `tests/__snapshots__/format.test.js.snap`、出力 HTML は `tests/__snapshots__/<形式>/<名前>.*.html` に保存される。
- `tests/fixtures/` — テスト用のログ（`old/` 旧形式、`new/` 新形式、`mochimochi/` 整形済み）。詳細は `tests/fixtures/README.md`。
  - 実際のセッションのログは置かない。名前と本文を書き換えた短いログだけを置く。
- `tests/setup.js` — happy-dom とブラウザの違い（`Attr.nodeValue`、`innerText`、`style.color` の形式）を補正している。
  - テストで不具合らしい動きが出たら、アプリの不具合と決める前に、ブラウザ（ヘッドレス Chrome など）でも同じになるか確かめる。
- スナップショットの差分は、意図した変更かどうかを確認してから `yarn test:update` で更新する。リファクタリングや移行では差分が出てはいけない。

## ディレクトリ構成

- `src/main.js` — エントリポイント（Element UI などの登録）
- `src/App.vue` — ページの外枠
- `src/components/CcfoliaFormatter.vue` — メイン画面。他のコンポーネントをまとめる
  - `SystemForm` / `HeaderSetting` / `TabSetting` / `LogEditor` / `LogSeconds` / `DiceResult` / `Histories`
- `src/classes/ccfolia_log.js` — ログ全体を表すクラス（設定値と出力 HTML の生成）
- `src/classes/log_row.js` — ログ 1 行を表すクラス
- `src/mixins/analyze.js` — ココフォリアのログ HTML の解析、ダイス結果の判定
- `src/mixins/common.js` — 共通定数（色のプリセット、対応 TRPG システムとダイス判定の定義）
- `public/` — 静的ファイル（`index.html`、favicon など）
- `docs/` — **ビルド成果物**。GitHub Pages の公開元

## GitHub Pages での公開

- `vue.config.js` で `outputDir: 'docs'`、`publicPath: './'` を指定している。GitHub Pages は main ブランチの `docs/` を配信する。
- 公開には `yarn build` を実行し、`src/` の変更と `docs/` の成果物を **同じコミット** に含める。
- ファイル名にハッシュが付くため、ビルドのたびに `docs/js/app.*.js` などが入れ替わる。古い成果物が削除されるのは正常。
- `docs/` 内のファイルを直接編集しない。必ず `src/` を変更してビルドし直す。
- 相対パス（`publicPath: './'`）で配信しているため、アセットを絶対パス（`/xxx`）で参照しない。
- バックエンドや API キーを必要とする機能は追加できない。外部サービスへの通信も原則行わない（ログはユーザーの手元から外に出さない）。

## 開発上のルール

- 既存のコードスタイルに合わせる（Options API、mixins、`src/classes` のクラス）。
- 対応 TRPG システム（現在は coc6 / coc7 / emoklore / insane / shinobigami / other）を追加・変更するときは、`src/mixins/common.js` の `systems` と `src/mixins/analyze.js` のダイス判定を合わせて更新する。
- ココフォリアのログ形式は、旧形式と新形式（タブ名の表記など）の両方に対応している。解析処理を変更するときは、どちらの形式も壊さないようにする。
- ユーザーから見える機能追加や不具合修正をしたら、`src/components/Histories.vue` の `histories` の **先頭** に `{ date: 'YYYY-MM-DD', text: '変更内容' }` を追加する（先頭の日付が「最終更新」として表示される）。

## コミット

- コミットメッセージは日本語で、変更内容を簡潔に 1 行で書く（例: 「追加したタブの色が反映されない不具合修正」）。
- コミットやプッシュは、ユーザーに頼まれたときだけ行う。
