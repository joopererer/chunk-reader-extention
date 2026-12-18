const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

const background = readFileSync('background.js', 'utf8');
const reader = readFileSync('reader.js', 'utf8');
const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));

function extract(source, signature, indent = '') {
  const re = new RegExp(`${indent}function ${signature}\\([\\s\\S]+?\\n${indent}\\}`);
  const match = source.match(re)?.[0];
  assert.ok(match, `missing function: ${signature}`);
  return match;
}

test('manifest keeps existing permissions without adding <all_urls> or content_scripts', () => {
  assert.ok(!manifest.content_scripts, 'must not add content_scripts');
  assert.ok(!manifest.permissions.includes('tabs'), 'must not add tabs permission');
  assert.ok(!manifest.permissions.includes('webNavigation'), 'must not add webNavigation permission');
  assert.ok(!(manifest.host_permissions || []).includes('<all_urls>'), 'must not add <all_urls> host permission');
  assert.ok((manifest.host_permissions || []).includes('https://*/*'), 'existing https://*/* host permission powers cross-page scripting');
});

test('background auto-resume: origin, 30-min TTL, URL dedup and non-article exclusions', () => {
  const ctx = vm.createContext({
    URL,
    AUTO_RESUME_TTL_MS: 30 * 60 * 1000,
    AUTO_RESUME_DEDUP_MS: 5000
  });
  vm.runInContext(extract(background, 'normalizeUrl', ''), ctx);
  vm.runInContext(extract(background, 'isExcludedAutoResumeUrl', ''), ctx);
  vm.runInContext(extract(background, 'shouldAutoResumeUrl', ''), ctx);

  const now = 1_700_000_000_000;
  const session = {
    enabled: true,
    origin: 'https://novel.example.com',
    mode: 'focus',
    lastUrl: 'https://novel.example.com/book/1/chapter-1',
    updatedAt: now - 5 * 60 * 1000
  };

  // 同源、30 分钟内、正文下一章 -> 放行
  assert.equal(
    ctx.shouldAutoResumeUrl('https://novel.example.com/book/1/chapter-2', session, now),
    true,
    'next chapter on same origin within 30 min should auto-resume'
  );
  // 带查询参数的文章页（如 /?p=2）不被误当成纯首页
  assert.equal(
    ctx.shouldAutoResumeUrl('https://novel.example.com/?p=102', session, now),
    true,
    'article query page should not be excluded as pure homepage'
  );

  // 跨站不同 origin -> 拒绝
  assert.equal(
    ctx.shouldAutoResumeUrl('https://other.example.com/book/1/chapter-2', session, now),
    false,
    'different origin must not auto-resume'
  );

  // 超过 30 分钟 -> 拒绝
  const expired = { ...session, updatedAt: now - 30 * 60 * 1000 };
  assert.equal(
    ctx.shouldAutoResumeUrl('https://novel.example.com/book/1/chapter-2', expired, now),
    false,
    'session >= 30 min old must expire'
  );

  // enabled !== true -> 拒绝
  assert.equal(
    ctx.shouldAutoResumeUrl('https://novel.example.com/book/1/chapter-2', { ...session, enabled: false }, now),
    false
  );

  // URL 去重：同页刷新（忽略 hash）与 5 秒内重复 complete -> 拒绝
  assert.equal(
    ctx.shouldAutoResumeUrl('https://novel.example.com/book/1/chapter-1#top', session, now),
    false,
    'same URL with different hash must be deduped'
  );
  assert.equal(
    ctx.shouldAutoResumeUrl(
      'https://novel.example.com/book/1/chapter-2',
      session,
      now,
      { url: 'https://novel.example.com/book/1/chapter-2', at: now - 1000 }
    ),
    false,
    'duplicate complete event within dedup window must be skipped'
  );

  // 非正文页面排除：纯首页 / 登录页 / 注册页 / 搜索页
  for (const excluded of [
    'https://novel.example.com/',
    'https://novel.example.com/index.html',
    'https://novel.example.com/login',
    'https://novel.example.com/user/sign-in',
    'https://novel.example.com/register',
    'https://novel.example.com/search?q=chapter',
    'https://novel.example.com/?q=test',
    'https://novel.example.com/settings/profile'
  ]) {
    assert.equal(
      ctx.shouldAutoResumeUrl(excluded, session, now),
      false,
      `excluded non-article URL should not trigger auto-resume: ${excluded}`
    );
  }
});

test('reader auto-resume content threshold rejects stub pages and accepts normal chapters', () => {
  const ctx = vm.createContext({});
  vm.runInContext(extract(reader, 'countReadingUnits', '  '), ctx);
  vm.runInContext(extract(reader, 'meetsAutoResumeContentThreshold', '  '), ctx);

  assert.equal(ctx.meetsAutoResumeContentThreshold([]), false);
  assert.equal(
    ctx.meetsAutoResumeContentThreshold([{ tagName: 'P', innerText: '请登录后继续阅读。' }]),
    false,
    'short stub page must not trigger auto-resume'
  );
  assert.equal(
    ctx.meetsAutoResumeContentThreshold([{ tagName: 'P', innerText: '这是一段正常的小说章节正文内容。'.repeat(10) }]),
    true,
    'normal CJK chapter meets content threshold'
  );
  assert.equal(
    ctx.meetsAutoResumeContentThreshold([{ tagName: 'P', innerText: 'word '.repeat(130) }]),
    true,
    'normal English article meets content threshold'
  );
});

test('reader autoResumeSession persists on launch, clears only on manual exit, and survives pagehide/beforeunload', () => {
  const stored = {};
  const removed = [];
  const ctx = vm.createContext({
    URL,
    AUTO_RESUME_SESSION_KEY: 'autoResumeSession',
    isTearingDown: false,
    settings: { mode: 'focus' },
    location: { origin: 'https://novel.example.com', href: 'https://novel.example.com/ch/1#part' },
    chrome: {
      runtime: { id: 'ext-id' },
      storage: {
        local: {
          set(obj) { Object.assign(stored, obj); },
          remove(key) { removed.push(key); delete stored[key]; }
        }
      }
    }
  });
  vm.runInContext(extract(reader, 'normalizeResumeUrl', '  '), ctx);
  vm.runInContext(extract(reader, 'persistAutoResumeSession', '  '), ctx);
  vm.runInContext(extract(reader, 'clearAutoResumeSession', '  '), ctx);

  ctx.persistAutoResumeSession();
  assert.equal(stored.autoResumeSession.enabled, true);
  assert.equal(stored.autoResumeSession.origin, 'https://novel.example.com');
  assert.equal(stored.autoResumeSession.mode, 'focus');
  assert.equal(stored.autoResumeSession.lastUrl, 'https://novel.example.com/ch/1');
  assert.equal('currentIndex' in stored.autoResumeSession, false, 'session must not carry over old chunk index');

  ctx.clearAutoResumeSession();
  assert.deepEqual(removed, ['autoResumeSession']);

  // 源码接线核验：仅关闭按钮 / ESC / 手动再次切换走 exitReaderManually（清除会话）；pagehide / beforeunload 直接走 __chunkReaderCleanup（保留会话）
  assert.match(reader, /function exitReaderManually\(\) \{\s*clearAutoResumeSession\(\);\s*window\.__chunkReaderCleanup\?\.\(\);\s*\}/);
  assert.match(reader, /\$\('closeBtn'\)\.addEventListener\('click', exitReaderManually\);/);
  assert.match(reader, /if \(e\.key === 'Escape'\) \{\s*exitReaderManually\(\);/);
  assert.match(reader, /function onPageUnload\(\) \{ window\.__chunkReaderCleanup\?\.\(\); \}/);
  const cleanupBlock = reader.match(/window\.__chunkReaderCleanup = \(\) => \{[\s\S]+?\n  \};/)?.[0] || '';
  assert.ok(cleanupBlock && !cleanupBlock.includes('clearAutoResumeSession'), 'pagehide/beforeunload cleanup must never clear autoResumeSession');
  assert.match(reader, /if \(autoResumePayload && !meetsAutoResumeContentThreshold\(rawBlocks\)\) \{\s*return;\s*\}/);
});
