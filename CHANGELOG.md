# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 格式，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [1.4.1] - 2026-12-08

### 修复

- **法语界面设置面板文字溢出**：
  - 字体选项卡文案简化为法语标准排版术语：`Sans-serif` / `Sérif` / `Monospace`（替换过长的 `Sans empattement` / `Avec empattement` / `Chasse fixe`）。
  - 设置面板分段按钮（`#fontSwitch .pill-btn`）添加 `flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis;` 防溢出。
  - 滑块标题行（`.pop-label`）左右结构添加 Flexbox 防挤压：左侧标签 `flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`，右侧数值 `flex-shrink: 0; white-space: nowrap; margin-left: 8px; text-align: right;`。

## [Unreleased]

### 计划新增

- **v1.5.0**：可选下载的 Piper / Kokoro ONNX WASM 离线神经网络语音包，实现完全离线的高质量语音合成。
- **v2.0.0**：高拟真物理翻页效果：基于轻量化 Canvas 曲线网格实现无反光、零卡顿的纸张弯曲翻页动画。

## [1.4.0] - 2026-12-07

### 新增

- **阅读进度与笔记管理中心**：
  - 新增独立管理页面 `history.html`，完整复用 4 套主题（暗夜黑 / 暖纸黄 / 极简白 / 墨绿夜），支持中 / 英 / 法三语切换，跨标签页实时同步主题、语言与进度。
  - 顶部统计栏：总阅读文章数、已完成篇数、累计摘录笔记条数。
  - 搜索框按文章标题或 URL 实时过滤，状态筛选胶囊（全部 / 阅读中 / 已读完 / 含笔记）。
  - 文章进度卡片列表：文章标题（点击新标签页打开原文）、域名与相对时间、可视化进度条与百分比、笔记数量徽章。
  - 卡片操作按钮：展开 / 收起 Markdown 笔记预览、继续阅读、删除记录。
  - "导出全部笔记 (.md)"：将所有含摘录的文章合并为一份带目录的 Markdown 文件下载。
  - "清空已完成 / 清空全部"：带二次确认对话框防止误删。

### 优化

- **弹窗精简**：popup 历史区域仅展示前 3 条记录（去掉弹窗内滚动条），标题右侧新增"查看全部 (N) →"按钮，点击打开独立管理页面。

## [1.3.1] - 2026-12-07

### 修复

- **彻底过滤幽灵在线音色**：`isGhostCloudVoice()` 现在直接过滤掉名称中包含 `Online` 或 `Natural` 的微软云端音色（除非当前浏览器为 Microsoft Edge），绝不在普通 Chrome 中展示必定鉴权失败的选项。仅保留 `v.localService === true` 的系统原生离线音色。
- **多语言智能试听**：`previewSelectedVoice()` 现在根据选中音色的 `voice.lang` 动态选择对应语种试听文本（中文 / 法语 / 日语 / 英文），并显式设置 `utter.lang = voice.lang`，解决法语 / 英语本地音色试听无声问题。
- **统一语速调节范围为 0.5x – 2.5x**：滑块 `#popRateRange` 与键盘 `[` / `]` 快捷键边界完全一致（下限 0.5x，上限 2.5x）。
- **全局快捷键引导**：弹窗面板底部新增全局快捷键 `Alt+Shift+R` 提示与「设置快捷键」链接，点击可一键打开 `chrome://extensions/shortcuts` 页面激活或自定义快捷键。
- **修复试听超时误报**：`previewSelectedVoice()` 中超时阈值从 2 秒延长至 5 秒，解决 Chrome 首次调用 `speechSynthesis` 启动较慢导致的误判；`onerror` 回调现在区分错误类型，忽略 `canceled` / `interrupted`，只在真正的语音错误（`not-supported` / `audio-capture`）时弹出提示。

## [1.3.0] - 2026-12-07

### 新增

- **右键菜单快速启动**：在任意网页右键菜单中新增「使用 ChunkReader 阅读」选项（支持页面空白处和选中文本两种上下文），点击即可对当前页面启动分块阅读。
- **全局快捷键 Alt+Shift+R**：在任何页面按 `Alt+Shift+R`（macOS 同为 `Alt+Shift+R`）即可快速开启 / 关闭 ChunkReader，无需点击扩展图标。
- **Service Worker 后台脚本**：新增轻量 `background.js`，统一管理右键菜单创建（`chrome.contextMenus`）与全局命令（`chrome.commands`），在 `chrome://`、`edge://`、`about:` 等受限页面安静捕获注入错误，不会弹出控制台报错。

### 优化

- **语音音色智能过滤**：
  - `populateVoices()` 自动将 `localService === true` 的本地稳定音色排在最前，并在名称后标注 `[本地]`/`[Local]`。
  - 非 Edge 浏览器中的第三方在线幽灵音色（如微软 Natural 云端音色）自动过滤隐藏或在末尾分组标注 `[需 Edge / 云端]`，切换失败时静默降级到本地可用音色，不再弹出报错打断体验。
  - 默认「自动匹配系统音色」现在会检测当前文章文本语言（中文 / 法文 / 英文），自动选用匹配的本地可用音色。

- **快捷倍速胶囊**：设置面板语速滑块下方新增 0.8x、1.0x、1.25x、1.5x、1.8x 五个快捷倍速按钮，点击即刻生效并高亮当前倍速，与滑块双向同步。

- **键盘微调语速**：`[` 键减速（−0.1x，最低 0.7x）、`]` 键加速（+0.1x，最高 2.0x），每次调节弹出轻量 Toast 提示当前语速。

- **暂停 / 继续朗读**：朗读中点击朗读按钮或按 `P` 键可暂停当前朗读，再次点击或按 `P` 继续；退出或翻页时自动清理所有朗读状态。

- **调速不重置整块进度**：朗读中修改语速（滑块 / 倍速胶囊 / 快捷键）仅从当前正在高亮的句子重新起读，不再跳回本块第一句。

## [1.2.0] - 2026-12-07

### 新增

- **中 / 英 / 法三语本地化**：
  - 创建 Chrome 标准 `_locales` 目录（`en`、`zh_CN`、`fr` 三个 `messages.json`），用于商店多语言审核与扩展名称 / 描述本地化。
  - `manifest.json` 添加 `"default_locale": "en"`，`name` / `description` / `action.default_title` 改用 `__MSG_extName__` / `__MSG_extDesc__` 占位符。
  - **阅读器（reader.js）**：内置完整三语 I18N 词典（50+ 翻译键），覆盖顶栏切换胶囊、进度计数器、功能按钮、设置面板全部标签与下拉选项、灯箱按钮提示、底部导航与快捷键提示、所有 Toast 消息。设置面板顶部新增紧凑 `<select>` 语言下拉框（跟随系统 / 简体中文 / English / Français），切换语言实时无刷新更新整个阅读器并持久化。
  - **弹窗面板（popup.html / popup.js）**：标题栏右侧新增紧凑语言下拉框，内置精简三语词典，切换语言即时刷新所有按钮、标签、字数单位、历史记录提示文案。
  - **语言解析**：默认 `lang: 'auto'`，通过 `chrome.i18n.getUILanguage()` → `navigator.language` 自动匹配系统语言（zh → zh_CN、fr → fr、其余 → en）。

- **弹窗面板与阅读配色主题实时联动**：
  - `popup.html` 的 `<style>` 中定义与 `reader.js` 完全一致的 4 套主题 CSS 变量（通过 `body[data-theme="obsidian" | "sepia" | "paper" | "forest"]` 切换），包含 `--bg`、`--surface`、`--border`、`--text`、`--muted`、`--accent`、`--accent-hover`、`--seg-active-bg`、`--seg-active-text`、`--hover-bg`、`--badge-bg`、`--badge-text`、`--item-title` 共 13 个变量。
  - 暖纸黄（sepia）和极简白（paper）亮色模式下，弹窗内分段按钮激活态、历史记录卡片标题与边框均保持清晰高对比。
  - `popup.js` 初始化时读取 `settings.theme` 立即设置 `document.body.dataset.theme`；点击任一主题色块时弹窗自身实时变色并同步保存至 `chrome.storage.local`。

## [1.1.0] - 2026-12-07

### 新增

- **图片放大浏览（Lightbox）**：在沉浸卡片模式（单块卡片 & 上下流式）下点击任意插图即可打开全屏灯箱。支持鼠标滚轮 0.25x 步长无级缩放（0.5x – 4.0x）、按住左键拖拽平移（grab/grabbing 光标反馈）、双击在 1.0x 与 2.0x 之间快速切换。底部悬浮半透明工具条提供缩小 (−)、缩放百分比显示、放大 (+)、重置 (1:1)、关闭 (ESC) 按钮，有图注时在底部居中展示。
- **自定义翻页快捷键**：设置面板新增「自定义翻页按键」分组，可分别勾选空格键 (Space) 和回车键 (Enter) 翻下一页（Shift + 按键则向上翻）。安全边界排除：输入法拼写中（`isComposing`）、焦点在 INPUT/TEXTAREA/SELECT/BUTTON/contentEditable 元素上、灯箱打开状态、上下流式模式均不触发。
- **灯箱与阅读器防冲突**：灯箱打开时按 ESC 仅关闭灯箱并 `e.stopImmediatePropagation()`，不会退出整个 ChunkReader；朗读中点击跳转单句不误触发灯箱；上下流式模式下点击图片 `e.stopPropagation()` 避免触发卡片聚焦滚动。

### 优化

- **底部栏快捷键提示动态刷新**：勾选/取消 Space/Enter 翻页后，底部导航提示文字实时更新，显示当前所有已启用的翻页快捷键组合。
- **图片悬停微放大**：阅读卡片内插图新增 `cursor: zoom-in` 与 `hover { transform: scale(1.01) }` 过渡效果，提示用户可点击放大。

## [1.0.1] - 2026-12-07

### 优化

- **顶栏响应式布局重构**：`.topbar` 改为 `min-height: 56px; height: auto; flex-wrap: wrap` 弹性布局，内部三子容器（`.left-controls` / `.progress-center` / `.right-controls`）通过 `order` 固定视觉次序为「模式切换 → 进度条 → 右侧功能按钮」。
- **三阶段自适应换行**：宽屏（≥1061px）单行横排；中等宽度（681px – 1060px）自动两行，右侧按钮组独占第二行；窄屏（≤680px）自动三行，切换按钮、进度条、功能按钮各占一行，进度条与按钮组均带分隔线。
- **舞台顶部间距联动**：新增 CSS 变量 `--topbar-h`，`.stage-paged`、`.stage-scroll` 的 `margin-top`、`.card` 的 `max-height`、`.settings-popover` 的 `top` 均引用该变量，多行顶栏展开时自动下移阅读区域，避免遮挡。
- **ResizeObserver 动态同步**：初始化时挂载 `ResizeObserver` 实时监听 `.topbar` 实际渲染高度并更新 `--topbar-h`，退出时自动断开，确保任何窗口宽度下间距精确适配。

## [1.0.0] - 2026-12-07

### 新增

- **智能分块引擎**：按目标字数智能聚合段落、代码块、表格与插图，自动切分长文为易读短块。
- **沉浸卡片模式**：支持"单块卡片"渐入渐出与"上下流式"滚动聚焦两种子模式。
- **原位网页聚焦模式**：在当前页面高亮当前块、淡化其余内容，无需离开原文布局。
- **可拖拽进度条与预览**：支持节点跳转与悬浮标题预览，快速定位任意分块。
- **4 套护眼主题**：暗夜黑、暖纸黄、极简白、墨绿夜，支持字体切换与字号 / 块粒度调节。
- **TTS 语音朗读与音色试听**：系统音色试听、语速调节（0.7x – 2.0x）及逐句高亮连播。
- **Markdown 笔记导出**：一键摘录重点块并导出 / 复制为标准 Markdown 文档。
- **全新矢量图标**：无边框双 Chunk（16px）与三 Chunk（48px / 128px）设计，透明背景 PNG。
- **阅读进度持久化**：自动保存每篇文章的阅读进度与摘录内容。
