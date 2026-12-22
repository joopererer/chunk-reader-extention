const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

const reader = readFileSync('reader.js', 'utf8');

function extract(signature) {
  const source = reader.match(new RegExp('  function ' + signature + '\\([\\s\\S]+?\\n  \\}'))?.[0];
  assert.ok(source, 'missing function: ' + signature);
  return source;
}

function load(signatures, extra = {}) {
  const ctx = vm.createContext({ ...extra });
  for (const signature of signatures) vm.runInContext(extract(signature), ctx);
  return ctx;
}

const I18N = vm.runInNewContext(reader.match(/const I18N = \{[\s\S]+?\n  \};/)[0] + '\nI18N');
const LANGS = ['zh_CN', 'en', 'fr'];

function makeClassList(initial = []) {
  const set = new Set(initial);
  return {
    contains: c => set.has(c),
    add: c => set.add(c),
    remove: c => set.delete(c),
    toggle(c, on) {
      const value = on === undefined ? !set.has(c) : !!on;
      if (value) set.add(c); else set.delete(c);
      return value;
    }
  };
}

// 目录列表 / 抽屉所需的最小 DOM 桩
function fakeElement(tag) {
  return {
    tagName: tag, className: '', textContent: '', title: '', dataset: {},
    classList: makeClassList(), addEventListener() {}
  };
}

function fakeList() {
  return {
    children: [],
    replaceChildren() { this.children = []; },
    append(...nodes) { this.children.push(...nodes); },
    querySelectorAll: () => []
  };
}

const fakeDocument = { createElement: tag => fakeElement(tag) };

// ==================== ① 目录抽屉：点击链路 / 层级 / 空状态 ====================

test('toggleTocDrawer refreshes outline on open and mirrors drawer + toolbar state', () => {
  const drawer = { classList: makeClassList() };
  const tocBtn = { classList: makeClassList() };
  const calls = [];
  const ctx = load(['toggleTocDrawer'], {
    tocDrawerEl: drawer,
    $: id => (id === 'tocBtn' ? tocBtn : null),
    renderToc: () => calls.push('render'),
    syncTocActive: () => calls.push('sync')
  });
  const toggle = arg => vm.runInContext(`toggleTocDrawer(${arg})`, ctx);

  toggle();
  assert.ok(drawer.classList.contains('open'), 'first click must open the drawer');
  assert.ok(tocBtn.classList.contains('toggled'), 'toolbar button must show active state');
  assert.deepEqual(calls, ['render', 'sync'], 'opening must rebuild outline data before showing it');

  calls.length = 0;
  toggle();
  assert.equal(drawer.classList.contains('open'), false);
  assert.equal(tocBtn.classList.contains('toggled'), false);
  assert.deepEqual(calls, [], 'closing must not rebuild the outline');

  calls.length = 0;
  toggle(true);
  assert.ok(drawer.classList.contains('open'));
  assert.deepEqual(calls, ['render', 'sync']);

  calls.length = 0;
  toggle(true);
  assert.ok(drawer.classList.contains('open'), 'forced open is idempotent');
  assert.deepEqual(calls, ['render', 'sync'], 'forced open still refreshes data');

  calls.length = 0;
  toggle(false);
  assert.equal(drawer.classList.contains('open'), false);
  assert.equal(tocBtn.classList.contains('toggled'), false);
  assert.deepEqual(calls, []);
});

test('toolbar TOC button, close button and shortcut O share the toggleTocDrawer entry', () => {
  assert.match(reader, /\$\('tocBtn'\)\.addEventListener\('click', \(\) => toggleTocDrawer\(\)\);/);
  assert.match(reader, /\$\('tocCloseBtn'\)\.addEventListener\('click', \(\) => toggleTocDrawer\(false\)\);/);
  const shortcut = reader.match(/e\.key\.toLowerCase\(\) === 'o'\)[\s\S]{0,120}?\}/)?.[0];
  assert.ok(shortcut, 'missing O shortcut branch');
  assert.match(shortcut, /toggleTocDrawer\(\);/);
  // 旧入口不得残留，避免两套显隐逻辑互相打架
  assert.ok(!/function toggleToc\s*\(/.test(reader), 'legacy toggleToc must be gone');
  assert.ok(!/toggleToc\(/.test(reader), 'no call site may use the legacy toggleToc');
});

test('toc drawer stacks above the reading stage and slides in without clipping', () => {
  const zIndexOf = selector => {
    const block = reader.match(new RegExp(selector.replace('.', '\\.') + ' \\{[\\s\\S]*?\\n      \\}'))?.[0];
    assert.ok(block, 'missing CSS block: ' + selector);
    return Number(block.match(/z-index:\s*(\d+)/)?.[1]);
  };
  const drawerZ = zIndexOf('.toc-drawer');
  assert.ok(drawerZ > zIndexOf('.card-backdrop'), 'drawer must paint above the opaque card stage');
  assert.ok(drawerZ >= zIndexOf('.back-to-top'), 'drawer must paint above side controls');

  const drawerCss = reader.match(/\.toc-drawer \{[\s\S]*?\n      \}/)[0];
  assert.match(drawerCss, /position: fixed;/, 'fixed positioning keeps it out of overflow:hidden ancestors');
  assert.match(drawerCss, /transform: translateX\(-100%\);/);
  assert.match(reader, /\.toc-drawer\.open \{ transform: translateX\(0\); \}/);
  assert.ok(!/\.toc-drawer[^{]*\{[^}]*display:\s*none/.test(reader), 'drawer must not be display:none');

  // 与 topbar 同层级时靠 DOM 顺序取胜：抽屉必须写在 topbar 之前
  const drawerAt = reader.indexOf('<aside class="toc-drawer" id="tocDrawer">');
  const topbarAt = reader.indexOf('<div class="topbar">');
  assert.ok(drawerAt > 0 && topbarAt > drawerAt, 'drawer must precede topbar in DOM order');
});

test('renderToc shows a trilingual empty state when the article has no H1-H4', () => {
  const list = fakeList();
  const ctx = load(['extractTocEntries', 'renderToc'], {
    chunks: [[{ tagName: 'P', innerText: '正文' }], null],
    tocListEl: list,
    document: fakeDocument,
    syncTocActive: () => {},
    jumpToTocEntry: () => {},
    t: key => I18N[ctx.lang][key]
  });
  vm.runInContext('var tocSource = null, tocEntries = [];', ctx);
  for (const lang of LANGS) {
    ctx.lang = lang;
    vm.runInContext('renderToc()', ctx);
    assert.equal(list.children.length, 1);
    assert.equal(list.children[0].className, 'toc-empty');
    assert.equal(list.children[0].textContent, I18N[lang].tocEmpty);
    assert.ok(I18N[lang].tocEmpty.length > 0);
    list.replaceChildren();
  }
});

test('renderToc fallback generates chunk-based TOC when no H1-H4 and >= 2 chunks', () => {
  const list = fakeList();
  const ctx = load(['extractTocEntries', 'renderToc'], {
    chunks: [
      [{ tagName: 'P', innerText: '第一段正文内容，测试兜底目录生成' }],
      [{ tagName: 'P', innerText: '第二段正文内容，继续测试兜底功能' }],
      [{ tagName: 'P', innerText: '第三段比较短的文本' }]
    ],
    tocListEl: list,
    document: fakeDocument,
    syncTocActive: () => {},
    jumpToTocEntry: () => {},
    lang: 'zh_CN',
    t: (key, vars) => {
      let s = I18N[ctx.lang][key];
      if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
      return s;
    }
  });
  vm.runInContext('var tocSource = null, tocEntries = [];', ctx);
  vm.runInContext('renderToc()', ctx);
  assert.equal(list.children.length, 3);
  assert.equal(list.children[0].className, 'toc-item');
  assert.ok(list.children[0].textContent.includes('第 1 块'));
  assert.ok(list.children[1].textContent.includes('第 2 块'));
  assert.ok(list.children[2].textContent.includes('第 3 块'));
  // 验证预览文本包含块首句的前几个字符
  assert.ok(list.children[0].textContent.includes('第一段正文内容'));
  assert.ok(list.children[2].textContent.includes('第三段比较短的文本'));
});

test('clicking TOC on a heading-less article still opens the drawer with visible feedback', () => {
  const list = fakeList();
  const drawer = { classList: makeClassList() };
  const tocBtn = { classList: makeClassList() };
  const ctx = load(['extractTocEntries', 'renderToc', 'toggleTocDrawer'], {
    chunks: [[{ tagName: 'P', innerText: '没有标题的长文' }]],
    tocListEl: list,
    tocDrawerEl: drawer,
    document: fakeDocument,
    $: id => (id === 'tocBtn' ? tocBtn : null),
    syncTocActive: () => {},
    jumpToTocEntry: () => {},
    lang: 'zh_CN',
    t: key => I18N[ctx.lang][key]
  });
  vm.runInContext('var tocSource = null, tocEntries = [];', ctx);
  vm.runInContext('toggleTocDrawer()', ctx);
  assert.ok(drawer.classList.contains('open'));
  assert.ok(tocBtn.classList.contains('toggled'));
  assert.equal(list.children.length, 1);
  assert.equal(list.children[0].className, 'toc-empty');
  assert.equal(list.children[0].textContent, I18N.zh_CN.tocEmpty);
});

test('renderToc lists headings with level/indices and replaces stale content', () => {
  const list = fakeList();
  const ctx = load(['extractTocEntries', 'renderToc'], {
    chunks: [
      [{ tagName: 'H1', innerText: '第一章' }, { tagName: 'P', innerText: 'p' }],
      [{ tagName: 'H3', innerText: '小节' }]
    ],
    tocListEl: list,
    document: fakeDocument,
    syncTocActive: () => {},
    jumpToTocEntry: () => {},
    t: key => I18N.zh_CN[key]
  });
  vm.runInContext('var tocSource = null, tocEntries = [];', ctx);
  vm.runInContext('renderToc()', ctx);
  assert.equal(list.children.length, 2);
  assert.deepEqual(list.children.map(el => [el.className, el.dataset.i, el.dataset.level, el.textContent]), [
    ['toc-item', '0', '1', '第一章'],
    ['toc-item', '1', '3', '小节']
  ]);
  // 切换到无标题文章后旧条目必须被清空
  ctx.chunks = [[{ tagName: 'P', innerText: 'x' }]];
  vm.runInContext('renderToc()', ctx);
  assert.equal(list.children.length, 1);
  assert.equal(list.children[0].className, 'toc-empty');
});

// ==================== ② 白噪音快捷按钮：循环 / 三语 / 双向同步 ====================

test('nextAmbienceKind cycles Off -> Rain -> Fireplace -> White -> Off', () => {
  const ctx = load(['nextAmbienceKind']);
  const next = kind => vm.runInContext(`nextAmbienceKind(${JSON.stringify(kind)})`, ctx);
  assert.deepEqual(['off', 'rain', 'fireplace', 'white'].map(next), ['rain', 'fireplace', 'white', 'off']);
  let kind = 'off';
  const seen = [];
  for (let i = 0; i < 8; i++) { kind = next(kind); seen.push(kind); }
  assert.deepEqual(seen, ['rain', 'fireplace', 'white', 'off', 'rain', 'fireplace', 'white', 'off']);
  // 非法/缺省值回落 Off，再点一次进入细雨
  assert.equal(next('thunder'), 'off');
  assert.equal(next(undefined), 'off');
  assert.equal(next(null), 'off');
});

test('ambient quick button label, title and active state follow language and mode', () => {
  const btn = { textContent: '', title: '', classList: makeClassList() };
  const ctx = load(['syncAmbientQuickBtn'], {
    $: id => (id === 'ambientQuickBtn' ? btn : null),
    settings: { ambience: 'off' },
    t: key => I18N[ctx.lang][key]
  });
  const modes = [['off', 'Off'], ['rain', 'Rain'], ['fireplace', 'Fireplace'], ['white', 'White']];
  for (const lang of LANGS) {
    ctx.lang = lang;
    const dict = I18N[lang];
    for (const [kind, suffix] of modes) {
      assert.ok(dict['ambientQuick' + suffix], `missing label ${lang}.${kind}`);
      assert.ok(dict['ambientQuick' + suffix + 'Title'], `missing title ${lang}.${kind}`);
      ctx.settings.ambience = kind;
      vm.runInContext('syncAmbientQuickBtn()', ctx);
      assert.equal(btn.textContent, dict['ambientQuick' + suffix]);
      assert.equal(btn.title, dict['ambientQuick' + suffix + 'Title']);
      assert.equal(btn.classList.contains('toggled'), kind !== 'off', `${kind} active state`);
    }
  }
  // 缺省设置视为关闭
  ctx.settings = {};
  vm.runInContext('syncAmbientQuickBtn()', ctx);
  assert.equal(btn.textContent, I18N.fr.ambientQuickOff);
  assert.equal(btn.classList.contains('toggled'), false);
});

test('setAmbience keeps settings, dropdown, button and storage in sync', () => {
  const select = { value: 'off' };
  const btn = { textContent: '', title: '', classList: makeClassList() };
  const calls = [];
  const ctx = load(['syncAmbientQuickBtn', 'setAmbience'], {
    $: id => ({ ambientQuickBtn: btn, popAmbienceSelect: select }[id] || null),
    settings: { ambience: 'off' },
    AMBIENCE_RECIPES: { rain: {}, fireplace: {}, white: {} },
    syncAmbience: () => calls.push('audio'),
    saveState: () => calls.push('save'),
    t: key => I18N.zh_CN[key]
  });
  const set = kind => vm.runInContext(`setAmbience(${JSON.stringify(kind)})`, ctx);

  set('rain');
  assert.equal(ctx.settings.ambience, 'rain');
  assert.equal(select.value, 'rain', 'dropdown must reflect the quick button');
  assert.equal(btn.textContent, I18N.zh_CN.ambientQuickRain);
  assert.equal(btn.title, I18N.zh_CN.ambientQuickRainTitle);
  assert.ok(btn.classList.contains('toggled'));
  assert.deepEqual(calls, ['audio', 'save'], 'audio graph and chrome.storage must both update');

  calls.length = 0;
  set('off');
  assert.equal(select.value, 'off');
  assert.equal(btn.classList.contains('toggled'), false);
  assert.equal(btn.textContent, I18N.zh_CN.ambientQuickOff);
  assert.deepEqual(calls, ['audio', 'save']);

  set('white');
  assert.equal(select.value, 'white');
  assert.equal(ctx.settings.ambience, 'white');
  // 非法值回落 Off，不留脏状态
  set('thunder');
  assert.equal(ctx.settings.ambience, 'off');
  assert.equal(select.value, 'off');
  assert.equal(btn.classList.contains('toggled'), false);
});

test('quick button clicks cycle all modes while the dropdown mirrors every step', () => {
  const select = { value: 'off' };
  const btn = { textContent: '', title: '', classList: makeClassList() };
  let saves = 0;
  const ctx = load(['nextAmbienceKind', 'syncAmbientQuickBtn', 'setAmbience'], {
    $: id => ({ ambientQuickBtn: btn, popAmbienceSelect: select }[id] || null),
    settings: { ambience: 'off' },
    AMBIENCE_RECIPES: { rain: {}, fireplace: {}, white: {} },
    syncAmbience: () => {},
    saveState: () => { saves += 1; },
    t: key => I18N.en[key]
  });
  const click = () => vm.runInContext('setAmbience(nextAmbienceKind(settings.ambience))', ctx);
  const expected = ['rain', 'fireplace', 'white', 'off'];
  for (const kind of expected) {
    click();
    assert.equal(ctx.settings.ambience, kind);
    assert.equal(select.value, kind);
    assert.equal(btn.classList.contains('toggled'), kind !== 'off');
  }
  assert.equal(saves, 4, 'every switch is persisted immediately');
  assert.equal(btn.textContent, I18N.en.ambientQuickOff);
});

test('ambient controls are wired both ways and the quick button sits between Read and Bookmark', () => {
  assert.match(reader, /\$\('ambientQuickBtn'\)\.addEventListener\('click', \(\) => setAmbience\(nextAmbienceKind\(settings\.ambience\)\)\);/);
  assert.match(reader, /popAmbienceSelect\.addEventListener\('change', \(\) => setAmbience\(popAmbienceSelect\.value\)\);/);
  assert.match(reader, /popAmbienceVolRange\.addEventListener\('input'[\s\S]{0,400}?applyAmbienceGain\(\);/);
  assert.match(reader, /popAmbienceVolRange\.addEventListener\('change', \(\) => saveState\(\)\);/);
  // 语言切换时快捷按钮文案/title 必须跟着刷新
  assert.match(extract('applyI18n'), /syncAmbientQuickBtn\(\);/);

  const speakAt = reader.indexOf('id="speakBtn"');
  const quickAt = reader.indexOf('id="ambientQuickBtn"');
  const bookmarkAt = reader.indexOf('id="bookmarkBtn"');
  assert.ok(speakAt > 0 && quickAt > speakAt && bookmarkAt > quickAt, 'order must be Read -> Ambient -> Bookmark');
});

// ==================== ③ 设置面板分组顺序与分割线 ====================

const popover = reader.match(/<div class="settings-popover" id="settingsPopover">[\s\S]*?<div class="card-backdrop"/)?.[0];
const at = id => popover.indexOf('id="' + id + '"');

// 行是兄弟节点，用最近的上一个 pop-row 起点近似反查（与 applyI18n 的 closest 语义一致）
function rowHtml(id) {
  const index = at(id);
  assert.ok(index >= 0, 'missing control: ' + id);
  const start = popover.lastIndexOf('<div class="pop-row"', index);
  const next = popover.indexOf('<div class="pop-row"', index);
  return popover.slice(start, next === -1 ? popover.length : next);
}

test('settings popover groups follow visual -> chunking -> voice/ambience -> keys order', () => {
  assert.ok(popover, 'settings popover markup not found');
  const order = [
    'popLangSelect', 'themeDots', 'fontSelect', 'popFontRange', 'popWidthRange',
    'strategySwitch', 'popChunkRange', 'bionicCheck',
    'ttsEngineSelect', 'popRateRange', 'autoNextCheck', 'popAmbienceSelect', 'popAmbienceVolRange',
    'keySpaceCheck'
  ];
  const positions = order.map(at);
  positions.forEach((p, i) => assert.ok(p >= 0, 'missing control: ' + order[i]));
  for (let i = 1; i < positions.length; i++) {
    assert.ok(positions[i] > positions[i - 1], `${order[i]} must come after ${order[i - 1]}`);
  }
  // TTS 子面板（镜像/音色/自定义接口）必须整体位于白噪音之前
  for (const id of ['ttsNativeFields', 'ttsEdgeFields', 'ttsKokoroFields', 'ttsApiFields']) {
    const p = at(id);
    assert.ok(p > at('ttsEngineSelect') && p < at('popAmbienceSelect'), `${id} must stay inside the TTS block`);
  }
  // Content Width 紧随 Font Size（无分割线）；Bionic 紧随 Chunk Size（中间仅一条分割线）
  const widthSegment = popover.slice(at('popFontRange'), at('popWidthRange'));
  assert.equal((widthSegment.match(/<div class="pop-row"/g) || []).length, 1, 'popWidthRange must directly follow popFontRange');
  assert.ok(!widthSegment.includes('<hr'), 'no divider between font size and content width');
  const bionicSegment = popover.slice(at('popChunkRange'), at('bionicCheck'));
  assert.equal((bionicSegment.match(/<div class="pop-row"/g) || []).length, 1, 'bionicCheck must directly follow popChunkRange');
  assert.equal((bionicSegment.match(/<hr class="pop-divider" \/>/g) || []).length, 1, 'exactly one divider between chunk size and bionic');
  // 自动连播与环境白噪音之间同样只隔一条分割线
  const ambienceSegment = popover.slice(at('autoNextCheck'), at('popAmbienceSelect'));
  assert.equal((ambienceSegment.match(/<div class="pop-row"/g) || []).length, 1, 'popAmbienceSelect must directly follow autoNextCheck');
  assert.equal((ambienceSegment.match(/<hr class="pop-divider" \/>/g) || []).length, 1, 'exactly one divider between auto-advance and ambience');
});

test('settings popover uses six hr dividers exactly at group boundaries', () => {
  const hrs = [...popover.matchAll(/<hr class="pop-divider" \/>/g)].map(m => m.index);
  assert.equal(hrs.length, 6, 'expected 6 <hr> dividers');
  assert.ok(!popover.includes('<div class="pop-divider"'), 'legacy div dividers must be replaced by <hr>');
  const boundaries = [
    ['popLangSelect', 'themeDots'],
    ['popWidthRange', 'strategySwitch'],
    ['popChunkRange', 'bionicCheck'],
    ['bionicCheck', 'ttsEngineSelect'],
    ['autoNextCheck', 'popAmbienceSelect'],
    ['popAmbienceVolRange', 'keySpaceCheck']
  ];
  boundaries.forEach(([before, after], i) => {
    assert.ok(hrs[i] > at(before) && hrs[i] < at(after), `divider ${i + 1} must sit between ${before} and ${after}`);
  });
  assert.match(reader, /\.pop-divider \{[^}]*border: none;/);
});

test('custom page keys is the last row and every grouped control keeps its label inside its row', () => {
  const rows = [...popover.matchAll(/<div class="pop-row"/g)].map(m => m.index);
  const lastRow = popover.slice(rows[rows.length - 1]);
  assert.ok(lastRow.includes('id="keySpaceCheck"') && lastRow.includes('id="keyEnterCheck"'), 'keys group must be last');

  // applyI18n 通过 id + closest('.pop-row') 反查标签，重排后每个控件仍须落在带标签的行内
  for (const id of ['popLangSelect', 'themeDots', 'popFontRange', 'strategySwitch', 'popChunkRange', 'keySpaceCheck']) {
    const row = rowHtml(id);
    assert.match(row, /class="pop-label"/, `${id} row must keep a label`);
    assert.match(row, /<span>/, `${id} row label must keep a span`);
  }
  // 自动连播行是紧凑布局，标签为裸 span（applyI18n 用 span:first-child 定位）
  assert.match(rowHtml('autoNextCheck'), /^\s*<div class="pop-row"[^>]*>\s*<span/, 'autoNext row keeps its inline span label');
  assert.ok(rowHtml('popWidthRange').includes('id="widthLabel"'));
  assert.ok(rowHtml('bionicCheck').includes('id="bionicLabel"'));
  assert.ok(rowHtml('bionicCheck').includes('id="bionicHint"'));
  assert.ok(rowHtml('popAmbienceSelect').includes('id="ambienceLabel"'));
  assert.ok(rowHtml('popAmbienceVolRange').includes('id="ambienceVolLabel"'));

  const i18nSrc = extract('applyI18n');
  assert.match(i18nSrc, /closest\('\.pop-row'\)/);
  assert.ok(!/popRows\s*\[/.test(reader), 'applyI18n must not depend on positional row indexes');
});