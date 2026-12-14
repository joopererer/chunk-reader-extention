/* ==================== ChunkReader History Manager ==================== */

const DEFAULT_SETTINGS = {
  theme: 'obsidian', lang: 'auto'
};

/* ── I18N ── */
const I18N = {
  zh_CN: {
    pageTitle: '阅读管理中心',
    statTotal: '总阅读文章', statDone: '已完成', statNotes: '累计摘录笔记',
    searchPlaceholder: '搜索文章标题或 URL...',
    filterAll: '全部', filterReading: '阅读中', filterDone: '已读完', filterNotes: '含笔记',
    exportAllBtn: '导出全部笔记 (.md)', clearDoneBtn: '清空已完成', clearAllBtn: '清空全部',
    emptyState: '暂无阅读记录',
    continueBtn: '继续阅读', deleteBtn: '删除记录', toggleNotesBtn: '展开笔记',
    hideNotesBtn: '收起笔记', copyNotesBtn: '复制笔记',
    confirmClearDone: '确认清空所有已读完的阅读记录？此操作不可撤销。',
    confirmClearAll: '确认清空所有阅读记录？此操作不可撤销。',
    confirmBtn: '确认', cancelBtn: '取消',
    chunkInfo: '第 {cur} / {total} 块 ({pct}%)',
    notesCount: '{n} 条笔记',
    timeAgoMin: '{n} 分钟前', timeAgoHour: '{n} 小时前',
    timeAgoDay: '{n} 天前', timeAgoJustNow: '刚刚',
    exportFilename: 'ChunkReader_全部笔记',
    exportTocTitle: '目录',
    toastCopied: '笔记已复制到剪贴板',
    toastNoNotes: '该文章暂无笔记',
    toastExportDone: '已导出 {n} 篇文章笔记',
    toastClearDone: '已清空 {n} 条已完成记录',
    toastClearAll: '已清空全部 {n} 条记录'
  },
  en: {
    pageTitle: 'Reading History Manager',
    statTotal: 'Total Articles', statDone: 'Completed', statNotes: 'Total Notes',
    searchPlaceholder: 'Search title or URL...',
    filterAll: 'All', filterReading: 'Reading', filterDone: 'Done', filterNotes: 'With Notes',
    exportAllBtn: 'Export All Notes (.md)', clearDoneBtn: 'Clear Completed', clearAllBtn: 'Clear All',
    emptyState: 'No reading history yet',
    continueBtn: 'Continue Reading', deleteBtn: 'Delete', toggleNotesBtn: 'Show Notes',
    hideNotesBtn: 'Hide Notes', copyNotesBtn: 'Copy Notes',
    confirmClearDone: 'Clear all completed reading records? This cannot be undone.',
    confirmClearAll: 'Clear ALL reading records? This cannot be undone.',
    confirmBtn: 'Confirm', cancelBtn: 'Cancel',
    chunkInfo: 'Chunk {cur} / {total} ({pct}%)',
    notesCount: '{n} notes',
    timeAgoMin: '{n}m ago', timeAgoHour: '{n}h ago',
    timeAgoDay: '{n}d ago', timeAgoJustNow: 'just now',
    exportFilename: 'ChunkReader_AllNotes',
    exportTocTitle: 'Table of Contents',
    toastCopied: 'Notes copied to clipboard',
    toastNoNotes: 'No notes for this article',
    toastExportDone: 'Exported notes from {n} articles',
    toastClearDone: 'Cleared {n} completed records',
    toastClearAll: 'Cleared all {n} records'
  },
  fr: {
    pageTitle: 'Gestionnaire de Lecture',
    statTotal: 'Total Articles', statDone: 'Terminés', statNotes: 'Notes Totales',
    searchPlaceholder: 'Rechercher titre ou URL...',
    filterAll: 'Tout', filterReading: 'En cours', filterDone: 'Terminés', filterNotes: 'Avec notes',
    exportAllBtn: 'Exporter toutes les notes (.md)', clearDoneBtn: 'Effacer terminés', clearAllBtn: 'Tout effacer',
    emptyState: 'Aucun historique de lecture',
    continueBtn: 'Continuer', deleteBtn: 'Supprimer', toggleNotesBtn: 'Voir notes',
    hideNotesBtn: 'Masquer notes', copyNotesBtn: 'Copier notes',
    confirmClearDone: 'Effacer tous les articles terminés ? Cette action est irréversible.',
    confirmClearAll: 'Effacer TOUS les articles ? Cette action est irréversible.',
    confirmBtn: 'Confirmer', cancelBtn: 'Annuler',
    chunkInfo: 'Bloc {cur} / {total} ({pct}%)',
    notesCount: '{n} notes',
    timeAgoMin: 'il y a {n}min', timeAgoHour: 'il y a {n}h',
    timeAgoDay: 'il y a {n}j', timeAgoJustNow: "à l'instant",
    exportFilename: 'ChunkReader_ToutesNotes',
    exportTocTitle: 'Table des matières',
    toastCopied: 'Notes copiées',
    toastNoNotes: 'Aucune note pour cet article',
    toastExportDone: '{n} articles exportés',
    toastClearDone: '{n} enregistrements terminés effacés',
    toastClearAll: '{n} enregistrements effacés'
  }
};

let currentLang = 'en';
let allEntries = [];
let currentFilter = 'all';
let currentSearch = '';

function resolveLang(langSetting) {
  if (langSetting && langSetting !== 'auto') return langSetting;
  const raw = (navigator.language || 'en').toLowerCase();
  if (raw.startsWith('zh')) return 'zh_CN';
  if (raw.startsWith('fr')) return 'fr';
  return 'en';
}

function t(key, vars) {
  const dict = I18N[currentLang] || I18N.en;
  let str = dict[key] ?? I18N.en[key] ?? key;
  if (vars) Object.entries(vars).forEach(([k, v]) => { str = str.replace(`{${k}}`, v); });
  return str;
}

function timeAgo(ts) {
  if (!ts) return '';
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return t('timeAgoJustNow');
  if (mins < 60) return t('timeAgoMin', { n: mins });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return t('timeAgoHour', { n: hours });
  const days = Math.floor(hours / 24);
  return t('timeAgoDay', { n: days });
}

function getDomain(url) {
  try { return new URL(url).hostname; } catch { return url; }
}

/* ── Settings ── */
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

/* ── Apply theme & lang ── */
function applyTheme(theme) {
  document.body.dataset.theme = theme;
  document.querySelectorAll('.theme-pill').forEach(p => {
    p.classList.toggle('active', p.dataset.val === theme);
  });
}

function applyI18n() {
  document.getElementById('pageTitle').textContent = t('pageTitle');
  document.getElementById('statTotalLabel').textContent = t('statTotal');
  document.getElementById('statDoneLabel').textContent = t('statDone');
  document.getElementById('statNotesLabel').textContent = t('statNotes');
  document.getElementById('searchBox').placeholder = t('searchPlaceholder');
  document.getElementById('exportAllBtn').textContent = t('exportAllBtn');
  document.getElementById('clearDoneBtn').textContent = t('clearDoneBtn');
  document.getElementById('clearAllBtn').textContent = t('clearAllBtn');
  document.getElementById('emptyState').textContent = t('emptyState');
  document.getElementById('confirmOk').textContent = t('confirmBtn');
  document.getElementById('confirmCancel').textContent = t('cancelBtn');

  const capsules = document.querySelectorAll('#filterCapsules .filter-capsule');
  const filterKeys = ['filterAll', 'filterReading', 'filterDone', 'filterNotes'];
  capsules.forEach((c, i) => { if (filterKeys[i]) c.textContent = t(filterKeys[i]); });
}

/* ── Load entries ── */
async function loadEntries() {
  const data = await chrome.storage.local.get(null);
  allEntries = Object.entries(data)
    .filter(([key]) => key.startsWith('progress_'))
    .map(([key, val]) => ({ storageKey: key, url: key.replace('progress_', ''), ...val }))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  updateStats();
  renderCards();
}

/* ── Stats ── */
function updateStats() {
  const total = allEntries.length;
  const done = allEntries.filter(e => (e.currentIndex + 1) >= e.totalChunks).length;
  const notes = allEntries.reduce((sum, e) => sum + (e.notes || []).length, 0);
  document.getElementById('statTotal').textContent = total;
  document.getElementById('statDone').textContent = done;
  document.getElementById('statNotes').textContent = notes;
}

/* ── Filter & Search ── */
function getFilteredEntries() {
  let list = allEntries;
  if (currentFilter === 'reading') {
    list = list.filter(e => (e.currentIndex + 1) < e.totalChunks);
  } else if (currentFilter === 'done') {
    list = list.filter(e => (e.currentIndex + 1) >= e.totalChunks);
  } else if (currentFilter === 'notes') {
    list = list.filter(e => (e.notes || []).length > 0);
  }
  if (currentSearch.trim()) {
    const q = currentSearch.toLowerCase();
    list = list.filter(e =>
      (e.title || '').toLowerCase().includes(q) || e.url.toLowerCase().includes(q)
    );
  }
  return list;
}

/* ── Render cards ── */
function renderCards() {
  const listEl = document.getElementById('cardList');
  const emptyEl = document.getElementById('emptyState');
  const filtered = getFilteredEntries();

  if (filtered.length === 0) {
    listEl.innerHTML = '';
    emptyEl.style.display = 'block';
    return;
  }
  emptyEl.style.display = 'none';

  listEl.innerHTML = filtered.map((item, idx) => {
    const pct = Math.round(((item.currentIndex + 1) / Math.max(item.totalChunks, 1)) * 100);
    const noteCount = (item.notes || []).length;
    const isDone = (item.currentIndex + 1) >= item.totalChunks;
    const domain = getDomain(item.url);
    const ago = timeAgo(item.updatedAt);
    const chunkText = t('chunkInfo', { cur: item.currentIndex + 1, total: item.totalChunks, pct });
    const notesText = noteCount ? t('notesCount', { n: noteCount }) : '';

    return `
      <div class="progress-card" data-idx="${idx}" data-key="${item.storageKey}">
        <div class="card-top">
          <a class="card-title" href="${item.url}" target="_blank" rel="noopener" title="${item.title || item.url}">${item.title || item.url}</a>
          ${noteCount > 0 ? `<span class="notes-badge">${notesText}</span>` : ''}
        </div>
        <div class="card-domain">${domain}${ago ? ' · ' + ago : ''}</div>
        <div class="card-meta">
          <div class="progress-bar-wrap">
            <div class="progress-bar-fill" style="width:${pct}%"></div>
          </div>
          <span class="progress-text">${chunkText}</span>
        </div>
        <div class="card-actions">
          ${!isDone ? `<button class="card-btn continue-btn" data-url="${item.url}">${t('continueBtn')}</button>` : ''}
          ${noteCount > 0 ? `<button class="card-btn toggle-notes-btn" data-key="${item.storageKey}">${t('toggleNotesBtn')}</button>` : ''}
          <button class="card-btn danger delete-btn" data-key="${item.storageKey}">${t('deleteBtn')}</button>
        </div>
        ${noteCount > 0 ? `<div class="notes-preview" id="notes-${item.storageKey}">${escapeHtml(buildNotesMarkdown(item))}</div>` : ''}
      </div>
    `;
  }).join('');

  bindCardEvents();
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildNotesMarkdown(item) {
  const notes = item.notes || [];
  if (!notes.length) return '';
  let md = `## ${item.title || item.url}\n\n`;
  md += `> ${item.url}\n\n`;
  notes.forEach((note, i) => {
    md += `### ${t('chunkInfo', { cur: (note.chunkIndex ?? i) + 1, total: item.totalChunks, pct: '' }).replace(' ()', '')}\n\n`;
    md += (note.content || note.text || '') + '\n\n';
  });
  return md.trim();
}

function bindCardEvents() {
  document.querySelectorAll('.continue-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const url = btn.dataset.url;
      // 发送消息给 background.js，请求打开并自动进入阅读模式
      chrome.runtime.sendMessage({ type: 'OPEN_AND_READ', url });
    });
  });

  // 标题链接点击：也发送 OPEN_AND_READ 消息
  document.querySelectorAll('.card-title').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const url = link.href;
      chrome.runtime.sendMessage({ type: 'OPEN_AND_READ', url });
    });
  });

  document.querySelectorAll('.toggle-notes-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.key;
      const preview = document.getElementById('notes-' + key);
      if (!preview) return;
      const isOpen = preview.classList.toggle('open');
      btn.textContent = isOpen ? t('hideNotesBtn') : t('toggleNotesBtn');
    });
  });

  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const key = btn.dataset.key;
      await chrome.storage.local.remove(key);
      await loadEntries();
    });
  });
}

/* ── Export all notes ── */
function exportAllNotes() {
  const withNotes = allEntries.filter(e => (e.notes || []).length > 0);
  if (withNotes.length === 0) return;

  let md = `# ChunkReader - ${t('pageTitle')}\n\n`;
  md += `> ${new Date().toLocaleString()}\n\n`;

  md += `## ${t('exportTocTitle')}\n\n`;
  withNotes.forEach((item, i) => {
    const anchor = `article-${i + 1}`;
    md += `${i + 1}. [${item.title || item.url}](#${anchor})\n`;
  });
  md += '\n---\n\n';

  withNotes.forEach((item, i) => {
    const anchor = `article-${i + 1}`;
    md += `<a id="${anchor}"></a>\n\n`;
    md += buildNotesMarkdown(item) + '\n\n---\n\n';
  });

  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${t('exportFilename')}_${new Date().toISOString().slice(0, 10)}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ── Confirm dialog ── */
function showConfirm(msg) {
  return new Promise((resolve) => {
    const overlay = document.getElementById('confirmOverlay');
    document.getElementById('confirmMsg').textContent = msg;
    overlay.style.display = 'flex';
    const ok = document.getElementById('confirmOk');
    const cancel = document.getElementById('confirmCancel');
    const cleanup = () => { overlay.style.display = 'none'; ok.onclick = null; cancel.onclick = null; };
    ok.onclick = () => { cleanup(); resolve(true); };
    cancel.onclick = () => { cleanup(); resolve(false); };
  });
}

/* ── Init ── */
async function init() {
  const settings = await getSettings();
  currentLang = resolveLang(settings.lang);
  applyTheme(settings.theme);

  const langSelect = document.getElementById('langSelect');
  langSelect.value = settings.lang || 'auto';

  applyI18n();
  await loadEntries();

  /* Theme pills */
  document.querySelectorAll('.theme-pill').forEach(pill => {
    pill.addEventListener('click', async () => {
      applyTheme(pill.dataset.val);
      await saveSettings({ theme: pill.dataset.val });
    });
  });

  /* Language select */
  langSelect.addEventListener('change', async () => {
    await saveSettings({ lang: langSelect.value });
    currentLang = resolveLang(langSelect.value);
    applyI18n();
    renderCards();
  });

  /* Search */
  document.getElementById('searchBox').addEventListener('input', (e) => {
    currentSearch = e.target.value;
    renderCards();
  });

  /* Filter capsules */
  document.querySelectorAll('#filterCapsules .filter-capsule').forEach(cap => {
    cap.addEventListener('click', () => {
      document.querySelectorAll('#filterCapsules .filter-capsule').forEach(c => c.classList.remove('active'));
      cap.classList.add('active');
      currentFilter = cap.dataset.filter;
      renderCards();
    });
  });

  /* Export all */
  document.getElementById('exportAllBtn').addEventListener('click', exportAllNotes);

  /* Clear completed */
  document.getElementById('clearDoneBtn').addEventListener('click', async () => {
    const ok = await showConfirm(t('confirmClearDone'));
    if (!ok) return;
    const doneKeys = allEntries.filter(e => (e.currentIndex + 1) >= e.totalChunks).map(e => e.storageKey);
    if (doneKeys.length) {
      await chrome.storage.local.remove(doneKeys);
      await loadEntries();
    }
  });

  /* Clear all */
  document.getElementById('clearAllBtn').addEventListener('click', async () => {
    const ok = await showConfirm(t('confirmClearAll'));
    if (!ok) return;
    const allKeys = allEntries.map(e => e.storageKey);
    if (allKeys.length) {
      await chrome.storage.local.remove(allKeys);
      await loadEntries();
    }
  });

  /* Cross-tab sync */
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.cr_settings) {
      const s = changes.cr_settings.newValue || {};
      if (s.theme) applyTheme(s.theme);
      if (s.lang !== undefined) {
        currentLang = resolveLang(s.lang);
        document.getElementById('langSelect').value = s.lang || 'auto';
        applyI18n();
      }
    }
    /* Reload entries if any progress_* key changed */
    const hasProgress = Object.keys(changes).some(k => k.startsWith('progress_'));
    if (hasProgress) loadEntries();
  });
}

init();
