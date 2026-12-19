const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { test } = require('node:test');

// 测试 1: 进度百分比恢复逻辑
test('progressRatio correctly maps to new chunk index', () => {
  // 模拟进度恢复逻辑（与 reader.js 中的逻辑一致）
  function calculateNewIndex(progressRatio, newTotalChunks) {
    if (typeof progressRatio !== 'number') return 0;
    return Math.min(Math.round(progressRatio * (newTotalChunks - 1)), newTotalChunks - 1);
  }
  
  // 场景 1: 原先 50% (10 块中的第 5 块)，新分块 20 块
  const ratio1 = 0.5;
  const newIndex1 = calculateNewIndex(ratio1, 20);
  assert.equal(newIndex1, 10, 'Should map to index 10 (50%) in 20 chunks');
  
  // 场景 2: 原先 50% (10 块中的第 5 块)，新分块 5 块
  const ratio2 = 0.5;
  const newIndex2 = calculateNewIndex(ratio2, 5);
  assert.equal(newIndex2, 2, 'Should map to index 2 in 5 chunks');
  
  // 场景 3: 100% 进度，新分块 15 块
  const ratio3 = 1.0;
  const newIndex3 = calculateNewIndex(ratio3, 15);
  assert.equal(newIndex3, 14, 'Should map to last index in 15 chunks');
  
  // 场景 4: 0% 进度
  const ratio4 = 0.0;
  const newIndex4 = calculateNewIndex(ratio4, 10);
  assert.equal(newIndex4, 0, 'Should map to first index');
  
  // 场景 5: 单块情况
  const ratio5 = 0.5;
  const newIndex5 = calculateNewIndex(ratio5, 1);
  assert.equal(newIndex5, 0, 'Should map to 0 for single chunk');
  
  // 场景 6: 43% 进度，新分块 20 块
  const ratio6 = 0.43;
  const newIndex6 = calculateNewIndex(ratio6, 20);
  assert.equal(newIndex6, 8, 'Should map to index 8 (43%) in 20 chunks');
});

// 测试 2: saveState 保存 progressRatio
test('saveState includes progressRatio in saved state', () => {
  const source = readFileSync('reader.js', 'utf8');
  
  // 查找 saveState 函数
  const saveStateMatch = source.match(/function saveState\(\) \{[\s\S]+?\n  \}/);
  assert.ok(saveStateMatch, 'saveState function should exist');
  
  // 验证 progressRatio 被计算和保存
  assert.ok(saveStateMatch[0].includes('progressRatio'), 'saveState should calculate progressRatio');
  assert.ok(saveStateMatch[0].includes('currentIndex / (total - 1)'), 'progressRatio should be calculated from currentIndex');
});

// 测试 3: 进度恢复优先使用 progressRatio
test('progress restoration prefers progressRatio over currentIndex', () => {
  const source = readFileSync('reader.js', 'utf8');
  
  // 查找进度恢复逻辑
  const restorationMatch = source.match(/if \(res\[pageKey\]\) \{[\s\S]+?savedNotes = res\[pageKey\]\.notes;/);
  assert.ok(restorationMatch, 'Progress restoration logic should exist');
  
  // 验证优先使用 progressRatio
  assert.ok(restorationMatch[0].includes('progressRatio'), 'Should check for progressRatio');
  assert.ok(restorationMatch[0].includes('typeof res[pageKey].progressRatio'), 'Should check progressRatio type');
  assert.ok(restorationMatch[0].includes('currentIndex'), 'Should fallback to currentIndex');
});

// 测试 4: 三语 toastProgressRestored 文案
test('toastProgressRestored is defined in all three languages', () => {
  const source = readFileSync('reader.js', 'utf8');
  
  // 查找 I18N 对象
  const i18nMatch = source.match(/const I18N = \{[\s\S]+?\n  \};/);
  assert.ok(i18nMatch, 'I18N object should exist');
  
  // 验证三种语言都有 toastProgressRestored
  assert.ok(i18nMatch[0].includes("toastProgressRestored: '已恢复至上次阅读进度'"), 'zh_CN should have toastProgressRestored');
  assert.ok(i18nMatch[0].includes("toastProgressRestored: 'Reading progress restored'"), 'en should have toastProgressRestored');
  assert.ok(i18nMatch[0].includes("toastProgressRestored: 'Progression de lecture restaurée'"), 'fr should have toastProgressRestored');
});

// 测试 5: background.js 包含一次性标记机制
test('background.js includes pendingAutoReadTabs mechanism', () => {
  const source = readFileSync('background.js', 'utf8');
  
  // 验证 pendingAutoReadTabs Map 存在
  assert.ok(source.includes('pendingAutoReadTabs'), 'Should have pendingAutoReadTabs');
  assert.ok(source.includes('new Map()'), 'pendingAutoReadTabs should be a Map');
  
  // 验证 TTL 常量
  assert.ok(source.includes('PENDING_AUTO_READ_TTL'), 'Should have TTL constant');
  assert.ok(source.includes('60000'), 'TTL should be 60 seconds');
  
  // 验证清理函数
  assert.ok(source.includes('cleanupPendingAutoReadTabs'), 'Should have cleanup function');
  
  // 验证 onUpdated 监听器处理一次性标记
  assert.ok(source.includes("changeInfo.status === 'complete'"), 'Should listen for complete status');
  assert.ok(source.includes('pendingAutoReadTabs.delete(tabId)'), 'Should delete marker after use');
});

// 测试 6: background.js 处理 OPEN_AND_READ 消息
test('background.js handles OPEN_AND_READ message', () => {
  const source = readFileSync('background.js', 'utf8');
  
  // 验证消息处理
  assert.ok(source.includes("message.type === 'OPEN_AND_READ'"), 'Should handle OPEN_AND_READ message');
  assert.ok(source.includes('handleOpenAndRead'), 'Should have handleOpenAndRead function');
  
  // 验证查找现有标签页逻辑
  assert.ok(source.includes('findExistingTabWithUrl'), 'Should have findExistingTabWithUrl function');
  assert.ok(source.includes('normalizeUrl'), 'Should have normalizeUrl function');
});

// 测试 7: popup.js 发送 OPEN_AND_READ 消息
test('popup.js sends OPEN_AND_READ message on history click', () => {
  const source = readFileSync('popup.js', 'utf8');
  
  // 验证发送消息逻辑
  assert.ok(source.includes("chrome.runtime.sendMessage({ type: 'OPEN_AND_READ'"), 'Should send OPEN_AND_READ message');
  assert.ok(source.includes('el.dataset.url'), 'Should include URL from dataset');
});

// 测试 8: history.js 发送 OPEN_AND_READ 消息
test('history.js sends OPEN_AND_READ message on continue button click', () => {
  const source = readFileSync('history.js', 'utf8');
  
  // 验证发送消息逻辑
  assert.ok(source.includes("chrome.runtime.sendMessage({ type: 'OPEN_AND_READ'"), 'Should send OPEN_AND_READ message');
  assert.ok(source.includes('btn.dataset.url'), 'Should include URL from button dataset');
});

// 测试 9: 版本号更新
test('version is updated to 2.1.2', () => {
  const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));
  assert.equal(manifest.version, '2.1.2', 'manifest.json version should be 2.1.2');
  
  const popupHtml = readFileSync('popup.html', 'utf8');
  assert.ok(popupHtml.includes('v2.1.2'), 'popup.html should show v2.1.2');
});

// 测试 10: CHANGELOG.md 包含 2.1.2、2.1.1、2.1.0 与 2.0.0 条目
test('CHANGELOG.md includes 2.1.2, 2.1.1, 2.1.0 and 2.0.0 entries', () => {
  const changelog = readFileSync('CHANGELOG.md', 'utf8');
  
  assert.ok(changelog.includes('## [2.1.2]'), 'Should have 2.1.2 section');
  assert.ok(changelog.includes('## [2.1.1]'), 'Should have 2.1.1 section');
  assert.ok(changelog.includes('## [2.1.0]'), 'Should have 2.1.0 section');
  assert.ok(changelog.includes('环境白噪音'), 'Should mention ambient noise');
  assert.ok(changelog.includes('目录大纲'), 'Should mention table of contents');
  assert.ok(changelog.includes('全屏'), 'Should mention fullscreen');
  assert.ok(changelog.includes('## [2.0.0]'), 'Should have 2.0.0 section');
  assert.ok(changelog.includes('2026-12-15'), 'Should have correct date');
  assert.ok(changelog.includes('ORP'), 'Should mention ORP speed read');
  assert.ok(changelog.includes('剩余时间'), 'Should mention remaining time estimate');
  assert.ok(changelog.includes('专注统计'), 'Should mention focus stats dashboard');
  assert.ok(changelog.includes('cr_stats_daily'), 'Should mention daily stats storage key');
});

// 测试 11: Chrome Web Store 要求 manifest.description 不超过 132 字符（遍历所有语言）
test('manifest description message is <= 132 chars in every locale', () => {
  const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));
  const ref = manifest.description.match(/^__MSG_(\w+)__$/);
  assert.ok(ref, 'manifest.description should reference a locale message');
  const key = ref[1];
  const locales = readdirSync('_locales');
  assert.ok(locales.length >= 3, 'Should cover all three locales');
  for (const locale of locales) {
    const messages = JSON.parse(readFileSync('_locales/' + locale + '/messages.json', 'utf8'));
    assert.ok(messages[key], locale + ' should define ' + key);
    const len = messages[key].message.length;
    assert.ok(len <= 132, locale + ' description too long: ' + len + ' > 132');
  }
});
