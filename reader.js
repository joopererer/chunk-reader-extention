(async () => {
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
    mono: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace',
    atkinson: '"Atkinson Hyperlegible", "Atkinson Hyperlegible Next", Verdana, "Segoe UI", "PingFang SC", sans-serif',
    lexend: '"Lexend", "Century Gothic", "Segoe UI", "PingFang SC", sans-serif'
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
      fontAtkinson: 'Atkinson', fontLexend: 'Lexend',
      fontAtkinsonHint: 'Atkinson Hyperlegible：高辨识度易读字体（优先本地已安装字体，未安装时回退无衬线）',
      fontLexendHint: 'Lexend：舒缓阅读节奏的易读字体（优先本地已安装字体，未安装时回退无衬线）',
      bionicLabel: '英文仿生锚点（Bionic Bold）',
      bionicHint: '加粗英文单词前段字母辅助视线锚定；导出笔记、摘录与朗读文本保持纯净原文',
      fontSizeLabel: '正文字号大小', fontSizeUnit: '{n} px',
      chunkSizeLabel: '单块字数粒度', chunkSizeUnit: '{n} 字/词',
      chunkStrategyLabel: '分块策略',
      strategyUnits: '固定词数', strategyViewport: '视觉视口', strategySemantic: '语义观点', strategyCognitive: '认知负荷',
      viewportRatioLabel: '视口比例',
      viewportLight: '45% 舒适', viewportComfort: '65% 饱满', viewportFull: '85% 大屏', viewportMax: '100% 满屏',
      semanticGranularityLabel: '语义粒度',
      semanticFine: '细粒度', semanticBalanced: '标准', semanticBroad: '宏观',
      cognitiveLoadLabel: '脑力节奏',
      cognitiveLight: '轻松 300', cognitiveBalanced: '均衡 520', cognitiveDeep: '深度 800',
      engineLabel: '语音引擎', engineNative: '浏览器原生（免费离线）', engineApi: '自定义 API（OpenAI / 兼容语音网关）',
      apiVoiceHint: '自建 openai-edge-tts 等兼容网关可提供晓晓、粤语曉佳等音色，具体以网关支持为准。',
      engineEdge: "微软云端自然音色", kokoroSynthesizing: "合成中…", engineKokoro: "本地离线 AI 语音（Kokoro-82M）", edgeAuto: "自动匹配文章语种",
      mandarin: "普通话", cantonese: "粤语", english: "英语",
      french: "法语", japanese: "日语", korean: "韩语",
      hiugaai: "曉佳（女声）", wanlung: "雲龍（男声）", edgeAdvanced: "高级",
      edgeVersionLabel: "协议版本号（GEC Version）", edgeVersionInvalid: "请输入形如 2-155.0.4283.45 的版本号", kokoroDownload: "下载离线语音包",
      kokoroCancel: "取消下载", kokoroDelete: "清除缓存", kokoroReady: "已就绪 · 本地离线运行",
      kokoroMirror: "模型镜像地址", kokoroSize: "约 92 MB · 英语语音", kokoroProgress: "下载中 · {bytes} / {total} · {percent}%",
      kokoroDeleting: "正在清除缓存…", kokoroError: "模型操作失败，请重试", kokoroLanguage: "Kokoro 英语语音包已为此句切换到系统音色",
      kokoroOfficial: "HuggingFace 官方", kokoroHfMirror: "HF-Mirror 国内镜像",
      edgeRateLimit: "微软接口限流 (429)，已切换本地语音", edgeForbidden: "微软接口拒绝连接 (403)，已切换本地语音",
      edgeDiagnostic: "微软 HTTPS 诊断返回 HTTP {status}，已切换本地语音", edgeHttpError: "微软握手失败 (HTTP {status})，已切换本地语音", edgeErrorReason: "微软语音不可用 ({reason})，已切换本地语音",
      kokoroFallback: "Kokoro 不可用 ({reason})，已切换本地语音",
      kokoroMissing: "请先下载 Kokoro 语音包", af_heart: "Heart · 温暖美音女声", af_bella: "Bella · 清亮美音女声",
      am_adam: "Adam · 沉稳美音男声", am_michael: "Michael · 自然美音男声", bf_emma: "Emma · 优雅英伦女声",
      bm_george: "George · 英伦男声",
      voiceLabel: '朗读音色', endpointLabel: 'API 地址', keyLabel: '设置 API Key', modelLabel: '模型', apiVoiceLabel: '音色',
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
      toastReadDone: '本段朗读完成',
      toastNoText: '当前块没有可朗读的文本',
      toastRechunk: '已按 {n} 字/词重新聚合为 {total} 块',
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
      toastSpeedChanged: '语速：{n}x',
      pauseBtn: '⏸ 暂停', resumeBtn: '▶ 继续',
      navHintPause: 'P 暂停',
      pdfBadge: '[PDF]',
      pdfLoading: '正在解析 PDF… 第 {page} / {total} 页',
      pdfParseError: 'PDF 解析失败，请检查文件是否损坏',
      toastProgressRestored: '已恢复至上次阅读进度',
      driftWelcome: '欢迎回来 · 上次读到第 {x}/{y} 块：「{snippet}」',
      driftLocate: '定位到该句',
      driftClose: '关闭'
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
      fontAtkinson: 'Atkinson', fontLexend: 'Lexend',
      fontAtkinsonHint: 'Atkinson Hyperlegible: highly legible font (uses local install first, falls back to sans-serif)',
      fontLexendHint: 'Lexend: a font designed for reading comfort (uses local install first, falls back to sans-serif)',
      bionicLabel: 'Bionic Bold (English)',
      bionicHint: 'Bolds the first letters of English words to anchor your eyes; exports, excerpts and TTS text stay untouched',
      fontSizeLabel: 'Font Size', fontSizeUnit: '{n} px',
      chunkSizeLabel: 'Chunk Size', chunkSizeUnit: '{n} words',
      chunkStrategyLabel: 'Chunking Strategy',
      strategyUnits: 'Fixed Units', strategyViewport: 'Visual Viewport', strategySemantic: 'Semantic Points', strategyCognitive: 'Cognitive Load',
      viewportRatioLabel: 'Viewport Ratio',
      viewportLight: '45% Comfort', viewportComfort: '65% Full', viewportFull: '85% Large', viewportMax: '100% Max',
      semanticGranularityLabel: 'Granularity',
      semanticFine: 'Fine', semanticBalanced: 'Balanced', semanticBroad: 'Broad',
      cognitiveLoadLabel: 'Cognitive Pace',
      cognitiveLight: 'Light 300', cognitiveBalanced: 'Balanced 520', cognitiveDeep: 'Deep 800',
      engineLabel: 'TTS Engine', engineNative: 'Browser (free, offline)', engineApi: 'Custom API (OpenAI / compatible gateway)',
      apiVoiceHint: 'Compatible gateways such as self-hosted openai-edge-tts may offer Xiaoxiao and Cantonese HiuGaai.',
      engineEdge: "Microsoft Neural", kokoroSynthesizing: "Synthesizing…", engineKokoro: "Offline AI Voice (Kokoro-82M)", edgeAuto: "Match article language automatically",
      mandarin: "Mandarin", cantonese: "Cantonese", english: "English",
      french: "French", japanese: "Japanese", korean: "Korean",
      hiugaai: "HiuGaai (female)", wanlung: "WanLung (male)", edgeAdvanced: "Advanced",
      edgeVersionLabel: "Protocol version (GEC Version)", edgeVersionInvalid: "Enter a version such as 2-155.0.4283.45", kokoroDownload: "Download offline voice pack",
      kokoroCancel: "Cancel download", kokoroDelete: "Clear cache", kokoroReady: "Ready · Runs offline",
      kokoroMirror: "Model mirror URL", kokoroSize: "Approx. 92 MB · English voices", kokoroProgress: "Downloading · {bytes} / {total} · {percent}%",
      kokoroDeleting: "Clearing cache…", kokoroError: "Model operation failed. Try again.", kokoroLanguage: "Kokoro uses English voices. This sentence will use system speech.",
      kokoroOfficial: "Hugging Face", kokoroHfMirror: "HF-Mirror",
      edgeRateLimit: "Microsoft rate limit (429). Switched to local speech.", edgeForbidden: "Microsoft denied the connection (403). Switched to local speech.",
      edgeDiagnostic: "Microsoft HTTPS diagnostic returned HTTP {status}. Switched to local speech.", edgeHttpError: "Microsoft handshake failed (HTTP {status}). Switched to local speech.", edgeErrorReason: "Microsoft voice unavailable ({reason}). Switched to local speech.",
      kokoroFallback: "Kokoro unavailable ({reason}). Switched to local speech.",
      kokoroMissing: "Download the Kokoro voice pack first.", af_heart: "Heart · Warm US female", af_bella: "Bella · Bright US female",
      am_adam: "Adam · Deep US male", am_michael: "Michael · Natural US male", bf_emma: "Emma · British female",
      bm_george: "George · British male",
      voiceLabel: 'TTS Voice', endpointLabel: 'API endpoint', keyLabel: 'Set API key', modelLabel: 'Model', apiVoiceLabel: 'Voice name',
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
      toastReadDone: 'Reading complete',
      toastNoText: 'No readable text in current chunk',
      toastRechunk: 'Re-chunked into {total} blocks at {n} words each',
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
      toastSpeedChanged: 'Speed: {n}x',
      pauseBtn: '⏸ Pause', resumeBtn: '▶ Resume',
      navHintPause: 'P pause',
      pdfBadge: '[PDF]',
      pdfLoading: 'Parsing PDF… Page {page} / {total}',
      pdfParseError: 'Failed to parse PDF. The file may be corrupted.',
      toastProgressRestored: 'Reading progress restored',
      driftWelcome: 'Welcome back · Chunk {x}/{y}: “{snippet}”',
      driftLocate: 'Jump to sentence',
      driftClose: 'Dismiss'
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
      fontAtkinson: 'Atkinson', fontLexend: 'Lexend',
      fontAtkinsonHint: 'Atkinson Hyperlegible : police haute lisibilité (installation locale prioritaire, sinon sans-serif)',
      fontLexendHint: 'Lexend : police conçue pour le confort de lecture (installation locale prioritaire, sinon sans-serif)',
      bionicLabel: 'Ancrage bionique (anglais)',
      bionicHint: 'Met en gras le début des mots anglais pour guider le regard ; exports, extraits et texte TTS restent intacts',
      fontSizeLabel: 'Taille de police', fontSizeUnit: '{n} px',
      chunkSizeLabel: 'Taille des blocs', chunkSizeUnit: '{n} mots',
      chunkStrategyLabel: 'Stratégie de découpage',
      strategyUnits: 'Unités fixes', strategyViewport: 'Vue visuelle', strategySemantic: 'Points sémantiques', strategyCognitive: 'Charge cognitive',
      viewportRatioLabel: 'Ratio de vue',
      viewportLight: '45% Confort', viewportComfort: '65% Plein', viewportFull: '85% Grand', viewportMax: '100% Max',
      semanticGranularityLabel: 'Granularité',
      semanticFine: 'Fin', semanticBalanced: 'Équilibré', semanticBroad: 'Large',
      cognitiveLoadLabel: 'Rythme cognitif',
      cognitiveLight: 'Léger 300', cognitiveBalanced: 'Équilibré 520', cognitiveDeep: 'Profond 800',
      engineLabel: 'Moteur de lecture', engineNative: 'Navigateur (gratuit, hors ligne)', engineApi: 'API personnalisée (OpenAI / service compatible)',
      apiVoiceHint: 'Un service compatible tel qu’openai-edge-tts auto-hébergé peut proposer Xiaoxiao et la voix cantonaise HiuGaai.',
      engineEdge: "Microsoft Neural", kokoroSynthesizing: "Synthèse en cours…", engineKokoro: "Voix IA hors ligne (Kokoro-82M)", edgeAuto: "Détecter automatiquement la langue",
      mandarin: "Mandarin", cantonese: "Cantonais", english: "Anglais",
      french: "Français", japanese: "Japonais", korean: "Coréen",
      hiugaai: "HiuGaai (féminine)", wanlung: "WanLung (masculine)", edgeAdvanced: "Paramètres avancés",
      edgeVersionLabel: "Version du protocole (GEC)", edgeVersionInvalid: "Saisissez une version telle que 2-155.0.4283.45", kokoroDownload: "Télécharger les voix hors ligne",
      kokoroCancel: "Annuler le téléchargement", kokoroDelete: "Vider le cache", kokoroReady: "Prêt · Fonctionne hors ligne",
      kokoroMirror: "Adresse du miroir", kokoroSize: "Environ 92 Mo · Voix anglaises", kokoroProgress: "Téléchargement · {bytes} / {total} · {percent}%",
      kokoroDeleting: "Suppression du cache…", kokoroError: "Échec de l’opération sur le modèle. Réessayez.", kokoroLanguage: "Kokoro utilise des voix anglaises. Cette phrase sera lue par une voix système.",
      kokoroOfficial: "Hugging Face", kokoroHfMirror: "Miroir HF-Mirror",
      edgeRateLimit: "Limite Microsoft atteinte (429). Lecture avec une voix locale.", edgeForbidden: "Connexion Microsoft refusée (403). Lecture avec une voix locale.",
      edgeDiagnostic: "Le diagnostic HTTPS de Microsoft a renvoyé HTTP {status}. Lecture avec une voix locale.", edgeHttpError: "Connexion Microsoft échouée (HTTP {status}). Lecture avec une voix locale.", edgeErrorReason: "Voix Microsoft indisponible ({reason}). Lecture avec une voix locale.",
      kokoroFallback: "Kokoro indisponible ({reason}). Lecture avec une voix locale.",
      kokoroMissing: "Téléchargez d’abord les voix Kokoro.", af_heart: "Heart · Voix américaine féminine chaleureuse", af_bella: "Bella · Voix américaine féminine claire",
      am_adam: "Adam · Voix américaine masculine grave", am_michael: "Michael · Voix américaine masculine naturelle", bf_emma: "Emma · Voix britannique féminine",
      bm_george: "George · Voix britannique masculine",
      voiceLabel: 'Voix de lecture', endpointLabel: 'Adresse de l’API', keyLabel: 'Configurer la clé API', modelLabel: 'Modèle', apiVoiceLabel: 'Nom de la voix',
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
      toastSpeedChanged: 'Vitesse : {n}x',
      pauseBtn: '⏸ Pause', resumeBtn: '▶ Reprendre',
      navHintPause: 'P pause',
      pdfBadge: '[PDF]',
      pdfLoading: 'Analyse du PDF… Page {page} / {total}',
      pdfParseError: 'Échec de l\'analyse du PDF. Le fichier est peut-être corrompu.',
      toastProgressRestored: 'Progression de lecture restaurée',
      driftWelcome: 'Bon retour · Bloc {x}/{y} : « {snippet} »',
      driftLocate: 'Aller à la phrase',
      driftClose: 'Fermer'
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

    // PDF badge
    const pdfBadge = $('pdfBadge');
    if (pdfBadge) pdfBadge.textContent = t('pdfBadge');

    // Right controls
    $('speakBtn').textContent = t(ttsState.isPaused ? 'resumeBtn' : ttsState.isSpeaking ? 'stopBtn' : 'speakBtn');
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
    if (popRows[2]) popRows[2].querySelector('.pop-label label').textContent = t('bodyFont');
    const fontOptionKeys = { sans: 'fontSans', serif: 'fontSerif', mono: 'fontMono', atkinson: 'fontAtkinson', lexend: 'fontLexend' };
    shadow.querySelectorAll('#fontSelect option').forEach(opt => {
      opt.textContent = t(fontOptionKeys[opt.value]);
      if (opt.value === 'atkinson') opt.title = t('fontAtkinsonHint');
      if (opt.value === 'lexend') opt.title = t('fontLexendHint');
    });
    // Row 3: font size
    if (popRows[3]) {
      const labelSpan = popRows[3].querySelector('.pop-label > span:first-child');
      if (labelSpan) labelSpan.textContent = t('fontSizeLabel');
    }
    $('popFontSizeVal').textContent = t('fontSizeUnit', { n: settings.fontSize });
    // Row 4: chunk strategy label
    if (popRows[4]) popRows[4].querySelector('.pop-label span').textContent = t('chunkStrategyLabel');
    // Strategy switch pill buttons
    const stratBtns = shadow.querySelectorAll('#strategySwitch .pill-btn');
    const stratKeys = ['strategyUnits', 'strategyViewport', 'strategySemantic', 'strategyCognitive'];
    stratBtns.forEach((btn, i) => { if (stratKeys[i]) btn.textContent = t(stratKeys[i]); });
    // Row 5: strategy control (dynamic, updated by updateStrategyControl)
    // Row 6: chunk size (moved below strategy control)
    if (popRows[6]) {
      const labelSpan = popRows[6].querySelector('.pop-label > span:first-child');
      if (labelSpan) labelSpan.textContent = t('chunkSizeLabel');
    }
    $('popChunkSizeVal').textContent = t('chunkSizeUnit', { n: settings.chunkSize });
    syncTtsSettings();
    // Row 8: rate
    if (popRows[8]) {
      const labelSpan = popRows[8].querySelector('.pop-label > span:first-child');
      if (labelSpan) labelSpan.textContent = t('rateLabel');
    }
    $('popRateVal').textContent = t('rateUnit', { n: settings.ttsRate.toFixed(1) });
    // Row 9: auto next
    if (popRows[9]) popRows[9].querySelector('span:first-child').textContent = t('autoNextLabel');
    // Row 10: key shortcuts
    if (popRows[10]) {
      popRows[10].querySelector('.pop-label span').textContent = t('keyShortcutTitle');
      const hintDiv = popRows[10].querySelector('div[style]');
      if (hintDiv) hintDiv.textContent = t('keyShortcutHint');
      const labels = popRows[10].querySelectorAll('label > span:first-child');
      if (labels[0]) labels[0].textContent = t('keySpaceLabel');
      if (labels[1]) labels[1].textContent = t('keyEnterLabel');
    }
    // Row 11: bionic bold
    if (popRows[11]) {
      $('bionicLabel').textContent = t('bionicLabel');
      $('bionicHint').textContent = t('bionicHint');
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

    // Refresh dynamic strategy control labels
    updateStrategyControl();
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
    if (!node || typeof node !== 'object') return 0;
    const tag = node.tagName;
    if (!tag) {
      // Fallback for non-DOM nodes: try to get text content
      const text = (node?.innerText ?? node?.textContent ?? node?.text ?? '').trim();
      return text.length;
    }
    if (tag === 'IMG') return 180;
    if (tag === 'FIGURE') {
      const captionLen = node.querySelector?.('figcaption')?.innerText?.trim().length || 0;
      return 180 + captionLen;
    }
    if (tag === 'TABLE') {
      const textLen = (node.innerText ?? node.textContent ?? '').trim().length;
      const rowCount = node.querySelectorAll?.('tr')?.length || 0;
      return Math.max(120, textLen + rowCount * 25);
    }
    return (node.innerText ?? node.textContent ?? '').trim().length;
  }

  // ==================== 3b. 多语言阅读单元计量 ====================
  function countReadingUnits(text) {
    if (!text) return 0;
    // Count CJK characters (1 unit each)
    const cjkMatches = text.match(/[\u4e00-\u9fff\u3400-\u4dbf\u3040-\u30ff\uac00-\ud7af]/g);
    const cjkCount = cjkMatches ? cjkMatches.length : 0;
    
    // Remove CJK characters, then count remaining word blocks
    const nonCjkText = text.replace(/[\u4e00-\u9fff\u3400-\u4dbf\u3040-\u30ff\uac00-\ud7af]/g, ' ');
    const wordMatches = nonCjkText.match(/[^\s]+/g);
    const wordCount = wordMatches ? wordMatches.length : 0;
    
    return cjkCount + wordCount;
  }

  // ==================== 3c. 原子块检测 ====================
  function isAtomicBlock(node) {
    if (!node || !node.tagName) return false;
    const tag = node.tagName.toUpperCase();
    
    if (tag === 'PRE' || tag === 'TABLE' || tag === 'FIGURE') return true;
    if (node.classList?.contains('katex-display') || node.tagName === 'MJX-CONTAINER') return true;
    
    if (tag === 'DIV' || tag === 'SECTION' || tag === 'ARTICLE') {
      if (node.querySelector('pre, table, img, .katex-display, mjx-container')) return true;
    }
    
    return false;
  }

  // ==================== 3d. 分块策略调度器 ====================
  function buildChunks(blocks, targetUnits) {
    const strategy = settings.chunkStrategy || 'units';
    
    switch (strategy) {
      case 'viewport':
        return buildChunksViewport(blocks);
      case 'semantic':
        return buildChunksSemantic(blocks, targetUnits);
      case 'cognitive':
        return buildChunksCognitive(blocks);
      case 'units':
      default:
        return buildChunksUnits(blocks, targetUnits);
    }
  }

  // ==================== 3e. 策略1: 固定词数 (units) ====================
  function buildChunksUnits(blocks, targetUnits) {
    const chunks = [];
    let currentNodes = [];
    let currentUnits = 0;
    let hasOnlyHeading = false;

    function splitLongText(text, maxUnits) {
      const sentences = [];
      const sentenceRegex = /[^.!?。！？]+[.!?。！？]+[""')\]]?/g;
      let match;
      let lastIndex = 0;

      while ((match = sentenceRegex.exec(text)) !== null) {
        sentences.push(match[0]);
        lastIndex = sentenceRegex.lastIndex;
      }

      if (lastIndex < text.length) {
        sentences.push(text.slice(lastIndex));
      }

      const result = [];
      let current = '';
      for (const sentence of sentences) {
        const sentenceUnits = countReadingUnits(sentence);
        const currentUnits = countReadingUnits(current);
        if (currentUnits + sentenceUnits > maxUnits && currentUnits > 0) {
          result.push(current.trim());
          current = sentence;
        } else {
          current += sentence;
        }
      }
      if (current.trim()) result.push(current.trim());
      return result;
    }

    for (let i = 0; i < blocks.length; i++) {
      const node = blocks[i];
      const isHeading = /^H[1-4]$/.test(node.tagName);
      const isAtomic = isAtomicBlock(node);
      const nodeUnits = getNodeReadingWeight(node);
      
      const units = isAtomic ? countReadingUnits(node.innerText || node.textContent || '') : nodeUnits;

      // Heading Forward-Glue: if current chunk only has a heading, force-glue next node
      if (hasOnlyHeading) {
        // If the glued node is a long text, split it but keep the first piece with the heading
        if (!isHeading && !isAtomic && units > targetUnits * 1.4) {
          const text = node.innerText || node.textContent || '';
          const parts = splitLongText(text, targetUnits);
          // Glue the first part with the heading
          if (parts.length > 0) {
            const virtualFirst = document.createElement(node.tagName || 'p');
            virtualFirst.textContent = parts[0];
            currentNodes.push(virtualFirst);
            currentUnits += countReadingUnits(parts[0]);
          }
          // Push remaining parts as separate chunks
          for (let p = 1; p < parts.length; p++) {
            const virtualNode = document.createElement(node.tagName || 'p');
            virtualNode.textContent = parts[p];
            chunks.push([virtualNode]);
          }
        } else {
          currentNodes.push(node);
          currentUnits += units;
        }
        hasOnlyHeading = false;
        // If the glued node is also a heading, keep the flag
        if (isHeading && currentNodes.filter(n => /^H[1-4]$/.test(n.tagName)).length === currentNodes.length) {
          hasOnlyHeading = true;
        }
        // Check if we should flush after glue
        if (currentUnits >= targetUnits && !hasOnlyHeading) {
          chunks.push(currentNodes);
          currentNodes = [];
          currentUnits = 0;
        }
        continue;
      }

      if (isAtomic) {
        if (currentUnits > 0 && currentUnits + units > targetUnits * 1.35) {
          chunks.push(currentNodes);
          currentNodes = [];
          currentUnits = 0;
        }
        currentNodes.push(node);
        currentUnits += units;
        chunks.push(currentNodes);
        currentNodes = [];
        currentUnits = 0;
        continue;
      }

      if (isHeading && currentUnits > 0) {
        const nextNode = blocks[i + 1];
        if (nextNode) {
          const nextUnits = getNodeReadingWeight(nextNode);
          if (currentUnits + units + nextUnits > targetUnits * 1.35) {
            chunks.push(currentNodes);
            currentNodes = [];
            currentUnits = 0;
          }
        }
      }

      if (!isHeading && !isAtomic && units > targetUnits * 1.4) {
        if (currentNodes.length > 0) {
          chunks.push(currentNodes);
          currentNodes = [];
          currentUnits = 0;
        }

        const text = node.innerText || node.textContent || '';
        const parts = splitLongText(text, targetUnits);

        for (const part of parts) {
          const virtualNode = document.createElement(node.tagName || 'p');
          virtualNode.textContent = part;
          chunks.push([virtualNode]);
        }
        continue;
      }

      if (isHeading && currentUnits >= targetUnits * 0.7) {
        chunks.push(currentNodes);
        currentNodes = [];
        currentUnits = 0;
      }

      currentNodes.push(node);
      currentUnits += units;

      // Check if this chunk only contains a heading
      if (isHeading && currentNodes.length === 1) {
        hasOnlyHeading = true;
      }

      if (currentUnits >= targetUnits && !isHeading && !hasOnlyHeading) {
        chunks.push(currentNodes);
        currentNodes = [];
        currentUnits = 0;
      }
    }

    if (currentNodes.length > 0) {
      if (chunks.length > 0 && currentUnits < targetUnits * 0.35) {
        chunks[chunks.length - 1].push(...currentNodes);
      } else {
        chunks.push(currentNodes);
      }
    }
    return chunks;
  }

  // ==================== 3f. 策略2: 视觉视口 (viewport) - 真实DOM测量 + 双向区间约束 ====================
  function buildChunksViewport(blocks) {
    const chunks = [];
    let currentNodes = [];
    let currentHeight = 0;
    let hasOnlyHeading = false;
    
    // Target height with min/max bounds for uniform card heights
    const targetHeight = (window.innerHeight || 800) * settings.viewportRatio;
    const minHeight = targetHeight * 0.72;
    const maxHeight = targetHeight * 1.12;
    const smallTailThreshold = targetHeight * 0.25;
    
    // Create off-screen measurement container
    const measureContainer = document.createElement('div');
    measureContainer.style.cssText = `
      position: fixed;
      left: -9999px;
      top: 0;
      visibility: hidden;
      width: 720px;
      padding: 36px 44px;
      font-family: ${FONTS[settings.fontFamily] || FONTS.sans};
      font-size: ${settings.fontSize}px;
      line-height: 1.85;
    `;
    shadow.appendChild(measureContainer);
    
    function measureNodeHeight(node) {
      measureContainer.innerHTML = '';
      const clone = node.cloneNode(true);
      if (clone.tagName === 'P') {
        clone.style.marginBottom = '1.15em';
      }
      if (/^H[1-4]$/.test(clone.tagName)) {
        clone.style.marginTop = '0';
        clone.style.lineHeight = '1.38';
        clone.style.borderLeft = '4px solid transparent';
        clone.style.paddingLeft = '12px';
      }
      measureContainer.appendChild(clone);
      return measureContainer.offsetHeight;
    }
    
    function extractSentences(text) {
      const sentences = [];
      const sentenceRegex = /[^.!?。！？]+[.!?。！？]+[""')\]]?/g;
      let match;
      let lastIndex = 0;
      
      while ((match = sentenceRegex.exec(text)) !== null) {
        sentences.push(match[0]);
        lastIndex = sentenceRegex.lastIndex;
      }
      
      if (lastIndex < text.length) {
        sentences.push(text.slice(lastIndex));
      }
      
      return sentences;
    }
    
    function createVirtualNode(tagName, textContent) {
      const el = document.createElement(tagName || 'p');
      el.textContent = textContent;
      return el;
    }
    
    function flushChunk() {
      if (currentNodes.length > 0) {
        chunks.push(currentNodes);
        currentNodes = [];
        currentHeight = 0;
      }
    }
    
    // Fill current chunk with sentences from a paragraph up to targetHeight
    function fillWithSentences(node, sentences, startIndex) {
      let i = startIndex;
      let currentText = '';
      
      while (i < sentences.length) {
        const sentence = sentences[i];
        const testText = currentText + sentence;
        const virtualNode = createVirtualNode(node.tagName, testText);
        const testHeight = measureNodeHeight(virtualNode);
        
        if (currentHeight + testHeight > maxHeight && currentText.length > 0) {
          // Flush current sentences as a chunk piece
          if (currentText.length > 0) {
            const pieceNode = createVirtualNode(node.tagName, currentText);
            currentNodes.push(pieceNode);
            currentHeight += measureNodeHeight(pieceNode);
          }
          flushChunk();
          currentText = sentence;
        } else {
          currentText = testText;
        }
        i++;
      }
      
      return { consumed: i - startIndex, remainingText: currentText };
    }

    for (let i = 0; i < blocks.length; i++) {
      const node = blocks[i];
      const isHeading = /^H[1-4]$/.test(node.tagName);
      const isAtomic = isAtomicBlock(node);
      const nodeHeight = measureNodeHeight(node);

      // Heading Forward-Glue: if current chunk only has a heading, force-glue next node
      if (hasOnlyHeading) {
        if (!isHeading && !isAtomic && nodeHeight > maxHeight) {
          // Split long paragraph, keep first piece with heading
          const text = node.innerText || node.textContent || '';
          const sentences = extractSentences(text);
          const result = fillWithSentences(node, sentences, 0);
          if (result.remainingText.length > 0) {
            const pieceNode = createVirtualNode(node.tagName, result.remainingText);
            currentNodes.push(pieceNode);
            currentHeight += measureNodeHeight(pieceNode);
          }
        } else {
          currentNodes.push(node);
          currentHeight += nodeHeight;
        }
        hasOnlyHeading = false;
        if (isHeading) {
          hasOnlyHeading = true;
        }
        if (currentHeight >= minHeight && !hasOnlyHeading) {
          flushChunk();
        }
        continue;
      }

      // Atomic blocks: always start fresh chunk
      if (isAtomic) {
        if (currentHeight > 0 && currentHeight + nodeHeight > maxHeight) {
          flushChunk();
        }
        currentNodes.push(node);
        currentHeight += nodeHeight;
        flushChunk();
        continue;
      }

      // Ultra-tall single paragraph: split by sentences
      if (!isHeading && nodeHeight > maxHeight) {
        const text = node.innerText || node.textContent || '';
        const sentences = extractSentences(text);
        const result = fillWithSentences(node, sentences, 0);
        if (result.remainingText.length > 0) {
          const pieceNode = createVirtualNode(node.tagName, result.remainingText);
          currentNodes.push(pieceNode);
          currentHeight += measureNodeHeight(pieceNode);
        }
        // Check for small tail - merge with next if too small
        if (currentHeight < smallTailThreshold && i + 1 < blocks.length) {
          // Continue to next iteration to absorb more content
          continue;
        }
        if (currentHeight >= minHeight) {
          flushChunk();
        }
        continue;
      }

      // Heading lookahead
      if (isHeading && currentNodes.length > 0) {
        const nextNode = blocks[i + 1];
        if (nextNode) {
          const nextHeight = measureNodeHeight(nextNode);
          if (currentHeight + nodeHeight + nextHeight > maxHeight) {
            flushChunk();
          }
        }
      }

      // Check if we should fill by sentences (current < minHeight, node would exceed maxHeight)
      if (currentHeight < minHeight && currentHeight + nodeHeight > maxHeight && !isHeading) {
        const text = node.innerText || node.textContent || '';
        const sentences = extractSentences(text);
        const result = fillWithSentences(node, sentences, 0);
        if (result.remainingText.length > 0) {
          const pieceNode = createVirtualNode(node.tagName, result.remainingText);
          // Check if remaining is a small tail
          const remainingHeight = measureNodeHeight(pieceNode);
          if (remainingHeight < smallTailThreshold) {
            // Absorb remaining into current chunk
            currentNodes.push(pieceNode);
            currentHeight += remainingHeight;
          } else {
            // Keep remaining for next chunk - create a virtual block for it
            const nextBlock = createVirtualNode(node.tagName, result.remainingText);
            blocks.splice(i + 1, 0, nextBlock);
          }
        }
        if (currentHeight >= minHeight) {
          flushChunk();
        }
        continue;
      }

      // Normal flush if adding this node would exceed maxHeight
      if (currentHeight + nodeHeight > maxHeight && !isHeading) {
        flushChunk();
      }

      currentNodes.push(node);
      currentHeight += nodeHeight;

      if (isHeading && currentNodes.length === 1) {
        hasOnlyHeading = true;
      }
      
      // Flush when we've reached at least minHeight
      if (currentHeight >= minHeight && !hasOnlyHeading) {
        flushChunk();
      }
    }

    flushChunk();
    shadow.removeChild(measureContainer);
    
    return chunks;
  }

  // ==================== 3g. 策略3: 语义微观点 (semantic) ====================
  function buildChunksSemantic(blocks, targetUnits) {
    const chunks = [];
    let currentNodes = [];
    let currentUnits = 0;

    // Stopwords for keyword extraction
    const STOPWORDS = new Set([
      'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
      'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
      'should', 'may', 'might', 'can', 'shall', 'to', 'of', 'in', 'for',
      'on', 'with', 'at', 'by', 'from', 'as', 'into', 'through', 'during',
      'before', 'after', 'above', 'below', 'between', 'under', 'again',
      'further', 'then', 'once', 'here', 'there', 'when', 'where', 'why',
      'how', 'all', 'each', 'every', 'both', 'few', 'more', 'most', 'other',
      'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so',
      'than', 'too', 'very', 'just', 'because', 'but', 'and', 'or', 'if',
      'while', 'although', 'this', 'that', 'these', 'those', 'i', 'me', 'my',
      'we', 'our', 'you', 'your', 'he', 'him', 'his', 'she', 'her', 'it', 'its',
      'they', 'them', 'their', 'what', 'which', 'who', 'whom',
      '的', '了', '在', '是', '我', '有', '和', '就', '不', '人', '都', '一',
      '一个', '上', '也', '很', '到', '说', '要', '去', '你', '会', '着',
      '没有', '看', '好', '自己', '这', '他', '她', '它', '们', '那', '些'
    ]);

    // Transition signals
    const TRANSITION_SIGNALS = [
      'however', 'in contrast', 'therefore', 'thus', 'consequently',
      'summary', 'in conclusion', 'finally', 'moreover', 'furthermore',
      'additionally', 'on the other hand', 'in summary', 'overall',
      '此外', '然而', '总之', '另一方面', '因此', '所以', '综上',
      '首先', '其次', '最后', '另外', '但是', '不过'
    ];

    function extractKeywords(text) {
      const words = text.toLowerCase().match(/[a-z\u4e00-\u9fff]+/g) || [];
      return words.filter(w => w.length > 2 && !STOPWORDS.has(w));
    }

    function jaccardSimilarity(set1, set2) {
      if (set1.size === 0 && set2.size === 0) return 1;
      const intersection = new Set([...set1].filter(x => set2.has(x)));
      const union = new Set([...set1, ...set2]);
      return intersection.size / union.size;
    }

    function hasTransitionSignal(text) {
      const lower = text.toLowerCase();
      return TRANSITION_SIGNALS.some(signal => lower.includes(signal));
    }

    // Granularity thresholds
    const granularityMap = {
      'fine': { minUnits: targetUnits * 0.5, similarityThreshold: 0.4 },
      'balanced': { minUnits: targetUnits * 0.7, similarityThreshold: 0.3 },
      'broad': { minUnits: targetUnits * 0.9, similarityThreshold: 0.2 }
    };
    const { minUnits, similarityThreshold } = granularityMap[settings.semanticGranularity] || granularityMap.balanced;

    let prevKeywords = new Set();
    let hasOnlyHeading = false;

    for (let i = 0; i < blocks.length; i++) {
      const node = blocks[i];
      const isHeading = /^H[1-4]$/.test(node.tagName);
      const isAtomic = isAtomicBlock(node);
      const nodeUnits = isAtomic ? countReadingUnits(node.innerText || node.textContent || '') : getNodeReadingWeight(node);

      // Heading Forward-Glue: if current chunk only has a heading, force-glue next node
      if (hasOnlyHeading) {
        currentNodes.push(node);
        currentUnits += nodeUnits;
        hasOnlyHeading = false;
        if (isHeading) {
          hasOnlyHeading = true;
        } else {
          const text = node.innerText || node.textContent || '';
          prevKeywords = new Set(extractKeywords(text));
        }
        continue;
      }

      // Atomic blocks: always separate
      if (isAtomic) {
        if (currentNodes.length > 0) {
          chunks.push(currentNodes);
          currentNodes = [];
          currentUnits = 0;
          prevKeywords = new Set();
        }
        chunks.push([node]);
        continue;
      }

      // Heading: always start new chunk
      if (isHeading) {
        if (currentNodes.length > 0) {
          chunks.push(currentNodes);
        }
        currentNodes = [node];
        currentUnits = nodeUnits;
        prevKeywords = new Set();
        hasOnlyHeading = true;
        continue;
      }

      const text = node.innerText || node.textContent || '';
      const currentKeywords = new Set(extractKeywords(text));
      
      // Check for semantic break conditions
      const shouldBreak = (
        currentUnits >= minUnits && (
          // Low similarity to previous content
          (prevKeywords.size > 0 && jaccardSimilarity(prevKeywords, currentKeywords) < similarityThreshold) ||
          // Transition signal detected
          hasTransitionSignal(text)
        )
      );

      if (shouldBreak && currentNodes.length > 0) {
        chunks.push(currentNodes);
        currentNodes = [];
        currentUnits = 0;
      }

      currentNodes.push(node);
      currentUnits += nodeUnits;
      prevKeywords = currentKeywords;

      // Hard limit at 1.5x target
      if (currentUnits >= targetUnits * 1.5) {
        chunks.push(currentNodes);
        currentNodes = [];
        currentUnits = 0;
        prevKeywords = new Set();
      }
    }

    if (currentNodes.length > 0) {
      chunks.push(currentNodes);
    }
    return chunks;
  }

  // ==================== 3h. 策略4: 认知负荷 (cognitive) ====================
  function buildChunksCognitive(blocks) {
    const chunks = [];
    let currentNodes = [];
    let currentLoad = 0;
    let hasOnlyHeading = false;

    // Cognitive load presets
    const loadPresets = {
      'light': 300,
      'balanced': 520,
      'deep': 800
    };
    const targetLoad = loadPresets[settings.cognitiveLoad] || loadPresets.balanced;

    function getCognitiveMultiplier(node) {
      const tag = node.tagName?.toUpperCase();
      
      // Code blocks, tables, formulas: highest load
      if (tag === 'PRE' || tag === 'TABLE' || tag === 'FIGURE') return 2.0;
      if (node.classList?.contains('katex-display') || tag === 'MJX-CONTAINER') return 2.0;
      
      // Lists and blockquotes: moderate-high load
      if (tag === 'UL' || tag === 'OL' || tag === 'BLOCKQUOTE') return 1.3;
      
      // High density text (numbers, abbreviations, inline code)
      const text = node.innerText || node.textContent || '';
      const hasHighDensity = (
        /\d{2,}/.test(text) || // Multiple digits
        /[A-Z]{2,}/.test(text) || // Abbreviations
        /<code>/.test(node.innerHTML || '') || // Inline code
        text.split(/[.!?。！？]/).length > 5 // Many sentences
      );
      if (hasHighDensity) return 1.45;
      
      // Normal narrative: baseline
      return 1.0;
    }

    for (let i = 0; i < blocks.length; i++) {
      const node = blocks[i];
      const isHeading = /^H[1-4]$/.test(node.tagName);
      const isAtomic = isAtomicBlock(node);
      
      const units = isAtomic ? countReadingUnits(node.innerText || node.textContent || '') : getNodeReadingWeight(node);
      const multiplier = getCognitiveMultiplier(node);
      const nodeLoad = units * multiplier;

      // Heading Forward-Glue: if current chunk only has a heading, force-glue next node
      if (hasOnlyHeading) {
        currentNodes.push(node);
        currentLoad += nodeLoad;
        hasOnlyHeading = false;
        if (isHeading) {
          hasOnlyHeading = true;
        }
        continue;
      }

      // Atomic blocks: always separate
      if (isAtomic) {
        if (currentNodes.length > 0) {
          chunks.push(currentNodes);
          currentNodes = [];
          currentLoad = 0;
        }
        chunks.push([node]);
        continue;
      }

      // Flush if adding this node would exceed target (unless it's a heading)
      if (currentLoad + nodeLoad > targetLoad && !isHeading) {
        chunks.push(currentNodes);
        currentNodes = [];
        currentLoad = 0;
      }

      currentNodes.push(node);
      currentLoad += nodeLoad;

      // Check if this chunk only contains a heading
      if (isHeading && currentNodes.length === 1) {
        hasOnlyHeading = true;
      }
    }

    if (currentNodes.length > 0) {
      chunks.push(currentNodes);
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

  // ==================== 2c. PDF 检测与解析 ====================
  let isPdfMode = false;
  let rawBlocks = [];
  let pageTitle = document.title;

  // Fallback PDF detection if parser is not available
  function detectPdfPage() {
    if (window.__ChunkReaderPDFParser?.isPdfPage()) return true;
    // Fallback checks
    if (document.contentType === 'application/pdf') return true;
    if (document.querySelector('embed[type="application/pdf"]')) return true;
    const pathname = location.pathname.toLowerCase();
    if (pathname.endsWith('.pdf')) return true;
    if (/^\/pdf\/\d+\.\d+/.test(location.pathname)) return true;
    return false;
  }

  if (detectPdfPage()) {
    isPdfMode = true;

    // 显示加载遮罩
    const loadingOverlay = document.createElement('div');
    loadingOverlay.id = 'cr-pdf-loading';
    loadingOverlay.style.cssText = 'position:fixed;inset:0;z-index:999999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.85);color:#fff;font-size:18px;font-family:sans-serif;';
    loadingOverlay.textContent = t('pdfLoading', { page: 0, total: '?' });
    document.body.appendChild(loadingOverlay);

    try {
      // Check if PDF parser is available
      if (!window.__ChunkReaderPDFParser?.parsePdfBuffer) {
        throw new Error('PDF parser not available');
      }

      // 获取 PDF 数据
      const response = await fetch(location.href);
      const arrayBuffer = await response.arrayBuffer();

      // 解析 PDF
      const result = await window.__ChunkReaderPDFParser.parsePdfBuffer(arrayBuffer, (page, total) => {
        loadingOverlay.textContent = t('pdfLoading', { page, total });
      });

      // 移除加载遮罩
      loadingOverlay.remove();

      // 转换解析结果为真实 DOM 节点
      pageTitle = result.title;
      rawBlocks = result.chunks
        .filter(c => c.type === 'paragraph' || c.type === 'heading')
        .map(c => {
          const el = document.createElement(c.type === 'heading' ? 'h2' : 'p');
          el.textContent = c.text;
          return el;
        });

      if (rawBlocks.length === 0) {
        alert(t('toastNoContent'));
        return;
      }
    } catch (err) {
      loadingOverlay.remove();
      console.error('[ChunkReader] PDF parse error:', err);
      alert(t('pdfParseError'));
      return;
    }
  } else {
    // 非 PDF 页面：使用原有逻辑
    const mainContainer = findMainContainer();
    rawBlocks = extractBlocks(mainContainer);
    if (rawBlocks.length === 0) {
      alert(t('toastNoContent'));
      return;
    }
  }

  // ==================== 3. 状态管理 ====================
  // PDF 模式使用规范化 URL（去掉哈希）作为 pageKey
  const progressUrl = isPdfMode && window.__ChunkReaderPDFParser?.normalizePdfUrl
    ? window.__ChunkReaderPDFParser.normalizePdfUrl(location.href)
    : location.origin + location.pathname;
  const pageKey = 'progress_' + progressUrl;

  let settings = {
    mode: 'card',
    cardLayout: 'paged',
    chunkSize: 500,
    chunkStrategy: 'units', // 'units' | 'viewport' | 'semantic' | 'cognitive'
    viewportRatio: 0.45, // 0.45 | 0.65 | 0.85 | 1.00
    semanticGranularity: 'balanced', // 'fine' | 'balanced' | 'broad'
    cognitiveLoad: 'balanced', // 'light' | 'balanced' | 'deep'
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
    lang: 'auto'
  };

  let chunks = [];
  let currentIndex = 0;
  let savedNotes = [];
  let fadeTimer = null;

  // 真实阅读锚点：每块已标记段落集合与最深段落索引
  const anchoredMarks = new Map();
  const anchoredByChunk = new Map();
  const anchorDwell = new Map();
  // 主锚点（Primary Anchor）：仅在朗读/点击/摘录/滚动静止时更新，索引 + 文本指纹双保险
  const primaryAnchorByChunk = new Map();
  let lastScrollAt = 0;
  let primaryIdleSuppressedUntil = 0;
  let anchorLocateTimer = null;
  let anchorPulseTimer = null;

  window.__crActiveUtterance = null;

  const ttsState = {
    isSpeaking: false,
    isPaused: false,
    sentenceIndex: 0,
    keepAliveTimer: null,
    session: null,
    engine: 'native',
    fallback: false,
    onOnlineStatus: null,
    pending: null,
    localSentence: false,
    startWatchdog: null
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
  const shadow = host.attachShadow({ mode: 'closed' });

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
        --letter-spacing: normal;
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
      #fontSelect { width: 100%; }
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
      #ttsEngineSelect { width: 100%; }
      .voice-select:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
      #ttsVoiceLabel { display: block; font-size: 12px; margin: 8px 0 4px; }
      .tts-api-panel {
        display: grid;
        margin-top: 8px;
        animation: tts-api-expand 160ms ease-out both;
      }
      .tts-api-panel[hidden], .tts-engine-fields [hidden] { display: none; }
      .tts-engine-fields { margin-top: 8px; }
      .tts-engine-fields summary { cursor: pointer; margin: 8px 0 4px; font-size: 12px; }
      .tts-mirror-presets { display: flex; flex-wrap: wrap; gap: 6px; }
      .tts-model-status { overflow-wrap: anywhere; }
      .tts-engine-fields progress { width: 100%; accent-color: var(--accent); }
      .tts-model-status { color: var(--text); font-size: 12px; margin: 0; }
      .tts-model-ready { padding: 3px 7px; width: fit-content; border: 1px solid var(--border); border-radius: 6px; }
      .tts-engine-fields label.voice-row { font-size: 12px; flex-wrap: wrap; }
      .tts-api-panel > div { min-height: 0; overflow: hidden; }
      .tts-api-fields {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        padding: 10px;
        border: 1px solid var(--border);
        border-radius: 8px;
      }
      .tts-api-fields label { display: grid; min-width: 0; gap: 4px; font-size: 12px; }
      .tts-api-wide { grid-column: 1 / -1; }
      .tts-api-hint { margin: 0; color: var(--muted); font-size: 11px; line-height: 1.4; overflow-wrap: anywhere; }
      .tts-api-actions { display: flex; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
      .tts-api-actions button:last-child { margin-inline-start: auto; }
      @keyframes tts-api-expand {
        from { grid-template-rows: 0fr; opacity: 0; }
        to { grid-template-rows: 1fr; opacity: 1; }
      }
      @media (prefers-reduced-motion: reduce) { .tts-api-panel { animation: none; } }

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
        letter-spacing: var(--letter-spacing, normal);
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
        padding: 40px 20px 45vh;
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
        letter-spacing: var(--letter-spacing, normal);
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

      /* 语音朗读逐句高亮（渲染期句级映射） */
      .cr-sentence {
        border-radius: 4px;
        transition: background-color 0.2s ease;
      }
      .cr-sentence:hover {
        text-decoration-line: underline;
        text-decoration-style: dotted;
        text-decoration-color: var(--muted);
        text-underline-offset: 3px;
      }
      .cr-sentence-block:hover {
        outline: 1px dashed var(--muted);
        outline-offset: 2px;
      }
      .cr-sentence-active {
        background-color: var(--speak-tint);
        border-radius: 4px;
        box-shadow: 0 2px 0 0 var(--accent);
      }
      .cr-bionic { font-weight: 700; }
      .cr-sentence-pulse {
        border-radius: 4px;
        animation: cr-sentence-pulse 1.6s ease;
      }
      @keyframes cr-sentence-pulse {
        0%, 100% { background-color: transparent; }
        25%, 60% { background-color: var(--speak-tint); }
      }

      /* 真实阅读锚点（琥珀色竖线） */
      .cr-paragraph-anchored {
        border-left: 3px solid rgba(217, 119, 6, 0.85);
        padding-left: 10px;
        border-radius: 2px;
      }
      /* 主锚点：更醒目的琥珀竖线 + 恢复定位时的背景脉冲 */
      .cr-paragraph-primary-anchor {
        border-left: 3px solid rgba(217, 119, 6, 1);
        padding-left: 10px;
        border-radius: 2px;
        box-shadow: inset 0 0 0 1px rgba(217, 119, 6, 0.28);
      }
      .cr-anchor-pulse {
        border-radius: 4px;
        animation: cr-anchor-pulse 1.5s ease;
      }
      @keyframes cr-anchor-pulse {
        0%, 100% { background-color: transparent; }
        20%, 55% { background-color: rgba(217, 119, 6, 0.16); }
      }

      /* Drift Guard 走神召回横幅 */
      .drift-banner {
        position: fixed;
        top: calc(var(--topbar-h) + 10px);
        left: 50%;
        transform: translateX(-50%);
        width: min(720px, calc(100vw - 40px));
        background: var(--surface);
        color: var(--text);
        border: 1px solid var(--border);
        border-radius: 12px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
        padding: 12px 16px;
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 13px;
        z-index: 2147483647;
        animation: drift-slide-in 0.35s ease;
        transition: opacity 0.5s ease;
      }
      .drift-banner.hidden { display: none; }
      .drift-banner.fading { opacity: 0; }
      .drift-banner .drift-text { flex: 1; min-width: 0; line-height: 1.55; }
      .drift-banner button {
        flex: none;
        border: 1px solid var(--border);
        background: transparent;
        color: var(--text);
        border-radius: 8px;
        padding: 6px 12px;
        font-size: 12px;
        cursor: pointer;
      }
      .drift-banner button.drift-locate {
        background: var(--accent);
        border-color: var(--accent);
        color: var(--accent-text);
        font-weight: 600;
      }
      @keyframes drift-slide-in {
        from { opacity: 0; transform: translate(-50%, -12px); }
        to { opacity: 1; transform: translate(-50%, 0); }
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

      /* ==================== 分块策略开关 ==================== */
      .strategy-switch {
        display: flex;
        gap: 4px;
        flex-wrap: wrap;
        margin-top: 6px;
      }
      .strategy-switch .pill-btn {
        padding: 4px 10px;
        font-size: 11px;
        border-radius: 14px;
        white-space: nowrap;
      }
      #strategyControl {
        margin-top: 8px;
      }
      #strategyControl .strategy-label {
        font-size: 11px;
        color: var(--muted);
        margin-bottom: 6px;
      }
      #strategyControl .capsule-row {
        display: flex;
        gap: 5px;
        flex-wrap: wrap;
      }
      #strategyControl .strategy-capsule {
        padding: 4px 10px;
        border-radius: 12px;
        border: 1px solid var(--border);
        background: var(--bg);
        color: var(--muted);
        font-size: 11px;
        cursor: pointer;
        transition: all 0.15s;
      }
      #strategyControl .strategy-capsule:hover { border-color: var(--accent); color: var(--text); }
      #strategyControl .strategy-capsule.active {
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
        <span id="pdfBadge" style="display:none;background:var(--accent);color:var(--accent-text);padding:2px 8px;border-radius:4px;font-size:12px;font-weight:600;margin-right:8px;">[PDF]</span>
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

    <div class="drift-banner hidden" id="driftBanner">
      <span class="drift-text" id="driftText"></span>
      <button class="drift-locate" id="driftLocateBtn">定位到该句</button>
      <button id="driftCloseBtn">关闭</button>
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
        <div class="pop-label"><label id="fontLabel" for="fontSelect">正文字体</label></div>
        <select id="fontSelect" class="voice-select">
          <option value="sans">现代无衬线</option>
          <option value="serif">书卷衬线</option>
          <option value="mono">等宽字体</option>
          <option value="atkinson">Atkinson</option>
          <option value="lexend">Lexend</option>
        </select>
      </div>

      <div class="pop-row">
        <div class="pop-label">
          <span>正文字号大小</span>
          <span id="popFontSizeVal">18 px</span>
        </div>
        <input type="range" id="popFontRange" min="14" max="24" step="1" value="18" style="width:100%;accent-color:var(--accent);" />
      </div>

      <div class="pop-divider"></div>

      <div class="pop-row" id="strategyRow">
        <div class="pop-label"><span>分块策略</span></div>
        <div class="strategy-switch" id="strategySwitch">
          <button class="pill-btn active" data-strategy="units">固定词数</button>
          <button class="pill-btn" data-strategy="viewport">视觉视口</button>
          <button class="pill-btn" data-strategy="semantic">语义观点</button>
          <button class="pill-btn" data-strategy="cognitive">认知负荷</button>
        </div>
      </div>

      <div class="pop-row" id="strategyControlRow">
        <div id="strategyControl"></div>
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
        <div class="pop-label"><label id="ttsEngineLabel" for="ttsEngineSelect"></label></div>
        <select id="ttsEngineSelect" class="voice-select">
          <option value="native"></option>
          <option value="edge"></option>
          <option value="kokoro"></option>
          <option value="openai"></option>
        </select>
        <div id="ttsNativeFields">
          <label id="ttsVoiceLabel" for="voiceSelect"></label>
          <div class="voice-row">
            <select id="voiceSelect" class="voice-select"></select>
            <button class="icon-btn" id="previewVoiceBtn" type="button"></button>
          </div>
        </div>
        <div id="ttsEdgeFields" class="tts-engine-fields" hidden>
          <label id="ttsEdgeVoiceLabel" for="edgeVoiceSelect"></label>
          <div class="voice-row">
            <select id="edgeVoiceSelect" class="voice-select"></select>
            <button class="icon-btn" id="previewEdgeVoiceBtn" type="button"></button>
          </div>
          <details>
            <summary id="edgeAdvancedLabel"></summary>
            <label class="voice-row"><span id="edgeVersionLabel"></span><input id="edgeGecVersion" class="voice-select" type="text" maxlength="32" spellcheck="false"></label>
          </details>
        </div>
        <div id="ttsKokoroFields" class="tts-api-panel tts-engine-fields" hidden>
          <div><div class="tts-api-fields">
            <p id="kokoroStatus" class="tts-model-status tts-api-wide" role="status"></p>
            <label id="kokoroMirrorField" class="tts-api-wide"><span id="kokoroMirrorLabel"></span><input id="kokoroMirror" class="voice-select" type="url" autocomplete="off"></label>
            <div id="kokoroMirrorPresets" class="tts-api-wide tts-mirror-presets">
              <button id="kokoroOfficialBtn" class="icon-btn" type="button" data-mirror="https://huggingface.co"></button>
              <button id="kokoroHfMirrorBtn" class="icon-btn" type="button" data-mirror="https://hf-mirror.com"></button>
            </div>
            <progress id="kokoroProgress" class="tts-api-wide" max="100" aria-labelledby="kokoroStatus" hidden></progress>
            <div class="tts-api-actions tts-api-wide">
              <button id="kokoroDownloadBtn" class="icon-btn" type="button"></button>
              <button id="kokoroCancelBtn" class="icon-btn" type="button" hidden></button>
            </div>
            <div id="kokoroVoiceFields" class="tts-api-wide" hidden>
              <label id="kokoroVoiceLabel" for="kokoroVoiceSelect"></label>
              <div class="voice-row">
                <select id="kokoroVoiceSelect" class="voice-select"></select>
                <button class="icon-btn" id="previewKokoroVoiceBtn" type="button"></button>
              </div>
              <p id="kokoroPreviewError" class="tts-model-status" role="status" hidden></p>
              <div class="tts-api-actions"><button class="icon-btn" id="kokoroDeleteBtn" type="button"></button></div>
            </div>
          </div></div>
        </div>
        <div id="ttsApiFields" class="tts-api-panel" hidden>
          <div>
            <div class="tts-api-fields">
              <label class="tts-api-wide"><span id="ttsEndpointLabel"></span><input id="ttsEndpoint" class="voice-select" type="url" autocomplete="off"></label>
              <label><span id="ttsModelLabel"></span><input id="ttsModel" class="voice-select" type="text"></label>
              <label><span id="ttsApiVoiceLabel"></span><input id="ttsApiVoice" class="voice-select" type="text" aria-describedby="ttsApiHint"></label>
              <p id="ttsApiHint" class="tts-api-hint tts-api-wide"></p>
              <div class="tts-api-actions tts-api-wide">
                <button class="icon-btn" id="ttsKeyBtn" type="button"></button>
                <button class="icon-btn" id="previewApiVoiceBtn" type="button"></button>
              </div>
            </div>
          </div>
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

      <div class="pop-divider"></div>

      <div class="pop-row">
        <label style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text);cursor:pointer;">
          <span id="bionicLabel">英文仿生锚点（Bionic Bold）</span>
          <input type="checkbox" id="bionicCheck" style="accent-color:var(--accent);cursor:pointer;" />
        </label>
        <div id="bionicHint" style="font-size:11px;color:var(--muted);margin-top:6px;">加粗英文单词前段字母辅助视线锚定；导出笔记、摘录与朗读文本保持纯净原文</div>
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
    const readableFont = settings.fontFamily === 'atkinson' || settings.fontFamily === 'lexend';
    host.style.setProperty('--letter-spacing', readableFont ? '0.012em' : 'normal');
    host.style.setProperty('--font-size', `${settings.fontSize}px`);

    document.documentElement.style.setProperty('--cr-focus-accent', t.accent);
    document.documentElement.style.setProperty('--cr-focus-tint', t.focusTint);

    shadow.querySelectorAll('#themeDots .t-dot').forEach(el => {
      el.classList.toggle('active', el.dataset.theme === settings.theme);
    });
    $('fontSelect').value = settings.fontFamily;
  }

  function saveState() {
    if (!chrome.runtime?.id) {
      showToast(t('toastExtUpdated'));
      return;
    }
    try {
      // 计算当前阅读进度比例（用于兼容分块策略变化后的进度恢复）
      const total = chunks.length;
      const progressRatio = total > 1 ? currentIndex / (total - 1) : 1;
      
      chrome.storage.local.set({
        cr_settings: settings,
        [pageKey]: {
          title: pageTitle,
          currentIndex,
          totalChunks: chunks.length,
          progressRatio,
          anchoredParagraphIndex: primaryAnchorByChunk.get(currentIndex)?.index ?? -1,
          anchoredTextSnippet: primaryAnchorByChunk.get(currentIndex)?.snippet ?? '',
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
  function detectTtsLanguage(text, hint) {
    if (/[ぁ-ゟ゠-ヿｦ-ﾟ]/u.test(text)) return 'ja';
    if (/\p{Script=Hangul}/u.test(text)) return 'ko';
    if (/\p{Script=Han}/u.test(text)) return hint === 'ja' ? 'ja' : 'zh';
    if (/[œçùêëîïôû]/i.test(text) || /\b(?:bonjour|merci|avec|dans|vous|nous|pour|sont|cette|très|les|des|une|est)\b/i.test(text)) return 'fr';
    return hint === 'fr' ? 'fr' : 'en';
  }

  function getLocalVoices() {
    return (window.speechSynthesis?.getVoices() || []).filter(voice => voice.localService);
  }

  function populateVoices() {
    const select = $('voiceSelect');
    const voices = getLocalVoices().sort((a, b) => a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name));
    select.replaceChildren(new Option(t('voiceDefault'), ''));
    for (const voice of voices) select.append(new Option(`${voice.name} (${voice.lang})`, voice.voiceURI));
    select.value = settings.ttsVoiceURI;
    if (select.selectedIndex < 0) select.value = '';
  }

  const edgeGroups = {
    mandarin: ['zh-CN-XiaoxiaoNeural', 'zh-CN-YunxiNeural', 'zh-CN-YunjianNeural', 'zh-TW-HsiaoChenNeural'],
    cantonese: ['zh-HK-HiuGaaiNeural', 'zh-HK-WanLungNeural'],
    english: ['en-US-AriaNeural', 'en-US-GuyNeural', 'en-GB-SoniaNeural'],
    french: ['fr-FR-DeniseNeural', 'fr-FR-HenriNeural'],
    japanese: ['ja-JP-NanamiNeural'], korean: ['ko-KR-SunHiNeural']
  };
  const edgeDefaults = { zh: edgeGroups.mandarin[0], en: edgeGroups.english[0],
    fr: edgeGroups.french[0], ja: edgeGroups.japanese[0], ko: edgeGroups.korean[0] };
  const kokoroVoices = ['af_heart', 'af_bella', 'am_adam', 'am_michael', 'bf_emma', 'bm_george'];
  let modelStatus = { phase: 'unknown' };
  let subscribedToKokoro = false;
  let kokoroPreviewPending = false;

  function selectedEdgeVoice(language) {
    return Object.values(edgeGroups).flat().includes(settings.ttsEdgeVoice)
      ? settings.ttsEdgeVoice : edgeDefaults[language] || edgeDefaults.en;
  }

  function renderModelStatus() {
    const { phase, bytes, total, error } = modelStatus;
    const ready = phase === 'ready';
    const active = phase === 'downloading';
    const launch = phase === 'missing' || phase === 'error';
    const percent = total ? Math.min(99, Math.floor(100 * bytes / total)) : 0;
    const size = value => String(Math.round(value / 1e5) / 10) + ' MB';
    const text = $('kokoroStatus');
    text.classList.toggle('tts-model-ready', ready);
    text.textContent = ready ? t('kokoroReady') + ' · ' + size(bytes)
      : active ? t('kokoroProgress', { bytes: size(bytes), total: size(total), percent })
      : phase === 'deleting' ? t('kokoroDeleting')
      : phase === 'error' ? [t('kokoroError'), error].filter(Boolean).join(' · ') : t('kokoroSize');
    $('kokoroProgress').hidden = !active;
    $('kokoroProgress').value = percent;
    $('kokoroCancelBtn').hidden = !active;
    $('kokoroDownloadBtn').hidden = !launch;
    $('kokoroMirrorField').hidden = !launch;
    $('kokoroMirrorPresets').hidden = !launch;
    $('kokoroVoiceFields').hidden = !ready;
  }

  async function manageKokoro(type) {
    try {
      const result = await chrome.runtime.sendMessage({
        target: 'tts-background', type, mirror: settings.kokoroMirror
      });
      if (result?.ok && result.status) {
        updateModelStatus(result.status);
        return;
      }
      throw new Error(result?.error || t('kokoroError'));
    } catch (error) {
      modelStatus = { phase: 'error', revision: modelStatus.revision,
        error: error.message === t('kokoroError') ? undefined : error.message };
      renderModelStatus();
    }
  }

  function updateModelStatus(status) {
    if (status.revision < (modelStatus.revision ?? 0)) return;
    modelStatus = status;
    renderModelStatus();
  }

  function syncTtsSettings() {
    const mode = settings.ttsEngine;
    $('ttsApiFields').hidden = mode !== 'openai';
    $('ttsNativeFields').hidden = mode !== 'native';
    $('ttsEdgeFields').hidden = mode !== 'edge';
    $('ttsKokoroFields').hidden = mode !== 'kokoro';
    for (const [id, key] of Object.entries({
      ttsEngineLabel: 'engineLabel', ttsVoiceLabel: 'voiceLabel', previewVoiceBtn: 'previewBtn',
      ttsEndpointLabel: 'endpointLabel', ttsModelLabel: 'modelLabel', ttsApiVoiceLabel: 'apiVoiceLabel',
      ttsKeyBtn: 'keyLabel', previewApiVoiceBtn: 'previewBtn', ttsApiHint: 'apiVoiceHint',
      ttsEdgeVoiceLabel: 'voiceLabel', previewEdgeVoiceBtn: 'previewBtn', edgeAdvancedLabel: 'edgeAdvanced',
      edgeVersionLabel: 'edgeVersionLabel', kokoroMirrorLabel: 'kokoroMirror', kokoroDownloadBtn: 'kokoroDownload',
      kokoroCancelBtn: 'kokoroCancel', kokoroDeleteBtn: 'kokoroDelete', kokoroVoiceLabel: 'voiceLabel',
      previewKokoroVoiceBtn: kokoroPreviewPending ? 'kokoroSynthesizing' : 'previewBtn', kokoroOfficialBtn: 'kokoroOfficial', kokoroHfMirrorBtn: 'kokoroHfMirror'
    })) $(id).textContent = t(key);
    const engine = $('ttsEngineSelect');
    const labels = { native: 'engineNative', edge: 'engineEdge', kokoro: 'engineKokoro', openai: 'engineApi' };
    const hasOffscreen = chrome.runtime.getManifest().permissions.includes('offscreen');
    for (const option of engine.options) {
      option.textContent = t(labels[option.value]);
      option.disabled = !hasOffscreen && option.value !== 'native';
    }
    engine.value = mode;
    const edge = $('edgeVoiceSelect');
    edge.replaceChildren(new Option(t('edgeAuto'), 'auto'));
    for (const [language, voices] of Object.entries(edgeGroups)) {
      const group = document.createElement('optgroup');
      group.label = t(language);
      for (const voice of voices) {
        const name = voice.split('-')[2].replace(/Neural$/, '');
        const label = name === 'HiuGaai' ? t('hiugaai') : name === 'WanLung' ? t('wanlung') : name;
        group.append(new Option(label, voice));
      }
      edge.append(group);
    }
    edge.value = settings.ttsEdgeVoice;
    if (edge.selectedIndex < 0) edge.value = 'auto';
    $('edgeGecVersion').value = settings.edgeGecVersion;
    const kokoro = $('kokoroVoiceSelect');
    kokoro.replaceChildren(...kokoroVoices.map(voice => new Option(t(voice), voice)));
    kokoro.value = kokoroVoices.includes(settings.kokoroVoice) ? settings.kokoroVoice : 'af_heart';
    $('kokoroMirror').value = settings.kokoroMirror;
    renderModelStatus();
    if (mode === 'kokoro' && !subscribedToKokoro) {
      subscribedToKokoro = true;
      void manageKokoro('KOKORO_STATUS');
    }
    $('ttsEndpoint').value = settings.ttsEndpoint;
    $('ttsModel').value = settings.ttsModel;
    $('ttsApiVoice').value = settings.ttsApiVoice;
    populateVoices();
  }

  window.speechSynthesis?.addEventListener('voiceschanged', populateVoices);

  function articleTtsLanguage() {
    const sample = (chunks[currentIndex] || rawBlocks).slice(0, 5).map(node => node.textContent).join(' ');
    return detectTtsLanguage(sample, document.documentElement.lang.toLowerCase().split('-')[0]);
  }

  function cantoneseSystemVoice(voices) {
    const hasLocale = (voice, locale) => {
      const language = voice.lang.toLowerCase().replaceAll('_', '-');
      return language === locale || language.startsWith(locale + '-');
    };
    return voices.find(voice => hasLocale(voice, 'zh-hk') || hasLocale(voice, 'yue')
      || /cantonese|hiugaai|wanlung|sinji|粵語|粤语/i.test(voice.name))
      || voices.find(voice => hasLocale(voice, 'zh-tw'))
      || voices.find(voice => hasLocale(voice, 'zh-cn'));
  }

  function localUtterance(text, language, useDefault = false) {
    const fallback = ttsState.fallback || (ttsState.engine === 'edge' && ttsState.localSentence);
    const voices = getLocalVoices();
    const selected = !fallback && !useDefault && voices.find(voice => voice.voiceURI === settings.ttsVoiceURI);
    const desired = language.toLowerCase();
    const matching = (desired === 'zh-hk' && cantoneseSystemVoice(voices))
      || voices.find(voice => voice.lang.toLowerCase() === desired)
      || voices.find(voice => voice.lang.toLowerCase().split('-')[0] === desired.split('-')[0]);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = settings.ttsRate;
    const voice = selected || matching || voices.find(voice => voice.default) || voices[0];
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || language;
    return utterance;
  }

  async function requestTts(type, payload = {}) {
    try {
      return await chrome.runtime.sendMessage({
        target: 'tts-background', type, session: ttsState.session, ...payload
      });
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }

  async function sendTts(type, payload) {
    return (await requestTts(type, payload))?.ok === true;
  }

  async function requestPlayback(index, job, onStatus) {
    const response = await requestTts('TTS_PLAY', { index, job });
    if (!response?.ok) onStatus({ type: 'TTS_ERROR', index, error: response?.error });
  }

  function showSpeechFallback(engine, status, error, diagnostic) {
    if (engine === 'edge') {
      if (diagnostic) return showToast(t('edgeDiagnostic', { status }));
      if (status === 429) return showToast(t('edgeRateLimit'));
      if (status === 403) return showToast(t('edgeForbidden'));
      if (status) return showToast(t('edgeHttpError', { status }));
      if (error) return showToast(t('edgeErrorReason', { reason: error }));
    }
    if (engine === 'kokoro' && error) return showToast(t('kokoroFallback', { reason: error }));
    showToast(t('cloudFallback'));
  }

  function onTtsStatus(message) {
    if (message.target !== 'tts-reader') return;
    if (message.type === 'KOKORO_UPDATE') {
      updateModelStatus(message.status);
    } else if (message.session === ttsState.session) {
      ttsState.onOnlineStatus?.(message);
    }
  }

  chrome.runtime.onMessage.addListener(onTtsStatus);

  function speechJob(text, language) {
    const engine = ttsState.engine;
    const job = { engine, text, rate: settings.ttsRate };
    if (engine === 'edge') return { ...job, voice: selectedEdgeVoice(language), gecVersion: settings.edgeGecVersion };
    if (engine === 'kokoro') return { ...job, voice: settings.kokoroVoice || 'af_heart' };
    return { ...job, endpoint: settings.ttsEndpoint, model: settings.ttsModel, voice: settings.ttsApiVoice };
  }

  function supportsKokoro(text, language) {
    if (language === 'en') return true;
    const han = text.match(/\p{Script=Han}/gu)?.length || 0;
    const letters = text.match(/\p{Letter}/gu)?.length || 0;
    return language === 'zh' && han < letters / 2;
  }

  function speakLocally(text, language, done) {
    if (!window.speechSynthesis) {
      showToast(t('toastNoTTS'));
      if (ttsState.engine === 'edge' && ttsState.localSentence) continueTts(done);
      else stopSpeaking(true);
      return;
    }
    const session = ttsState.session;
    const begin = (retry = false) => {
      const synth = window.speechSynthesis;
      const utterance = localUtterance(text, language, retry);
      window.__crActiveUtterance = utterance;
      const active = () => ttsState.session === session && window.__crActiveUtterance === utterance;
      const finish = (error = false) => {
        if (!active()) return;
        clearTimeout(ttsState.startWatchdog);
        window.__crActiveUtterance = null;
        if (error && !retry) {
          synth.cancel();
          continueTts(() => begin(true));
        } else if (error) {
          showToast(t('toastVoiceUnavailable'));
          if (ttsState.engine === 'edge' && ttsState.localSentence) continueTts(done);
          else stopSpeaking(true);
        } else {
          continueTts(done);
        }
      };
      const checkStart = () => {
        if (!active()) return;
        if (ttsState.isPaused) ttsState.startWatchdog = setTimeout(checkStart, 4000);
        else finish(true);
      };
      ttsState.startWatchdog = setTimeout(checkStart, 4000);
      utterance.onstart = () => clearTimeout(ttsState.startWatchdog);
      utterance.onend = () => finish();
      utterance.onerror = () => finish(true);
      synth.speak(utterance);
    };
    begin();
  }

  function continueTts(action) {
    if (ttsState.isPaused) ttsState.pending = action;
    else action();
  }

  function setKokoroPreviewPending(pending) {
    kokoroPreviewPending = pending;
    const button = $('previewKokoroVoiceBtn');
    button.disabled = pending;
    button.textContent = t(pending ? 'kokoroSynthesizing' : 'previewBtn');
  }

  function previewSelectedVoice() {
    stopSpeaking(true);
    $('kokoroPreviewError').hidden = true;
    const engine = ttsState.engine = settings.ttsEngine;
    const language = articleTtsLanguage();
    const locale = engine === 'native'
      ? getLocalVoices().find(voice => voice.voiceURI === settings.ttsVoiceURI)?.lang || language
      : engine === 'edge' ? selectedEdgeVoice(language).slice(0, 5)
      : engine === 'kokoro' ? 'en'
      : settings.ttsApiVoice.match(/^[a-z]{2}-[A-Z]{2}(?=-)/)?.[0] || language;
    const samples = {
      'zh-HK': '你好，歡迎使用 ChunkReader 粵語自然語音朗讀。',
      zh: '你好，欢迎使用 ChunkReader 语音朗读。',
      en: 'Hello! This is a voice preview for ChunkReader.',
      fr: 'Bonjour ! Voici un aperçu de la voix de ChunkReader.',
      ja: 'こんにちは。ChunkReader の音声読み上げです。',
      ko: '안녕하세요. ChunkReader 음성 미리 듣기입니다.'
    };
    const text = engine === 'kokoro'
      ? 'Hello! This is Kokoro offline voice.'
      : samples[locale.toLowerCase() === 'zh-hk' ? 'zh-HK' : locale.split('-')[0]] || samples.en;
    if (engine === 'kokoro' && modelStatus.phase !== 'ready') {
      showToast(t('kokoroMissing'));
      return;
    }
    const session = ttsState.session = newTtsSession();
    const done = () => stopSpeaking(true);
    if (engine === 'native') {
      speakLocally(text, locale, done);
      return;
    }
    if (engine === 'kokoro') setKokoroPreviewPending(true);
    const status = ({ type, status: httpStatus, error, diagnostic }) => {
      if (ttsState.session !== session || ttsState.onOnlineStatus !== status) return;
      if (engine === 'kokoro') setKokoroPreviewPending(false);
      if (type === 'TTS_STARTED') return;
      ttsState.onOnlineStatus = null;
      if (type === 'TTS_ENDED') return done();
      if (engine === 'kokoro') {
        done();
        const feedback = $('kokoroPreviewError');
        feedback.textContent = error || t('kokoroError');
        feedback.hidden = false;
        return;
      }
      void sendTts('TTS_STOP');
      ttsState.engine = 'native';
      ttsState.fallback = true;
      showSpeechFallback(engine, httpStatus, error, diagnostic);
      speakLocally(text, locale, done);
    };
    ttsState.onOnlineStatus = status;
    void requestPlayback(0, speechJob(text, language), status);
  }

  function newTtsSession() {
    return Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  }

  function clearSpeechHighlights() {
    shadow.querySelectorAll('.cr-sentence-active').forEach(el => el.classList.remove('cr-sentence-active'));
    document.querySelectorAll('.cr-tts-active-block').forEach(el => el.classList.remove('cr-tts-active-block'));
  }

  function stopSpeaking(keepButtonIdle = true) {
    if (kokoroPreviewPending) setKokoroPreviewPending(false);
    if (ttsState.session && ttsState.engine !== 'native') void sendTts('TTS_STOP');
    ttsState.session = null;
    ttsState.onOnlineStatus = null;
    ttsState.pending = null;
    ttsState.localSentence = false;
    ttsState.fallback = false;
    clearTimeout(ttsState.startWatchdog);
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

  function splitTtsText(text) {
    return (text.match(/[^.!?。！？；;\n]+[.!?。！？；;]*|[.!?。！？；;]+/g) || [])
      .map(sentence => sentence.trim())
      .filter(sentence => /[^.!?。！？；;\s]/.test(sentence));
  }

  function speakableText(block, isInPlace) {
    if (block.tagName === 'PRE') return t('toastCodeDesc');
    if (block.matches('figure, img')) {
      const alt = block.querySelector('figcaption')?.innerText.trim() || block.alt || '';
      return alt ? t('toastImageAlt', { alt }) : t('toastImageDesc');
    }
    if (block.tagName === 'TABLE') {
      return isInPlace ? t('toastInPlaceTable') : t('toastTableDesc', { n: block.rows.length });
    }
    return block.innerText ?? block.textContent;
  }

  // 与 splitTtsText 完全一致的句边界规则，返回带字符偏移的句区间（供渲染期 DOM 映射与测试复用）
  function sentenceRangesFromText(source, startIndex = 0) {
    const ranges = [];
    const pattern = /[^.!?。！？；;\n]+[.!?。！？；;]*|[.!?。！？；;]+/g;
    let match;
    let index = startIndex;
    while ((match = pattern.exec(source)) !== null) {
      const raw = match[0];
      const text = raw.trim();
      if (!/[^.!?。！？；;\s]/.test(text)) continue;
      const start = match.index + (raw.length - raw.trimStart().length);
      ranges.push({ index: index++, start, end: start + text.length, text });
    }
    return ranges;
  }

  // 将段落内每个自然句包裹为 <span class="cr-sentence" data-sentence-index>，跳过 pre/code 文本，保持原排版流
  function wrapBlockSentenceSpans(block, startIndex = 0) {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return node.parentElement?.closest('pre, code') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    const parts = [];
    let source = '';
    while (walker.nextNode()) {
      const node = walker.currentNode;
      parts.push({ node, start: source.length });
      source += node.nodeValue;
    }
    const ranges = sentenceRangesFromText(source, startIndex);
    // 逆序包裹，保证先处理的切分不影响更早区间的偏移
    for (let r = ranges.length - 1; r >= 0; r--) {
      const range = ranges[r];
      for (let i = parts.length - 1; i >= 0; i--) {
        const part = parts[i];
        const from = Math.max(range.start, part.start);
        const to = Math.min(range.end, part.start + part.node.nodeValue.length);
        if (from >= to) continue;
        const domRange = document.createRange();
        domRange.setStart(part.node, from - part.start);
        domRange.setEnd(part.node, to - part.start);
        const span = document.createElement('span');
        span.className = 'cr-sentence';
        span.dataset.sentenceIndex = range.index;
        domRange.surroundContents(span);
      }
    }
    return startIndex + ranges.length;
  }

  // 渲染期对卡片内所有可读块建立全局句索引（与 TTS 播放索引一一对应），幂等
  function wrapCardSentences(root) {
    if (!root || root.querySelector('[data-sentence-index]')) return;
    const selector = 'h1, h2, h3, h4, p, li, blockquote, pre, figure, img, table';
    const blocks = Array.from(root.querySelectorAll(selector)).filter(block => {
      const parentBlock = block.parentElement.closest(selector);
      return !parentBlock || !root.contains(parentBlock);
    });
    let index = 0;
    (blocks.length ? blocks : [root]).forEach(block => {
      if (block.matches('pre, figure, img, table')) {
        block.classList.add('cr-sentence-block');
        block.setAttribute('data-sentence-index', index++);
        return;
      }
      index = wrapBlockSentenceSpans(block, index);
    });
  }

  // 英文仿生锚点：仅对长度 ≥3 的纯拉丁字母单词加粗前约 40% 字母（纯函数，便于单测）
  function bionicWordHtml(word) {
    if (!/^[A-Za-z]{3,}$/.test(word)) return word;
    const count = Math.max(1, Math.ceil(word.length * 0.4));
    return '<b class="cr-bionic">' + word.slice(0, count) + '</b>' + word.slice(count);
  }

  // 视图层应用 Bionic Bold：跳过 pre/code/链接/公式与 CJK 邻接词，仅改 DOM 展示，
  // textContent 保持不变，导出/摘录/TTS 文本天然纯净
  function applyBionicToRoot(root) {
    if (!root || !settings.bionicBold) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.parentElement?.closest('pre, code, a, kbd, samp, math, annotation, .cr-bionic')) return NodeFilter.FILTER_REJECT;
        return /[A-Za-z]{3,}/.test(node.textContent) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const text = node.textContent;
      const fragment = document.createDocumentFragment();
      const pattern = /[A-Za-z]+/g;
      let last = 0;
      let match;
      while ((match = pattern.exec(text)) !== null) {
        const word = match[0];
        if (word.length < 3) continue;
        const before = text[match.index - 1] || '';
        const after = text[match.index + word.length] || '';
        if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(before + after)) continue;
        if (match.index > last) fragment.appendChild(document.createTextNode(text.slice(last, match.index)));
        const count = Math.max(1, Math.ceil(word.length * 0.4));
        const bold = document.createElement('b');
        bold.className = 'cr-bionic';
        bold.textContent = word.slice(0, count);
        fragment.appendChild(bold);
        fragment.appendChild(document.createTextNode(word.slice(count)));
        last = match.index + word.length;
      }
      if (last === 0) return;
      if (last < text.length) fragment.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(fragment, node);
    });
  }

  function prepareSpeakableSentencesForContainer(root) {
    if (!root) return [];
    wrapCardSentences(root);
    const byIndex = new Map();
    root.querySelectorAll('[data-sentence-index]').forEach(el => {
      const idx = Number(el.dataset.sentenceIndex);
      if (!byIndex.has(idx)) byIndex.set(idx, []);
      byIndex.get(idx).push(el);
    });
    return Array.from(byIndex.keys()).sort((a, b) => a - b).map(idx => {
      const els = byIndex.get(idx);
      const el = els[0];
      const text = el.classList.contains('cr-sentence-block')
        ? speakableText(el, false).trim()
        : els.map(part => part.textContent).join('').trim();
      return { text, el, els };
    }).filter(item => item.text);
  }

  function prepareSpeakableSentencesForInPlace(nodes) {
    return nodes.flatMap(el => splitTtsText(speakableText(el, true)).map(text => ({ text, el, isInPlace: true })));
  }

  function speakFromSentence(startIdx = 0, fallback = false) {
    stopSpeaking(false);
    const session = ttsState.session = newTtsSession();
    ttsState.engine = fallback ? 'native' : settings.ttsEngine;
    ttsState.fallback = fallback;
    ttsState.isSpeaking = true;
    const button = $('speakBtn');
    button.textContent = t('stopBtn');
    button.classList.add('speaking');

    const card = settings.cardLayout === 'paged' ? pagedCardEl : stageScrollEl.querySelectorAll('.scroll-card')[currentIndex];
    const sentences = settings.mode === 'card' ? prepareSpeakableSentencesForContainer(card)
      : prepareSpeakableSentencesForInPlace(chunks[currentIndex]);
    if (!sentences.length) {
      stopSpeaking(true);
      showToast(t('toastNoText'));
      return;
    }

    const language = articleTtsLanguage();
    const languageFor = text => detectTtsLanguage(text, language);
    let explainedKokoroLanguage = false;
    const kokoroCanRead = text => supportsKokoro(text, languageFor(text));
    ttsState.keepAliveTimer = setInterval(() => {
      const synth = window.speechSynthesis;
      if ((ttsState.engine === 'native' || ttsState.localSentence) && synth?.speaking && !synth.paused && !ttsState.isPaused) {
        synth.pause();
        synth.resume();
      }
    }, 10000);

    function playNext(index) {
      if (ttsState.session !== session) return;

      if (index >= sentences.length) {
        clearSpeechHighlights();
        if (settings.ttsAutoNext && currentIndex < chunks.length - 1) {
          goToChunk(currentIndex + 1, 'next', true, true);
        } else {
          stopSpeaking(true);
          showToast(t('toastReadDone'));
        }
        return;
      }

      ttsState.sentenceIndex = index;
      const { text, el, els, isInPlace } = sentences[index];
      lastFocusSentence = { chunkIndex: currentIndex, index: isInPlace ? null : index, text };
      clearSpeechHighlights();
      if (isInPlace) {
        el.classList.add('cr-tts-active-block');
      } else {
        (els || [el]).forEach(part => part.classList.add('cr-sentence-active'));
        const paragraph = el.closest('h1, h2, h3, h4, p, li, blockquote, pre, figure, img, table');
        const paraIdx = anchorParagraphs(activeReaderCard()).indexOf(paragraph);
        if (paraIdx >= 0) setPrimaryAnchor(currentIndex, paraIdx);
      }
      el.scrollIntoView({ behavior: 'smooth', block: isInPlace ? 'center' : 'nearest' });
      const done = () => playNext(index + 1);
      const locale = languageFor(text);
      ttsState.localSentence = ttsState.engine === 'kokoro' && !kokoroCanRead(text);
      if (ttsState.localSentence && !explainedKokoroLanguage) {
        explainedKokoroLanguage = true;
        showToast(t('kokoroLanguage'));
      }
      if (ttsState.engine === 'native' || ttsState.localSentence) {
        speakLocally(text, locale, done);
        return;
      }

      const job = speechJob(text, locale);
      const status = ({ type, index: completedIndex, status: httpStatus, error, diagnostic }) => {
        if (ttsState.session !== session || ttsState.onOnlineStatus !== status || completedIndex !== index) return;
        if (type === 'TTS_STARTED') return;
        ttsState.onOnlineStatus = null;
        if (type === 'TTS_ENDED') {
          continueTts(done);
          return;
        }
        showSpeechFallback(job.engine, httpStatus, error, diagnostic);
        if (job.engine === 'edge') {
          ttsState.localSentence = true;
          const voiceLocale = job.voice.split('-').slice(0, 2).join('-');
          continueTts(() => speakLocally(text, voiceLocale, done));
          return;
        }
        void sendTts('TTS_STOP');
        ttsState.engine = 'native';
        ttsState.fallback = true;
        continueTts(() => speakLocally(text, locale, done));
      };
      ttsState.onOnlineStatus = status;
      void requestPlayback(index, job, status);
      const next = sentences[index + 1];
      if (next && (ttsState.engine !== 'kokoro' || kokoroCanRead(next.text))) void sendTts('TTS_PREFETCH', {
        index: index + 1, job: speechJob(next.text, languageFor(next.text))
      });
    }

    playNext(Math.min(startIdx, sentences.length - 1));
  }

  function toggleSpeechPause() {
    if (!ttsState.isSpeaking) return;
    const paused = ttsState.isPaused = !ttsState.isPaused;
    if (ttsState.engine !== 'native' && !ttsState.localSentence) {
      const session = ttsState.session;
      void sendTts(paused ? 'TTS_PAUSE' : 'TTS_RESUME').then(ok => {
        if (!ok && !paused && session === ttsState.session && !ttsState.isPaused) {
          restartSpeechAtCurrentSentence();
        }
      });
    } else if (paused) {
      window.speechSynthesis?.pause();
    } else {
      window.speechSynthesis?.resume();
    }
    $('speakBtn').textContent = t(paused ? 'resumeBtn' : 'stopBtn');
    if (!paused && ttsState.pending) {
      const action = ttsState.pending;
      ttsState.pending = null;
      action();
    }
  }

  $('speakBtn').addEventListener('click', () => {
    if (ttsState.isSpeaking) toggleSpeechPause();
    else speakFromSentence();
  });

  // 点击任意句「从本句朗读」：捕获阶段拦截，避免触发滚动卡片翻块；不影响划词选中与链接/图片点击
  function onSentenceClick(event) {
    if (settings.mode !== 'card') return;
    const el = event.target.closest('.cr-sentence, .cr-sentence-block');
    if (!el || event.target.closest('a, button, img, input, select, textarea')) return;
    const selection = window.getSelection();
    if (!event.altKey && selection && !selection.isCollapsed) return;
    event.stopPropagation();
    event.preventDefault();
    // 点击即更新主锚点到该句所在段落
    const paragraph = el.closest('h1, h2, h3, h4, p, li, blockquote, pre, figure, img, table');
    const card = el.closest('.scroll-card');
    const chunkIdx = card ? Number(card.dataset.idx) : currentIndex;
    const paraIdx = anchorParagraphs(card || pagedCardEl).indexOf(paragraph);
    if (paraIdx >= 0) setPrimaryAnchor(chunkIdx, paraIdx);
    speakFromSentence(Number(el.dataset.sentenceIndex), ttsState.fallback);
  }
  pagedCardEl.addEventListener('click', onSentenceClick, true);
  stageScrollEl.addEventListener('click', onSentenceClick, true);

  // ==================== 7.5 Drift Guard 走神召回守卫 ====================
  let driftHiddenAt = 0;
  let driftSnapshot = null;
  let lastFocusSentence = null;
  let driftBannerTimer = null;
  let driftFadeTimer = null;
  let driftPulseTimer = null;

  function shouldShowDriftGuard(hiddenAt, now, threshold = 45000) {
    return hiddenAt > 0 && now - hiddenAt > threshold;
  }

  function driftSnippet(text, limit = 36) {
    const trimmed = (text || '').trim();
    return trimmed.length > limit ? trimmed.slice(0, limit) + '…' : trimmed;
  }

  function onSentenceHover(event) {
    const el = event.target.closest('.cr-sentence, .cr-sentence-block');
    if (!el) return;
    const card = el.closest('.scroll-card');
    lastFocusSentence = {
      chunkIndex: card ? Number(card.dataset.idx) : currentIndex,
      index: Number(el.dataset.sentenceIndex),
      text: el.textContent
    };
  }
  pagedCardEl.addEventListener('mouseover', onSentenceHover);
  stageScrollEl.addEventListener('mouseover', onSentenceHover);

  function captureDriftSnapshot() {
    if (lastFocusSentence) return lastFocusSentence;
    const card = settings.mode === 'card'
      ? (settings.cardLayout === 'paged' ? pagedCardEl : stageScrollEl.querySelectorAll('.scroll-card')[currentIndex])
      : null;
    const first = card?.querySelector('[data-sentence-index]');
    const source = first ? first.textContent : (chunks[currentIndex]?.[0]?.textContent || '');
    return {
      chunkIndex: currentIndex,
      index: first ? Number(first.dataset.sentenceIndex) : null,
      text: splitTtsText(source)[0] || source
    };
  }

  function hideDriftGuardBanner() {
    clearTimeout(driftBannerTimer);
    clearTimeout(driftFadeTimer);
    $('driftBanner').classList.add('hidden');
    $('driftBanner').classList.remove('fading');
  }

  function locateDriftSentence(snapshot) {
    if (snapshot.chunkIndex !== currentIndex) goToChunk(snapshot.chunkIndex, 'none', true);
    const jump = () => {
      if (settings.mode !== 'card') {
        chunks[currentIndex]?.[0]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const card = settings.cardLayout === 'paged' ? pagedCardEl : stageScrollEl.querySelectorAll('.scroll-card')[currentIndex];
      if (!card) return;
      const parts = snapshot.index != null ? card.querySelectorAll(`[data-sentence-index="${snapshot.index}"]`) : [];
      (parts[0] || card).scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (parts.length) {
        parts.forEach(part => part.classList.add('cr-sentence-pulse'));
        clearTimeout(driftPulseTimer);
        driftPulseTimer = setTimeout(() => parts.forEach(part => part.classList.remove('cr-sentence-pulse')), 1700);
      }
    };
    setTimeout(jump, 200);
  }

  function showDriftGuardBanner(snapshot) {
    $('driftText').textContent = t('driftWelcome', {
      x: snapshot.chunkIndex + 1, y: chunks.length, snippet: driftSnippet(snapshot.text)
    });
    $('driftLocateBtn').textContent = t('driftLocate');
    $('driftCloseBtn').textContent = t('driftClose');
    const banner = $('driftBanner');
    banner.classList.remove('hidden', 'fading');
    clearTimeout(driftBannerTimer);
    clearTimeout(driftFadeTimer);
    driftBannerTimer = setTimeout(() => {
      banner.classList.add('fading');
      driftFadeTimer = setTimeout(() => banner.classList.add('hidden'), 500);
    }, 12000);
    $('driftLocateBtn').onclick = () => {
      hideDriftGuardBanner();
      locateDriftSentence(snapshot);
    };
    $('driftCloseBtn').onclick = hideDriftGuardBanner;
  }

  function onVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      driftHiddenAt = Date.now();
      driftSnapshot = captureDriftSnapshot();
    } else if (shouldShowDriftGuard(driftHiddenAt, Date.now())) {
      showDriftGuardBanner(driftSnapshot || captureDriftSnapshot());
    }
  }
  document.addEventListener('visibilitychange', onVisibilityChange);

  // ==================== 7.6 真实阅读锚点（Anchor Marker） ====================
  function anchorTextSnippet(text, limit = 40) {
    return (text || '').replace(/\s+/g, ' ').trim().slice(0, limit);
  }

  // 滚动静止时只取最靠近视口 45% 高度线的一个可见段落，避免整屏段落抢占主锚点
  function pickPrimaryAnchorIndex(rects, viewportHeight) {
    const focusLine = viewportHeight * 0.45;
    let bestIdx = -1;
    let bestDist = Infinity;
    rects.forEach((rect, idx) => {
      if (!rect || rect.height <= 0 || rect.bottom <= 0 || rect.top >= viewportHeight) return;
      const dist = Math.abs(rect.top + rect.height / 2 - focusLine);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }

  // 恢复进度时优先用文本指纹命中同一段（字号/分块变化后索引可能漂移），回退旧索引
  function findAnchorParagraphIndex(texts, snippet, fallbackIndex = -1) {
    if (snippet) {
      const idx = texts.findIndex(text => anchorTextSnippet(text) === snippet);
      if (idx >= 0) return idx;
    }
    return fallbackIndex >= 0 && fallbackIndex < texts.length ? fallbackIndex : -1;
  }

  function activeReaderCard() {
    if (settings.mode !== 'card') return null;
    return settings.cardLayout === 'paged' ? pagedCardEl : stageScrollEl.querySelectorAll('.scroll-card')[currentIndex];
  }

  function anchorParagraphs(card) {
    if (!card) return [];
    const selector = 'h1, h2, h3, h4, p, li, blockquote, pre, figure, img, table';
    return Array.from(card.querySelectorAll(selector)).filter(block => {
      const parentBlock = block.parentElement.closest(selector);
      return !parentBlock || !card.contains(parentBlock);
    });
  }

  function applyAnchorMarks(card, chunkIdx) {
    if (!card) return;
    const paragraphs = anchorParagraphs(card);
    const marks = anchoredMarks.get(chunkIdx);
    if (marks) marks.forEach(idx => paragraphs[idx]?.classList.add('cr-paragraph-anchored'));
    const primary = primaryAnchorByChunk.get(chunkIdx);
    if (primary) paragraphs[primary.index]?.classList.add('cr-paragraph-primary-anchor');
  }

  // 主锚点仅在明确行为（朗读到该句/点击该句/摘录/滚动静止）时更新
  function setPrimaryAnchor(chunkIdx, paraIdx) {
    if (paraIdx < 0) return;
    const card = settings.cardLayout === 'scroll'
      ? stageScrollEl.querySelectorAll('.scroll-card')[chunkIdx]
      : (chunkIdx === currentIndex ? pagedCardEl : null);
    const paragraphs = anchorParagraphs(card);
    const paragraph = paragraphs[paraIdx];
    const prev = primaryAnchorByChunk.get(chunkIdx);
    const snippet = paragraph ? anchorTextSnippet(paragraph.textContent)
      : (prev?.index === paraIdx ? prev.snippet : '');
    primaryAnchorByChunk.set(chunkIdx, { index: paraIdx, snippet });
    if (card) {
      paragraphs.forEach(p => p.classList.remove('cr-paragraph-primary-anchor'));
      paragraph?.classList.add('cr-paragraph-primary-anchor');
    }
    markParagraphAnchored(chunkIdx, paraIdx);
    saveState();
  }

  function markParagraphAnchored(chunkIdx, paraIdx) {
    if (paraIdx < 0) return;
    let marks = anchoredMarks.get(chunkIdx);
    if (!marks) {
      marks = new Set();
      anchoredMarks.set(chunkIdx, marks);
    }
    if (marks.has(paraIdx)) return;
    marks.add(paraIdx);
    if (paraIdx > (anchoredByChunk.get(chunkIdx) ?? -1)) anchoredByChunk.set(chunkIdx, paraIdx);
    if (chunkIdx === currentIndex) {
      anchorParagraphs(activeReaderCard())[paraIdx]?.classList.add('cr-paragraph-anchored');
    }
    saveState();
  }

  // 视口停留累计超过 2.5 秒的段落视为「真实读过」
  const anchorDwellTimer = setInterval(() => {
    if (document.visibilityState === 'hidden' || settings.mode !== 'card') return;
    const card = activeReaderCard();
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const top = Math.max(rect.top, 0);
    const bottom = Math.min(rect.bottom, window.innerHeight);
    anchorParagraphs(card).forEach((paragraph, idx) => {
      if (anchoredMarks.get(currentIndex)?.has(idx)) return;
      const r = paragraph.getBoundingClientRect();
      if (r.height <= 0 || r.bottom <= top || r.top >= bottom) return;
      const key = currentIndex + ':' + idx;
      const dwell = (anchorDwell.get(key) || 0) + 500;
      anchorDwell.set(key, dwell);
      if (dwell >= 2500) markParagraphAnchored(currentIndex, idx);
    });
    // 滚动静止超过 2.5 秒：只取最靠近视口 45% 高度线的那一个可见段落作为主锚点
    if (lastScrollAt > 0 && !ttsState.isSpeaking && Date.now() > primaryIdleSuppressedUntil && Date.now() - lastScrollAt > 2500) {
      const paragraphs = anchorParagraphs(card);
      const idx = pickPrimaryAnchorIndex(paragraphs.map(p => p.getBoundingClientRect()), window.innerHeight);
      if (idx >= 0 && idx !== primaryAnchorByChunk.get(currentIndex)?.index) setPrimaryAnchor(currentIndex, idx);
    }
  }, 500);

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
      if (node && typeof node.removeAttribute === 'function') {
        node.removeAttribute('data-cr-chunk');
        node.removeAttribute('data-cr-state');
        node.removeAttribute('data-cr-pos');
      }
      if (node?.classList) {
        node.classList.remove('cr-tts-active-block');
      }
      if (node) {
        node.onclick = null;
      }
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
      wrapCardSentences(card);
      applyBionicToRoot(card);
      applyAnchorMarks(card, Number(card.dataset.idx));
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
        wrapCardSentences(pagedCardEl);
        applyBionicToRoot(pagedCardEl);
        applyAnchorMarks(pagedCardEl, currentIndex);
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
        wrapCardSentences(pagedCardEl);
        applyBionicToRoot(pagedCardEl);
        applyAnchorMarks(pagedCardEl, currentIndex);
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

    const session = ttsState.session;
    if (session && !autoContinueSpeech) {
      stopSpeaking(true);
    }

    currentIndex = nextIdx;
    const afterRender = () => {
      if (session && session === ttsState.session && autoContinueSpeech) {
        continueTts(() => speakFromSentence(0, ttsState.fallback));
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
  pagedCardEl.addEventListener('scroll', () => { lastScrollAt = Date.now(); }, { passive: true });
  stageScrollEl.addEventListener('scroll', () => {
    lastScrollAt = Date.now();
    if (scrollTicking || settings.mode !== 'card' || settings.cardLayout !== 'scroll') return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      // Scroll-to-bottom fallback: if near bottom, snap to last chunk
      const nearBottom = stageScrollEl.scrollTop + stageScrollEl.clientHeight >= stageScrollEl.scrollHeight - 24;
      if (nearBottom && currentIndex !== chunks.length - 1) {
        currentIndex = chunks.length - 1;
        stageScrollEl.querySelectorAll('.scroll-card').forEach((c, i) => {
          c.classList.toggle('active', i === currentIndex);
        });
        updateProgressUI();
        saveState();
        scrollTicking = false;
        return;
      }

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
  function closeSettingsOnOutsideClick(event) {
    const path = event.composedPath();
    const inside = event.currentTarget === shadow ? popoverEl : host;
    if (!path.includes(inside)) popoverEl.classList.remove('open');
  }
  shadow.addEventListener('click', closeSettingsOnOutsideClick);
  document.addEventListener('click', closeSettingsOnOutsideClick);

  shadow.querySelectorAll('#themeDots .t-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      settings.theme = dot.dataset.theme;
      applyThemeAndFont();
      saveState();
    });
  });

  $('fontSelect').addEventListener('change', (e) => {
    settings.fontFamily = e.target.value;
    applyThemeAndFont();
    saveState();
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

  // ==================== 分块策略切换 ====================
  function updateStrategyControl() {
    const control = $('strategyControl');
    const strategy = settings.chunkStrategy;
    
    // Sync first-level strategy buttons active state
    shadow.querySelectorAll('#strategySwitch .pill-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.strategy === strategy);
    });
    
    // Show/hide chunk size slider based on strategy
    const chunkSizeRow = popRange.closest('.pop-row');
    chunkSizeRow.style.display = (strategy === 'units' || strategy === 'semantic') ? '' : 'none';
    
    let html = '';
    
    if (strategy === 'viewport') {
      html = `
        <div class="strategy-label">${t('viewportRatioLabel')}</div>
        <div class="capsule-row">
          <button class="strategy-capsule ${settings.viewportRatio === 0.45 ? 'active' : ''}" data-ratio="0.45">${t('viewportLight')}</button>
          <button class="strategy-capsule ${settings.viewportRatio === 0.65 ? 'active' : ''}" data-ratio="0.65">${t('viewportComfort')}</button>
          <button class="strategy-capsule ${settings.viewportRatio === 0.85 ? 'active' : ''}" data-ratio="0.85">${t('viewportFull')}</button>
          <button class="strategy-capsule ${settings.viewportRatio === 1.00 ? 'active' : ''}" data-ratio="1.00">${t('viewportMax')}</button>
        </div>
      `;
    } else if (strategy === 'semantic') {
      html = `
        <div class="strategy-label">${t('semanticGranularityLabel')}</div>
        <div class="capsule-row">
          <button class="strategy-capsule ${settings.semanticGranularity === 'fine' ? 'active' : ''}" data-granularity="fine">${t('semanticFine')}</button>
          <button class="strategy-capsule ${settings.semanticGranularity === 'balanced' ? 'active' : ''}" data-granularity="balanced">${t('semanticBalanced')}</button>
          <button class="strategy-capsule ${settings.semanticGranularity === 'broad' ? 'active' : ''}" data-granularity="broad">${t('semanticBroad')}</button>
        </div>
      `;
    } else if (strategy === 'cognitive') {
      html = `
        <div class="strategy-label">${t('cognitiveLoadLabel')}</div>
        <div class="capsule-row">
          <button class="strategy-capsule ${settings.cognitiveLoad === 'light' ? 'active' : ''}" data-load="light">${t('cognitiveLight')}</button>
          <button class="strategy-capsule ${settings.cognitiveLoad === 'balanced' ? 'active' : ''}" data-load="balanced">${t('cognitiveBalanced')}</button>
          <button class="strategy-capsule ${settings.cognitiveLoad === 'deep' ? 'active' : ''}" data-load="deep">${t('cognitiveDeep')}</button>
        </div>
      `;
    }
    
    control.innerHTML = html;
    
    // Bind capsule events
    control.querySelectorAll('.strategy-capsule').forEach(capsule => {
      capsule.addEventListener('click', () => {
        const ratio = chunks.length > 1 ? currentIndex / (chunks.length - 1) : 0;
        
        if (capsule.dataset.ratio) {
          settings.viewportRatio = parseFloat(capsule.dataset.ratio);
        } else if (capsule.dataset.granularity) {
          settings.semanticGranularity = capsule.dataset.granularity;
        } else if (capsule.dataset.load) {
          settings.cognitiveLoad = capsule.dataset.load;
        }
        
        chunks = buildChunks(rawBlocks, settings.chunkSize);
        currentIndex = Math.min(Math.round(ratio * (chunks.length - 1)), chunks.length - 1);
        renderProgressNodes();
        if (settings.cardLayout === 'scroll') buildScrollStage();
        goToChunk(currentIndex, 'none', true);
        updateStrategyControl();
        saveState();
      });
    });
  }

  // Strategy switch buttons
  shadow.querySelectorAll('#strategySwitch .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      shadow.querySelectorAll('#strategySwitch .pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      const ratio = chunks.length > 1 ? currentIndex / (chunks.length - 1) : 0;
      settings.chunkStrategy = btn.dataset.strategy;
      
      chunks = buildChunks(rawBlocks, settings.chunkSize);
      currentIndex = Math.min(Math.round(ratio * (chunks.length - 1)), chunks.length - 1);
      renderProgressNodes();
      if (settings.cardLayout === 'scroll') buildScrollStage();
      goToChunk(currentIndex, 'none', true);
      updateStrategyControl();
      saveState();
    });
  });

  // Initialize strategy control
  updateStrategyControl();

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
  function restartSpeechAtCurrentSentence() {
    if (ttsState.isSpeaking) speakFromSentence(ttsState.sentenceIndex, ttsState.fallback);
  }

  popRateRange.addEventListener('change', () => {
    saveState();
    restartSpeechAtCurrentSentence();
  });

  shadow.querySelectorAll('.speed-capsule').forEach(capsule => {
    capsule.addEventListener('click', () => {
      const rate = parseFloat(capsule.dataset.rate);
      settings.ttsRate = rate;
      syncSpeedUI(rate);
      showToast(t('toastSpeedChanged', { n: rate.toFixed(1) }));
      saveState();
      restartSpeechAtCurrentSentence();
    });
  });

  $('ttsEngineSelect').addEventListener('change', event => {
    stopSpeaking();
    settings.ttsEngine = event.target.value;
    syncTtsSettings();
    saveState();
  });

  for (const id of ['ttsEndpoint', 'ttsModel', 'ttsApiVoice']) {
    $(id).addEventListener('change', () => {
      stopSpeaking();
      settings[id] = $(id).value.trim();
      saveState();
    });
  }

  $('ttsKeyBtn').addEventListener('click', () => sendTts('TTS_KEY_SETTINGS'));
  $('voiceSelect').addEventListener('change', (event) => {
    settings.ttsVoiceURI = event.target.value;
    saveState();
    previewSelectedVoice();
  });
  $('previewVoiceBtn').addEventListener('click', previewSelectedVoice);
  $('previewApiVoiceBtn').addEventListener('click', previewSelectedVoice);
  $('previewEdgeVoiceBtn').addEventListener('click', previewSelectedVoice);
  $('previewKokoroVoiceBtn').addEventListener('click', previewSelectedVoice);
  for (const [id, key] of [['edgeVoiceSelect', 'ttsEdgeVoice'], ['kokoroVoiceSelect', 'kokoroVoice'], ['kokoroMirror', 'kokoroMirror']]) {
    $(id).addEventListener('change', event => {
      if (key !== 'kokoroMirror') stopSpeaking();
      settings[key] = event.target.value.trim();
      saveState();
    });
  }
  $('edgeGecVersion').addEventListener('change', event => {
    const version = event.target.value.trim();
    if (/^2-\d+(?:\.\d+){3}$/.test(version)) {
      stopSpeaking();
      settings.edgeGecVersion = version;
      saveState();
    } else {
      event.target.value = settings.edgeGecVersion;
      showToast(t('edgeVersionInvalid'));
    }
  });
  for (const button of $('kokoroMirrorPresets').querySelectorAll('button')) {
    button.addEventListener('click', () => {
      settings.kokoroMirror = button.dataset.mirror;
      $('kokoroMirror').value = settings.kokoroMirror;
      saveState();
    });
  }
  $('kokoroDownloadBtn').addEventListener('click', () => manageKokoro('KOKORO_DOWNLOAD'));
  $('kokoroCancelBtn').addEventListener('click', () => manageKokoro('KOKORO_CANCEL'));
  $('kokoroDeleteBtn').addEventListener('click', () => {
    stopSpeaking();
    void manageKokoro('KOKORO_DELETE');
  });
  $('autoNextCheck').addEventListener('change', (e) => {
    settings.ttsAutoNext = e.target.checked;
    saveState();
  });

  $('bionicCheck').addEventListener('change', (e) => {
    settings.bionicBold = e.target.checked;
    saveState();
    if (settings.mode !== 'card') return;
    if (settings.cardLayout === 'scroll') {
      const scrollTop = stageScrollEl.scrollTop;
      buildScrollStage();
      renderCardMode('none', false);
      stageScrollEl.scrollTop = scrollTop;
    } else {
      const scrollTop = pagedCardEl.scrollTop;
      renderCardMode('none', false);
      pagedCardEl.scrollTop = scrollTop;
    }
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
      const paragraphs = anchorParagraphs(activeReaderCard());
      paragraphs.forEach((_, idx) => markParagraphAnchored(currentIndex, idx));
      // 摘录时主锚点取最靠近视口 45% 高度线的可见段落
      const primaryIdx = pickPrimaryAnchorIndex(paragraphs.map(p => p.getBoundingClientRect()), window.innerHeight);
      if (primaryIdx >= 0) setPrimaryAnchor(currentIndex, primaryIdx);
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
    const active = shadow.activeElement || document.activeElement;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(active?.tagName) || active?.isContentEditable) return;
    if (active?.tagName === 'BUTTON' && [' ', 'Enter'].includes(e.key)) return;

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
      if (ttsState.isSpeaking) {
        toggleSpeechPause();
        showToast(t(ttsState.isPaused ? 'pauseBtn' : 'resumeBtn'));
      }
    } else if (e.key === '[') {
      e.preventDefault();
      settings.ttsRate = Math.max(0.5, Math.round((settings.ttsRate - 0.1) * 10) / 10);
      syncSpeedUI(settings.ttsRate);
      showToast(t('toastSpeedChanged', { n: settings.ttsRate.toFixed(1) }));
      saveState();
      restartSpeechAtCurrentSentence();
    } else if (e.key === ']') {
      e.preventDefault();
      settings.ttsRate = Math.min(2.5, Math.round((settings.ttsRate + 0.1) * 10) / 10);
      syncSpeedUI(settings.ttsRate);
      showToast(t('toastSpeedChanged', { n: settings.ttsRate.toFixed(1) }));
      saveState();
      restartSpeechAtCurrentSentence();
    }
  }
  document.addEventListener('keydown', onKeyDown);

  // ==================== 11b. 智能鼠标滚轮切换块 ====================
  let wheelCooldown = 0;

  function onWheel(e) {
    // Only active in card + paged mode
    if (settings.mode !== 'card' || settings.cardLayout !== 'paged') return;

    // Don't interfere with settings popover or lightbox
    const path = e.composedPath();
    if (e.currentTarget === document && path.includes(host)) return;
    if (path.some(el => el === popoverEl || el === lightboxEl)) return;

    // Minimum scroll threshold
    if (Math.abs(e.deltaY) < 25) return;

    // Throttle: 450ms cooldown
    const now = Date.now();
    if (now < wheelCooldown) return;

    const direction = e.deltaY > 0 ? 'next' : 'prev';
    const nextIdx = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    if (nextIdx < 0 || nextIdx >= chunks.length) return;

    // Check if event target is inside the paged card (scrollable container)
    const isInsideCard = path.some(el => el === pagedCardEl);

    if (isInsideCard) {
      const { scrollHeight, clientHeight, scrollTop } = pagedCardEl;
      const hasOverflow = scrollHeight > clientHeight + 2;

      if (!hasOverflow) {
        // No overflow — switch directly
        e.preventDefault();
        wheelCooldown = now + 450;
        goToChunk(nextIdx, direction, true);
      } else {
        // Has overflow — boundary penetration
        const atBottom = scrollTop + clientHeight >= scrollHeight - 2;
        const atTop = scrollTop <= 2;

        if (direction === 'next' && atBottom) {
          e.preventDefault();
          wheelCooldown = now + 450;
          goToChunk(nextIdx, direction, true);
        } else if (direction === 'prev' && atTop) {
          e.preventDefault();
          wheelCooldown = now + 450;
          goToChunk(nextIdx, direction, true);
        }
        // Otherwise let native scroll happen
      }
    } else {
      // Outside card — switch directly
      e.preventDefault();
      wheelCooldown = now + 450;
      goToChunk(nextIdx, direction, true);
    }
  }
  shadow.addEventListener('wheel', onWheel, { passive: false });
  document.addEventListener('wheel', onWheel, { passive: false });

  window.__chunkReaderCleanup = () => {
    try {
      stopSpeaking(true);
      if (subscribedToKokoro) void sendTts('KOKORO_UNSUBSCRIBE');
      chrome.runtime.onMessage.removeListener(onTtsStatus);
      window.speechSynthesis?.removeEventListener('voiceschanged', populateVoices);
      clearTimeout(fadeTimer);
      topbarResizeObserver.disconnect();
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('wheel', onWheel);
      document.removeEventListener('click', closeSettingsOnOutsideClick);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearInterval(anchorDwellTimer);
      clearTimeout(anchorLocateTimer);
      clearTimeout(anchorPulseTimer);
      clearTimeout(driftBannerTimer);
      clearTimeout(driftFadeTimer);
      clearTimeout(driftPulseTimer);
      clearInPlaceMarks();
    } catch (err) {
      console.warn('[ChunkReader] cleanup warning:', err);
    } finally {
      // 确保无论内部状态如何，都能关闭阅读器
      document.body.style.overflow = '';
      if (focusStyleEl?.parentNode) focusStyleEl.remove();
      if (host?.parentNode) host.remove();
      delete window.__chunkReaderCleanup;
    }
  };
  $('closeBtn').addEventListener('click', window.__chunkReaderCleanup);

  // ==================== 12. 初始化 ====================
  chrome.storage.local.get(['cr_settings', pageKey], (res) => {
    if (res.cr_settings) {
      const { edgeGecVersion, ...saved } = res.cr_settings;
      settings = { ...settings, ...saved };
      if (typeof edgeGecVersion === 'string' && /^2-\d+(?:\.\d+){3}$/.test(edgeGecVersion)) {
        settings.edgeGecVersion = edgeGecVersion;
      }
      if (!['native', 'edge', 'kokoro', 'openai'].includes(settings.ttsEngine)) settings.ttsEngine = 'native';
      if (!chrome.runtime.getManifest().permissions.includes('offscreen')) settings.ttsEngine = 'native';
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
    $('bionicCheck').checked = settings.bionicBold;
    $('keySpaceCheck').checked = settings.keySpace;
    $('keyEnterCheck').checked = settings.keyEnter;
    syncTtsSettings();
    updateNavHint();

    chunks = buildChunks(rawBlocks, settings.chunkSize);
    renderProgressNodes();

    let restoredAnchorIndex = -1;
    let restoredAnchorSnippet = '';
    if (res[pageKey]) {
      // 优先使用 progressRatio 恢复进度（兼容分块策略变化）
      if (typeof res[pageKey].progressRatio === 'number') {
        const ratio = res[pageKey].progressRatio;
        currentIndex = Math.min(Math.round(ratio * (chunks.length - 1)), chunks.length - 1);
        // 显示轻提示
        showToast(t('toastProgressRestored'));
      } else if (typeof res[pageKey].currentIndex === 'number') {
        // 兼容旧版本：使用 currentIndex
        currentIndex = Math.min(res[pageKey].currentIndex, chunks.length - 1);
      }
      if (Array.isArray(res[pageKey].notes)) {
        savedNotes = res[pageKey].notes;
      }
      if (typeof res[pageKey].anchoredParagraphIndex === 'number') {
        restoredAnchorIndex = res[pageKey].anchoredParagraphIndex;
      }
      if (typeof res[pageKey].anchoredTextSnippet === 'string') {
        restoredAnchorSnippet = res[pageKey].anchoredTextSnippet;
      }
    }

    applyThemeAndFont();
    applyI18n();
    syncModeButtons();

    // PDF 模式：显示徽章，隐藏原位聚焦按钮
    if (isPdfMode) {
      const pdfBadge = $('pdfBadge');
      if (pdfBadge) pdfBadge.style.display = 'inline-block';
      // 隐藏原位聚焦按钮（PDF 没有原生 DOM 段落）
      const focusBtn = shadow.querySelector('#modeSwitch .pill-btn[data-mode="focus"]');
      if (focusBtn) focusBtn.style.display = 'none';
      // 强制使用卡片模式
      settings.mode = 'card';
      syncModeButtons();
    }

    if (settings.mode === 'card' && settings.cardLayout === 'scroll') {
      buildScrollStage();
    }
    // 恢复主锚点：跳过卡片级滚动，避免与段落定位竞争
    const willRestoreAnchor = settings.mode === 'card' && (restoredAnchorIndex >= 0 || !!restoredAnchorSnippet);
    goToChunk(currentIndex, 'none', !willRestoreAnchor);

    if (willRestoreAnchor) {
      primaryAnchorByChunk.set(currentIndex, { index: restoredAnchorIndex, snippet: restoredAnchorSnippet });
      for (let i = 0; i <= restoredAnchorIndex; i++) markParagraphAnchored(currentIndex, i);

      // 等卡片切换与布局稳定后（双 rAF + 180ms）再居中定位目标段落
      const locatePrimaryAnchor = () => {
        if (!host || !host.isConnected) return;
        const paragraphs = anchorParagraphs(activeReaderCard());
        if (!paragraphs.length) return;
        const targetIdx = findAnchorParagraphIndex(paragraphs.map(p => p.textContent), restoredAnchorSnippet, restoredAnchorIndex);
        const target = paragraphs[targetIdx];
        if (!target) return;
        setPrimaryAnchor(currentIndex, targetIdx);
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.add('cr-anchor-pulse');
        clearTimeout(anchorPulseTimer);
        anchorPulseTimer = setTimeout(() => target.classList.remove('cr-anchor-pulse'), 1500);
        // 恢复定位后的短暂窗口内不允许滚动静止逻辑抢占主锚点
        primaryIdleSuppressedUntil = Date.now() + 4000;
      };
      const scheduleAnchorLocate = () => {
        requestAnimationFrame(() => requestAnimationFrame(() => {
          clearTimeout(anchorLocateTimer);
          anchorLocateTimer = setTimeout(locatePrimaryAnchor, 180);
        }));
      };
      scheduleAnchorLocate();
      // 块内图片加载撑高后重新校准一次位置
      activeReaderCard()?.querySelectorAll('img').forEach(img => {
        if (!img.complete) img.addEventListener('load', scheduleAnchorLocate, { once: true });
      });
    }
  });

  // ==================== 语言切换 ====================
  $('popLangSelect').addEventListener('change', (e) => {
    settings.lang = e.target.value;
    currentLang = resolveLang(settings.lang);
    applyI18n();
    saveState();
  });
})();
