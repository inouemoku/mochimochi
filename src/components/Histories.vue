<template>
  <div>
    <small>
      <div>最終更新: {{ histories[0].date }} <el-button @click="drawer=true" link type="primary" size="small">更新履歴</el-button></div>
      <div class="mb-4">Twitter: <a href="https://twitter.com/inouemoku" target="_blank">@inouemoku</a></div>
    </small>
    <!-- 更新履歴。日付ごとにまとめてタイムラインにし、年が変わるところに見出しを入れる。
         1 件の文が長いときは「。」で区切って箇条書きにする -->
    <el-drawer v-model="drawer" title="更新履歴" :size="drawerSize" class="histories">
      <section v-for="year in years" :key="year.year" class="histories__year">
        <h3 class="histories__year-title">{{ year.year }}年</h3>
        <el-timeline>
          <el-timeline-item
            v-for="day in year.days"
            :key="day.date"
            :timestamp="day.label"
            placement="top"
            :type="day.isLatest ? 'primary' : ''"
            :hollow="!day.isLatest"
          >
            <span v-if="day.isLatest" class="histories__latest">最新</span>
            <ul class="histories__changes">
              <li v-for="(change, i) in day.changes" :key="i">{{ change }}</li>
            </ul>
          </el-timeline-item>
        </el-timeline>
      </section>
    </el-drawer>
  </div>
</template>

<script>
  // 曜日（日付の見出しに付ける）
  const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

  // 1 件の文を、「。」で区切って変更ごとに分ける（カッコの中の「。」では区切らない）
  function splitChanges(text) {
    const changes = [];
    let depth = 0;
    let current = '';
    for (const char of text) {
      if ('（(「'.includes(char)) depth++;
      if ('）)」'.includes(char)) depth = Math.max(0, depth - 1);
      if (char === '。' && depth === 0) {
        if (current.trim()) changes.push(current.trim());
        current = '';
        continue;
      }
      current += char;
    }
    if (current.trim()) changes.push(current.trim());
    return changes;
  }

  export default {
    name: "Histories",
    computed: {
      // 年ごと・日付ごとにまとめた履歴（新しい順）
      years() {
        const years = [];
        this.histories.forEach((history, index) => {
          const year = history.date.slice(0, 4);
          let group = years[years.length - 1];
          if (!group || group.year !== year) {
            group = { year, days: [] };
            years.push(group);
          }
          let day = group.days[group.days.length - 1];
          if (!day || day.date !== history.date) {
            const date = new Date(`${history.date}T00:00:00`);
            day = {
              date: history.date,
              label: `${date.getMonth() + 1}月${date.getDate()}日（${WEEKDAYS[date.getDay()]}）`,
              isLatest: index === 0,
              changes: [],
            };
            group.days.push(day);
          }
          day.changes.push(...splitChanges(history.text));
        });
        return years;
      },
      // 画面が狭いときは、ほぼ画面いっぱいに広げる
      drawerSize() {
        return window.innerWidth < 600 ? '90%' : '480px';
      },
    },
    data() {
      return {
        drawer: false,
        histories: [
          { date: '2026-12-21', text: 'ログの追加で、読み込み済みのログの続きと思われる行から最後までを、はじめから選んでおくようにした（その行まで自動で移動する）。新クトゥルフ神話TRPG(7版)のダイスが整形されない（枠・成功と失敗の色が付かない、繰り返しロールが1回ずつに分かれない）不具合修正。6版の抵抗表ロールの「自動成功」「自動失敗」を成功・失敗に、エモクロアの「確定失敗」を失敗に数えるようにした。フタリソウサ、マギカロギアに対応。ログ全文の行をクリックで選べるようにした（Shift+クリックで範囲、Ctrl+クリックで追加）。選んだ行はまとめて削除（Delete キーでも）・文字色の変更ができ、どれかを掴むとまとめて移動できる。「条件で選ぶ」で、発言者・タブ・本文の文字（部分一致・完全一致・空白の行）・ダイスの行かどうかを指定して行を選べるようにした。選んだ行は↑↓ボタンで順に移動できる。更新履歴を年・日付ごとに見やすくした' },
          { date: '2026-12-20', text: '最初のログをドロップするとき、場所によっては読み込まれない不具合修正。ページのどこにドロップしても読み込めるようにした' },
          { date: '2026-12-20', text: '「＜呪文名＞」のようにカッコで囲んだ文がダイスとして整形される不具合修正' },
          { date: '2026-12-19', text: '画面の色を緑にし、操作のボタンを画面の上に固定した。設定を「設定」「ダイス結果」のタブに分け、設定の中を「出力」「見た目」にまとめた。「プレビュー」で、ダウンロードされるファイルの見た目を確認できる。発言者の文字色は、まとめても1行ずつでも、選びながら変えられる（キャンセルや元の色に戻すこともできる）。ログ全文の行と見出しの行を見やすくし、行のドラッグを滑らかにし、ヘッダーのリンクから見出しへ移動できるようにした。発言者の色で、ログの途中で変えた色の丸を押すと、その色の行へ移動する。ダイス結果を発言者ごと・結果ごとの表にし、成功率、判定の付かないロールの「その他」、結果・技能・ロールのコピー、ログ全文のその行への移動を追加した。ログファイルはページのどこにドロップしても読み込め、読み込んだあとならログの追加になる。読み込んだあとにシステムを変えたら、ダイスの判定とタイトルを合わせ直すようにし、読み込むとシステムが6版に戻る不具合を直した' },
          { date: '2026-12-11', text: 'ログ全文の操作（見出しの追加・削除・編集、行の削除・並べ替え、タブをまとめる、ログの追加）を Ctrl+Z（Mac は ⌘+Z）で元に戻せるようにした。やり直しは Ctrl+Shift+Z（⌘+Shift+Z）か Ctrl+Y。行の削除は確認せずにすぐ削除するようにした' },
          { date: '2026-12-11', text: '「x5 CCB<=50」のような繰り返しロールを、1回ずつ枠を付けて整形し、ダイス結果でも1回ずつ数えるようにした' },
          { date: '2026-12-11', text: '「(黒)の場合…＜POW×3＞ をロール」のような普通の発言がダイスとして整形される不具合、整形したログを読み込み直すたびにその枠が増える不具合修正' },
          { date: '2026-12-10', text: '旧形式のクトゥルフ神話TRPG(6版)のログを整形すると「Cthulhu :」がダイスの結果と別の行に残る不具合修正' },
          { date: '2026-12-10', text: '大きいログの読み込みと編集を軽くした。読み込み中の表示を追加' },
          { date: '2026-12-10', text: '内部の仕組みを新しくした（Vue 3）。見出しを追加するとシークレットダイスの表示がずれる不具合修正' },
          { date: '2026-12-10', text: '整形したログを読み込むと、追加したタブの色が反映されない・ずれる不具合修正' },
          { date: '2026-04-06', text: '追加したタブの色が反映されない不具合修正' },
          { date: '2026-04-04', text: 'メイン/情報/雑談の背景色と本文の文字色を変更できる機能を追加' },
          { date: '2025-09-20', text: 'エモクロアTRPGの新しい形式のダイス結果に対応' },
          { date: '2024-07-28', text: '整形しないでダウンロードでタブ名を旧/新それぞれの表記に寄せられる機能を追加' },
          { date: '2024-07-23', text: '整形しないでダウンロードするとメイン/情報/雑談タブが消えてしまう不具合修正' },
          { date: '2024-07-12', text: 'タブ設定で選択していないタブが出力される不具合修正' },
          { date: '2024-07-03', text: 'タブ名の変更に対応' },
          { date: '2024-04-29', text: 'ヘッダーの内容が反映されない不具合修正' },
          { date: '2024-03-25', text: '新クトゥルフ神話TRPG(7版)に対応' },
          { date: '2024-03-23', text: '行を削除できるように変更' },
          { date: '2024-03-23', text: 'ログを追加で読み込めるように変更' },
          { date: '2024-01-27', text: '整形したログを読み込んだ時に複数の改行があると消去されてしまうのを修正' },
          { date: '2024-01-26', text: 'タイトルが反映されないのを修正' },
          { date: '2024-01-25', text: '選択したタブ以外も出力されてしまうのを修正' },
          { date: '2024-01-23', text: '整形したログを整形するとダイス表示がおかしくなるのを修正' },
          { date: '2023-09-11', text: 'タブごとに行をまとめる時に他のタブも巻き込めるように変更' },
          { date: '2023-06-19', text: '整形したログを再度読み込めるように変更' },
          { date: '2023-03-26', text: 'タブごとに行をまとめる機能を追加' },
          { date: '2022-10-26', text: '整形しないでダウンロードする機能を追加' },
          { date: '2022-09-06', text: '本文の順序入れ替え時にフォーム部分が反応しないように修正' },
          { date: '2022-05-30', text: 'シークレットダイスの判定を修正' },
          { date: '2022-05-20', text: 'シークレットダイスの判定を修正' },
          { date: '2022-05-07', text: 'インセイン、シノビガミに対応' },
          { date: '2022-04-26', text: 'シークレットダイスの結果を隠せるように変更' },
          { date: '2022-04-22', text: '出力するタブを選択できるように変更' },
          { date: '2022-02-06', text: 'タブ色設定の初期色を変更' },
          { date: '2021-09-14', text: 'ヘッダーのタイトル色が変更されないのを修正' },
          { date: '2021-06-27', text: '背景色が編集パネルに反映されるように変更' },
          { date: '2021-06-06', text: 'ダイス結果を名前で絞り込めるように変更' },
          { date: '2021-03-29', text: 'エモクロアTRPGに対応' },
          { date: '2021-03-15', text: 'リンクが効かない不具合の修正' },
          { date: '2021-03-13', text: '本文の順序を入れ替える機能を追加' },
          { date: '2021-02-27', text: '一行のダイス結果表記に対応' },
          { date: '2021-02-23', text: '公開' }
        ]
      }
    }
  }
</script>
<style>
/* 更新履歴のドロワー（el-drawer は body に置かれるため、scoped にしない） */
.histories .el-drawer__header {
  margin-bottom: 0;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.histories .el-drawer__body {
  padding: 8px 24px 24px;
}
.histories__year + .histories__year {
  margin-top: 8px;
}
/* 年の見出し。スクロールしても今どの年かが分かるよう、上に留める */
.histories__year-title {
  position: sticky;
  top: 0;
  z-index: 1;
  margin: 0 0 12px;
  padding: 12px 0 6px;
  font-size: 15px;
  font-weight: bold;
  color: var(--el-color-primary);
  background-color: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.histories .el-timeline {
  padding-left: 2px;
}
.histories .el-timeline-item__timestamp {
  font-size: 13px;
  font-weight: bold;
  color: var(--el-text-color-primary);
}
.histories__latest {
  display: inline-block;
  margin-bottom: 4px;
  padding: 0 8px;
  font-size: 11px;
  line-height: 18px;
  color: #fff;
  background-color: var(--el-color-primary);
  border-radius: 9px;
}
.histories__changes {
  margin: 0;
  padding-left: 1.1em;
  font-size: 13px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}
.histories__changes li + li {
  margin-top: 4px;
}
</style>
