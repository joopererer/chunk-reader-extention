const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

const reader = readFileSync('reader.js', 'utf8');
const history = readFileSync('history.js', 'utf8');

// reader.js：IIFE 内两空格缩进函数
function extract(signature) {
  const source = reader.match(new RegExp('  function ' + signature + '\\([\\s\\S]+?\\n  \\}'))?.[0];
  assert.ok(source, 'missing reader function: ' + signature);
  return source;
}

// history.js：顶层零缩进函数
function extractTop(name) {
  const source = history.match(new RegExp('function ' + name + '\\([\\s\\S]+?\\n\\}'))?.[0];
  assert.ok(source, 'missing history function: ' + name);
  return source;
}

const statsHelpers = ['statsDateKey', 'emptyDailyStats', 'addDailyDelta', 'markArticleFinished', 'pruneDailyStats']
  .map(extract).join('\n');

test('statsDateKey formats local YYYY-MM-DD with zero padding', () => {
  const ctx = vm.createContext({});
  vm.runInContext(extract('statsDateKey'), ctx);
  Object.assign(ctx, { ts1: new Date(2026, 11, 15).getTime(), ts2: new Date(2026, 0, 5).getTime() });
  assert.equal(vm.runInContext('statsDateKey(ts1)', ctx), '2026-12-15');
  assert.equal(vm.runInContext('statsDateKey(ts2)', ctx), '2026-01-05');
});

test('daily stats accumulate per date and into lifetime totals', () => {
  const ctx = vm.createContext({});
  vm.runInContext(statsHelpers, ctx);
  const out = vm.runInContext(`
    const s = emptyDailyStats();
    addDailyDelta(s, '2026-12-15', 300, 2.5);
    addDailyDelta(s, '2026-12-15', 200, 1);
    addDailyDelta(s, '2026-12-14', 100, 0.5);
    JSON.stringify({ day: s.days['2026-12-15'], totals: s.totals });
  `, ctx);
  assert.deepEqual(JSON.parse(out), {
    day: { words: 500, minutes: 3.5, finished: 0 },
    totals: { words: 600, minutes: 4, finished: 0 }
  });
});

test('article finish counts once per page and caps the done list at 500', () => {
  const ctx = vm.createContext({});
  vm.runInContext(statsHelpers, ctx);
  const out = vm.runInContext(`
    const s = emptyDailyStats();
    const first = markArticleFinished(s, '2026-12-15', 'progress_https://a');
    const dup = markArticleFinished(s, '2026-12-15', 'progress_https://a');
    const second = markArticleFinished(s, '2026-12-15', 'progress_https://b');
    for (let i = 0; i < 600; i++) markArticleFinished(s, '2026-12-15', 'progress_p' + i);
    JSON.stringify({
      first, dup, second,
      finished: s.totals.finished,
      dayFinished: s.days['2026-12-15'].finished,
      doneLen: s.done.length,
      keepsNewest: s.done.includes('progress_p599'),
      dropsOldest: !s.done.includes('progress_https://a')
    });
  `, ctx);
  assert.deepEqual(JSON.parse(out), {
    first: true, dup: false, second: true,
    finished: 602, dayFinished: 602, doneLen: 500,
    keepsNewest: true, dropsOldest: true
  });
});

test('prune keeps only the last 14 daily entries but preserves totals', () => {
  const ctx = vm.createContext({});
  vm.runInContext(statsHelpers, ctx);
  const out = vm.runInContext(`
    const s = emptyDailyStats();
    for (let d = 1; d <= 15; d++) addDailyDelta(s, '2026-12-' + String(d).padStart(2, '0'), 10, 1);
    pruneDailyStats(s, '2026-12-15', 14);
    JSON.stringify({ keys: Object.keys(s.days).sort(), totalWords: s.totals.words });
  `, ctx);
  const parsed = JSON.parse(out);
  assert.equal(parsed.keys.length, 14);
  assert.equal(parsed.keys[0], '2026-12-02');
  assert.equal(parsed.keys[13], '2026-12-15');
  assert.equal(parsed.totalWords, 150);
});

/* ── history.js：全量 Markdown 导出与多维筛选 ── */
const tStub = (key, vars) => {
  const dict = { pageTitle: 'Reading History Manager', chunkInfo: 'Chunk {cur} / {total} ({pct}%)' };
  let s = dict[key] || key;
  if (vars) Object.entries(vars).forEach(([k, v]) => { s = s.replace(`{${k}}`, v); });
  return s;
};

const mdHelpers = ['dateKey', 'getDomain', 'buildNotesMarkdown', 'buildAllNotesMarkdown']
  .map(extractTop).join('\n');

const sampleEntries = [
  {
    title: 'Transformer primer', url: 'https://huggingface.co/blog/x',
    currentIndex: 0, totalChunks: 5, updatedAt: new Date(2026, 11, 15, 9).getTime(),
    notes: [{ chunkIndex: 0, markdown: '> attention is all you need' }]
  },
  {
    title: 'Diffusion models', url: 'https://arxiv.org/abs/1234',
    currentIndex: 4, totalChunks: 5, updatedAt: new Date(2026, 11, 14, 8).getTime(),
    notes: []
  },
  {
    title: 'Old post', url: 'https://example.com/post',
    currentIndex: 1, totalChunks: 3, updatedAt: new Date(2026, 11, 14, 10).getTime(),
    notes: [{ chunkIndex: 1, content: 'legacy note text' }]
  }
];

test('buildNotesMarkdown prefers note.markdown and supports heading levels', () => {
  const ctx = vm.createContext({ t: tStub });
  vm.runInContext(mdHelpers, ctx);
  Object.assign(ctx, { item: sampleEntries[0], legacy: sampleEntries[2] });
  const md = vm.runInContext('buildNotesMarkdown(item)', ctx);
  assert.ok(md.startsWith('## Transformer primer'));
  assert.ok(md.includes('> https://huggingface.co/blog/x'));
  assert.ok(md.includes('### Chunk 1 / 5'));
  assert.ok(md.includes('> attention is all you need'));
  // 兼容旧字段 content；level=3 时标题降级为 ###
  const legacy = vm.runInContext('buildNotesMarkdown(legacy, 3)', ctx);
  assert.ok(legacy.startsWith('### Old post'));
  assert.ok(legacy.includes('#### Chunk 2 / 3'));
  assert.ok(legacy.includes('legacy note text'));
});

test('buildAllNotesMarkdown groups articles by date descending with titles', () => {
  const ctx = vm.createContext({ t: tStub });
  vm.runInContext(mdHelpers, ctx);
  Object.assign(ctx, { entries: sampleEntries, now: new Date(2026, 11, 15, 12).getTime() });
  const md = vm.runInContext('buildAllNotesMarkdown(entries, now)', ctx);
  assert.ok(md.startsWith('# ChunkReader - Reading History Manager'));
  const d15 = md.indexOf('## 2026-12-15');
  const d14 = md.indexOf('## 2026-12-14');
  assert.ok(d15 > 0 && d14 > d15, 'dates must appear newest first');
  assert.ok(md.includes('### Transformer primer'));
  assert.ok(md.includes('### Old post'));
  // 无笔记文章不进入导出；空输入返回空串
  assert.ok(!md.includes('Diffusion models'));
  assert.equal(vm.runInContext('buildAllNotesMarkdown([], now)', ctx), '');
  assert.equal(vm.runInContext('buildAllNotesMarkdown([entries[1]], now)', ctx), '');
});

test('getFilteredEntries combines status, domain and note-content search', () => {
  const ctx = vm.createContext({ URL });
  vm.runInContext(extractTop('getDomain') + '\n' + extractTop('getFilteredEntries'), ctx);
  const run = (overrides) => {
    Object.assign(ctx, {
      allEntries: sampleEntries, currentFilter: 'all', currentSearch: '', currentDomain: ''
    }, overrides);
    return Array.from(vm.runInContext('getFilteredEntries()', ctx)).map(e => e.title);
  };
  assert.deepEqual(run({ currentDomain: 'huggingface.co' }), ['Transformer primer']);
  assert.deepEqual(run({ currentFilter: 'done' }), ['Diffusion models']);
  assert.deepEqual(run({ currentFilter: 'reading' }), ['Transformer primer', 'Old post']);
  assert.deepEqual(run({ currentFilter: 'notes' }), ['Transformer primer', 'Old post']);
  // 关键词命中笔记正文（markdown 与旧 content 字段均可）
  assert.deepEqual(run({ currentSearch: 'attention' }), ['Transformer primer']);
  assert.deepEqual(run({ currentSearch: 'legacy' }), ['Old post']);
  assert.deepEqual(run({ currentSearch: 'diffusion' }), ['Diffusion models']);
  // 域名 + 关键词组合
  assert.deepEqual(run({ currentDomain: 'arxiv.org', currentSearch: 'attention' }), []);
});