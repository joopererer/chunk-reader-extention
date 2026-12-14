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

test('sentence ranges keep the exact TTS splitter boundaries, offsets and indices', () => {
  const helpers = extract('splitTtsText') + '\n' + extract('sentenceRangesFromText');
  const text = 'One. Two!? 三。四；五;六！七？\nEight';
  const { parts, ranges } = vm.runInNewContext(
    helpers + '\n({ parts: splitTtsText(' + JSON.stringify(text) + '), ranges: sentenceRangesFromText(' + JSON.stringify(text) + ') })'
  );
  assert.deepEqual(Array.from(ranges, r => r.text), Array.from(parts));
  ranges.forEach((range, i) => {
    assert.equal(range.index, i);
    assert.equal(text.slice(range.start, range.end), range.text);
  });
  const shifted = vm.runInNewContext(helpers + '\nsentenceRangesFromText("Alpha. Beta.", 7)');
  assert.deepEqual(Array.from(shifted, r => r.index), [7, 8]);
});

test('drift guard triggers only after strictly more than 45 seconds away', () => {
  const shouldShow = vm.runInNewContext(extract('shouldShowDriftGuard') + '\nshouldShowDriftGuard');
  const hiddenAt = 1_000_000;
  assert.equal(shouldShow(hiddenAt, hiddenAt + 44_999), false);
  assert.equal(shouldShow(hiddenAt, hiddenAt + 45_000), false);
  assert.equal(shouldShow(hiddenAt, hiddenAt + 45_001), true);
  assert.equal(shouldShow(0, 999_999), false);
});

test('drift snippet trims and truncates the last sentence to 36 characters', () => {
  const snippet = vm.runInNewContext(extract('driftSnippet') + '\ndriftSnippet');
  assert.equal(snippet('  short sentence  '), 'short sentence');
  const long = 'x'.repeat(50);
  assert.equal(snippet(long), 'x'.repeat(36) + '…');
  assert.equal(snippet(''), '');
  assert.equal(snippet(null), '');
});

test('bionic bold wraps about 40% of pure latin words of length >= 3 only', () => {
  const bold = vm.runInNewContext(extract('bionicWordHtml') + '\nbionicWordHtml');
  assert.equal(bold('reading'), '<b class="cr-bionic">rea</b>ding');
  assert.equal(bold('the'), '<b class="cr-bionic">th</b>e');
  assert.equal(bold('go'), 'go');
  assert.equal(bold('a'), 'a');
  assert.equal(bold('中文汉字'), '中文汉字');
  assert.equal(bold('ひらがな'), 'ひらがな');
  assert.equal(bold('Abc123'), 'Abc123');
});

test('stripping bionic tags restores the pristine source text for export and TTS', () => {
  const bold = vm.runInNewContext(extract('bionicWordHtml') + '\nbionicWordHtml');
  const original = 'Bionic reading anchors your eyes and speeds up comprehension.';
  const rendered = original.replace(/[A-Za-z]+/g, word => bold(word));
  assert.notEqual(rendered, original);
  const stripped = rendered.replace(/<b class="cr-bionic">([^<]*)<\/b>/g, '$1');
  assert.equal(stripped, original);
});

test('anchor text snippet normalizes whitespace and keeps the first 40 characters', () => {
  const snippet = vm.runInNewContext(extract('anchorTextSnippet') + '\nanchorTextSnippet');
  assert.equal(snippet('  hello\n  world  '), 'hello world');
  const long = 'y'.repeat(60);
  assert.equal(snippet(long), 'y'.repeat(40));
  assert.equal(snippet(''), '');
  assert.equal(snippet(null), '');
});

test('scroll-idle primary anchor picks only the paragraph nearest the 45% viewport line', () => {
  const pick = vm.runInNewContext(extract('pickPrimaryAnchorIndex') + '\npickPrimaryAnchorIndex');
  const rect = (top, height) => ({ top, height, bottom: top + height });
  // viewport 1000 → focus line 450; idx2 center 460 wins over the bottom paragraph just peeking in
  const rects = [rect(-200, 300), rect(120, 200), rect(380, 160), rect(950, 200), rect(1200, 200)];
  assert.equal(pick(rects, 1000), 2);
  assert.equal(pick([], 1000), -1);
  assert.equal(pick([rect(1200, 200), rect(-500, 100)], 1000), -1);
});

test('primary anchor fingerprint survives re-chunking and lands on the target, not the first paragraph', () => {
  const helpers = extract('anchorTextSnippet') + '\n' + extract('pickPrimaryAnchorIndex') + '\n' + extract('findAnchorParagraphIndex');
  const ctx = vm.createContext({});
  vm.runInContext(helpers, ctx);
  const texts = [
    'Opening paragraph of the chunk that the reader already finished.',
    'Second paragraph with some background about the topic.',
    'Third paragraph continues the argument with more detail.',
    'The paragraph where the reader actually stopped and lingered after scrolling.',
    'A trailing paragraph barely visible at the bottom edge.'
  ];
  // 跨段滚动静止后：主锚点落在第 4 段（idx 3），保存索引 + 文本指纹
  const rect = (top, height) => ({ top, height, bottom: top + height });
  const primaryIdx = vm.runInContext('pickPrimaryAnchorIndex(rects, 1000)', Object.assign(ctx, {
    rects: [rect(-300, 300), rect(20, 180), rect(220, 160), rect(390, 150), rect(960, 200)]
  }));
  assert.equal(primaryIdx, 3);
  const saved = {
    anchoredParagraphIndex: primaryIdx,
    anchoredTextSnippet: vm.runInContext('anchorTextSnippet(texts[3])', Object.assign(ctx, { texts }))
  };
  assert.equal(saved.anchoredTextSnippet.length, 40);
  // 重新打开：分块参数变化导致块首插入新段、目标段 whitespace 变化（字号重排）
  const reopened = ['A freshly prepended paragraph shifts every index by one.', ...texts];
  reopened[4] = '  The paragraph where the reader actually stopped\n and lingered after scrolling.  ';
  const resolved = vm.runInContext(
    'findAnchorParagraphIndex(reopened, saved.anchoredTextSnippet, saved.anchoredParagraphIndex)',
    Object.assign(ctx, { reopened, saved })
  );
  assert.equal(resolved, 4, 'fingerprint must hit the real target paragraph');
  assert.notEqual(resolved, 0, 'must skip the first paragraph of the chunk');
  assert.notEqual(resolved, saved.anchoredParagraphIndex, 'stale index must not win over the fingerprint');
  // 指纹缺失/不匹配时回退旧索引；越界回退返回 -1
  assert.equal(vm.runInContext('findAnchorParagraphIndex(reopened, "", 3)', ctx), 3);
  assert.equal(vm.runInContext('findAnchorParagraphIndex(reopened, "no such text", 99)', ctx), -1);
  assert.equal(vm.runInContext('findAnchorParagraphIndex(reopened, "", -1)', ctx), -1);
});

test('bionic DOM pass skips code/links/formulas and CJK-adjacent words, keeping textContent pure', () => {
  const source = extract('bionicWordHtml') + '\n' + extract('applyBionicToRoot');
  function makeNode(text, blocked) {
    return {
      textContent: text,
      replaced: null,
      parentElement: { closest: () => (blocked ? {} : null) },
      parentNode: { replaceChild(fragment, node) { node.replaced = fragment; } }
    };
  }
  const nodes = [
    makeNode('reading helps focus', false),
    makeNode('const code = sample;', true),
    makeNode('中文word中文', false),
    makeNode('go to it', false)
  ];
  const document = {
    createTreeWalker(root, show, filter) {
      const accepted = root.nodes.filter(node => filter.acceptNode(node) === 1);
      let i = -1;
      return {
        nextNode() { return ++i < accepted.length; },
        get currentNode() { return accepted[i]; }
      };
    },
    createDocumentFragment() {
      return {
        children: [],
        appendChild(child) { this.children.push(child); },
        get text() { return this.children.map(child => child.textContent).join(''); }
      };
    },
    createTextNode(text) { return { textContent: text }; },
    createElement() { return { className: '', textContent: '' }; }
  };
  vm.runInNewContext(
    'const settings = { bionicBold: true };\n' + source + '\napplyBionicToRoot({ nodes })',
    { nodes, document, NodeFilter: { SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2 } }
  );
  assert.ok(nodes[0].replaced, 'plain english node should be bionicized');
  assert.equal(nodes[0].replaced.text, 'reading helps focus');
  const bolds = nodes[0].replaced.children.filter(child => child.className === 'cr-bionic');
  assert.deepEqual(bolds.map(child => child.textContent), ['rea', 'he', 'fo']);
  assert.equal(nodes[1].replaced, null, 'code/link/formula nodes must be skipped');
  assert.equal(nodes[2].replaced, null, 'CJK-adjacent latin words must be skipped');
  assert.equal(nodes[3].replaced, null, 'words shorter than 3 letters must be skipped');
});
