<template>
  <div>
    <el-form ref="ccfoliaLog" :model="ccfoliaLog" class="mb-5">
      <system-form
        @select="selectSystem"
      />
      <div v-show="ccfoliaLog.rows.length > 0">
        <dice-result
          :visible="ccfoliaLog.system != 'other'"
          :system="system"
          :names="names"
          :initialSelectedNameTabs="selectedNameTabs"
          :ccfoliaLog="ccfoliaLog"
        />
        <header-setting
          ref="headerSetting"
          :initialHeaderColor1="ccfoliaLog.header_color1"
          :initialHeaderColor2="ccfoliaLog.header_color2"
          :initialLinkColor="ccfoliaLog.link_color"
          :initialDividerColor="ccfoliaLog.divider_color"
          :dividerRows="dividerRows"
          @changeHeaderColor1="changeHeaderColor1"
          @changeHeaderColor2="changeHeaderColor2"
          @changeLinkColor="changeLinkColor"
          @changeDividerColor="changeDividerColor"
          @changeTitle="changeTitle"
        />
        <tab-setting
          :ccfoliaLog="ccfoliaLog"
          :initialSelectedOutputTabs="selectedOutputTabs"
          :inisitalIsHideSecretDice="isHideSecretDice"
          :isChangeDefaultBodyColor="ccfoliaLog.is_change_default_body_color"
          :defaultBodyColor="ccfoliaLog.default_body_color"
          @changeIsHideSecretDice="changeIsHideSecretDice"
          @changeSelectedOutputTabs="changeSelectedOutputTabs"
          @changeIsChangeDefaultBodyColor="changeIsChangeDefaultBodyColor"
          @changeDefaultBodyColor="changeDefaultBodyColor"
        />
        <speaker-color-setting
          :ccfoliaLog="ccfoliaLog"
          :history="history"
        />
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
      <el-form-item prop="file">
        <!-- Element Plus のフォーム項目は中身を横並びにするため、旧版と同じく縦に並べる -->
        <div class="w-100">
        <el-upload
          style="width:360px"
          drag
          action=""
          :auto-upload="false"
          :on-change="handleChangeFile"
          :file-list="fileList"
          >
          <el-icon class="el-icon--upload"><upload-filled /></el-icon>
          <div class="el-upload__text">Drop file here or <em>click to upload</em></div>
        </el-upload>
        <div v-show="ccfoliaLog.rows.length > 0">もう一度ファイルを読み込むとログを追加できます。</div>
        </div>
      </el-form-item>
      <el-tooltip placement="top-start">
        <template #content>ヘッダーやタブなど全ての設定が反映されます。</template>
        <el-button class="px-5" @click="postCcfoliaLog" type="primary" :disabled="ccfoliaLog.rows.length <= 0">整形！</el-button>
      </el-tooltip>
      <el-tooltip placement="top-start">
        <template #content>タブとシークレットダイスの設定だけ反映されます。</template>
        <el-dropdown class="px-3" @click="postOriginalCcfoliaLog" @command="postOriginalCcfoliaLogConvert" split-button type="warning" :disabled="ccfoliaLog.rows.length <= 0">
          整形しないでダウンロード
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="japanese">タブ名を [メイン] [情報] [雑談] に統一する</el-dropdown-item>
              <el-dropdown-item command="english">タブ名を [main] [info] [other] に統一する</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </el-tooltip>
    </el-form>
    <el-divider></el-divider>
    <histories></histories>
    <log-preview
      v-model:visible="previewVisible"
      :available="ccfoliaLog.rows.length > 0"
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
  import SpeakerColorSetting from './SpeakerColorSetting.vue';
  import LogEditor from './LogEditor.vue';
  import LogSeconds from './LogSeconds.vue';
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
      SystemForm, DiceResult, HeaderSetting, TabSetting, SpeakerColorSetting, LogEditor, LogSeconds, Histories, LogPreview,
        
    },
    data() {
      return {
        // 元に戻す・やり直すための履歴。行の参照を大量に持つため、リアクティブにしない
        history: markRaw(new EditHistory()),
        ccfoliaLog: CcfoliaLog.fromObject(),
        ccfoliaLogSecond: CcfoliaLog.fromObject(),
        system: {},
        selectedNameTabs: [],
        selectedNameTabsSecond: [],
        selectedOutputTabs: [],
        selectedOutputTabsSecond: [],
        names: [],
        namesSecond: [],
        isHideSecretDice: false,
        filename: '',
        visibleSecondsDialog: false,
        fileList: [],
        title: '',
        // 整形結果のプレビューを開いているか
        previewVisible: false,
      }
    },
    props: {
    },
    mounted() {
      window.addEventListener('keydown', this.handleHistoryKey);
    },
    beforeUnmount() {
      window.removeEventListener('keydown', this.handleHistoryKey);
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
        this.$refs.logEditor?.resetSelection();
        let message;
        if (isUndo) message = label ? `「${label}」を元に戻しました` : '元に戻せる操作はありません';
        else message = label ? `「${label}」をやり直しました` : 'やり直せる操作はありません';
        ElMessage({ type: 'info', message, duration: 1500, grouping: true });
      },
      // システムを選択
      selectSystem(val) {
        this.ccfoliaLog.system = val;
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
        this.selectedNameTabsSecond = [];
        this.selectedOutputTabsSecond = [];
        this.namesSecond = [];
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
          const { ccfoliaLog, names, selectedNameTabs, uniqTabs } = result;
          this.ccfoliaLog = ccfoliaLog;
          this.history = markRaw(new EditHistory());
          if(this.ccfoliaLog.title == '') {
            this.ccfoliaLog.title = this.title;
          }
          this.$refs.headerSetting.reset(this.ccfoliaLog);
          this.names = names;
          this.selectedNameTabs = selectedNameTabs;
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
          const { ccfoliaLog, names, selectedNameTabs, uniqTabs } = result;
          this.ccfoliaLogSecond = ccfoliaLog;
          this.namesSecond = names;
          this.selectedNameTabsSecond = selectedNameTabs;
          this.selectedOutputTabsSecond = uniqTabs;
          this.$refs.logSeconds.visible = true;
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
        // 追加で増える名前・タブ（元に戻すときに取り除く）
        const added = {
          names: this.newItems(this.names, this.namesSecond),
          selectedNameTabs: this.newItems(this.selectedNameTabs, this.selectedNameTabsSecond),
          selectedOutputTabs: this.newItems(this.selectedOutputTabs, this.selectedOutputTabsSecond),
          tabs: this.ccfoliaLogSecond.tabs.filter(x => !log.tabs.some(y => y.name == x.name)),
        };
        const addedTabNames = added.tabs.map(x => x.name);
        const addItems = () => {
          this.names = this.names.concat(added.names);
          this.selectedNameTabs = this.selectedNameTabs.concat(added.selectedNameTabs);
          this.selectedOutputTabs = this.selectedOutputTabs.concat(added.selectedOutputTabs);
          log.tabs = log.tabs.concat(added.tabs);
        };
        const removeItems = () => {
          this.names = this.names.filter(x => !added.names.includes(x));
          this.selectedNameTabs = this.selectedNameTabs.filter(x => !added.selectedNameTabs.includes(x));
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
    }
  };
</script>

<style>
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
.sortable-chosen {
            opacity: 0.7;
            background-color:#dcdcdc;
        }
        .sortable-ghost {
            background-color:#dcdcdc;
        }
</style>