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

test('in-place scroll follow: downward/upward hysteresis, big jump 38% pick, cooldown and TTS guards', () => {
  const ctx = load([
    'getInPlaceChunkRect',
    'pickInPlaceScrollChunk',
    'canAutoFollowInPlaceScroll',
    'markInPlaceManualSwitch',
    'focusChunk',
    'runInPlaceScrollFollow'
  ], {
    IN_PLACE_MANUAL_COOLDOWN_MS: 600,
    inPlaceScrollTimer: null,
    inPlaceLastScrollY: 0,
    inPlaceManualCooldownUntil: 0,
    settings: { mode: 'focus' },
    isTearingDown: false,
    isRestoringPosition: false,
    ttsState: { isSpeaking: false },
    chunks: [],
    currentIndex: 0,
    readingSample: { chunkIdx: 0, activeMs: 0 },
    focusPending: { words: 0 },
    flushReadingSample() {},
    flushFocusStats() {},
    renderCardMode() { throw new Error('must not render card mode in focus mode'); },
    renderInPlaceFocusCalls: [],
    renderInPlaceFocus(scrollToActive) {
      ctx.renderInPlaceFocusCalls.push({ idx: ctx.currentIndex, scrollToActive });
    },
    window: { scrollY: 0, innerHeight: 1000 },
    document: { scrollingElement: { scrollTop: 0 } },
    clearTimeout() {}
  });

  const pick = (rects, idx, vh, delta) => ctx.pickInPlaceScrollChunk(rects, idx, vh, delta);
  const canFollow = (state) => ctx.canAutoFollowInPlaceScroll(state);

  // 1. 向下滚动滞回：下一块 top > 40% (400px) 不切换；<= 40% 切换至 currentIndex + 1
  const downBefore = [
    { top: 0, bottom: 380 },
    { top: 410, bottom: 820 },
    { top: 840, bottom: 1200 }
  ];
  assert.equal(pick(downBefore, 0, 1000, 120), 0, 'downward scroll before 40% line stays on current chunk');

  const downCrossed = [
    { top: -20, bottom: 360 },
    { top: 390, bottom: 800 },
    { top: 820, bottom: 1180 }
  ];
  assert.equal(pick(downCrossed, 0, 1000, 120), 1, 'downward scroll crossing 40% switches to next chunk');

  // 2. 向上滚动滞回：刚切到块 1 后微滚回退，块 0 bottom 仍在 60% (600px) 之上 -> 不回弹防闪烁
  const microUpJitter = [
    { top: 10, bottom: 450 },
    { top: 470, bottom: 880 },
    { top: 900, bottom: 1260 }
  ];
  assert.equal(pick(microUpJitter, 1, 1000, -40), 1, 'micro upward scroll within 40%-60% hysteresis band does not flicker');

  // 向上滚动至上一块 bottom >= 60% (600px) -> 切回 currentIndex - 1
  const upCrossed = [
    { top: 220, bottom: 610 },
    { top: 630, bottom: 1040 },
    { top: 1060, bottom: 1420 }
  ];
  assert.equal(pick(upCrossed, 1, 1000, -200), 0, 'upward scroll crossing 60% switches back to previous chunk');

  // 3. 快速跨多块大跳滚动（拖拽滚动条）：直接选取距离视口 38% (380px) 最近的可见块
  const bigJumpRects = [
    { top: -2400, bottom: -2000 },
    { top: -1980, bottom: -1400 },
    { top: -1380, bottom: -800 },
    { top: -780, bottom: 120 },   // 可见，距 380 为 260
    { top: 150, bottom: 520 },    // 可见，覆盖 380（距离 0）
    { top: 540, bottom: 980 }     // 可见，距 380 为 160
  ];
  assert.equal(pick(bigJumpRects, 0, 1000, 2200), 4, 'big jump picks visible chunk covering 38% viewport line');

  // 38% 落在两块间隙时，取边缘距离 38% 更近的可见块
  const gapJumpRects = [
    { top: -1200, bottom: -800 },
    { top: 60, bottom: 320 },     // 距 380 为 60
    { top: 405, bottom: 760 }     // 距 380 为 25
  ];
  assert.equal(pick(gapJumpRects, 0, 1000, 1100), 2, 'big jump in gap picks visible chunk nearest to 38% line');

  // 4. 冲突防护锁：非 focus 模式 / 恢复定位 / 退出销毁 / TTS 朗读 / 600ms 手动冷却期
  assert.equal(canFollow({ mode: 'card', isTearingDown: false, isRestoringPosition: false, isTtsSpeaking: false, manualCooldownUntil: 0, now: 1000 }), false);
  assert.equal(canFollow({ mode: 'focus', isTearingDown: true, isRestoringPosition: false, isTtsSpeaking: false, manualCooldownUntil: 0, now: 1000 }), false);
  assert.equal(canFollow({ mode: 'focus', isTearingDown: false, isRestoringPosition: true, isTtsSpeaking: false, manualCooldownUntil: 0, now: 1000 }), false);
  assert.equal(canFollow({ mode: 'focus', isTearingDown: false, isRestoringPosition: false, isTtsSpeaking: true, manualCooldownUntil: 0, now: 1000 }), false);
  assert.equal(canFollow({ mode: 'focus', isTearingDown: false, isRestoringPosition: false, isTtsSpeaking: false, manualCooldownUntil: 1600, now: 1599 }), false);
  assert.equal(canFollow({ mode: 'focus', isTearingDown: false, isRestoringPosition: false, isTtsSpeaking: false, manualCooldownUntil: 1600, now: 1600 }), true);

  // 5. 端到端 runInPlaceScrollFollow：TTS 播放中与冷却期内屏蔽，放开后以 { scroll: false } 无感切块
  const makeNode = (top, bottom) => ({ isConnected: true, getBoundingClientRect: () => ({ top, bottom }) });
  ctx.chunks = [
    [makeNode(-20, 360)],
    [makeNode(390, 800)],
    [makeNode(820, 1180)]
  ];
  ctx.currentIndex = 0;

  // TTS 播放中 -> 跳过自动切块
  ctx.ttsState.isSpeaking = true;
  ctx.window.scrollY = 120;
  ctx.runInPlaceScrollFollow();
  assert.equal(ctx.currentIndex, 0, 'TTS speaking blocks auto-follow');
  assert.equal(ctx.renderInPlaceFocusCalls.length, 0);

  // 手动切换 600ms 冷却期内 -> 跳过自动切块
  ctx.ttsState.isSpeaking = false;
  ctx.markInPlaceManualSwitch(Date.now());
  ctx.window.scrollY = 240;
  ctx.runInPlaceScrollFollow();
  assert.equal(ctx.currentIndex, 0, 'manual switch 600ms cooldown blocks auto-follow');
  assert.equal(ctx.renderInPlaceFocusCalls.length, 0);

  // 冷却期结束后 -> 自动切到块 1，且 scrollToActive 为 false（绝不反向滚动）
  ctx.inPlaceManualCooldownUntil = Date.now() - 1;
  ctx.window.scrollY = 360;
  ctx.runInPlaceScrollFollow();
  assert.equal(ctx.currentIndex, 1, 'auto-follow switches to next chunk after cooldown');
  assert.deepEqual(ctx.renderInPlaceFocusCalls, [{ idx: 1, scrollToActive: false }], 'auto-follow updates focus silently without scrolling');
});

test('in-place scroll follow: small last chunk snaps at page bottom, leaves via 60% hysteresis, and short pages do not jump', () => {
  const ctx = load([
    'getInPlaceChunkRect',
    'pickInPlaceScrollChunk',
    'canAutoFollowInPlaceScroll',
    'markInPlaceManualSwitch',
    'focusChunk',
    'runInPlaceScrollFollow'
  ], {
    IN_PLACE_MANUAL_COOLDOWN_MS: 600,
    inPlaceScrollTimer: null,
    inPlaceLastScrollY: 0,
    inPlaceManualCooldownUntil: 0,
    settings: { mode: 'focus' },
    isTearingDown: false,
    isRestoringPosition: false,
    ttsState: { isSpeaking: false },
    chunks: [],
    currentIndex: 0,
    readingSample: { chunkIdx: 0, activeMs: 0 },
    focusPending: { words: 0 },
    flushReadingSample() {},
    flushFocusStats() {},
    renderCardMode() { throw new Error('must not render card mode in focus mode'); },
    renderInPlaceFocusCalls: [],
    renderInPlaceFocus(scrollToActive) {
      ctx.renderInPlaceFocusCalls.push({ idx: ctx.currentIndex, scrollToActive });
    },
    window: { scrollY: 0, innerHeight: 1000 },
    document: { scrollingElement: { scrollTop: 0, clientHeight: 1000, scrollHeight: 2400 } },
    clearTimeout() {}
  });

  const makeNode = (top, bottom) => ({ isConnected: true, getBoundingClientRect: () => ({ top, bottom }) });

  // 1. 末块较小（top=720 未越过 40%=400px 线），但页面可滚动且已触底 -> 自动聚焦最后一块且不滚动
  ctx.chunks = [
    [makeNode(-900, -200)],
    [makeNode(120, 560)],
    [makeNode(720, 920)]
  ];
  ctx.currentIndex = 1;
  ctx.inPlaceLastScrollY = 1200;
  ctx.window.scrollY = 1380; // 1380 + 1000 = 2380 >= 2400 - 24
  ctx.document.scrollingElement.scrollTop = 1380;

  // TTS 播放中仍受保护
  ctx.ttsState.isSpeaking = true;
  ctx.runInPlaceScrollFollow();
  assert.equal(ctx.currentIndex, 1, 'TTS speaking still blocks bottom snap');

  // 放开后触底自动聚焦末块
  ctx.ttsState.isSpeaking = false;
  ctx.inPlaceLastScrollY = 1200;
  ctx.runInPlaceScrollFollow();
  assert.equal(ctx.currentIndex, 2, 'reaching page bottom focuses small last chunk even below 40% line');
  assert.deepEqual(ctx.renderInPlaceFocusCalls, [{ idx: 2, scrollToActive: false }]);

  // 2. 从底部略微上滚离开触底区（prevRect.bottom=580 < 600）：沿用 60% 向上滞回，不立即跳回倒数第二块
  ctx.chunks = [
    [makeNode(-860, -160)],
    [makeNode(140, 580)],
    [makeNode(740, 940)]
  ];
  ctx.window.scrollY = 1340; // 1340 + 1000 = 2340 < 2376，已离开触底区
  ctx.document.scrollingElement.scrollTop = 1340;
  ctx.runInPlaceScrollFollow();
  assert.equal(ctx.currentIndex, 2, 'leaving bottom slightly does not immediately jump back before 60% hysteresis');

  // 继续上滚至上一块 bottom >= 600 (60%) -> 切回倒数第二块
  ctx.chunks = [
    [makeNode(-800, -100)],
    [makeNode(180, 620)],
    [makeNode(780, 980)]
  ];
  ctx.window.scrollY = 1280;
  ctx.document.scrollingElement.scrollTop = 1280;
  ctx.runInPlaceScrollFollow();
  assert.equal(ctx.currentIndex, 1, 'scrolling further up past 60% switches back to penultimate chunk');

  // 3. 单屏短文（scrollHeight - clientHeight <= 80）：即便在底部也不误跳尾块
  ctx.document.scrollingElement = { scrollTop: 40, clientHeight: 1000, scrollHeight: 1060 };
  ctx.window.scrollY = 40;
  ctx.inPlaceLastScrollY = 0;
  ctx.chunks = [
    [makeNode(40, 380)],
    [makeNode(420, 680)],
    [makeNode(720, 940)]
  ];
  ctx.currentIndex = 0;
  ctx.renderInPlaceFocusCalls.length = 0;
  ctx.runInPlaceScrollFollow();
  assert.equal(ctx.currentIndex, 0, 'single-screen short article must not jump to last chunk');
  assert.equal(ctx.renderInPlaceFocusCalls.length, 0);
});

test('reader.js wires in-place scroll follow, manual cooldown hooks and cleanup', () => {
  assert.match(reader, /function onDocumentScrollSync\(\) \{[\s\S]*?scheduleInPlaceScrollFollow\(\);[\s\S]*?\}/);
  assert.match(reader, /function goToChunk\([\s\S]*?markInPlaceManualSwitch\(\);/);
  assert.match(reader, /function jumpToTocEntry\([\s\S]*?markInPlaceManualSwitch\(\);/);
  assert.match(reader, /isTearingDown = true;[\s\S]*?clearTimeout\(inPlaceScrollTimer\);/);
});
