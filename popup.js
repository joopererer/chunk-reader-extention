const DEFAULT_SETTINGS = {
  mode: 'card',
  cardLayout: 'paged',
  chunkSize: 500,
  chunkStrategy: 'units',
  viewportRatio: 0.45, // 0.45 | 0.65 | 0.85 | 1.00
  semanticGranularity: 'balanced',
  cognitiveLoad: 'balanced',
  fontSize: 18,
  theme: 'obsidian',
  fontFamily: 'sans',
  ttsRate: 1.0,
  ttsVoiceURI: '',
  ttsEngine: 'native',
  ttsEdgeVoice: 'auto',
  edgeGecVersion: '2-155.0.4283.45',
  kokoroMirror: 'https://huggingface.co',
  kokoroVoice: 'af_heart',
  ttsEndpoint: 'https://api.openai.com/v1/audio/speech',
  ttsModel: 'tts-1',
  ttsApiVoice: 'nova',
  ttsAutoNext: true,
  bionicBold: false,
  keySpace: false,
  keyEnter: false,
  rsvpWpm: 300,
  calibratedWpm: 0,
  lang: 'auto'
};

/* ── Popup I18N ── */
const POP_I18N = {
  zh_CN: {
    startBtn: '开始 / 切换阅读模式',
    openPdfBtn: '📄 打开本地 PDF 文件',
    fileHintFileProtocol: '当前为本地 PDF 文件。请点击上方按钮导入，或在 <a href="#" id="filePermLink">扩展设置</a> 中开启「允许访问文件网址」。',
    modeLabel: '默认交互模式',
    modeCard: '沉浸卡片模式',
    modeFocus: '原位网页聚焦',
    chunkSizeLabel: '单块目标字数',
    chunkSizeUnit: '{n} 字/词',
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
    historySep: ' · ',
    todayStats: '今日已专注 <strong>{m}</strong> 分钟 · <strong>{w}</strong> 字 →',
    startBtnTitle: '在当前页面开启或切换阅读模式',
    openPdfBtnTitle: '导入本地 PDF 文件阅读',
    viewAllBtnTitle: '打开阅读管理中心',
    todayStatsTitle: '点击查看专注统计仪表盘'
  },
  en: {
    startBtn: 'Start / Switch Reading',
    openPdfBtn: '📄 Open Local PDF File',
    fileHintFileProtocol: 'This is a local PDF. Please use the button above to import it, or enable "Allow access to file URLs" in <a href="#" id="filePermLink">extension settings</a>.',
    modeLabel: 'Default Mode',
    modeCard: 'Immersive Card',
    modeFocus: 'In-Place Focus',
    chunkSizeLabel: 'Target Chunk Size',
    chunkSizeUnit: '{n} words',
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
    historySep: ' · ',
    todayStats: 'Focused <strong>{m}</strong> min today · <strong>{w}</strong> words →',
    startBtnTitle: 'Start or switch reading mode on this page',
    openPdfBtnTitle: 'Import a local PDF file',
    viewAllBtnTitle: 'Open reading history manager',
    todayStatsTitle: 'View focus stats dashboard'
  },
  fr: {
    startBtn: 'Démarrer / Mode Lecture',
    openPdfBtn: '📄 Ouvrir un PDF local',
    fileHintFileProtocol: 'Ceci est un PDF local. Veuillez utiliser le bouton ci-dessus pour l\'importer, ou activer « Autoriser l\'accès aux URL de fichier » dans les <a href="#" id="filePermLink">paramètres d\'extension</a>.',
    modeLabel: 'Mode par défaut',
    modeCard: 'Carte Immersive',
    modeFocus: 'Focus sur place',
    chunkSizeLabel: 'Taille cible du bloc',
    chunkSizeUnit: '{n} mots',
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
    historySep: ' · ',
    todayStats: 'Aujourd\'hui : <strong>{m}</strong> min de focus · <strong>{w}</strong> mots →',
    startBtnTitle: 'Démarrer ou changer le mode de lecture',
    openPdfBtnTitle: 'Importer un fichier PDF local',
    viewAllBtnTitle: 'Ouvrir le gestionnaire de lecture',
    todayStatsTitle: 'Voir le tableau de bord de concentration'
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
  el('openPdfBtn').textContent = t('openPdfBtn');
  el('startBtn').title = t('startBtnTitle');
  el('openPdfBtn').title = t('openPdfBtnTitle');
  const viewAllEl = el('viewAllHistoryBtn');
  if (viewAllEl) viewAllEl.title = t('viewAllBtnTitle');
  const todayEl = el('todayStats');
  if (todayEl) todayEl.title = t('todayStatsTitle');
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

  // Check if current tab is a file:// PDF and show hint
  checkFileProtocolPdf();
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

const TTS_KEY_COPY = {
  zh_CN: ['自定义语音 API', 'API Key', '保存密钥', '已保存。可返回阅读器试听。', '密钥用于此 API 来源。留空并保存可清除密钥。', '请先在阅读器中填写有效的 API 地址。', '无法保存密钥。'],
  en: ['Custom Speech API', 'API key', 'Save Key', 'Key saved. Return to the reader to preview.', 'The key is used for this API origin. Save an empty field to clear the key.', 'Enter a valid API endpoint in the reader first.', 'Could not save the key.'],
  fr: ['API vocale personnalisée', 'Clé API', 'Enregistrer la clé', 'Clé enregistrée. Revenez au lecteur pour écouter un aperçu.', 'La clé est utilisée pour cette origine. Enregistrez le champ vide pour effacer la clé.', 'Saisissez d’abord une adresse d’API valide dans le lecteur.', 'Impossible d’enregistrer la clé.']
};

async function initTtsKeySettings() {
  const settings = await getSettings();
  const language = resolveLang(settings.lang);
  const [title, label, save, saved, hint, invalid, failed] = TTS_KEY_COPY[language] || TTS_KEY_COPY.en;
  document.body.classList.add('tts-key-view');
  document.documentElement.lang = language === 'zh_CN' ? 'zh-CN' : language;
  const form = document.getElementById('ttsKeyForm');
  form.hidden = false;
  document.getElementById('ttsKeyTitle').textContent = title;
  document.getElementById('ttsKeyLabel').textContent = label;
  document.getElementById('ttsKeySave').textContent = save;
  document.getElementById('ttsKeyHint').textContent = hint;
  const status = document.getElementById('ttsKeyStatus');
  const field = document.getElementById('ttsKeyInput');
  let origin;
  try {
    const url = new URL(settings.ttsEndpoint);
    if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Invalid origin');
    origin = url.origin;
  } catch {
    status.textContent = invalid;
    document.getElementById('ttsKeySave').disabled = true;
    return;
  }
  document.getElementById('ttsKeyOrigin').textContent = origin;
  const { cr_tts_credential: credential } = await chrome.storage.local.get('cr_tts_credential');
  if (credential?.origin === origin) field.value = credential.key;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const key = field.value.trim();
    try {
      if (key) await chrome.storage.local.set({ cr_tts_credential: { origin, key } });
      else if ((await chrome.storage.local.get('cr_tts_credential')).cr_tts_credential?.origin === origin) {
        await chrome.storage.local.remove('cr_tts_credential');
      }
      field.value = key;
      status.textContent = saved;
    } catch {
      status.textContent = failed;
    }
  });
}

// 检查当前标签页是否为 file:// PDF，显示提示
async function checkFileProtocolPdf() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const fileHint = document.getElementById('fileHint');
  if (!fileHint) return;

  if (tab?.url?.startsWith('file://') && tab.url.toLowerCase().endsWith('.pdf')) {
    fileHint.innerHTML = t('fileHintFileProtocol');
    fileHint.style.display = 'block';

    // 绑定扩展设置链接
    const filePermLink = document.getElementById('filePermLink');
    if (filePermLink) {
      filePermLink.addEventListener('click', (e) => {
        e.preventDefault();
        chrome.tabs.create({ url: 'chrome://extensions/?id=' + chrome.runtime.id });
      });
    }
  } else {
    fileHint.style.display = 'none';
  }
}

// 判断 URL 是否为 PDF
function isPdfUrl(url) {
  if (!url) return false;
  try {
    const u = new URL(url);
    const pathname = u.pathname.toLowerCase();
    if (pathname.endsWith('.pdf')) return true;
    if (/^\/pdf\/\d+\.\d+/.test(u.pathname)) return true;
  } catch (_) {}
  return false;
}

// 打开本地 PDF 文件
function openLocalPdf() {
  const fileInput = document.getElementById('pdfFileInput');
  fileInput.click();
}

// 处理选择的 PDF 文件
async function handlePdfFileSelect(file) {
  if (!file) return;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  // 读取文件为 ArrayBuffer
  const arrayBuffer = await file.arrayBuffer();

  // 将 PDF 数据存储到 sessionStorage（通过 content script 传递）
  // 创建一个临时 blob URL 用于在当前标签页打开
  const blob = new Blob([arrayBuffer], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);

  // 在新标签页打开 PDF
  const newTab = await chrome.tabs.create({ url: blobUrl });

  // 等待新标签页加载后注入脚本
  setTimeout(async () => {
    await chrome.scripting.executeScript({
      target: { tabId: newTab.id },
      files: ['lib/pdf.min.js']
    });
    await chrome.scripting.executeScript({
      target: { tabId: newTab.id },
      files: ['pdf-parser.js']
    });
    await chrome.scripting.executeScript({
      target: { tabId: newTab.id },
      files: ['reader.js']
    });
  }, 500);

  window.close();
}

// 今日专注统计小角标：读取 cr_stats_daily 当天数据，点击直达历史仪表盘
async function loadTodayStats() {
  const el = document.getElementById('todayStats');
  if (!el) return;
  const { cr_stats_daily: stats } = await chrome.storage.local.get('cr_stats_daily');
  const d = new Date();
  const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const day = stats?.days?.[key] || { words: 0, minutes: 0 };
  el.innerHTML = t('todayStats', {
    m: Math.round(day.minutes || 0),
    w: Number(day.words || 0).toLocaleString('en-US')
  });
  el.hidden = false;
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
    loadTodayStats();
  });

  document.getElementById('startBtn').addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;

    // 如果是 PDF 页面，先注入 PDF 库
    if (isPdfUrl(tab.url)) {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['lib/pdf.min.js']
      });
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['pdf-parser.js']
      });
    }

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['reader.js']
    });
    window.close();
  });

  // 打开本地 PDF 按钮
  document.getElementById('openPdfBtn').addEventListener('click', openLocalPdf);

  // PDF 文件选择处理
  document.getElementById('pdfFileInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) handlePdfFileSelect(file);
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

  const todayStatsEl = document.getElementById('todayStats');
  if (todayStatsEl) {
    todayStatsEl.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('history.html') });
    });
  }

  applyI18n();
  loadHistory();
  loadTodayStats();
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
    el.addEventListener('click', async () => {
      const url = el.dataset.url;
      // 发送消息给 background.js，请求打开并自动进入阅读模式
      chrome.runtime.sendMessage({ type: 'OPEN_AND_READ', url });
    });
  });
}

if (new URLSearchParams(location.search).has('tts')) void initTtsKeySettings();
else void initUI();
