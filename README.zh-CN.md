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
- 支持音色试听、语速调节（0.5x–2.5x）、逐句高亮、暂停与继续，以及读完本块自动翻页。

### v1.8.0 语音朗读

在阅读器的「外观与朗读」中选择引擎并试听音色。

- **浏览器原生（离线）**为默认引擎，使用设备安装的系统音色。
- **微软云端自然音色**使用 Edge v2 协议，支持自动语种匹配和分组选择，包括粤语曉佳和雲龍。高级设置可调整 v2 GEC 版本号。
- **本地离线 AI 语音（Kokoro-82M）**提供六个英语音色。首次需从 Hugging Face 或所选镜像下载约 92 MB 的 q8 模型。模型缓存在浏览器内，推理优先使用 WebGPU，失败时使用 WASM。非英文句子会使用系统音色。
- **自定义 API**兼容 OpenAI 语音接口。默认地址为 `https://api.openai.com/v1/audio/speech`，默认模型和音色分别为 `tts-1` 和 `nova`。支持 HTTPS 和本机回环 HTTP。可通过兼容网关使用晓晓、粤语曉佳等音色，具体以网关支持为准。「设置 API Key」会打开扩展专属页面，用密码框输入密钥，并按显示的 API 来源保存在本机。

在支持 Offscreen 的 Chromium 浏览器中，合成引擎会在当前句播放时预取下一条适用的句子。Edge 每次请求最多等待 10 秒，瞬时故障重试一次，仍失败时仅当前句使用系统音色。自定义 API 的超时仍为 8 秒。Firefox 安装包使用系统音色。

### Markdown 笔记导出

- 一键摘录重点块并导出 / 复制为标准 Markdown 文档。

## v1.5.0 新增功能

### PDF 文档与 arXiv 学术论文支持

- **本地 pdf.js 运行时**：打包 pdfjs-dist 3.11.174，所有脚本随扩展本地分发，零 CDN 依赖。
- **自动识别 PDF 页面**：支持在线 PDF 页面（包括 arXiv 论文 URL 如 `arxiv.org/pdf/XXXX.XXXXX`），点击扩展图标或快捷键即可进入沉浸阅读。
- **双栏论文智能重组**：自动检测学术论文双栏布局，按先左栏后右栏的阅读顺序重排文本，解决 PDF 提取时左右串行问题。
- **智能段落合并**：根据行间距与行首缩进判断段落边界，平滑拼接多行文本；自动修复行尾连字符断词（如 `algo-\nrithm` → `algorithm`）。
- **章节标题识别**：自动识别 Abstract、Introduction、Related Work、References 等章节标题并标记为小标题块。
- **解析进度反馈**：解析多页 PDF 时显示居中加载遮罩，实时报告「正在解析第 X / Y 页...」。
- **PDF 模式 UI 适配**：顶栏显示 `[PDF]` 徽章，自动隐藏「原位聚焦」按钮（PDF 无原生 DOM 段落），仅保留卡片/流式布局切换。
- **规范化进度保存**：PDF 阅读进度以规范化 URL（去掉 `#page=` 等哈希后缀）为 Key，下次打开自动恢复。

### 本地 PDF 文件导入

- **打开本地 PDF 按钮**：弹窗新增「打开本地 PDF 文件」按钮，支持直接导入本地 `.pdf` 文件进入沉浸阅读。
- **file:// 友好引导**：检测到 `file://` 协议 PDF 且无文件访问权限时，引导用户通过弹窗导入或在扩展设置中开启「允许访问文件网址」。

## v1.4.0 新增功能

### 阅读进度与笔记管理中心

- **独立管理页面** `history.html`：完整复用 4 套主题，支持中 / 英 / 法三语切换，跨标签页实时同步主题、语言与进度。
- **统计面板**：总阅读文章数、已完成篇数、累计摘录笔记条数。
- **搜索与筛选**：按标题或 URL 实时过滤，状态筛选胶囊（全部 / 阅读中 / 已读完 / 含笔记）。
- **进度卡片**：文章标题（点击打开原文）、域名与相对时间、可视化进度条与百分比、笔记徽章。
- **卡片操作**：展开 / 收起 Markdown 笔记预览、继续阅读、删除记录。
- **导出全部笔记**：将所有含摘录的文章合并为一份带目录的 Markdown 文件下载。
- **清空已完成 / 清空全部**：带二次确认对话框防止误删。
- **弹窗精简**：历史区域仅展示前 3 条，新增"查看全部 (N) →"按钮跳转独立管理页。

## v1.3.0 新增功能

### 右键菜单与全局快捷键

- **右键菜单**：在任意网页右键即可快速启动 ChunkReader（支持页面空白处和选中文本两种场景）。
- **全局快捷键 `Alt+Shift+R`**：无需点击工具栏图标，一键在当前标签页开启 / 关闭 ChunkReader。
- 受限页面（`chrome://`、`edge://`、`about:`）自动安静捕获错误，不会弹出报错。

### 语音朗读引擎重构

- **智能音色过滤**：本地稳定音色优先排列并标注 `[本地]`；幽灵云端音色（如仅在 Edge 中可用的微软 Online/Natural 音色）自动过滤或归入 `[需 Edge / 云端]` 分组，避免播放报错。
- **自动语言匹配**：自动检测文章语言（中文 / 英文 / 法语），优先选用对应语言的本地可用音色。
- **快捷倍速胶囊**：0.8x、1.0x、1.25x、1.5x、1.8x 一键切换，当前倍速高亮显示。
- **暂停 / 继续**：随时暂停和恢复朗读，进度不丢失（按钮点击或 `P` 键）。
- **调速不重置进度**：朗读中调节语速仅从当前高亮句重新起读，不会跳回本块开头。
- **键盘微调语速**：`[` 减速（-0.1x）、`]` 加速（+0.1x），每次调节弹出 Toast 提示当前语速。

## 目录结构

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
├── lib/
│   ├── pdf.min.js
│   └── pdf.worker.min.js
├── background.js
├── manifest.json
├── popup.html
├── popup.js
├── pdf-parser.js
├── reader.js
├── history.html
├── history.js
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
| `Alt+Shift+R` | 在当前页面开启 / 关闭 ChunkReader（全局快捷键） |
| `←` / `→` | 切换上 / 下一个分块 |
| `R` | 开始 / 暂停语音朗读 |
| `P` | 暂停 / 继续语音朗读 |
| `[` / `]` | 减速 / 加速（±0.1x） |
| `B` | 摘录当前块到笔记 |
| `ESC` | 退出阅读模式 |

## 后续开发路线图（Roadmap）

- [ ] **v2.0.0 – 高拟真物理翻页效果**：基于轻量化 Canvas 曲线网格实现无反光、零卡顿的纸张弯曲翻页动画。

## 发布说明

在仓库根目录先运行 `npm ci --ignore-scripts`，再运行 `python package-extension.py`。脚本会为 Chromium 打包 Kokoro 运行时，并生成 Chromium ZIP 和 Firefox XPI。q8 模型权重由用户在阅读器设置中按需下载。

## 隐私政策

[隐私政策](PRIVACY.md)
