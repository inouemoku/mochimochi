// テスト環境（happy-dom）とブラウザの違いを埋める

// happy-dom では Attr.nodeValue が常に null を返す。
// DOM の仕様とブラウザでは属性の値を返すため、それに合わせる。
// （analyze.js の tabNameMochi が attributes['tab-name'].nodeValue を使っている）
const probe = document.createElement('div');
probe.setAttribute('data-probe', 'x');
if (probe.attributes['data-probe'].nodeValue !== 'x') {
  Object.defineProperty(Attr.prototype, 'nodeValue', {
    configurable: true,
    get() {
      return this.value;
    },
    set(value) {
      this.value = value;
    },
  });
}

// happy-dom の innerText は、描画されない文書でも改行を空白にまとめるなど独自に整形する。
// ブラウザでは DOMParser で作った文書は描画されないため、innerText は textContent と同じ値を返す
// （Chrome で確認済み）。解析処理は DOMParser の文書だけで innerText を使うので、それに合わせる。
// （analyze.js はシークレットダイスの判定などで、innerText に含まれる改行を使っている）
const innerTextDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'innerText');
Object.defineProperty(HTMLElement.prototype, 'innerText', {
  ...innerTextDescriptor,
  get() {
    if (this.ownerDocument !== document) return this.textContent;
    return innerTextDescriptor.get.call(this);
  },
});

// happy-dom では element.style.color が書かれたままの値（#7FBE1D など）を返す。
// ブラウザは 16 進数の色を rgb(127, 190, 29) の形で返すため、それに合わせる。
// （analyze.js の analyzeHtmlMochiMochi が rgb() の形を前提に 16 進数へ戻している）
function hexToRgb(value) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!m) return value;
  const hex = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

probe.setAttribute('style', 'color:#000000;');
if (probe.style.color !== 'rgb(0, 0, 0)') {
  const styleDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'style');
  Object.defineProperty(HTMLElement.prototype, 'style', {
    ...styleDescriptor,
    get() {
      const style = styleDescriptor.get.call(this);
      return new Proxy(style, {
        get(target, key) {
          if (key === 'color') return hexToRgb(target.color);
          const value = Reflect.get(target, key, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
        set(target, key, value) {
          return Reflect.set(target, key, value, target);
        },
      });
    },
  });
}
