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

// vm realm 的数组/对象与宿主不同原型，统一 JSON 归一化后再深比较
const plain = value => JSON.parse(JSON.stringify(value));

// ==================== ① 目录跨块索引提取 ====================

test('extractTocEntries collects H1-H4 across chunks with chunk/node indices', () => {
  const ctx = load(['extractTocEntries']);
  const h = (tag, text) => ({ tagName: tag, innerText: text });
  const chunks = [
    [h('H1', '  第一章   起点 '), h('P', '正文'), h('H3', '细节')],
    [h('P', '过渡段落'), h('IMG', '')],
    [h('H2', '第二章'), h('H4', '小节'), h('H5', '越界层级')]
  ];
  assert.equal(vm.runInContext('extractTocEntries([null, null, null])', ctx).length, 0);

  ctx.chunks = chunks;
  const result = vm.runInContext('extractTocEntries(chunks)', ctx);
  assert.equal(result.length, 4);
  assert.deepEqual(
    plain(result.map(e => [e.chunkIndex, e.nodeIndex, e.level, e.text])),
    [[0, 0, 1, '第一章 起点'], [0, 2, 3, '细节'], [2, 0, 2, '第二章'], [2, 1, 4, '小节']]
  );
  // 保留原始节点引用，供点击定位与滚动高亮使用
  assert.equal(result[0].node, chunks[0][0]);
  assert.equal(result[3].node, chunks[2][1]);
});

test('extractTocEntries skips empty headings, tolerates textContent and bad input', () => {
  const ctx = load(['extractTocEntries']);
  ctx.chunks = [
    [{ tagName: 'H2', innerText: '   ' }],
    [{ tagName: 'h2', textContent: '来自 textContent' }],
    null,
    [{ tagName: 'P', innerText: 'x' }, { tagName: 'H1', innerText: 'a'.repeat(80) }]
  ];
  const result = vm.runInContext('extractTocEntries(chunks)', ctx);
  assert.equal(result.length, 2);
  assert.equal(result[0].text, '来自 textContent');
  assert.equal(result[0].chunkIndex, 1);
  assert.equal(result[1].text.length, 61);
  assert.ok(result[1].text.endsWith('…'));
  assert.equal(vm.runInContext('extractTocEntries(null)', ctx).length, 0);
  assert.equal(vm.runInContext('extractTocEntries([])', ctx).length, 0);
});

test('findActiveTocIndex tracks the last heading at or before reading position', () => {
  const ctx = load(['extractTocEntries', 'findActiveTocIndex']);
  ctx.chunks = [
    [{ tagName: 'H1', innerText: 'A' }],
    [{ tagName: 'P', innerText: 'p' }, { tagName: 'H2', innerText: 'B' }],
    [{ tagName: 'H2', innerText: 'C' }]
  ];
  vm.runInContext('var entries = extractTocEntries(chunks)', ctx);
  const at = (c, n) => vm.runInContext(`findActiveTocIndex(entries, ${c}, ${n})`, ctx);
  assert.equal(at(0, 0), 0);
  assert.equal(at(1, 0), 0);
  assert.equal(at(1, 1), 1);
  assert.equal(at(1, 9), 1);
  assert.equal(at(2, 0), 2);
  assert.equal(vm.runInContext('findActiveTocIndex([], 0, 0)', ctx), -1);
});

// ==================== ② 版心宽度边界钳制 ====================

test('clampContentWidth clamps to 600-960 and falls back to 740', () => {
  const ctx = load(['clampContentWidth']);
  const clamp = expr => vm.runInContext('clampContentWidth(' + expr + ')', ctx);
  assert.equal(clamp('740'), 740);
  assert.equal(clamp('600'), 600);
  assert.equal(clamp('960'), 960);
  assert.equal(clamp('320'), 600);
  assert.equal(clamp('4000'), 960);
  assert.equal(clamp('-1'), 600);
  assert.equal(clamp('0'), 600);
  assert.equal(clamp('741.6'), 742);
  assert.equal(clamp('"820"'), 820);
  assert.equal(clamp('null'), 600);
  assert.equal(clamp('undefined'), 740);
  assert.equal(clamp('"wide"'), 740);
  assert.equal(clamp('NaN'), 740);
  assert.equal(clamp('Infinity'), 740);
});

// ==================== ③ 白噪音 TTS 音量压低计算 ====================

test('computeAmbienceGain ducks to 30% while TTS is active', () => {
  const ctx = load(['computeAmbienceGain']);
  const gain = (expr, active) => vm.runInContext(`computeAmbienceGain(${expr}, ${active})`, ctx);
  assert.equal(gain('0.5', false), 0.5);
  assert.equal(gain('0.5', true), 0.15);
  assert.equal(gain('1', true), 0.3);
  assert.equal(gain('0', true), 0);
  assert.equal(gain('0.2', true), 0.06);
  // 越界与非法输入先钳制再压低
  assert.equal(gain('3', false), 1);
  assert.equal(gain('3', true), 0.3);
  assert.equal(gain('-2', true), 0);
  assert.equal(gain('"0.8"', true), 0.24);
  assert.equal(gain('undefined', true), 0);
  assert.equal(gain('NaN', false), 0);
  // 恢复后回到原设定，不残留压低值
  assert.equal(gain('0.7', true), 0.21);
  assert.equal(gain('0.7', false), 0.7);
});

// ==================== ④ 顶部进度百分比计算 ====================

test('computeOverallProgress blends chunk index and in-chunk scroll ratio', () => {
  const ctx = load(['computeOverallProgress']);
  const pct = (i, total, expr) => vm.runInContext(`computeOverallProgress(${i}, ${total}, ${expr})`, ctx);
  assert.equal(pct(0, 10, '0'), 0);
  assert.equal(pct(0, 10, '1'), 10);
  assert.equal(pct(4, 10, '0.5'), 45);
  assert.equal(pct(9, 10, '1'), 100);
  assert.equal(pct(0, 1, '0.42'), 42);
  assert.equal(pct(0, 1, '1'), 100);
  // 边界钳制
  assert.equal(pct(-3, 10, '0'), 0);
  assert.equal(pct(99, 10, '1'), 100);
  assert.equal(pct(2, 10, '-1'), 20);
  assert.equal(pct(2, 10, '5'), 30);
  assert.equal(pct(2, 10, 'undefined'), 20);
  assert.equal(pct(2, 10, 'NaN'), 20);
  assert.equal(pct(0, 0, '1'), 0);
  assert.equal(pct(0, -5, '1'), 0);
  // 单调不回退
  let prev = -1;
  for (let i = 0; i < 8; i++) {
    for (const r of ['0', '0.25', '0.5', '0.75', '1']) {
      const cur = pct(i, 8, r);
      assert.ok(cur >= prev, `progress went backwards at ${i}/${r}`);
      prev = cur;
    }
  }
  assert.equal(prev, 100);
});
