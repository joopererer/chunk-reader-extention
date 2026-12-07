(() => {
  const ROOT_ID = 'chunk-reader-root';
  const FOCUS_STYLE_ID = 'chunk-reader-focus-style';

  // 若已激活，再次点击图标则退出并清理现场
  if (window.__chunkReaderCleanup) {
    window.__chunkReaderCleanup();
    return;
  }

  // ==================== 1. 主题与字体配置表 ====================
  const THEMES = {
    obsidian: {
      name: '暗夜黑',
      bg: '#0e0e10',
      surface: '#18181b',
      topbar: '#141417',
      border: '#27272a',
      text: '#e4e4e7',
      muted: '#a1a1aa',
      accent: '#e11d48',
      accentText: '#ffffff',
      quoteBg: '#202024'
    },
    sepia: {
      name: '暖纸黄',
      bg: '#efe6d0',
      surface: '#f8f2e4',
      topbar: '#e6dcc3',
      border: '#d5c8aa',
      text: '#3b3224',
      muted: '#786a54',
      accent: '#b91c1c',
      accentText: '#ffffff',
      quoteBg: '#ede3cc'
    },
    paper: {
      name: '极简白',
      bg: '#f4f5f7',
      surface: '#ffffff',
      topbar: '#ffffff',
      border: '#e2e4e9',
      text: '#1f2328',
      muted: '#656d76',
      accent: '#e11d48',
      accentText: '#ffffff',
      quoteBg: '#f6f8fa'
    },
    forest: {
      name: '墨绿夜',
      bg: '#0f1a16',
      surface: '#162620',
      topbar: '#12201b',
      border: '#243b32',
      text: '#dcebe4',
      muted: '#8ca89c',
      accent: '#10b981',
      accentText: '#062419',
      quoteBg: '#1c3029'
    }
  };

  const FONTS = {
    sans: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Segoe UI", sans-serif',
    serif: '"Songti SC", "Noto Serif CJK SC", Georgia, "Times New Roman", serif',
    mono: '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, Menlo, monospace'
  };

  // ==================== 2. 正文定位与智能分块 ====================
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

  function extractBlocks(container) {
    return Array.from(
      container.querySelectorAll('h1, h2, h3, h4, p, li, blockquote, pre')
    ).filter(el => {
      if (el.offsetParent === null) return false;
      if (el.closest('nav, header, footer, aside, .comment, .comments, #chunk-reader-root')) return false;
      // 避免嵌套重复提取（如 li 内包含 p）
      if (el.tagName === 'P' && el.closest('li, blockquote')) return false;
      return el.innerText.trim().length > 0;
    });
  }

  function buildChunks(blocks, targetChars) {
    const chunks = [];
    let currentNodes = [];
    let currentLength = 0;

    for (const node of blocks) {
      const text = node.innerText.trim();
      const isHeading = /^H[1-4]$/.test(node.tagName);

      if (isHeading && currentLength > Math.min(140, targetChars * 0.35)) {
        chunks.push(currentNodes);
        currentNodes = [];
        currentLength = 0;
      }

      currentNodes.push(node);
      currentLength += text.length;

      if (currentLength >= targetChars) {
        chunks.push(currentNodes);
        currentNodes = [];
        currentLength = 0;
      }
    }
    if (currentNodes.length > 0) chunks.push(currentNodes);
    return chunks;
  }

  function serializeChunkHTML(nodes) {
    return nodes.map(node => {
      const clone = node.cloneNode(true);
      clone.removeAttribute('style');
      clone.removeAttribute('class');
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
    mode: 'card',        // 'card' | 'focus'
    cardLayout: 'paged', // 'paged' | 'scroll'
    chunkSize: 450,
    theme: 'obsidian',
    fontFamily: 'sans'
  };

  let chunks = [];
  let currentIndex = 0;
  let savedNotes = []; // [{ chunkIndex, markdown, createdAt }]
  let isTransitioning = false;

  // ==================== 4. 注入原位聚焦模式样式 ====================
  const focusStyleEl = document.createElement('style');
  focusStyleEl.id = FOCUS_STYLE_ID;
  focusStyleEl.textContent = `
    body.cr-focus-active [data-cr-chunk] {
      transition: opacity 0.28s ease, filter 0.28s ease, background-color 0.28s ease, box-shadow 0.28s ease;
      border-radius: 6px;
      cursor: pointer;
    }
    body.cr-focus-active [data-cr-state="dim"] {
      opacity: 0.24 !important;
      filter: grayscale(40%);
    }
    body.cr-focus-active [data-cr-state="dim"]:hover {
      opacity: 0.65 !important;
    }
    body.cr-focus-active [data-cr-state="active"] {
      opacity: 1 !important;
      background-color: rgba(225, 29, 72, 0.06) !important;
      box-shadow: -4px 0 0 0 #e11d48;
      padding-left: 12px !important;
    }
  `;
  document.head.appendChild(focusStyleEl);

  // ==================== 5. 创建 Shadow DOM 控制器与阅读器 ====================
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
        --font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
      }
      * { box-sizing: border-box; }

      /* 沉浸模式全屏背景 */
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

      /* 统一顶栏（在沉浸模式与原位模式下共用） */
      .topbar {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        height: 54px;
        padding: 0 20px;
        background: var(--topbar);
        border-bottom: 1px solid var(--border);
        color: var(--text);
        z-index: 2147483647;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
        box-shadow: 0 4px 20px rgba(0,0,0,0.18);
      }

      .left-controls, .right-controls {
        display: flex;
        align-items: center;
        gap: 8px;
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
        padding: 5px 10px;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.15s;
      }
      .pill-btn.active {
        background: var(--accent);
        color: var(--accent-text);
        font-weight: 600;
      }

      .progress-center {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 12px;
        color: var(--muted);
      }
      .progress-track {
        width: 150px;
        height: 6px;
        background: var(--border);
        border-radius: 99px;
        overflow: hidden;
      }
      .progress-fill {
        height: 100%;
        background: var(--accent);
        transition: width 0.25s ease;
      }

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
      }
      .icon-btn:hover { border-color: var(--accent); }
      .icon-btn.bookmarked {
        background: rgba(225, 29, 72, 0.15);
        border-color: var(--accent);
        color: var(--accent);
        font-weight: 600;
      }

      /* 设置浮层面板 */
      .settings-popover {
        position: fixed;
        top: 62px;
        right: 20px;
        width: 290px;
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
      .settings-popover.open { display: block; animation: fadeIn 0.15s ease; }
      .pop-row { margin-bottom: 14px; }
      .pop-row:last-child { margin-bottom: 0; }
      .pop-label {
        display: flex;
        justify-content: space-between;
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

      /* ==================== 居中舞台区域 ==================== */
      .stage-paged {
        flex: 1;
        margin-top: 54px;
        margin-bottom: 64px;
        display: flex;
        align-items: center;      /* 垂直居中 */
        justify-content: center;  /* 水平居中 */
        padding: 24px;
        overflow-y: auto;
      }
      .stage-paged.hidden { display: none; }

      .card {
        width: 100%;
        max-width: 680px;
        max-height: 100%;
        overflow-y: auto;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 38px 44px;
        box-shadow: 0 20px 50px rgba(0,0,0,0.22);
        font-family: var(--font-family);
        font-size: 17.5px;
        line-height: 1.88;
        color: var(--text);
        transition: opacity 0.22s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), background 0.25s;
      }

      /* 翻页过渡动画状态 */
      .card.slide-out-left { opacity: 0; transform: translateX(-28px); }
      .card.slide-out-right { opacity: 0; transform: translateX(28px); }
      .card.slide-in-right { opacity: 0; transform: translateX(28px); transition: none; }
      .card.slide-in-left { opacity: 0; transform: translateX(-28px); transition: none; }

      /* 上下流式滚动模式 */
      .stage-scroll {
        flex: 1;
        margin-top: 54px;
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
        max-width: 680px;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 34px 42px;
        font-family: var(--font-family);
        font-size: 17.5px;
        line-height: 1.88;
        color: var(--text);
        opacity: 0.48;
        transform: scale(0.99);
        transition: opacity 0.3s ease, transform 0.3s ease, border-color 0.3s ease;
        cursor: pointer;
      }
      .scroll-card.active {
        opacity: 1;
        transform: scale(1);
        border-color: var(--accent);
        box-shadow: 0 12px 36px rgba(0,0,0,0.2);
      }
      .scroll-card-tag {
        font-size: 11px;
        color: var(--muted);
        margin-bottom: 12px;
        display: flex;
        justify-content: space-between;
      }

      /* 正文排版细节 */
      .card h1, .card h2, .card h3, .card h4,
      .scroll-card h1, .scroll-card h2, .scroll-card h3, .scroll-card h4 {
        margin-top: 0;
        line-height: 1.4;
        border-left: 4px solid var(--accent);
        padding-left: 12px;
      }
      .card p, .scroll-card p { margin: 0 0 1.2em; }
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
        font-size: 14px;
      }

      /* 底部控制栏（翻页模式与原位模式共用） */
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

      @keyframes fadeIn {
        from { opacity: 0; transform: translateY(-6px); }
        to { opacity: 1; transform: translateY(0); }
      }
    </style>

    <!-- 顶栏 -->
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
        <div class="progress-track"><div class="progress-fill" id="progressFill"></div></div>
        <span id="percentText">0%</span>
      </div>

      <div class="right-controls">
        <button class="icon-btn" id="bookmarkBtn" title="快捷键 B">☆ 摘录本块</button>
        <button class="icon-btn" id="exportBtn">导出笔记 (0)</button>
        <button class="icon-btn" id="settingsBtn">外观与分块</button>
        <button class="icon-btn" id="closeBtn">退出 (ESC)</button>
      </div>
    </div>

    <!-- 设置面板 -->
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
        <div class="pop-label"><span>正文字体</span></div>
        <div class="pill-switch" style="width:100%;display:grid;grid-template-columns:1fr 1fr 1fr;" id="fontSwitch">
          <button class="pill-btn" data-font="sans">现代无衬线</button>
          <button class="pill-btn" data-font="serif">书卷衬线</button>
          <button class="pill-btn" data-font="mono">等宽字体</button>
        </div>
      </div>

      <div class="pop-row">
        <div class="pop-label">
          <span>单块字数粒度</span>
          <span id="popChunkSizeVal">450 字</span>
        </div>
        <input type="range" id="popChunkRange" min="150" max="1000" step="50" value="450" style="width:100%;accent-color:var(--accent);" />
      </div>
    </div>

    <!-- 沉浸模式容器 -->
    <div class="card-backdrop" id="cardBackdrop">
      <div class="stage-paged" id="stagePaged">
        <article class="card" id="pagedCard"></article>
      </div>
      <div class="stage-scroll hidden" id="stageScroll"></div>
    </div>

    <!-- 底部翻页栏 -->
    <div class="bottom-bar" id="bottomBar">
      <button class="nav-btn" id="prevBtn">← 上一块</button>
      <span style="font-size:12px;color:var(--muted);" id="navHint">快捷键 ← / → 切换</span>
      <button class="nav-btn primary" id="nextBtn">下一块 →</button>
    </div>

    <div class="toast" id="toast"></div>
  `;

  // ==================== 6. UI 逻辑与渲染控制 ====================
  const $ = (id) => shadow.getElementById(id);
  const backdropEl = $('cardBackdrop');
  const stagePagedEl = $('stagePaged');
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
    host.style.setProperty('--font-family', FONTS[settings.fontFamily] || FONTS.sans);

    shadow.querySelectorAll('#themeDots .t-dot').forEach(el => {
      el.classList.toggle('active', el.dataset.theme === settings.theme);
    });
    shadow.querySelectorAll('#fontSwitch .pill-btn').forEach(el => {
      el.classList.toggle('active', el.dataset.font === settings.fontFamily);
    });
  }

  function saveState() {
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
  }

  function updateProgressUI() {
    const total = chunks.length;
    const percent = Math.round(((currentIndex + 1) / total) * 100);
    $('counterText').textContent = `第 ${currentIndex + 1} / ${total} 块`;
    $('percentText').textContent = `${percent}%`;
    $('progressFill').style.width = `${percent}%`;

    $('prevBtn').disabled = currentIndex === 0;
    $('nextBtn').textContent = currentIndex === total - 1 ? '已读完 ✓' : '下一块 →';
    $('nextBtn').disabled = currentIndex === total - 1;

    const isBookmarked = savedNotes.some(n => n.chunkIndex === currentIndex);
    const bmBtn = $('bookmarkBtn');
    bmBtn.textContent = isBookmarked ? '★ 已摘录' : '☆ 摘录本块';
    bmBtn.classList.toggle('bookmarked', isBookmarked);
    $('exportBtn').textContent = `导出笔记 (${savedNotes.length})`;
  }

  // 清除原位聚焦的 DOM 属性
  function clearInPlaceMarks() {
    document.body.classList.remove('cr-focus-active');
    rawBlocks.forEach(node => {
      node.removeAttribute('data-cr-chunk');
      node.removeAttribute('data-cr-state');
      node.onclick = null;
    });
  }

  // 渲染原位网页聚焦模式
  function renderInPlaceFocus(scrollToActive = true) {
    backdropEl.classList.add('hidden');
    bottomBarEl.classList.remove('hidden');
    $('layoutSwitch').style.display = 'none';
    document.body.style.overflow = '';
    document.body.classList.add('cr-focus-active');

    chunks.forEach((nodes, idx) => {
      const state = idx === currentIndex ? 'active' : 'dim';
      nodes.forEach(node => {
        node.setAttribute('data-cr-chunk', String(idx));
        node.setAttribute('data-cr-state', state);
        node.onclick = (e) => {
          // 避免拦截正文内的正常超链接点击
          if (e.target.closest('a')) return;
          e.stopPropagation();
          goToChunk(idx, 'none', true);
        };
      });
    });

    if (scrollToActive && chunks[currentIndex]?.[0]) {
      chunks[currentIndex][0].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    updateProgressUI();
    saveState();
  }

  // 构建流式滚动的所有卡片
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

  // 渲染沉浸卡片模式
  function renderCardMode(direction = 'none', scrollToActive = true) {
    clearInPlaceMarks();
    backdropEl.classList.remove('hidden');
    $('layoutSwitch').style.display = 'inline-flex';
    document.body.style.overflow = 'hidden';

    if (settings.cardLayout === 'paged') {
      stagePagedEl.classList.remove('hidden');
      stageScrollEl.classList.add('hidden');
      bottomBarEl.classList.remove('hidden');

      const html = serializeChunkHTML(chunks[currentIndex]);
      if (direction === 'none') {
        pagedCardEl.innerHTML = html;
        pagedCardEl.scrollTop = 0;
      } else if (!isTransitioning) {
        isTransitioning = true;
        const outClass = direction === 'next' ? 'slide-out-left' : 'slide-out-right';
        const inClass = direction === 'next' ? 'slide-in-right' : 'slide-in-left';
        pagedCardEl.classList.add(outClass);

        setTimeout(() => {
          pagedCardEl.innerHTML = html;
          pagedCardEl.scrollTop = 0;
          pagedCardEl.classList.remove(outClass);
          pagedCardEl.classList.add(inClass);

          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              pagedCardEl.classList.remove(inClass);
              isTransitioning = false;
            });
          });
        }, 160);
      }
    } else {
      // 上下流式模式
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
    }

    updateProgressUI();
    saveState();
  }

  function goToChunk(nextIdx, direction = 'none', scrollToActive = true) {
    if (nextIdx < 0 || nextIdx >= chunks.length) return;
    currentIndex = nextIdx;
    if (settings.mode === 'card') {
      renderCardMode(direction, scrollToActive);
    } else {
      renderInPlaceFocus(scrollToActive);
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

  // ==================== 7. 事件绑定 ====================
  // 模式切换（沉浸卡片 <-> 原位聚焦）
  shadow.querySelectorAll('#modeSwitch .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      settings.mode = btn.dataset.mode;
      syncModeButtons();
      goToChunk(currentIndex, 'none', true);
    });
  });

  // 布局切换（左右翻页 <-> 上下流式）
  shadow.querySelectorAll('#layoutSwitch .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      settings.cardLayout = btn.dataset.layout;
      syncModeButtons();
      if (settings.cardLayout === 'scroll') buildScrollStage();
      renderCardMode('none', true);
    });
  });

  // 上下流式滚动监听：自动高亮屏幕中央的卡片并保存进度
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

  // 翻页按钮
  $('prevBtn').addEventListener('click', () => goToChunk(currentIndex - 1, 'prev', true));
  $('nextBtn').addEventListener('click', () => goToChunk(currentIndex + 1, 'next', true));

  // 设置浮层交互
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

  shadow.querySelectorAll('#fontSwitch .pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      settings.fontFamily = btn.dataset.font;
      applyThemeAndFont();
      saveState();
    });
  });

  // 动态调整块大小（按阅读比例自动重算位置）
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
    if (settings.cardLayout === 'scroll') buildScrollStage();
    goToChunk(currentIndex, 'none', true);
    showToast(`已按 ${settings.chunkSize} 字重新切分为 ${chunks.length} 块`);
  });

  // 摘录笔记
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

  // 导出 Markdown 笔记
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

    // 同时复制到剪贴板并触发 .md 文件下载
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

  // 键盘快捷键
  function onKeyDown(e) {
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    if (e.key === 'Escape') {
      window.__chunkReaderCleanup();
    } else if (e.key === 'ArrowRight') {
      if (settings.mode === 'card' && settings.cardLayout === 'scroll') return;
      e.preventDefault();
      goToChunk(currentIndex + 1, 'next', true);
    } else if (e.key === 'ArrowLeft') {
      if (settings.mode === 'card' && settings.cardLayout === 'scroll') return;
      e.preventDefault();
      goToChunk(currentIndex - 1, 'prev', true);
    } else if (e.key.toLowerCase() === 'b') {
      toggleBookmark();
    }
  }
  document.addEventListener('keydown', onKeyDown);

  // 清理函数
  window.__chunkReaderCleanup = () => {
    document.removeEventListener('keydown', onKeyDown);
    clearInPlaceMarks();
    document.body.style.overflow = '';
    focusStyleEl.remove();
    host.remove();
    delete window.__chunkReaderCleanup;
  };
  $('closeBtn').addEventListener('click', window.__chunkReaderCleanup);

  // ==================== 8. 初始化加载历史与配置 ====================
  chrome.storage.local.get(['cr_settings', pageKey], (res) => {
    if (res.cr_settings) {
      settings = { ...settings, ...res.cr_settings };
    }
    popRange.value = settings.chunkSize;
    popVal.textContent = `${settings.chunkSize} 字`;

    chunks = buildChunks(rawBlocks, settings.chunkSize);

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