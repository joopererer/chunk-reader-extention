const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

const reader = readFileSync('reader.js', 'utf8');

// 提取 buildChunksViewport 函数
function extractBuildChunksViewport() {
  const match = reader.match(/function buildChunksViewport\(blocks\)[\s\S]+?\n  \}/);
  assert.ok(match, 'buildChunksViewport function must exist');
  return match[0];
}

// 创建模拟 DOM 节点
function createMockNode(tagName, textContent, children = [], attributes = {}) {
  const node = {
    tagName: tagName.toUpperCase(),
    _ownTextContent: textContent,
    childNodes: children,
    children: children.filter(c => c.nodeType === 1),
    nodeType: 1,
    attributes,
    get textContent() {
      if (this.childNodes.length > 0) {
        return this.childNodes.map(c => c.textContent || '').join('');
      }
      return this._ownTextContent || '';
    },
    set textContent(val) {
      this._ownTextContent = val;
      this.childNodes.length = 0;
      this.children.length = 0;
    },
    get innerText() {
      return this.textContent;
    },
    querySelector(selector) {
      if (selector === 'code') return this.children.find(c => c.tagName === 'CODE');
      return null;
    },
    querySelectorAll(selector) {
      if (selector === 'br') {
        return this.children.filter(c => c.tagName === 'BR');
      }
      return [];
    },
    cloneNode(deep) {
      if (!deep) return createMockNode(this.tagName, this._ownTextContent, [], this.attributes);
      return createMockNode(this.tagName, this._ownTextContent, this.childNodes.map(c =>
        c.cloneNode ? c.cloneNode(true) : c
      ), this.attributes);
    },
    appendChild(child) {
      this.childNodes.push(child);
      this.children = this.childNodes.filter(c => c.nodeType === 1);
      return child;
    },
    // 模拟 offsetHeight（基于文本长度和字号估算）
    get offsetHeight() {
      const textLen = (this.textContent || '').length;
      const fontSize = (this._fontSize || 16);
      // 每行字符数 ≈ contentWidth / fontSize (roughly), 每行高度 ≈ fontSize * 1.85
      const charsPerLine = Math.max(1, Math.floor(600 / fontSize));
      const lineHeight = Math.ceil(fontSize * 1.85);
      return Math.max(20, Math.ceil(textLen / charsPerLine) * lineHeight);
    },
    style: {}
  };
  return node;
}

// 创建测试上下文
function createTestContext() {
  const fn = extractBuildChunksViewport();
  const ctx = vm.createContext({
    document: {
      createElement(tag) {
        const node = createMockNode(tag, '', []);
        node.style = {};
        node._fontSize = 16; // default, will be overridden per test
        return node;
      }
    },
    window: {
      innerHeight: 800
    },
    topbarEl: { offsetHeight: 64 },
    shadow: {
      appendChild() {},
      removeChild() {}
    },
    settings: {
      contentWidth: 680,
      fontFamily: 'sans',
      fontSize: 16,
      viewportRatio: 0.85
    },
    FONTS: {
      sans: 'system-ui, sans-serif'
    },
    clampContentWidth(w) { return Math.max(400, Math.min(900, w)); },
    isAtomicBlock(node) {
      const tag = node.tagName;
      return tag === 'IMG' || tag === 'TABLE' || tag === 'FIGURE' || tag === 'PRE' || tag === 'UL' || tag === 'OL';
    }
  });
  vm.runInContext(fn, ctx);
  return ctx;
}

// ==================== 测试 1: 486 段长文性能测试 ====================
test('buildChunksViewport: handles 486 paragraphs in < 50ms', () => {
  const ctx = createTestContext();

  // 模拟 cool18.com 帖子：486 个段落
  const blocks = [];
  for (let i = 0; i < 486; i++) {
    const text = `第 ${i + 1} 段：这是一段中文文字，用来模拟论坛帖子中的正文内容。`.repeat(3);
    const node = createMockNode('p', text, []);
    node._fontSize = 16;
    blocks.push(node);
  }

  assert.equal(blocks.length, 486, 'should have 486 blocks');

  const start = performance.now();
  ctx.blocks = blocks;
  const chunks = vm.runInContext('buildChunksViewport(blocks)', ctx);
  const elapsed = performance.now() - start;

  assert.ok(elapsed < 50, `should complete in < 50ms, took ${elapsed.toFixed(1)}ms`);
  assert.ok(chunks.length > 1, `should produce multiple chunks, got ${chunks.length}`);
  assert.ok(chunks.length > 10, `should produce reasonable number of chunks, got ${chunks.length}`);
});

// ==================== 测试 2: 字号增大后块数应增加 ====================
test('buildChunksViewport: chunk count increases when font size grows (16px -> 23px)', () => {
  const ctx16 = createTestContext();
  const ctx23 = createTestContext();
  ctx23.settings.fontSize = 23;
  // Override createElement to set _fontSize = 23
  ctx23.document = {
    createElement(tag) {
      const node = createMockNode(tag, '', []);
      node.style = {};
      node._fontSize = 23;
      return node;
    }
  };
  // Re-inject the function with the new context
  vm.runInContext(extractBuildChunksViewport(), ctx23);

  // 创建相同的 200 个段落
  const blocks = [];
  for (let i = 0; i < 200; i++) {
    const text = `这是第 ${i + 1} 段文字，包含足够多的中文字符。`.repeat(5);
    const node = createMockNode('p', text, []);
    node._fontSize = 16; // 16px for baseline
    blocks.push(node);
  }

  // For 16px context, blocks already have _fontSize = 16
  ctx16.blocks = blocks;
  const chunks16 = vm.runInContext('buildChunksViewport(blocks)', ctx16);

  // For 23px context, we need blocks with _fontSize = 23
  const blocks23 = blocks.map(b => {
    const n = createMockNode('p', b._ownTextContent, []);
    n._fontSize = 23;
    return n;
  });
  ctx23.blocks = blocks23;
  const chunks23 = vm.runInContext('buildChunksViewport(blocks)', ctx23);

  assert.ok(chunks23.length > chunks16.length,
    `chunk count should increase with larger font: 16px=${chunks16.length}, 23px=${chunks23.length}`);
});

// ==================== 测试 3: 批量测量不触发多次 reflow ====================
test('buildChunksViewport: uses batch measurement (no per-node DOM ops in loop)', () => {
  // 验证函数源码中不再包含循环内的 measureNodeHeight 调用
  const fn = extractBuildChunksViewport();

  // 应该使用 heights[] 数组进行纯数字累加
  assert.ok(fn.includes('heights['), 'should use heights[] array for batch measurement');
  assert.ok(fn.includes('Phase 1'), 'should have Phase 1 for batch measurement');
  assert.ok(fn.includes('Phase 2'), 'should have Phase 2 for pure number accumulation');

  // 不应该在循环内调用 measureNodeHeight
  const loopContent = fn.match(/for\s*\([^)]+\)\s*\{[\s\S]*?\}/g) || [];
  for (const loop of loopContent) {
    assert.ok(!loop.includes('measureNodeHeight'),
      'should not call measureNodeHeight inside loop (causes Forced reflow)');
  }
});

// ==================== 测试 4: 超长段落按字符比例估算切分 ====================
test('buildChunksViewport: splits ultra-tall paragraphs by character ratio estimation', () => {
  const ctx = createTestContext();

  // 创建一个超长段落（模拟单段 5000+ 字符）
  const longText = '这是一段非常非常长的文字。'.repeat(200);
  const node = createMockNode('p', longText, []);
  node._fontSize = 16;
  const blocks = [node];

  // 验证文本长度超过单块最大高度对应的字符数
  assert.ok(longText.length > 2000, 'text should be very long');

  ctx.blocks = blocks;
  const chunks = vm.runInContext('buildChunksViewport(blocks)', ctx);

  // 超长段落应被拆分为多个块
  assert.ok(chunks.length > 1, `ultra-tall paragraph should be split, got ${chunks.length} chunks`);
});

// ==================== 测试 5: 函数存在性检查 ====================
test('buildChunksViewport: function exists in reader.js', () => {
  const match = reader.match(/function buildChunksViewport\(blocks\)/);
  assert.ok(match, 'buildChunksViewport function must be defined in reader.js');
});
