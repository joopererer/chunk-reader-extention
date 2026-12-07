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
      bg: '#efe6d0', surface: '#f8f2e4', topbar: '#e6dcc3', border: '#d5c8aa',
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
      return `[插图] ${first.alt || first.innerText.trim() || '图片内容'}`.slice(0, 26);
    }
    if (first.tagName === 'TABLE') {
      return `[表格] ${first.innerText.trim().replace(/\s+/g, ' ').slice(0, 22)}...`;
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
    alert('未能在当前页面提取到足够的正文段落。');
    return;
  }

  // ==================== 3. 状态管理 ====================
  const pageKey = 'progress_' + location.origin + location.pathname;
  const pageTitle = document.title;

  let settings = {
    mode: 'card',
    cardLayout: 'paged',
    pageAnim: 'book', // 'book' | 'fade'
    chunkSize: 500,
    fontSize: 18,
    theme: 'obsidian',
    fontFamily: 'sans',
    ttsRate: 1.0,
    ttsVoiceURI: '',
    ttsAutoNext: true
  };

  let chunks = [];
  let currentIndex = 0;
  let savedNotes = [];
  let isTransitioning = false;

  // TTS 朗读状态
  const ttsState = {
    isSpeaking: false,
    sentences: [], // [{ text, el }]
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
        height: 56px;
        padding: 0 18px;
        background: var(--topbar);
        border-bottom: 1px solid var(--border);
        color: var(--text);
        z-index: 2147483647;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
        box-shadow: 0 4px 20px rgba(0,0,0,0.18);
      }

      .left-controls, .right-controls {
        display: flex;
        align-items: center;
        gap: 7px;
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
        gap: 9px;
        font-size: 12px;
        color: var(--muted);
        user-select: none;
      }
      .scrubber-wrap {
        position: relative;
        width: 190px;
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

      /* 设置浮层 */
      .settings-popover {
        position: fixed;
        top: 64px;
        right: 20px;
        width: 320px;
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

      .voice-select {
        width: 100%;
        padding: 6px 8px;
        border-radius: 6px;
        background: var(--bg);
        color: var(--text);
        border: 1px solid var(--border);
        font-size: 12px;
        outline: none;
      }
      .voice-select:focus { border-color: var(--accent); }

      /* ==================== 双动画翻页舞台 ==================== */
      .stage-paged {
        flex: 1;
        margin-top: 56px;
        margin-bottom: 64px;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        overflow: hidden;
      }
      .stage-paged.hidden { display: none; }

      .book-wrapper {
        position: relative;
        width: 100%;
        max-width: 720px;
        max-height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        perspective: 1800px;
      }

      .card {
        width: 100%;
        max-height: calc(100vh - 168px);
        overflow-y: auto;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 38px 46px;
        box-shadow: 0 22px 50px rgba(0,0,0,0.25);
        font-family: var(--font-family);
        font-size: var(--font-size);
        line-height: 1.85;
        color: var(--text);
        position: relative;
      }

      /* 动画模式 A：渐入渐出 (Fade) */
      .card.fade-out {
        opacity: 0;
        transform: translateY(8px) scale(0.992);
        transition: opacity 0.16s ease, transform 0.16s ease;
      }
      .card.fade-in-prep {
        opacity: 0;
        transform: translateY(-6px) scale(0.995);
        transition: none;
      }
      .card.fade-in-run {
        opacity: 1;
        transform: translateY(0) scale(1);
        transition: opacity 0.22s ease, transform 0.22s ease;
      }

      /* 动画模式 B：仿真书页翻折覆盖层 (Realistic Book Flip) */
      .flip-sheet {
        position: absolute;
        inset: 0;
        overflow: hidden;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 38px 46px;
        font-family: var(--font-family);
        font-size: var(--font-size);
        line-height: 1.85;
        color: var(--text);
        pointer-events: none;
        z-index: 20;
        backface-visibility: hidden;
        transform-style: preserve-3d;
        will-change: transform, opacity;
      }
      /* 书脊光影渐变层 */
      .flip-sheet::after {
        content: '';
        position: absolute;
        inset: 0;
        pointer-events: none;
        background: linear-gradient(
          90deg,
          rgba(0, 0, 0, 0.22) 0%,
          rgba(255, 255, 255, 0.06) 14%,
          rgba(0, 0, 0, 0) 45%,
          rgba(0, 0, 0, 0.18) 100%
        );
        opacity: 0;
        transition: opacity 0.42s ease;
      }
      .flip-sheet.turn-next {
        transform-origin: left center;
        animation: bookTurnNext 0.46s cubic-bezier(0.32, 0.04, 0.22, 1) forwards;
      }
      .flip-sheet.turn-next::after {
        opacity: 1;
      }
      .flip-sheet.turn-prev {
        transform-origin: left center;
        animation: bookTurnPrev 0.46s cubic-bezier(0.32, 0.04, 0.22, 1) forwards;
      }
      .flip-sheet.turn-prev::after {
        opacity: 1;
      }

      @keyframes bookTurnNext {
        0% {
          transform: rotateY(0deg) skewY(0deg);
          box-shadow: 0 22px 50px rgba(0,0,0,0.25);
          opacity: 1;
        }
        45% {
          transform: rotateY(-78deg) skewY(-2deg);
          box-shadow: 28px 18px 45px rgba(0,0,0,0.45);
          opacity: 0.96;
        }
        100% {
          transform: rotateY(-165deg) skewY(0deg);
          box-shadow: 0 10px 20px rgba(0,0,0,0.1);
          opacity: 0;
        }
      }

      @keyframes bookTurnPrev {
        0% {
          transform: rotateY(-150deg) skewY(0deg);
          box-shadow: 0 10px 20px rgba(0,0,0,0.15);
          opacity: 0;
        }
        50% {
          transform: rotateY(-65deg) skewY(2deg);
          box-shadow: 28px 18px 45px rgba(0,0,0,0.42);
          opacity: 0.96;
        }
        100% {
          transform: rotateY(0deg) skewY(0deg);
          box-shadow: 0 22px 50px rgba(0,0,0,0.25);
          opacity: 1;
        }
      }

      /* 上下流式滚动模式 */
      .stage-scroll {
        flex: 1;
        margin-top: 56px;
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
        transition: background-color 0.2s ease, color 0.2s ease;
      }
      .cr-sent:hover {
        background-color: rgba(255, 255, 255, 0.06);
      }
      .cr-sent.speaking-now {
        background-color: var(--speak-tint);
        box-shadow: 0 2px 0 0 var(--accent);
      }

      /* 正文与图文排版 */
      .card h1, .card h2, .card h3, .card h4,
      .scroll-card h1, .scroll-card h2, .scroll-card h3, .scroll-card h4,
      .flip-sheet h1, .flip-sheet h2, .flip-sheet h3, .flip-sheet h4 {
        margin-top: 0;
        line-height: 1.4;
        border-left: 4px solid var(--accent);
        padding-left: 12px;
      }
      .card p, .scroll-card p, .flip-sheet p { margin: 0 0 1.2em; }
      .card p:last-child, .scroll-card p:last-child { margin-bottom: 0; }
      .card blockquote, .scroll-card blockquote, .flip-sheet blockquote {
        margin: 1em 0;
        padding: 10px 16px;
        background: var(--quote-bg);
        border-left: 3px solid var(--accent);
        border-radius: 0 6px 6px 0;
      }
      .card pre, .scroll-card pre, .flip-sheet pre {
        background: rgba(0,0,0,0.35);
        padding: 14px;
        border-radius: 8px;
        overflow-x: auto;
        font-size: 0.85em;
      }
      .card img, .scroll-card img, .flip-sheet img {
        display: block;
        max-width: 100%;
        height: auto;
        margin: 1.2em auto;
        border-radius: 8px;
        border: 1px solid var(--border);
      }
      .card figure, .scroll-card figure, .flip-sheet figure {
        margin: 1.2em 0;
        text-align: center;
      }
      .card figcaption, .scroll-card figcaption {
        font-size: 0.85em;
        color: var(--muted);
        margin-top: 6px;
      }
      .card table, .scroll-card table, .flip-sheet table {
        width: 100%;
        border-collapse: collapse;
        margin: 1.2em 0;
        font-size: 0.9em;
        display: block;
        overflow-x: auto;
      }
      .card th, .card td, .scroll-card th, .scroll-card td, .flip-sheet th, .flip-sheet td {
        border: 1px solid var(--border);
        padding: 8px 12px;
        text-align: left;
      }
      .card th, .scroll-card th, .flip-sheet th {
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
    </style>

    <div class="topbar">
      <div class="left-controls">
        <div class="pill-switch" id="modeSwitch">
          <button class="pill-btn" data-mode="card">沉浸卡片</button>
          <button class="pill-btn" data-mode="focus">原位聚焦</button>
        </div>
        <div class="pill-switch" id="layoutSwitch">
          <button class="pill-btn" data-layout="paged">左右翻页</button>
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
        <div class="pop-label"><span>配色方案</span></div>
        <div class="theme-dots" id="themeDots">
          <div class="t-dot" data-theme="obsidian" style="background:#141416;color:#e4e4e7;">暗夜黑</div>
          <div class="t-dot" data-theme="sepia" style="background:#f4ecd8;color:#3d3527;">暖纸黄</div>
          <div class="t-dot" data-theme="paper" style="background:#ffffff;color:#1f2328;">极简白</div>
          <div class="t-dot" data-theme="forest" style="background:#13211c;color:#d6e5de;">墨绿夜</div>
        </div>
      </div>

      <div class="pop-row">
        <div class="pop-label"><span>翻页动画风格</span></div>
        <div class="pill-switch" style="width:100%;display:grid;grid-template-columns:1fr 1fr;" id="animSwitch">
          <button class="pill-btn" data-anim="book">仿真书页翻折</button>
          <button class="pill-btn" data-anim="fade">渐入渐出</button>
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
        <div class="pop-label">
          <span>朗读语速</span>
          <span id="popRateVal">1.0x</span>
        </div>
        <input type="range" id="popRateRange" min="0.7" max="2.0" step="0.1" value="1.0" style="width:100%;accent-color:var(--accent);" />
      </div>

      <div class="pop-row">
        <div class="pop-label"><span>朗读音色</span></div>
        <select id="voiceSelect" class="voice-select">
          <option value="">默认系统音色</option>
        </select>
      </div>

      <div class="pop-row" style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:12px;color:var(--muted);">读完本块自动翻页连播</span>
        <input type="checkbox" id="autoNextCheck" checked style="accent-color:var(--accent);cursor:pointer;" />
      </div>
    </div>

    <div class="card-backdrop" id="cardBackdrop">
      <div class="stage-paged" id="stagePaged">
        <div class="book-wrapper" id="bookWrapper">
          <article class="card" id="pagedCard"></article>
        </div>
      </div>
      <div class="stage-scroll hidden" id="stageScroll"></div>
    </div>

    <div class="bottom-bar" id="bottomBar">
      <button class="nav-btn" id="prevBtn">← 上一块</button>
      <span style="font-size:12px;color:var(--muted);" id="navHint">快捷键 ← / → 翻页 · R 朗读</span>
      <button class="nav-btn primary" id="nextBtn">下一块 →</button>
    </div>

    <div class="toast" id="toast"></div>
  `;

  // ==================== 6. UI 渲染与交互控制 ====================
  const $ = (id) => shadow.getElementById(id);
  const backdropEl = $('cardBackdrop');
  const stagePagedEl = $('stagePaged');
  const bookWrapperEl = $('bookWrapper');
  const stageScrollEl = $('stageScroll');
  const pagedCardEl = $('pagedCard');
  const bottomBarEl = $('bottomBar');
  const popoverEl = $('settingsPopover');

  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 2200);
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
    shadow.querySelectorAll('#animSwitch .pill-btn').forEach(el => {
      el.classList.toggle('active', el.dataset.anim === settings.pageAnim);
    });
  }

  function saveState() {
    if (!chrome.runtime?.id) {
      showToast('扩展已更新，请按 F5 刷新网页以继续同步进度');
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
      showToast('扩展上下文已更新，请刷新网页');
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

    $('counterText').textContent = `第 ${currentIndex + 1} / ${total} 块`;
    $('percentText').textContent = `${percent}%`;
    $('progressFill').style.width = `${ratio * 100}%`;
    $('scrubberThumb').style.left = `${ratio * 100}%`;

    $('prevBtn').disabled = currentIndex === 0;
    $('nextBtn').textContent = currentIndex === total - 1 ? '已读完 ✓' : '下一块 →';
    $('nextBtn').disabled = currentIndex === total - 1;

    const isBookmarked = savedNotes.some(n => n.chunkIndex === currentIndex);
    const bmBtn = $('bookmarkBtn');
    bmBtn.textContent = isBookmarked ? '★ 已摘录' : '☆ 摘录本块';
    bmBtn.classList.toggle('bookmarked', isBookmarked);
    $('exportBtn').textContent = `导出笔记 (${savedNotes.length})`;
  }

  // ==================== 7. 智能语音朗读引擎 (Web Speech API) ====================
  function populateVoices() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return;

    const selectEl = $('voiceSelect');
    const sorted = [...voices].sort((a, b) => {
      const aZh = a.lang.toLowerCase().includes('zh') ? 0 : 1;
      const bZh = b.lang.toLowerCase().includes('zh') ? 0 : 1;
      if (aZh !== bZh) return aZh - bZh;
      const aNat = a.name.includes('Natural') || a.name.includes('Online') ? 0 : 1;
      const bNat = b.name.includes('Natural') || b.name.includes('Online') ? 0 : 1;
      return aNat - bNat;
    });

    selectEl.innerHTML = '<option value="">默认自动匹配中文/英文音色</option>' +
      sorted.map(v => `<option value="${v.voiceURI}">${v.name} (${v.lang})</option>`).join('');

    if (settings.ttsVoiceURI) {
      selectEl.value = settings.ttsVoiceURI;
    }
  }

  if ('speechSynthesis' in window) {
    populateVoices();
    window.speechSynthesis.onvoiceschanged = populateVoices;
  }

  function clearSpeechHighlights() {
    shadow.querySelectorAll('.cr-sent.speaking-now').forEach(el => el.classList.remove('speaking-now'));
    document.querySelectorAll('.cr-tts-active-block').forEach(el => el.classList.remove('cr-tts-active-block'));
  }

  function stopSpeaking(keepButtonIdle = true) {
    ttsState.sessionToken++;
    ttsState.isSpeaking = false;
    clearInterval(ttsState.keepAliveTimer);
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    clearSpeechHighlights();
    if (keepButtonIdle) {
      const btn = $('speakBtn');
      btn.textContent = '▶ 朗读';
      btn.classList.remove('speaking');
    }
  }

  // 将容器内的文本节点切分为可逐句高亮的 <span class="cr-sent">
  function prepareSpeakableSentencesForContainer(rootEl) {
    const items = [];
    const blocks = Array.from(rootEl.querySelectorAll('h1, h2, h3, h4, p, li, blockquote, pre, figure, img, table'));

    blocks.forEach(block => {
      const tag = block.tagName;
      if (tag === 'PRE') {
        items.push({ text: '此处有一段代码示例。', el: block });
        return;
      }
      if (tag === 'IMG' || tag === 'FIGURE') {
        const alt = block.querySelector('figcaption')?.innerText.trim() || block.alt || '';
        items.push({ text: alt ? `插图：${alt}` : '此处有一张插图。', el: block });
        return;
      }
      if (tag === 'TABLE') {
        const rows = block.querySelectorAll('tr').length;
        items.push({ text: `此处有一个包含 ${rows} 行的表格。`, el: block });
        return;
      }

      // 如果已经包裹过句子 span，直接收集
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

      // 按中英文句末标点切分句子
      const parts = rawText.match(/[^。！？!?；;\n]+[。！？!?；;\n]?/g) || [rawText];
      if (parts.length <= 1) {
        block.classList.add('cr-sent');
        items.push({ text: rawText, el: block });
      } else {
        // 仅在纯文本或简单内联结构中安全包裹句子 span
        if (block.querySelector('a, code, strong, em, span')) {
          block.classList.add('cr-sent');
          items.push({ text: rawText, el: block });
        } else {
          block.innerHTML = parts.map(p => `<span class="cr-sent">${p}</span>`).join('');
          block.querySelectorAll('.cr-sent').forEach(sp => {
            const t = sp.innerText.trim();
            if (t) items.push({ text: t, el: sp });
          });
        }
      }
    });

    // 绑定点击句子从该句开始朗读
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

  // 为原位聚焦模式提取可朗读列表
  function prepareSpeakableSentencesForInPlace(nodes) {
    return nodes.map(node => {
      const tag = node.tagName;
      if (tag === 'PRE') return { text: '此处有一段代码示例。', el: node, isInPlace: true };
      if (tag === 'IMG' || tag === 'FIGURE') return { text: '此处有一张插图。', el: node, isInPlace: true };
      if (tag === 'TABLE') return { text: '此处有一张数据表格。', el: node, isInPlace: true };
      return { text: node.innerText.trim(), el: node, isInPlace: true };
    }).filter(item => item.text.length > 0);
  }

  function speakFromSentence(startIdx = 0) {
    if (!('speechSynthesis' in window)) {
      showToast('当前浏览器不支持语音合成接口');
      return;
    }

    stopSpeaking(false);
    const token = ++ttsState.sessionToken;
    ttsState.isSpeaking = true;

    const btn = $('speakBtn');
    btn.textContent = '⏹ 停止朗读';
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
      return;
    }

    // Chromium 超过 15 秒自动静音 bug 心跳保活
    ttsState.keepAliveTimer = setInterval(() => {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      }
    }, 10000);

    const voices = window.speechSynthesis.getVoices();
    const chosenVoice = voices.find(v => v.voiceURI === settings.ttsVoiceURI) ||
      voices.find(v => v.lang.toLowerCase().includes('zh') && (v.name.includes('Natural') || v.name.includes('Xiaoxiao'))) ||
      voices.find(v => v.lang.toLowerCase().includes('zh'));

    function playNext(idx) {
      if (token !== ttsState.sessionToken || !ttsState.isSpeaking) return;

      if (idx >= ttsState.sentences.length) {
        // 本块朗读完毕
        clearSpeechHighlights();
        if (settings.ttsAutoNext && currentIndex < chunks.length - 1) {
          goToChunk(currentIndex + 1, 'next', true, true);
        } else {
          stopSpeaking(true);
          showToast('本段朗读完成');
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

      const utter = new SpeechSynthesisUtterance(item.text);
      utter.rate = settings.ttsRate;
      if (chosenVoice) utter.voice = chosenVoice;

      utter.onend = () => {
        if (token === ttsState.sessionToken && ttsState.isSpeaking) {
          playNext(idx + 1);
        }
      };
      utter.onerror = (e) => {
        if (e.error !== 'interrupted' && e.error !== 'canceled') {
          playNext(idx + 1);
        }
      };

      window.speechSynthesis.speak(utter);
    }

    playNext(startIdx);
  }

  $('speakBtn').addEventListener('click', () => {
    if (ttsState.isSpeaking) {
      stopSpeaking(true);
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
    ttStepEl.textContent = `第 ${targetIdx + 1}/${chunks.length} 块`;
    ttTitleEl.textContent = getChunkPreviewTitle(chunks[targetIdx]) || '正文片段';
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

  // ==================== 10. 沉浸卡片模式（支持仿真书页与渐入渐出） ====================
  function buildScrollStage() {
    stageScrollEl.innerHTML = chunks.map((nodes, idx) => `
      <article class="scroll-card ${idx === currentIndex ? 'active' : ''}" data-idx="${idx}">
        <div class="scroll-card-tag">
          <span>CHUNK #${idx + 1} / ${chunks.length}</span>
          <span>点击聚焦此块</span>
        </div>
        ${serializeChunkHTML(nodes)}
      </article>
    `).join('');

    stageScrollEl.querySelectorAll('.scroll-card').forEach(card => {
      card.addEventListener('click', () => {
        const idx = Number(card.dataset.idx);
        goToChunk(idx, 'none', true);
      });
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

      const nextHtml = serializeChunkHTML(chunks[currentIndex]);

      if (direction === 'none' || isTransitioning) {
        pagedCardEl.innerHTML = nextHtml;
        pagedCardEl.scrollTop = 0;
        if (onDone) onDone();
      } else if (settings.pageAnim === 'book') {
        // 仿真书页翻折效果
        isTransitioning = true;
        const oldHtml = pagedCardEl.innerHTML;
        const oldScroll = pagedCardEl.scrollTop;

        const sheet = document.createElement('div');
        sheet.className = 'flip-sheet';

        if (direction === 'next') {
          // 底层先更新为下一页，顶层覆盖旧页向左掀开翻走
          pagedCardEl.innerHTML = nextHtml;
          pagedCardEl.scrollTop = 0;
          sheet.innerHTML = oldHtml;
          sheet.scrollTop = oldScroll;
          bookWrapperEl.appendChild(sheet);
          void sheet.offsetWidth;
          sheet.classList.add('turn-next');

          setTimeout(() => {
            sheet.remove();
            isTransitioning = false;
            if (onDone) onDone();
          }, 470);
        } else {
          // 翻上一页：顶层覆盖新页从左侧合回盖住当前页
          sheet.innerHTML = nextHtml;
          bookWrapperEl.appendChild(sheet);
          void sheet.offsetWidth;
          sheet.classList.add('turn-prev');

          setTimeout(() => {
            pagedCardEl.innerHTML = nextHtml;
            pagedCardEl.scrollTop = 0;
            sheet.remove();
            isTransitioning = false;
            if (onDone) onDone();
          }, 470);
        }
      } else {
        // 渐入渐出效果 (Fade)
        isTransitioning = true;
        pagedCardEl.classList.add('fade-out');

        setTimeout(() => {
          pagedCardEl.innerHTML = nextHtml;
          pagedCardEl.scrollTop = 0;
          pagedCardEl.classList.remove('fade-out');
          pagedCardEl.classList.add('fade-in-prep');

          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              pagedCardEl.classList.remove('fade-in-prep');
              pagedCardEl.classList.add('fade-in-run');
              setTimeout(() => {
                pagedCardEl.classList.remove('fade-in-run');
                isTransitioning = false;
                if (onDone) onDone();
              }, 220);
            });
          });
        }, 160);
      }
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
      if (onDone) onDone();
    }

    updateProgressUI();
    saveState();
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
  shadow.addEventListener('click', (e) => {
    if (!e.target.closest('#settingsPopover') && !e.target.closest('#settingsBtn')) {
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

  shadow.querySelectorAll('#animSwitch .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      settings.pageAnim = btn.dataset.anim;
      applyThemeAndFont();
      saveState();
      showToast(settings.pageAnim === 'book' ? '已切换为：仿真书页翻折' : '已切换为：渐入渐出');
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
    popFontVal.textContent = `${settings.fontSize} px`;
    applyThemeAndFont();
  });
  popFontRange.addEventListener('change', () => saveState());

  const popRange = $('popChunkRange');
  const popVal = $('popChunkSizeVal');
  popRange.addEventListener('input', () => {
    popVal.textContent = `${popRange.value} 字`;
  });
  popRange.addEventListener('change', () => {
    const ratio = chunks.length > 1 ? currentIndex / (chunks.length - 1) : 0;
    settings.chunkSize = Number(popRange.value);
    chunks = buildChunks(rawBlocks, settings.chunkSize);
    currentIndex = Math.min(Math.round(ratio * (chunks.length - 1)), chunks.length - 1);
    renderProgressNodes();
    if (settings.cardLayout === 'scroll') buildScrollStage();
    goToChunk(currentIndex, 'none', true);
    showToast(`已按 ${settings.chunkSize} 字重新聚合为 ${chunks.length} 块`);
  });

  // TTS 设置绑定
  const popRateRange = $('popRateRange');
  const popRateVal = $('popRateVal');
  popRateRange.addEventListener('input', () => {
    settings.ttsRate = Number(popRateRange.value);
    popRateVal.textContent = `${settings.ttsRate.toFixed(1)}x`;
  });
  popRateRange.addEventListener('change', () => {
    saveState();
    if (ttsState.isSpeaking) speakFromSentence(ttsState.sentenceIndex);
  });

  $('voiceSelect').addEventListener('change', (e) => {
    settings.ttsVoiceURI = e.target.value;
    saveState();
    if (ttsState.isSpeaking) speakFromSentence(ttsState.sentenceIndex);
  });

  $('autoNextCheck').addEventListener('change', (e) => {
    settings.ttsAutoNext = e.target.checked;
    saveState();
  });

  function toggleBookmark() {
    const existIdx = savedNotes.findIndex(n => n.chunkIndex === currentIndex);
    if (existIdx >= 0) {
      savedNotes.splice(existIdx, 1);
      showToast('已取消摘录当前块');
    } else {
      savedNotes.push({
        chunkIndex: currentIndex,
        markdown: serializeChunkMarkdown(chunks[currentIndex]),
        createdAt: Date.now()
      });
      savedNotes.sort((a, b) => a.chunkIndex - b.chunkIndex);
      showToast('已将当前块加入 Markdown 笔记');
    }
    updateProgressUI();
    saveState();
  }
  $('bookmarkBtn').addEventListener('click', toggleBookmark);

  $('exportBtn').addEventListener('click', async () => {
    if (savedNotes.length === 0) {
      showToast('请先点击“☆ 摘录本块”收藏至少一段内容');
      return;
    }
    const mdLines = [
      `# ${pageTitle}`,
      ``,
      `- **原文链接**: ${location.href}`,
      `- **阅读进度**: 第 ${currentIndex + 1} / ${chunks.length} 块`,
      `- **导出时间**: ${new Date().toLocaleString()}`,
      ``,
      `---`,
      ``
    ];

    savedNotes.forEach(note => {
      mdLines.push(`### 摘录（第 ${note.chunkIndex + 1} 块）\n\n${note.markdown}\n\n---\n`);
    });

    const fullMd = mdLines.join('\n');
    try { await navigator.clipboard.writeText(fullMd); } catch (_) {}

    const blob = new Blob([fullMd], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pageTitle.replace(/[\\/:*?"<>|]/g, '_').slice(0, 40)}_笔记.md`;
    a.click();
    URL.revokeObjectURL(url);

    showToast(`已导出 ${savedNotes.length} 条笔记（同步复制至剪贴板）`);
  });

  function onKeyDown(e) {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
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
    } else if (e.key.toLowerCase() === 'b') {
      toggleBookmark();
    } else if (e.key.toLowerCase() === 'r') {
      if (ttsState.isSpeaking) stopSpeaking(true);
      else speakFromSentence(0);
    }
  }
  document.addEventListener('keydown', onKeyDown);

  window.__chunkReaderCleanup = () => {
    stopSpeaking(true);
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
    popRange.value = settings.chunkSize;
    popVal.textContent = `${settings.chunkSize} 字`;
    popFontRange.value = settings.fontSize;
    popFontVal.textContent = `${settings.fontSize} px`;
    popRateRange.value = settings.ttsRate;
    popRateVal.textContent = `${settings.ttsRate.toFixed(1)}x`;
    $('autoNextCheck').checked = settings.ttsAutoNext;
    populateVoices();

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
    syncModeButtons();
    if (settings.mode === 'card' && settings.cardLayout === 'scroll') {
      buildScrollStage();
    }
    goToChunk(currentIndex, 'none', true);
  });
})();