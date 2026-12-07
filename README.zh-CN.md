<div align="center">
  <h1>ChunkReader</h1>
  <p>长网页分块与专注进度阅读器（支持沉浸卡片与原位聚焦双模式）</p>
  <p>
    <a href="./README.md">English</a> | <strong>简体中文</strong>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Chrome-MV3-4285F4?style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome" />
    <img src="https://img.shields.io/badge/Edge-MV3-0078D7?style=flat-square&logo=microsoftedge&logoColor=white" alt="Edge" />
    <img src="https://img.shields.io/badge/Firefox-109%2B-FF7139?style=flat-square&logo=firefoxbrowser&logoColor=white" alt="Firefox" />
  </p>
</div>

零构建依赖（Manifest V3）的网页长文分块与专注进度阅读器。

将长网页文章智能切分为易读短块，支持沉浸卡片与原位聚焦双模式、可拖拽进度记忆、智能语音朗读与 Markdown 笔记导出。

## 核心功能（v1.0.0）

### 双模式阅读

- **沉浸卡片模式**：支持"单块卡片"渐入渐出与"上下流式"滚动聚焦两种子模式。
- **原位网页聚焦模式**：在当前页面高亮当前块，淡化其余内容，无需离开原文布局。

### 智能分块与进度记忆

- 按目标字数智能聚合段落、代码块、表格与插图。
- 自动持久化每篇文章的阅读进度与摘录。

### 可拖拽进度条与预览

- 支持节点跳转与悬浮标题预览，快速定位任意分块。

### 外观与语音朗读

- 内置 **暗夜黑、暖纸黄、极简白、墨绿夜** 4 套主题。
- 支持字体切换、字号 / 块粒度调节。
- 系统音色试听、语速调节（0.7x – 2.0x）及逐句高亮连播。

### Markdown 笔记导出

- 一键摘录重点块并导出 / 复制为标准 Markdown 文档。

## 目录结构

```
article-chunk-reader/
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── manifest.json
├── popup.html
├── popup.js
├── reader.js
├── README.md
└── CHANGELOG.md
```

## 安装与使用

### Chrome / Edge / Brave

1. 从 [GitHub Releases](../../releases) 下载 `*-chromium.zip` 并解压到本地文件夹。
2. 打开浏览器扩展管理页（`chrome://extensions/`）。
3. 开启右上角 **开发者模式**。
4. 点击 **加载已解压的扩展程序**，选择解压后的文件夹。
5. 在任意网页文章页面点击工具栏 ChunkReader 图标即可开始分块阅读。

### Firefox

1. 从 [GitHub Releases](../../releases) 下载 `*-firefox.xpi`（或 `.zip`）。
2. 在地址栏输入 `about:debugging#/runtime/this-firefox` 并回车。
3. 点击 **临时载入附加组件**，选择下载的文件即可使用。

> 如需永久安装，可在 Firefox 附加组件页面点击齿轮图标选择"调试附加组件"后载入。

### 快捷键

| 按键 | 功能 |
|------|------|
| `←` / `→` | 切换上 / 下一个分块 |
| `R` | 开始 / 暂停语音朗读 |
| `B` | 摘录当前块到笔记 |
| `ESC` | 退出阅读模式 |

## 后续开发路线图（Roadmap）

- [ ] **图片放大浏览（Lightbox）**：点击文章插图支持全屏灯箱缩放与拖拽查看细节。
- [ ] **多语言本地化（i18n）**：接入 Chrome `_locales` 规范，完整支持简体中文（zh_CN）、英文（en）与法文（fr）。
- [ ] **语音朗读体验增强**：优化倍速调节响应、快捷键微调语速与断点续读记忆。
- [ ] **高拟真物理翻页效果**：基于轻量化 Canvas 曲线网格实现无反光、零卡顿的纸张弯曲翻页动画。

## 发布说明

> 打包上传 Chrome Web Store 的 `.zip` 中仅需包含扩展运行文件（`manifest.json`、`icons/`、`popup.html`、`popup.js`、`reader.js`），请勿将 `README.md`、`CHANGELOG.md` 等文档打进发布压缩包。
