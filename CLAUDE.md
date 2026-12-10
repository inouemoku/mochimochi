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
- Vue 3 / Vite / TypeScript への移行や、新しいライブラリの追加は、指示がない限り行わない。

## コマンド

```
npm install       # 依存関係のインストール
npm run serve     # 開発サーバー起動
npm run build     # 本番ビルド（出力先は docs/）
npm run lint      # Lint
```

- Node 17 以上で webpack 4 のビルドが `ERR_OSSL_EVP_UNSUPPORTED` で失敗する場合は、`NODE_OPTIONS=--openssl-legacy-provider` を付けて実行する。
- テストはない。変更後は `npm run lint` と `npm run build` が通ることを確認する。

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
- 公開には `npm run build` を実行し、`src/` の変更と `docs/` の成果物を **同じコミット** に含める。
- ファイル名にハッシュが付くため、ビルドのたびに `docs/js/app.*.js` などが入れ替わる。古い成果物が削除されるのは正常。
- `docs/` 内のファイルを直接編集しない。必ず `src/` を変更してビルドし直す。
- 相対パス（`publicPath: './'`）で配信しているため、アセットを絶対パス（`/xxx`）で参照しない。
- バックエンドや API キーを必要とする機能は追加できない。外部サービスへの通信も原則行わない（ログはユーザーの手元から外に出さない）。

## 開発上のルール

- 既存のコードスタイルに合わせる（Options API、mixins、`src/classes` のクラス）。
- 対応 TRPG システム（現在は coc6 / coc7 / emoklore / insane / shinobigami / other）を追加・変更するときは、`src/mixins/common.js` の `systems` と `src/mixins/analyze.js` のダイス判定を合わせて更新する。
- ココフォリアのログ形式は、旧形式と新形式（タブ名の表記など）の両方に対応している。解析処理を変更するときは、どちらの形式も壊さないようにする。
- ユーザーから見える機能追加や不具合修正をしたら、`src/components/Histories.vue` の `histories` の **先頭** に `{ date: 'YYYY-MM-DD', text: '変更内容' }` を追加する（先頭の日付が「最終更新」として表示される）。
- 依存パッケージは npm で管理する（`package-lock.json`）。

## コミット

- コミットメッセージは日本語で、変更内容を簡潔に 1 行で書く（例: 「追加したタブの色が反映されない不具合修正」）。
- コミットやプッシュは、ユーザーに頼まれたときだけ行う。
