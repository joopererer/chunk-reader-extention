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

Intelligently splits lengthy web pages into digestible chunks, supporting dual reading modes (Immersive Card & In-Place Focus), draggable progress scrubbing with preview, TTS read-aloud, ORP speed reading, adaptive time-left estimates, a local focus-stats dashboard, Markdown note export, synthesized ambient noise, a collapsible outline, and native fullscreen.

## What's New in v2.1.1: In-Place Scroll-Follow & Same-Origin Auto-Resume

Zero new browser permissions.

### In-Place Focus Scroll Auto-Follow & Bottom Snap

- In **In-Place Focus** mode, scrolling the original page automatically updates the active chunk highlight (150ms debounce) using a hysteresis band (**40%** downward / **60%** upward) to prevent micro-scroll flicker, and picks the visible chunk closest to the **38%** reading line during fast multi-chunk jumps.
- Reaching the bottom of a scrollable page automatically focuses a short final chunk that cannot cross the 40% line, while single-screen short articles never jump prematurely and scrolling back up respects the 60% hysteresis.
- Updates highlight, top progress bar, TOC active heading, and saved progress silently (`scroll: false`) without fighting scroll inertia, and automatically yields during position restore, teardown, TTS playback, and a **600ms** cooldown after manual clicks, shortcuts, or TOC jumps.

### Same-Origin Cross-Page Auto-Resume

- Clicking a "Next Chapter" link on the same origin automatically restores ChunkReader on the new page (within a 30-minute session window) with your previous reading mode, appearance, and chunking strategy, starting from chunk 1.
- Only explicit user exits (Close button, **Esc**, or toggling off) end the session; `pagehide`/`beforeunload` navigations preserve it. Built-in URL deduplication, content-length threshold checks, and exclusions prevent false triggers on homepages, login, or search pages.

## What's New in v2.1.0: Ambient Immersion & Long-Article Navigation

Zero new browser permissions, zero audio files added.

### Ambient Noise via Pure Web Audio API

- New **Ambient Noise** selector (Off / Rain / Fireplace / Soft White) and volume slider in **Appearance & TTS**, synthesized live by the browser's native `AudioContext` (brown-noise integration, pink-noise filtering, smoothed white noise with seamless looping buffers) — no MP3/OGG files shipped.
- The AudioContext is only created/resumed on an explicit user gesture; closing the reader fully closes the context and releases every audio node.
- **TTS ducking**: while read-aloud is playing, ambient volume smoothly fades to 30% of your setting and smoothly restores on pause/stop, so voices are never masked. Type and volume persist locally.

### Adjustable Content Width

- New **Content Width** slider (600–960px, default 740px) live-adjusts the `max-width` of both the single card and the flow cards, persisted across sessions; chunk measurement follows the same width.

### Collapsible Table of Contents

- Scans H1–H4 headings across all chunks into a lightweight left-side drawer; new outline icon in the toolbar, shortcut **O**, collapsed by default so it never covers the text.
- Clicking a heading switches to its chunk (single-card mode) or smooth-scrolls to it (flow mode) with a brief highlight; the drawer auto-highlights the section you're reading as you scroll, and rebuilds itself after re-chunking.

### Hairline Overall Progress & Back-to-Top

- A fixed **3px progress line** at the very top edge (theme accent color) smoothly reflects whole-article progress — blending chunk index and in-chunk scroll in single-card mode.
- A floating **↑** button fades in at the bottom-right after 400px of scrolling; it smooth-scrolls back to the article top (flow) or first to the chunk top, then to chunk 1 (single-card).

### Native Fullscreen

- New fullscreen button on the toolbar's right side (shortcut **F**, inert while an IME or text field is focused) toggles the Fullscreen API with synced active state and localized tooltips. In fullscreen, **Esc** only exits fullscreen — it never closes the reader.

## What's New in v2.0.0: Efficiency & Reading Quantification

### RSVP Speed Read Overlay (ORP)

- New **"⚡ Speed Read"** button in the card toolbar (shortcut **Shift+S**) opens a clean, centered RSVP modal that adapts to all four themes. The original card DOM is untouched — closing or finishing the chunk returns you seamlessly to your exact reading position.
- English words are aligned on the **Optimal Recognition Point** (\~30% into the word: 1 letter → 1st, 2–5 → 2nd, 6–9 → 3rd, 10–13 → 4th, 14+ → 5th), with the ORP letter highlighted in coral on the central crosshair.
- Chinese/CJK text is split into semantic 2–3 character groups (breaking at punctuation) with the center character on the crosshair; code blocks and media become compact placeholders like `[Code block skipped]`.
- **150–650 WPM** slider (default 300, persisted). Natural rhythm pauses: commas/semicolons 1.4x, sentence ends/paragraph breaks 2.0x, long words (≥10 letters) 1.25x.
- **Space** pause/resume, **←/→** jump ±5 words, **Esc** exit; a per-chunk progress bar runs along the bottom.

### Adaptive Time-Left Estimate

- The reader samples your real effective reading speed (EWPM) from focused dwell time per chunk — tab-away and >60s idle time are excluded — smoothed with a moving average (cold start: 350 CJK chars/min, 220 latin words/min).
- While TTS is speaking, the estimate follows the current speech rate. Your calibrated base speed (`calibratedWpm`) persists locally.
- Next to the top progress indicator (Chunk 3/7 · 43%) a live estimate appears: **· \~4 min left** or **· < 1 min left**, updating as you navigate.

### Local Focus Stats Dashboard & Full Notes Export

- Focused reading accumulates lightweight daily stats (words read, focused minutes, articles finished at 100%) into local-only storage, keeping the last 14 days of daily detail.
- The history page is now a **Reading History & Focus Dashboard**: lifetime overview cards plus a 7-day reading trend chart (pure CSS, zero chart libraries).
- Search covers titles, URLs and note content; filter by source domain (e.g. huggingface.co, arxiv.org) and status (All / Reading / Done / With Notes).
- **Export All Notes (.md)** bundles every annotated article into one Markdown file grouped by date and title.
- The popup shows a one-line today badge (e.g. *Focused 12 min today · 4,200 words*) that opens the dashboard.

## What's New in v1.9.0: Eye-Ear Sync & Anti-Drift Guardrails

### Sentence-Synced TTS Highlight & Click-to-Read

- The sentence being read is highlighted with a soft, theme-aware tint and smoothly scrolled into a comfortable viewing area; highlights clear on pause or stop.
- Hovering a sentence shows a subtle underline hint; **click any sentence (or Alt+Click) to start continuous reading from it**, with next-sentence prefetch. Text selection is never intercepted.
- Works with all four engines (browser native, Microsoft Edge v2, Kokoro-82M, custom API).

### Drift Guard

- Return to the tab after being away for more than **45 seconds** and a gentle banner slides in: "Welcome back · Chunk X/Y: 'first 36 chars of your last sentence…'".
- One-click "Jump to sentence" scrolls smoothly with a brief pulse highlight; the banner auto-fades after 12 seconds or can be dismissed, never blocking navigation.

### Anchor Marker

- Paragraphs dwell in the viewport for over 2.5 seconds, get read aloud, or get excerpted earn a subtle amber anchor line — distinguishing real reading from skimming.
- The deepest anchored paragraph index persists with your progress; restoring progress or refreshing restores the anchors and scrolls near that paragraph.

### Legible Fonts & Bionic Bold

- New font presets: **Atkinson Hyperlegible** and **Lexend** (local installs first, high-legibility sans-serif fallback).
- A new, off-by-default **Bionic Bold** toggle at the bottom of the appearance panel bolds the first \~40% of English words (length ≥3) in the view layer only; CJK characters, code blocks, formulas and links are skipped.
- Markdown export, text excerpts and TTS input always stay pristine — never any bold tags.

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

### Read-Aloud in v1.8.0

Open **Appearance & TTS** in the reader to choose an engine and preview its voice.

- **Browser (offline)** is the default and uses the device's installed system voices.
- **Microsoft Neural** uses the Edge v2 protocol with automatic language selection and grouped voices, including Cantonese HiuGaai and WanLung. The advanced section accepts a v2 GEC version.
- **Offline AI Voice (Kokoro-82M)** uses six English voices. Download the q8 model once (about 92 MB) from Hugging Face or a compatible mirror. Subsequent synthesis reads the browser cache and runs locally, preferring WebGPU and falling back to WASM. Non-English sentences use the system voice.
- **Custom API** supports OpenAI-compatible speech endpoints. The defaults are `https://api.openai.com/v1/audio/speech`, `tts-1` and `nova`. HTTPS and loopback HTTP are supported. Compatible gateways can provide additional voices such as Xiaoxiao or Cantonese HiuGaai. **Set API key** opens a password field on an extension page and saves the key locally for the displayed API origin.

The engines share sentence highlighting, speed controls, pause and resume, and optional automatic continuation to the next chunk. Chromium uses Offscreen to synthesize the next supported sentence while the current sentence plays. Edge allows ten seconds per attempt and retries transient failures once before using a system voice for that sentence. The Custom API retains its eight-second timeout. The Firefox package uses the browser's system voices.

### Markdown Note Export

- One-click excerpt of key chunks with export/copy to standard Markdown documents.

## What's New in v1.5.0

### PDF & arXiv Paper Support

- **Local pdf.js runtime**: Bundled pdfjs-dist 3.11.174 — all scripts packaged locally, zero CDN dependencies.
- **Auto PDF detection**: Recognizes online PDF pages (including arXiv URLs like `arxiv.org/pdf/XXXX.XXXXX`). Click the extension icon or use the shortcut to enter immersive reading.
- **Dual-column paper reflow**: Automatically detects two-column academic layouts and reorders text (left column first, then right), fixing the common left-right interleaving issue.
- **Smart paragraph merging**: Merges lines into paragraphs based on line spacing and indentation; fixes hyphenated word breaks (e.g. `algo-\nrithm` → `algorithm`).
- **Section heading recognition**: Identifies Abstract, Introduction, Related Work, References etc. as heading blocks.
- **Parse progress feedback**: Shows a centered loading overlay with real-time page progress ("Parsing page X / Y...").
- **PDF mode UI**: Shows `[PDF]` badge, hides "In-Place Focus" button (no DOM paragraphs in PDF), keeps only card/scroll layout toggle.
- **Normalized progress key**: PDF reading progress is saved with normalized URL (strips `#page=` hashes), auto-restores on revisit.

### Local PDF File Import

- **Open local PDF button**: New button in popup to import local `.pdf` files directly into immersive reading.
- **Friendly file:// guidance**: When detecting a `file://` PDF without file access permission, guides users to import via popup or enable "Allow access to file URLs" in extension settings.

## What's New in v1.4.0

### Reading History & Notes Manager

- **Standalone history page** (`history.html`): Full theme support (4 themes), trilingual UI (zh\_CN / en / fr), cross-tab real-time sync for theme, language, and progress.
- **Stats dashboard**: Total articles read, completed count, and total notes.
- **Search & filter**: Real-time search by title or URL, filter capsules (All / Reading / Done / With Notes).
- **Progress cards**: Article title (click to open original page), domain & relative time, visual progress bar with percentage, notes badge.
- **Card actions**: Expand/collapse Markdown note preview, continue reading, delete record.
- **Export all notes**: Merge all articles with excerpts into a single Markdown file with table of contents.
- **Clear completed / Clear all**: With confirmation dialog to prevent accidental deletion.
- **Popup simplified**: History section now shows only top 3 items with a "View All (N) →" button linking to the full manager.

## What's New in v1.3.0

### Right-Click Menu & Global Shortcut

- **Right-click menu**: Right-click on any page to quickly launch ChunkReader via the context menu (works on page and text selection).
- **Global shortcut `Alt+Shift+R`**: Toggle ChunkReader on the current tab from anywhere — no need to click the toolbar icon.
- Graceful error handling on restricted pages (`chrome://`, `edge://`, `about:`).

### TTS Engine Overhaul

- **Smart voice filtering**: Local stable voices are prioritized and tagged `[Local]`; ghost cloud voices (e.g. Microsoft Online/Natural voices that only work in Edge) are filtered out or grouped under `[Edge / Cloud Required]` to prevent playback errors.
- **Auto language matching**: Automatically detects article language (Chinese / English / French) and selects the best matching local voice.
- **Speed capsules**: Quick-pick buttons for 0.8x, 1.0x, 1.25x, 1.5x, 1.8x — instant speed change with visual highlight.
- **Pause / Resume**: Pause and resume TTS playback without losing progress (button or `P` key).
- **Speed adjustment without progress reset**: Changing speed mid-playback resumes from the current highlighted sentence, not the beginning of the chunk.
- **Keyboard speed tuning**: `[` to slow down (-0.1x), `]` to speed up (+0.1x), with toast notification showing current speed.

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

| Key                                 | Action                                               |
| ----------------------------------- | ---------------------------------------------------- |
| `Alt+Shift+R`                       | Toggle ChunkReader on current page (global shortcut) |
| `←` / `→`                           | Navigate previous / next chunk                       |
| `R`                                 | Start / pause read-aloud                             |
| `P`                                 | Pause / resume read-aloud                            |
| `[` / `]`                           | Decrease / increase TTS speed by 0.1x                |
| `B`                                 | Bookmark current chunk to notes                      |
| `Shift+S`                           | Speed-read current chunk (RSVP overlay)              |
| `Space` / `←` `→` / `Esc` (in RSVP) | Pause & resume / jump ±5 words / exit overlay        |
| `ESC`                               | Exit reading mode                                    |

## Project Structure

```
article-chunk-reader/
├── _locales/
│   ├── en/messages.json
│   ├── fr/messages.json
│   └── zh_CN/messages.json
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── background.js
├── manifest.json
├── popup.html
├── popup.js
├── reader.js
├── history.html
├── history.js
├── README.md
└── CHANGELOG.md
```

## Roadmap

- [ ] **v2.1.0 – Realistic Page-Curl Animation**: Lightweight Canvas curve-mesh implementation for paper-curl page-turning animation without glare or lag.

## Release Notes

Run `npm ci --ignore-scripts` followed by `python package-extension.py` from the repository root. The script bundles the Kokoro runtime for Chromium and builds the Chromium ZIP and Firefox XPI. The q8 weights are downloaded from the reader settings when requested.

## Privacy

[Privacy Policy](PRIVACY.md)
