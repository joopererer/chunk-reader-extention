// ==================== ChunkReader Background Service Worker ====================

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
