const DEFAULT_SETTINGS = {
  mode: 'card',
  cardLayout: 'paged',
  pageAnim: 'book',
  chunkSize: 500,
  fontSize: 18,
  theme: 'obsidian',
  fontFamily: 'sans',
  ttsRate: 1.0,
  ttsVoiceURI: '',
  ttsAutoNext: true
};

async function getSettings() {
  const res = await chrome.storage.local.get('cr_settings');
  return { ...DEFAULT_SETTINGS, ...(res.cr_settings || {}) };
}

async function saveSettings(partial) {
  const current = await getSettings();
  const next = { ...current, ...partial };
  await chrome.storage.local.set({ cr_settings: next });
  return next;
}

async function initUI() {
  const settings = await getSettings();

  const modeBtns = document.querySelectorAll('#modeGroup .seg-btn');
  modeBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.val === settings.mode);
    btn.addEventListener('click', async () => {
      modeBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      await saveSettings({ mode: btn.dataset.val });
    });
  });

  const rangeEl = document.getElementById('chunkSizeRange');
  const labelEl = document.getElementById('chunkSizeLabel');
  rangeEl.value = settings.chunkSize;
  labelEl.textContent = `${settings.chunkSize} 字`;
  rangeEl.addEventListener('input', () => {
    labelEl.textContent = `${rangeEl.value} 字`;
  });
  rangeEl.addEventListener('change', async () => {
    await saveSettings({ chunkSize: Number(rangeEl.value) });
  });

  const fontRangeEl = document.getElementById('fontSizeRange');
  const fontLabelEl = document.getElementById('fontSizeLabel');
  fontRangeEl.value = settings.fontSize;
  fontLabelEl.textContent = `${settings.fontSize} px`;
  fontRangeEl.addEventListener('input', () => {
    fontLabelEl.textContent = `${fontRangeEl.value} px`;
  });
  fontRangeEl.addEventListener('change', async () => {
    await saveSettings({ fontSize: Number(fontRangeEl.value) });
  });

  const themeChips = document.querySelectorAll('#themeGroup .theme-chip');
  themeChips.forEach(chip => {
    chip.classList.toggle('active', chip.dataset.val === settings.theme);
    chip.addEventListener('click', async () => {
      themeChips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      await saveSettings({ theme: chip.dataset.val });
    });
  });

  document.getElementById('startBtn').addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    // 先注入开源 StPageFlip 库，再注入主阅读器脚本
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['page-flip.browser.js', 'reader.js']
    });
    window.close();
  });

  loadHistory();
}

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
    const percent = Math.round(((item.currentIndex + 1) / Math.max(item.totalChunks, 1)) * 100);
    const noteCount = (item.notes || []).length;
    return `
      <div class="history-item" data-url="${item.url}">
        <div class="item-title" title="${item.title}">${item.title || item.url}</div>
        <div class="item-meta">
          <span>第 ${item.currentIndex + 1}/${item.totalChunks} 块${noteCount ? ` · ${noteCount}条笔记` : ''}</span>
          <span style="color:#fb7185;font-weight:600;">${percent}%</span>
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

initUI();