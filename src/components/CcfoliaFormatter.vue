<template>
  <div>
    <el-form ref="ccfoliaLog" :model="ccfoliaLog" class="mb-5">
      <!-- システム・ファイル・ダウンロードの操作。スクロールしても画面の上に残す -->
      <div ref="toolbar" class="mochi-toolbar">
        <system-form
          @select="selectSystem"
        />
        <span v-if="filename" class="mochi-toolbar__filename" :title="filename">{{ filename }}</span>
        <div class="mochi-toolbar__actions">
          <el-upload
            v-if="ccfoliaLog.rows.length > 0"
            action=""
            accept=".html,.htm"
            :auto-upload="false"
            :show-file-list="false"
            :on-change="handleChangeFile"
            :file-list="fileList"
          >
            <el-tooltip placement="bottom">
              <template #content>別のログファイルを読み込み、選んだ範囲をログの末尾に追加します。<br>ファイルをページにドロップしても追加できます。</template>
              <el-button>ログを追加</el-button>
            </el-tooltip>
          </el-upload>
          <!-- 開いている間は色を付け、もう一度押すと閉じる -->
          <el-button
            v-if="ccfoliaLog.rows.length > 0"
            :type="previewVisible ? 'primary' : ''"
            plain
            :aria-pressed="previewVisible"
            @click="previewVisible = !previewVisible"
          >プレビュー</el-button>
          <el-tooltip placement="bottom">
            <template #content>タブとシークレットダイスの設定だけ反映されます。</template>
            <el-dropdown @click="postOriginalCcfoliaLog" @command="postOriginalCcfoliaLogConvert" split-button :disabled="ccfoliaLog.rows.length <= 0">
              整形しないでダウンロード
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="japanese">タブ名を [メイン] [情報] [雑談] に統一する</el-dropdown-item>
                  <el-dropdown-item command="english">タブ名を [main] [info] [other] に統一する</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </el-tooltip>
          <el-tooltip placement="bottom">
            <template #content>ヘッダーやタブなど全ての設定が反映されます。</template>
            <el-button class="px-5" @click="postCcfoliaLog" type="primary" :disabled="ccfoliaLog.rows.length <= 0">整形！</el-button>
          </el-tooltip>
        </div>
      </div>
      <!-- 最初のファイルは大きな欄で読み込む（読み込んだ後は上の「ログを追加」を使う）。
           el-upload を使うが、ファイルはブラウザの中で読むだけで送信しない（auto-upload なし）ため、アップロードの見た目にしない -->
      <el-form-item v-if="ccfoliaLog.rows.length == 0" prop="file" class="mochi-open">
        <el-upload
          class="mochi-open__area"
          drag
          action=""
          accept=".html,.htm"
          :auto-upload="false"
          :on-change="handleChangeFile"
          :file-list="fileList"
          >
          <el-icon class="el-icon--upload mochi-open__icon"><folder-opened /></el-icon>
          <div class="el-upload__text">ココフォリアのログ（.html）をここにドロップ<br>または <em>クリックしてファイルを選ぶ</em></div>
          <template #tip>
            <div class="el-upload__tip mochi-open__tip">ログはこのブラウザの中だけで読み込み、どこにも送信しません</div>
          </template>
        </el-upload>
      </el-form-item>
      <div v-show="ccfoliaLog.rows.length > 0">
        <!-- 設定は 1 つずつタブで切り替えて、画面が縦に長くならないようにする -->
        <el-tabs v-model="settingTab" type="border-card" class="mb-3">
          <el-tab-pane label="設定" name="setting">
            <div class="setting-pane">
              <div class="setting-pane__help">出力するタブと、ログの見た目を設定します。タイトルはヘッダーの見本の中で書き換えられます。<el-tooltip
                effect="dark" placement="top-start" popper-class="setting-help-tooltip">
                <template #content><ul class="setting-help-list"><li>チェックを外したタブは、出力にもログ全文にも出なくなります。</li><li>ヘッダーの背景は、上の色から下の色へのグラデーションになります。文字の色は、タイトルと見出しへのリンクに使われます。</li><li>タブの色は、見本の右でラインの色と背景色を選べます（メインは背景色のみ）。出力しないタブは出ません。</li><li>発言者の色を変えると、その発言者のすべての行の色が変わります。1行だけ変えたいときは、ログ全文で名前をクリックしてください。本文の文字色を設定しているときは、名前の色だけが変わります。</li><li>色の変更は Ctrl+Z（Mac は ⌘+Z）で元に戻せます。</li></ul></template>
                <el-button icon="QuestionFilled" link type="primary"></el-button>
              </el-tooltip></div>
              <h3 class="setting-group">出力</h3>
              <output-setting
                :ccfoliaLog="ccfoliaLog"
                :initialSelectedOutputTabs="selectedOutputTabs"
                :initialIsHideSecretDice="isHideSecretDice"
                @changeIsHideSecretDice="changeIsHideSecretDice"
                @changeSelectedOutputTabs="changeSelectedOutputTabs"
              />
              <h3 class="setting-group">見た目</h3>
              <header-setting
                ref="headerSetting"
                :initialHeaderColor1="ccfoliaLog.header_color1"
                :initialHeaderColor2="ccfoliaLog.header_color2"
                :initialLinkColor="ccfoliaLog.link_color"
                :dividerRows="dividerRows"
                @changeHeaderColor1="changeHeaderColor1"
                @changeHeaderColor2="changeHeaderColor2"
                @changeLinkColor="changeLinkColor"
                @changeTitle="changeTitle"
                @jump="(row) => $refs.logEditor.scrollToRow(row)"
              />
              <tab-setting
                :ccfoliaLog="ccfoliaLog"
                :selectedOutputTabs="selectedOutputTabs"
                :isChangeDefaultBodyColor="ccfoliaLog.is_change_default_body_color"
                :defaultBodyColor="ccfoliaLog.default_body_color"
                :dividerColor="ccfoliaLog.divider_color"
                @changeDividerColor="changeDividerColor"
                @changeIsChangeDefaultBodyColor="changeIsChangeDefaultBodyColor"
                @changeDefaultBodyColor="changeDefaultBodyColor"
              />
              <speaker-color-setting
                :ccfoliaLog="ccfoliaLog"
                :selectedOutputTabs="selectedOutputTabs"
                :history="history"
                @jump="(row) => $refs.logEditor.scrollToRow(row)"
              />
            </div>
          </el-tab-pane>
          <el-tab-pane label="ダイス結果" name="dice">
            <dice-result
              :system="system"
              :ccfoliaLog="ccfoliaLog"
              @jump="(row) => $refs.logEditor.scrollToRow(row)"
            />
          </el-tab-pane>
        </el-tabs>
        <log-editor
          ref="logEditor"
          :history="history"
          :initialCcfoliaLog="ccfoliaLog"
          :selectedOutputTabs="selectedOutputTabs"
          :dividerRows="dividerRows"
          @changeCcfoliaLog="changeCcfoliaLog"
        />
        <log-seconds
          ref="logSeconds"
          :initialCcfoliaLog="ccfoliaLogSecond"
          @addSelected="addSelected"
        ></log-seconds>
      </div>
    </el-form>
    <!-- ファイルをページの上に持ってきている間の表示。ドロップは window で受けるため、どこに落としても読み込める -->
    <div v-if="fileDragging" class="mochi-drop-overlay" aria-hidden="true">
      <div class="mochi-drop-overlay__box">
        <el-icon class="mochi-drop-overlay__icon"><folder-opened /></el-icon>
        <div class="mochi-drop-overlay__text">{{ ccfoliaLog.rows.length > 0 ? 'どこにドロップしても、ログを追加します' : 'どこにドロップしても、ログを読み込みます' }}</div>
        <div v-if="ccfoliaLog.rows.length > 0" class="mochi-drop-overlay__note">読み込んだあと、追加する範囲を選べます</div>
      </div>
    </div>
    <el-divider></el-divider>
    <histories></histories>
    <log-preview
      v-model:visible="previewVisible"
      :ccfoliaLog="ccfoliaLog"
      :selectedOutputTabs="selectedOutputTabs"
      :isHideSecretDice="isHideSecretDice"
    />
  </div>
</template>

<script>
  // テンプレート外で使う Element Plus の API は自動で読み込まれないため、CSS と一緒に読み込む
  import { markRaw } from 'vue';
  import { ElLoading, ElMessage } from 'element-plus';
  import 'element-plus/es/components/loading/style/css';
  import 'element-plus/es/components/message/style/css';
  import SystemForm from './SystemForm.vue';
  import DiceResult from './DiceResult.vue';
  import HeaderSetting from './HeaderSetting.vue';
  import TabSetting from './TabSetting.vue';
  import OutputSetting from './OutputSetting.vue';
  import SpeakerColorSetting from './SpeakerColorSetting.vue';
  import LogEditor from './LogEditor.vue';
  import LogSeconds from './LogSeconds.vue';
  import { findContinuation } from '../classes/log_continuation';
  import Histories from './Histories.vue';
  import LogPreview from './LogPreview.vue';
  import CcfoliaLog from '../classes/ccfolia_log';
  import analyze from '../mixins/analyze';
  import common from '../mixins/common';
  import EditHistory, { snapshotRows, restoreRows } from '../classes/edit_history';

  // 文字を入力する欄（ここでの Ctrl+Z はブラウザ標準の文字の取り消しにする）
  const TEXT_INPUT_TYPES = ['', 'text', 'search', 'number', 'email', 'url', 'tel', 'password'];
  function isTextInput(el) {
    if (!(el instanceof HTMLElement)) return false;
    if (el.isContentEditable || el.tagName === 'TEXTAREA') return true;
    return el.tagName === 'INPUT' && TEXT_INPUT_TYPES.includes(el.getAttribute('type') ?? '');
  }

  export default {
    name: "CcfoliaFormatter",
    mixins: [analyze, common],
    components: {
      SystemForm, DiceResult, HeaderSetting, TabSetting, OutputSetting, SpeakerColorSetting, LogEditor, LogSeconds, Histories, LogPreview,
        
    },
    created() {
      // 読み込んだあとにシステムを変えて、ダイスの判定をやり直したか（画面に出さないため data に入れない）
      this.isDiceJudgeChanged = false;
      // ページの上でファイルをドラッグしているときの、入った要素の数（子の要素に入るたびに dragenter・dragleave が来るため数える）
      this.fileDragDepth = 0;
    },
    data() {
      return {
        // 元に戻す・やり直すための履歴。行の参照を大量に持つため、リアクティブにしない
        history: markRaw(new EditHistory()),
        ccfoliaLog: CcfoliaLog.fromObject(),
        ccfoliaLogSecond: CcfoliaLog.fromObject(),
        system: {},
        selectedOutputTabs: [],
        selectedOutputTabsSecond: [],
        // ファイルをページの上に持ってきているか
        fileDragging: false,
        isHideSecretDice: false,
        filename: '',
        visibleSecondsDialog: false,
        fileList: [],
        title: '',
        // 整形結果のプレビューを開いているか
        previewVisible: false,
        // 開いている設定のタブ
        settingTab: 'setting',
      }
    },
    props: {
    },
    mounted() {
      window.addEventListener('keydown', this.handleHistoryKey);
      // 上に固定したバーの高さを CSS 変数にする（ログ全文の枠をバーの下に収めるため。ボタンが折り返すと高さが変わる）
      this.toolbarObserver = new ResizeObserver(() => {
        document.documentElement.style.setProperty('--mochi-toolbar-height', `${this.$refs.toolbar.offsetHeight}px`);
      });
      this.toolbarObserver.observe(this.$refs.toolbar);
      // ファイルはページのどこにドロップしても読み込む（先に受けるよう capture で受ける）
      window.addEventListener('dragenter', this.handleFileDragEnter, true);
      window.addEventListener('dragover', this.handleFileDragOver, true);
      window.addEventListener('dragleave', this.handleFileDragLeave, true);
      window.addEventListener('drop', this.handleFileDrop, true);
    },
    beforeUnmount() {
      window.removeEventListener('keydown', this.handleHistoryKey);
      window.removeEventListener('dragenter', this.handleFileDragEnter, true);
      window.removeEventListener('dragover', this.handleFileDragOver, true);
      window.removeEventListener('dragleave', this.handleFileDragLeave, true);
      window.removeEventListener('drop', this.handleFileDrop, true);
      this.toolbarObserver.disconnect();
    },
    methods: {
      // Ctrl+Z / Cmd+Z で元に戻す、Ctrl+Shift+Z / Cmd+Shift+Z / Ctrl+Y でやり直す
      handleHistoryKey(event) {
        if (!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing) return;
        const key = event.key.toLowerCase();
        const isUndo = key === 'z' && !event.shiftKey;
        const isRedo = (key === 'z' && event.shiftKey) || (key === 'y' && event.ctrlKey && !event.shiftKey);
        if (!isUndo && !isRedo) return;
        if (this.ccfoliaLog.rows.length == 0 || isTextInput(event.target)) return;
        event.preventDefault();
        const label = isUndo ? this.history.undo() : this.history.redo();
        // 消した行などを戻すと、その行は消したときのシステムで判定したままのため、判定し直す
        if (this.isDiceJudgeChanged) this.judgeDiceRows(this.ccfoliaLog.rows);
        this.$refs.logEditor?.resetSelection();
        let message;
        if (isUndo) message = label ? `「${label}」を元に戻しました` : '元に戻せる操作はありません';
        else message = label ? `「${label}」をやり直しました` : 'やり直せる操作はありません';
        ElMessage({ type: 'info', message, duration: 1500, grouping: true });
      },
      // システムを選択
      selectSystem(val) {
        const before = this.systems.find(x => x.key == this.ccfoliaLog.system);
        this.ccfoliaLog.system = val;
        this.system = this.systems.find(x => x.key == val);
        if (this.ccfoliaLog.rows.length == 0) return;
        // ログを読み込んだあとに変えたら、ダイスの成功・失敗の判定とタイトルの先頭（【CoC】など）を新しいシステムに合わせる
        this.judgeDiceRows(this.ccfoliaLog.rows);
        this.isDiceJudgeChanged = true;
        const isTitleChanged = this.replaceTitlePrefix(before.prefix, this.system.prefix);
        const changed = this.system.key == 'other' ? 'ダイスの成功・失敗の判定を外しました' : 'ダイスの成功・失敗を判定し直しました';
        ElMessage({ type: 'info', message: `「${this.system.name}」に合わせて${changed}${isTitleChanged ? '（タイトルの先頭も変えました）' : ''}`, grouping: true });
      },
      // タイトルの先頭のシステム名（【CoC】など）を付け替える。前のシステム名で始まっていなければ（書き換えていれば）変えない
      replaceTitlePrefix(beforePrefix, afterPrefix) {
        const title = this.ccfoliaLog.title;
        if (beforePrefix == afterPrefix || !title.startsWith(beforePrefix)) return false;
        if (beforePrefix == '' && title.startsWith(afterPrefix)) return false;
        this.ccfoliaLog.title = afterPrefix + title.slice(beforePrefix.length);
        this.$refs.headerSetting?.reset(this.ccfoliaLog);
        return true;
      },
      // ヘッダー色1を変更
      changeHeaderColor1(val) {
        this.ccfoliaLog.header_color1 = val;
      },
      // ヘッダー色2を変更
      changeHeaderColor2(val) {
        this.ccfoliaLog.header_color2 = val;
      },
      // リンク色を変更
      changeLinkColor(val) {
        this.ccfoliaLog.link_color = val;
      },
      // デフォルト文字色変更フラグを変更
      changeIsChangeDefaultBodyColor(val) {
        this.ccfoliaLog.is_change_default_body_color = val;
      },
      // デフォルト文字色を変更
      changeDefaultBodyColor(val) {
        this.ccfoliaLog.default_body_color = val;
      },
      // 見出し文字色を変更
      changeDividerColor(val) {
        this.ccfoliaLog.divider_color = val;
      },
      // タイトルを変更
      changeTitle(val) {
        this.ccfoliaLog.title = val;
      },
      // シークレットダイスを隠すかどうかを変更
      changeIsHideSecretDice(val) {
        this.isHideSecretDice = val;
      },
      // 出力するタブを変更
      changeSelectedOutputTabs(val) {
        this.selectedOutputTabs = val;
      },
      // ログを変更
      changeCcfoliaLog(val) {
        this.ccfoliaLog = val;
      },
      // 整形
      postCcfoliaLog(){
        this.downloadBlob(this.ccfoliaLog.format(this.selectedOutputTabs, this.isHideSecretDice), this.filename.replace(/^(.*).html$/, '$1_整形.html'), 'text/html');
      },
      // 元の形式でダウンロード
      postOriginalCcfoliaLog(){
        this.downloadBlob(this.ccfoliaLog.notFormat(this.selectedOutputTabs, this.isHideSecretDice), this.filename, 'text/html');
      },
      // 元の形式でタブを変換してダウンロード
      postOriginalCcfoliaLogConvert(command){
        console.log(command)
        this.downloadBlob(this.ccfoliaLog.notFormat(this.selectedOutputTabs, this.isHideSecretDice, command), this.filename, 'text/html');
      },
      // ドラッグしているのがファイルか（ページの中の文字などのドラッグには反応しない）
      isFileDrag(event) {
        return [...(event.dataTransfer?.types ?? [])].includes('Files');
      },
      handleFileDragEnter(event) {
        if (!this.isFileDrag(event)) return;
        this.fileDragDepth++;
        this.fileDragging = true;
      },
      // ドロップできるようにする（しないと、ブラウザがファイルを開いて、編集中のログが消えてしまう）
      handleFileDragOver(event) {
        if (!this.isFileDrag(event)) return;
        event.preventDefault();
        // 最初の読み込み欄（el-upload）には渡さない（ドロップもここで受けるため、欄の強調表示が残ってしまう）
        event.stopPropagation();
        event.dataTransfer.dropEffect = 'copy';
      },
      handleFileDragLeave(event) {
        if (!this.isFileDrag(event)) return;
        this.fileDragDepth = Math.max(0, this.fileDragDepth - 1);
        if (this.fileDragDepth == 0) this.fileDragging = false;
      },
      // ドロップしたファイルを読み込む。読み込む前ならそのログを開き、読み込んだあとならログの追加にする
      handleFileDrop(event) {
        if (!this.isFileDrag(event)) return;
        this.fileDragDepth = 0;
        this.fileDragging = false;
        event.preventDefault();
        // 最初の読み込み欄（el-upload）に落としたときも、二重に読み込まないようここだけで読み込む
        event.stopPropagation();
        const file = event.dataTransfer.files[0];
        if (!file) return;
        if (!/\.html?$/i.test(file.name)) {
          ElMessage({ type: 'warning', message: 'ココフォリアのログ（.html）をドロップしてください', grouping: true });
          return;
        }
        // el-upload の on-change と同じ形にして渡す
        this.handleChangeFile({ name: file.name, raw: file });
      },
      // ファイルが追加された時のアクション
      handleChangeFile(file) {
        this.fileList = [];
        if (this.ccfoliaLog.rows.length == 0) {
          this.handleChangeFileFirst(file);
        } else {
          this.handleChangeFileSeconds(file);
        }
      },
      // 初めてファイルが追加された時のアクション
      handleChangeFileFirst(file) {
        this.ccfoliaLog.file = file;
        this.system = this.systems.find(x => x.key == this.ccfoliaLog.system);
        const title = this.ccfoliaLog.file.name.replace(/^(.*).html$/, '$1').replace(/^(.*)\[all\]$/, '$1');
        this.title = `${this.system.prefix}${title}`;
        this.filename = this.ccfoliaLog.file.name;
        this.analyzeHtmlFirst();
      },
      // おかわりファイルが追加された時のアクション
      handleChangeFileSeconds(file) {
        this.resetSeconds();
        this.ccfoliaLogSecond.file = file;
        this.analyzeHtmlSeconds();
      },
      // おかわり用変数のリセット
      resetSeconds() {
        this.ccfoliaLogSecond = CcfoliaLog.fromObject();
        this.selectedOutputTabsSecond = [];
      },
      // ダウンロードリンクを作成しファイルをダウンロードする
      downloadBlob(blob, fileName, fileType) {
        if (window.navigator.msSaveOrOpenBlob) {
          // for IE,Edge
          window.navigator.msSaveOrOpenBlob(blob, fileName);
        } else {
          // for chrome, firefox
          const url = URL.createObjectURL(new Blob([blob], {type: fileType}));
          const linkEl = document.createElement('a');
          linkEl.href = url;
          linkEl.setAttribute('download', fileName);
          document.body.appendChild(linkEl);
          linkEl.click();
          URL.revokeObjectURL(url);
          linkEl.parentNode.removeChild(linkEl);
        }
      },
      // 読み込み中の表示を出す。大きいログは解析と表示に時間がかかり、その間は画面が止まるため、
      // 止まる前に表示が画面に描かれるのを待ってから返す
      async showLoading() {
        const loading = ElLoading.service({ lock: true, text: '読み込み中…' });
        await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
        return loading;
      },
      // ファイルを読み込み、ログHTMLを解析する（失敗したときはメッセージを出して null を返す）
      async readAndAnalyzeHtml(raw) {
        try {
          const text = await raw.text();
          const parser = new DOMParser();
          const doc = parser.parseFromString(text, "text/html");
          const parsererror = doc.getElementsByTagName('parsererror');
          if (parsererror.length > 0) {
            console.log(parsererror);
            throw new Error('parsererror');
          }
          const mochi = doc.getElementsByClassName('main');
          const result = mochi.length > 0
            ? this.analyzeHtmlMochiMochi(doc)
            : this.analyzeHtmlCcfolia(doc);
          console.log('onload end')
          return result;
        } catch (e) {
          console.error(e);
          ElMessage({
            type: 'error',
            message: 'ファイルの解析に失敗しました',
          });
          return null;
        }
      },
      // 初回用ログHTMLを解析する
      async analyzeHtmlFirst() {
        const loading = await this.showLoading();
        try {
          const result = await this.readAndAnalyzeHtml(this.ccfoliaLog.file.raw);
          if (result == null) return;
          const { ccfoliaLog, uniqTabs } = result;
          // 解析結果のシステムは既定値（coc6）のため、選んでいるシステムに合わせる
          ccfoliaLog.system = this.system.key;
          this.ccfoliaLog = ccfoliaLog;
          this.history = markRaw(new EditHistory());
          this.isDiceJudgeChanged = false;
          if(this.ccfoliaLog.title == '') {
            this.ccfoliaLog.title = this.title;
          }
          this.$refs.headerSetting.reset(this.ccfoliaLog);
          this.selectedOutputTabs = uniqTabs;
          // ログ全文の表示が終わるまで読み込み中の表示を残す
          await this.$nextTick();
        } finally {
          loading.close();
        }
      },
      // おかわり用ログHTMLを解析する
      async analyzeHtmlSeconds() {
        const loading = await this.showLoading();
        try {
          const result = await this.readAndAnalyzeHtml(this.ccfoliaLogSecond.file.raw);
          if (result == null) return;
          const { ccfoliaLog, uniqTabs } = result;
          this.ccfoliaLogSecond = ccfoliaLog;
          this.selectedOutputTabsSecond = uniqTabs;
          // 読み込み済みのログの続きと思われる行から最後までを選んで開く
          const continuation = findContinuation(this.ccfoliaLog.rows, ccfoliaLog.rows);
          this.$refs.logSeconds.open(continuation, ccfoliaLog.rows.length);
          // ログの追加ダイアログの表示が終わるまで読み込み中の表示を残す
          await this.$nextTick();
        } finally {
          loading.close();
        }
      },
      // おかわりを追加
      addSelected(indexes) {
        const fromIndex = indexes[0];
        const toIndex = indexes[1];
        const log = this.ccfoliaLog;
        const before = snapshotRows(log);
        // 追加で増えるタブ（元に戻すときに取り除く）
        const added = {
          selectedOutputTabs: this.newItems(this.selectedOutputTabs, this.selectedOutputTabsSecond),
          tabs: this.ccfoliaLogSecond.tabs.filter(x => !log.tabs.some(y => y.name == x.name)),
        };
        const addedTabNames = added.tabs.map(x => x.name);
        const addItems = () => {
          this.selectedOutputTabs = this.selectedOutputTabs.concat(added.selectedOutputTabs);
          log.tabs = log.tabs.concat(added.tabs);
        };
        const removeItems = () => {
          this.selectedOutputTabs = this.selectedOutputTabs.filter(x => !added.selectedOutputTabs.includes(x));
          log.tabs = log.tabs.filter(x => !addedTabNames.includes(x.name));
        };
        addItems();
        const filteredRows = this.ccfoliaLogSecond.rows.filter((_x, i) => fromIndex <= i && i <= toIndex);
        log.rows = log.rows.concat(filteredRows);
        const after = snapshotRows(log);
        this.history.record({
          label: 'ログの追加',
          undo: () => { restoreRows(log, before); removeItems(); },
          redo: () => { restoreRows(log, after); addItems(); },
        });
      },
      // secondArray のうち、originalArray に無いもの
      newItems(originalArray, secondArray) {
        return secondArray.filter(x => !originalArray.some(y => y == x));
      }
    },
    computed: {
      dividerRows: function() {
        return this.ccfoliaLog.rows.filter(x => x.is_divider);
      },
    },
  };
</script>

<style>
/* ファイルをページの上に持ってきている間、画面全体に出す表示 */
.mochi-drop-overlay {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background-color: color-mix(in srgb, var(--mochi-bg) 85%, transparent);
  pointer-events: none;
}
.mochi-drop-overlay__box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 100%;
  max-width: 560px;
  padding: 48px 16px;
  text-align: center;
  background-color: #fff;
  border: 2px dashed var(--el-color-primary);
  border-radius: 8px 32px 8px 32px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
}
.mochi-drop-overlay__icon {
  font-size: 56px;
  color: var(--mochi-leaf);
}
.mochi-drop-overlay__text {
  font-size: 16px;
  font-weight: 700;
  color: var(--mochi-ink);
}
.mochi-drop-overlay__note {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
/* 画面の上に残す操作のバー */
/* 最初のファイルを読み込む欄。画面の中央に置く */
.mochi-open .el-form-item__content {
  justify-content: center;
}
.mochi-open__area {
  width: 100%;
  max-width: 560px;
  margin-top: 24px;
}
.mochi-open__area .el-upload-dragger {
  padding: 48px 16px;
  border-width: 2px;
}
/* アイコンはふくろうの頭の葉っぱの色にする */
.el-upload-dragger .mochi-open__icon {
  color: var(--mochi-leaf);
}
.mochi-open__tip {
  text-align: center;
}
.mochi-toolbar {
  position: sticky;
  top: 0;
  z-index: 900;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  margin-bottom: 16px;
  padding: 10px 0;
  background-color: var(--mochi-bg);
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.mochi-toolbar .el-form-item {
  margin-bottom: 0;
}
.mochi-toolbar__filename {
  min-width: 0;
  max-width: 360px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  color: var(--el-text-color-regular);
}
.mochi-toolbar__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  margin-left: auto;
}
/* 設定のタブの中身。まとまりの間はすべて 16px 空ける（部品の境目をまたいでも同じになるよう gap で空ける） */
.setting-pane {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
/* el-checkbox は <label> で、Bootstrap が label に下余白を付けるため、行の高さがそろうよう消す */
.setting-pane .el-checkbox {
  margin-bottom: 0;
}
/* 設定のタブの「?」の説明。長い行が画面の横いっぱいに広がらないよう、幅に上限を付けて折り返す */
.setting-help-tooltip {
  max-width: 400px;
  line-height: 1.6;
}
.setting-help-list {
  margin: 0;
  padding-left: 1.2em;
}
.setting-help-list li + li {
  margin-top: 4px;
}
/* 設定のタブの最初の説明の行 */
.setting-pane__help {
  display: flex;
  align-items: center;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
/* 設定の大きなまとまり（出力・見た目）の見出し。上に線を引いて区切る */
.setting-group {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 8px 0 -4px;
  font-size: 14px;
  font-weight: bold;
  color: var(--mochi-ink);
}
.setting-group::after {
  content: '';
  flex: 1;
  border-top: 1px solid var(--el-border-color-lighter);
}
/* 色の選択などを、小さな名前を添えて横に並べる（狭い画面では折り返す） */
.setting-fields {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 20px;
  /* 左の見出し（行の高さ 32px）と高さをそろえる */
  min-height: 32px;
}
.setting-field {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  font-size: 12px;
  color: var(--el-text-color-regular);
  white-space: nowrap;
}
/* 設定のまとまり。左に同じ幅の見出しを置き、右に中身を置く */
.setting-section {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}
.setting-section__label {
  flex: 0 0 120px;
  font-size: 13px;
  line-height: 32px;
  color: var(--el-text-color-regular);
}
/* 設定と、そのすぐ横に添える短い説明を並べる（幅が足りなければ説明をまるごと次の行に送る） */
.setting-section__body--inline {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 12px;
}
.setting-section__note {
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}
.setting-section__body {
  flex: 1;
  min-width: 0;
  min-height: 32px;
}
/* スマホなど狭い画面では、見出しを中身の上に置く */
@media (max-width: 575.98px) {
  .setting-section {
    flex-direction: column;
    gap: 4px;
  }
  .setting-section__label {
    flex: none;
    line-height: 1.5;
  }
  .setting-section__body {
    width: 100%;
  }
}
.draggable:hover {
  cursor:-moz-grab;
  cursor:-webkit-grab;
  cursor: grab;
}
.draggable:active {
  cursor:-moz-grabbing;
  cursor:-webkit-grabbing;
  cursor: grabbing;
}
</style>