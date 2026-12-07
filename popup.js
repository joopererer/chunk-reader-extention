const DEFAULT_SETTINGS = {
  mode: 'card',
  cardLayout: 'paged',
  chunkSize: 500,
  fontSize: 18,
  theme: 'obsidian',
  fontFamily: 'sans',
  ttsRate: 1.0,
  ttsVoiceURI: '',
  ttsAutoNext: true,
  keySpace: false,
  keyEnter: false,
  lang: 'auto'
};

/* ── Popup I18N ── */
const POP_I18N = {
  zh_CN: {
    startBtn: '开始 / 切换阅读模式',
    modeLabel: '默认交互模式',
    modeCard: '沉浸卡片模式',
    modeFocus: '原位网页聚焦',
    chunkSizeLabel: '单块目标字数',
    chunkSizeUnit: '{n} 字',
    fontSizeLabel: '沉浸正文字号',
    themeLabel: '阅读配色主题',
    historyLabel: '最近阅读进度',
    viewAllBtn: '查看全部 ({n}) →',
    themeObsidian: '暗夜黑',
    themeSepia: '暖纸黄',
    themePaper: '极简白',
    themeForest: '墨绿夜',
    noHistory: '暂无阅读记录',
    historyChunk: '第 {cur}/{total} 块',
    historyNotes: '{n}条笔记',
    historySep: ' · '
  },
  en: {
    startBtn: 'Start / Switch Reading',
    modeLabel: 'Default Mode',
    modeCard: 'Immersive Card',
    modeFocus: 'In-Place Focus',
    chunkSizeLabel: 'Target Chunk Size',
    chunkSizeUnit: '{n} chars',
    fontSizeLabel: 'Immersive Font Size',
    themeLabel: 'Color Theme',
    historyLabel: 'Recent Progress',
    viewAllBtn: 'View All ({n}) →',
    themeObsidian: 'Obsidian',
    themeSepia: 'Sepia',
    themePaper: 'Paper',
    themeForest: 'Forest',
    noHistory: 'No reading history',
    historyChunk: 'Chunk {cur}/{total}',
    historyNotes: '{n} notes',
    historySep: ' · '
  },
  fr: {
    startBtn: 'Démarrer / Mode Lecture',
    modeLabel: 'Mode par défaut',
    modeCard: 'Carte Immersive',
    modeFocus: 'Focus sur place',
    chunkSizeLabel: 'Taille cible du bloc',
    chunkSizeUnit: '{n} car.',
    fontSizeLabel: 'Taille police immersive',
    themeLabel: 'Thème de couleur',
    historyLabel: 'Progression récente',
    viewAllBtn: 'Tout voir ({n}) →',
    themeObsidian: 'Obsidien',
    themeSepia: 'Sépia',
    themePaper: 'Papier',
    themeForest: 'Forêt',
    noHistory: 'Aucun historique',
    historyChunk: 'Bloc {cur}/{total}',
    historyNotes: '{n} notes',
    historySep: ' · '
  }
};

let currentLang = 'en';

function resolveLang(langSetting) {
  if (langSetting && langSetting !== 'auto') return langSetting;
  const raw = (chrome.i18n?.getUILanguage?.() || navigator.language || 'en').toLowerCase();
  if (raw.startsWith('zh')) return 'zh_CN';
  if (raw.startsWith('fr')) return 'fr';
  return 'en';
}

function t(key, vars) {
  const dict = POP_I18N[currentLang] || POP_I18N.en;
  let str = dict[key] ?? POP_I18N.en[key] ?? key;
  if (vars) Object.entries(vars).forEach(([k, v]) => { str = str.replace(`{${k}}`, v); });
  return str;
}

function applyI18n() {
  const el = (id) => document.getElementById(id);
  el('startBtn').textContent = t('startBtn');
  el('modeLabelText').textContent = t('modeLabel');
  el('chunkSizeText').textContent = t('chunkSizeLabel');
  el('fontSizeText').textContent = t('fontSizeLabel');
  el('themeText').textContent = t('themeLabel');
  el('historyText').textContent = t('historyLabel');

  const modeBtns = document.querySelectorAll('#modeGroup .seg-btn');
  if (modeBtns[0]) modeBtns[0].textContent = t('modeCard');
  if (modeBtns[1]) modeBtns[1].textContent = t('modeFocus');

  const themeChips = document.querySelectorAll('#themeGroup .theme-chip');
  const themeKeys = ['themeObsidian', 'themeSepia', 'themePaper', 'themeForest'];
  themeChips.forEach((chip, i) => { if (themeKeys[i]) chip.textContent = t(themeKeys[i]); });

  const rangeVal = el('chunkSizeRange')?.value;
  if (rangeVal) el('chunkSizeLabel').textContent = t('chunkSizeUnit', { n: rangeVal });
}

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

  currentLang = resolveLang(settings.lang);
  const langSelect = document.getElementById('langSelect');
  langSelect.value = settings.lang || 'auto';

  document.body.dataset.theme = settings.theme;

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
  labelEl.textContent = t('chunkSizeUnit', { n: settings.chunkSize });
  rangeEl.addEventListener('input', () => {
    labelEl.textContent = t('chunkSizeUnit', { n: rangeEl.value });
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
      document.body.dataset.theme = chip.dataset.val;
      await saveSettings({ theme: chip.dataset.val });
    });
  });

  langSelect.addEventListener('change', async () => {
    await saveSettings({ lang: langSelect.value });
    currentLang = resolveLang(langSelect.value);
    applyI18n();
    loadHistory();
  });

  document.getElementById('startBtn').addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['reader.js']
    });
    window.close();
  });

  const shortcutLink = document.getElementById('shortcutLink');
  if (shortcutLink) {
    shortcutLink.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    });
  }

  const viewAllBtn = document.getElementById('viewAllHistoryBtn');
  if (viewAllBtn) {
    viewAllBtn.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('history.html') });
    });
  }

  applyI18n();
  loadHistory();
}

async function loadHistory() {
  const data = await chrome.storage.local.get(null);
  const listEl = document.getElementById('historyList');
  const viewAllBtn = document.getElementById('viewAllHistoryBtn');
  const entries = Object.entries(data)
    .filter(([key]) => key.startsWith('progress_'))
    .map(([key, val]) => ({ url: key.replace('progress_', ''), ...val }))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  viewAllBtn.textContent = t('viewAllBtn', { n: entries.length });

  if (entries.length === 0) {
    listEl.innerHTML = `<div style="color:var(--muted);font-size:12px;">${t('noHistory')}</div>`;
    return;
  }

  listEl.innerHTML = entries.slice(0, 3).map(item => {
    const percent = Math.round(((item.currentIndex + 1) / Math.max(item.totalChunks, 1)) * 100);
    const noteCount = (item.notes || []).length;
    const chunkInfo = t('historyChunk', { cur: item.currentIndex + 1, total: item.totalChunks });
    const notesInfo = noteCount ? t('historySep') + t('historyNotes', { n: noteCount }) : '';
    return `
      <div class="history-item" data-url="${item.url}">
        <div class="item-title" title="${item.title}">${item.title || item.url}</div>
        <div class="item-meta">
          <span>${chunkInfo}${notesInfo}</span>
          <span style="color:var(--badge-text);font-weight:600;">${percent}%</span>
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
