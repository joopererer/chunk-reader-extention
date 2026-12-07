// ==================== ChunkReader Background Service Worker ====================

// 统一注入函数：在当前标签页切换 ChunkReader
function toggleReaderOnTab(tabId) {
  chrome.scripting.executeScript({
    target: { tabId },
    files: ['reader.js']
  }).catch(() => {
    // 静默捕获错误（chrome://、edge://、about: 等受限页面无法注入）
  });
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
