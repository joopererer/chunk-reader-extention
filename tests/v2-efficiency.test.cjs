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

const rsvpHelpers = ['rsvpOrpIndex', 'rsvpWordOrp', 'rsvpPauseMultiplier', 'rsvpCjkGroups', 'rsvpTokensFromText']
  .map(extract).join('\n');

test('RSVP english ORP index follows the 30% recognition-point ladder', () => {
  const orp = vm.runInNewContext(extract('rsvpOrpIndex') + '\nrsvpOrpIndex');
  assert.equal(orp(1), 0);
  assert.equal(orp(2), 1);
  assert.equal(orp(5), 1);
  assert.equal(orp(6), 2);
  assert.equal(orp(9), 2);
  assert.equal(orp(10), 3);
  assert.equal(orp(13), 3);
  assert.equal(orp(14), 4);
  assert.equal(orp(30), 4);
});

test('RSVP word ORP skips leading punctuation and keeps the core-letter ladder', () => {
  const ctx = vm.createContext({});
  vm.runInContext(extract('rsvpOrpIndex') + '\n' + extract('rsvpWordOrp'), ctx);
  assert.equal(vm.runInContext('rsvpWordOrp("reading")', ctx), 2);
  assert.equal(vm.runInContext('rsvpWordOrp("a")', ctx), 0);
  assert.equal(vm.runInContext('rsvpWordOrp("\u201cHello,")', ctx), 2);
  assert.equal(vm.runInContext('rsvpWordOrp("internationalization")', ctx), 4);
});

test('RSVP pause multipliers: comma 1.4x, sentence end 2.0x, long word 1.25x', () => {
  const pause = vm.runInNewContext(extract('rsvpPauseMultiplier') + '\nrsvpPauseMultiplier');
  assert.equal(pause('hello,'), 1.4);
  assert.equal(pause('word;'), 1.4);
  assert.equal(pause('你好，'), 1.4);
  assert.equal(pause('顿号、'), 1.4);
  assert.equal(pause('done.'), 2.0);
  assert.equal(pause('Wow!'), 2.0);
  assert.equal(pause('真的吗？'), 2.0);
  assert.equal(pause('结束。'), 2.0);
  assert.equal(pause(''), 2.0);
  assert.equal(pause('internationalization'), 1.25);
  assert.equal(pause('short'), 1);
  assert.equal(pause('你好'), 1);
  // 标点优先级高于长词倍率
  assert.equal(pause('internationalization,'), 1.4);
});

test('RSVP CJK runs split into 2-3 character groups without trailing singletons', () => {
  const groups = vm.runInNewContext(extract('rsvpCjkGroups') + '\nrsvpCjkGroups');
  assert.deepEqual(Array.from(groups('你好世界')), ['你好', '世界']);
  assert.deepEqual(Array.from(groups('你好世界啊')), ['你好', '世界啊']);
  assert.deepEqual(Array.from(groups('一二三四五六七')), ['一二', '三四', '五六七']);
  assert.deepEqual(Array.from(groups('三个字')), ['三个字']);
  assert.deepEqual(Array.from(groups('中')), ['中']);
  assert.deepEqual(Array.from(groups('')), []);
});

test('RSVP mixed zh/en tokenizer merges stray punctuation and forces paragraph pauses', () => {
  const ctx = vm.createContext({});
  vm.runInContext(rsvpHelpers, ctx);
  const tokens = Array.from(vm.runInContext('rsvpTokensFromText(text)', Object.assign(ctx, {
    text: 'Hello world, 这是一个测试。'
  })), t => ({ ...t }));
  assert.deepEqual(tokens.map(t => t.text), ['Hello', 'world,', '这是', '一个', '测试。']);
  assert.deepEqual(tokens.map(t => t.kind), ['word', 'word', 'cjk', 'cjk', 'cjk']);
  assert.equal(tokens[0].orp, 1);
  assert.equal(tokens[1].pause, 1.4);
  assert.equal(tokens[4].pause, 2.0);
  // CJK 组中心字对齐：2 字组取第 1 字、3 字组取第 2 字
  assert.equal(tokens[2].orp, 0);
  const three = Array.from(vm.runInContext('rsvpTokensFromText("三个字")', ctx), t => ({ ...t }));
  assert.equal(three[0].orp, 1);
  // 段落换行 → 行尾 token 强制 2.0x
  const lines = Array.from(vm.runInContext('rsvpTokensFromText("One two\\nThree")', ctx), t => ({ ...t }));
  assert.deepEqual(lines.map(t => t.text), ['One', 'two', 'Three']);
  assert.equal(lines[1].pause, 2.0);
  assert.equal(lines[2].pause, 1);
});

// ==================== 自适应阅读速度与剩余时长（7.9） ====================
const speedHelpers = ['coldStartWpm', 'sampleEwpm', 'smoothWpm', 'effectiveWpm', 'remainingMinutes', 'etaDisplayMinutes']
  .map(extract).join('\n');

test('cold start defaults: 350 CJK chars/min, 220 latin words/min', () => {
  const cold = vm.runInNewContext(extract('coldStartWpm') + '\ncoldStartWpm');
  assert.equal(cold(true), 350);
  assert.equal(cold(false), 220);
});

test('EWPM sampling requires >=5s dwell and clamps to [60, 1500]', () => {
  const sample = vm.runInNewContext(extract('sampleEwpm') + '\nsampleEwpm');
  // 门槛：字数为 0 或停留不足 5 秒不产生样本
  assert.equal(sample(0, 60000), 0);
  assert.equal(sample(300, 4999), 0);
  assert.equal(sample(300, 5000), 1500); // 300 字 / 5 秒 = 3600 → 钳到上限
  // 正常样本：350 字 / 60 秒 = 350
  assert.equal(sample(350, 60000), 350);
  assert.equal(sample(220, 60000), 220);
  // 下限：10 字 / 60 秒 = 10 → 钳到 60
  assert.equal(sample(10, 60000), 60);
  // 半分钟停留 110 词 → 220
  assert.equal(sample(110, 30000), 220);
});

test('EWMA smoothing uses alpha 0.25 and takes first sample directly', () => {
  const smooth = vm.runInNewContext(extract('smoothWpm') + '\nsmoothWpm');
  assert.equal(smooth(0, 400), 400); // 无历史 → 直取首样本
  assert.equal(smooth(350, 0), 350); // 无效样本 → 保持原值
  assert.equal(smooth(400, 200), 350); // 400*0.75 + 200*0.25
  assert.equal(smooth(400, 200, 0.5), 300); // 自定义权重
});

test('effective speed: TTS rate converts cold-start base, calibrated wins otherwise', () => {
  const ctx = vm.createContext({});
  vm.runInContext(speedHelpers, ctx);
  // TTS 朗读中：冷启动基准 × 语速倍率
  assert.equal(vm.runInContext('effectiveWpm(400, true, 1.5)', ctx), 525); // 350 * 1.5
  assert.equal(vm.runInContext('effectiveWpm(400, false, 2)', ctx), 440); // 220 * 2
  // 无 TTS：优先校准值，否则冷启动
  assert.equal(vm.runInContext('effectiveWpm(400, true, 0)', ctx), 400);
  assert.equal(vm.runInContext('effectiveWpm(0, true, 0)', ctx), 350);
  assert.equal(vm.runInContext('effectiveWpm(0, false, 0)', ctx), 220);
});

test('remaining minutes and ETA display rounding', () => {
  const ctx = vm.createContext({});
  vm.runInContext(speedHelpers, ctx);
  assert.equal(vm.runInContext('remainingMinutes(1400, 350)', ctx), 4); // 1400 字 / 350 = 4 分钟
  assert.equal(vm.runInContext('remainingMinutes(0, 350)', ctx), 0);
  assert.equal(vm.runInContext('remainingMinutes(100, 0)', ctx), 0);
  // 展示：< 1 分钟 → 0（特殊文案），否则四舍五入且至少 1
  assert.equal(vm.runInContext('etaDisplayMinutes(0)', ctx), 0);
  assert.equal(vm.runInContext('etaDisplayMinutes(0.9)', ctx), 0);
  assert.equal(vm.runInContext('etaDisplayMinutes(1.2)', ctx), 1);
  assert.equal(vm.runInContext('etaDisplayMinutes(3.6)', ctx), 4);
  assert.equal(vm.runInContext('etaDisplayMinutes(4)', ctx), 4);
  // 端到端：220 词冷启动、剩 100 词 → < 1 分钟；剩 900 词 → 约 4 分钟
  assert.equal(vm.runInContext('etaDisplayMinutes(remainingMinutes(100, effectiveWpm(0, false, 0)))', ctx), 0);
  assert.equal(vm.runInContext('etaDisplayMinutes(remainingMinutes(900, effectiveWpm(0, false, 0)))', ctx), 4);
});