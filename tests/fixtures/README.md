# テスト用ココフォリアログ

移行前後で解析・整形結果が変わらないことを確かめるスナップショットテストの入力データ。

## 配置

- `old/` — 旧形式のココフォリアログ
- `new/` — 新形式のココフォリアログ
- `mochimochi/` — MochiMochi で整形済みのログ（整形済みログの再読み込み `analyzeHtmlMochiMochi` 用）

## ファイル名

`<システム>.html` とする。システムは `src/mixins/common.js` の `systems` の key に合わせる。

- `coc6.html` / `coc7.html` / `emoklore.html` / `insane.html` / `shinobigami.html` / `futarisousa.html` / `magicalogia.html` / `other.html`

同じシステムで複数用意する場合は `coc6-secret.html` のように後ろに説明を付ける。

## 注意

- リポジトリに含めるため、キャラクター名・発言などは匿名化したものを置く。
- 本文を書き換えるときも、タグ・属性・改行・空白などの書式は出力されたままの形を保つ（解析処理が書式に依存しているため）。
