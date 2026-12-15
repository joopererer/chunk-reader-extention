const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

const reader = readFileSync('reader.js', 'utf8');
const popup = readFileSync('popup.js', 'utf8');
const history = readFileSync('history.js', 'utf8');

function extract(signature) {
  const source = reader.match(new RegExp('  function ' + signature + '\\([\\s\\S]+?\\n  \\}'))?.[0];
  assert.ok(source, 'missing function: ' + signature);
  return source;
}

const I18N = vm.runInNewContext(reader.match(/const I18N = \{[\s\S]+?\n  \};/)[0] + '\nI18N');
const LANGS = ['zh_CN', 'en', 'fr'];

// ==================== ① title 三语同步 ====================

test('speak button title follows language and playback state (idle / speaking / paused)', () => {
  const btn = { textContent: '', title: '', classList: { toggle: () => {} } };
  const ctx = vm.createContext({
    $: () => btn,
    ttsState: { isSpeaking: false, isPaused: false },
    applyAmbienceGain: () => {},
    t: key => I18N[ctx.lang][key]
  });
  vm.runInContext(extract('syncSpeakBtnUI'), ctx);
  for (const lang of LANGS) {
    ctx.lang = lang;
    const dict = I18N[lang];
    // 空闲：朗读
    ctx.ttsState = { isSpeaking: false, isPaused: false };
    vm.runInContext('syncSpeakBtnUI()', ctx);
    assert.equal(btn.textContent, dict.speakBtn);
    assert.equal(btn.title, dict.speakBtnTitle);
    // 播放中：停止朗读
    ctx.ttsState = { isSpeaking: true, isPaused: false };
    vm.runInContext('syncSpeakBtnUI()', ctx);
    assert.equal(btn.textContent, dict.stopBtn);
    assert.equal(btn.title, dict.stopBtnTitle);
    // 暂停：继续朗读
    ctx.ttsState = { isSpeaking: true, isPaused: true };
    vm.runInContext('syncSpeakBtnUI()', ctx);
    assert.equal(btn.textContent, dict.resumeBtn);
    assert.equal(btn.title, dict.resumeBtnTitle);
  }
});

test('bookmark button title follows language and bookmark state', () => {
  const btn = { textContent: '', title: '', classList: { toggle: () => {} } };
  const ctx = vm.createContext({
    $: () => btn,
    currentIndex: 3,
    savedNotes: [],
    t: key => I18N[ctx.lang][key]
  });
  vm.runInContext(extract('syncBookmarkBtnUI'), ctx);
  for (const lang of LANGS) {
    ctx.lang = lang;
    const dict = I18N[lang];
    ctx.savedNotes = [];
    vm.runInContext('syncBookmarkBtnUI()', ctx);
    assert.equal(btn.textContent, dict.bookmarkOff);
    assert.equal(btn.title, dict.bookmarkBtnTitle);
    ctx.savedNotes = [{ chunkIndex: 3 }];
    vm.runInContext('syncBookmarkBtnUI()', ctx);
    assert.equal(btn.textContent, dict.bookmarkOn);
    assert.equal(btn.title, dict.bookmarkOnTitle);
  }
});

test('reader templates carry no hardcoded titles; state sync points call the helpers', () => {
  for (const id of ['speakBtn', 'bookmarkBtn', 'rsvpBtn']) {
    assert.ok(!new RegExp('id="' + id + '"[^>]*title=').test(reader), 'hardcoded title on ' + id);
  }
  // applyI18n / 播放状态切换 / 书签刷新均走统一助手
  assert.ok((reader.match(/syncSpeakBtnUI\(\);/g) || []).length >= 4);
  assert.ok((reader.match(/syncBookmarkBtnUI\(\);/g) || []).length >= 2);
});

test('popup and history assign localized titles from their dictionaries', () => {
  for (const key of ['startBtnTitle', 'openPdfBtnTitle', 'viewAllBtnTitle', 'todayStatsTitle']) {
    assert.equal((popup.match(new RegExp(key + ':', 'g')) || []).length, 3, key + ' in 3 langs');
  }
  assert.ok(popup.includes("el('startBtn').title = t('startBtnTitle')"));
  assert.ok(popup.includes("el('openPdfBtn').title = t('openPdfBtnTitle')"));
  for (const key of ['themeObsidian', 'themeSepia', 'themePaper', 'themeForest']) {
    assert.equal((history.match(new RegExp(key + ':', 'g')) || []).length, 3, key + ' in 3 langs');
  }
  assert.ok(history.includes("p.title = t(themeKeys[p.dataset.val])"));
});

// ==================== ② 恢复锁与句子级指纹 ====================

test('saveState is suppressed while isRestoringPosition, then persists sentence fingerprint', () => {
  const writes = [];
  const ctx = vm.createContext({
    chrome: {
      runtime: { id: 'ext' },
      storage: { local: { set: obj => writes.push(JSON.parse(JSON.stringify(obj))) } }
    },
    showToast: () => {},
    t: key => key,
    chunks: new Array(7).fill([]),
    currentIndex: 3,
    settings: {},
    pageKey: 'progress_test',
    pageTitle: 'T',
    savedNotes: [],
    primaryAnchorByChunk: new Map([[3, { index: 2, snippet: 'para snippet' }]]),
    sentenceAnchorByChunk: new Map([[3, 'sentence fingerprint']]),
    sentenceAnchorIndexByChunk: new Map([[3, 5]]),
    isRestoringPosition: true,
    isTearingDown: false
  });
  vm.runInContext(extract('saveState'), ctx);
  // 锁定期间：模拟恢复途中滚动经过第 2 块也不得覆写存储进度
  vm.runInContext('currentIndex = 1; saveState();', ctx);
  assert.equal(writes.length, 0);
  // 解锁后正常持久化：进度仍为 4/7（index 3），并携带块索引 + 句索引 + 句指纹三重锚点
  vm.runInContext('currentIndex = 3; isRestoringPosition = false; saveState();', ctx);
  assert.equal(writes.length, 1);
  const saved = writes[0].progress_test;
  assert.equal(saved.currentIndex, 3);
  assert.equal(saved.progressRatio, 3 / 6);
  assert.equal(saved.anchoredChunkIndex, 3);
  assert.equal(saved.anchoredParagraphIndex, 2);
  assert.equal(saved.anchoredTextSnippet, 'para snippet');
  assert.equal(saved.anchoredSentenceIndex, 5);
  assert.equal(saved.anchoredSentenceSnippet, 'sentence fingerprint');
});

test('scroll sampler and card restore respect the restoring lock', () => {
  // scroll rAF 回调在销毁/锁定期间直接返回，不切换 currentIndex / 不 saveState
  assert.ok(/if \(isTearingDown \|\| isRestoringPosition\) \{\s*scrollTicking = false;\s*return;\s*\}/.test(reader));
  // 恢复期间卡片定位走 restoreScrollTo 瞬时直达真实滚动容器，而非平滑 scrollIntoView
  assert.ok(/if \(isRestoringPosition\) \{\s*restoreScrollTo\(stageScrollEl, cards\[currentIndex\]\);/.test(reader));
  // 滚动静止采样：TTS 播放中与恢复期间均暂停
  assert.ok(reader.includes('!ttsState.isSpeaking && !isRestoringPosition && Date.now() > primaryIdleSuppressedUntil'));
});

test('sentence fingerprint normalizes whitespace and keeps first 36 chars', () => {
  const snippet = vm.runInNewContext(
    extract('anchorTextSnippet') + '\n' + extract('sentenceTextSnippet') + '\nsentenceTextSnippet'
  );
  assert.equal(snippet('  你好\n  世界  '), '你好 世界');
  const long = 'a'.repeat(60);
  assert.equal(snippet(long), 'a'.repeat(36));
  assert.equal(snippet(''), '');
  assert.equal(snippet(null), '');
});

test('resolveAnchorTarget prefers sentence > paragraph snippet > legacy index', () => {
  const ctx = vm.createContext({});
  vm.runInContext([
    extract('anchorTextSnippet'),
    extract('sentenceTextSnippet'),
    extract('findAnchorParagraphIndex'),
    extract('resolveAnchorTarget')
  ].join('\n'), ctx);
  const paragraphTexts = ['Alpha paragraph one', 'Beta paragraph two', 'Gamma paragraph three'];
  const sentenceEntries = [{ index: 4, text: 'Beta sentence start.', el: 'EL_BETA', paraIdx: 1 }];
  // 句指纹命中：即使段指纹指向第 0 段、旧索引为 2，也精确命中第 1 段的句子
  const hit = vm.runInContext('resolveAnchorTarget(texts, entries, "Beta sentence start.", "Alpha paragraph one", 2)',
    Object.assign(ctx, { texts: paragraphTexts, entries: sentenceEntries }));
  assert.equal(hit.paraIdx, 1);
  assert.equal(hit.sentenceEl, 'EL_BETA');
  // 句指纹未命中 → 段指纹
  const para = vm.runInContext('resolveAnchorTarget(texts, entries, "missing sentence", "Gamma paragraph three", 0)', ctx);
  assert.equal(para.paraIdx, 2);
  assert.equal(para.sentenceEl, null);
  // 句、段均未命中 → 旧索引
  const fallback = vm.runInContext('resolveAnchorTarget(texts, entries, "", "", 1)', ctx);
  assert.equal(fallback.paraIdx, 1);
  // 全部失效 → -1
  const none = vm.runInContext('resolveAnchorTarget(texts, entries, "", "", 9)', ctx);
  assert.equal(none.paraIdx, -1);
});

test('setSentenceAnchor locks paragraph + sentence index + 36-char fingerprint and saves immediately', () => {
  const calls = [];
  const map = new Map();
  const idxMap = new Map();
  const ctx = vm.createContext({
    setPrimaryAnchor: (c, p) => calls.push('primary:' + c + ':' + p),
    saveState: () => calls.push('save'),
    sentenceAnchorByChunk: map,
    sentenceAnchorIndexByChunk: idxMap
  });
  vm.runInContext(extract('anchorTextSnippet') + '\n' + extract('sentenceTextSnippet') + '\n' + extract('setSentenceAnchor'), ctx);
  vm.runInContext('setSentenceAnchor(3, 2, text, 7)', Object.assign(ctx, { text: '  ' + 'b'.repeat(60) }));
  assert.deepEqual(calls, ['primary:3:2', 'save']);
  assert.equal(map.get(3), 'b'.repeat(36));
  assert.equal(idxMap.get(3), 7);
  // 缺省句索引（-1）时仍记录指纹，索引置 -1
  vm.runInContext('setSentenceAnchor(4, 1, "另一句。")', ctx);
  assert.equal(map.get(4), '另一句。');
  assert.equal(idxMap.get(4), -1);
  // 非法段落索引不产生任何写入
  calls.length = 0;
  vm.runInContext('setSentenceAnchor(3, -1, "x")', ctx);
  assert.deepEqual(calls, []);
});

test('click-to-read, TTS playback and selection bookmark all record sentence anchors', () => {
  assert.ok((reader.match(/setSentenceAnchor\(/g) || []).length >= 4);
  assert.ok(reader.includes('setSentenceAnchor(currentIndex, paraIdx, text, Number(el.dataset.sentenceIndex))'));
  assert.ok(reader.includes('setSentenceAnchor(chunkIdx, paraIdx, sentenceFullText(card || pagedCardEl, el), Number(el.dataset.sentenceIndex))'));
  assert.ok(reader.includes('setSentenceAnchor(currentIndex, paraIdx, sentenceFullText(card, selSentence), Number(selSentence.dataset.sentenceIndex))'));
});

test('restore flow: instant locate, 1.5s image recalibration window, unlock + pulse, cleanup', () => {
  // 恢复目标匹配走 句索引+句指纹 > 块内句指纹 > 段指纹 > 索引（六参三重定位）
  assert.ok(reader.includes('resolveAnchorTarget(paragraphs.map(p => p.textContent), entries, restoredSentenceSnippet, restoredAnchorSnippet, restoredAnchorIndex, restoredSentenceIndex)'));
  // 主定位与重校准均对真实滚动容器直接赋值 scrollTop（瞬时，不受 CSS smooth 影响）
  assert.ok(reader.includes('const scrollTop = restoreScrollTo(container, hitEl);'));
  assert.ok(reader.includes('if (target) restoreScrollTo(restoreContainer(), info.sentenceEl || target);'));
  // 解锁前打印 [ChunkReader Restore] 诊断日志（目标块 / 命中文本 / 最终 scrollTop）
  assert.ok(reader.includes("console.log('[ChunkReader Restore]', { chunk: (currentIndex + 1) + '/' + chunks.length, sentenceIndex: info.sentenceIndex, hitText, scrollTop });"));
  // 1.5 秒重校准窗口 + 用户手动滚动即终止
  assert.ok(reader.includes('restoreCalibrateDeadline = Date.now() + 1500'));
  assert.ok(reader.includes('if (userScrolledSinceRestore || Date.now() > restoreCalibrateDeadline) return;'));
  // 目标块及上方前置块的 img load 与 ResizeObserver 均触发重校准
  assert.ok(reader.includes(".slice(0, currentIndex + 1)"));
  assert.ok(reader.includes("img.addEventListener('load', recalibrateRestore, { once: true })"));
  assert.ok(reader.includes('restoreResizeObserver = new ResizeObserver'));
  // 解锁后触发脉冲高亮，且恢复期间 saveState 被锁守卫
  assert.ok(/finishRestore\(\);\s*target\.classList\.add\('cr-anchor-pulse'\)/.test(reader));
  assert.ok(reader.includes('if (isRestoringPosition) return;'));
  // 新定时器 / observer / 监听入 cleanup
  assert.ok(reader.includes('clearTimeout(restoreCalibrateTimer);'));
  assert.ok(reader.includes('restoreResizeObserver?.disconnect();'));
  assert.ok(reader.includes("document.removeEventListener('keydown', onRestoreUserScroll, true);"));
});

// ==================== ③ 销毁坍缩归零 / 三重定位 / 容器居中偏移 ====================

test('teardown: isTearingDown blocks saveState even when container collapses to chunk 0', () => {
  const writes = [];
  const ctx = vm.createContext({
    chrome: {
      runtime: { id: 'ext' },
      storage: { local: { set: obj => writes.push(JSON.parse(JSON.stringify(obj))) } }
    },
    showToast: () => {},
    t: key => key,
    chunks: new Array(7).fill([]),
    currentIndex: 3,
    settings: {},
    pageKey: 'progress_test',
    pageTitle: 'T',
    savedNotes: [],
    primaryAnchorByChunk: new Map([[3, { index: 2, snippet: 'para snippet' }]]),
    sentenceAnchorByChunk: new Map(),
    sentenceAnchorIndexByChunk: new Map(),
    isRestoringPosition: false,
    isTearingDown: true
  });
  vm.runInContext(extract('saveState'), ctx);
  // 模拟退出瞬间：卸载节点 / 容器高度归零导致 currentIndex 坍缩为 0 —— 不得覆写历史进度 4/7
  vm.runInContext('currentIndex = 0; saveState();', ctx);
  assert.equal(writes.length, 0);
  // cleanup 第一步即置销毁锁并摘除滚动监听，先于任何 flush / DOM 卸载
  const cleanup = reader.match(/window\.__chunkReaderCleanup = \(\) => \{[\s\S]+?\n  \};/)[0];
  const body = cleanup.slice(cleanup.indexOf('{') + 1);
  const lockPos = body.indexOf('isTearingDown = true;');
  assert.ok(lockPos >= 0, 'cleanup must set isTearingDown');
  assert.ok(lockPos < body.indexOf('stopSpeaking'), 'lock before any flush');
  assert.ok(lockPos < body.indexOf('flushReadingSample'), 'lock before flushReadingSample (which saves state)');
  assert.ok(lockPos < body.indexOf('host.remove()'), 'lock before DOM removal');
  assert.ok(cleanup.includes("stageScrollEl.removeEventListener('scroll', onStageScroll);"));
  assert.ok(cleanup.includes("pagedCardEl.removeEventListener('scroll', onPagedCardScroll);"));
  // 页面卸载（beforeunload / pagehide）同样走销毁锁流程
  assert.ok(reader.includes('function onPageUnload() { window.__chunkReaderCleanup?.(); }'));
  assert.ok(reader.includes("window.addEventListener('pagehide', onPageUnload);"));
  assert.ok(reader.includes("window.addEventListener('beforeunload', onPageUnload);"));
  assert.ok(reader.includes("window.removeEventListener('pagehide', onPageUnload);"));
  assert.ok(reader.includes("window.removeEventListener('beforeunload', onPageUnload);"));
  // 滚动静止采样定时器同样受销毁锁守卫
  assert.ok(reader.includes("if (isTearingDown || document.visibilityState === 'hidden' || settings.mode !== 'card') return;"));
});

test('duplicate short sentences: sentenceIndex hits the second occurrence exactly', () => {
  const ctx = vm.createContext({});
  vm.runInContext([
    extract('anchorTextSnippet'),
    extract('sentenceTextSnippet'),
    extract('findAnchorParagraphIndex'),
    extract('resolveAnchorTarget')
  ].join('\n'), ctx);
  const texts = ['重复短句。第一段后续内容各不相同', '重复短句。第二段后续内容各不相同'];
  const entries = [
    { index: 0, text: '重复短句。', el: 'EL_FIRST', paraIdx: 0 },
    { index: 5, text: '重复短句。', el: 'EL_SECOND', paraIdx: 1 }
  ];
  Object.assign(ctx, { texts, entries });
  // 同前缀指纹撞车场景：sentenceIndex=5 指向第二处 → 精准命中第二个元素，零撞车
  const hit = vm.runInContext('resolveAnchorTarget(texts, entries, "重复短句。", "", -1, 5)', ctx);
  assert.equal(hit.sentenceEl, 'EL_SECOND');
  assert.equal(hit.paraIdx, 1);
  assert.equal(hit.sentenceIndex, 5);
  // 分块大小变化致句索引偏移（块内已无索引 5）→ 回退块内句指纹搜索
  ctx.shiftedEntries = [{ index: 2, text: '重复短句。', el: 'EL_FIRST', paraIdx: 0 }];
  const shifted = vm.runInContext('resolveAnchorTarget(texts, shiftedEntries, "重复短句。", "", -1, 5)', ctx);
  assert.equal(shifted.sentenceEl, 'EL_FIRST');
  assert.equal(shifted.sentenceIndex, 2);
  // sentenceIndex 对应元素指纹不吻合（文本已改写）→ 不误用该句，回退段指纹
  ctx.rewritten = [{ index: 5, text: '完全不同的句子。', el: 'EL_OTHER', paraIdx: 1 }];
  const miss = vm.runInContext('resolveAnchorTarget(texts, rewritten, "重复短句。", "重复短句。第二段后续内容各不相同", 0, 5)', ctx);
  assert.equal(miss.sentenceEl, null);
  assert.equal(miss.paraIdx, 1);
});

test('restoreScrollTo assigns container scrollTop instantly with topbar offset and 35% centering', () => {
  const styleLog = [];
  let sb = 'smooth';
  const style = {};
  Object.defineProperty(style, 'scrollBehavior', {
    get: () => sb,
    set: v => { styleLog.push(v); sb = v; }
  });
  const container = {
    scrollTop: 100,
    clientHeight: 800,
    style,
    getBoundingClientRect: () => ({ top: 56 })
  };
  const target = { getBoundingClientRect: () => ({ top: 1256 }) };
  const ctx = vm.createContext({ topbarEl: { offsetHeight: 64 } });
  vm.runInContext(extract('restoreScrollTo'), ctx);
  Object.assign(ctx, { container, target });
  const result = vm.runInContext('restoreScrollTo(container, target)', ctx);
  // visibleTop = max(56, 64) = 64（扣除固定工具栏）；targetOffset = 1256 - 64 + 100 = 1292
  // desired = 1292 - 800 * 0.35 = 1012，直接赋值容器 scrollTop（非 window.scrollY）
  assert.equal(container.scrollTop, 1012);
  assert.equal(result, 1012);
  // 赋值期间临时关闭 CSS smooth，结束后还原
  assert.deepEqual(styleLog, ['auto', 'smooth']);
  // 目标靠近顶部时钳制为 0，不出现负 scrollTop
  container.scrollTop = 0;
  ctx.nearTop = { getBoundingClientRect: () => ({ top: 100 }) };
  assert.equal(vm.runInContext('restoreScrollTo(container, nearTop)', ctx), 0);
  // 工具栏缺失时回退 64px；容器/目标缺失返回 -1 且不写入
  ctx.topbarEl = null;
  container.scrollTop = 100;
  assert.equal(vm.runInContext('restoreScrollTo(container, target)', ctx), 1012);
  assert.equal(vm.runInContext('restoreScrollTo(null, target)', ctx), -1);
  assert.equal(container.scrollTop, 1012);
});
