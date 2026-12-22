const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');

const reader = readFileSync('reader.js', 'utf8');

// ==================== 排版变量变化与分块策略联动测试 ====================

test('scheduleRelayoutRechunk: viewport strategy triggers rechunk on font/width/resize', () => {
  // 确认 scheduleRelayoutRechunk 函数存在且包含 viewport 分支的 rechunk 逻辑
  const fnMatch = reader.match(/function scheduleRelayoutRechunk\(\)[\s\S]+?\n  \}/);
  assert.ok(fnMatch, 'scheduleRelayoutRechunk function must exist');
  const fn = fnMatch[0];
  
  // 必须包含 viewport 策略判断
  assert.ok(fn.includes("strategy === 'viewport'"), 'must check viewport strategy');
  // 必须调用 buildChunks 重新分块
  assert.ok(fn.includes('buildChunks(rawBlocks'), 'must call buildChunks for viewport');
  // 必须重建进度节点
  assert.ok(fn.includes('renderProgressNodes()'), 'must rebuild progress nodes');
  // 必须重建流式布局
  assert.ok(fn.includes('buildScrollStage()'), 'must rebuild scroll stage');
  // 必须跳转到当前块
  assert.ok(fn.includes('goToChunk(currentIndex'), 'must restore current chunk');
});

test('scheduleRelayoutRechunk: non-viewport strategies only re-render without rechunk', () => {
  const fnMatch = reader.match(/function scheduleRelayoutRechunk\(\)[\s\S]+?\n  \}/);
  const fn = fnMatch[0];
  
  // else 分支：非 viewport 策略仅重渲染
  assert.ok(fn.includes('renderCardMode('), 'must re-render card mode');
  assert.ok(fn.includes('renderInPlaceFocus('), 'must re-render in-place focus');
  // 不应在 else 分支调用 buildChunks
  const elseBranch = fn.split('} else {')[1];
  assert.ok(elseBranch, 'must have else branch for non-viewport strategies');
  assert.ok(!elseBranch.includes('buildChunks('), 'non-viewport strategies must NOT call buildChunks');
});

test('scheduleRelayoutRechunk: uses 200ms debounce timer', () => {
  const fnMatch = reader.match(/function scheduleRelayoutRechunk\(\)[\s\S]+?\n  \}/);
  const fn = fnMatch[0];
  
  // 必须使用 setTimeout 防抖
  assert.ok(fn.includes('setTimeout('), 'must use setTimeout for debounce');
  // 防抖间隔应在 180-250ms 范围内
  const timerMatch = fn.match(/setTimeout\([\s\S]+?,\s*(\d+)\)/);
  assert.ok(timerMatch, 'must have debounce delay');
  const delay = parseInt(timerMatch[1], 10);
  assert.ok(delay >= 180 && delay <= 250, `debounce delay ${delay}ms should be 180-250ms`);
});

test('popFontRange input handler calls scheduleRelayoutRechunk', () => {
  // 字号滑块 input 事件必须触发联动
  const match = reader.match(/popFontRange\.addEventListener\('input',[\s\S]+?scheduleRelayoutRechunk\(\)/);
  assert.ok(match, 'font size change must trigger relayout');
});

test('popWidthRange input handler calls scheduleRelayoutRechunk', () => {
  // 版心宽度滑块 input 事件必须触发联动
  const match = reader.match(/popWidthRange\.addEventListener\('input',[\s\S]+?scheduleRelayoutRechunk\(\)/);
  assert.ok(match, 'content width change must trigger relayout');
});

test('fontSelect change handler calls scheduleRelayoutRechunk', () => {
  // 正文字体下拉 change 事件必须触发联动
  const match = reader.match(/\$\('fontSelect'\)\.addEventListener\('change'[\s\S]+?\}\);/);
  assert.ok(match, 'fontSelect change handler must exist');
  const handler = match[0];
  assert.ok(handler.includes('scheduleRelayoutRechunk()'), 'font family change must trigger relayout');
});

test('window resize event listener calls scheduleRelayoutRechunk', () => {
  // 窗口 resize 必须触发联动
  const match = reader.match(/window\.addEventListener\('resize'[\s\S]+?\);/);
  assert.ok(match, 'window resize listener must exist');
  const listener = match[0];
  assert.ok(listener.includes('scheduleRelayoutRechunk'), 'resize must trigger relayout');
});

test('buildChunksViewport subtracts topbar height from available viewport', () => {
  // viewport 策略必须扣除 topbar 高度再计算目标高度
  const fnMatch = reader.match(/function buildChunksViewport\(blocks\)[\s\S]+?const targetHeight[\s\S]+?;/);
  assert.ok(fnMatch, 'buildChunksViewport must define targetHeight');
  const code = fnMatch[0];
  
  // 必须获取 topbar 高度
  assert.ok(code.includes('topbarEl') || code.includes('topbarH'), 'must reference topbar height');
  // 必须从 innerHeight 中扣除 topbar
  assert.ok(code.includes('innerHeight') && code.includes('-'), 'must subtract from innerHeight');
});

test('buildChunksViewport measureContainer inherits current CSS variables', () => {
  // 测量容器必须继承当前 settings 的 contentWidth/fontFamily/fontSize
  const fnMatch = reader.match(/function buildChunksViewport\(blocks\)[\s\S]+?measureContainer\.style\.cssText[\s\S]+?`;/);
  assert.ok(fnMatch, 'measureContainer style must be set');
  const style = fnMatch[0];
  
  // 必须使用 settings.contentWidth
  assert.ok(style.includes('settings.contentWidth'), 'must use current contentWidth');
  // 必须使用 settings.fontFamily
  assert.ok(style.includes('settings.fontFamily'), 'must use current fontFamily');
  // 必须使用 settings.fontSize
  assert.ok(style.includes('settings.fontSize'), 'must use current fontSize');
  // 必须有 line-height
  assert.ok(style.includes('line-height'), 'must set line-height');
});

test('buildChunksSemantic is purely text-based without pixel measurements', () => {
  // 语义策略不应依赖像素测量
  const fnMatch = reader.match(/function buildChunksSemantic\(blocks[\s\S]+?\n  \}/);
  assert.ok(fnMatch, 'buildChunksSemantic must exist');
  const fn = fnMatch[0];
  
  // 不应包含 DOM 测量相关代码
  assert.ok(!fn.includes('offsetHeight'), 'semantic strategy must not use offsetHeight');
  assert.ok(!fn.includes('offsetWidth'), 'semantic strategy must not use offsetWidth');
  assert.ok(!fn.includes('getBoundingClientRect'), 'semantic strategy must not use getBoundingClientRect');
  assert.ok(!fn.includes('measureContainer'), 'semantic strategy must not create measure container');
  // 应使用文本计量
  assert.ok(fn.includes('countReadingUnits') || fn.includes('nodeUnits'), 'must use text-based unit counting');
});

test('buildChunksCognitive is purely text-based without pixel measurements', () => {
  // 认知负荷策略不应依赖像素测量
  const fnMatch = reader.match(/function buildChunksCognitive\(blocks\)[\s\S]+?\n  \}/);
  assert.ok(fnMatch, 'buildChunksCognitive must exist');
  const fn = fnMatch[0];
  
  // 不应包含 DOM 测量相关代码
  assert.ok(!fn.includes('offsetHeight'), 'cognitive strategy must not use offsetHeight');
  assert.ok(!fn.includes('offsetWidth'), 'cognitive strategy must not use offsetWidth');
  assert.ok(!fn.includes('getBoundingClientRect'), 'cognitive strategy must not use getBoundingClientRect');
  assert.ok(!fn.includes('measureContainer'), 'cognitive strategy must not create measure container');
  // 应使用认知权重乘数
  assert.ok(fn.includes('getCognitiveMultiplier') || fn.includes('multiplier'), 'must use cognitive load multiplier');
});

test('buildChunksUnits is purely text-based without pixel measurements', () => {
  // 固定词数策略不应依赖像素测量
  const fnMatch = reader.match(/function buildChunksUnits\(blocks[\s\S]+?\n  \}/);
  assert.ok(fnMatch, 'buildChunksUnits must exist');
  const fn = fnMatch[0];
  
  // 不应包含 DOM 测量相关代码
  assert.ok(!fn.includes('offsetHeight'), 'units strategy must not use offsetHeight');
  assert.ok(!fn.includes('offsetWidth'), 'units strategy must not use offsetWidth');
  assert.ok(!fn.includes('measureContainer'), 'units strategy must not create measure container');
  // 应使用词数计量
  assert.ok(fn.includes('countReadingUnits') || fn.includes('targetUnits'), 'must use unit counting');
});

test('cleanup removes resize listener and clears relayout timer', () => {
  // 销毁流程必须清理 resize 监听和防抖定时器
  const cleanupMatch = reader.match(/window\.__chunkReaderCleanup = \(\) => \{[\s\S]+?\n  \};/);
  assert.ok(cleanupMatch, 'cleanup function must exist');
  const cleanup = cleanupMatch[0];
  
  // 必须移除 resize 监听
  assert.ok(cleanup.includes("removeEventListener('resize'"), 'must remove resize listener');
  // 必须清除防抖定时器
  assert.ok(cleanup.includes('clearTimeout(_relayoutTimer)'), 'must clear relayout timer');
});

test('quote-bg CSS variable is set correctly (not quote.bg)', () => {
  // 修复了 --quote.bg 的 typo，应为 --quote-bg
  const match = reader.match(/host\.style\.setProperty\('--quote-bg'/);
  assert.ok(match, 'must set --quote-bg (with hyphen, not dot)');
  
  // 不应存在 --quote.bg 的错误写法
  const wrongMatch = reader.match(/host\.style\.setProperty\('--quote\.bg'/);
  assert.ok(!wrongMatch, 'must NOT have --quote.bg typo');
});
