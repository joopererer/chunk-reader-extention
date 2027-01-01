const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

const reader = readFileSync('reader.js', 'utf8');

// 提取 normalizeFlatBlocks 函数
function extractNormalizeFlatBlocks() {
  const match = reader.match(/function normalizeFlatBlocks\(blocks\)[\s\S]+?\n  \}/);
  assert.ok(match, 'normalizeFlatBlocks function must exist');
  return match[0];
}

// 创建模拟 DOM 节点
function createMockNode(tagName, textContent, children = [], attributes = {}) {
  const node = {
    tagName: tagName.toUpperCase(),
    textContent,
    innerText: textContent,
    childNodes: children,
    children: children.filter(c => c.nodeType === 1),
    nodeType: 1,
    attributes,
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
      if (!deep) return createMockNode(this.tagName, this.textContent, [], this.attributes);
      return createMockNode(this.tagName, this.textContent, this.childNodes.map(c =>
        c.cloneNode ? c.cloneNode(true) : c
      ), this.attributes);
    }
  };
  return node;
}

function createMockTextNode(text) {
  return { nodeType: 3, textContent: text };
}

function createMockBrNode() {
  return { nodeType: 1, tagName: 'BR', textContent: '' };
}

// 创建测试上下文
function createTestContext() {
  const fn = extractNormalizeFlatBlocks();
  const ctx = vm.createContext({
    document: {
      createElement(tag) {
        return createMockNode(tag, '', []);
      }
    }
  });
  vm.runInContext(fn, ctx);
  return ctx;
}

// ==================== 测试 1: <br><br> 分段的超长 div ====================
test('normalizeFlatBlocks: splits long <div> with <br><br> into multiple <p> elements', () => {
  const ctx = createTestContext();

  // 创建一个包含 1000+ 字、仅用 <br><br> 分段的单 <div>
  const children = [];
  const paragraphs = [];
  for (let i = 0; i < 10; i++) {
    const text = `这是第 ${i + 1} 段文字，包含足够多的中文字符来超过阈值。`.repeat(3);
    paragraphs.push(text);
    children.push(createMockTextNode(text));
    if (i < 9) {
      children.push(createMockBrNode());
      children.push(createMockBrNode());
    }
  }

  const fullText = paragraphs.join('');
  const div = createMockNode('div', fullText, children);

  // 验证原始文本长度超过阈值
  assert.ok(div.textContent.length > 200, 'text should exceed 200 char threshold');
  assert.ok(div.querySelectorAll('br').length >= 2, 'should have at least 2 <br> elements');

  // 执行归一化
  ctx.blocks = [div];
  const result = vm.runInContext('normalizeFlatBlocks(blocks)', ctx);

  // 断言：应被拆分为多个段落
  assert.ok(result.length > 1, `should split into multiple blocks, got ${result.length}`);
  assert.ok(result.length >= 5, `should split into at least 5 paragraphs, got ${result.length}`);

  // 每个结果应该是 <p> 元素
  for (const node of result) {
    assert.equal(node.tagName, 'P', 'each result should be a <p> element');
    assert.ok(node.textContent.trim().length > 0, 'each paragraph should have content');
  }
});

// ==================== 测试 2: 纯中文小说的 <pre> 标签 ====================
test('normalizeFlatBlocks: splits plain-text <pre> (novel) into multiple <p> elements', () => {
  const ctx = createTestContext();

  // 创建一个纯中文小说的 <pre> 标签（无代码特征）
  const chapters = [];
  for (let i = 0; i < 8; i++) {
    chapters.push(`第 ${i + 1} 章 故事开始\n\n在这一章中，主人公踏上了一段奇妙的旅程。他穿越了山川河流，经历了无数的艰难险阻。`);
  }
  const fullText = chapters.join('\n\n');
  const pre = createMockNode('pre', fullText, []);

  // 验证原始文本长度超过阈值
  assert.ok(pre.textContent.length > 300, 'text should exceed 300 char threshold');

  // 执行归一化
  ctx.blocks = [pre];
  const result = vm.runInContext('normalizeFlatBlocks(blocks)', ctx);

  // 断言：应被拆分为多个段落
  assert.ok(result.length > 1, `should split into multiple blocks, got ${result.length}`);
  assert.ok(result.length >= 5, `should split into at least 5 paragraphs, got ${result.length}`);

  // 每个结果应该是 <p> 元素
  for (const node of result) {
    assert.equal(node.tagName, 'P', 'each result should be a <p> element');
    assert.ok(node.textContent.trim().length > 0, 'each paragraph should have content');
  }
});

// ==================== 测试 3: 保护真正的代码块 ====================
test('normalizeFlatBlocks: preserves <pre> with <code> child (actual code block)', () => {
  const ctx = createTestContext();

  // 创建一个带 <code> 子元素的 <pre>（真正的代码块）
  const code = createMockNode('code', 'function hello() { console.log("Hello"); }');
  const pre = createMockNode('pre', code.textContent, [code]);

  // 执行归一化
  ctx.blocks = [pre];
  const result = vm.runInContext('normalizeFlatBlocks(blocks)', ctx);

  // 断言：应保持原样，不拆分
  assert.equal(result.length, 1, 'code block should not be split');
  assert.equal(result[0].tagName, 'PRE', 'should remain a <pre> element');
});

// ==================== 测试 4: 保护含代码特征的 <pre> ====================
test('normalizeFlatBlocks: preserves <pre> with code-like content', () => {
  const ctx = createTestContext();

  // 创建一个含代码特征但无 <code> 子元素的 <pre>
  const codeText = `function calculateSum(a, b) {
  const result = a + b;
  return result;
}

class Calculator {
  constructor() {
    this.value = 0;
  }
}`;
  const pre = createMockNode('pre', codeText, []);

  // 验证文本长度超过阈值
  assert.ok(pre.textContent.length > 100, 'text should be long enough');

  // 执行归一化
  ctx.blocks = [pre];
  const result = vm.runInContext('normalizeFlatBlocks(blocks)', ctx);

  // 断言：应保持原样（检测到代码特征）
  assert.equal(result.length, 1, 'code-like pre should not be split');
  assert.equal(result[0].tagName, 'PRE', 'should remain a <pre> element');
});

// ==================== 测试 5: 短 <pre> 保持原样 ====================
test('normalizeFlatBlocks: preserves short <pre> elements', () => {
  const ctx = createTestContext();

  // 创建一个短 <pre>
  const pre = createMockNode('pre', '短文本', []);

  // 执行归一化
  ctx.blocks = [pre];
  const result = vm.runInContext('normalizeFlatBlocks(blocks)', ctx);

  // 断言：应保持原样
  assert.equal(result.length, 1, 'short pre should not be split');
  assert.equal(result[0].tagName, 'PRE', 'should remain a <pre> element');
});

// ==================== 测试 6: 非超长 div 保持原样 ====================
test('normalizeFlatBlocks: preserves short <div> with <br> elements', () => {
  const ctx = createTestContext();

  // 创建一个短 div
  const children = [
    createMockTextNode('第一行'),
    createMockBrNode(),
    createMockBrNode(),
    createMockTextNode('第二行')
  ];
  const div = createMockNode('div', '第一行第二行', children);

  // 执行归一化
  ctx.blocks = [div];
  const result = vm.runInContext('normalizeFlatBlocks(blocks)', ctx);

  // 断言：应保持原样（文本长度未超过阈值）
  assert.equal(result.length, 1, 'short div should not be split');
  assert.equal(result[0].tagName, 'DIV', 'should remain a <div> element');
});

// ==================== 测试 7: 混合内容处理 ====================
test('normalizeFlatBlocks: handles mixed content correctly', () => {
  const ctx = createTestContext();

  // 创建混合内容
  const p = createMockNode('p', '普通段落', []);

  // 超长 div
  const longChildren = [];
  const longText = '这是一段很长的文字。'.repeat(50);
  const parts = longText.split('。').filter(Boolean);
  for (let i = 0; i < parts.length; i++) {
    longChildren.push(createMockTextNode(parts[i] + '。'));
    if (i < parts.length - 1) {
      longChildren.push(createMockBrNode());
      longChildren.push(createMockBrNode());
    }
  }
  const longDiv = createMockNode('div', longText, longChildren);

  // 代码 pre
  const code = createMockNode('code', 'const x = 1;', []);
  const codePre = createMockNode('pre', code.textContent, [code]);

  // 小说 pre
  const novelText = '这是小说内容。'.repeat(30);
  const novelPre = createMockNode('pre', novelText, []);

  // 执行归一化
  ctx.blocks = [p, longDiv, codePre, novelPre];
  const result = vm.runInContext('normalizeFlatBlocks(blocks)', ctx);

  // 断言
  assert.ok(result.length > 3, 'should have more blocks after normalization');

  // 第一个应该是普通 <p>
  assert.equal(result[0].tagName, 'P', 'first block should be <p>');
  assert.equal(result[0].textContent, '普通段落', 'first block content should be preserved');

  // 代码 <pre> 应保持原样
  const codePres = result.filter(n => n.tagName === 'PRE');
  assert.ok(codePres.length >= 1, 'should have at least one <pre> (the code block)');
});

// ==================== 测试 8: 空输入处理 ====================
test('normalizeFlatBlocks: handles empty input', () => {
  const ctx = createTestContext();

  ctx.blocks = [];
  const result = vm.runInContext('normalizeFlatBlocks(blocks)', ctx);
  assert.equal(result.length, 0, 'empty input should return empty array');
});

// ==================== 测试 9: 单换行拆分的 <pre> ====================
test('normalizeFlatBlocks: splits long <pre> by single newlines when no blank lines', () => {
  const ctx = createTestContext();

  // 创建一个很长的 <pre>，只有单换行没有空行
  const lines = [];
  for (let i = 0; i < 50; i++) {
    lines.push(`这是第 ${i + 1} 行内容，包含一些文字来确保总长度超过阈值。`);
  }
  const fullText = lines.join('\n');
  const pre = createMockNode('pre', fullText, []);

  // 验证文本长度超过阈值的两倍
  assert.ok(pre.textContent.length > 600, `text should exceed 2x threshold, got ${pre.textContent.length}`);

  // 执行归一化
  ctx.blocks = [pre];
  const result = vm.runInContext('normalizeFlatBlocks(blocks)', ctx);

  // 断言：应按单换行拆分为多个段落
  assert.ok(result.length > 1, `should split into multiple blocks, got ${result.length}`);
  assert.ok(result.length >= 10, `should split into at least 10 paragraphs, got ${result.length}`);
});

// ==================== 测试 10: cool18.com 压力测试 ====================
test('normalizeFlatBlocks: handles cool18.com-style massive DOM in < 50ms', () => {
  const ctx = createTestContext();

  // 模拟 cool18.com 帖子结构：500 个 <br><br>、嵌套 <font>、空文本节点、超长中文
  const children = [];
  const expectedParagraphs = [];
  for (let i = 0; i < 500; i++) {
    // 嵌套 <font> 包裹的超长中文段落
    const fontNode = createMockNode('font', `第 ${i + 1} 段：这是一段非常长的中文文字，用来模拟 cool18.com 论坛帖子中的正文内容。`.repeat(2), [], { color: '#333' });
    children.push(fontNode);
    expectedParagraphs.push(fontNode.textContent);
    // 空文本节点（模拟浏览器解析产生的空白）
    children.push(createMockTextNode(''));
    children.push(createMockTextNode('  '));
    // <br><br> 段落分隔
    children.push(createMockBrNode());
    children.push(createMockBrNode());
    // 额外空文本节点
    children.push(createMockTextNode('\n'));
  }

  const fullText = expectedParagraphs.join('');
  const div = createMockNode('div', fullText, children);

  assert.ok(div.textContent.length > 10000, `text should be very long, got ${div.textContent.length}`);
  assert.ok(children.length > 2000, `should have many child nodes, got ${children.length}`);

  const start = performance.now();
  ctx.blocks = [div];
  const result = vm.runInContext('normalizeFlatBlocks(blocks)', ctx);
  const elapsed = performance.now() - start;

  assert.ok(elapsed < 50, `should complete in < 50ms, took ${elapsed.toFixed(1)}ms`);
  assert.ok(result.length > 100, `should split into many paragraphs, got ${result.length}`);
  assert.ok(result.length <= 2000, `should respect MAX_FRAGMENTS cap, got ${result.length}`);

  // 每个结果应该是 <p> 且有内容
  for (const node of result) {
    assert.equal(node.tagName, 'P', 'each result should be <p>');
    assert.ok(node.textContent.trim().length > 0, 'each paragraph should have content');
  }
});

// ==================== 测试 11: 函数存在性检查 ====================
test('normalizeFlatBlocks: function exists in reader.js', () => {
  const match = reader.match(/function normalizeFlatBlocks\(blocks\)/);
  assert.ok(match, 'normalizeFlatBlocks function must be defined in reader.js');
});

// ==================== 测试 12: 函数被调用 ====================
test('normalizeFlatBlocks: is called after extractBlocks', () => {
  // 确认 rawBlocks 赋值后调用了 normalizeFlatBlocks
  const match = reader.match(/rawBlocks\s*=\s*extractBlocks\([^)]+\);[\s\S]*?rawBlocks\s*=\s*normalizeFlatBlocks\(rawBlocks\)/);
  assert.ok(match, 'normalizeFlatBlocks must be called after extractBlocks');
});

// ==================== 测试 13: 拆分后节点插入原 DOM（原位聚焦可高亮） ====================
test('normalizeFlatBlocks: split nodes are spliced into original DOM for spotlight highlighting', () => {
  const fn = extractNormalizeFlatBlocks();

  // 创建带 DOM 操作能力的模拟节点
  function createConnectedMockNode(tagName, textContent, children = []) {
    const node = {
      tagName: tagName.toUpperCase(),
      textContent,
      innerText: textContent,
      childNodes: [...children],
      children: children.filter(c => c.nodeType === 1),
      nodeType: 1,
      parentNode: null,
      nextSibling: null,
      _attributes: {},
      setAttribute(k, v) { this._attributes[k] = v; },
      removeAttribute(k) { delete this._attributes[k]; },
      getBoundingClientRect() {
        // 模拟已连接节点：返回非零矩形
        return this.parentNode ? { top: 100, bottom: 140, left: 0, right: 800 } : { top: 0, bottom: 0, left: 0, right: 0 };
      },
      get isConnected() { return this.parentNode !== null; },
      querySelector(sel) {
        if (sel === 'code') return this.children.find(c => c.tagName === 'CODE');
        return null;
      },
      querySelectorAll(sel) {
        if (sel === 'br') return this.children.filter(c => c.tagName === 'BR');
        return [];
      },
      insertBefore(newChild, refChild) {
        newChild.parentNode = this;
        const idx = refChild ? this.childNodes.indexOf(refChild) : this.childNodes.length;
        if (idx >= 0) this.childNodes.splice(idx, 0, newChild);
        else this.childNodes.push(newChild);
        // 更新 nextSibling 链
        for (let i = 0; i < this.childNodes.length; i++) {
          this.childNodes[i].nextSibling = this.childNodes[i + 1] || null;
        }
        return newChild;
      },
      removeChild(child) {
        const idx = this.childNodes.indexOf(child);
        if (idx >= 0) this.childNodes.splice(idx, 1);
        child.parentNode = null;
        for (let i = 0; i < this.childNodes.length; i++) {
          this.childNodes[i].nextSibling = this.childNodes[i + 1] || null;
        }
        return child;
      },
      appendChild(child) {
        child.parentNode = this;
        this.childNodes.push(child);
        return child;
      }
    };
    // 设置子节点的 parentNode
    for (const child of children) {
      child.parentNode = node;
    }
    return node;
  }

  function createConnectedTextNode(text) {
    return { nodeType: 3, textContent: text, parentNode: null, nextSibling: null };
  }

  function createConnectedBrNode() {
    return { nodeType: 1, tagName: 'BR', textContent: '', parentNode: null, nextSibling: null };
  }

  // 构建模拟 DOM：一个 <body> 包含一个超长 <pre>
  const body = createConnectedMockNode('BODY', '', []);
  // 模拟 document 挂在 body 上
  body.parentNode = { tagName: 'HTML', childNodes: [body] };

  const children = [];
  const paragraphTexts = [];
  for (let i = 0; i < 10; i++) {
    const text = `第 ${i + 1} 段文字，包含足够多的中文字符来超过阈值。`.repeat(3);
    paragraphTexts.push(text);
    children.push(createConnectedTextNode(text));
    if (i < 9) {
      children.push(createConnectedBrNode());
      children.push(createConnectedBrNode());
    }
  }
  // <pre> 按 \n\n 拆分，需要 textContent 包含空行分隔
  const fullText = paragraphTexts.join('\n\n');
  const pre = createConnectedMockNode('PRE', fullText, children);
  body.insertBefore(pre, null);

  // 验证 pre 已连接到 DOM
  assert.ok(pre.parentNode === body, 'pre should be connected to body');

  // 创建测试上下文，提供 _normalizedRestorations
  const restorations = [];
  const ctx = vm.createContext({
    _normalizedRestorations: restorations,
    document: {
      createElement(tag) {
        return createConnectedMockNode(tag, '', []);
      }
    }
  });
  vm.runInContext(fn, ctx);

  // 执行归一化
  ctx.blocks = [pre];
  const result = vm.runInContext('normalizeFlatBlocks(blocks)', ctx);

  // 断言 1：拆分出多个块
  assert.ok(result.length > 1, `should split into multiple blocks, got ${result.length}`);

  // 断言 2：每个新节点都有 parentNode（已插入 DOM）
  for (const node of result) {
    assert.ok(node.parentNode, `each split node should have parentNode (be in DOM), tagName=${node.tagName}`);
  }

  // 断言 3：_normalizedRestorations 被填充
  assert.ok(restorations.length > 0, '_normalizedRestorations should be populated');

  // 断言 4：原始 pre 已从 DOM 移除
  assert.ok(!body.childNodes.includes(pre), 'original pre should be removed from body');

  // 断言 5：新节点可以设置 data 属性（原位聚焦需要）
  for (const node of result) {
    node.setAttribute('data-cr-chunk', '0');
    node.setAttribute('data-cr-state', 'active');
    assert.equal(node._attributes['data-cr-chunk'], '0');
    assert.equal(node._attributes['data-cr-state'], 'active');
  }

  // 断言 6：getBoundingClientRect 返回非零值（已连接节点）
  for (const node of result) {
    const rect = node.getBoundingClientRect();
    assert.ok(rect.top > 0, 'connected node should have non-zero rect.top');
    assert.ok(node.isConnected, 'node should report isConnected === true');
  }

  // 断言 7：还原逻辑能恢复原始 DOM
  for (const entry of restorations) {
    for (const n of entry.newNodes) {
      if (n.parentNode) n.parentNode.removeChild(n);
    }
    entry.parent.insertBefore(entry.originalNode, entry.nextSibling || null);
  }
  assert.ok(body.childNodes.includes(pre), 'after restoration, original pre should be back in body');
});

// ==================== 测试 14: DOM 还原后原始容器完整恢复 ====================
test('normalizeFlatBlocks: DOM restoration preserves original container and children', () => {
  const fn = extractNormalizeFlatBlocks();

  function createConnectedMockNode(tagName, textContent, children = []) {
    const node = {
      tagName: tagName.toUpperCase(),
      textContent,
      innerText: textContent,
      childNodes: [...children],
      children: children.filter(c => c.nodeType === 1),
      nodeType: 1,
      parentNode: null,
      nextSibling: null,
      _attributes: {},
      setAttribute() {}, removeAttribute() {},
      querySelector() { return null; },
      querySelectorAll() { return []; },
      insertBefore(newChild, refChild) {
        newChild.parentNode = this;
        const idx = refChild ? this.childNodes.indexOf(refChild) : this.childNodes.length;
        if (idx >= 0) this.childNodes.splice(idx, 0, newChild);
        else this.childNodes.push(newChild);
        for (let i = 0; i < this.childNodes.length; i++) {
          this.childNodes[i].nextSibling = this.childNodes[i + 1] || null;
        }
        return newChild;
      },
      removeChild(child) {
        const idx = this.childNodes.indexOf(child);
        if (idx >= 0) this.childNodes.splice(idx, 1);
        child.parentNode = null;
        for (let i = 0; i < this.childNodes.length; i++) {
          this.childNodes[i].nextSibling = this.childNodes[i + 1] || null;
        }
        return child;
      },
      appendChild(child) { child.parentNode = this; this.childNodes.push(child); return child; }
    };
    for (const child of children) child.parentNode = node;
    return node;
  }

  // 构建 <pre> 小说内容（按空行拆分）
  const chapters = [];
  for (let i = 0; i < 8; i++) {
    chapters.push(`第 ${i + 1} 章 故事开始\n\n在这一章中，主人公踏上了一段奇妙的旅程。他穿越了山川河流。`);
  }
  const fullText = chapters.join('\n\n');
  const pre = createConnectedMockNode('PRE', fullText, []);
  const body = createConnectedMockNode('BODY', '', []);
  body.parentNode = { tagName: 'HTML' };
  body.insertBefore(pre, null);

  const originalChildCount = body.childNodes.length;

  const restorations = [];
  const ctx = vm.createContext({
    _normalizedRestorations: restorations,
    document: { createElement(tag) { return createConnectedMockNode(tag, '', []); } }
  });
  vm.runInContext(fn, ctx);

  ctx.blocks = [pre];
  const result = vm.runInContext('normalizeFlatBlocks(blocks)', ctx);
  assert.ok(result.length > 1, 'should split into multiple blocks');

  // 执行还原
  for (const entry of restorations) {
    for (const n of entry.newNodes) {
      if (n.parentNode) n.parentNode.removeChild(n);
    }
    entry.parent.insertBefore(entry.originalNode, entry.nextSibling || null);
  }

  // 断言：body 恢复到原始状态
  assert.equal(body.childNodes.length, originalChildCount, 'body child count should be restored');
  assert.ok(body.childNodes.includes(pre), 'original pre should be back');
  assert.equal(pre.textContent, fullText, 'original pre textContent should be preserved');
});

// ==================== 测试 15: FrontPage 单一 <p><font> 包裹层穿透拆段与无损还原 ====================
test('normalizeFlatBlocks: unwraps single <font> inside <p> (FrontPage style) and restores intact', () => {
  const fn = extractNormalizeFlatBlocks();

  function createConnectedMockNode(tagName, textContent, children = [], attributes = {}) {
    const node = {
      tagName: tagName.toUpperCase(),
      textContent,
      innerText: textContent,
      childNodes: [...children],
      children: children.filter(c => c.nodeType === 1),
      nodeType: 1,
      parentNode: null,
      nextSibling: null,
      attributes,
      _attributes: {},
      setAttribute(k, v) { this._attributes[k] = v; },
      removeAttribute(k) { delete this._attributes[k]; },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      insertBefore(newChild, refChild) {
        newChild.parentNode = this;
        const idx = refChild ? this.childNodes.indexOf(refChild) : this.childNodes.length;
        if (idx >= 0) this.childNodes.splice(idx, 0, newChild);
        else this.childNodes.push(newChild);
        for (let i = 0; i < this.childNodes.length; i++) {
          this.childNodes[i].nextSibling = this.childNodes[i + 1] || null;
        }
        return newChild;
      },
      removeChild(child) {
        const idx = this.childNodes.indexOf(child);
        if (idx >= 0) this.childNodes.splice(idx, 1);
        child.parentNode = null;
        for (let i = 0; i < this.childNodes.length; i++) {
          this.childNodes[i].nextSibling = this.childNodes[i + 1] || null;
        }
        return child;
      },
      appendChild(child) {
        child.parentNode = this;
        this.childNodes.push(child);
        return child;
      }
    };
    for (const child of children) child.parentNode = node;
    return node;
  }

  function createText(text) {
    return { nodeType: 3, textContent: text, parentNode: null, nextSibling: null };
  }

  function createBr() {
    return { nodeType: 1, tagName: 'BR', textContent: '', parentNode: null, nextSibling: null };
  }

  const p1 = '第一段文字內容：這是早期 Microsoft FrontPage 靜態網頁常見的排版方式，整篇文章都包裹在同一個段落與字型標籤中，並以連續換行來區隔不同的段落內容。'.repeat(2);
  const p2 = '第二段文字內容：如果閱讀器沒有先穿透純排版內聯容器，就會誤以為這裡只有一段長文字，導致無法正確拆分為多個適合分段閱讀的段落。'.repeat(2);
  const p3 = '第三段文字內容：透過穿透字型標籤並掃描內部的雙重換行，閱讀器可以無損地拆出多個獨立段落，並在退出時完整還原原始網頁結構。'.repeat(2);

  const font = createConnectedMockNode(
    'font',
    p1 + p2 + p3,
    [
      createText(p1),
      createBr(),
      createBr(),
      createText(p2),
      createBr(),
      createBr(),
      createText(p3),
    ],
    { face: '標楷體' }
  );

  // 外层仅 1 个 <p> 包裹 1 个 <font>（并带有空白文本节点模拟真实 HTML 缩进）
  const p = createConnectedMockNode('p', font.textContent, [createText('\n  '), font, createText('\n')]);
  const body = createConnectedMockNode('body', '', []);
  body.insertBefore(p, null);

  assert.ok(p.textContent.length > 300, `expected 300+ chars, got ${p.textContent.length}`);

  const restorations = [];
  const ctx = vm.createContext({
    _normalizedRestorations: restorations,
    document: {
      createElement(tag) {
        return createConnectedMockNode(tag, '', []);
      }
    }
  });
  vm.runInContext(fn, ctx);

  ctx.blocks = [p];
  const result = vm.runInContext('normalizeFlatBlocks(blocks)', ctx);

  // 成功穿透 <font> 拆出 3 个 <p>
  assert.equal(result.length, 3, `should split into 3 <p> paragraphs, got ${result.length}`);
  assert.equal(result[0].tagName, 'P');
  assert.equal(result[0].textContent, p1);
  assert.equal(result[1].textContent, p2);
  assert.equal(result[2].textContent, p3);
  for (const node of result) {
    assert.equal(node._normalized, true, 'each split paragraph should carry _normalized flag');
    assert.equal(node.parentNode, body, 'split paragraphs should be spliced into body');
  }

  // 验证原外层 <p> 已被替换，且还原逻辑能完整恢复 <p><font>...</font></p>
  assert.ok(!body.childNodes.includes(p), 'original <p> should be replaced in DOM');
  assert.equal(restorations.length, 1, 'should record one restoration entry');
  assert.equal(restorations[0].originalNode, p, 'restoration entry should reference outer <p>');

  for (const entry of restorations) {
    for (const n of entry.newNodes) {
      if (n.parentNode) n.parentNode.removeChild(n);
    }
    entry.parent.insertBefore(entry.originalNode, entry.nextSib || null);
  }
  assert.ok(body.childNodes.includes(p), 'original <p> should be restored into body');
  assert.ok(p.childNodes.includes(font), 'original <font> inside <p> should remain intact');

  // 确认 reader.js 在执行 normalizeFlatBlocks 之后才进行空内容拦截
  const checkOrder = reader.match(
    /rawBlocks\s*=\s*normalizeFlatBlocks\(rawBlocks\);[\s\S]*?if\s*\(rawBlocks\.length\s*===\s*0\)\s*\{\s*if\s*\(!autoResumePayload\)\s*alert\(t\('toastNoContent'\)\);/
  );
  assert.ok(checkOrder, 'toastNoContent guard must run after normalizeFlatBlocks');
});

// ==================== 测试 16: vin.dynalias.com 最小骨架全链路（findMainContainer → extractBlocks → normalizeFlatBlocks） ====================
test('full pipeline: vin.dynalias.com skeleton extracts >=1 block and normalizes into >=3 <p> paragraphs', () => {
  const findMainFn = reader.match(/function findMainContainer\(\)[\s\S]+?\n  \}/);
  const meaningfulImgFn = reader.match(/function isMeaningfulImage\(img\)[\s\S]+?\n  \}/);
  const extractFn = reader.match(/function extractBlocks\(container\)[\s\S]+?\n  \}/);
  const normalizeFn = extractNormalizeFlatBlocks();
  assert.ok(findMainFn && meaningfulImgFn && extractFn, 'findMainContainer/isMeaningfulImage/extractBlocks must exist');

  function makeEl(tag, children = [], opts = {}) {
    const tagName = tag.toUpperCase();
    const el = {
      nodeType: 1,
      tagName,
      children: [],
      childNodes: [],
      parentNode: null,
      nextSibling: null,
      offsetParent: opts.offsetParent === undefined ? {} : opts.offsetParent,
      attributes: opts.attributes || {},
      get textContent() {
        if (opts.text !== undefined) return opts.text;
        return this.childNodes.map(c => c.textContent || '').join('');
      },
      set textContent(v) {
        opts.text = v;
        this.childNodes = [];
        this.children = [];
      },
      get innerText() {
        return opts.innerText !== undefined ? opts.innerText : this.textContent;
      },
      getAttribute(k) { return this.attributes[k] ?? null; },
      matches(sel) {
        const parts = sel.split(',').map(s => s.trim().toUpperCase());
        return parts.includes(this.tagName);
      },
      closest(sel) {
        let cur = this;
        const selectors = sel.split(',').map(s => s.trim().toLowerCase());
        while (cur && cur.nodeType === 1) {
          for (const s of selectors) {
            if (s.startsWith('.') || s.startsWith('#')) continue;
            if (cur.tagName.toLowerCase() === s) return cur;
          }
          cur = cur.parentNode;
        }
        return null;
      },
      contains(target) {
        let cur = target;
        while (cur) {
          if (cur === this) return true;
          cur = cur.parentNode;
        }
        return false;
      },
      querySelector(sel) {
        return this.querySelectorAll(sel)[0] || null;
      },
      querySelectorAll(sel) {
        const trimmed = sel.trim();
        if (trimmed.startsWith(':scope > ')) {
          const target = trimmed.slice(':scope > '.length).trim().toUpperCase();
          return this.childNodes.filter(c => c.nodeType === 1 && c.tagName === target);
        }
        const allowed = new Set(
          trimmed.split(',')
            .map(s => s.trim().toLowerCase())
            .filter(s => s && !s.startsWith('.') && !s.startsWith('#') && !s.startsWith('['))
            .map(s => s.toUpperCase())
        );
        const out = [];
        const walk = (n) => {
          for (const c of n.childNodes) {
            if (c.nodeType !== 1) continue;
            if (allowed.has(c.tagName)) out.push(c);
            walk(c);
          }
        };
        walk(this);
        return out;
      },
      insertBefore(newChild, refChild) {
        newChild.parentNode = this;
        const idx = refChild ? this.childNodes.indexOf(refChild) : this.childNodes.length;
        if (idx >= 0) this.childNodes.splice(idx, 0, newChild);
        else this.childNodes.push(newChild);
        this.children = this.childNodes.filter(c => c.nodeType === 1);
        for (let i = 0; i < this.childNodes.length; i++) {
          this.childNodes[i].nextSibling = this.childNodes[i + 1] || null;
        }
        return newChild;
      },
      removeChild(child) {
        const idx = this.childNodes.indexOf(child);
        if (idx >= 0) this.childNodes.splice(idx, 1);
        child.parentNode = null;
        this.children = this.childNodes.filter(c => c.nodeType === 1);
        for (let i = 0; i < this.childNodes.length; i++) {
          this.childNodes[i].nextSibling = this.childNodes[i + 1] || null;
        }
        return child;
      },
      appendChild(child) {
        return this.insertBefore(child, null);
      }
    };
    for (const c of children) el.appendChild(c);
    return el;
  }

  const makeText = (text) => ({ nodeType: 3, textContent: text, parentNode: null, nextSibling: null });
  const makeBr = () => makeEl('br');

  // 顶部导航 <table>（带背景与 <select> 表单）
  const topSelect = makeEl('select', [makeEl('option', [makeText('第一章')])]);
  const topForm = makeEl('form', [topSelect]);
  const topTable = makeEl('table', [
    makeEl('tr', [makeEl('td', [topForm])])
  ], { attributes: { bgcolor: '#eee' } });

  // <center> 标题与作者
  const centerTitle = makeEl('center', [
    makeEl('font', [makeText('示範文章標題\n作者：測試')], { attributes: { size: '5' } })
  ]);

  // 唯一一个 300+ 字的 <p><font>...<br><br>...</font></p>
  const p1 = '第一段：這是早期 Microsoft FrontPage 靜態網頁的經典結構，整篇正文只有一個段落標籤與一個字型標籤，內部以雙重換行符號來分隔段落。'.repeat(2);
  const p2 = '第二段：頁面沒有語意化的 article 或 main 標籤，頂部有一個帶下拉選單的排版表格，中間是置中的標題與作者資訊，底部只有兩個導覽連結。'.repeat(2);
  const p3 = '第三段：透過先確保 body 主容器勝出、完整提取單一長段落並交給 normalizeFlatBlocks 穿透 font 拆段，即可正確呈現多個獨立閱讀段落。'.repeat(2);

  const fontBody = makeEl('font', [
    makeText(p1), makeBr(), makeBr(),
    makeText(p2), makeBr(), makeBr(),
    makeText(p3),
  ], { attributes: { face: '標楷體' } });
  const singleP = makeEl('p', [makeText('\n'), fontBody, makeText('\n')]);

  // 底部 2 个链接
  const footerLink1 = makeEl('a', [makeText('上一頁')], { attributes: { href: 'prev.htm' } });
  const footerLink2 = makeEl('a', [makeText('下一頁')], { attributes: { href: 'next.htm' } });

  const body = makeEl('body', [topTable, centerTitle, singleP, footerLink1, footerLink2]);
  const restorations = [];

  const ctx = vm.createContext({
    _normalizedRestorations: restorations,
    document: {
      body,
      querySelector(sel) { return body.querySelector(sel); },
      querySelectorAll(sel) { return body.querySelectorAll(sel); },
      createElement(tag) { return makeEl(tag); },
    }
  });

  vm.runInContext(
    `${findMainFn[0]}\n${meaningfulImgFn[0]}\n${extractFn[0]}\n${normalizeFn}`,
    ctx
  );

  const mainContainer = vm.runInContext('findMainContainer()', ctx);
  assert.equal(mainContainer, body, 'findMainContainer must select <body> as main container');

  ctx._main = mainContainer;
  const extracted = vm.runInContext('extractBlocks(_main)', ctx);
  assert.ok(extracted.length >= 1, `rawBlocks after extract should be >= 1, got ${extracted.length}`);
  assert.ok(extracted.includes(singleP), 'single long <p> must be preserved in rawBlocks after extract');

  ctx._extracted = extracted;
  const normalized = vm.runInContext('normalizeFlatBlocks(_extracted)', ctx);
  assert.ok(normalized.length >= 3, `rawBlocks after normalize should be >= 3, got ${normalized.length}`);
  const normTexts = normalized.map(n => n.textContent);
  assert.ok(normTexts.includes(p1) && normTexts.includes(p2) && normTexts.includes(p3), 'all 3 paragraphs should be extracted');
});

// ==================== 测试 17: 过滤顶部背景更换 <select> 表格与计数器噪音 ====================
test('extractBlocks: skips top <table> with <select> (背景更換/本計數器) and counter <p>/<td> noise', () => {
  const meaningfulImgFn = reader.match(/function isMeaningfulImage\(img\)[\s\S]+?\n  \}/);
  const extractFn = reader.match(/function extractBlocks\(container\)[\s\S]+?\n  \}/);
  assert.ok(meaningfulImgFn && extractFn, 'isMeaningfulImage and extractBlocks must exist');

  function makeEl(tag, children = [], opts = {}) {
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      children: [],
      childNodes: [],
      parentNode: null,
      offsetParent: opts.offsetParent === undefined ? {} : opts.offsetParent,
      attributes: opts.attributes || {},
      get textContent() { return this.childNodes.map(c => c.textContent || '').join(''); },
      get innerText() { return this.textContent; },
      getAttribute(k) { return this.attributes[k] ?? null; },
      closest(sel) {
        let cur = this;
        const selectors = sel.split(',').map(s => s.trim().toLowerCase());
        while (cur && cur.nodeType === 1) {
          for (const s of selectors) {
            if (s.startsWith('.') || s.startsWith('#')) continue;
            if (cur.tagName.toLowerCase() === s) return cur;
          }
          cur = cur.parentNode;
        }
        return null;
      },
      contains(target) {
        let cur = target;
        while (cur) {
          if (cur === this) return true;
          cur = cur.parentNode;
        }
        return false;
      },
      querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
      querySelectorAll(sel) {
        const allowed = new Set(sel.split(',').map(s => s.trim().toUpperCase()).filter(Boolean));
        const out = [];
        const walk = (n) => {
          for (const c of n.childNodes) {
            if (c.nodeType !== 1) continue;
            if (allowed.has(c.tagName)) out.push(c);
            walk(c);
          }
        };
        walk(this);
        return out;
      },
      appendChild(child) {
        child.parentNode = this;
        this.childNodes.push(child);
        this.children = this.childNodes.filter(c => c.nodeType === 1);
        return child;
      }
    };
    for (const c of children) el.appendChild(c);
    return el;
  }
  const makeText = (text) => ({ nodeType: 3, textContent: text, parentNode: null });

  // 模拟顶部「背景更換」+「本計數器」交互表格（含 20 个以上 <option>，总 textContent > 250 字）
  const bgOptions = Array.from({ length: 20 }, (_, i) =>
    makeEl('option', [makeText(`背景顏色選項樣式編號 ${String(i + 1).padStart(2, '0')} 預覽`)])
  );
  const topControlTable = makeEl('table', [
    makeEl('tr', [
      makeEl('td', [
        makeText('背景更換：'),
        makeEl('select', bgOptions)
      ]),
      makeEl('td', [
        makeText('本計數器由 2026.05.10 起統計：'),
        makeEl('img', [], { attributes: { src: 'counter.gif', width: '16', height: '16' } })
      ])
    ])
  ]);
  assert.ok(topControlTable.textContent.length > 250, `expected raw table text > 250 chars, got ${topControlTable.textContent.length}`);

  // 模拟独立计数器段落
  const counterP = makeEl('p', [
    makeText('本計數器累計瀏覽 '),
    makeEl('img', [], { attributes: { src: 'hit.gif', width: '15', height: '15' } })
  ]);

  // 模拟真正正文段落
  const articleP = makeEl('p', [makeText('這是正文段落內容，應被正常保留進 rawBlocks 中。')]);

  const body = makeEl('body', [topControlTable, counterP, articleP]);
  const ctx = vm.createContext({ document: { body } });
  vm.runInContext(`${meaningfulImgFn[0]}\n${extractFn[0]}`, ctx);

  ctx._body = body;
  const blocks = vm.runInContext('extractBlocks(_body)', ctx);

  assert.ok(!blocks.includes(topControlTable), 'top control table with <select> should be filtered out');
  assert.ok(!blocks.includes(counterP), 'counter <p> with small image should be filtered out');
  assert.ok(blocks.includes(articleP), 'real article <p> must be kept in rawBlocks');
});

// ==================== 测试 18: 暗色主题覆盖 <font color> 与 style="color" ====================
test('theme CSS overrides hardcoded font[color] and [style*="color"] with var(--text) while preserving accent links', () => {
  const fontOverrideRe = /\.card font\[color\],\s*\.card \[style\*="color"\],\s*\.scroll-card font\[color\],\s*\.scroll-card \[style\*="color"\]\s*\{[^}]*color:\s*var\(--text\)\s*!important;/;
  assert.ok(fontOverrideRe.test(reader), 'card/scroll-card CSS must force color: var(--text) !important on font[color] and [style*="color"]');

  const linkOverrideRe = /\.card a,\s*\.card a font\[color\],\s*\.card a \[style\*="color"\],\s*\.scroll-card a,\s*\.scroll-card a font\[color\],\s*\.scroll-card a \[style\*="color"\]\s*\{[^}]*color:\s*var\(--accent\)\s*!important;/;
  assert.ok(linkOverrideRe.test(reader), 'card/scroll-card CSS must preserve color: var(--accent) !important on links and nested font/style colors');
});
