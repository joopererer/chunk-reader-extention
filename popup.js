document.getElementById('startBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['reader.js']
  });
  window.close();
});

async function loadHistory() {
  const data = await chrome.storage.local.get(null);
  const listEl = document.getElementById('historyList');
  const entries = Object.entries(data)
    .filter(([key]) => key.startsWith('progress_'))
    .map(([key, val]) => ({ url: key.replace('progress_', ''), ...val }))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  if (entries.length === 0) {
    listEl.innerHTML = '<div style="color:#666;font-size:12px;">暂无阅读记录</div>';
    return;
  }

  listEl.innerHTML = entries.map(item => {
    const percent = Math.round(((item.currentIndex + 1) / item.totalChunks) * 100);
    return `
      <div class="history-item" data-url="${item.url}">
        <div class="item-title" title="${item.title}">${item.title || item.url}</div>
        <div class="item-meta">
          <span>第 ${item.currentIndex + 1} / ${item.totalChunks} 块</span>
          <span style="color:#fb7185;">${percent}%</span>
        </div>
      </div>
    `;
  }).join('');

  document.querySelectorAll('.history-item').forEach(el => {
    el.addEventListener('click', () => {
      chrome.tabs.create({ url: el.dataset.url });
    });
  });
}

loadHistory();