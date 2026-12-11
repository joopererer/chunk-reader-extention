// ==================== ChunkReader Background Service Worker ====================

let offscreenCreation;
let edgeHeaders;
const edgeHandshakeFailures = new Map();
const edgeRequestFilter = {
  urls: ['wss://api.msedgeservices.com/tts/cognitiveservices/websocket/*'],
  types: ['websocket']
};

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

chrome.tabs.onRemoved.addListener(stopTabSpeech);
chrome.tabs.onUpdated.addListener((tabId, change) => {
  if (change.status === 'loading') stopTabSpeech(tabId);
});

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
