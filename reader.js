(async () => {
  const ROOT_ID = 'chunk-reader-root';
  const FOCUS_STYLE_ID = 'chunk-reader-focus-style';

  const autoResumePayload = window.__crAutoResume || null;
  if (autoResumePayload) {
    delete window.__crAutoResume;
  }

  if (window.__chunkReaderCleanup) {
    if (autoResumePayload) return;
    if (window.__chunkReaderManualExit) {
      window.__chunkReaderManualExit();
    } else {
      window.__chunkReaderCleanup();
    }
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
      speakBtnTitle: '快捷键 R · 开始朗读', stopBtnTitle: '快捷键 R · 停止朗读', resumeBtnTitle: '快捷键 R · 继续朗读',
      bookmarkOff: '☆ 摘录本块', bookmarkOn: '★ 已摘录',
      bookmarkBtnTitle: '快捷键 B · 摘录本块', bookmarkOnTitle: '快捷键 B · 取消摘录',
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
      driftClose: '关闭',
      rsvpBtn: '⚡ 闪读本块', rsvpBtnTitle: '快捷键 Shift+S',
      rsvpTitle: '视觉中心闪读 · ORP', rsvpWpmLabel: '闪读速度', rsvpWpmUnit: '{n} WPM',
      rsvpCodeSkipped: '[代码块已跳过]', rsvpMediaSkipped: '[图表已跳过]',
      rsvpHint: '空格 暂停 · ←/→ ±5 词 · Esc 退出',
      rsvpPlayBtn: '▶ 播放', rsvpPauseBtn: '⏸ 暂停', rsvpRestartBtn: '↺ 重播', rsvpRestartTitle: '从头重播',
      rsvpCloseTitle: '关闭 (Esc)', rsvpDone: '本块闪读完成', rsvpEmpty: '当前块没有可闪读的文本', rsvpPausedBadge: '已暂停',
      tocBtnTitle: '目录大纲 (O)', tocTitle: '目录大纲', tocCloseTitle: '收起目录',
      tocEmpty: '本文未检测到 H1–H4 标题，无法生成目录。',
      tocChunkLabel: '第 {n} 块',
      fullscreenTitle: '进入全屏 (F)', fullscreenExitTitle: '退出全屏 (F / Esc)',
      toastFullscreenUnsupported: '当前浏览器不支持全屏模式',
      backToTopTitle: '回到顶部',
      widthLabel: '版心宽度', widthUnit: '{n} px',
      ambienceLabel: '环境白噪音', ambienceVolLabel: '白噪音音量',
      ambienceOff: '关闭', ambienceRain: '细雨声', ambienceFireplace: '壁炉暖噪', ambienceWhite: '柔和白噪',
      ambienceHint: '浏览器实时合成，零音频文件；朗读时自动压低音量',
      toastAmbienceUnsupported: '当前浏览器不支持 Web Audio，无法播放环境白噪音',
      ambientQuickOff: '🌧 白噪:关', ambientQuickRain: '🌧 细雨', ambientQuickFireplace: '🔥 壁炉', ambientQuickWhite: '〰 柔白',
      ambientQuickOffTitle: '环境白噪音：关闭 · 点击切换为细雨声',
      ambientQuickRainTitle: '环境白噪音：细雨声 · 点击切换为壁炉暖噪',
      ambientQuickFireplaceTitle: '环境白噪音：壁炉暖噪 · 点击切换为柔和白噪',
      ambientQuickWhiteTitle: '环境白噪音：柔和白噪 · 点击关闭',
      etaMinutes: '· 约剩 {n} 分钟', etaLessMinute: '· < 1 分钟'
    },
    en: {
      modeCard: 'Immersive Card', modeFocus: 'In-Place Focus',
      layoutPaged: 'Single Card', layoutScroll: 'Scroll Flow',
      chunkCounter: 'Chunk {n} / {total}',
      speakBtn: '▶ Read', stopBtn: '⏹ Stop',
      speakBtnTitle: 'Shortcut R · Read aloud', stopBtnTitle: 'Shortcut R · Stop reading', resumeBtnTitle: 'Shortcut R · Resume reading',
      bookmarkOff: '☆ Bookmark', bookmarkOn: '★ Bookmarked',
      bookmarkBtnTitle: 'Shortcut B · Bookmark chunk', bookmarkOnTitle: 'Shortcut B · Remove bookmark',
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
      driftClose: 'Dismiss',
      rsvpBtn: '⚡ Speed Read', rsvpBtnTitle: 'Shortcut Shift+S',
      rsvpTitle: 'ORP Speed Read', rsvpWpmLabel: 'Speed', rsvpWpmUnit: '{n} WPM',
      rsvpCodeSkipped: '[Code block skipped]', rsvpMediaSkipped: '[Media skipped]',
      rsvpHint: 'Space pause · ←/→ ±5 words · Esc exit',
      rsvpPlayBtn: '▶ Play', rsvpPauseBtn: '⏸ Pause', rsvpRestartBtn: '↺ Replay', rsvpRestartTitle: 'Replay from start',
      rsvpCloseTitle: 'Close (Esc)', rsvpDone: 'Chunk speed-read complete', rsvpEmpty: 'No readable text in this chunk', rsvpPausedBadge: 'Paused',
      tocBtnTitle: 'Table of contents (O)', tocTitle: 'Contents', tocCloseTitle: 'Collapse contents',
      tocEmpty: 'No H1–H4 headings found in this article, so no outline is available.',
      tocChunkLabel: 'Chunk {n}',
      fullscreenTitle: 'Enter fullscreen (F)', fullscreenExitTitle: 'Exit fullscreen (F / Esc)',
      toastFullscreenUnsupported: 'Fullscreen is not supported in this browser',
      backToTopTitle: 'Back to top',
      widthLabel: 'Content Width', widthUnit: '{n} px',
      ambienceLabel: 'Ambient Noise', ambienceVolLabel: 'Ambient Volume',
      ambienceOff: 'Off', ambienceRain: 'Rain', ambienceFireplace: 'Fireplace', ambienceWhite: 'Soft White',
      ambienceHint: 'Synthesized live in the browser, zero audio files; auto-ducked while reading aloud',
      toastAmbienceUnsupported: 'Web Audio is not supported in this browser',
      ambientQuickOff: '🌧 Off', ambientQuickRain: '🌧 Rain', ambientQuickFireplace: '🔥 Fireplace', ambientQuickWhite: '〰 White',
      ambientQuickOffTitle: 'Ambient noise: Off · Click for Rain',
      ambientQuickRainTitle: 'Ambient noise: Rain · Click for Fireplace',
      ambientQuickFireplaceTitle: 'Ambient noise: Fireplace · Click for White Noise',
      ambientQuickWhiteTitle: 'Ambient noise: White Noise · Click to turn off',
      etaMinutes: '· ~{n} min left', etaLessMinute: '· < 1 min left'
    },
    fr: {
      modeCard: 'Carte Immersive', modeFocus: 'Focus sur place',
      layoutPaged: 'Carte unique', layoutScroll: 'Défilement',
      chunkCounter: 'Bloc {n} / {total}',
      speakBtn: '▶ Lire', stopBtn: '⏹ Arrêter',
      speakBtnTitle: 'Raccourci R · Lire', stopBtnTitle: 'Raccourci R · Arrêter la lecture', resumeBtnTitle: 'Raccourci R · Reprendre la lecture',
      bookmarkOff: '☆ Signet', bookmarkOn: '★ Signalé',
      bookmarkBtnTitle: 'Raccourci B · Ajouter un signet', bookmarkOnTitle: 'Raccourci B · Retirer le signet',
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
      driftClose: 'Fermer',
      rsvpBtn: '⚡ Lecture éclair', rsvpBtnTitle: 'Raccourci Maj+S',
      rsvpTitle: 'Lecture éclair ORP', rsvpWpmLabel: 'Vitesse', rsvpWpmUnit: '{n} WPM',
      rsvpCodeSkipped: '[Bloc de code ignoré]', rsvpMediaSkipped: '[Média ignoré]',
      rsvpHint: 'Espace pause · ←/→ ±5 mots · Échap quitter',
      rsvpPlayBtn: '▶ Lire', rsvpPauseBtn: '⏸ Pause', rsvpRestartBtn: '↺ Rejouer', rsvpRestartTitle: 'Rejouer depuis le début',
      rsvpCloseTitle: 'Fermer (Échap)', rsvpDone: 'Lecture éclair du bloc terminée', rsvpEmpty: 'Aucun texte lisible dans ce bloc', rsvpPausedBadge: 'En pause',
      tocBtnTitle: 'Sommaire (O)', tocTitle: 'Sommaire', tocCloseTitle: 'Réduire le sommaire',
      tocEmpty: 'Aucun titre H1–H4 détecté dans cet article : sommaire indisponible.',
      tocChunkLabel: 'Bloc {n}',
      fullscreenTitle: 'Passer en plein écran (F)', fullscreenExitTitle: 'Quitter le plein écran (F / Échap)',
      toastFullscreenUnsupported: 'Le plein écran n’est pas pris en charge par ce navigateur',
      backToTopTitle: 'Retour en haut',
      widthLabel: 'Largeur du texte', widthUnit: '{n} px',
      ambienceLabel: 'Bruit ambiant', ambienceVolLabel: 'Volume ambiant',
      ambienceOff: 'Désactivé', ambienceRain: 'Pluie fine', ambienceFireplace: 'Cheminée', ambienceWhite: 'Bruit blanc doux',
      ambienceHint: 'Synthétisé en direct par le navigateur, aucun fichier audio ; volume réduit pendant la lecture',
      toastAmbienceUnsupported: 'Web Audio n’est pas pris en charge par ce navigateur',
      ambientQuickOff: '🌧 Off', ambientQuickRain: '🌧 Pluie', ambientQuickFireplace: '🔥 Cheminée', ambientQuickWhite: '〰 Blanc',
      ambientQuickOffTitle: 'Bruit ambiant : désactivé · Cliquer pour la pluie fine',
      ambientQuickRainTitle: 'Bruit ambiant : pluie fine · Cliquer pour la cheminée',
      ambientQuickFireplaceTitle: 'Bruit ambiant : cheminée · Cliquer pour le bruit blanc doux',
      ambientQuickWhiteTitle: 'Bruit ambiant : bruit blanc doux · Cliquer pour désactiver',
      etaMinutes: '· ~{n} min restantes', etaLessMinute: '· < 1 min restante'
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

  function syncSpeakBtnUI() {
    const btn = $('speakBtn');
    if (!btn) return;
    const key = ttsState.isPaused ? 'resumeBtn' : ttsState.isSpeaking ? 'stopBtn' : 'speakBtn';
    btn.textContent = t(key);
    btn.title = t(key + 'Title');
    btn.classList.toggle('speaking', ttsState.isSpeaking);
    // TTS 智能避让：发声时压低环境白噪音，暂停/停止后平滑恢复
    applyAmbienceGain();
  }

  function syncBookmarkBtnUI() {
    const btn = $('bookmarkBtn');
    if (!btn) return;
    const isBookmarked = savedNotes.some(n => n.chunkIndex === currentIndex);
    btn.textContent = isBookmarked ? t('bookmarkOn') : t('bookmarkOff');
    btn.title = t(isBookmarked ? 'bookmarkOnTitle' : 'bookmarkBtnTitle');
    btn.classList.toggle('bookmarked', isBookmarked);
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
    syncSpeakBtnUI();
    syncBookmarkBtnUI();
    syncAmbientQuickBtn();
    $('exportBtn').textContent = t('exportBtn', { n: savedNotes.length });
    $('settingsBtn').textContent = t('settingsBtn');
    $('closeBtn').textContent = t('closeBtn');
    $('rsvpBtn').textContent = t('rsvpBtn');
    $('rsvpBtn').title = t('rsvpBtnTitle');
    $('rsvpTitle').textContent = t('rsvpTitle');
    $('rsvpWpmLabel').textContent = t('rsvpWpmLabel');
    $('rsvpWpmVal').textContent = t('rsvpWpmUnit', { n: settings.rsvpWpm });
    $('rsvpHint').textContent = t('rsvpHint');
    $('rsvpRestartBtn').title = t('rsvpRestartTitle');
    $('rsvpCloseBtn').title = t('rsvpCloseTitle');
    syncRsvpPlayBtn();

    // Settings popover labels：按控件 id 反查所属 .pop-row，面板分组重排不再依赖位置索引
    const rowOf = id => $(id)?.closest('.pop-row') || null;
    const setRowLabel = (id, key, selector = '.pop-label span') => {
      const el = rowOf(id)?.querySelector(selector);
      if (el) el.textContent = t(key);
    };

    // 视觉与版面组：语言 / 配色 / 字体 / 字号 / 版心宽度
    setRowLabel('popLangSelect', 'langLabel');
    setRowLabel('themeDots', 'colorScheme');
    const themeNames = { obsidian: 'themeObsidian', sepia: 'themeSepia', paper: 'themePaper', forest: 'themeForest' };
    shadow.querySelectorAll('#themeDots .t-dot').forEach(el => {
      el.textContent = t(themeNames[el.dataset.theme]);
    });
    $('fontLabel').textContent = t('bodyFont');
    const fontOptionKeys = { sans: 'fontSans', serif: 'fontSerif', mono: 'fontMono', atkinson: 'fontAtkinson', lexend: 'fontLexend' };
    shadow.querySelectorAll('#fontSelect option').forEach(opt => {
      opt.textContent = t(fontOptionKeys[opt.value]);
      if (opt.value === 'atkinson') opt.title = t('fontAtkinsonHint');
      if (opt.value === 'lexend') opt.title = t('fontLexendHint');
    });
    setRowLabel('popFontRange', 'fontSizeLabel', '.pop-label > span:first-child');
    $('popFontSizeVal').textContent = t('fontSizeUnit', { n: settings.fontSize });
    $('widthLabel').textContent = t('widthLabel');
    $('popWidthVal').textContent = t('widthUnit', { n: clampContentWidth(settings.contentWidth) });

    // 分块与阅读辅助组：策略 / 策略控件（由 updateStrategyControl 动态填充）/ 粒度 / Bionic
    setRowLabel('strategySwitch', 'chunkStrategyLabel');
    const stratBtns = shadow.querySelectorAll('#strategySwitch .pill-btn');
    const stratKeys = ['strategyUnits', 'strategyViewport', 'strategySemantic', 'strategyCognitive'];
    stratBtns.forEach((btn, i) => { if (stratKeys[i]) btn.textContent = t(stratKeys[i]); });
    setRowLabel('popChunkRange', 'chunkSizeLabel', '.pop-label > span:first-child');
    $('popChunkSizeVal').textContent = t('chunkSizeUnit', { n: settings.chunkSize });
    $('bionicLabel').textContent = t('bionicLabel');
    $('bionicHint').textContent = t('bionicHint');

    // 语音与环境音组：TTS 引擎及子设置 / 语速 / 自动翻页 / 白噪音 / 白噪音音量
    syncTtsSettings();
    setRowLabel('popRateRange', 'rateLabel', '.pop-label > span:first-child');
    $('popRateVal').textContent = t('rateUnit', { n: settings.ttsRate.toFixed(1) });
    setRowLabel('autoNextCheck', 'autoNextLabel', 'span:first-child');
    $('ambienceLabel').textContent = t('ambienceLabel');
    $('ambienceHint').textContent = t('ambienceHint');
    const ambienceKeys = { off: 'ambienceOff', rain: 'ambienceRain', fireplace: 'ambienceFireplace', white: 'ambienceWhite' };
    shadow.querySelectorAll('#popAmbienceSelect option').forEach(opt => {
      opt.textContent = t(ambienceKeys[opt.value]);
    });
    $('ambienceVolLabel').textContent = t('ambienceVolLabel');
    $('popAmbienceVolVal').textContent = `${Math.round(settings.ambienceVolume * 100)}%`;

    // 交互快捷键组（面板最底部）
    const keyRow = rowOf('keySpaceCheck');
    if (keyRow) {
      keyRow.querySelector('.pop-label span').textContent = t('keyShortcutTitle');
      const hintDiv = keyRow.querySelector('div[style]');
      if (hintDiv) hintDiv.textContent = t('keyShortcutHint');
      const labels = keyRow.querySelectorAll('label > span:first-child');
      if (labels[0]) labels[0].textContent = t('keySpaceLabel');
      if (labels[1]) labels[1].textContent = t('keyEnterLabel');
    }

    // v2.1 目录抽屉 / 全屏 / 回到顶部
    $('tocBtn').title = t('tocBtnTitle');
    $('tocTitle').textContent = t('tocTitle');
    $('tocCloseBtn').title = t('tocCloseTitle');
    $('backToTopBtn').title = t('backToTopTitle');
    syncFullscreenBtn();
    if (tocSource === chunks) renderToc();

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
    const EXCLUDE_SELECTOR = 'nav, header, footer, aside, form, .comment, .comments, #chunk-reader-root';
    const getText = (el) => (el?.innerText || el?.textContent || '').trim();
    const scoreDirectParagraphs = (el) => {
      if (!el || !el.querySelectorAll) return 0;
      return Array.from(el.querySelectorAll(':scope > p'))
        .filter(p => p.offsetParent !== null && !p.closest?.(EXCLUDE_SELECTOR))
        .reduce((sum, p) => sum + getText(p).length, 0);
    };

    const selectors = [
      'article', 'main', '[role="main"]',
      '.post-content', '.article-content', '.entry-content', '.markdown-body', '#content'
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && getText(el).length > 260) return el;
    }

    let bestEl = document.body;
    let maxScore = scoreDirectParagraphs(document.body);
    document.querySelectorAll('div, section').forEach(el => {
      if (el.offsetParent === null || el.closest?.(EXCLUDE_SELECTOR)) return;
      const pLen = scoreDirectParagraphs(el);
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
    if (!container || !container.querySelectorAll) return [];
    const EXCLUDE_SELECTOR = 'nav, header, footer, aside, form, .comment, .comments, #chunk-reader-root';
    const FORM_CONTROL_SELECTOR = 'select, input, button, textarea';
    const COUNTER_NOISE_RE = /計數器|计数器|counter/i;
    const getText = (el) => (el?.innerText || el?.textContent || '').trim();
    const getNonControlTextLen = (el) => {
      const total = getText(el).length;
      if (!el?.querySelectorAll) return total;
      const controls = Array.from(el.querySelectorAll('select, option, button, textarea'));
      let controlTextLen = 0;
      for (const c of controls) {
        if (controls.some(other => other !== c && other.contains?.(c))) continue;
        controlTextLen += getText(c).length;
      }
      return Math.max(0, total - controlTextLen);
    };
    const isNoiseControlContainer = (el) => {
      const tag = (el.tagName || '').toUpperCase();
      const text = getText(el);
      if (tag === 'TABLE') {
        if (el.querySelector?.(FORM_CONTROL_SELECTOR)) {
          const effectiveLen = getNonControlTextLen(el);
          const hasLongP = Array.from(el.querySelectorAll?.('p') || [])
            .some(p => getNonControlTextLen(p) >= 120);
          if (effectiveLen < 200 || !hasLongP) return true;
        }
      }
      if (tag === 'P' || tag === 'TD') {
        if (
          getNonControlTextLen(el) < 120 &&
          COUNTER_NOISE_RE.test(text) &&
          el.querySelector?.(`img, form, ${FORM_CONTROL_SELECTOR}`)
        ) {
          return true;
        }
      }
      return false;
    };

    const blocks = Array.from(
      container.querySelectorAll('h1, h2, h3, h4, p, li, blockquote, pre, table, figure, img')
    ).filter(el => {
      if (el.offsetParent === null) return false;
      if (el.closest?.(EXCLUDE_SELECTOR)) return false;
      if (isNoiseControlContainer(el)) return false;
      const tag = (el.tagName || '').toUpperCase();
      if (tag === 'P' && el.closest?.('li, blockquote, table, figure')) return false;
      if (tag === 'IMG' && el.closest?.('figure, table')) return false;
      if (tag === 'LI' && el.querySelector?.('ul, ol')) {
        const clone = el.cloneNode(true);
        clone.querySelectorAll('ul, ol').forEach(sub => sub.remove());
        return getText(clone).length > 0;
      }
      if (tag === 'IMG') return isMeaningfulImage(el);
      if (tag === 'FIGURE') {
        const img = el.querySelector?.('img');
        return img ? isMeaningfulImage(img) : getText(el).length > 0;
      }
      if (tag === 'TABLE') {
        return el.querySelectorAll?.('tr').length > 0;
      }
      return getText(el).length > 0;
    });

    if (blocks.length > 0) return blocks;

    // 兜底：当主提取为空（如早期 FrontPage/论坛整篇正文包在单个 <p>/<div>/<td>/<pre> 中）时，
    // 保留所有长度 >= 120 且非导航/表单的候选文本块，交给 normalizeFlatBlocks 拆段
    const MIN_FALLBACK_LEN = 120;
    const candidates = Array.from(
      container.querySelectorAll('p, div, td, pre, blockquote')
    ).filter(el => {
      if (el.offsetParent === null) return false;
      if (el.closest?.(EXCLUDE_SELECTOR)) return false;
      if (isNoiseControlContainer(el)) return false;
      return getText(el).length >= MIN_FALLBACK_LEN;
    });
    if (candidates.length > 0) {
      return candidates.filter(el => !candidates.some(other => other !== el && el.contains?.(other)));
    }
    return getText(container).length >= MIN_FALLBACK_LEN ? [container] : [];
  }

  // ==================== 2.9 超长单节点拆段预处理 ====================
  // 处理传统论坛页面（如 cool18.com）中整篇长文被包裹在单个 <pre> 或 <div>/<p>/<td> 内
  // （仅用 <br><br> 或 \n\n 分段）的情况，将其拆分为多个独立段落
  // 设计要点：
  //   - 纯文本快照 + 静态数组遍历，单趟执行（Single Pass）
  //   - 不触发 layout（仅用 textContent，不用 innerText）
  //   - 不依赖 innerHTML（避免序列化巨大 DOM）
  //   - 安全熔断上限，防止异常 HTML 打爆内存/主线程
  //   - 拆分后的 <p> 节点替换原网页 DOM 中的容器节点，确保原位聚焦模式可高亮/可测高
  //   - 退出阅读器时 100% 还原原始 DOM（通过 _normalizedRestorations 追踪）
  const _normalizedRestorations = [];

  function normalizeFlatBlocks(blocks) {
    const result = [];
    const BR_THRESHOLD = 200;
    const PRE_TEXT_THRESHOLD = 300;
    const MAX_FRAGMENTS = 2000;
    const MAX_CHILD_SCAN = 10000;

    // 将拆分出的 <p> 片段插入原网页 DOM 替换原始容器，确保原位聚焦可定位/可高亮
    function spliceIntoDOM(originalNode, newNodes) {
      const parent = originalNode.parentNode;
      if (!parent) return; // 已脱离 DOM 的节点无需处理
      const nextSib = originalNode.nextSibling;
      for (const p of newNodes) {
        parent.insertBefore(p, originalNode);
      }
      parent.removeChild(originalNode);
      _normalizedRestorations.push({ parent, originalNode, newNodes, nextSib });
    }

    for (const node of blocks) {
      if (!node || !node.tagName) { result.push(node); continue; }
      // 跳过已拆分的节点，防止重入
      if (node._normalized) { result.push(node); continue; }

      const tag = node.tagName.toUpperCase();

      // ---- <pre>：区分代码块 vs 纯文本/小说 ----
      if (tag === 'PRE') {
        const hasCodeChild = node.querySelector && node.querySelector('code');
        const text = (node.textContent || '').trim();
        const textLen = text.length;

        if (hasCodeChild || textLen < PRE_TEXT_THRESHOLD) { result.push(node); continue; }

        // 代码特征检测（≥2 命中 → 保护）
        const codeIndicators = [
          /[{};]/,
          /\b(function|class|const|let|var|import|export|def|return|if|else|for|while)\b/,
          /\b(void|int|char|float|double|string|bool)\b/,
          /=>\s*\{/,
          /<\/?[a-z]+>/i,
        ];
        const codeScore = codeIndicators.filter(re => re.test(text)).length;
        if (codeScore >= 2) { result.push(node); continue; }

        // 纯文本 pre：先按空行拆分
        const paragraphs = text.split(/\n\n+/).filter(p => p.trim().length > 0);
        if (paragraphs.length > 1) {
          const count = Math.min(paragraphs.length, MAX_FRAGMENTS);
          const frags = [];
          for (let i = 0; i < count; i++) {
            const p = document.createElement('p');
            p.textContent = paragraphs[i].trim();
            p._normalized = true;
            frags.push(p);
          }
          spliceIntoDOM(node, frags);
          result.push(...frags);
          continue;
        }
        // 无空行 → 按单换行拆分
        if (textLen > PRE_TEXT_THRESHOLD * 2) {
          const lines = text.split(/\n/).filter(l => l.trim().length > 0);
          if (lines.length > 3) {
            const count = Math.min(lines.length, MAX_FRAGMENTS);
            const frags = [];
            for (let i = 0; i < count; i++) {
              const p = document.createElement('p');
              p.textContent = lines[i].trim();
              p._normalized = true;
              frags.push(p);
            }
            spliceIntoDOM(node, frags);
            result.push(...frags);
            continue;
          }
        }
        result.push(node);
        continue;
      }

      // ---- <br> 分段的巨型容器（div/p/td/font/span 等） ----
      if (tag === 'DIV' || tag === 'P' || tag === 'TD' || tag === 'FONT' || tag === 'SPAN') {
        const text = (node.textContent || '').trim();
        const textLen = text.length;

        if (textLen > BR_THRESHOLD) {
          // 穿透单一纯排版内联包裹层（如 FrontPage 常见的 <p><font>…<br><br>…</font></p>）
          const INLINE_WRAPPERS = new Set(['FONT', 'SPAN', 'B', 'STRONG', 'EM', 'I', 'U']);
          let scanNode = node;
          let unwrapDepth = 0;
          const MAX_UNWRAP_DEPTH = 8;
          while (scanNode && unwrapDepth < MAX_UNWRAP_DEPTH) {
            const rawChildren = scanNode.childNodes || [];
            const meaningful = [];
            for (let i = 0; i < rawChildren.length && i < MAX_CHILD_SCAN; i++) {
              const c = rawChildren[i];
              if (!c) continue;
              if (c.nodeType === 3 && !(c.textContent || '').trim()) continue;
              meaningful.push(c);
              if (meaningful.length > 1) break;
            }
            if (
              meaningful.length === 1 &&
              meaningful[0].nodeType === 1 &&
              INLINE_WRAPPERS.has((meaningful[0].tagName || '').toUpperCase())
            ) {
              scanNode = meaningful[0];
              unwrapDepth++;
              continue;
            }
            break;
          }

          // 直接遍历 childNodes（不创建中间数组），仅扫描前 MAX_CHILD_SCAN 个节点
          // 仅在连续 ≥2 个 <br> 时才分段，单 <br> 的文本累积到同一段落
          const children = scanNode.childNodes || [];
          const limit = Math.min(children.length, MAX_CHILD_SCAN);

          const fragments = [];
          let currentFragment = '';
          let brCount = 0;

          for (let i = 0; i < limit; i++) {
            const child = children[i];
            if (!child) continue;

            if (child.nodeType === 1 && child.tagName === 'BR') {
              brCount++;
            } else {
              const ct = (child.textContent || '').trim();
              if (ct.length > 0) {
                if (brCount >= 2 && currentFragment.length > 0) {
                  // 连续 ≥2 个 <br>：开启新段落
                  fragments.push(currentFragment.trim());
                  currentFragment = ct;
                  if (fragments.length >= MAX_FRAGMENTS) break;
                } else {
                  // 单 <br> 或开头：累积到当前段落
                  if (currentFragment.length > 0) {
                    currentFragment += ' ' + ct;
                  } else {
                    currentFragment = ct;
                  }
                }
                brCount = 0;
              }
            }
          }

          // 添加最后一个段落
          if (currentFragment.trim().length > 0 && fragments.length < MAX_FRAGMENTS) {
            fragments.push(currentFragment.trim());
          }

          if (fragments.length > 1) {
            const frags = [];
            for (const frag of fragments) {
              const p = document.createElement('p');
              p.textContent = frag;
              p._normalized = true;
              frags.push(p);
            }
            spliceIntoDOM(node, frags);
            result.push(...frags);
            continue;
          }
        }
      }

      // 其他情况保持原样
      result.push(node);
    }

    return result;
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

  function meetsAutoResumeContentThreshold(blocks, minUnits = 120) {
    if (!Array.isArray(blocks) || blocks.length === 0) return false;
    let totalUnits = 0;
    for (const node of blocks) {
      if (!node || typeof node !== 'object') continue;
      const text = (node.innerText ?? node.textContent ?? '').trim();
      const units = countReadingUnits(text);
      const tag = node.tagName ? String(node.tagName).toUpperCase() : '';
      if (tag === 'IMG' || tag === 'FIGURE' || tag === 'TABLE') {
        totalUnits += Math.max(60, units);
      } else {
        totalUnits += units;
      }
      if (totalUnits >= minUnits) return true;
    }
    return totalUnits >= minUnits;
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

  // ==================== 3f. 策略2: 视觉视口 (viewport) - 批量测量 + 纯数字累加 ====================
  function buildChunksViewport(blocks) {
    const chunks = [];
    let currentNodes = [];
    let currentHeight = 0;
    let hasOnlyHeading = false;

    // Target height with min/max bounds for uniform card heights
    const topbarH = topbarEl?.offsetHeight || 64;
    const availableH = (window.innerHeight || 800) - topbarH;
    const targetHeight = availableH * settings.viewportRatio;
    const minHeight = targetHeight * 0.72;
    const maxHeight = targetHeight * 1.12;
    const smallTailThreshold = targetHeight * 0.25;

    // ---- Phase 1: 批量测量（一次性放入所有节点，单次循环读取高度） ----
    const measureContainer = document.createElement('div');
    measureContainer.style.cssText = `
      position: fixed;
      left: -9999px;
      top: 0;
      visibility: hidden;
      width: ${clampContentWidth(settings.contentWidth)}px;
      padding: 36px 44px;
      font-family: ${FONTS[settings.fontFamily] || FONTS.sans};
      font-size: ${settings.fontSize}px;
      line-height: 1.85;
    `;
    shadow.appendChild(measureContainer);

    // 一次性把所有节点放入测量容器
    const wrapperNodes = [];
    const heights = new Array(blocks.length);
    for (let i = 0; i < blocks.length; i++) {
      const wrapper = document.createElement('div');
      wrapper.style.display = 'block';
      const clone = blocks[i].cloneNode(true);
      if (clone.tagName === 'P') {
        clone.style.marginBottom = '1.15em';
      }
      if (/^H[1-4]$/.test(clone.tagName)) {
        clone.style.marginTop = '0';
        clone.style.lineHeight = '1.38';
        clone.style.borderLeft = '4px solid transparent';
        clone.style.paddingLeft = '12px';
      }
      wrapper.appendChild(clone);
      measureContainer.appendChild(wrapper);
      wrapperNodes.push(wrapper);
    }

    // 单次循环读取所有高度（此时只触发一次 reflow）
    for (let i = 0; i < blocks.length; i++) {
      heights[i] = wrapperNodes[i].offsetHeight;
    }

    // 清理测量容器
    shadow.removeChild(measureContainer);

    // ---- Phase 2: 纯数字累加切分（零 DOM 操作） ----
    function flushChunk() {
      if (currentNodes.length > 0) {
        chunks.push(currentNodes);
        currentNodes = [];
        currentHeight = 0;
      }
    }

    // 超长段落按字符比例估算切分点（不再克隆 DOM）
    function splitLongParagraph(nodeIdx, nodeHeight) {
      const node = blocks[nodeIdx];
      const text = node.innerText || node.textContent || '';
      if (text.length === 0) return;

      // 按句子拆分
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

      // 按字符比例估算每句高度（总高度 / 总字符数 × 句子字符数）
      const totalChars = text.length;
      const charHeight = nodeHeight / totalChars;

      let currentText = '';
      let currentEstHeight = 0;

      for (let si = 0; si < sentences.length; si++) {
        const sentence = sentences[si];
        const sentenceEstHeight = sentence.length * charHeight;

        if (currentEstHeight + sentenceEstHeight > maxHeight && currentText.length > 0) {
          // 切出当前累积的句子作为一块
          const pieceNode = document.createElement(node.tagName || 'p');
          pieceNode.textContent = currentText;
          currentNodes.push(pieceNode);
          currentHeight += currentEstHeight;
          flushChunk();
          currentText = sentence;
          currentEstHeight = sentenceEstHeight;
        } else {
          currentText += sentence;
          currentEstHeight += sentenceEstHeight;
        }
      }

      // 处理剩余
      if (currentText.length > 0) {
        const pieceNode = document.createElement(node.tagName || 'p');
        pieceNode.textContent = currentText;
        currentNodes.push(pieceNode);
        currentHeight += currentEstHeight;
      }
    }

    for (let i = 0; i < blocks.length; i++) {
      const node = blocks[i];
      const isHeading = /^H[1-4]$/.test(node.tagName);
      const isAtomic = isAtomicBlock(node);
      const nodeHeight = heights[i];

      // Heading Forward-Glue
      if (hasOnlyHeading) {
        if (!isHeading && !isAtomic && nodeHeight > maxHeight) {
          splitLongParagraph(i, nodeHeight);
        } else {
          currentNodes.push(node);
          currentHeight += nodeHeight;
        }
        hasOnlyHeading = false;
        if (isHeading) hasOnlyHeading = true;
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

      // Ultra-tall single paragraph: split by sentences (字符比例估算)
      if (!isHeading && nodeHeight > maxHeight) {
        splitLongParagraph(i, nodeHeight);
        if (currentHeight < smallTailThreshold && i + 1 < blocks.length) {
          continue;
        }
        if (currentHeight >= minHeight) {
          flushChunk();
        }
        continue;
      }

      // Heading lookahead
      if (isHeading && currentNodes.length > 0) {
        if (i + 1 < blocks.length) {
          const nextHeight = heights[i + 1];
          if (currentHeight + nodeHeight + nextHeight > maxHeight) {
            flushChunk();
          }
        }
      }

      // Check if we should split (current < minHeight, node would exceed maxHeight)
      if (currentHeight < minHeight && currentHeight + nodeHeight > maxHeight && !isHeading) {
        splitLongParagraph(i, nodeHeight);
        if (currentHeight < smallTailThreshold && i + 1 < blocks.length) {
          continue;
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

  // ==================== 2.5 v2.1 纯逻辑：版心 / 白噪音 / 目录 / 整体进度 ====================

  // 版心宽度边界钳制：600–960px，非法值回落默认 740px
  function clampContentWidth(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return 740;
    return Math.round(Math.max(600, Math.min(960, num)));
  }

  // 白噪音目标增益：TTS 发声时压低到设定音量的 30%（Ducking）
  function computeAmbienceGain(baseVolume, ttsActive) {
    const num = Number(baseVolume);
    const base = Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : 0;
    return ttsActive ? Math.round(base * 0.3 * 1000) / 1000 : base;
  }

  // 白噪音快捷按钮循环顺序：Off → Rain → Fireplace → White → Off（未知值回落 Off）
  function nextAmbienceKind(kind) {
    const cycle = ['off', 'rain', 'fireplace', 'white'];
    return cycle[(cycle.indexOf(kind) + 1) % cycle.length];
  }

  // 跨块目录提取：扫描所有分块的 H1–H4，记录 chunkIndex / nodeIndex / 层级 / 文本 / 节点引用
  function extractTocEntries(chunkList) {
    const entries = [];
    if (!Array.isArray(chunkList)) return entries;
    chunkList.forEach((nodes, chunkIndex) => {
      if (!Array.isArray(nodes)) return;
      nodes.forEach((node, nodeIndex) => {
        const tag = node && node.tagName ? String(node.tagName).toUpperCase() : '';
        const matched = /^H([1-4])$/.exec(tag);
        if (!matched) return;
        const raw = String(node.innerText || node.textContent || '').trim().replace(/\s+/g, ' ');
        if (!raw) return;
        entries.push({
          chunkIndex,
          nodeIndex,
          level: Number(matched[1]),
          text: raw.length > 60 ? raw.slice(0, 60) + '…' : raw,
          node
        });
      });
    });
    return entries;
  }

  // 目录当前章节：最后一个「不晚于当前阅读位置」的标题
  function findActiveTocIndex(entries, chunkIndex, nodeIndex) {
    if (!Array.isArray(entries) || entries.length === 0) return -1;
    let active = -1;
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (entry.chunkIndex < chunkIndex || (entry.chunkIndex === chunkIndex && entry.nodeIndex <= nodeIndex)) {
        active = i;
      } else {
        break;
      }
    }
    return active;
  }

  // 顶部整体进度百分比：已完成块 + 当前块内滚动比例
  function computeOverallProgress(currentIndex, total, withinRatio) {
    const count = Number(total);
    if (!Number.isFinite(count) || count <= 0) return 0;
    const idx = Math.max(0, Math.min(count - 1, Math.floor(Number(currentIndex)) || 0));
    const num = Number(withinRatio);
    const ratio = Number.isFinite(num) ? Math.max(0, Math.min(1, num)) : 0;
    return Math.max(0, Math.min(100, Math.round(((idx + ratio) / count) * 100)));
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
        if (!autoResumePayload) alert(t('toastNoContent'));
        return;
      }
    } catch (err) {
      loadingOverlay.remove();
      console.error('[ChunkReader] PDF parse error:', err);
      if (!autoResumePayload) alert(t('pdfParseError'));
      return;
    }
  } else {
    // 非 PDF 页面：使用原有逻辑
    console.time('[ChunkReader] extractBlocks');
    const mainContainer = findMainContainer();
    rawBlocks = extractBlocks(mainContainer);
    console.timeEnd('[ChunkReader] extractBlocks');
    console.log('[ChunkReader] rawBlocks after extract:', rawBlocks.length);
    
    // 预处理：拆分超长单节点（传统论坛 <br> 分段 / 纯文本 <pre>）
    console.time('[ChunkReader] normalizeFlatBlocks');
    rawBlocks = normalizeFlatBlocks(rawBlocks);
    console.timeEnd('[ChunkReader] normalizeFlatBlocks');
    console.log('[ChunkReader] rawBlocks after normalize:', rawBlocks.length);
    
    if (rawBlocks.length === 0) {
      if (!autoResumePayload) alert(t('toastNoContent'));
      return;
    }
    if (autoResumePayload && !meetsAutoResumeContentThreshold(rawBlocks)) {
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
    rsvpWpm: 300,
    calibratedWpm: 0,
    contentWidth: 740,
    ambience: 'off', // 'off' | 'rain' | 'fireplace' | 'white'
    ambienceVolume: 0.35,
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
  // 句子级主锚点指纹（前 36 字）：点击朗读 / 划词摘录时锁定，恢复时优先命中
  const sentenceAnchorByChunk = new Map();
  // 句子级主锚点索引（块内全局句索引）：与句指纹组成三重定位，杜绝重复短句撞车
  const sentenceAnchorIndexByChunk = new Map();
  let lastScrollAt = 0;
  let primaryIdleSuppressedUntil = 0;
  let anchorLocateTimer = null;
  let anchorPulseTimer = null;
  // 恢复定位锁：锁定期间禁止 scroll 采样 / saveState 覆写历史进度
  let isRestoringPosition = false;
  // 销毁锁：退出阅读器第一步置位，严禁卸载/容器高度归零瞬间 saveState 覆写历史进度
  let isTearingDown = false;
  let userScrolledSinceRestore = false;
  let restoreCalibrateDeadline = 0;
  let restoreResizeObserver = null;
  let restoreCalibrateTimer = null;
  const IN_PLACE_SCROLL_DEBOUNCE_MS = 150;
  const IN_PLACE_MANUAL_COOLDOWN_MS = 600;
  let inPlaceScrollTimer = null;
  let inPlaceLastScrollY = null;
  let inPlaceManualCooldownUntil = 0;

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

  // ==================== 3.5 环境白噪音（纯 Web Audio 程序化合成，零音频文件） ====================
  const ambience = { ctx: null, source: null, filters: [], gain: null, kind: 'off' };

  const AMBIENCE_RECIPES = {
    rain: [{ type: 'highpass', freq: 420 }, { type: 'lowpass', freq: 5200 }],
    fireplace: [{ type: 'lowpass', freq: 480 }],
    white: [{ type: 'highpass', freq: 120 }, { type: 'lowpass', freq: 8200 }]
  };

  // 生成 4 秒可无缝循环的噪声缓冲：rain=平滑白噪 / fireplace=棕噪 / white=粉噪
  function buildNoiseBuffer(ctx, kind) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * 4);
    const fade = Math.floor(rate * 0.05);
    const raw = new Float32Array(length + fade);
    if (kind === 'fireplace') {
      let last = 0;
      for (let i = 0; i < raw.length; i++) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        raw[i] = last * 3.2;
      }
    } else if (kind === 'white') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < raw.length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    } else {
      let last = 0;
      for (let i = 0; i < raw.length; i++) {
        last = last * 0.42 + (Math.random() * 2 - 1) * 0.58;
        raw[i] = last * 0.9;
      }
    }
    const buffer = ctx.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    data.set(raw.subarray(0, length));
    // 尾段交叉淡化回首段，loop 接缝无爆音
    for (let i = 0; i < fade; i++) {
      const k = i / fade;
      data[i] = raw[i] * k + raw[length + i] * (1 - k);
    }
    return buffer;
  }

  function applyAmbienceGain() {
    if (!ambience.ctx || !ambience.gain) return;
    const target = computeAmbienceGain(settings.ambienceVolume, ttsState.isSpeaking && !ttsState.isPaused);
    const now = ambience.ctx.currentTime;
    const param = ambience.gain.gain;
    param.cancelScheduledValues(now);
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(target, now + 0.6);
  }

  function stopAmbience() {
    if (ambience.source) {
      try { ambience.source.stop(); } catch (_) {}
      ambience.source.disconnect();
      ambience.source = null;
    }
    ambience.filters.forEach(f => f.disconnect());
    ambience.filters = [];
    if (ambience.gain) {
      ambience.gain.disconnect();
      ambience.gain = null;
    }
    ambience.kind = 'off';
  }

  // 仅在用户主动开启（点击/键盘手势）时创建或恢复 AudioContext
  function startAmbience(kind) {
    stopAmbience();
    const recipe = AMBIENCE_RECIPES[kind];
    if (!recipe) return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) {
      showToast(t('toastAmbienceUnsupported'));
      return;
    }
    if (!ambience.ctx) ambience.ctx = new Ctor();
    if (ambience.ctx.state === 'suspended') void ambience.ctx.resume().catch(() => {});
    const ctx = ambience.ctx;
    const source = ctx.createBufferSource();
    source.buffer = buildNoiseBuffer(ctx, kind);
    source.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    let node = source;
    ambience.filters = recipe.map(spec => {
      const filter = ctx.createBiquadFilter();
      filter.type = spec.type;
      filter.frequency.value = spec.freq;
      filter.Q.value = 0.7;
      node.connect(filter);
      node = filter;
      return filter;
    });
    node.connect(gain);
    gain.connect(ctx.destination);
    source.start(0);
    ambience.source = source;
    ambience.gain = gain;
    ambience.kind = kind;
    applyAmbienceGain();
  }

  function syncAmbience() {
    const kind = settings.ambience || 'off';
    if (kind === 'off') {
      stopAmbience();
      return;
    }
    if (ambience.kind === kind && ambience.source) {
      applyAmbienceGain();
      return;
    }
    startAmbience(kind);
  }

  function closeAmbience() {
    stopAmbience();
    const ctx = ambience.ctx;
    ambience.ctx = null;
    if (ctx) {
      try { void ctx.close(); } catch (_) {}
    }
  }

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
        --content-width: 740px;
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
      .icon-btn.icon-only { padding: 6px 9px; font-size: 14px; line-height: 1; }
      .icon-btn.toggled {
        background: rgba(225, 29, 72, 0.15);
        border-color: var(--accent);
        color: var(--accent);
      }

      /* ==================== v2.1 顶部极细整体进度条 ==================== */
      .overall-progress {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        height: 3px;
        z-index: 2147483647;
        pointer-events: none;
      }
      .overall-progress-fill {
        height: 100%;
        width: 0%;
        background: var(--accent);
        transition: width 0.18s linear;
      }

      /* ==================== v2.1 可折叠目录抽屉 ==================== */
      .toc-drawer {
        position: fixed;
        top: var(--topbar-h);
        left: 0;
        bottom: 0;
        width: 286px;
        max-width: 82vw;
        background: var(--topbar);
        border-right: 1px solid var(--border);
        color: var(--text);
        /* 必须高于 .card-backdrop(2147483646)，否则抽屉被不透明阅读舞台完全遮挡 */
        z-index: 2147483647;
        display: flex;
        flex-direction: column;
        transform: translateX(-100%);
        transition: transform 0.22s ease;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
        box-shadow: 6px 0 24px rgba(0,0,0,0.18);
      }
      .toc-drawer.open { transform: translateX(0); }
      .toc-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 12px 14px;
        border-bottom: 1px solid var(--border);
        font-size: 12px;
        font-weight: 600;
        color: var(--muted);
        flex-shrink: 0;
      }
      .toc-close {
        background: none;
        border: none;
        color: var(--muted);
        cursor: pointer;
        font-size: 13px;
        padding: 2px 4px;
        border-radius: 5px;
      }
      .toc-close:hover { color: var(--accent); }
      .toc-list {
        flex: 1;
        overflow-y: auto;
        padding: 8px 0 24px;
      }
      .toc-item {
        display: block;
        width: 100%;
        text-align: left;
        background: none;
        border: none;
        border-left: 2px solid transparent;
        color: var(--muted);
        font-family: inherit;
        font-size: 12.5px;
        line-height: 1.5;
        padding: 6px 12px;
        cursor: pointer;
        transition: color 0.15s, background 0.15s, border-color 0.15s;
      }
      .toc-item[data-level="1"] { color: var(--text); font-weight: 600; padding-left: 12px; }
      .toc-item[data-level="2"] { padding-left: 24px; }
      .toc-item[data-level="3"] { padding-left: 36px; font-size: 12px; }
      .toc-item[data-level="4"] { padding-left: 48px; font-size: 11.5px; }
      .toc-item:hover { color: var(--text); background: rgba(127,127,127,0.10); }
      .toc-item.active {
        color: var(--accent);
        border-left-color: var(--accent);
        background: rgba(127,127,127,0.12);
      }
      .toc-empty { padding: 14px; font-size: 12px; color: var(--muted); line-height: 1.6; }

      /* ==================== v2.1 回到顶部 ==================== */
      .back-to-top {
        position: fixed;
        right: 24px;
        bottom: 80px;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: var(--surface);
        border: 1px solid var(--border);
        color: var(--text);
        font-size: 17px;
        line-height: 1;
        cursor: pointer;
        z-index: 2147483646;
        opacity: 0;
        visibility: hidden;
        transition: opacity 0.2s ease, visibility 0.2s ease, border-color 0.15s;
        box-shadow: 0 8px 22px rgba(0,0,0,0.25);
      }
      .back-to-top.show { opacity: 1; visibility: visible; }
      .back-to-top:hover { border-color: var(--accent); color: var(--accent); }

      .cr-toc-flash { animation: crTocFlash 1.5s ease; }
      @keyframes crTocFlash {
        0%, 55% { background-color: var(--speak-tint); }
        100% { background-color: transparent; }
      }
      @media (prefers-reduced-motion: reduce) {
        .overall-progress-fill, .toc-drawer, .back-to-top { transition: none; }
        .cr-toc-flash { animation: none; }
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
        border: none;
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
        max-width: var(--content-width, 740px);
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
        max-width: var(--content-width, 740px);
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
      /* 覆盖早期网页硬编码的 <font color="#000000"> 与内联 style="color: ..."，确保暗色主题可读 */
      .card font[color], .card [style*="color"],
      .scroll-card font[color], .scroll-card [style*="color"] {
        color: var(--text) !important;
      }
      .card a, .card a font[color], .card a [style*="color"],
      .scroll-card a, .scroll-card a font[color], .scroll-card a [style*="color"] {
        color: var(--accent) !important;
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

      .eta-text { font-size: 12px; color: var(--muted); white-space: nowrap; }

      /* ==================== RSVP 视觉中心闪读浮层 ==================== */
      #crRsvp {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        background: rgba(0, 0, 0, 0.55);
        backdrop-filter: blur(8px);
        align-items: center;
        justify-content: center;
      }
      #crRsvp.open { display: flex; }
      .rsvp-panel {
        width: min(680px, 92vw);
        background: var(--surface);
        color: var(--text);
        border: 1px solid var(--border);
        border-radius: 16px;
        padding: 16px 22px 14px;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35);
        display: flex;
        flex-direction: column;
        gap: 12px;
        font-family: var(--font-family);
      }
      .rsvp-head { display: flex; align-items: center; gap: 10px; }
      .rsvp-title {
        font-size: 13px;
        color: var(--muted);
        font-weight: 600;
        letter-spacing: 0.04em;
        flex: 1;
      }
      .rsvp-badge {
        font-size: 11px;
        padding: 2px 8px;
        border-radius: 10px;
        background: var(--quote-bg);
        color: var(--muted);
        border: 1px solid var(--border);
      }
      .rsvp-badge.hidden { display: none; }
      .rsvp-stage {
        position: relative;
        height: 150px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-top: 1px solid var(--border);
        border-bottom: 1px solid var(--border);
        overflow: hidden;
      }
      /* 中央垂直准星线（上下短刻度） */
      .rsvp-stage::before,
      .rsvp-stage::after {
        content: '';
        position: absolute;
        left: 50%;
        width: 2px;
        height: 14px;
        background: var(--muted);
        opacity: 0.55;
        transform: translateX(-50%);
      }
      .rsvp-stage::before { top: 10px; }
      .rsvp-stage::after { bottom: 10px; }
      .rsvp-word {
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: baseline;
        width: 100%;
        font-size: 42px;
        font-weight: 600;
        line-height: 1.2;
        white-space: pre;
      }
      .rsvp-left { text-align: right; }
      .rsvp-orp { color: #ff6b5e; }
      .rsvp-right { text-align: left; }
      .rsvp-word.placeholder {
        display: block;
        text-align: center;
        font-size: 16px;
        font-weight: 500;
      }
      .rsvp-word.placeholder .rsvp-orp { color: var(--muted); }
      .rsvp-progress-track {
        height: 4px;
        border-radius: 2px;
        background: var(--border);
        overflow: hidden;
      }
      .rsvp-progress-fill {
        height: 100%;
        width: 0%;
        background: var(--accent);
        transition: width 0.12s linear;
      }
      .rsvp-foot { display: flex; align-items: center; gap: 10px; justify-content: center; }
      .rsvp-ctl-btn {
        background: var(--bg);
        border: 1px solid var(--border);
        color: var(--text);
        padding: 6px 12px;
        border-radius: 8px;
        font-size: 13px;
        cursor: pointer;
        transition: all 0.15s;
      }
      .rsvp-ctl-btn:hover { border-color: var(--accent); }
      .rsvp-play { min-width: 96px; font-weight: 600; }
      .rsvp-count {
        font-size: 12px;
        color: var(--muted);
        font-variant-numeric: tabular-nums;
        min-width: 70px;
        text-align: right;
      }
      .rsvp-speed-row { display: flex; align-items: center; gap: 10px; font-size: 12px; color: var(--muted); }
      .rsvp-speed-row input[type="range"] { flex: 1; accent-color: var(--accent); }
      .rsvp-speed-val { min-width: 64px; text-align: right; font-variant-numeric: tabular-nums; }
      .rsvp-hint { text-align: center; font-size: 11px; color: var(--muted); opacity: 0.8; }
      @media (max-width: 680px) {
        .rsvp-word { font-size: 32px; }
        .rsvp-stage { height: 120px; }
      }
    </style>

    <!-- 抽屉放在 topbar 之前：两者 z-index 相同，靠 DOM 顺序保证工具栏不被抽屉压住 -->
    <aside class="toc-drawer" id="tocDrawer">
      <div class="toc-head">
        <span id="tocTitle">目录</span>
        <button class="toc-close" id="tocCloseBtn" title="收起目录">✕</button>
      </div>
      <div class="toc-list" id="tocList"></div>
    </aside>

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
        <button class="icon-btn icon-only" id="tocBtn" title="目录 (O)">☰</button>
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
        <span id="etaText" class="eta-text"></span>
      </div>

      <div class="right-controls">
        <button class="icon-btn" id="rsvpBtn">⚡ 闪读本块</button>
        <button class="icon-btn" id="speakBtn">▶ 朗读</button>
        <button class="icon-btn" id="ambientQuickBtn" title="环境白噪音：关闭">🌧 白噪:关</button>
        <button class="icon-btn" id="bookmarkBtn">☆ 摘录本块</button>
        <button class="icon-btn" id="exportBtn">导出笔记 (0)</button>
        <button class="icon-btn icon-only" id="fullscreenBtn" title="全屏 (F)">⛶</button>
        <button class="icon-btn" id="settingsBtn">外观与朗读</button>
        <button class="icon-btn" id="closeBtn">退出 (ESC)</button>
      </div>
    </div>

    <div class="overall-progress" id="overallProgress">
      <div class="overall-progress-fill" id="overallProgressFill"></div>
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

      <hr class="pop-divider" />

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

      <div class="pop-row">
        <div class="pop-label">
          <span id="widthLabel">版心宽度</span>
          <span id="popWidthVal">740px</span>
        </div>
        <input type="range" id="popWidthRange" min="600" max="960" step="20" value="740" style="width:100%;accent-color:var(--accent);cursor:pointer;" />
      </div>

      <hr class="pop-divider" />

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

      <hr class="pop-divider" />

      <div class="pop-row">
        <label style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text);cursor:pointer;">
          <span id="bionicLabel">英文仿生锚点（Bionic Bold）</span>
          <input type="checkbox" id="bionicCheck" style="accent-color:var(--accent);cursor:pointer;" />
        </label>
        <div id="bionicHint" style="font-size:11px;color:var(--muted);margin-top:6px;">加粗英文单词前段字母辅助视线锚定；导出笔记、摘录与朗读文本保持纯净原文</div>
      </div>

      <hr class="pop-divider" />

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

      <hr class="pop-divider" />

      <div class="pop-row">
        <div class="pop-label"><span id="ambienceLabel">环境白噪音</span></div>
        <select id="popAmbienceSelect" class="voice-select" style="width:100%;">
          <option value="off">关闭</option>
          <option value="rain">细雨声</option>
          <option value="fireplace">壁炉暖噪</option>
          <option value="white">柔和白噪</option>
        </select>
        <div id="ambienceHint" style="font-size:11px;color:var(--muted);margin-top:6px;">浏览器实时合成，零音频文件；朗读时自动压低音量</div>
      </div>

      <div class="pop-row">
        <div class="pop-label">
          <span id="ambienceVolLabel">白噪音音量</span>
          <span id="popAmbienceVolVal">35%</span>
        </div>
        <input type="range" id="popAmbienceVolRange" min="0" max="100" step="5" value="35" style="width:100%;accent-color:var(--accent);cursor:pointer;" />
      </div>

      <hr class="pop-divider" />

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

    <button class="back-to-top" id="backToTopBtn" title="回到顶部">↑</button>

    <div class="toast" id="toast"></div>

    <div id="crLightbox">
      <div class="lb-img-wrap" id="lbImgWrap">
        <img id="lbImg" src="" alt="" />
      </div>
      <div class="lb-caption" id="lbCaption"></div>
      <div class="lb-toolbar">
        <button class="lb-btn" id="lbZoomOut">−</button>
        <span class="lb-zoom-pct" id="lbZoomPct">100%</span>
        <button class="lb-btn" id="lbZoomIn">+</button>
        <button class="lb-btn" id="lbZoomReset">1:1</button>
        <button class="lb-btn" id="lbClose">ESC</button>
      </div>
    </div>

    <div id="crRsvp" role="dialog" aria-modal="true">
      <div class="rsvp-panel">
        <div class="rsvp-head">
          <span class="rsvp-title" id="rsvpTitle">视觉中心闪读 · ORP</span>
          <span class="rsvp-badge hidden" id="rsvpPausedBadge">已暂停</span>
          <button class="rsvp-ctl-btn" id="rsvpCloseBtn">✕</button>
        </div>
        <div class="rsvp-stage">
          <div class="rsvp-word" id="rsvpWord"><span class="rsvp-left" id="rsvpLeft"></span><span class="rsvp-orp" id="rsvpOrp"></span><span class="rsvp-right" id="rsvpRight"></span></div>
        </div>
        <div class="rsvp-progress-track"><div class="rsvp-progress-fill" id="rsvpProgressFill"></div></div>
        <div class="rsvp-foot">
          <button class="rsvp-ctl-btn" id="rsvpRestartBtn">↺</button>
          <button class="rsvp-ctl-btn rsvp-play" id="rsvpPlayBtn">⏸ 暂停</button>
          <span class="rsvp-count" id="rsvpCount">0 / 0</span>
        </div>
        <div class="rsvp-speed-row">
          <span id="rsvpWpmLabel">闪读速度</span>
          <input type="range" id="rsvpWpmRange" min="150" max="650" step="10" value="300" />
          <span class="rsvp-speed-val" id="rsvpWpmVal">300 WPM</span>
        </div>
        <div class="rsvp-hint" id="rsvpHint">空格 暂停 · ←/→ ±5 词 · Esc 退出</div>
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
    host.style.setProperty('--content-width', `${clampContentWidth(settings.contentWidth)}px`);

    document.documentElement.style.setProperty('--cr-focus-accent', t.accent);
    document.documentElement.style.setProperty('--cr-focus-tint', t.focusTint);

    shadow.querySelectorAll('#themeDots .t-dot').forEach(el => {
      el.classList.toggle('active', el.dataset.theme === settings.theme);
    });
    $('fontSelect').value = settings.fontFamily;
  }

  // ==================== 排版变量变化后的联动处理 ====================
  // viewport 策略依赖像素测量，字号/宽度/字体/窗口变化后需防抖重分块；
  // 其他策略（units/semantic/cognitive）纯文本计量，仅重渲染当前块校准锚点。
  let _relayoutTimer = null;
  function scheduleRelayoutRechunk() {
    clearTimeout(_relayoutTimer);
    _relayoutTimer = setTimeout(() => {
      _relayoutTimer = null;
      const strategy = settings.chunkStrategy || 'units';
      if (strategy === 'viewport') {
        // 视口策略：字号/宽度/字体/窗口变化均影响像素高度，需重新测量分块
        const ratio = chunks.length > 1 ? currentIndex / (chunks.length - 1) : 0;
        chunks = buildChunks(rawBlocks, settings.chunkSize);
        currentIndex = Math.min(Math.round(ratio * (chunks.length - 1)), chunks.length - 1);
        renderProgressNodes();
        if (settings.cardLayout === 'scroll') buildScrollStage();
        goToChunk(currentIndex, 'none', true);
        updateProgressUI();
      } else {
        // 纯文本策略：CSS 变量已由 applyThemeAndFont 更新，仅需重渲染当前块校准锚点
        if (settings.mode === 'card') {
          if (settings.cardLayout === 'scroll') buildScrollStage();
          renderCardMode('none', true);
        } else {
          renderInPlaceFocus(true);
        }
        updateProgressUI();
      }
    }, 200);
  }

  function saveState() {
    if (!chrome.runtime?.id) {
      showToast(t('toastExtUpdated'));
      return;
    }
    // 销毁期间严禁覆写存储进度（卸载节点/容器高度归零瞬间不得把进度坍缩成第 1 块或块首）
    if (isTearingDown) return;
    // 恢复定位期间严禁覆写存储进度（避免定位途经中间块把历史进度覆写）
    if (isRestoringPosition) return;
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
          anchoredChunkIndex: currentIndex,
          anchoredParagraphIndex: primaryAnchorByChunk.get(currentIndex)?.index ?? -1,
          anchoredTextSnippet: primaryAnchorByChunk.get(currentIndex)?.snippet ?? '',
          anchoredSentenceIndex: sentenceAnchorIndexByChunk.get(currentIndex) ?? -1,
          anchoredSentenceSnippet: sentenceAnchorByChunk.get(currentIndex) ?? '',
          notes: savedNotes,
          updatedAt: Date.now()
        }
      });
    } catch (_) {
      showToast(t('toastExtCtxUpdated'));
    }
  }

  const AUTO_RESUME_SESSION_KEY = 'autoResumeSession';
  function normalizeResumeUrl(url) {
    try {
      const u = new URL(url);
      return u.origin + u.pathname + u.search;
    } catch {
      return url;
    }
  }

  function persistAutoResumeSession() {
    if (!chrome.runtime?.id || isTearingDown) return;
    try {
      chrome.storage.local.set({
        [AUTO_RESUME_SESSION_KEY]: {
          enabled: true,
          origin: location.origin,
          mode: settings.mode,
          lastUrl: normalizeResumeUrl(location.href),
          updatedAt: Date.now()
        }
      });
    } catch (_) {}
  }

  function clearAutoResumeSession() {
    if (!chrome.runtime?.id) return;
    try {
      chrome.storage.local.remove(AUTO_RESUME_SESSION_KEY);
    } catch (_) {}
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

    syncBookmarkBtnUI();
    $('exportBtn').textContent = t('exportBtn', { n: savedNotes.length });
    updateEtaUI();
    if (tocSource !== chunks) renderToc();
    updateOverallProgress();
    updateBackToTop();
    syncTocActive();
    if (currentIndex === total - 1 && !finishedRecorded) {
      finishedRecorded = true;
      recordArticleFinished();
    }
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
    if (keepButtonIdle) syncSpeakBtnUI();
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
    syncSpeakBtnUI();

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
        // 朗读到该句：立即锁定句子级指纹 + 句索引 + 所在段落为主锚点
        if (paraIdx >= 0) setSentenceAnchor(currentIndex, paraIdx, text, Number(el.dataset.sentenceIndex));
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
    syncSpeakBtnUI();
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
    if (paraIdx >= 0) setSentenceAnchor(chunkIdx, paraIdx, sentenceFullText(card || pagedCardEl, el), Number(el.dataset.sentenceIndex));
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
        markInPlaceManualSwitch();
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

  // 句子级指纹：归一化空白后取前 36 字
  function sentenceTextSnippet(text) {
    return anchorTextSnippet(text, 36);
  }

  // 三重定位（严格限定在目标块容器内）：①sentenceIndex 对应句指纹吻合→精准命中该句（零撞车）；
  // ②分块变化致句索引偏移时，块内搜索包含句指纹的元素；③回退段指纹→旧段索引
  function resolveAnchorTarget(paragraphTexts, sentenceEntries, sentenceSnippet, snippet, fallbackIndex = -1, sentenceIndex = -1) {
    if (sentenceSnippet) {
      if (sentenceIndex >= 0) {
        const exact = sentenceEntries.find(entry => entry.index === sentenceIndex);
        if (exact && exact.paraIdx >= 0 && sentenceTextSnippet(exact.text) === sentenceSnippet) {
          return { paraIdx: exact.paraIdx, sentenceEl: exact.el, sentenceIndex: exact.index };
        }
      }
      const hit = sentenceEntries.find(entry => entry.paraIdx >= 0 && sentenceTextSnippet(entry.text) === sentenceSnippet);
      if (hit) return { paraIdx: hit.paraIdx, sentenceEl: hit.el, sentenceIndex: hit.index };
    }
    return { paraIdx: findAnchorParagraphIndex(paragraphTexts, snippet, fallbackIndex), sentenceEl: null, sentenceIndex: -1 };
  }

  // 汇总卡片内句子元素（一句可能拆为多个 span，按 data-sentence-index 合并），映射到所在段落索引
  function buildSentenceEntries(card, paragraphs) {
    if (!card) return [];
    const byIndex = new Map();
    card.querySelectorAll('[data-sentence-index]').forEach(el => {
      const idx = Number(el.dataset.sentenceIndex);
      if (!byIndex.has(idx)) byIndex.set(idx, []);
      byIndex.get(idx).push(el);
    });
    return Array.from(byIndex.entries()).map(([idx, els]) => {
      const el = els[0];
      const text = els.map(part => part.textContent).join('').trim();
      const paragraph = el.closest('h1, h2, h3, h4, p, li, blockquote, pre, figure, img, table');
      return { index: idx, text, el, paraIdx: paragraphs.indexOf(paragraph) };
    });
  }

  // 取某句完整文本（一句可能拆为多个同索引 span）
  function sentenceFullText(root, el) {
    const idx = el?.dataset?.sentenceIndex;
    if (!root || idx == null) return el?.textContent || '';
    return Array.from(root.querySelectorAll('[data-sentence-index="' + idx + '"]'))
      .map(part => part.textContent).join('');
  }

  // 点击某句朗读 / 划词摘录：立即锁定该句（索引+指纹）及其所在段落为主锚点并写入存储
  function setSentenceAnchor(chunkIdx, paraIdx, sentenceText, sentenceIndex = -1) {
    if (paraIdx < 0) return;
    setPrimaryAnchor(chunkIdx, paraIdx);
    const snippet = sentenceTextSnippet(sentenceText);
    if (snippet) {
      sentenceAnchorByChunk.set(chunkIdx, snippet);
      sentenceAnchorIndexByChunk.set(chunkIdx, Number.isInteger(sentenceIndex) && sentenceIndex >= 0 ? sentenceIndex : -1);
      saveState();
    }
  }

  // 恢复定位专用：对真实滚动容器（流式 #stageScroll / 单块 #pagedCard）直接赋值 scrollTop，
  // 临时关闭 CSS scroll-behavior:smooth 保证瞬时直达；目标落在容器可视高度 35% 处
  function restoreScrollTo(container, target) {
    if (!container || !target) return -1;
    const topbarH = topbarEl?.offsetHeight || 64;
    const containerRect = container.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    // 目标相对容器内容顶部的偏移；容器顶边若被固定工具栏（约 64px）覆盖则扣除，防止目标藏到工具栏后
    const visibleTop = Math.max(containerRect.top, topbarH);
    const targetOffset = targetRect.top - visibleTop + container.scrollTop;
    const desired = Math.max(0, Math.round(targetOffset - container.clientHeight * 0.35));
    const prevBehavior = container.style.scrollBehavior;
    container.style.scrollBehavior = 'auto';
    container.scrollTop = desired;
    container.style.scrollBehavior = prevBehavior;
    return container.scrollTop;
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
    // 主锚点切换到其他段落时，旧句子指纹与句索引随之失效
    if (prev && prev.index !== paraIdx) {
      sentenceAnchorByChunk.delete(chunkIdx);
      sentenceAnchorIndexByChunk.delete(chunkIdx);
    }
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
    if (isTearingDown || document.visibilityState === 'hidden' || settings.mode !== 'card') return;
    // 专注阅读采样：60 秒内有交互才计入有效时长（剔除挂机）；TTS/闪读期间不采样
    const lastActivity = Math.max(lastUserActivityAt, lastScrollAt);
    if (Date.now() - lastActivity <= 60000 && !ttsState.isSpeaking && !isRsvpOpen()) {
      if (readingSample.chunkIdx !== currentIndex) {
        flushReadingSample();
        readingSample.chunkIdx = currentIndex;
      }
      readingSample.activeMs += 500;
      focusPending.ms += 500;
      if (focusPending.ms >= 15000) flushFocusStats();
    }
    if (++etaTickCount % 10 === 0) updateEtaUI();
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
    if (lastScrollAt > 0 && !ttsState.isSpeaking && !isRestoringPosition && Date.now() > primaryIdleSuppressedUntil && Date.now() - lastScrollAt > 2500) {
      const paragraphs = anchorParagraphs(card);
      const idx = pickPrimaryAnchorIndex(paragraphs.map(p => p.getBoundingClientRect()), window.innerHeight);
      if (idx >= 0 && idx !== primaryAnchorByChunk.get(currentIndex)?.index) setPrimaryAnchor(currentIndex, idx);
    }
  }, 500);

  // ==================== 7.7 RSVP 闪读纯函数（ORP 对齐 / 中英分词 / 标点停顿） ====================
  // 英文最佳识别点：1 字母第 1 位、2–5 第 2 位、6–9 第 3 位、10–13 第 4 位、14+ 第 5 位（约词长 30%）
  function rsvpOrpIndex(len) {
    if (len <= 1) return 0;
    if (len <= 5) return 1;
    if (len <= 9) return 2;
    if (len <= 13) return 3;
    return 4;
  }

  // 带前后标点的词按核心词长计算 ORP，再偏移回原字符串位置
  function rsvpWordOrp(word) {
    const lead = (word.match(/^[^A-Za-z0-9]+/) || [''])[0].length;
    const core = word.replace(/^[^A-Za-z0-9]+/, '').replace(/[^A-Za-z0-9]+$/, '');
    return lead + rsvpOrpIndex(core.length || word.length);
  }

  // 标点微停顿：逗号/分号 1.4x，句末/段落换行 2.0x，长单词（≥10 字母）1.25x
  function rsvpPauseMultiplier(token) {
    const text = (token || '').trim();
    if (!text) return 2.0;
    if (/[。！？!?…]$/.test(text) || /\.$/.test(text)) return 2.0;
    if (/[，、；,;]$/.test(text)) return 1.4;
    const letters = text.match(/[A-Za-z]/g);
    if (letters && letters.length >= 10) return 1.25;
    return 1;
  }

  // 中文按 2–3 字短词组切分，余 3 字整组收取，避免尾部落单字
  function rsvpCjkGroups(run) {
    const groups = [];
    let rest = run || '';
    while (rest.length > 0) {
      const take = rest.length === 3 ? 3 : Math.min(2, rest.length);
      groups.push(rest.slice(0, take));
      rest = rest.slice(take);
    }
    return groups;
  }

  // 中英混排分词：英文按词、CJK 按短词组；孤立标点并入前一 token；段落换行强制 2.0x 停顿
  function rsvpTokensFromText(text) {
    const tokens = [];
    const pieceRe = /[一-鿿㐀-䶿぀-ヿ가-힯]+|[^\s一-鿿㐀-䶿぀-ヿ가-힯]+/g;
    const cjkRe = /[一-鿿㐀-䶿぀-ヿ가-힯]/;
    const lines = (text || '').split(/\n+/);
    lines.forEach((line, lineIdx) => {
      const pieces = line.match(pieceRe) || [];
      pieces.forEach(piece => {
        if (cjkRe.test(piece[0])) {
          rsvpCjkGroups(piece).forEach(group => {
            tokens.push({ text: group, orp: Math.floor((group.length - 1) / 2), pause: rsvpPauseMultiplier(group), kind: 'cjk' });
          });
        } else if (/^[\p{P}\p{S}]+$/u.test(piece) && !/[([{（【《「『“‘$]/.test(piece) && tokens.length > 0) {
          const prev = tokens[tokens.length - 1];
          prev.text += piece;
          prev.pause = Math.max(prev.pause, rsvpPauseMultiplier(prev.text));
        } else {
          tokens.push({ text: piece, orp: rsvpWordOrp(piece), pause: rsvpPauseMultiplier(piece), kind: 'word' });
        }
      });
      if (lineIdx < lines.length - 1 && tokens.length > 0) {
        const last = tokens[tokens.length - 1];
        last.pause = Math.max(last.pause, 2.0);
      }
    });
    return tokens;
  }

  // ==================== 7.8 RSVP 闪读浮层控制 ====================
  const rsvpEl = $('crRsvp');
  const rsvpState = { tokens: [], index: 0, playing: false, timer: null };

  function isRsvpOpen() {
    return rsvpEl.classList.contains('open');
  }

  // 从当前块提取闪读序列：代码块/图表显示紧凑占位，段落边界强制 2.0x 停顿
  function rsvpCollectTokens() {
    const nodes = chunks[currentIndex] || [];
    const tokens = [];
    nodes.forEach(node => {
      if (node.tagName === 'PRE' || node.querySelector?.('pre')) {
        tokens.push({ text: t('rsvpCodeSkipped'), orp: 0, pause: 2.0, kind: 'placeholder' });
        return;
      }
      if (['IMG', 'TABLE', 'FIGURE'].includes(node.tagName)) {
        tokens.push({ text: t('rsvpMediaSkipped'), orp: 0, pause: 2.0, kind: 'placeholder' });
        return;
      }
      const text = (node.textContent || '').trim();
      if (!text) return;
      tokens.push(...rsvpTokensFromText(text));
      if (tokens.length) {
        const last = tokens[tokens.length - 1];
        last.pause = Math.max(last.pause, 2.0);
      }
    });
    return tokens;
  }

  function syncRsvpPlayBtn() {
    const btn = $('rsvpPlayBtn');
    if (!btn) return;
    btn.textContent = rsvpState.playing ? t('rsvpPauseBtn') : t('rsvpPlayBtn');
    $('rsvpPausedBadge').classList.toggle('hidden', rsvpState.playing);
    $('rsvpPausedBadge').textContent = t('rsvpPausedBadge');
  }

  function renderRsvpToken() {
    const token = rsvpState.tokens[rsvpState.index];
    if (!token) return;
    const wordEl = $('rsvpWord');
    if (token.kind === 'placeholder') {
      wordEl.classList.add('placeholder');
      $('rsvpLeft').textContent = '';
      $('rsvpOrp').textContent = token.text;
      $('rsvpRight').textContent = '';
      wordEl.style.fontSize = '';
    } else {
      wordEl.classList.remove('placeholder');
      const orp = Math.min(token.orp, token.text.length - 1);
      $('rsvpLeft').textContent = token.text.slice(0, orp);
      $('rsvpOrp').textContent = token.text[orp] || '';
      $('rsvpRight').textContent = token.text.slice(orp + 1);
      wordEl.style.fontSize = token.text.length > 14 ? '30px' : '';
    }
    $('rsvpCount').textContent = `${rsvpState.index + 1} / ${rsvpState.tokens.length}`;
    $('rsvpProgressFill').style.width = `${((rsvpState.index + 1) / rsvpState.tokens.length) * 100}%`;
  }

  function rsvpScheduleNext() {
    clearTimeout(rsvpState.timer);
    if (!rsvpState.playing || !isRsvpOpen()) return;
    const token = rsvpState.tokens[rsvpState.index];
    if (!token) {
      finishRsvp();
      return;
    }
    renderRsvpToken();
    const delay = (60000 / settings.rsvpWpm) * token.pause;
    rsvpState.timer = setTimeout(() => {
      rsvpState.index += 1;
      if (rsvpState.index >= rsvpState.tokens.length) {
        finishRsvp();
        return;
      }
      rsvpScheduleNext();
    }, delay);
  }

  // 播完本块：关闭浮层回到原卡片，currentIndex 与阅读进度不变
  function finishRsvp() {
    closeRsvp();
    showToast(t('rsvpDone'));
  }

  function toggleRsvpPlay() {
    if (rsvpState.index >= rsvpState.tokens.length) rsvpState.index = 0;
    rsvpState.playing = !rsvpState.playing;
    syncRsvpPlayBtn();
    if (rsvpState.playing) rsvpScheduleNext();
    else clearTimeout(rsvpState.timer);
  }

  function restartRsvp() {
    rsvpState.index = 0;
    rsvpState.playing = true;
    syncRsvpPlayBtn();
    rsvpScheduleNext();
  }

  function rsvpSeek(delta) {
    if (!rsvpState.tokens.length) return;
    rsvpState.index = Math.max(0, Math.min(rsvpState.tokens.length - 1, rsvpState.index + delta));
    renderRsvpToken();
    if (rsvpState.playing) rsvpScheduleNext();
  }

  function openRsvp() {
    if (isRsvpOpen()) return;
    const tokens = rsvpCollectTokens();
    if (!tokens.length) {
      showToast(t('rsvpEmpty'));
      return;
    }
    if (ttsState.isSpeaking) stopSpeaking(true);
    shadow.activeElement?.blur?.();
    rsvpState.tokens = tokens;
    rsvpState.index = 0;
    rsvpState.playing = true;
    $('rsvpWpmRange').value = settings.rsvpWpm;
    $('rsvpWpmVal').textContent = t('rsvpWpmUnit', { n: settings.rsvpWpm });
    rsvpEl.classList.add('open');
    syncRsvpPlayBtn();
    rsvpScheduleNext();
  }

  function closeRsvp() {
    clearTimeout(rsvpState.timer);
    rsvpState.playing = false;
    rsvpEl.classList.remove('open');
  }

  $('rsvpBtn').addEventListener('click', openRsvp);
  $('rsvpCloseBtn').addEventListener('click', closeRsvp);
  $('rsvpPlayBtn').addEventListener('click', toggleRsvpPlay);
  $('rsvpRestartBtn').addEventListener('click', restartRsvp);
  $('rsvpWpmRange').addEventListener('input', (e) => {
    settings.rsvpWpm = Math.max(150, Math.min(650, parseInt(e.target.value, 10) || 300));
    $('rsvpWpmVal').textContent = t('rsvpWpmUnit', { n: settings.rsvpWpm });
    saveState();
    if (rsvpState.playing) rsvpScheduleNext();
  });
  rsvpEl.addEventListener('click', (e) => {
    if (e.target === rsvpEl) closeRsvp();
  });

  // ==================== 7.9 自适应阅读速度与剩余时长 ====================
  // 冷启动默认速度：中文 350 字/分、英文 220 词/分
  function coldStartWpm(isCjk) {
    return isCjk ? 350 : 220;
  }

  // 有效阅读速度样本：停留不足 5 秒或字数为 0 不产生样本；限速 [60, 1500] 剔除异常
  function sampleEwpm(units, activeMs) {
    if (!(units > 0) || !(activeMs >= 5000)) return 0;
    const wpm = units / (activeMs / 60000);
    return Math.max(60, Math.min(1500, wpm));
  }

  // 平滑移动平均（EWMA）：新样本默认权重 0.25
  function smoothWpm(prevWpm, sampleWpm, alpha = 0.25) {
    if (!(sampleWpm > 0)) return prevWpm;
    if (!(prevWpm > 0)) return sampleWpm;
    return prevWpm * (1 - alpha) + sampleWpm * alpha;
  }

  // 当前生效速度：TTS 朗读中直接按冷启动基准 × 语速倍率换算
  function effectiveWpm(calibrated, isCjk, ttsRate) {
    if (ttsRate > 0) return coldStartWpm(isCjk) * ttsRate;
    return calibrated > 0 ? calibrated : coldStartWpm(isCjk);
  }

  function remainingMinutes(units, wpm) {
    if (!(units > 0) || !(wpm > 0)) return 0;
    return units / wpm;
  }

  // 展示取整：< 1 分钟返回 0（显示「< 1 分钟」），否则四舍五入且至少 1
  function etaDisplayMinutes(minutes) {
    if (minutes < 1) return 0;
    return Math.max(1, Math.round(minutes));
  }

  const readingSample = { chunkIdx: -1, activeMs: 0 };
  let lastUserActivityAt = Date.now();
  let etaTickCount = 0;

  function chunkReadingStats(idx) {
    let units = 0;
    let cjk = 0;
    (chunks[idx] || []).forEach(node => {
      const text = node.textContent || '';
      units += countReadingUnits(text);
      cjk += (text.match(/[一-鿿㐀-䶿]/g) || []).length;
    });
    return { units, cjk };
  }

  // 结算当前块的有效阅读时长为速度样本，EWMA 校准后持久化
  function flushReadingSample() {
    const idx = readingSample.chunkIdx;
    const activeMs = readingSample.activeMs;
    readingSample.activeMs = 0;
    if (idx < 0 || idx >= chunks.length) return;
    const stats = chunkReadingStats(idx);
    const sample = sampleEwpm(stats.units, activeMs);
    if (!sample) return;
    focusPending.words += stats.units;
    const isCjk = stats.cjk > stats.units / 2;
    const base = settings.calibratedWpm > 0 ? settings.calibratedWpm : coldStartWpm(isCjk);
    settings.calibratedWpm = Math.round(smoothWpm(base, sample));
    saveState();
  }

  function updateEtaUI() {
    const etaEl = $('etaText');
    if (!etaEl) return;
    let units = 0;
    let cjk = 0;
    for (let i = currentIndex; i < chunks.length; i++) {
      const stats = chunkReadingStats(i);
      units += stats.units;
      cjk += stats.cjk;
    }
    if (!units) {
      etaEl.textContent = '';
      return;
    }
    const isCjk = cjk > units / 2;
    const ttsRate = ttsState.isSpeaking && !ttsState.isPaused ? settings.ttsRate : 0;
    const mins = etaDisplayMinutes(remainingMinutes(units, effectiveWpm(settings.calibratedWpm, isCjk, ttsRate)));
    etaEl.textContent = mins === 0 ? t('etaLessMinute') : t('etaMinutes', { n: mins });
  }

  // ==================== 7.10 每日专注阅读统计（纯本地 cr_stats_daily） ====================
  function statsDateKey(ts) {
    const d = new Date(ts);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function emptyDailyStats() {
    return { totals: { words: 0, minutes: 0, finished: 0 }, days: {}, done: [] };
  }

  // 按日期累加字/词数与专注分钟，同时累加全量 totals
  function addDailyDelta(stats, dateKey, words, minutes) {
    const day = stats.days[dateKey] || (stats.days[dateKey] = { words: 0, minutes: 0, finished: 0 });
    day.words += words;
    day.minutes += minutes;
    stats.totals.words += words;
    stats.totals.minutes += minutes;
    return stats;
  }

  // 完读一次性计数：同一篇文章（pageKey）只计一次，done 列表最多保留 500 条
  function markArticleFinished(stats, dateKey, pageId) {
    if (stats.done.includes(pageId)) return false;
    stats.done.push(pageId);
    if (stats.done.length > 500) stats.done.splice(0, stats.done.length - 500);
    const day = stats.days[dateKey] || (stats.days[dateKey] = { words: 0, minutes: 0, finished: 0 });
    day.finished += 1;
    stats.totals.finished += 1;
    return true;
  }

  // 每日明细只保留最近 keepDays 天（含今天），totals 永久累计
  function pruneDailyStats(stats, todayKey, keepDays = 14) {
    const cutoff = new Date(todayKey + 'T00:00:00');
    cutoff.setDate(cutoff.getDate() - (keepDays - 1));
    const cutoffKey = statsDateKey(cutoff.getTime());
    Object.keys(stats.days).forEach(k => {
      if (k < cutoffKey) delete stats.days[k];
    });
    return stats;
  }

  const focusPending = { words: 0, ms: 0 };
  let finishedRecorded = false;

  function persistDailyStats(mutator) {
    if (!chrome.runtime?.id) return;
    chrome.storage.local.get('cr_stats_daily', (res) => {
      const stats = res.cr_stats_daily && res.cr_stats_daily.days ? res.cr_stats_daily : emptyDailyStats();
      const today = statsDateKey(Date.now());
      mutator(stats, today);
      pruneDailyStats(stats, today, 14);
      chrome.storage.local.set({ cr_stats_daily: stats });
    });
  }

  function takeFocusPending() {
    const words = Math.round(focusPending.words);
    const minutes = Math.round((focusPending.ms / 60000) * 100) / 100;
    focusPending.words = 0;
    focusPending.ms = 0;
    return { words, minutes };
  }

  function flushFocusStats() {
    const { words, minutes } = takeFocusPending();
    if (words <= 0 && minutes <= 0) return;
    persistDailyStats((stats, today) => addDailyDelta(stats, today, words, minutes));
  }

  function recordArticleFinished() {
    const { words, minutes } = takeFocusPending();
    persistDailyStats((stats, today) => {
      if (words > 0 || minutes > 0) addDailyDelta(stats, today, words, minutes);
      markArticleFinished(stats, today, pageKey);
    });
  }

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
  function getInPlaceChunkRect(nodes) {
    if (!nodes || !nodes.length) return null;
    let top = Infinity;
    let bottom = -Infinity;
    for (const node of nodes) {
      if (!node || typeof node.getBoundingClientRect !== 'function') continue;
      if ('isConnected' in node && !node.isConnected) continue;
      const r = node.getBoundingClientRect();
      if (r.top < top) top = r.top;
      if (r.bottom > bottom) bottom = r.bottom;
    }
    if (!Number.isFinite(top) || !Number.isFinite(bottom)) return null;
    return { top, bottom };
  }

  function pickInPlaceScrollChunk(rects, currentIdx, viewportHeight, scrollDelta = 0, scrollMetrics = null) {
    if (!Array.isArray(rects) || rects.length === 0 || !(viewportHeight > 0)) return currentIdx;
    const total = rects.length;
    const clampedIdx = Math.max(0, Math.min(total - 1, currentIdx));

    if (scrollMetrics) {
      const { scrollTop = 0, clientHeight = viewportHeight, scrollHeight = 0 } = scrollMetrics;
      if (scrollHeight - clientHeight > 80 && scrollTop + clientHeight >= scrollHeight - 24) {
        return total - 1;
      }
    }

    const downLine = viewportHeight * 0.4;
    const upLine = viewportHeight * 0.6;
    const focusLine = viewportHeight * 0.38;

    const pickNearestVisible = () => {
      let bestIdx = -1;
      let bestEdgeDist = Infinity;
      let bestCenterDist = Infinity;
      for (let i = 0; i < total; i++) {
        const r = rects[i];
        if (!r || r.bottom <= 0 || r.top >= viewportHeight) continue;
        const edgeDist = r.top <= focusLine && r.bottom >= focusLine
          ? 0
          : (r.bottom < focusLine ? focusLine - r.bottom : r.top - focusLine);
        const centerDist = Math.abs((r.top + r.bottom) / 2 - focusLine);
        if (edgeDist < bestEdgeDist || (edgeDist === bestEdgeDist && centerDist < bestCenterDist)) {
          bestEdgeDist = edgeDist;
          bestCenterDist = centerDist;
          bestIdx = i;
        }
      }
      return bestIdx >= 0 ? bestIdx : clampedIdx;
    };

    const currRect = rects[clampedIdx];
    const isCurrOutOfView = !currRect || currRect.bottom <= 0 || currRect.top >= viewportHeight;
    const isBigJump = isCurrOutOfView || Math.abs(scrollDelta) >= viewportHeight * 0.8;
    if (isBigJump) {
      return pickNearestVisible();
    }

    if (scrollDelta >= 0 && clampedIdx + 1 < total) {
      const nextRect = rects[clampedIdx + 1];
      if (nextRect && nextRect.top <= downLine) {
        if (nextRect.bottom < focusLine) return pickNearestVisible();
        return clampedIdx + 1;
      }
    }

    if (scrollDelta <= 0 && clampedIdx - 1 >= 0) {
      const prevRect = rects[clampedIdx - 1];
      if (prevRect && prevRect.bottom >= upLine) {
        if (prevRect.top > focusLine) return pickNearestVisible();
        return clampedIdx - 1;
      }
    }

    return clampedIdx;
  }

  function canAutoFollowInPlaceScroll(state) {
    if (!state) return false;
    if (state.mode !== 'focus') return false;
    if (state.isTearingDown || state.isRestoringPosition) return false;
    if (state.isTtsSpeaking) return false;
    if ((state.now ?? Date.now()) < (state.manualCooldownUntil || 0)) return false;
    return true;
  }

  function markInPlaceManualSwitch(now = Date.now()) {
    inPlaceManualCooldownUntil = now + IN_PLACE_MANUAL_COOLDOWN_MS;
    clearTimeout(inPlaceScrollTimer);
    inPlaceScrollTimer = null;
  }

  function focusChunk(nextIdx, options = {}) {
    if (nextIdx < 0 || nextIdx >= chunks.length) return;
    const shouldScroll = options.scroll !== false;
    if (nextIdx !== currentIndex) {
      flushReadingSample();
      readingSample.chunkIdx = nextIdx;
      readingSample.activeMs = 0;
      if (focusPending.words > 0) flushFocusStats();
    }
    currentIndex = nextIdx;
    if (shouldScroll && settings.mode !== 'card') {
      markInPlaceManualSwitch();
    }
    if (settings.mode === 'card') {
      renderCardMode('none', shouldScroll);
    } else {
      renderInPlaceFocus(shouldScroll);
    }
  }

  function runInPlaceScrollFollow() {
    const currentScrollY = window.scrollY ?? (document.scrollingElement?.scrollTop || 0);
    const prevScrollY = inPlaceLastScrollY === null ? currentScrollY : inPlaceLastScrollY;
    const scrollDelta = currentScrollY - prevScrollY;
    inPlaceLastScrollY = currentScrollY;

    if (!canAutoFollowInPlaceScroll({
      mode: settings.mode,
      isTearingDown,
      isRestoringPosition,
      isTtsSpeaking: ttsState.isSpeaking,
      manualCooldownUntil: inPlaceManualCooldownUntil,
      now: Date.now()
    })) {
      return;
    }
    if (!chunks.length) return;

    const scrollEl = document.scrollingElement || document.documentElement;
    const rects = chunks.map(nodes => getInPlaceChunkRect(nodes));
    const scrollMetrics = scrollEl ? {
      scrollTop: currentScrollY,
      clientHeight: scrollEl.clientHeight || window.innerHeight,
      scrollHeight: scrollEl.scrollHeight || 0
    } : null;
    const nextIdx = pickInPlaceScrollChunk(rects, currentIndex, window.innerHeight, scrollDelta, scrollMetrics);
    if (nextIdx !== currentIndex) {
      focusChunk(nextIdx, { scroll: false });
    }
  }

  function scheduleInPlaceScrollFollow() {
    if (isTearingDown || settings.mode !== 'focus') return;
    const currentScrollY = window.scrollY ?? (document.scrollingElement?.scrollTop || 0);
    if (inPlaceLastScrollY === null) {
      inPlaceLastScrollY = currentScrollY;
    }
    clearTimeout(inPlaceScrollTimer);
    inPlaceScrollTimer = setTimeout(() => {
      inPlaceScrollTimer = null;
      runInPlaceScrollFollow();
    }, IN_PLACE_SCROLL_DEBOUNCE_MS);
  }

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
        // 恢复定位期间直接对滚动容器瞬时赋值 scrollTop，避免 CSS smooth 平滑滚动途经中间块
        if (isRestoringPosition) {
          restoreScrollTo(stageScrollEl, cards[currentIndex]);
        } else {
          cards[currentIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      updateProgressUI();
      saveState();
      if (onDone) onDone();
    }
  }

  function goToChunk(nextIdx, direction = 'none', scrollToActive = true, autoContinueSpeech = false) {
    if (nextIdx < 0 || nextIdx >= chunks.length) return;

    if (nextIdx !== currentIndex) {
      flushReadingSample();
      readingSample.chunkIdx = nextIdx;
      readingSample.activeMs = 0;
      if (focusPending.words > 0) flushFocusStats();
    }

    const session = ttsState.session;
    if (session && !autoContinueSpeech) {
      stopSpeaking(true);
    }

    currentIndex = nextIdx;
    if (settings.mode !== 'card' && !autoContinueSpeech) {
      markInPlaceManualSwitch();
    }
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
      persistAutoResumeSession();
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
  function onPagedCardScroll() {
    lastScrollAt = Date.now();
    scheduleScrollSync();
  }
  function onStageScroll() {
    lastScrollAt = Date.now();
    scheduleScrollSync();
    if (scrollTicking || settings.mode !== 'card' || settings.cardLayout !== 'scroll') return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      // 销毁/恢复定位期间禁止滚动采样切换 currentIndex / 覆写存储进度
      if (isTearingDown || isRestoringPosition) {
        scrollTicking = false;
        return;
      }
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
  }
  pagedCardEl.addEventListener('scroll', onPagedCardScroll, { passive: true });
  stageScrollEl.addEventListener('scroll', onStageScroll, { passive: true });

  // 恢复校准窗口内识别用户手动滚动（滚轮/触摸/滚动按键），提前终止图片加载重校准
  function onRestoreUserScroll(event) {
    if (restoreCalibrateDeadline <= Date.now()) return;
    if (event?.type === 'keydown' && !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) return;
    userScrolledSinceRestore = true;
  }
  stageScrollEl.addEventListener('wheel', onRestoreUserScroll, { passive: true });
  stageScrollEl.addEventListener('touchstart', onRestoreUserScroll, { passive: true });
  pagedCardEl.addEventListener('wheel', onRestoreUserScroll, { passive: true });
  pagedCardEl.addEventListener('touchstart', onRestoreUserScroll, { passive: true });
  document.addEventListener('keydown', onRestoreUserScroll, true);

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
    scheduleRelayoutRechunk();
    saveState();
  });

  const popFontRange = $('popFontRange');
  const popFontVal = $('popFontSizeVal');
  popFontRange.addEventListener('input', () => {
    settings.fontSize = Number(popFontRange.value);
    popFontVal.textContent = t('fontSizeUnit', { n: settings.fontSize });
    applyThemeAndFont();
    scheduleRelayoutRechunk();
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
    updateEtaUI();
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

  // ==================== 11c. 版心宽度与环境白噪音控件 ====================
  const popWidthRange = $('popWidthRange');
  const popWidthVal = $('popWidthVal');
  popWidthRange.addEventListener('input', () => {
    settings.contentWidth = clampContentWidth(popWidthRange.value);
    popWidthVal.textContent = t('widthUnit', { n: settings.contentWidth });
    applyThemeAndFont();
    scheduleRelayoutRechunk();
  });
  popWidthRange.addEventListener('change', () => saveState());

  // 快捷按钮 UI：文案 / 三语 title / 非 Off 高亮激活态
  function syncAmbientQuickBtn() {
    const btn = $('ambientQuickBtn');
    if (!btn) return;
    const kind = settings.ambience || 'off';
    const suffix = kind.charAt(0).toUpperCase() + kind.slice(1);
    btn.textContent = t('ambientQuick' + suffix);
    btn.title = t('ambientQuick' + suffix + 'Title');
    btn.classList.toggle('toggled', kind !== 'off');
  }

  // 快捷按钮与设置面板下拉框的唯一写入入口：双向同步 + 即时持久化
  function setAmbience(kind) {
    settings.ambience = (kind === 'off' || AMBIENCE_RECIPES[kind]) ? kind : 'off';
    const select = $('popAmbienceSelect');
    if (select) select.value = settings.ambience;
    syncAmbience();
    syncAmbientQuickBtn();
    saveState();
  }

  const popAmbienceSelect = $('popAmbienceSelect');
  popAmbienceSelect.addEventListener('change', () => setAmbience(popAmbienceSelect.value));
  $('ambientQuickBtn').addEventListener('click', () => setAmbience(nextAmbienceKind(settings.ambience)));

  const popAmbienceVolRange = $('popAmbienceVolRange');
  const popAmbienceVolVal = $('popAmbienceVolVal');
  popAmbienceVolRange.addEventListener('input', () => {
    settings.ambienceVolume = Math.max(0, Math.min(1, Number(popAmbienceVolRange.value) / 100));
    popAmbienceVolVal.textContent = `${Math.round(settings.ambienceVolume * 100)}%`;
    applyAmbienceGain();
  });
  popAmbienceVolRange.addEventListener('change', () => saveState());

  // ==================== 11d. 目录大纲 / 整体进度 / 回到顶部 / 全屏 ====================
  const tocDrawerEl = $('tocDrawer');
  const tocListEl = $('tocList');
  const backToTopEl = $('backToTopBtn');
  const overallFillEl = $('overallProgressFill');
  let tocEntries = [];
  let tocSource = null;
  let tocFlashEl = null;
  let tocFlashTimer = null;

  // 当前真实滚动容器（原位聚焦模式退回文档滚动元素）
  function activeScrollContainer() {
    if (settings.mode !== 'card') return document.scrollingElement || document.documentElement;
    return settings.cardLayout === 'paged' ? pagedCardEl : stageScrollEl;
  }

  // 卡片内与分块节点一一对应的一级元素（流式卡片需跳过块标签）
  function cardBlockElements(card) {
    if (!card) return [];
    return Array.from(card.children).filter(el => !el.classList.contains('scroll-card-tag'));
  }

  function tocEntryElement(entry) {
    if (settings.mode !== 'card') return entry.node?.isConnected ? entry.node : null;
    const card = settings.cardLayout === 'paged'
      ? (entry.chunkIndex === currentIndex ? pagedCardEl : null)
      : stageScrollEl.querySelectorAll('.scroll-card')[entry.chunkIndex];
    return cardBlockElements(card)[entry.nodeIndex] || null;
  }

  function renderToc() {
    tocSource = chunks;
    tocEntries = extractTocEntries(chunks);
    tocListEl.replaceChildren();
    if (!tocEntries.length) {
      // 兜底：无 H1–H4 且总块数 >= 2 时，按分块生成简易目录
      const validChunks = chunks.filter(c => Array.isArray(c) && c.length > 0);
      if (validChunks.length >= 2) {
        tocEntries = [];
        validChunks.forEach((nodes, vi) => {
          // 找到该 valid chunk 在原始 chunks 中的真实索引
          let realIdx = 0, seen = 0;
          for (let ci = 0; ci < chunks.length; ci++) {
            if (Array.isArray(chunks[ci]) && chunks[ci].length > 0) {
              if (seen === vi) { realIdx = ci; break; }
              seen++;
            }
          }
          const firstNode = nodes[0];
          const raw = String(firstNode?.innerText || firstNode?.textContent || '').trim().replace(/\s+/g, ' ');
          const preview = raw.length > 14 ? raw.slice(0, 14) + '…' : (raw || '—');
          tocEntries.push({
            chunkIndex: realIdx,
            nodeIndex: 0,
            level: 1,
            text: `${t('tocChunkLabel', { n: vi + 1 })} · ${preview}`,
            node: firstNode,
            _fallback: true
          });
        });
        tocEntries.forEach((entry, i) => {
          const btn = document.createElement('button');
          btn.className = 'toc-item';
          btn.dataset.i = String(i);
          btn.dataset.level = '1';
          btn.textContent = entry.text;
          btn.title = entry.text;
          btn.addEventListener('click', () => jumpToTocEntry(i));
          tocListEl.append(btn);
        });
        syncTocActive();
        return;
      }
      const empty = document.createElement('div');
      empty.className = 'toc-empty';
      empty.textContent = t('tocEmpty');
      tocListEl.append(empty);
      return;
    }
    tocEntries.forEach((entry, i) => {
      const btn = document.createElement('button');
      btn.className = 'toc-item';
      btn.dataset.i = String(i);
      btn.dataset.level = String(entry.level);
      btn.textContent = entry.text;
      btn.title = entry.text;
      btn.addEventListener('click', () => jumpToTocEntry(i));
      tocListEl.append(btn);
    });
    syncTocActive();
  }

  // 当前阅读位置（容器可视高度约 1/3 处）对应的块内节点序号
  function currentBlockIndex() {
    const inPlace = settings.mode !== 'card';
    const blocks = inPlace ? (chunks[currentIndex] || []) : cardBlockElements(activeReaderCard());
    if (!blocks.length) return 0;
    const line = inPlace || settings.cardLayout === 'scroll'
      ? window.innerHeight * 0.35
      : (topbarEl?.offsetHeight || 64) + pagedCardEl.clientHeight * 0.3;
    let idx = 0;
    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].getBoundingClientRect().top > line) break;
      idx = i;
    }
    return idx;
  }

  function syncTocActive() {
    if (!tocEntries.length) return;
    const active = findActiveTocIndex(tocEntries, currentIndex, currentBlockIndex());
    let activeEl = null;
    tocListEl.querySelectorAll('.toc-item').forEach(el => {
      const on = Number(el.dataset.i) === active;
      el.classList.toggle('active', on);
      if (on) activeEl = el;
    });
    // 抽屉展开时把当前章节保持在可见范围内
    if (activeEl && tocDrawerEl.classList.contains('open')) {
      const listRect = tocListEl.getBoundingClientRect();
      const itemRect = activeEl.getBoundingClientRect();
      if (itemRect.top < listRect.top + 4) tocListEl.scrollTop -= listRect.top + 4 - itemRect.top;
      else if (itemRect.bottom > listRect.bottom - 4) tocListEl.scrollTop += itemRect.bottom - listRect.bottom + 4;
    }
  }

  // 工具栏按钮与快捷键 O 的唯一入口：展开前主动重建目录，无标题文章也展示空状态
  function toggleTocDrawer(force) {
    const open = typeof force === 'boolean' ? force : !tocDrawerEl.classList.contains('open');
    if (open) renderToc();
    tocDrawerEl.classList.toggle('open', open);
    $('tocBtn').classList.toggle('toggled', open);
    if (open) syncTocActive();
  }

  function flashTocTarget(el) {
    if (!el) return;
    clearTimeout(tocFlashTimer);
    tocFlashEl?.classList.remove('cr-toc-flash');
    el.classList.remove('cr-toc-flash');
    void el.offsetWidth;
    el.classList.add('cr-toc-flash');
    tocFlashEl = el;
    tocFlashTimer = setTimeout(() => {
      el.classList.remove('cr-toc-flash');
      if (tocFlashEl === el) tocFlashEl = null;
    }, 1600);
  }

  // 平滑滚动到目标标题（避开固定工具栏，目标落在容器 25% 处）
  function smoothScrollTo(container, target) {
    if (!container || !target) return;
    const topbarH = topbarEl?.offsetHeight || 64;
    const visibleTop = Math.max(container.getBoundingClientRect().top, topbarH);
    const offset = target.getBoundingClientRect().top - visibleTop + container.scrollTop;
    container.scrollTo({ top: Math.max(0, Math.round(offset - container.clientHeight * 0.25)), behavior: 'smooth' });
  }

  function jumpToTocEntry(index) {
    const entry = tocEntries[index];
    if (!entry) return;
    if (settings.mode !== 'card') markInPlaceManualSwitch();
    if (entry.chunkIndex !== currentIndex) goToChunk(entry.chunkIndex, 'none', false);
    const target = tocEntryElement(entry);
    if (!target) return;
    if (settings.mode === 'card') smoothScrollTo(activeScrollContainer(), target);
    else target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    flashTocTarget(target);
    syncTocActive();
  }

  function updateOverallProgress() {
    const container = activeScrollContainer();
    const max = container ? container.scrollHeight - container.clientHeight : 0;
    const ratio = max > 4 ? Math.max(0, Math.min(1, container.scrollTop / max)) : 1;
    // 流式/原位模式容器本身就承载全文，直接取整体滚动比例；单块模式按「已完成块 + 块内比例」
    const wholeScroll = settings.mode !== 'card' || settings.cardLayout === 'scroll';
    const percent = wholeScroll ? Math.round(ratio * 100) : computeOverallProgress(currentIndex, chunks.length, ratio);
    overallFillEl.style.width = `${percent}%`;
  }

  function updateBackToTop() {
    const container = activeScrollContainer();
    backToTopEl.classList.toggle('show', (container?.scrollTop || 0) > 400);
  }

  function scrollReaderToTop() {
    const container = activeScrollContainer();
    if (!container) return;
    if (settings.mode === 'card' && settings.cardLayout === 'paged') {
      // 单块模式：块内已下滚则先回本块顶部，已在块顶则回到第 1 块
      if (container.scrollTop > 8) {
        container.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (currentIndex > 0) goToChunk(0, 'prev', true);
      return;
    }
    container.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function syncFullscreenBtn() {
    const on = document.fullscreenElement === host;
    const btn = $('fullscreenBtn');
    btn.classList.toggle('toggled', on);
    btn.title = t(on ? 'fullscreenExitTitle' : 'fullscreenTitle');
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
      return;
    }
    if (!host.requestFullscreen) {
      showToast(t('toastFullscreenUnsupported'));
      return;
    }
    void host.requestFullscreen().catch(() => showToast(t('toastFullscreenUnsupported')));
  }

  let scrollSyncTicking = false;
  function scheduleScrollSync() {
    if (scrollSyncTicking) return;
    scrollSyncTicking = true;
    requestAnimationFrame(() => {
      scrollSyncTicking = false;
      if (isTearingDown) return;
      updateOverallProgress();
      updateBackToTop();
      syncTocActive();
    });
  }

  function onDocumentScrollSync() {
    if (isTearingDown || settings.mode === 'card') return;
    scheduleScrollSync();
    scheduleInPlaceScrollFollow();
  }

  $('tocBtn').addEventListener('click', () => toggleTocDrawer());
  $('tocCloseBtn').addEventListener('click', () => toggleTocDrawer(false));
  backToTopEl.addEventListener('click', scrollReaderToTop);
  $('fullscreenBtn').addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', syncFullscreenBtn);
  window.addEventListener('scroll', onDocumentScrollSync, { passive: true });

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
      const card = activeReaderCard();
      const paragraphs = anchorParagraphs(card);
      paragraphs.forEach((_, idx) => markParagraphAnchored(currentIndex, idx));
      // 划词摘录：优先锁定选中句（及其所在段落）为句子级主锚点
      const selection = window.getSelection();
      const anchorNode = selection && !selection.isCollapsed ? selection.anchorNode : null;
      const anchorEl = anchorNode ? (anchorNode.nodeType === 1 ? anchorNode : anchorNode.parentElement) : null;
      const selSentence = anchorEl?.closest('.cr-sentence, .cr-sentence-block');
      if (selSentence && card?.contains(selSentence)) {
        const paragraph = selSentence.closest('h1, h2, h3, h4, p, li, blockquote, pre, figure, img, table');
        const paraIdx = paragraphs.indexOf(paragraph);
        if (paraIdx >= 0) setSentenceAnchor(currentIndex, paraIdx, sentenceFullText(card, selSentence), Number(selSentence.dataset.sentenceIndex));
      } else {
        // 无划词：主锚点取最靠近视口 45% 高度线的可见段落，句指纹回退最后朗读句
        const primaryIdx = pickPrimaryAnchorIndex(paragraphs.map(p => p.getBoundingClientRect()), window.innerHeight);
        if (primaryIdx >= 0) setPrimaryAnchor(currentIndex, primaryIdx);
        if (lastFocusSentence?.chunkIndex === currentIndex && lastFocusSentence.text) {
          sentenceAnchorByChunk.set(currentIndex, sentenceTextSnippet(lastFocusSentence.text));
          sentenceAnchorIndexByChunk.set(currentIndex, lastFocusSentence.index ?? -1);
        }
      }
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
    lastUserActivityAt = Date.now();
    // 灯箱打开时，ESC 仅关闭灯箱
    if (isLightboxOpen()) {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        closeLightbox();
      }
      return;
    }

    // 闪读浮层打开时，按键被闪读控制独占
    if (isRsvpOpen()) {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        closeRsvp();
        return;
      }
      const rsvpActive = shadow.activeElement;
      if (rsvpActive?.tagName === 'INPUT') return;
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        e.stopImmediatePropagation();
        toggleRsvpPlay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        rsvpSeek(-5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        rsvpSeek(5);
      }
      return;
    }

    if (e.isComposing) return;
    const active = shadow.activeElement || document.activeElement;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(active?.tagName) || active?.isContentEditable) return;
    if (active?.tagName === 'BUTTON' && [' ', 'Enter'].includes(e.key)) return;

    // 全屏状态下 ESC 仅退出全屏（浏览器原生行为），不关闭阅读器
    if (e.key === 'Escape' && document.fullscreenElement) {
      e.stopImmediatePropagation();
      return;
    }

    if (e.key === 'Escape') {
      exitReaderManually();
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
    } else if (e.shiftKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      openRsvp();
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
    } else if (e.key.toLowerCase() === 'o') {
      e.preventDefault();
      toggleTocDrawer();
    } else if (e.key.toLowerCase() === 'f') {
      e.preventDefault();
      toggleFullscreen();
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
    lastUserActivityAt = Date.now();
    // Only active in card + paged mode
    if (settings.mode !== 'card' || settings.cardLayout !== 'paged') return;

    // Don't interfere with settings popover or lightbox
    const path = e.composedPath();
    if (e.currentTarget === document && path.includes(host)) return;
    if (path.some(el => el === popoverEl || el === lightboxEl || el === rsvpEl)) return;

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

  function exitReaderManually() {
    clearAutoResumeSession();
    window.__chunkReaderCleanup?.();
  }
  window.__chunkReaderManualExit = exitReaderManually;

  window.__chunkReaderCleanup = () => {
    // 第一步：立即置销毁锁并摘除滚动监听，杜绝卸载节点/容器高度归零瞬间 saveState 覆写历史进度
    isTearingDown = true;
    clearTimeout(inPlaceScrollTimer);
    inPlaceScrollTimer = null;
    stageScrollEl.removeEventListener('scroll', onStageScroll);
    pagedCardEl.removeEventListener('scroll', onPagedCardScroll);
    window.removeEventListener('pagehide', onPageUnload);
    window.removeEventListener('beforeunload', onPageUnload);
    window.removeEventListener('resize', scheduleRelayoutRechunk);
    clearTimeout(_relayoutTimer);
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
      flushReadingSample();
      flushFocusStats();
      clearTimeout(rsvpState.timer);
      clearTimeout(anchorLocateTimer);
      clearTimeout(anchorPulseTimer);
      clearTimeout(restoreCalibrateTimer);
      restoreResizeObserver?.disconnect();
      document.removeEventListener('keydown', onRestoreUserScroll, true);
      clearTimeout(driftBannerTimer);
      clearTimeout(driftFadeTimer);
      clearTimeout(driftPulseTimer);
      clearInPlaceMarks();
      // 还原 normalizeFlatBlocks 拆分的 DOM：移除新 <p>，插回原始容器节点
      try {
        for (const entry of _normalizedRestorations) {
          const { parent, originalNode, newNodes, nextSib } = entry;
          for (const n of newNodes) {
            if (n.parentNode) n.parentNode.removeChild(n);
          }
          parent.insertBefore(originalNode, nextSib || null);
        }
        _normalizedRestorations.length = 0;
      } catch (e) {
        console.warn('[ChunkReader] restore normalized DOM warning:', e);
      }
      // v2.1：关闭白噪音音频节点 / 目录高亮定时器 / 全屏与滚动监听
      closeAmbience();
      clearTimeout(tocFlashTimer);
      document.removeEventListener('fullscreenchange', syncFullscreenBtn);
      window.removeEventListener('scroll', onDocumentScrollSync);
      if (document.fullscreenElement === host) void document.exitFullscreen?.().catch(() => {});
    } catch (err) {
      console.warn('[ChunkReader] cleanup warning:', err);
    } finally {
      // 确保无论内部状态如何，都能关闭阅读器
      document.body.style.overflow = '';
      if (focusStyleEl?.parentNode) focusStyleEl.remove();
      if (host?.parentNode) host.remove();
      delete window.__chunkReaderCleanup;
      delete window.__chunkReaderManualExit;
    }
  };
  $('closeBtn').addEventListener('click', exitReaderManually);
  // 页面卸载/隐藏（beforeunload / pagehide）同样走销毁锁流程，防止退出瞬间进度被覆写，且绝不清除 autoResumeSession
  function onPageUnload() { window.__chunkReaderCleanup?.(); }
  window.addEventListener('pagehide', onPageUnload);
  window.addEventListener('beforeunload', onPageUnload);

  // 窗口 resize：viewport 策略需防抖重分块，其他策略仅校准锚点
  window.addEventListener('resize', scheduleRelayoutRechunk, { passive: true });

  // ==================== 12. 初始化 ====================
  chrome.storage.local.get(['cr_settings', pageKey, AUTO_RESUME_SESSION_KEY], (res) => {
    if (res.cr_settings) {
      const { edgeGecVersion, ...saved } = res.cr_settings;
      settings = { ...settings, ...saved };
      if (typeof edgeGecVersion === 'string' && /^2-\d+(?:\.\d+){3}$/.test(edgeGecVersion)) {
        settings.edgeGecVersion = edgeGecVersion;
      }
      if (!['native', 'edge', 'kokoro', 'openai'].includes(settings.ttsEngine)) settings.ttsEngine = 'native';
      if (!chrome.runtime.getManifest().permissions.includes('offscreen')) settings.ttsEngine = 'native';
      settings.rsvpWpm = Math.max(150, Math.min(650, Number(settings.rsvpWpm) || 300));
      // v2.1 净化：版心宽度 / 白噪音类型 / 白噪音音量
      settings.contentWidth = clampContentWidth(settings.contentWidth);
      if (!['off', 'rain', 'fireplace', 'white'].includes(settings.ambience)) settings.ambience = 'off';
      settings.ambienceVolume = Math.max(0, Math.min(1, Number(settings.ambienceVolume) || 0));
    }

    // 跨页自动续读：沿用上一页的阅读模式（原位聚焦 / 沉浸卡片）
    if (autoResumePayload) {
      const resumeMode = autoResumePayload.mode || res[AUTO_RESUME_SESSION_KEY]?.mode;
      if (resumeMode === 'focus' || resumeMode === 'card') {
        settings.mode = resumeMode;
      }
    }

    // 解析语言设置
    currentLang = resolveLang(settings.lang);

    popRange.value = settings.chunkSize;
    popVal.textContent = t('chunkSizeUnit', { n: settings.chunkSize });
    popFontRange.value = settings.fontSize;
    popFontVal.textContent = t('fontSizeUnit', { n: settings.fontSize });
    popRateRange.value = settings.ttsRate;
    popRateVal.textContent = t('rateUnit', { n: settings.ttsRate.toFixed(1) });
    $('rsvpWpmRange').value = settings.rsvpWpm;
    $('rsvpWpmVal').textContent = t('rsvpWpmUnit', { n: settings.rsvpWpm });
    shadow.querySelectorAll('.speed-capsule').forEach(c => {
      c.classList.toggle('active', Math.abs(parseFloat(c.dataset.rate) - settings.ttsRate) < 0.01);
    });
    $('autoNextCheck').checked = settings.ttsAutoNext;
    $('bionicCheck').checked = settings.bionicBold;
    $('keySpaceCheck').checked = settings.keySpace;
    $('keyEnterCheck').checked = settings.keyEnter;
    // v2.1 控件初值（白噪音不自动播放，须用户手势开启，遵守自动播放策略）
    popWidthRange.value = settings.contentWidth;
    popWidthVal.textContent = t('widthUnit', { n: settings.contentWidth });
    popAmbienceSelect.value = settings.ambience;
    popAmbienceVolRange.value = Math.round(settings.ambienceVolume * 100);
    popAmbienceVolVal.textContent = `${Math.round(settings.ambienceVolume * 100)}%`;
    syncTtsSettings();
    updateNavHint();

    console.time('[ChunkReader] buildChunks');
    console.log('[ChunkReader] buildChunks: strategy=' + settings.chunkStrategy + ', rawBlocks=' + rawBlocks.length);
    try {
      chunks = buildChunks(rawBlocks, settings.chunkSize);
      console.timeEnd('[ChunkReader] buildChunks');
      console.log('[ChunkReader] chunks built:', chunks.length);
    } catch (err) {
      console.error('[ChunkReader] buildChunks error:', err);
      chunks = [];
    }
    renderProgressNodes();

    let restoredAnchorIndex = -1;
    let restoredAnchorSnippet = '';
    let restoredSentenceSnippet = '';
    let restoredSentenceIndex = -1;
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
      if (typeof res[pageKey].anchoredSentenceSnippet === 'string') {
        restoredSentenceSnippet = res[pageKey].anchoredSentenceSnippet;
      }
      if (typeof res[pageKey].anchoredSentenceIndex === 'number') {
        restoredSentenceIndex = res[pageKey].anchoredSentenceIndex;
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

    // 阅读器启动成功：写入/刷新跨页自动续读会话
    persistAutoResumeSession();

    if (settings.mode === 'card' && settings.cardLayout === 'scroll') {
      buildScrollStage();
    }
    // 恢复主锚点：跳过卡片级滚动，避免与段落定位竞争
    const willRestoreAnchor = settings.mode === 'card' && (restoredAnchorIndex >= 0 || !!restoredAnchorSnippet || !!restoredSentenceSnippet);
    // 整个恢复流程加锁：期间 scroll 采样与 saveState 一律不得覆写历史进度
    if (res[pageKey] && settings.mode === 'card') {
      isRestoringPosition = true;
      userScrolledSinceRestore = false;
    }
    console.time('[ChunkReader] goToChunk(init)');
    console.log('[ChunkReader] goToChunk: currentIndex=' + currentIndex + ', chunks.length=' + chunks.length);
    try {
      goToChunk(currentIndex, 'none', !willRestoreAnchor);
      console.timeEnd('[ChunkReader] goToChunk(init)');
    } catch (err) {
      console.error('[ChunkReader] goToChunk error:', err);
      console.timeEnd('[ChunkReader] goToChunk(init)');
    }
    if (!isRestoringPosition) return;

    // 解锁恢复：恢复滚动采样并持久化最终位置（销毁期间不得解锁覆写）
    const finishRestore = () => {
      if (!isRestoringPosition || isTearingDown) return;
      isRestoringPosition = false;
      primaryIdleSuppressedUntil = Date.now() + 4000;
      saveState();
    };
    const restoreContainer = () => (settings.cardLayout === 'paged' ? pagedCardEl : stageScrollEl);

    if (willRestoreAnchor) {
      primaryAnchorByChunk.set(currentIndex, { index: restoredAnchorIndex, snippet: restoredAnchorSnippet });
      if (restoredSentenceSnippet) {
        sentenceAnchorByChunk.set(currentIndex, restoredSentenceSnippet);
        sentenceAnchorIndexByChunk.set(currentIndex, restoredSentenceIndex);
      }
      for (let i = 0; i <= restoredAnchorIndex; i++) markParagraphAnchored(currentIndex, i);
    } else {
      // 无锚点：瞬时定位已直达目标块，布局稳定后解锁
      requestAnimationFrame(() => requestAnimationFrame(() => {
        clearTimeout(anchorLocateTimer);
        anchorLocateTimer = setTimeout(() => {
          console.log('[ChunkReader Restore]', { chunk: (currentIndex + 1) + '/' + chunks.length, hit: '(no anchor)', scrollTop: restoreContainer().scrollTop });
          finishRestore();
        }, 180);
      }));
      return;
    }

    // 三重定位：sentenceIndex+句指纹精准命中 > 块内句指纹搜索 > 段指纹 > 旧索引（严格限定目标块容器内）
    const resolveRestoreTarget = () => {
      const card = activeReaderCard();
      const paragraphs = anchorParagraphs(card);
      const entries = buildSentenceEntries(card, paragraphs);
      const info = resolveAnchorTarget(paragraphs.map(p => p.textContent), entries, restoredSentenceSnippet, restoredAnchorSnippet, restoredAnchorIndex, restoredSentenceIndex);
      return { card, paragraphs, info, target: paragraphs[info.paraIdx] || null };
    };

    // 等卡片切换与布局稳定后（双 rAF + 180ms）再对真实滚动容器精准居中定位目标句/段落
    const locatePrimaryAnchor = () => {
      if (isTearingDown || !host || !host.isConnected) return;
      const { card, info, target } = resolveRestoreTarget();
      const container = restoreContainer();
      if (!target) {
        const scrollTop = restoreScrollTo(container, card);
        console.log('[ChunkReader Restore]', { chunk: (currentIndex + 1) + '/' + chunks.length, hit: '(card fallback)', scrollTop });
        finishRestore();
        return;
      }
      setPrimaryAnchor(currentIndex, info.paraIdx);
      if (restoredSentenceSnippet) {
        sentenceAnchorByChunk.set(currentIndex, restoredSentenceSnippet);
        sentenceAnchorIndexByChunk.set(currentIndex, info.sentenceIndex >= 0 ? info.sentenceIndex : restoredSentenceIndex);
      }
      const hitEl = info.sentenceEl || target;
      const scrollTop = restoreScrollTo(container, hitEl);
      const hitText = anchorTextSnippet(info.sentenceEl ? sentenceFullText(card, info.sentenceEl) : target.textContent, 60);
      // 解锁前打印诊断日志：目标块 / 命中元素文本 / 最终 scrollTop
      console.log('[ChunkReader Restore]', { chunk: (currentIndex + 1) + '/' + chunks.length, sentenceIndex: info.sentenceIndex, hitText, scrollTop });
      // 解锁并触发脉冲高亮
      finishRestore();
      target.classList.add('cr-anchor-pulse');
      clearTimeout(anchorPulseTimer);
      anchorPulseTimer = setTimeout(() => target.classList.remove('cr-anchor-pulse'), 1500);
      // 恢复完成后 1.5 秒窗口：目标块及前置块图片加载撑高时自动重校准（用户手动滚动则终止）
      restoreCalibrateDeadline = Date.now() + 1500;
      clearTimeout(anchorLocateTimer);
      anchorLocateTimer = setTimeout(() => {
        restoreCalibrateDeadline = 0;
        restoreResizeObserver?.disconnect();
        restoreResizeObserver = null;
      }, 1600);
    };
    const scheduleAnchorLocate = () => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        clearTimeout(anchorLocateTimer);
        anchorLocateTimer = setTimeout(locatePrimaryAnchor, 180);
      }));
    };
    scheduleAnchorLocate();

    // 恢复完成后窗口内的图片 load / 尺寸变化重校准（一次定位校正，不改主锚点）
    const recalibrateRestore = () => {
      if (isTearingDown || !host || !host.isConnected) return;
      if (userScrolledSinceRestore || Date.now() > restoreCalibrateDeadline) return;
      const { info, target } = resolveRestoreTarget();
      if (target) restoreScrollTo(restoreContainer(), info.sentenceEl || target);
    };
    const restoreCards = settings.cardLayout === 'scroll'
      ? Array.from(stageScrollEl.querySelectorAll('.scroll-card')).slice(0, currentIndex + 1)
      : [pagedCardEl];
    restoreCards.forEach(card => {
      card?.querySelectorAll('img').forEach(img => {
        if (!img.complete) img.addEventListener('load', recalibrateRestore, { once: true });
      });
    });
    if (typeof ResizeObserver === 'function') {
      restoreResizeObserver = new ResizeObserver(() => {
        clearTimeout(restoreCalibrateTimer);
        restoreCalibrateTimer = setTimeout(recalibrateRestore, 120);
      });
      restoreCards.forEach(card => { if (card) restoreResizeObserver.observe(card); });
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
