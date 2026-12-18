// ==================== ChunkReader Background Service Worker ====================

let offscreenCreation;
let edgeHeaders;
const edgeHandshakeFailures = new Map();
const edgeRequestFilter = {
  urls: ['wss://api.msedgeservices.com/tts/cognitiveservices/websocket/*'],
  types: ['websocket']
};

// 一次性自动进入阅读模式的标签页标记 Map
// key: tabId, value: { targetUrl, timestamp }
const pendingAutoReadTabs = new Map();
const PENDING_AUTO_READ_TTL = 60000; // 60 秒过期时间

// 同源跨页自动续读会话常量与标签页去重表
const AUTO_RESUME_SESSION_KEY = 'autoResumeSession';
const AUTO_RESUME_TTL_MS = 30 * 60 * 1000; // 30 分钟有效
const AUTO_RESUME_DEDUP_MS = 5000;
const lastAutoResumedByTab = new Map();

function rememberEdgeHandshake(details) {
  if (details.initiator !== chrome.runtime.getURL('').slice(0, -1) || details.statusCode === 101) return;
  const id = new URL(details.url).searchParams.get('ConnectionId');
  if (!id) return;
  const now = Date.now();
  for (const [key, result] of edgeHandshakeFailures) {
    if (now - result.time > 30000) edgeHandshakeFailures.delete(key);
  }
  if (edgeHandshakeFailures.size >= 32) edgeHandshakeFailures.delete(edgeHandshakeFailures.keys().next().value);
  const previous = edgeHandshakeFailures.get(id);
  edgeHandshakeFailures.set(id, { status: details.statusCode || previous?.status, error: details.error, time: now });
}

chrome.webRequest?.onHeadersReceived.addListener(rememberEdgeHandshake, edgeRequestFilter, ['responseHeaders', 'extraHeaders']);
chrome.webRequest?.onErrorOccurred.addListener(rememberEdgeHandshake, edgeRequestFilter);

function ensureEdgeHeaders() {
  if (!edgeHeaders) {
    edgeHeaders = chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [9001],
      addRules: [{
        id: 9001,
        condition: {
          urlFilter: '||api.msedgeservices.com/',
          initiatorDomains: [chrome.runtime.id],
          resourceTypes: ['websocket', 'xmlhttprequest']
        },
        action: {
          type: 'modifyHeaders',
          requestHeaders: [
            { header: 'Origin', operation: 'set', value: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold' },
            { header: 'User-Agent', operation: 'set', value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0' },
            { header: 'Sec-CH-UA', operation: 'remove' },
            { header: 'Sec-CH-UA-Mobile', operation: 'remove' },
            { header: 'Sec-CH-UA-Platform', operation: 'remove' }
          ]
        }
      }]
    }).catch(error => {
      edgeHeaders = null;
      throw error;
    });
  }
  return edgeHeaders;
}

async function ensureOffscreenDocument() {
  if (!offscreenCreation) {
    offscreenCreation = (async () => {
      const contexts = await chrome.runtime.getContexts({
        contextTypes: ['OFFSCREEN_DOCUMENT'],
        documentUrls: [chrome.runtime.getURL('offscreen.html')]
      });
      if (contexts.length) return;
      await chrome.offscreen.createDocument({
        url: 'offscreen.html',
        reasons: ['AUDIO_PLAYBACK', 'BLOBS'],
        justification: 'Play synthesized speech and manage local model blobs independently of page CSP'
      });
    })().finally(() => { offscreenCreation = null; });
  }
  await offscreenCreation;
}

const kokoroCommands = new Set(['KOKORO_STATUS', 'KOKORO_DOWNLOAD', 'KOKORO_CANCEL', 'KOKORO_DELETE', 'KOKORO_UNSUBSCRIBE']);
const ttsCommands = new Set(['TTS_PLAY', 'TTS_PREFETCH', 'TTS_PAUSE', 'TTS_RESUME', 'TTS_STOP', ...kokoroCommands]);
const tabTtsQueue = new Map();

function queueTts(tabId, task) {
  const next = (tabTtsQueue.get(tabId) || Promise.resolve()).catch(() => {}).then(task);
  tabTtsQueue.set(tabId, next);
  return next.finally(() => {
    if (tabTtsQueue.get(tabId) === next) tabTtsQueue.delete(tabId);
  });
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  // 处理 OPEN_AND_READ 消息
  if (message.type === 'OPEN_AND_READ') {
    handleOpenAndRead(message, sender, respond);
    return true;
  }
  
  if (message.target === 'tts-background' && message.type === 'EDGE_HANDSHAKE_STATUS'
    && sender.url === chrome.runtime.getURL('offscreen.html')) {
    const result = edgeHandshakeFailures.get(message.connectionId);
    edgeHandshakeFailures.delete(message.connectionId);
    respond(result && Date.now() - result.time <= 30000 ? { status: result.status, error: result.error } : {});
    return;
  }
  if (message.target === 'tts-background' && message.type === 'TTS_KEY_SETTINGS' && sender.tab) {
    chrome.tabs.create({ url: chrome.runtime.getURL('popup.html?tts=1') })
      .then(() => respond({ ok: true }), () => respond({ ok: false }));
    return true;
  }
  if (message.target === 'tts-background' && sender.url === chrome.runtime.getURL('offscreen.html')) {
    if (!['TTS_STARTED', 'TTS_ENDED', 'TTS_ERROR', 'KOKORO_UPDATE'].includes(message.type)) return;
    const { tabId, frameId, documentId } = message.route;
    const options = documentId ? { documentId } : { frameId };
    chrome.tabs.sendMessage(tabId, { ...message, target: 'tts-reader' }, options).catch(() => {});
    return;
  }
  if (message.target !== 'tts-background' || !ttsCommands.has(message.type) || !sender.tab) return;
  const route = { tabId: sender.tab.id, frameId: sender.frameId, documentId: sender.documentId };
  const owner = `${route.tabId}:${route.documentId || route.frameId}`;
  queueTts(route.tabId, async () => {
    if (kokoroCommands.has(message.type) && message.type !== 'KOKORO_UNSUBSCRIBE') await ensureOffscreenDocument();
    if (message.type === 'TTS_PLAY' || message.type === 'TTS_PREFETCH') {
      if (!['openai', 'edge', 'kokoro'].includes(message.job?.engine)) return { ok: false };
      await ensureOffscreenDocument();
      if (message.job.engine === 'edge') await ensureEdgeHeaders();
      if (message.job.engine === 'openai') {
        const { cr_tts_credential: credential } = await chrome.storage.local.get('cr_tts_credential');
        const origin = new URL(message.job.endpoint).origin;
        message.job.apiKey = credential?.origin === origin ? credential.key : '';
      }
    }
    return chrome.runtime.sendMessage({ ...message, target: 'tts-offscreen', owner, route });
  }).then(respond, error => respond({ ok: false, error: error.message }));
  return true;
});

function stopTabSpeech(tabId) {
  queueTts(tabId, () => chrome.runtime.sendMessage({
    target: 'tts-offscreen', type: 'TTS_STOP_TAB', tabId
  })).catch(() => {});
}

// ==================== 一次性自动进入阅读模式机制 ====================

/**
 * 规范化 URL（去掉 hash）用于比较
 */
function normalizeUrl(url) {
  try {
    const u = new URL(url);
    return u.origin + u.pathname + u.search;
  } catch {
    return url;
  }
}

/**
 * 查找已打开相同 URL（忽略 hash）的标签页
 */
async function findExistingTabWithUrl(targetUrl) {
  const normalized = normalizeUrl(targetUrl);
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (tab.url && normalizeUrl(tab.url) === normalized) {
      return tab;
    }
  }
  return null;
}

/**
 * 处理 OPEN_AND_READ 消息：打开或激活标签页并自动进入阅读模式
 */
async function handleOpenAndRead(message, sender, respond) {
  const { url } = message;
  if (!url) {
    respond({ ok: false, error: 'No URL provided' });
    return;
  }

  try {
    // 检查是否已有打开相同 URL 的标签页
    const existingTab = await findExistingTabWithUrl(url);
    
    if (existingTab) {
      // 激活现有标签页并触发进入阅读模式
      await chrome.tabs.update(existingTab.id, { active: true });
      await chrome.windows.update(existingTab.windowId, { focused: true });
      
      // 立即注入阅读器
      await toggleReaderOnTab(existingTab.id);
      respond({ ok: true, reused: true });
    } else {
      // 创建新标签页
      const newTab = await chrome.tabs.create({ url });
      // 记录一次性标记，等待页面加载完成后自动注入
      pendingAutoReadTabs.set(newTab.id, {
        targetUrl: url,
        timestamp: Date.now()
      });
      respond({ ok: true, reused: false });
    }
  } catch (error) {
    respond({ ok: false, error: error.message });
  }
}

/**
 * 清理过期的 pendingAutoReadTabs 条目
 */
function cleanupPendingAutoReadTabs() {
  const now = Date.now();
  for (const [tabId, data] of pendingAutoReadTabs) {
    if (now - data.timestamp > PENDING_AUTO_READ_TTL) {
      pendingAutoReadTabs.delete(tabId);
    }
  }
}

/**
 * 判断 URL 是否属于应排除自动续读的非正文页面（纯首页、登录/注册/认证页、搜索页等）
 */
function isExcludedAutoResumeUrl(url) {
  if (!url) return true;
  let u;
  try {
    u = new URL(url);
  } catch {
    return true;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return true;

  const lowerPath = (u.pathname || '/').toLowerCase();
  if ((lowerPath === '/' || /^\/(?:index|home|default)(?:\.[a-z0-9]+)?\/?$/.test(lowerPath)) && !u.search) {
    return true;
  }
  if (/(?:^|\/)(?:login|signin|sign-in|log-in|logout|register|signup|sign-up|auth|oauth|sso|account|password|reset-password|forgot-password|verify|captcha|settings|preferences|cart|checkout|404)(?:\/|$|\.)/.test(lowerPath)) {
    return true;
  }
  if (/(?:^|\/)(?:search|find|query)(?:\/|$|\.)/.test(lowerPath)) {
    return true;
  }
  if (lowerPath === '/' && ['q', 's', 'query', 'keyword', 'wd', 'search'].some(k => u.searchParams.has(k))) {
    return true;
  }
  return false;
}

/**
 * 判断新页面是否满足同源跨页自动续读条件（含 30 分钟 TTL、排除页与 URL 去重）
 */
function shouldAutoResumeUrl(url, session, now = Date.now(), lastResumed = null) {
  if (!session || session.enabled !== true) return false;
  if (typeof session.origin !== 'string' || typeof session.updatedAt !== 'number') return false;
  const age = now - session.updatedAt;
  if (age < 0 || age >= AUTO_RESUME_TTL_MS) return false;
  if (isExcludedAutoResumeUrl(url)) return false;

  let u;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.origin !== session.origin) return false;

  const normalized = normalizeUrl(url);
  if (session.lastUrl && normalizeUrl(session.lastUrl) === normalized) return false;
  if (lastResumed && lastResumed.url === normalized && now - lastResumed.at < AUTO_RESUME_DEDUP_MS) {
    return false;
  }
  return true;
}

/**
 * 尝试在同源新页面加载完成后自动接力启动阅读器
 */
async function maybeAutoResumeTab(tabId, url) {
  if (!url) return false;
  try {
    const res = await chrome.storage.local.get(AUTO_RESUME_SESSION_KEY);
    const session = res?.[AUTO_RESUME_SESSION_KEY];
    if (!session) return false;

    const now = Date.now();
    if (session.enabled === true && typeof session.updatedAt === 'number' && now - session.updatedAt >= AUTO_RESUME_TTL_MS) {
      chrome.storage.local.remove(AUTO_RESUME_SESSION_KEY).catch(() => {});
      return false;
    }

    const lastResumed = lastAutoResumedByTab.get(tabId) || null;
    if (!shouldAutoResumeUrl(url, session, now, lastResumed)) return false;

    lastAutoResumedByTab.set(tabId, { url: normalizeUrl(url), at: now });

    setTimeout(async () => {
      try {
        const latest = (await chrome.storage.local.get(AUTO_RESUME_SESSION_KEY))?.[AUTO_RESUME_SESSION_KEY];
        if (!latest || latest.enabled !== true) return;
        if (Date.now() - latest.updatedAt >= AUTO_RESUME_TTL_MS) return;
        await chrome.scripting.executeScript({
          target: { tabId },
          func: (mode) => { window.__crAutoResume = { mode }; },
          args: [latest.mode === 'focus' ? 'focus' : 'card']
        });
        await toggleReaderOnTab(tabId);
      } catch (_) {
        // 无主机权限或受限页面静默跳过
      }
    }, 300);
    return true;
  } catch (_) {
    return false;
  }
}

// 监听标签页关闭，清理一次性标记
chrome.tabs.onRemoved.addListener((tabId) => {
  pendingAutoReadTabs.delete(tabId);
  lastAutoResumedByTab.delete(tabId);
  stopTabSpeech(tabId);
});

// 监听标签页更新，在页面加载完成后自动注入阅读器
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // 处理 TTS 停止
  if (changeInfo.status === 'loading') {
    stopTabSpeech(tabId);
  }
  
  // 处理一次性自动进入阅读模式
  if (changeInfo.status === 'complete' && pendingAutoReadTabs.has(tabId)) {
    // 从 pendingAutoReadTabs 删除该一次性标记
    pendingAutoReadTabs.delete(tabId);
    
    // 延迟 300ms 等待 SPA 页面正文渲染稳定后注入阅读器
    setTimeout(() => {
      toggleReaderOnTab(tabId).catch(() => {});
    }, 300);
    return;
  }

  // 同源跨页自动续读接力（仅在存在有效 autoResumeSession 时触发）
  if (changeInfo.status === 'complete' && tab?.url) {
    void maybeAutoResumeTab(tabId, tab.url);
  }
});

// 定期清理过期的 pendingAutoReadTabs
setInterval(cleanupPendingAutoReadTabs, 30000);

// 判断 URL 是否为 PDF 页面
function isPdfUrl(url) {
  if (!url) return false;
  try {
    const u = new URL(url);
    const pathname = u.pathname.toLowerCase();
    if (pathname.endsWith('.pdf')) return true;
    if (/^\/pdf\/\d+\.\d+/.test(u.pathname)) return true;
    // Chrome renders PDFs with content-type check; also match common PDF viewers
    if (u.protocol === 'chrome:' && u.pathname === '//pdf-viewer/') return true;
  } catch (_) {}
  return false;
}

// 统一注入函数：在当前标签页切换 ChunkReader
async function toggleReaderOnTab(tabId) {
  try {
    // 获取标签页信息以判断是否为 PDF
    const tab = await chrome.tabs.get(tabId);
    const isPdf = isPdfUrl(tab.url);

    if (isPdf) {
      // PDF 页面：先注入 pdf.js 运行时和解析器，再注入 reader
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['lib/pdf.min.js']
      });
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['pdf-parser.js']
      });
    }

    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['reader.js']
    });
  } catch (_) {
    // 静默捕获错误（chrome://、edge://、about: 等受限页面无法注入）
  }
}

// 安装 / 更新时初始化右键菜单
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'chunkreader-toggle',
      title: chrome.i18n.getMessage('contextMenuStart') || 'Read with ChunkReader',
      contexts: ['page', 'selection']
    });
  });
});

// 右键菜单点击
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'chunkreader-toggle') {
    toggleReaderOnTab(tab.id);
  }
});

// 全局快捷键 Alt+Shift+R
chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-reader') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        toggleReaderOnTab(tabs[0].id);
      }
    });
  }
});
