(() => {
  // 如果已经打开，则直接关闭（Toggle 机制）
  const EXISTING_ID = 'chunk-reader-overlay';
  const existing = document.getElementById(EXISTING_ID);
  if (existing) {
    existing.remove();
    document.body.style.overflow = '';
    return;
  }

  // 1. 定位页面核心正文容器
  function findMainContainer() {
    const candidates = ['article', 'main', '[role="main"]', '.post-content', '.article-content', '.entry-content'];
    for (const selector of candidates) {
      const el = document.querySelector(selector);
      if (el && el.innerText.trim().length > 300) return el;
    }
    // 兜底：寻找包含最多 <p> 文本的父容器
    let bestEl = document.body;
    let maxScore = 0;
    document.querySelectorAll('div, section').forEach(el => {
      const pTexts = Array.from(el.querySelectorAll(':scope > p'))
        .map(p => p.innerText.trim().length)
        .reduce((a, b) => a + b, 0);
      if (pTexts > maxScore) {
        maxScore = pTexts;
        bestEl = el;
      }
    });
    return bestEl;
  }

  // 2. 提取有效阅读节点并按字数聚合成小块
  function buildChunks(container, targetChars = 420) {
    const blocks = Array.from(
      container.querySelectorAll('h1, h2, h3, h4, p, li, blockquote, pre')
    ).filter(el => {
      // 过滤隐藏元素、导航干扰和过短无意义碎片
      if (el.offsetParent === null) return false;
      if (el.closest('nav, header, footer, aside, .comment, .comments')) return false;
      return el.innerText.trim().length > 0;
    });

    const chunks = [];
    let currentNodes = [];
    let currentLength = 0;

    for (const node of blocks) {
      const text = node.innerText.trim();
      const isHeading = /^H[1-4]$/.test(node.tagName);

      // 遇到小标题且当前块已有一定内容时，主动切分，保持结构完整
      if (isHeading && currentLength > 150) {
        chunks.push(currentNodes);
        currentNodes = [];
        currentLength = 0;
      }

      const clone = node.cloneNode(true);
      // 清理内联干扰样式，保留语义标签
      clone.removeAttribute('style');
      clone.removeAttribute('class');
      currentNodes.push(clone.outerHTML);
      currentLength += text.length;

      if (currentLength >= targetChars) {
        chunks.push(currentNodes);
        currentNodes = [];
        currentLength = 0;
      }
    }

    if (currentNodes.length > 0) {
      chunks.push(currentNodes);
    }
    return chunks;
  }

  const container = findMainContainer();
  const chunks = buildChunks(container, 420);

  if (chunks.length === 0) {
    alert('未能在当前页面提取到足够的正文内容。');
    return;
  }

  const pageKey = 'progress_' + location.origin + location.pathname;
  const pageTitle = document.title;

  // 3. 构建隔离的 Shadow DOM 阅读器 UI
  const host = document.createElement('div');
  host.id = EXISTING_ID;
  document.body.appendChild(host);
  document.body.style.overflow = 'hidden';

  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      .backdrop {
        position: fixed;
        inset: 0;
        background: #0f0f10;
        color: #eaeaea;
        z-index: 2147483647;
        display: flex;
        flex-direction: column;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif;
      }
      .topbar {
        height: 54px;
        padding: 0 24px;
        background: #171719;
        border-bottom: 1px solid #27272a;
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 13px;
      }
      .title {
        max-width: 45%;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        color: #a1a1aa;
      }
      .progress-wrap {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .progress-bar {
        width: 180px;
        height: 6px;
        background: #27272a;
        border-radius: 99px;
        overflow: hidden;
      }
      .progress-fill {
        height: 100%;
        background: #e11d48;
        transition: width 0.2s ease;
      }
      .close-btn {
        background: #27272a;
        color: #f4f4f5;
        border: none;
        padding: 6px 12px;
        border-radius: 6px;
        cursor: pointer;
      }
      .close-btn:hover { background: #3f3f46; }

      .stage {
        flex: 1;
        overflow-y: auto;
        display: flex;
        justify-content: center;
        padding: 40px 20px;
      }
      .card {
        width: 100%;
        max-width: 680px;
        background: #18181b;
        border: 1px solid #27272a;
        border-radius: 12px;
        padding: 36px 42px;
        box-shadow: 0 20px 40px rgba(0,0,0,0.4);
        line-height: 1.85;
        font-size: 17px;
        height: fit-content;
      }
      .card h1, .card h2, .card h3, .card h4 {
        color: #ffffff;
        margin-top: 0;
        line-height: 1.4;
        border-left: 4px solid #e11d48;
        padding-left: 12px;
      }
      .card p { margin: 0 0 1.2em; color: #d4d4d8; }
      .card pre {
        background: #09090b;
        padding: 14px;
        border-radius: 8px;
        overflow-x: auto;
        font-size: 14px;
      }
      .card blockquote {
        margin: 1em 0;
        padding: 8px 16px;
        background: #202024;
        border-left: 3px solid #71717a;
        color: #a1a1aa;
      }

      .footer {
        height: 68px;
        background: #171719;
        border-top: 1px solid #27272a;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 20px;
      }
      .nav-btn {
        padding: 10px 24px;
        border-radius: 8px;
        border: 1px solid #3f3f46;
        background: #27272a;
        color: #fff;
        font-size: 14px;
        cursor: pointer;
        transition: all 0.15s;
      }
      .nav-btn:hover:not(:disabled) {
        background: #3f3f46;
      }
      .nav-btn.primary {
        background: #e11d48;
        border-color: #e11d48;
      }
      .nav-btn.primary:hover:not(:disabled) {
        background: #be123c;
      }
      .nav-btn:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }
      .hint {
        font-size: 12px;
        color: #71717a;
      }
    </style>

    <div class="backdrop">
      <div class="topbar">
        <div class="title" title="${pageTitle}">${pageTitle}</div>
        <div class="progress-wrap">
          <span id="counterText">1 / ${chunks.length}</span>
          <div class="progress-bar"><div id="progressFill" class="progress-fill"></div></div>
          <span id="percentText">0%</span>
        </div>
        <button id="closeBtn" class="close-btn">退出阅读 (ESC)</button>
      </div>

      <div class="stage" id="stage">
        <article class="card" id="cardContent"></article>
      </div>

      <div class="footer">
        <button id="prevBtn" class="nav-btn">← 上一块</button>
        <span class="hint">支持键盘 ← / → 翻页</span>
        <button id="nextBtn" class="nav-btn primary">下一块 →</button>
      </div>
    </div>
  `;

  let currentIndex = 0;
  const cardEl = shadow.getElementById('cardContent');
  const stageEl = shadow.getElementById('stage');
  const counterEl = shadow.getElementById('counterText');
  const percentEl = shadow.getElementById('percentText');
  const fillEl = shadow.getElementById('progressFill');
  const prevBtn = shadow.getElementById('prevBtn');
  const nextBtn = shadow.getElementById('nextBtn');

  function saveProgress() {
    chrome.storage.local.set({
      [pageKey]: {
        title: pageTitle,
        currentIndex,
        totalChunks: chunks.length,
        updatedAt: Date.now()
      }
    });
  }

  function render() {
    cardEl.innerHTML = chunks[currentIndex].join('');
    stageEl.scrollTop = 0;

    const percent = Math.round(((currentIndex + 1) / chunks.length) * 100);
    counterEl.textContent = `第 ${currentIndex + 1} / ${chunks.length} 块（约 1 分钟）`;
    percentEl.textContent = `${percent}%`;
    fillEl.style.width = `${percent}%`;

    prevBtn.disabled = currentIndex === 0;
    nextBtn.textContent = currentIndex === chunks.length - 1 ? '已读完 ✓' : '下一块 →';
    nextBtn.disabled = currentIndex === chunks.length - 1;

    saveProgress();
  }

  function closeReader() {
    document.removeEventListener('keydown', onKeyDown);
    document.body.style.overflow = '';
    host.remove();
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowRight' || e.key === ' ') {
      if (currentIndex < chunks.length - 1) {
        e.preventDefault();
        currentIndex++;
        render();
      }
    } else if (e.key === 'ArrowLeft') {
      if (currentIndex > 0) {
        e.preventDefault();
        currentIndex--;
        render();
      }
    } else if (e.key === 'Escape') {
      closeReader();
    }
  }

  prevBtn.addEventListener('click', () => {
    if (currentIndex > 0) {
      currentIndex--;
      render();
    }
  });

  nextBtn.addEventListener('click', () => {
    if (currentIndex < chunks.length - 1) {
      currentIndex++;
      render();
    }
  });

  shadow.getElementById('closeBtn').addEventListener('click', closeReader);
  document.addEventListener('keydown', onKeyDown);

  // 初始化时恢复历史阅读进度
  chrome.storage.local.get(pageKey, (res) => {
    if (res[pageKey] && typeof res[pageKey].currentIndex === 'number') {
      currentIndex = Math.min(res[pageKey].currentIndex, chunks.length - 1);
    }
    render();
  });
})();