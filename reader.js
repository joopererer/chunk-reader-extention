(() => {
  const ROOT_ID = 'chunk-reader-root';
  const FOCUS_STYLE_ID = 'chunk-reader-focus-style';

  if (window.__chunkReaderCleanup) {
    window.__chunkReaderCleanup();
    return;
  }

  // ==================== 1. 主题与字体配置 ====================
  const THEMES = {
    obsidian: {
      bg: '#0e0e10', surface: '#18181b', topbar: '#141417', border: '#27272a',
      text: '#e4e4e7', muted: '#a1a1aa', accent: '#e11d48', accentText: '#ffffff', quoteBg: '#202024',
      focusTint: 'rgba(225, 29, 72, 0.07)', speakTint: 'rgba(225, 29, 72, 0.22)'
    },
    sepia: {
      bg: '#efe6d0', surface: '#f7f1e3', topbar: '#e6dcc3', border: '#d5c8aa',
      text: '#3b3224', muted: '#786a54', accent: '#b45309', accentText: '#ffffff', quoteBg: '#ede3cc',
      focusTint: 'rgba(180, 83, 9, 0.08)', speakTint: 'rgba(180, 83, 9, 0.20)'
    },
    paper: {
      bg: '#f4f5f7', surface: '#ffffff', topbar: '#ffffff', border: '#e2e4e9',
      text: '#1f2328', muted: '#656d76', accent: '#2563eb', accentText: '#ffffff', quoteBg: '#f6f8fa',
      focusTint: 'rgba(37, 99, 235, 0.065)', speakTint: 'rgba(37, 99, 235, 0.16)'
    },
    forest: {
      bg: '#0f1a16', surface: '#162620', topbar: '#12201b', border: '#243b32',
      text: '#dcebe4', muted: '#8ca89c', accent: '#10b981', accentText: '#062419', quoteBg: '#1c3029',
      focusTint: 'rgba(16, 185, 129, 0.09)', speakTint: 'rgba(16, 185, 129, 0.22)'
    }
  };

  const FONTS = {
    sans: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Segoe UI", sans-serif',
    serif: '"Songti SC", "Noto Serif CJK SC", Georgia, "Times New Roman", serif',
    mono: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace'
  };

  // ==================== 2b. 三语本地化词典 ====================
  const I18N = {
    zh_CN: {
      modeCard: '沉浸卡片', modeFocus: '原位聚焦',
      layoutPaged: '单块卡片', layoutScroll: '上下流式',
      chunkCounter: '第 {n} / {total} 块',
      speakBtn: '▶ 朗读', stopBtn: '⏹ 停止朗读',
      bookmarkOff: '☆ 摘录本块', bookmarkOn: '★ 已摘录',
      exportBtn: '导出笔记 ({n})', settingsBtn: '外观与朗读', closeBtn: '退出 (ESC)',
      colorScheme: '配色方案',
      themeObsidian: '暗夜黑', themeSepia: '暖纸黄', themePaper: '极简白', themeForest: '墨绿夜',
      bodyFont: '正文字体',
      fontSans: '现代无衬线', fontSerif: '书卷衬线', fontMono: '等宽字体',
      fontSizeLabel: '正文字号大小', fontSizeUnit: '{n} px',
      chunkSizeLabel: '单块字数粒度', chunkSizeUnit: '{n} 字',
      voiceLabel: '朗读音色（选择后可试听）', voiceDefault: '默认自动匹配音色',
      previewBtn: '🔊 试听',
      rateLabel: '朗读语速', rateUnit: '{n}x',
      autoNextLabel: '读完本块自动翻页连播',
      keyShortcutTitle: '自定义翻页按键', keyShortcutHint: '← / → 或 ↑ / ↓（默认启用）',
      keySpaceLabel: '空格键 (Space) 翻下一页', keyEnterLabel: '回车键 (Enter) 翻下一页',
      navHintBase: '快捷键 {keys} 切换 · R 朗读 · P 暂停 · [ ] 调速',
      prevBtn: '← 上一块', nextBtn: '下一块 →', nextBtnDone: '已读完 ✓',
      toastNoContent: '未能在当前页面提取到足够的正文段落。',
      toastExtUpdated: '扩展已更新，请按 F5 刷新网页以继续同步进度',
      toastExtCtxUpdated: '扩展上下文已更新，请刷新网页',
      toastBookmarkAdd: '已将当前块加入 Markdown 笔记',
      toastBookmarkRemove: '已取消摘录当前块',
      toastExportEmpty: '请先点击"☆ 摘录本块"收藏至少一段内容',
      toastExportDone: '已导出 {n} 条笔记（同步复制至剪贴板）',
      toastNoTTS: '当前浏览器不支持语音合成接口',
      toastNoVoice: '当前浏览器不支持语音合成',
      toastVoiceUnavailable: '该在线音色暂不可用，建议切换其他音色',
      toastVoiceFallback: '当前选定音色响应超时，已切换本地音色试听',
      toastReadDone: '本段朗读完成',
      toastNoText: '当前块没有可朗读的文本',
      toastRechunk: '已按 {n} 字重新聚合为 {total} 块',
      toastPreviewImg: '[插图] ', toastPreviewTable: '[表格] ', toastPreviewText: '正文片段',
      toastImageDesc: '此处有一张插图。', toastImageAlt: '插图：{alt}',
      toastCodeDesc: '此处有一段代码示例。', toastTableDesc: '此处有一个包含 {n} 行的表格。',
      toastInPlaceTable: '此处有一张数据表格。',
      scrollTagChunk: 'CHUNK #{n} / {total}', scrollTagClick: '点击聚焦此块',
      lbZoomOut: '缩小', lbZoomIn: '放大', lbZoomReset: '重置 1:1', lbClose: '关闭 (ESC)',
      langLabel: '界面语言 / Language',
      langAuto: '跟随系统 (Auto)', langZh: '简体中文', langEn: 'English', langFr: 'Français',
      tooltipCounter: '第 {n}/{total} 块',
      exportLinkLabel: '原文链接', exportProgressLabel: '阅读进度', exportTimeLabel: '导出时间',
      exportChunkTitle: '摘录（第 {n} 块）', exportFilenameSuffix: '_笔记',
      speedCapsuleLabel: '快捷倍速',
      voiceLocalTag: '[本地]',
      voiceCloudTag: '[需 Edge / 云端]',
      toastSpeedChanged: '语速：{n}x',
      pauseBtn: '⏸ 暂停', resumeBtn: '▶ 继续',
      navHintPause: 'P 暂停'
    },
    en: {
      modeCard: 'Immersive Card', modeFocus: 'In-Place Focus',
      layoutPaged: 'Single Card', layoutScroll: 'Scroll Flow',
      chunkCounter: 'Chunk {n} / {total}',
      speakBtn: '▶ Read', stopBtn: '⏹ Stop',
      bookmarkOff: '☆ Bookmark', bookmarkOn: '★ Bookmarked',
      exportBtn: 'Export Notes ({n})', settingsBtn: 'Appearance & TTS', closeBtn: 'Exit (ESC)',
      colorScheme: 'Color Scheme',
      themeObsidian: 'Obsidian', themeSepia: 'Sepia', themePaper: 'Paper', themeForest: 'Forest',
      bodyFont: 'Body Font',
      fontSans: 'Sans-Serif', fontSerif: 'Serif', fontMono: 'Monospace',
      fontSizeLabel: 'Font Size', fontSizeUnit: '{n} px',
      chunkSizeLabel: 'Chunk Size', chunkSizeUnit: '{n} chars',
      voiceLabel: 'TTS Voice (preview after select)', voiceDefault: 'Default System Voice',
      previewBtn: '🔊 Preview',
      rateLabel: 'Reading Speed', rateUnit: '{n}x',
      autoNextLabel: 'Auto-advance after chunk',
      keyShortcutTitle: 'Custom Page Keys', keyShortcutHint: '← / → or ↑ / ↓ (default)',
      keySpaceLabel: 'Space bar for next chunk', keyEnterLabel: 'Enter key for next chunk',
      navHintBase: 'Shortcuts {keys} · R read · P pause · [ ] speed',
      prevBtn: '← Prev', nextBtn: 'Next →', nextBtnDone: 'Done ✓',
      toastNoContent: 'Could not extract enough content from this page.',
      toastExtUpdated: 'Extension updated. Please press F5 to refresh and continue.',
      toastExtCtxUpdated: 'Extension context updated. Please refresh the page.',
      toastBookmarkAdd: 'Added current chunk to Markdown notes',
      toastBookmarkRemove: 'Removed bookmark for current chunk',
      toastExportEmpty: 'Please bookmark at least one chunk first',
      toastExportDone: 'Exported {n} notes (also copied to clipboard)',
      toastNoTTS: 'Speech synthesis is not supported in this browser',
      toastNoVoice: 'Speech synthesis is not supported',
      toastVoiceUnavailable: 'This voice is unavailable. Try another one.',
      toastVoiceFallback: 'Voice timed out, switched to local voice for preview',
      toastReadDone: 'Reading complete',
      toastNoText: 'No readable text in current chunk',
      toastRechunk: 'Re-chunked into {total} blocks at {n} chars each',
      toastPreviewImg: '[Image] ', toastPreviewTable: '[Table] ', toastPreviewText: 'Text snippet',
      toastImageDesc: 'There is an illustration here.', toastImageAlt: 'Image: {alt}',
      toastCodeDesc: 'There is a code example here.', toastTableDesc: 'There is a table with {n} rows here.',
      toastInPlaceTable: 'There is a data table here.',
      scrollTagChunk: 'CHUNK #{n} / {total}', scrollTagClick: 'Click to focus',
      lbZoomOut: 'Zoom Out', lbZoomIn: 'Zoom In', lbZoomReset: 'Reset 1:1', lbClose: 'Close (ESC)',
      langLabel: 'Language / 界面语言',
      langAuto: 'Follow System (Auto)', langZh: '简体中文', langEn: 'English', langFr: 'Français',
      tooltipCounter: '{n}/{total}',
      exportLinkLabel: 'Original Link', exportProgressLabel: 'Reading Progress', exportTimeLabel: 'Exported',
      exportChunkTitle: 'Excerpt (Chunk {n})', exportFilenameSuffix: '_notes',
      speedCapsuleLabel: 'Quick Speed',
      voiceLocalTag: '[Local]',
      voiceCloudTag: '[Edge / Cloud]',
      toastSpeedChanged: 'Speed: {n}x',
      pauseBtn: '⏸ Pause', resumeBtn: '▶ Resume',
      navHintPause: 'P pause'
    },
    fr: {
      modeCard: 'Carte Immersive', modeFocus: 'Focus sur place',
      layoutPaged: 'Carte unique', layoutScroll: 'Défilement',
      chunkCounter: 'Bloc {n} / {total}',
      speakBtn: '▶ Lire', stopBtn: '⏹ Arrêter',
      bookmarkOff: '☆ Signet', bookmarkOn: '★ Signalé',
      exportBtn: 'Exporter ({n})', settingsBtn: 'Apparence & TTS', closeBtn: 'Quitter (ESC)',
      colorScheme: 'Thème de couleur',
      themeObsidian: 'Obsidienne', themeSepia: 'Sépia', themePaper: 'Papier', themeForest: 'Forêt',
      bodyFont: 'Police du corps',
      fontSans: 'Sans-serif', fontSerif: 'Sérif', fontMono: 'Monospace',
      fontSizeLabel: 'Taille de police', fontSizeUnit: '{n} px',
      chunkSizeLabel: 'Taille des blocs', chunkSizeUnit: '{n} car.',
      voiceLabel: 'Voix TTS (aperçu après sélection)', voiceDefault: 'Voix système par défaut',
      previewBtn: '🔊 Aperçu',
      rateLabel: 'Vitesse de lecture', rateUnit: '{n}x',
      autoNextLabel: 'Avance auto. après bloc',
      keyShortcutTitle: 'Raccourcis de page', keyShortcutHint: '← / → ou ↑ / ↓ (par défaut)',
      keySpaceLabel: 'Barre espace pour bloc suivant', keyEnterLabel: 'Entrée pour bloc suivant',
      navHintBase: 'Raccourcis {keys} · R lire · P pause · [ ] vitesse',
      prevBtn: '← Préc.', nextBtn: 'Suiv. →', nextBtnDone: 'Terminé ✓',
      toastNoContent: 'Impossible d\'extraire assez de contenu de cette page.',
      toastExtUpdated: 'Extension mise à jour. Veuillez rafraîchir avec F5.',
      toastExtCtxUpdated: 'Contexte d\'extension mis à jour. Veuillez rafraîchir la page.',
      toastBookmarkAdd: 'Bloc actuel ajouté aux notes Markdown',
      toastBookmarkRemove: 'Signet du bloc actuel supprimé',
      toastExportEmpty: 'Veuillez d\'abord signaler au moins un bloc',
      toastExportDone: '{n} notes exportées (aussi copiées dans le presse-papiers)',
      toastNoTTS: 'La synthèse vocale n\'est pas prise en charge',
      toastNoVoice: 'La synthèse vocale n\'est pas prise en charge',
      toastVoiceUnavailable: 'Cette voix est indisponible. Essayez une autre.',
      toastVoiceFallback: 'Délai d\'attente dépassé, voix locale utilisée pour l\'aperçu',
      toastReadDone: 'Lecture terminée',
      toastNoText: 'Aucun texte lisible dans ce bloc',
      toastRechunk: 'Redécoupé en {total} blocs de {n} car. chacun',
      toastPreviewImg: '[Image] ', toastPreviewTable: '[Tableau] ', toastPreviewText: 'Extrait de texte',
      toastImageDesc: 'Il y a une illustration ici.', toastImageAlt: 'Image : {alt}',
      toastCodeDesc: 'Il y a un exemple de code ici.', toastTableDesc: 'Il y a un tableau de {n} lignes ici.',
      toastInPlaceTable: 'Il y a un tableau de données ici.',
      scrollTagChunk: 'BLOC #{n} / {total}', scrollTagClick: 'Cliquez pour focaliser',
      lbZoomOut: 'Réduire', lbZoomIn: 'Agrandir', lbZoomReset: 'Reset 1:1', lbClose: 'Fermer (ESC)',
      langLabel: 'Langue / Language',
      langAuto: 'Système (Auto)', langZh: '简体中文', langEn: 'English', langFr: 'Français',
      tooltipCounter: '{n}/{total}',
      exportLinkLabel: 'Lien original', exportProgressLabel: 'Progression', exportTimeLabel: 'Exporté',
      exportChunkTitle: 'Extrait (Bloc {n})', exportFilenameSuffix: '_notes',
      speedCapsuleLabel: 'Vitesse rapide',
      voiceLocalTag: '[Local]',
      voiceCloudTag: '[Edge / Cloud]',
      toastSpeedChanged: 'Vitesse : {n}x',
      pauseBtn: '⏸ Pause', resumeBtn: '▶ Reprendre',
      navHintPause: 'P pause'
    }
  };

  function resolveLang(langSetting) {
    if (langSetting && langSetting !== 'auto') return langSetting;
    const raw = (chrome.i18n?.getUILanguage?.() || navigator.language || 'en').toLowerCase();
    if (raw.startsWith('zh')) return 'zh_CN';
    if (raw.startsWith('fr')) return 'fr';
    return 'en';
  }

  let currentLang = 'zh_CN';

  function t(key, vars) {
    const dict = I18N[currentLang] || I18N.zh_CN;
    let str = dict[key] || I18N.zh_CN[key] || key;
    if (vars) {
      Object.keys(vars).forEach(k => { str = str.replace(`{${k}}`, vars[k]); });
    }
    return str;
  }

  function applyI18n() {
    // Topbar buttons
    shadow.querySelectorAll('#modeSwitch .pill-btn').forEach(btn => {
      btn.textContent = btn.dataset.mode === 'card' ? t('modeCard') : t('modeFocus');
    });
    shadow.querySelectorAll('#layoutSwitch .pill-btn').forEach(btn => {
      btn.textContent = btn.dataset.layout === 'paged' ? t('layoutPaged') : t('layoutScroll');
    });

    // Right controls
    $('speakBtn').textContent = ttsState.isSpeaking ? t('stopBtn') : t('speakBtn');
    const isBookmarked = savedNotes.some(n => n.chunkIndex === currentIndex);
    $('bookmarkBtn').textContent = isBookmarked ? t('bookmarkOn') : t('bookmarkOff');
    $('exportBtn').textContent = t('exportBtn', { n: savedNotes.length });
    $('settingsBtn').textContent = t('settingsBtn');
    $('closeBtn').textContent = t('closeBtn');

    // Settings popover labels
    const popRows = popoverEl.querySelectorAll('.pop-row');
    // Row 0: language label
    if (popRows[0]) popRows[0].querySelector('.pop-label span').textContent = t('langLabel');
    // Row 1: color scheme label
    if (popRows[1]) popRows[1].querySelector('.pop-label span').textContent = t('colorScheme');
    // Theme dots
    const themeNames = { obsidian: 'themeObsidian', sepia: 'themeSepia', paper: 'themePaper', forest: 'themeForest' };
    shadow.querySelectorAll('#themeDots .t-dot').forEach(el => {
      el.textContent = t(themeNames[el.dataset.theme]);
    });
    // Row 2: font label
    if (popRows[2]) popRows[2].querySelector('.pop-label span').textContent = t('bodyFont');
    shadow.querySelectorAll('#fontSwitch .pill-btn').forEach(btn => {
      const map = { sans: 'fontSans', serif: 'fontSerif', mono: 'fontMono' };
      btn.textContent = t(map[btn.dataset.font]);
    });
    // Row 3: font size
    if (popRows[3]) {
      const labelSpan = popRows[3].querySelector('.pop-label > span:first-child');
      if (labelSpan) labelSpan.textContent = t('fontSizeLabel');
    }
    $('popFontSizeVal').textContent = t('fontSizeUnit', { n: settings.fontSize });
    // Row 4: chunk size
    if (popRows[4]) {
      const labelSpan = popRows[4].querySelector('.pop-label > span:first-child');
      if (labelSpan) labelSpan.textContent = t('chunkSizeLabel');
    }
    $('popChunkSizeVal').textContent = t('chunkSizeUnit', { n: settings.chunkSize });
    // Row 5: voice
    if (popRows[5]) popRows[5].querySelector('.pop-label span').textContent = t('voiceLabel');
    $('voiceSelect').querySelector('option[value=""]').textContent = t('voiceDefault');
    $('previewVoiceBtn').textContent = t('previewBtn');
    // Row 6: rate
    if (popRows[6]) {
      const labelSpan = popRows[6].querySelector('.pop-label > span:first-child');
      if (labelSpan) labelSpan.textContent = t('rateLabel');
    }
    $('popRateVal').textContent = t('rateUnit', { n: settings.ttsRate.toFixed(1) });
    // Row 7: auto next
    if (popRows[7]) popRows[7].querySelector('span:first-child').textContent = t('autoNextLabel');
    // Row 8: key shortcuts
    if (popRows[8]) {
      popRows[8].querySelector('.pop-label span').textContent = t('keyShortcutTitle');
      const hintDiv = popRows[8].querySelector('div[style]');
      if (hintDiv) hintDiv.textContent = t('keyShortcutHint');
      const labels = popRows[8].querySelectorAll('label > span:first-child');
      if (labels[0]) labels[0].textContent = t('keySpaceLabel');
      if (labels[1]) labels[1].textContent = t('keyEnterLabel');
    }

    // Bottom bar
    $('prevBtn').textContent = t('prevBtn');
    const total = chunks.length;
    $('nextBtn').textContent = currentIndex === total - 1 ? t('nextBtnDone') : t('nextBtn');
    updateNavHint();

    // Scroll card tags
    stageScrollEl.querySelectorAll('.scroll-card').forEach((card, idx) => {
      const tag = card.querySelector('.scroll-card-tag');
      if (tag) {
        tag.children[0].textContent = t('scrollTagChunk', { n: idx + 1, total: chunks.length });
        tag.children[1].textContent = t('scrollTagClick');
      }
    });

    // Lightbox button titles
    $('lbZoomOut').title = t('lbZoomOut');
    $('lbZoomIn').title = t('lbZoomIn');
    $('lbZoomReset').title = t('lbZoomReset');
    $('lbClose').title = t('lbClose');

    // Language select
    const langSelect = $('popLangSelect');
    if (langSelect) {
      langSelect.value = settings.lang || 'auto';
    }
  }

  // ==================== 2. 正文定位与图文/表格智能分块 ====================
  function findMainContainer() {
    const selectors = [
      'article', 'main', '[role="main"]',
      '.post-content', '.article-content', '.entry-content', '.markdown-body', '#content'
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && el.innerText.trim().length > 260) return el;
    }
    let bestEl = document.body;
    let maxScore = 0;
    document.querySelectorAll('div, section').forEach(el => {
      const pLen = Array.from(el.querySelectorAll(':scope > p'))
        .reduce((sum, p) => sum + p.innerText.trim().length, 0);
      if (pLen > maxScore) {
        maxScore = pLen;
        bestEl = el;
      }
    });
    return bestEl;
  }

  function isMeaningfulImage(img) {
    const w = img.naturalWidth || img.width || parseInt(img.getAttribute('width') || '0', 10);
    const h = img.naturalHeight || img.height || parseInt(img.getAttribute('height') || '0', 10);
    if ((w > 0 && w < 80) || (h > 0 && h < 60)) return false;
    return Boolean(img.currentSrc || img.src);
  }

  function extractBlocks(container) {
    return Array.from(
      container.querySelectorAll('h1, h2, h3, h4, p, li, blockquote, pre, table, figure, img')
    ).filter(el => {
      if (el.offsetParent === null) return false;
      if (el.closest('nav, header, footer, aside, .comment, .comments, #chunk-reader-root')) return false;
      if (el.tagName === 'P' && el.closest('li, blockquote, table, figure')) return false;
      if (el.tagName === 'IMG' && el.closest('figure, table')) return false;
      if (el.tagName === 'LI' && el.querySelector('ul, ol')) {
        const clone = el.cloneNode(true);
        clone.querySelectorAll('ul, ol').forEach(sub => sub.remove());
        return clone.innerText.trim().length > 0;
      }
      if (el.tagName === 'IMG') return isMeaningfulImage(el);
      if (el.tagName === 'FIGURE') {
        const img = el.querySelector('img');
        return img ? isMeaningfulImage(img) : el.innerText.trim().length > 0;
      }
      if (el.tagName === 'TABLE') {
        return el.querySelectorAll('tr').length > 0;
      }
      return el.innerText.trim().length > 0;
    });
  }

  function getNodeReadingWeight(node) {
    const tag = node.tagName;
    if (tag === 'IMG') return 180;
    if (tag === 'FIGURE') {
      const captionLen = node.querySelector('figcaption')?.innerText.trim().length || 0;
      return 180 + captionLen;
    }
    if (tag === 'TABLE') {
      const textLen = node.innerText.trim().length;
      const rowCount = node.querySelectorAll('tr').length;
      return Math.max(120, textLen + rowCount * 25);
    }
    return node.innerText.trim().length;
  }

  function buildChunks(blocks, targetChars) {
    const chunks = [];
    let currentNodes = [];
    let currentLength = 0;

    for (const node of blocks) {
      const weight = getNodeReadingWeight(node);
      const isHeading = /^H[1-4]$/.test(node.tagName);

      if (isHeading && currentLength >= targetChars * 0.7) {
        chunks.push(currentNodes);
        currentNodes = [];
        currentLength = 0;
      }

      currentNodes.push(node);
      currentLength += weight;

      if (currentLength >= targetChars && !isHeading) {
        chunks.push(currentNodes);
        currentNodes = [];
        currentLength = 0;
      }
    }

    if (currentNodes.length > 0) {
      if (chunks.length > 0 && currentLength < targetChars * 0.35) {
        chunks[chunks.length - 1].push(...currentNodes);
      } else {
        chunks.push(currentNodes);
      }
    }
    return chunks;
  }

  function getChunkPreviewTitle(nodes) {
    if (!nodes || nodes.length === 0) return '';
    const heading = nodes.find(n => /^H[1-4]$/.test(n.tagName));
    if (heading) {
      const t = heading.innerText.trim().replace(/\s+/g, ' ');
      return t.length > 26 ? t.slice(0, 26) + '...' : t;
    }
    const first = nodes[0];
    if (first.tagName === 'IMG' || first.tagName === 'FIGURE') {
      return `${t('toastPreviewImg')}${first.alt || first.innerText.trim() || ''}`.slice(0, 26);
    }
    if (first.tagName === 'TABLE') {
      return `${t('toastPreviewTable')}${first.innerText.trim().replace(/\s+/g, ' ').slice(0, 22)}...`;
    }
    const raw = first.innerText.trim().replace(/\s+/g, ' ');
    return raw.length > 26 ? raw.slice(0, 26) + '...' : raw;
  }

  function serializeChunkHTML(nodes) {
    return nodes.map(node => {
      const clone = node.cloneNode(true);
      clone.removeAttribute('style');
      clone.removeAttribute('class');

      const origImgs = node.tagName === 'IMG' ? [node] : Array.from(node.querySelectorAll('img'));
      const cloneImgs = clone.tagName === 'IMG' ? [clone] : Array.from(clone.querySelectorAll('img'));
      cloneImgs.forEach((cImg, i) => {
        const realSrc = origImgs[i]?.currentSrc || origImgs[i]?.src;
        if (realSrc) cImg.setAttribute('src', realSrc);
        cImg.removeAttribute('style');
        cImg.removeAttribute('class');
        cImg.removeAttribute('width');
        cImg.removeAttribute('height');
      });

      if (clone.tagName === 'TABLE' || clone.querySelector('table')) {
        clone.querySelectorAll('*').forEach(el => {
          el.removeAttribute('style');
          el.removeAttribute('class');
        });
      }
      return clone.outerHTML;
    }).join('');
  }

  function serializeChunkMarkdown(nodes) {
    return nodes.map(node => {
      const tag = node.tagName;
      const text = node.innerText.trim();
      if (tag === 'H1') return `# ${text}`;
      if (tag === 'H2') return `## ${text}`;
      if (tag === 'H3') return `### ${text}`;
      if (tag === 'H4') return `#### ${text}`;
      if (tag === 'BLOCKQUOTE') return `> ${text.replace(/\n/g, '\n> ')}`;
      if (tag === 'PRE') return `\`\`\`\n${text}\n\`\`\``;
      if (tag === 'LI') return `- ${text}`;
      if (tag === 'IMG') return `![${node.alt || 'image'}](${node.currentSrc || node.src})`;
      if (tag === 'FIGURE') {
        const img = node.querySelector('img');
        const cap = node.querySelector('figcaption')?.innerText.trim() || img?.alt || 'image';
        return img ? `![${cap}](${img.currentSrc || img.src})` : text;
      }
      if (tag === 'TABLE') {
        const rows = Array.from(node.querySelectorAll('tr')).map(tr =>
          Array.from(tr.querySelectorAll('th, td')).map(cell => cell.innerText.trim().replace(/\s+/g, ' '))
        );
        if (rows.length === 0) return text;
        const header = `| ${rows[0].join(' | ')} |`;
        const divider = `| ${rows[0].map(() => '---').join(' | ')} |`;
        const body = rows.slice(1).map(r => `| ${r.join(' | ')} |`).join('\n');
        return [header, divider, body].filter(Boolean).join('\n');
      }
      return text;
    }).join('\n\n');
  }

  const mainContainer = findMainContainer();
  const rawBlocks = extractBlocks(mainContainer);
  if (rawBlocks.length === 0) {
    alert(t('toastNoContent'));
    return;
  }

  // ==================== 3. 状态管理 ====================
  const pageKey = 'progress_' + location.origin + location.pathname;
  const pageTitle = document.title;

  let settings = {
    mode: 'card',
    cardLayout: 'paged', // 'paged' (渐入渐出卡片) | 'scroll' (上下流式)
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

  let chunks = [];
  let currentIndex = 0;
  let savedNotes = [];
  let fadeTimer = null;

  window.__crActiveUtterance = null;

  const ttsState = {
    isSpeaking: false,
    isPaused: false,
    sentences: [],
    sentenceIndex: 0,
    keepAliveTimer: null,
    sessionToken: 0
  };

  // ==================== 4. 原位聚焦模式样式 ====================
  const focusStyleEl = document.createElement('style');
  focusStyleEl.id = FOCUS_STYLE_ID;
  focusStyleEl.textContent = `
    body.cr-focus-active [data-cr-chunk] {
      transition: opacity 0.25s ease, filter 0.25s ease, background-color 0.25s ease;
      cursor: pointer;
    }
    body.cr-focus-active [data-cr-state="dim"] {
      opacity: 0.22 !important;
      filter: grayscale(45%);
    }
    body.cr-focus-active [data-cr-state="dim"]:hover {
      opacity: 0.62 !important;
    }
    body.cr-focus-active [data-cr-state="active"] {
      opacity: 1 !important;
      background-color: var(--cr-focus-tint, rgba(225, 29, 72, 0.06)) !important;
      box-shadow: -4px 0 0 0 var(--cr-focus-accent, #e11d48);
      padding-left: 14px !important;
      padding-right: 10px !important;
    }
    body.cr-focus-active [data-cr-pos="first"] {
      border-top-left-radius: 6px;
      border-top-right-radius: 6px;
      padding-top: 6px !important;
    }
    body.cr-focus-active [data-cr-pos="last"] {
      border-bottom-left-radius: 6px;
      border-bottom-right-radius: 6px;
      padding-bottom: 6px !important;
    }
    body.cr-focus-active [data-cr-pos="single"] {
      border-radius: 6px;
      padding-top: 6px !important;
      padding-bottom: 6px !important;
    }
    .cr-tts-active-block {
      outline: 2px solid var(--cr-focus-accent, #e11d48) !important;
      outline-offset: 3px;
      border-radius: 4px;
    }
  `;
  document.head.appendChild(focusStyleEl);

  // ==================== 5. Shadow DOM UI ====================
  const host = document.createElement('div');
  host.id = ROOT_ID;
  document.body.appendChild(host);
  const shadow = host.attachShadow({ mode: 'open' });

  shadow.innerHTML = `
    <style>
      :host {
        --bg: #0e0e10;
        --surface: #18181b;
        --topbar: #141417;
        --border: #27272a;
        --text: #e4e4e7;
        --muted: #a1a1aa;
        --accent: #e11d48;
        --accent-text: #ffffff;
        --quote-bg: #202024;
        --speak-tint: rgba(225, 29, 72, 0.22);
        --font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
        --font-size: 18px;
        --topbar-h: 56px;
      }
      * { box-sizing: border-box; }

      .card-backdrop {
        position: fixed;
        inset: 0;
        background: var(--bg);
        color: var(--text);
        z-index: 2147483646;
        display: flex;
        flex-direction: column;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
        transition: background 0.25s ease, color 0.25s ease;
      }
      .card-backdrop.hidden { display: none; }

      .topbar {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        min-height: 56px;
        height: auto;
        padding: 8px 18px;
        background: var(--topbar);
        border-bottom: 1px solid var(--border);
        color: var(--text);
        z-index: 2147483647;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px 12px;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
        box-shadow: 0 4px 20px rgba(0,0,0,0.18);
      }

      .left-controls {
        display: flex;
        align-items: center;
        gap: 7px;
        flex-shrink: 0;
        order: 1;
      }
      .right-controls {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        justify-content: flex-end;
        flex-shrink: 0;
        order: 3;
      }

      .pill-switch {
        display: inline-flex;
        background: var(--bg);
        border: 1px solid var(--border);
        border-radius: 8px;
        padding: 2px;
      }
      .pill-btn {
        background: transparent;
        border: none;
        color: var(--muted);
        font-size: 12px;
        padding: 5px 9px;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.15s;
        white-space: nowrap;
      }
      .pill-btn.active {
        background: var(--accent);
        color: var(--accent-text);
        font-weight: 600;
      }

      .progress-center {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        color: var(--muted);
        user-select: none;
        order: 2;
        flex: 1 1 220px;
        min-width: 170px;
        justify-content: center;
      }
      .scrubber-wrap {
        position: relative;
        flex: 1;
        min-width: 90px;
        max-width: 240px;
        height: 24px;
        display: flex;
        align-items: center;
        cursor: pointer;
      }
      .progress-track {
        position: relative;
        width: 100%;
        height: 6px;
        background: var(--border);
        border-radius: 99px;
      }
      .progress-fill {
        height: 100%;
        background: var(--accent);
        border-radius: 99px;
        pointer-events: none;
      }
      .progress-nodes {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      .p-node {
        position: absolute;
        top: 50%;
        width: 4px;
        height: 4px;
        border-radius: 50%;
        background: rgba(255,255,255,0.28);
        transform: translate(-50%, -50%);
      }
      .scrubber-thumb {
        position: absolute;
        top: 50%;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: var(--accent);
        border: 2px solid #ffffff;
        box-shadow: 0 2px 6px rgba(0,0,0,0.4);
        transform: translate(-50%, -50%);
        transition: transform 0.1s ease;
        pointer-events: none;
      }
      .scrubber-wrap:hover .scrubber-thumb,
      .scrubber-wrap.dragging .scrubber-thumb {
        transform: translate(-50%, -50%) scale(1.25);
      }

      .scrubber-tooltip {
        position: absolute;
        top: 32px;
        left: 50%;
        transform: translateX(-50%);
        background: var(--surface);
        color: var(--text);
        border: 1px solid var(--accent);
        border-radius: 8px;
        padding: 6px 10px;
        font-size: 11px;
        white-space: nowrap;
        box-shadow: 0 8px 24px rgba(0,0,0,0.35);
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.12s ease;
        z-index: 2147483647;
      }
      .scrubber-tooltip.visible { opacity: 1; }
      .tt-step { color: var(--accent); font-weight: 700; margin-right: 6px; }

      .icon-btn {
        background: var(--surface);
        border: 1px solid var(--border);
        color: var(--text);
        padding: 6px 10px;
        border-radius: 7px;
        font-size: 12px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        transition: all 0.15s;
        white-space: nowrap;
      }
      .icon-btn:hover { border-color: var(--accent); }
      .icon-btn.bookmarked, .icon-btn.speaking {
        background: rgba(225, 29, 72, 0.15);
        border-color: var(--accent);
        color: var(--accent);
        font-weight: 600;
      }

      .settings-popover {
        position: fixed;
        top: calc(var(--topbar-h) + 8px);
        right: 20px;
        width: 330px;
        max-height: calc(100vh - 80px);
        overflow-y: auto;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 16px;
        color: var(--text);
        z-index: 2147483647;
        box-shadow: 0 16px 40px rgba(0,0,0,0.35);
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
        display: none;
      }
      .settings-popover.open { display: block; }
      .pop-row { margin-bottom: 13px; }
      .pop-row:last-child { margin-bottom: 0; }
      .pop-divider {
        height: 1px;
        background: var(--border);
        margin: 12px 0;
      }
      .pop-label {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 12px;
        color: var(--muted);
        margin-bottom: 6px;
        gap: 8px;
      }
      .pop-label > span:first-child {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .pop-label > span:last-child {
        flex-shrink: 0;
        white-space: nowrap;
        margin-left: 8px;
        text-align: right;
      }
      #fontSwitch .pill-btn {
        flex: 1 1 0;
        min-width: 0;
        padding: 6px 4px;
        font-size: 12px;
        text-align: center;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .theme-dots {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 6px;
      }
      .t-dot {
        padding: 6px 4px;
        border-radius: 6px;
        font-size: 11px;
        text-align: center;
        cursor: pointer;
        border: 2px solid transparent;
      }
      .t-dot.active { border-color: var(--accent); font-weight: 600; }

      .voice-row {
        display: flex;
        gap: 6px;
        align-items: center;
      }
      .voice-select {
        flex: 1;
        min-width: 0;
        padding: 6px 8px;
        border-radius: 6px;
        background: var(--bg);
        color: var(--text);
        border: 1px solid var(--border);
        font-size: 12px;
        outline: none;
      }
      .voice-select:focus { border-color: var(--accent); }

      /* ==================== 居中卡片阅读舞台 ==================== */
      .stage-paged {
        flex: 1;
        margin-top: var(--topbar-h);
        margin-bottom: 64px;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        overflow: hidden;
      }
      .stage-paged.hidden { display: none; }

      .card {
        width: 100%;
        max-width: 720px;
        max-height: calc(100vh - var(--topbar-h) - 96px);
        overflow-y: auto;
        background-color: var(--surface);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 36px 44px;
        box-shadow: 0 20px 48px rgba(0,0,0,0.22);
        font-family: var(--font-family);
        font-size: var(--font-size);
        line-height: 1.85;
        color: var(--text);
        transition: opacity 0.16s ease, transform 0.16s ease;
      }
      .card.fade-out {
        opacity: 0;
        transform: translateY(6px);
      }

      /* 上下流式滚动模式 */
      .stage-scroll {
        flex: 1;
        margin-top: var(--topbar-h);
        overflow-y: auto;
        scroll-behavior: smooth;
        padding: 40px 20px 120px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 24px;
      }
      .stage-scroll.hidden { display: none; }

      .scroll-card {
        width: 100%;
        max-width: 720px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 34px 44px;
        font-family: var(--font-family);
        font-size: var(--font-size);
        line-height: 1.85;
        color: var(--text);
        opacity: 0.45;
        transform: scale(0.99);
        transition: opacity 0.28s ease, transform 0.28s ease, border-color 0.28s ease;
        cursor: pointer;
      }
      .scroll-card.active {
        opacity: 1;
        transform: scale(1);
        border-color: var(--accent);
        box-shadow: 0 12px 36px rgba(0,0,0,0.22);
      }
      .scroll-card-tag {
        font-size: 11px;
        color: var(--muted);
        margin-bottom: 12px;
        display: flex;
        justify-content: space-between;
      }

      /* 语音朗读逐句高亮 */
      .cr-sent {
        border-radius: 4px;
        padding: 1px 2px;
        transition: background-color 0.2s ease;
      }
      .cr-sent:hover { background-color: rgba(255, 255, 255, 0.06); }
      .cr-sent.speaking-now {
        background-color: var(--speak-tint);
        box-shadow: 0 2px 0 0 var(--accent);
      }

      /* 正文与图文排版 */
      .card h1, .card h2, .card h3, .card h4,
      .scroll-card h1, .scroll-card h2, .scroll-card h3, .scroll-card h4 {
        margin-top: 0;
        line-height: 1.38;
        border-left: 4px solid var(--accent);
        padding-left: 12px;
      }
      .card p, .scroll-card p { margin: 0 0 1.15em; }
      .card p:last-child, .scroll-card p:last-child { margin-bottom: 0; }
      .card blockquote, .scroll-card blockquote {
        margin: 1em 0;
        padding: 10px 16px;
        background: var(--quote-bg);
        border-left: 3px solid var(--accent);
        border-radius: 0 6px 6px 0;
      }
      .card pre, .scroll-card pre {
        background: rgba(0,0,0,0.35);
        padding: 14px;
        border-radius: 8px;
        overflow-x: auto;
        font-size: 0.85em;
      }
      .card img, .scroll-card img {
        display: block;
        max-width: 100%;
        height: auto;
        margin: 1.1em auto;
        border-radius: 8px;
        border: 1px solid var(--border);
        cursor: zoom-in;
        transition: transform 0.2s ease;
      }
      .card img:hover, .scroll-card img:hover {
        transform: scale(1.01);
      }
      .card figure, .scroll-card figure {
        margin: 1.1em 0;
        text-align: center;
      }
      .card figcaption, .scroll-card figcaption {
        font-size: 0.85em;
        color: var(--muted);
        margin-top: 6px;
      }
      .card table, .scroll-card table {
        width: 100%;
        border-collapse: collapse;
        margin: 1.1em 0;
        font-size: 0.9em;
        display: block;
        overflow-x: auto;
      }
      .card th, .card td, .scroll-card th, .scroll-card td {
        border: 1px solid var(--border);
        padding: 8px 12px;
        text-align: left;
      }
      .card th, .scroll-card th {
        background: var(--quote-bg);
        font-weight: 600;
      }

      .bottom-bar {
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        height: 64px;
        background: var(--topbar);
        border-top: 1px solid var(--border);
        z-index: 2147483647;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 18px;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
      }
      .bottom-bar.hidden { display: none; }

      .nav-btn {
        padding: 9px 22px;
        border-radius: 8px;
        border: 1px solid var(--border);
        background: var(--surface);
        color: var(--text);
        font-size: 13px;
        cursor: pointer;
        transition: all 0.15s;
      }
      .nav-btn:hover:not(:disabled) { border-color: var(--accent); }
      .nav-btn.primary {
        background: var(--accent);
        border-color: var(--accent);
        color: var(--accent-text);
        font-weight: 600;
      }
      .nav-btn:disabled { opacity: 0.35; cursor: not-allowed; }

      .toast {
        position: fixed;
        bottom: 80px;
        left: 50%;
        transform: translateX(-50%);
        background: #18181b;
        color: #fff;
        border: 1px solid #3f3f46;
        padding: 8px 16px;
        border-radius: 99px;
        font-size: 12px;
        z-index: 2147483647;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.2s;
      }
      .toast.show { opacity: 1; }

      /* ==================== 三阶段响应式断点 ==================== */
      /* 阶段一：宽屏单行（≥1061px）—— 默认样式即可 */

      /* 阶段二：中等宽度两行（681px – 1060px） */
      @media (max-width: 1060px) and (min-width: 681px) {
        .right-controls {
          width: 100%;
          justify-content: flex-end;
          padding-top: 6px;
          border-top: 1px solid var(--border);
        }
      }

      /* 阶段三：窄屏三行（≤680px） */
      @media (max-width: 680px) {
        .left-controls {
          width: 100%;
          justify-content: center;
        }
        .progress-center {
          width: 100%;
          flex: none;
          padding-top: 6px;
          border-top: 1px solid var(--border);
        }
        .scrubber-wrap {
          max-width: none;
          flex: 1;
        }
        .right-controls {
          width: 100%;
          justify-content: center;
          padding-top: 6px;
          border-top: 1px solid var(--border);
        }
      }

      /* ==================== 灯箱 Lightbox ==================== */
      #crLightbox {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        background: rgba(0, 0, 0, 0.88);
        backdrop-filter: blur(6px);
        align-items: center;
        justify-content: center;
        user-select: none;
        flex-direction: column;
      }
      #crLightbox.open {
        display: flex;
      }
      .lb-img-wrap {
        display: flex;
        align-items: center;
        justify-content: center;
        flex: 1;
        width: 100%;
        overflow: hidden;
        position: relative;
      }
      .lb-img-wrap img {
        max-width: 90vw;
        max-height: 80vh;
        object-fit: contain;
        cursor: grab;
        transition: none;
        transform-origin: center center;
        border-radius: 4px;
      }
      .lb-img-wrap img.dragging {
        cursor: grabbing;
      }
      .lb-toolbar {
        position: absolute;
        bottom: 28px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        align-items: center;
        gap: 6px;
        background: rgba(30, 30, 34, 0.82);
        border: 1px solid rgba(255,255,255,0.12);
        border-radius: 10px;
        padding: 6px 12px;
        backdrop-filter: blur(8px);
        z-index: 1;
      }
      .lb-btn {
        background: transparent;
        border: 1px solid rgba(255,255,255,0.15);
        color: #e4e4e7;
        padding: 5px 10px;
        border-radius: 6px;
        font-size: 13px;
        cursor: pointer;
        transition: all 0.15s;
        white-space: nowrap;
      }
      .lb-btn:hover {
        background: rgba(255,255,255,0.1);
        border-color: rgba(255,255,255,0.3);
      }
      .lb-zoom-pct {
        color: #a1a1aa;
        font-size: 12px;
        min-width: 42px;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }
      .lb-caption {
        position: absolute;
        bottom: 80px;
        left: 50%;
        transform: translateX(-50%);
        color: rgba(255,255,255,0.7);
        font-size: 13px;
        max-width: 70vw;
        text-align: center;
        pointer-events: none;
      }

      /* ==================== 快捷倍速胶囊 ==================== */
      .speed-capsules {
        display: flex;
        gap: 5px;
        margin-top: 6px;
      }
      .speed-capsule {
        padding: 3px 8px;
        border-radius: 12px;
        border: 1px solid var(--border);
        background: var(--bg);
        color: var(--muted);
        font-size: 11px;
        cursor: pointer;
        transition: all 0.15s;
      }
      .speed-capsule:hover { border-color: var(--accent); color: var(--text); }
      .speed-capsule.active {
        background: var(--accent);
        color: var(--accent-text);
        border-color: var(--accent);
        font-weight: 600;
      }
    </style>

    <div class="topbar">
      <div class="left-controls">
        <div class="pill-switch" id="modeSwitch">
          <button class="pill-btn" data-mode="card">沉浸卡片</button>
          <button class="pill-btn" data-mode="focus">原位聚焦</button>
        </div>
        <div class="pill-switch" id="layoutSwitch">
          <button class="pill-btn" data-layout="paged">单块卡片</button>
          <button class="pill-btn" data-layout="scroll">上下流式</button>
        </div>
      </div>

      <div class="progress-center">
        <span id="counterText">1 / 1</span>
        <div class="scrubber-wrap" id="scrubberWrap">
          <div class="progress-track">
            <div class="progress-fill" id="progressFill"></div>
            <div class="progress-nodes" id="progressNodes"></div>
          </div>
          <div class="scrubber-thumb" id="scrubberThumb"></div>
          <div class="scrubber-tooltip" id="scrubberTooltip">
            <span class="tt-step" id="ttStep">#1</span>
            <span id="ttTitle">标题预览</span>
          </div>
        </div>
        <span id="percentText">0%</span>
      </div>

      <div class="right-controls">
        <button class="icon-btn" id="speakBtn" title="快捷键 R 朗读/停止">▶ 朗读</button>
        <button class="icon-btn" id="bookmarkBtn" title="快捷键 B">☆ 摘录本块</button>
        <button class="icon-btn" id="exportBtn">导出笔记 (0)</button>
        <button class="icon-btn" id="settingsBtn">外观与朗读</button>
        <button class="icon-btn" id="closeBtn">退出 (ESC)</button>
      </div>
    </div>

    <div class="settings-popover" id="settingsPopover">
      <div class="pop-row">
        <div class="pop-label"><span>界面语言 / Language</span></div>
        <select id="popLangSelect" class="voice-select" style="width:100%;">
          <option value="auto">跟随系统 (Auto)</option>
          <option value="zh_CN">简体中文</option>
          <option value="en">English</option>
          <option value="fr">Français</option>
        </select>
      </div>

      <div class="pop-divider"></div>

      <div class="pop-row">
        <div class="pop-label"><span>配色方案</span></div>
        <div class="theme-dots" id="themeDots">
          <div class="t-dot" data-theme="obsidian" style="background:#141416;color:#e4e4e7;">暗夜黑</div>
          <div class="t-dot" data-theme="sepia" style="background:#f4ecd8;color:#3d3527;">暖纸黄</div>
          <div class="t-dot" data-theme="paper" style="background:#ffffff;color:#1f2328;">极简白</div>
          <div class="t-dot" data-theme="forest" style="background:#13211c;color:#d6e5de;">墨绿夜</div>
        </div>
      </div>

      <div class="pop-row">
        <div class="pop-label"><span>正文字体</span></div>
        <div class="pill-switch" style="width:100%;display:grid;grid-template-columns:1fr 1fr 1fr;" id="fontSwitch">
          <button class="pill-btn" data-font="sans">现代无衬线</button>
          <button class="pill-btn" data-font="serif">书卷衬线</button>
          <button class="pill-btn" data-font="mono">等宽字体</button>
        </div>
      </div>

      <div class="pop-row">
        <div class="pop-label">
          <span>正文字号大小</span>
          <span id="popFontSizeVal">18 px</span>
        </div>
        <input type="range" id="popFontRange" min="14" max="24" step="1" value="18" style="width:100%;accent-color:var(--accent);" />
      </div>

      <div class="pop-row">
        <div class="pop-label">
          <span>单块字数粒度</span>
          <span id="popChunkSizeVal">500 字</span>
        </div>
        <input type="range" id="popChunkRange" min="150" max="1500" step="50" value="500" style="width:100%;accent-color:var(--accent);" />
      </div>

      <div class="pop-divider"></div>

      <div class="pop-row">
        <div class="pop-label"><span>朗读音色（选择后可试听）</span></div>
        <div class="voice-row">
          <select id="voiceSelect" class="voice-select">
            <option value="">默认系统音色</option>
          </select>
          <button class="icon-btn" id="previewVoiceBtn" type="button">🔊 试听</button>
        </div>
      </div>

      <div class="pop-row">
        <div class="pop-label">
          <span>朗读语速</span>
          <span id="popRateVal">1.0x</span>
        </div>
        <input type="range" id="popRateRange" min="0.5" max="2.5" step="0.1" value="1.0" style="width:100%;accent-color:var(--accent);" />
        <div class="speed-capsules" id="speedCapsules">
          <button class="speed-capsule" data-rate="0.8">0.8x</button>
          <button class="speed-capsule" data-rate="1.0">1.0x</button>
          <button class="speed-capsule" data-rate="1.25">1.25x</button>
          <button class="speed-capsule" data-rate="1.5">1.5x</button>
          <button class="speed-capsule" data-rate="1.8">1.8x</button>
        </div>
      </div>

      <div class="pop-row" style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:12px;color:var(--muted);">读完本块自动翻页连播</span>
        <input type="checkbox" id="autoNextCheck" checked style="accent-color:var(--accent);cursor:pointer;" />
      </div>

      <div class="pop-divider"></div>

      <div class="pop-row">
        <div class="pop-label"><span>自定义翻页按键</span></div>
        <div style="font-size:11px;color:var(--muted);margin-bottom:8px;">← / → 或 ↑ / ↓（默认启用）</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          <label style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text);cursor:pointer;">
            <span>空格键 (Space) 翻下一页</span>
            <input type="checkbox" id="keySpaceCheck" style="accent-color:var(--accent);cursor:pointer;" />
          </label>
          <label style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text);cursor:pointer;">
            <span>回车键 (Enter) 翻下一页</span>
            <input type="checkbox" id="keyEnterCheck" style="accent-color:var(--accent);cursor:pointer;" />
          </label>
        </div>
      </div>
    </div>

    <div class="card-backdrop" id="cardBackdrop">
      <div class="stage-paged" id="stagePaged">
        <article class="card" id="pagedCard"></article>
      </div>
      <div class="stage-scroll hidden" id="stageScroll"></div>
    </div>

    <div class="bottom-bar" id="bottomBar">
      <button class="nav-btn" id="prevBtn">← 上一块</button>
      <span style="font-size:12px;color:var(--muted);" id="navHint">快捷键 ← / → 或 ↑ / ↓ 切换 · R 朗读</span>
      <button class="nav-btn primary" id="nextBtn">下一块 →</button>
    </div>

    <div class="toast" id="toast"></div>

    <div id="crLightbox">
      <div class="lb-img-wrap" id="lbImgWrap">
        <img id="lbImg" src="" alt="" />
      </div>
      <div class="lb-caption" id="lbCaption"></div>
      <div class="lb-toolbar">
        <button class="lb-btn" id="lbZoomOut" title="缩小">−</button>
        <span class="lb-zoom-pct" id="lbZoomPct">100%</span>
        <button class="lb-btn" id="lbZoomIn" title="放大">+</button>
        <button class="lb-btn" id="lbZoomReset" title="重置 1:1">1:1</button>
        <button class="lb-btn" id="lbClose" title="关闭 (ESC)">ESC</button>
      </div>
    </div>
  `;

  // ==================== 6. UI 渲染与交互控制 ====================
  const $ = (id) => shadow.getElementById(id);
  const backdropEl = $('cardBackdrop');
  const stagePagedEl = $('stagePaged');
  const stageScrollEl = $('stageScroll');
  const pagedCardEl = $('pagedCard');
  const bottomBarEl = $('bottomBar');
  const popoverEl = $('settingsPopover');
  const topbarEl = shadow.querySelector('.topbar');

  const topbarResizeObserver = new ResizeObserver(() => {
    host.style.setProperty('--topbar-h', `${topbarEl.offsetHeight}px`);
  });
  topbarResizeObserver.observe(topbarEl);

  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function applyThemeAndFont() {
    const t = THEMES[settings.theme] || THEMES.obsidian;
    host.style.setProperty('--bg', t.bg);
    host.style.setProperty('--surface', t.surface);
    host.style.setProperty('--topbar', t.topbar);
    host.style.setProperty('--border', t.border);
    host.style.setProperty('--text', t.text);
    host.style.setProperty('--muted', t.muted);
    host.style.setProperty('--accent', t.accent);
    host.style.setProperty('--accent-text', t.accentText);
    host.style.setProperty('--quote-bg', t.quoteBg);
    host.style.setProperty('--speak-tint', t.speakTint);
    host.style.setProperty('--font-family', FONTS[settings.fontFamily] || FONTS.sans);
    host.style.setProperty('--font-size', `${settings.fontSize}px`);

    document.documentElement.style.setProperty('--cr-focus-accent', t.accent);
    document.documentElement.style.setProperty('--cr-focus-tint', t.focusTint);

    shadow.querySelectorAll('#themeDots .t-dot').forEach(el => {
      el.classList.toggle('active', el.dataset.theme === settings.theme);
    });
    shadow.querySelectorAll('#fontSwitch .pill-btn').forEach(el => {
      el.classList.toggle('active', el.dataset.font === settings.fontFamily);
    });
  }

  function saveState() {
    if (!chrome.runtime?.id) {
      showToast(t('toastExtUpdated'));
      return;
    }
    try {
      chrome.storage.local.set({
        cr_settings: settings,
        [pageKey]: {
          title: pageTitle,
          currentIndex,
          totalChunks: chunks.length,
          notes: savedNotes,
          updatedAt: Date.now()
        }
      });
    } catch (_) {
      showToast(t('toastExtCtxUpdated'));
    }
  }

  function renderProgressNodes() {
    const nodesContainer = $('progressNodes');
    const total = chunks.length;
    if (total <= 1 || total > 40) {
      nodesContainer.innerHTML = '';
      return;
    }
    const dots = [];
    for (let i = 0; i < total; i++) {
      const pct = (i / (total - 1)) * 100;
      dots.push(`<span class="p-node" style="left:${pct}%"></span>`);
    }
    nodesContainer.innerHTML = dots.join('');
  }

  function updateProgressUI() {
    const total = chunks.length;
    const ratio = total > 1 ? currentIndex / (total - 1) : 1;
    const percent = Math.round(((currentIndex + 1) / total) * 100);

    $('counterText').textContent = t('chunkCounter', { n: currentIndex + 1, total });
    $('percentText').textContent = `${percent}%`;
    $('progressFill').style.width = `${ratio * 100}%`;
    $('scrubberThumb').style.left = `${ratio * 100}%`;

    $('prevBtn').disabled = currentIndex === 0;
    $('nextBtn').textContent = currentIndex === total - 1 ? t('nextBtnDone') : t('nextBtn');
    $('nextBtn').disabled = currentIndex === total - 1;

    const isBookmarked = savedNotes.some(n => n.chunkIndex === currentIndex);
    const bmBtn = $('bookmarkBtn');
    bmBtn.textContent = isBookmarked ? t('bookmarkOn') : t('bookmarkOff');
    bmBtn.classList.toggle('bookmarked', isBookmarked);
    $('exportBtn').textContent = t('exportBtn', { n: savedNotes.length });
  }

  // ==================== 7. 智能语音朗读引擎 + 音色试听 ====================
  function getAvailableVoices() {
    if (!('speechSynthesis' in window)) return [];
    return window.speechSynthesis.getVoices() || [];
  }

  function isGhostCloudVoice(voice) {
    if (voice.localService) return false;
    const isEdge = navigator.userAgent.includes('Edg/');
    if (isEdge) return false;
    const name = voice.name.toLowerCase();
    if (name.includes('online') || name.includes('natural')) return true;
    return false;
  }

  function detectTextLanguage(text) {
    if (!text) return 'en';
    const sample = text.slice(0, 200);
    const zhChars = sample.match(/[\u4e00-\u9fff]/g);
    const frWords = sample.match(/\b(le|la|les|de|des|un|une|et|en|du|est|que|qui|dans|pas|pour|sur|avec|je|nous|vous|il|elle|ce|cette|mais|ou|très)\b/gi);
    if (zhChars && zhChars.length > sample.length * 0.1) return 'zh';
    if (frWords && frWords.length > 3) return 'fr';
    return 'en';
  }

  function populateVoices() {
    const voices = getAvailableVoices();
    if (!voices.length) return;

    const selectEl = $('voiceSelect');

    const localVoices = [];
    const cloudVoices = [];
    voices.forEach(v => {
      if (isGhostCloudVoice(v)) {
        cloudVoices.push(v);
      } else {
        localVoices.push(v);
      }
    });

    const sortVoices = (arr) => arr.sort((a, b) => {
      const aLocal = a.localService ? 0 : 1;
      const bLocal = b.localService ? 0 : 1;
      if (aLocal !== bLocal) return aLocal - bLocal;
      return a.name.localeCompare(b.name);
    });

    sortVoices(localVoices);
    sortVoices(cloudVoices);

    let html = `<option value="">${t('voiceDefault')}</option>`;

    localVoices.forEach(v => {
      const tag = v.localService ? ` ${t('voiceLocalTag')}` : '';
      html += `<option value="${v.voiceURI}">${v.name}${tag} (${v.lang})</option>`;
    });

    if (cloudVoices.length > 0) {
      cloudVoices.forEach(v => {
        html += `<option value="${v.voiceURI}">${v.name} ${t('voiceCloudTag')} (${v.lang})</option>`;
      });
    }

    selectEl.innerHTML = html;

    if (settings.ttsVoiceURI) {
      selectEl.value = settings.ttsVoiceURI;
    }
  }

  if ('speechSynthesis' in window) {
    populateVoices();
    window.speechSynthesis.onvoiceschanged = populateVoices;
  }

  function resolveVoice(preferLocalFallback = false) {
    const voices = getAvailableVoices();
    if (!voices.length) return null;

    if (!preferLocalFallback && settings.ttsVoiceURI) {
      const exact = voices.find(v => v.voiceURI === settings.ttsVoiceURI);
      if (exact) return exact;
    }

    const pool = preferLocalFallback
      ? voices.filter(v => v.localService && !isGhostCloudVoice(v))
      : voices.filter(v => !isGhostCloudVoice(v));
    const searchPool = pool.length ? pool : voices.filter(v => v.localService);
    const finalPool = searchPool.length ? searchPool : voices;

    // 检测当前块文本语言
    let textLang = 'en';
    if (ttsState.sentences.length > 0) {
      const sampleText = ttsState.sentences.slice(0, 3).map(s => s.text).join(' ');
      textLang = detectTextLanguage(sampleText);
    }

    const langMap = { zh: 'zh', en: 'en', fr: 'fr' };
    const targetLang = langMap[textLang] || 'en';

    return finalPool.find(v => v.lang.toLowerCase().includes(targetLang) && (v.name.includes('Natural') || v.name.includes('Xiaoxiao'))) ||
      finalPool.find(v => v.lang.toLowerCase().includes(targetLang)) ||
      finalPool.find(v => v.default) ||
      finalPool[0];
  }

  function previewSelectedVoice() {
    if (!('speechSynthesis' in window)) {
      showToast(t('toastNoVoice'));
      return;
    }
    stopSpeaking(true);
    window.speechSynthesis.cancel();

    setTimeout(() => {
      const voice = resolveVoice(false);
      const lang = (voice?.lang || 'en').toLowerCase();
      let sampleText;
      if (lang.startsWith('zh')) {
        sampleText = '你好，这是当前语音音色的朗读效果试听。';
      } else if (lang.startsWith('fr')) {
        sampleText = 'Bonjour, ceci est un aperçu de la synthèse vocale pour ChunkReader.';
      } else if (lang.startsWith('ja')) {
        sampleText = 'こんにちは、これは音声読み上げのプレビューです。';
      } else {
        sampleText = 'Hello! This is a voice preview for ChunkReader.';
      }

      const utter = new SpeechSynthesisUtterance(sampleText);
      utter.rate = settings.ttsRate;
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang;
      }
      window.__crActiveUtterance = utter;

      let started = false;
      utter.onstart = () => { started = true; };
      utter.onerror = (e) => {
        // 只处理真正的语音错误，忽略取消/中断
        if (e.error === 'canceled' || e.error === 'interrupted') return;
        showToast(t('toastVoiceUnavailable'));
      };

      window.speechSynthesis.speak(utter);

      setTimeout(() => {
        if (!started) {
          window.speechSynthesis.cancel();
          const fallback = resolveVoice(true);
          const u2 = new SpeechSynthesisUtterance(sampleText);
          u2.rate = settings.ttsRate;
          if (fallback) {
            u2.voice = fallback;
            u2.lang = fallback.lang;
          }
          window.__crActiveUtterance = u2;
          window.speechSynthesis.speak(u2);
          showToast(t('toastVoiceFallback'));
        }
      }, 5000);
    }, 60);
  }

  function clearSpeechHighlights() {
    shadow.querySelectorAll('.cr-sent.speaking-now').forEach(el => el.classList.remove('speaking-now'));
    document.querySelectorAll('.cr-tts-active-block').forEach(el => el.classList.remove('cr-tts-active-block'));
  }

  function stopSpeaking(keepButtonIdle = true) {
    ttsState.sessionToken++;
    ttsState.isSpeaking = false;
    ttsState.isPaused = false;
    clearInterval(ttsState.keepAliveTimer);
    window.__crActiveUtterance = null;
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    clearSpeechHighlights();
    if (keepButtonIdle) {
      const btn = $('speakBtn');
      btn.textContent = t('speakBtn');
      btn.classList.remove('speaking');
    }
  }

  function prepareSpeakableSentencesForContainer(rootEl) {
    const items = [];
    const blocks = Array.from(rootEl.querySelectorAll('h1, h2, h3, h4, p, li, blockquote, pre, figure, img, table'));

    blocks.forEach(block => {
      const tag = block.tagName;
      if (tag === 'PRE') {
        items.push({ text: t('toastCodeDesc'), el: block });
        return;
      }
      if (tag === 'IMG' || tag === 'FIGURE') {
        const alt = block.querySelector('figcaption')?.innerText.trim() || block.alt || '';
        items.push({ text: alt ? t('toastImageAlt', { alt }) : t('toastImageDesc'), el: block });
        return;
      }
      if (tag === 'TABLE') {
        const rows = block.querySelectorAll('tr').length;
        items.push({ text: t('toastTableDesc', { n: rows }), el: block });
        return;
      }

      const existingSpans = block.querySelectorAll(':scope > .cr-sent');
      if (existingSpans.length > 0) {
        existingSpans.forEach(sp => {
          const t = sp.innerText.trim();
          if (t) items.push({ text: t, el: sp });
        });
        return;
      }

      const rawText = block.innerText.trim();
      if (!rawText) return;

      const parts = rawText.match(/[^。！？!?；;\n]+[。！？!?；;\n]?/g) || [rawText];
      if (parts.length <= 1 || block.querySelector('a, code, strong, em, span')) {
        block.classList.add('cr-sent');
        items.push({ text: rawText, el: block });
      } else {
        block.innerHTML = parts.map(p => `<span class="cr-sent">${p}</span>`).join('');
        block.querySelectorAll('.cr-sent').forEach(sp => {
          const t = sp.innerText.trim();
          if (t) items.push({ text: t, el: sp });
        });
      }
    });

    items.forEach((item, idx) => {
      item.el.style.cursor = 'pointer';
      item.el.onclick = (e) => {
        if (ttsState.isSpeaking) {
          e.stopPropagation();
          speakFromSentence(idx);
        }
      };
    });

    return items;
  }

  function prepareSpeakableSentencesForInPlace(nodes) {
    return nodes.map(node => {
      const tag = node.tagName;
      if (tag === 'PRE') return { text: t('toastCodeDesc'), el: node, isInPlace: true };
      if (tag === 'IMG' || tag === 'FIGURE') return { text: t('toastImageDesc'), el: node, isInPlace: true };
      if (tag === 'TABLE') return { text: t('toastInPlaceTable'), el: node, isInPlace: true };
      return { text: node.innerText.trim(), el: node, isInPlace: true };
    }).filter(item => item.text.length > 0);
  }

  function speakFromSentence(startIdx = 0) {
    if (!('speechSynthesis' in window)) {
      showToast(t('toastNoTTS'));
      return;
    }

    stopSpeaking(false);
    const token = ++ttsState.sessionToken;
    ttsState.isSpeaking = true;
    ttsState.isPaused = false;

    const btn = $('speakBtn');
    btn.textContent = t('stopBtn');
    btn.classList.add('speaking');

    if (settings.mode === 'card') {
      const targetContainer = settings.cardLayout === 'paged'
        ? pagedCardEl
        : stageScrollEl.querySelectorAll('.scroll-card')[currentIndex];
      ttsState.sentences = targetContainer ? prepareSpeakableSentencesForContainer(targetContainer) : [];
    } else {
      ttsState.sentences = prepareSpeakableSentencesForInPlace(chunks[currentIndex]);
    }

    if (ttsState.sentences.length === 0) {
      stopSpeaking(true);
      showToast(t('toastNoText'));
      return;
    }

    ttsState.keepAliveTimer = setInterval(() => {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      }
    }, 10000);

    let useLocalFallback = false;

    function playNext(idx) {
      if (token !== ttsState.sessionToken || !ttsState.isSpeaking) return;

      if (idx >= ttsState.sentences.length) {
        clearSpeechHighlights();
        if (settings.ttsAutoNext && currentIndex < chunks.length - 1) {
          goToChunk(currentIndex + 1, 'next', true, true);
        } else {
          stopSpeaking(true);
          showToast(t('toastReadDone'));
        }
        return;
      }

      ttsState.sentenceIndex = idx;
      const item = ttsState.sentences[idx];
      clearSpeechHighlights();

      if (item.isInPlace) {
        item.el.classList.add('cr-tts-active-block');
        item.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        item.el.classList.add('speaking-now');
        item.el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      const voice = resolveVoice(useLocalFallback);
      const utter = new SpeechSynthesisUtterance(item.text);
      utter.rate = settings.ttsRate;
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang;
      }
      window.__crActiveUtterance = utter;

      let hasStarted = false;
      const startWatchdog = setTimeout(() => {
        if (!hasStarted && token === ttsState.sessionToken && ttsState.isSpeaking) {
          useLocalFallback = true;
          window.speechSynthesis.cancel();
          setTimeout(() => playNext(idx), 60);
        }
      }, 2400);

      utter.onstart = () => {
        hasStarted = true;
        clearTimeout(startWatchdog);
      };
      utter.onend = () => {
        clearTimeout(startWatchdog);
        if (token === ttsState.sessionToken && ttsState.isSpeaking) {
          playNext(idx + 1);
        }
      };
      utter.onerror = (e) => {
        clearTimeout(startWatchdog);
        if (e.error !== 'interrupted' && e.error !== 'canceled' && token === ttsState.sessionToken && ttsState.isSpeaking) {
          playNext(idx + 1);
        }
      };

      window.speechSynthesis.speak(utter);
    }

    setTimeout(() => playNext(startIdx), 60);
  }

  $('speakBtn').addEventListener('click', () => {
    if (ttsState.isSpeaking && !ttsState.isPaused) {
      // 正在朗读 → 暂停
      ttsState.isPaused = true;
      if ('speechSynthesis' in window) window.speechSynthesis.pause();
      clearInterval(ttsState.keepAliveTimer);
      $('speakBtn').textContent = t('resumeBtn');
    } else if (ttsState.isPaused) {
      // 已暂停 → 继续
      ttsState.isPaused = false;
      if ('speechSynthesis' in window) window.speechSynthesis.resume();
      ttsState.keepAliveTimer = setInterval(() => {
        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        }
      }, 10000);
      $('speakBtn').textContent = t('stopBtn');
      $('speakBtn').classList.add('speaking');
    } else {
      speakFromSentence(0);
    }
  });

  // ==================== 8. 顶部可拖动进度条 ====================
  const scrubberWrap = $('scrubberWrap');
  const tooltipEl = $('scrubberTooltip');
  const ttStepEl = $('ttStep');
  const ttTitleEl = $('ttTitle');
  let isDraggingScrubber = false;

  function calcIndexFromClientX(clientX) {
    const rect = scrubberWrap.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const targetIdx = Math.round(ratio * (chunks.length - 1));
    return { ratio, targetIdx };
  }

  function updateTooltip(clientX) {
    const { ratio, targetIdx } = calcIndexFromClientX(clientX);
    tooltipEl.style.left = `${ratio * 100}%`;
    ttStepEl.textContent = t('tooltipCounter', { n: targetIdx + 1, total: chunks.length });
    ttTitleEl.textContent = getChunkPreviewTitle(chunks[targetIdx]) || t('toastPreviewText');
    return targetIdx;
  }

  scrubberWrap.addEventListener('mouseenter', (e) => {
    updateTooltip(e.clientX);
    tooltipEl.classList.add('visible');
  });

  scrubberWrap.addEventListener('mousemove', (e) => {
    if (!isDraggingScrubber) updateTooltip(e.clientX);
  });

  scrubberWrap.addEventListener('mouseleave', () => {
    if (!isDraggingScrubber) tooltipEl.classList.remove('visible');
  });

  scrubberWrap.addEventListener('mousedown', (e) => {
    e.preventDefault();
    isDraggingScrubber = true;
    scrubberWrap.classList.add('dragging');
    tooltipEl.classList.add('visible');
    const idx = updateTooltip(e.clientX);
    goToChunk(idx, 'none', true);

    const onMouseMove = (moveEvt) => {
      const nextIdx = updateTooltip(moveEvt.clientX);
      if (nextIdx !== currentIndex) goToChunk(nextIdx, 'none', true);
    };

    const onMouseUp = () => {
      isDraggingScrubber = false;
      scrubberWrap.classList.remove('dragging');
      tooltipEl.classList.remove('visible');
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  });

  // ==================== 9. 原位聚焦模式 ====================
  function clearInPlaceMarks() {
    document.body.classList.remove('cr-focus-active');
    document.documentElement.style.removeProperty('--cr-focus-accent');
    document.documentElement.style.removeProperty('--cr-focus-tint');
    rawBlocks.forEach(node => {
      node.removeAttribute('data-cr-chunk');
      node.removeAttribute('data-cr-state');
      node.removeAttribute('data-cr-pos');
      node.classList.remove('cr-tts-active-block');
      node.onclick = null;
    });
  }

  function scrollActiveChunkToCenter(nodes) {
    if (!nodes || nodes.length === 0) return;
    const firstRect = nodes[0].getBoundingClientRect();
    const lastRect = nodes[nodes.length - 1].getBoundingClientRect();

    const blockHeight = lastRect.bottom - firstRect.top;
    const viewportHeight = window.innerHeight;
    let targetScrollY;

    if (blockHeight > viewportHeight * 0.72) {
      targetScrollY = window.scrollY + firstRect.top - 90;
    } else {
      const blockCenterY = window.scrollY + (firstRect.top + lastRect.bottom) / 2;
      targetScrollY = blockCenterY - viewportHeight / 2;
    }

    window.scrollTo({
      top: Math.max(0, targetScrollY),
      behavior: 'smooth'
    });
  }

  function renderInPlaceFocus(scrollToActive = true) {
    backdropEl.classList.add('hidden');
    bottomBarEl.classList.remove('hidden');
    $('layoutSwitch').style.display = 'none';
    document.body.style.overflow = '';
    document.body.classList.add('cr-focus-active');

    const t = THEMES[settings.theme] || THEMES.obsidian;
    document.documentElement.style.setProperty('--cr-focus-accent', t.accent);
    document.documentElement.style.setProperty('--cr-focus-tint', t.focusTint);

    chunks.forEach((nodes, idx) => {
      const state = idx === currentIndex ? 'active' : 'dim';
      nodes.forEach((node, nIdx) => {
        node.setAttribute('data-cr-chunk', String(idx));
        node.setAttribute('data-cr-state', state);
        if (nodes.length === 1) {
          node.setAttribute('data-cr-pos', 'single');
        } else if (nIdx === 0) {
          node.setAttribute('data-cr-pos', 'first');
        } else if (nIdx === nodes.length - 1) {
          node.setAttribute('data-cr-pos', 'last');
        } else {
          node.setAttribute('data-cr-pos', 'mid');
        }

        node.onclick = (e) => {
          if (e.target.closest('a')) return;
          e.stopPropagation();
          goToChunk(idx, 'none', true);
        };
      });
    });

    if (scrollToActive) {
      scrollActiveChunkToCenter(chunks[currentIndex]);
    }
    updateProgressUI();
    saveState();
  }

  // ==================== 10. 沉浸卡片模式（渐入渐出 & 上下流式） ====================
  function buildScrollStage() {
    stageScrollEl.innerHTML = chunks.map((nodes, idx) => `
      <article class="scroll-card ${idx === currentIndex ? 'active' : ''}" data-idx="${idx}">
        <div class="scroll-card-tag">
          <span>${t('scrollTagChunk', { n: idx + 1, total: chunks.length })}</span>
          <span>${t('scrollTagClick')}</span>
        </div>
        ${serializeChunkHTML(nodes)}
      </article>
    `).join('');

    stageScrollEl.querySelectorAll('.scroll-card').forEach(card => {
      card.addEventListener('click', () => {
        const idx = Number(card.dataset.idx);
        goToChunk(idx, 'none', true);
      });
      bindCardImageClicks(card);
    });
  }

  function renderCardMode(direction = 'none', scrollToActive = true, onDone = null) {
    clearInPlaceMarks();
    backdropEl.classList.remove('hidden');
    $('layoutSwitch').style.display = 'inline-flex';
    document.body.style.overflow = 'hidden';

    if (settings.cardLayout === 'paged') {
      stagePagedEl.classList.remove('hidden');
      stageScrollEl.classList.add('hidden');
      bottomBarEl.classList.remove('hidden');

      clearTimeout(fadeTimer);
      pagedCardEl.classList.remove('fade-out');
      const nextHtml = serializeChunkHTML(chunks[currentIndex]);

      if (direction === 'none') {
        pagedCardEl.innerHTML = nextHtml;
        pagedCardEl.scrollTop = 0;
        bindCardImageClicks(pagedCardEl);
        updateProgressUI();
        saveState();
        if (onDone) onDone();
        return;
      }

      pagedCardEl.classList.add('fade-out');
      updateProgressUI();

      fadeTimer = setTimeout(() => {
        pagedCardEl.innerHTML = nextHtml;
        pagedCardEl.scrollTop = 0;
        bindCardImageClicks(pagedCardEl);
        pagedCardEl.classList.remove('fade-out');
        saveState();
        if (onDone) onDone();
      }, 150);
    } else {
      stagePagedEl.classList.add('hidden');
      stageScrollEl.classList.remove('hidden');
      bottomBarEl.classList.add('hidden');

      if (stageScrollEl.children.length !== chunks.length) {
        buildScrollStage();
      }
      const cards = stageScrollEl.querySelectorAll('.scroll-card');
      cards.forEach((c, idx) => c.classList.toggle('active', idx === currentIndex));
      if (scrollToActive && cards[currentIndex]) {
        cards[currentIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      updateProgressUI();
      saveState();
      if (onDone) onDone();
    }
  }

  function goToChunk(nextIdx, direction = 'none', scrollToActive = true, autoContinueSpeech = false) {
    if (nextIdx < 0 || nextIdx >= chunks.length) return;

    const wasSpeaking = ttsState.isSpeaking;
    if (wasSpeaking && !autoContinueSpeech) {
      stopSpeaking(true);
    }

    currentIndex = nextIdx;
    const afterRender = () => {
      if (wasSpeaking && autoContinueSpeech) {
        speakFromSentence(0);
      }
    };

    if (settings.mode === 'card') {
      renderCardMode(direction, scrollToActive, afterRender);
    } else {
      renderInPlaceFocus(scrollToActive);
      afterRender();
    }
  }

  function syncModeButtons() {
    shadow.querySelectorAll('#modeSwitch .pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === settings.mode);
    });
    shadow.querySelectorAll('#layoutSwitch .pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.layout === settings.cardLayout);
    });
  }

  // ==================== 11. 事件绑定 ====================
  shadow.querySelectorAll('#modeSwitch .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      settings.mode = btn.dataset.mode;
      syncModeButtons();
      goToChunk(currentIndex, 'none', true);
    });
  });

  shadow.querySelectorAll('#layoutSwitch .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      settings.cardLayout = btn.dataset.layout;
      syncModeButtons();
      if (settings.cardLayout === 'scroll') buildScrollStage();
      renderCardMode('none', true);
    });
  });

  let scrollTicking = false;
  stageScrollEl.addEventListener('scroll', () => {
    if (scrollTicking || settings.mode !== 'card' || settings.cardLayout !== 'scroll') return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const centerY = window.innerHeight / 2;
      let closestIdx = currentIndex;
      let minDist = Infinity;

      stageScrollEl.querySelectorAll('.scroll-card').forEach((card, idx) => {
        const rect = card.getBoundingClientRect();
        const cardCenter = rect.top + rect.height / 2;
        const dist = Math.abs(cardCenter - centerY);
        if (dist < minDist) {
          minDist = dist;
          closestIdx = idx;
        }
      });

      if (closestIdx !== currentIndex) {
        currentIndex = closestIdx;
        stageScrollEl.querySelectorAll('.scroll-card').forEach((c, i) => {
          c.classList.toggle('active', i === currentIndex);
        });
        updateProgressUI();
        saveState();
      }
      scrollTicking = false;
    });
  });

  $('prevBtn').addEventListener('click', () => goToChunk(currentIndex - 1, 'prev', true));
  $('nextBtn').addEventListener('click', () => goToChunk(currentIndex + 1, 'next', true));

  $('settingsBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    popoverEl.classList.toggle('open');
  });
  // 点击外部关闭设置弹窗（监听 document + composedPath 以捕获 Shadow DOM 外部的点击）
  document.addEventListener('click', (e) => {
    const path = e.composedPath();
    const containsPopover = path.some(el => el === popoverEl);
    const containsSettingsBtn = path.some(el => el === $('settingsBtn'));
    if (!containsPopover && !containsSettingsBtn) {
      popoverEl.classList.remove('open');
    }
  });

  shadow.querySelectorAll('#themeDots .t-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      settings.theme = dot.dataset.theme;
      applyThemeAndFont();
      saveState();
    });
  });

  shadow.querySelectorAll('#fontSwitch .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      settings.fontFamily = btn.dataset.font;
      applyThemeAndFont();
      saveState();
    });
  });

  const popFontRange = $('popFontRange');
  const popFontVal = $('popFontSizeVal');
  popFontRange.addEventListener('input', () => {
    settings.fontSize = Number(popFontRange.value);
    popFontVal.textContent = t('fontSizeUnit', { n: settings.fontSize });
    applyThemeAndFont();
  });
  popFontRange.addEventListener('change', () => saveState());

  const popRange = $('popChunkRange');
  const popVal = $('popChunkSizeVal');
  popRange.addEventListener('input', () => {
    popVal.textContent = t('chunkSizeUnit', { n: Number(popRange.value) });
  });
  popRange.addEventListener('change', () => {
    const ratio = chunks.length > 1 ? currentIndex / (chunks.length - 1) : 0;
    settings.chunkSize = Number(popRange.value);
    chunks = buildChunks(rawBlocks, settings.chunkSize);
    currentIndex = Math.min(Math.round(ratio * (chunks.length - 1)), chunks.length - 1);
    renderProgressNodes();
    if (settings.cardLayout === 'scroll') buildScrollStage();
    goToChunk(currentIndex, 'none', true);
    showToast(t('toastRechunk', { n: settings.chunkSize, total: chunks.length }));
  });

  const popRateRange = $('popRateRange');
  const popRateVal = $('popRateVal');

  function syncSpeedUI(rate) {
    popRateRange.value = rate;
    popRateVal.textContent = t('rateUnit', { n: rate.toFixed(1) });
    shadow.querySelectorAll('.speed-capsule').forEach(c => {
      c.classList.toggle('active', Math.abs(parseFloat(c.dataset.rate) - rate) < 0.01);
    });
  }

  popRateRange.addEventListener('input', () => {
    settings.ttsRate = Number(popRateRange.value);
    popRateVal.textContent = t('rateUnit', { n: settings.ttsRate.toFixed(1) });
    shadow.querySelectorAll('.speed-capsule').forEach(c => {
      c.classList.toggle('active', Math.abs(parseFloat(c.dataset.rate) - settings.ttsRate) < 0.01);
    });
  });
  popRateRange.addEventListener('change', () => {
    saveState();
    if (ttsState.isSpeaking) {
      if (ttsState.isPaused) {
        ttsState.isPaused = false;
        if ('speechSynthesis' in window) window.speechSynthesis.resume();
        ttsState.keepAliveTimer = setInterval(() => {
          if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
            window.speechSynthesis.pause();
            window.speechSynthesis.resume();
          }
        }, 10000);
        $('speakBtn').textContent = t('stopBtn');
        $('speakBtn').classList.add('speaking');
      }
      speakFromSentence(ttsState.sentenceIndex);
    }
  });

  // 快捷倍速胶囊按钮
  shadow.querySelectorAll('.speed-capsule').forEach(capsule => {
    capsule.addEventListener('click', () => {
      const rate = parseFloat(capsule.dataset.rate);
      settings.ttsRate = rate;
      syncSpeedUI(rate);
      showToast(t('toastSpeedChanged', { n: rate.toFixed(1) }));
      saveState();
      if (ttsState.isSpeaking) {
        if (ttsState.isPaused) {
          ttsState.isPaused = false;
          if ('speechSynthesis' in window) window.speechSynthesis.resume();
          ttsState.keepAliveTimer = setInterval(() => {
            if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
              window.speechSynthesis.pause();
              window.speechSynthesis.resume();
            }
          }, 10000);
          $('speakBtn').textContent = t('stopBtn');
          $('speakBtn').classList.add('speaking');
        }
        speakFromSentence(ttsState.sentenceIndex);
      }
    });
  });

  $('voiceSelect').addEventListener('change', (e) => {
    settings.ttsVoiceURI = e.target.value;
    saveState();
    previewSelectedVoice();
  });

  $('previewVoiceBtn').addEventListener('click', previewSelectedVoice);

  $('autoNextCheck').addEventListener('change', (e) => {
    settings.ttsAutoNext = e.target.checked;
    saveState();
  });

  // ==================== 自定义翻页快捷键 ====================
  function updateNavHint() {
    const parts = ['← / → 或 ↑ / ↓'];
    if (settings.keySpace) parts.push('Space');
    if (settings.keyEnter) parts.push('Enter');
    $('navHint').textContent = t('navHintBase', { keys: parts.join(' / ') });
  }

  $('keySpaceCheck').addEventListener('change', (e) => {
    settings.keySpace = e.target.checked;
    saveState();
    updateNavHint();
  });

  $('keyEnterCheck').addEventListener('change', (e) => {
    settings.keyEnter = e.target.checked;
    saveState();
    updateNavHint();
  });

  // ==================== 灯箱 Lightbox ====================
  const lightboxEl = $('crLightbox');
  const lbImgWrap = $('lbImgWrap');
  const lbImg = $('lbImg');
  const lbZoomPct = $('lbZoomPct');
  const lbCaption = $('lbCaption');

  let lbScale = 1;
  let lbTx = 0;
  let lbTy = 0;
  let lbDragging = false;
  let lbDragStart = { x: 0, y: 0, tx: 0, ty: 0 };

  function lbApplyTransform() {
    lbImg.style.transform = `translate(${lbTx}px, ${lbTy}px) scale(${lbScale})`;
    lbZoomPct.textContent = `${Math.round(lbScale * 100)}%`;
  }

  function lbReset() {
    lbScale = 1;
    lbTx = 0;
    lbTy = 0;
    lbApplyTransform();
  }

  function lbSetScale(newScale) {
    lbScale = Math.max(0.5, Math.min(4.0, newScale));
    if (lbScale === 1) { lbTx = 0; lbTy = 0; }
    lbApplyTransform();
  }

  function openLightbox(src, alt) {
    lbImg.src = src;
    lbImg.alt = alt || '';
    lbCaption.textContent = alt || '';
    lbCaption.style.display = alt ? 'block' : 'none';
    lbReset();
    lightboxEl.classList.add('open');
  }

  function closeLightbox() {
    lightboxEl.classList.remove('open');
    lbImg.src = '';
    lbDragging = false;
    lbImg.classList.remove('dragging');
  }

  function isLightboxOpen() {
    return lightboxEl.classList.contains('open');
  }

  // 工具条按钮
  $('lbZoomIn').addEventListener('click', (e) => { e.stopPropagation(); lbSetScale(lbScale + 0.25); });
  $('lbZoomOut').addEventListener('click', (e) => { e.stopPropagation(); lbSetScale(lbScale - 0.25); });
  $('lbZoomReset').addEventListener('click', (e) => { e.stopPropagation(); lbReset(); });
  $('lbClose').addEventListener('click', (e) => { e.stopPropagation(); closeLightbox(); });

  // 滚轮缩放
  lbImgWrap.addEventListener('wheel', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    lbSetScale(lbScale + delta);
  }, { passive: false });

  // 拖拽平移
  lbImg.addEventListener('mousedown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    lbDragging = true;
    lbDragStart = { x: e.clientX, y: e.clientY, tx: lbTx, ty: lbTy };
    lbImg.classList.add('dragging');
  });

  document.addEventListener('mousemove', (e) => {
    if (!lbDragging) return;
    lbTx = lbDragStart.tx + (e.clientX - lbDragStart.x);
    lbTy = lbDragStart.ty + (e.clientY - lbDragStart.y);
    lbApplyTransform();
  });

  document.addEventListener('mouseup', () => {
    if (!lbDragging) return;
    lbDragging = false;
    lbImg.classList.remove('dragging');
  });

  // 双击切换 1x / 2x
  lbImg.addEventListener('dblclick', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (Math.abs(lbScale - 1) < 0.01) {
      lbSetScale(2);
    } else {
      lbScale = 1; lbTx = 0; lbTy = 0;
      lbApplyTransform();
    }
  });

  // 点击黑色背景关闭
  lightboxEl.addEventListener('click', (e) => {
    if (e.target === lightboxEl || e.target === lbImgWrap) {
      closeLightbox();
    }
  });

  // 在卡片中点击图片打开灯箱
  function bindCardImageClicks(container) {
    if (!container) return;
    container.querySelectorAll('img').forEach(img => {
      img.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const src = img.currentSrc || img.src;
        const alt = img.alt || img.closest('figure')?.querySelector('figcaption')?.innerText.trim() || '';
        openLightbox(src, alt);
      });
    });
  }

  function toggleBookmark() {
    const existIdx = savedNotes.findIndex(n => n.chunkIndex === currentIndex);
    if (existIdx >= 0) {
      savedNotes.splice(existIdx, 1);
      showToast(t('toastBookmarkRemove'));
    } else {
      savedNotes.push({
        chunkIndex: currentIndex,
        markdown: serializeChunkMarkdown(chunks[currentIndex]),
        createdAt: Date.now()
      });
      savedNotes.sort((a, b) => a.chunkIndex - b.chunkIndex);
      showToast(t('toastBookmarkAdd'));
    }
    updateProgressUI();
    saveState();
  }
  $('bookmarkBtn').addEventListener('click', toggleBookmark);

  $('exportBtn').addEventListener('click', async () => {
    if (savedNotes.length === 0) {
      showToast(t('toastExportEmpty'));
      return;
    }
    const mdLines = [
      `# ${pageTitle}`,
      ``,
      `- **${t('exportLinkLabel')}**: ${location.href}`,
      `- **${t('exportProgressLabel')}**: ${t('chunkCounter', { n: currentIndex + 1, total: chunks.length })}`,
      `- **${t('exportTimeLabel')}**: ${new Date().toLocaleString()}`,
      ``,
      `---`,
      ``
    ];

    savedNotes.forEach(note => {
      mdLines.push(`### ${t('exportChunkTitle', { n: note.chunkIndex + 1 })}\n\n${note.markdown}\n\n---\n`);
    });

    const fullMd = mdLines.join('\n');
    try { await navigator.clipboard.writeText(fullMd); } catch (_) {}

    const blob = new Blob([fullMd], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pageTitle.replace(/[\\/:*?"<>|]/g, '_').slice(0, 40)}${t('exportFilenameSuffix')}.md`;
    a.click();
    URL.revokeObjectURL(url);

    showToast(t('toastExportDone', { n: savedNotes.length }));
  });

  function onKeyDown(e) {
    // 灯箱打开时，ESC 仅关闭灯箱
    if (isLightboxOpen()) {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        closeLightbox();
      }
      return;
    }

    if (e.isComposing) return;
    const tag = document.activeElement?.tagName;
    if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(tag)) return;
    if (document.activeElement?.isContentEditable) return;

    if (e.key === 'Escape') {
      window.__chunkReaderCleanup();
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      if (settings.mode === 'card' && settings.cardLayout === 'scroll') return;
      e.preventDefault();
      goToChunk(currentIndex + 1, 'next', true);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      if (settings.mode === 'card' && settings.cardLayout === 'scroll') return;
      e.preventDefault();
      goToChunk(currentIndex - 1, 'prev', true);
    } else if ((settings.keySpace && (e.code === 'Space' || e.key === ' ')) ||
               (settings.keyEnter && e.key === 'Enter')) {
      // 上下流式模式不响应
      if (settings.mode === 'card' && settings.cardLayout === 'scroll') return;
      e.preventDefault();
      if (e.shiftKey) {
        goToChunk(currentIndex - 1, 'prev', true);
      } else {
        goToChunk(currentIndex + 1, 'next', true);
      }
    } else if (e.key.toLowerCase() === 'b') {
      toggleBookmark();
    } else if (e.key.toLowerCase() === 'r') {
      if (ttsState.isSpeaking) stopSpeaking(true);
      else speakFromSentence(0);
    } else if (e.key.toLowerCase() === 'p') {
      if (ttsState.isSpeaking && !ttsState.isPaused) {
        ttsState.isPaused = true;
        if ('speechSynthesis' in window) window.speechSynthesis.pause();
        clearInterval(ttsState.keepAliveTimer);
        $('speakBtn').textContent = t('resumeBtn');
        showToast(t('pauseBtn'));
      } else if (ttsState.isPaused) {
        ttsState.isPaused = false;
        if ('speechSynthesis' in window) window.speechSynthesis.resume();
        ttsState.keepAliveTimer = setInterval(() => {
          if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
            window.speechSynthesis.pause();
            window.speechSynthesis.resume();
          }
        }, 10000);
        $('speakBtn').textContent = t('stopBtn');
        $('speakBtn').classList.add('speaking');
        showToast(t('resumeBtn'));
      }
    } else if (e.key === '[') {
      e.preventDefault();
      settings.ttsRate = Math.max(0.5, Math.round((settings.ttsRate - 0.1) * 10) / 10);
      syncSpeedUI(settings.ttsRate);
      showToast(t('toastSpeedChanged', { n: settings.ttsRate.toFixed(1) }));
      saveState();
      if (ttsState.isSpeaking) speakFromSentence(ttsState.sentenceIndex);
    } else if (e.key === ']') {
      e.preventDefault();
      settings.ttsRate = Math.min(2.5, Math.round((settings.ttsRate + 0.1) * 10) / 10);
      syncSpeedUI(settings.ttsRate);
      showToast(t('toastSpeedChanged', { n: settings.ttsRate.toFixed(1) }));
      saveState();
      if (ttsState.isSpeaking) speakFromSentence(ttsState.sentenceIndex);
    }
  }
  document.addEventListener('keydown', onKeyDown);

  window.__chunkReaderCleanup = () => {
    stopSpeaking(true);
    clearTimeout(fadeTimer);
    topbarResizeObserver.disconnect();
    document.removeEventListener('keydown', onKeyDown);
    clearInPlaceMarks();
    document.body.style.overflow = '';
    focusStyleEl.remove();
    host.remove();
    delete window.__chunkReaderCleanup;
  };
  $('closeBtn').addEventListener('click', window.__chunkReaderCleanup);

  // ==================== 12. 初始化 ====================
  chrome.storage.local.get(['cr_settings', pageKey], (res) => {
    if (res.cr_settings) {
      settings = { ...settings, ...res.cr_settings };
    }

    // 解析语言设置
    currentLang = resolveLang(settings.lang);

    popRange.value = settings.chunkSize;
    popVal.textContent = t('chunkSizeUnit', { n: settings.chunkSize });
    popFontRange.value = settings.fontSize;
    popFontVal.textContent = t('fontSizeUnit', { n: settings.fontSize });
    popRateRange.value = settings.ttsRate;
    popRateVal.textContent = t('rateUnit', { n: settings.ttsRate.toFixed(1) });
    shadow.querySelectorAll('.speed-capsule').forEach(c => {
      c.classList.toggle('active', Math.abs(parseFloat(c.dataset.rate) - settings.ttsRate) < 0.01);
    });
    $('autoNextCheck').checked = settings.ttsAutoNext;
    $('keySpaceCheck').checked = settings.keySpace;
    $('keyEnterCheck').checked = settings.keyEnter;
    populateVoices();
    updateNavHint();

    chunks = buildChunks(rawBlocks, settings.chunkSize);
    renderProgressNodes();

    if (res[pageKey]) {
      if (typeof res[pageKey].currentIndex === 'number') {
        currentIndex = Math.min(res[pageKey].currentIndex, chunks.length - 1);
      }
      if (Array.isArray(res[pageKey].notes)) {
        savedNotes = res[pageKey].notes;
      }
    }

    applyThemeAndFont();
    applyI18n();
    syncModeButtons();
    if (settings.mode === 'card' && settings.cardLayout === 'scroll') {
      buildScrollStage();
    }
    goToChunk(currentIndex, 'none', true);
  });

  // ==================== 语言切换 ====================
  $('popLangSelect').addEventListener('change', (e) => {
    settings.lang = e.target.value;
    currentLang = resolveLang(settings.lang);
    applyI18n();
    saveState();
  });
})();