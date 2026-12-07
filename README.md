<div align="center">
  <h1>ChunkReader</h1>
  <p>Article Chunking & Focus Reader for Long Web Pages (Immersive Card & In-Place Focus Modes)</p>
  <p>
    <strong>English</strong> | <a href="./README.zh-CN.md">简体中文</a>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Chrome-MV3-4285F4?style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome" />
    <img src="https://img.shields.io/badge/Edge-MV3-0078D7?style=flat-square&logo=microsoftedge&logoColor=white" alt="Edge" />
    <img src="https://img.shields.io/badge/Firefox-109%2B-FF7139?style=flat-square&logo=firefoxbrowser&logoColor=white" alt="Firefox" />
  </p>
</div>

A zero-build, Manifest V3 browser extension for chunking long articles and reading with focus.

Intelligently splits lengthy web pages into digestible chunks, supporting dual reading modes (Immersive Card & In-Place Focus), draggable progress scrubbing with preview, TTS read-aloud, and Markdown note export.

## Key Features (v1.0.0)

### Dual Reading Modes

- **Immersive Card Mode**: Two sub-modes — "single card" fade-in/out transitions and "top-bottom flow" scroll-focused reading.
- **In-Place Focus Mode**: Highlights the current chunk while dimming the rest, keeping you in the original page layout.

### Smart Content Chunking & Progress Memory

- Intelligently aggregates paragraphs, code blocks, tables, and images by target word count.
- Automatically persists reading progress and excerpts for each article.

### Interactive Progress Scrubber

- Draggable progress bar with node jumping and hover title preview for quick navigation to any chunk.

### 4 Themes & Typography

- Built-in themes: **Midnight Black, Warm Paper, Minimal White, Ink Green Night**.
- Font switching, font size and chunk granularity adjustment.
- System voice preview, speed control (0.7x – 2.0x), and sentence-by-sentence highlight sync.

### TTS Read-Aloud with Voice Preview

- Listen to system voices before selecting, adjust playback speed, and follow along with sentence-by-sentence highlighting.

### Markdown Note Export

- One-click excerpt of key chunks with export/copy to standard Markdown documents.

## Installation

### Chrome / Edge / Brave

1. Download `*-chromium.zip` from [GitHub Releases](../../releases) and extract to a local folder.
2. Open the browser's extension management page (`chrome://extensions/`).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the extracted folder.
5. Click the ChunkReader icon in the toolbar on any article page to start chunked reading.

### Firefox (109+)

1. Download `*-firefox.xpi` (or `.zip`) from [GitHub Releases](../../releases).
2. Enter `about:debugging#/runtime/this-firefox` in the address bar.
3. Click **Temporarily Load Add-on** and select the downloaded file.

> For permanent installation, click the gear icon on the Firefox Add-ons page and select "Debug Add-ons" to load.

### Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `←` / `→` | Navigate previous / next chunk |
| `R` | Start / pause read-aloud |
| `B` | Bookmark current chunk to notes |
| `ESC` | Exit reading mode |

## Project Structure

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

## Roadmap

- [ ] **Image Lightbox Zoom**: Click article images to view in fullscreen lightbox with pinch-to-zoom and drag-to-pan.
- [ ] **i18n Localization**: Integrate Chrome `_locales` spec with full support for English (en), Simplified Chinese (zh_CN), and French (fr).
- [ ] **Enhanced TTS Speed Controls**: Optimize speed adjustment responsiveness, fine-tune via shortcuts, and remember resume points.
- [ ] **Realistic Page-Curl Animation**: Lightweight Canvas curve-mesh implementation for paper-curl page-turning animation without glare or lag.

## Release Notes

> When packaging for Chrome Web Store upload, the `.zip` should only include extension runtime files (`manifest.json`, `icons/`, `popup.html`, `popup.js`, `reader.js`). Do not include `README.md`, `CHANGELOG.md`, or other documentation in the release package.
