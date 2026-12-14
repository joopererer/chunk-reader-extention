# Changelog

本项目遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 格式，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [1.8.1] - 2026-12-14

### 新增

- **点击阅读进度自动进入阅读模式**：
  - 在弹窗首页的「最近阅读进度」列表以及「查看全部」历史列表中，点击任意阅读进度条目时，自动打开目标页面并进入 ChunkReader 阅读模式。
  - 若当前已存在打开相同 URL 的标签页，直接激活该标签页并立即触发进入阅读模式；否则新建标签页打开目标 URL。
  - 使用当前最新的分块与外观设置，并直接定位到上次保存的阅读块。

- **一次性标签页标记机制**：
  - 后台使用内存 Map 记录待自动进入阅读模式的标签页，设置 60 秒过期时间。
  - 监听 `chrome.tabs.onRemoved` 清理已关闭标签页，避免内存泄漏。
  - 监听 `chrome.tabs.onUpdated`，当页面加载完成后立即删除一次性标记，确保后续用户手动刷新或正常访问该网页时不会再次自动弹出。
  - 延迟 300ms 等待 SPA 页面正文渲染稳定后注入阅读器。

- **兼容新设定下的进度恢复**：
  - 当用户修改了分块策略或单块字数后，总块数可能与历史记录保存时不同。
  - 优先按历史记录保存的阅读百分比（`progressRatio`）映射到当前新分块总数下的对应块索引。
  - 例如原先 43%，新分块下同样定位到最接近 43% 的那一块。
  - 恢复进度时在顶部轻提示「已恢复至上次阅读进度」。

## [1.8.0] - 2026-12-11

- 四引擎共用全宽下拉设置，支持浏览器原生、微软 Edge v2、Kokoro 和 OpenAI 兼容 API。
- Edge v2 使用 CS64 与加盐 SHA-256 签名。精选音色包含粤语曉佳和雲龍、普通话及多种外语。支持高级版本设置，连接失败时切换到系统音色。
- Kokoro-82M 支持按需下载约 92 MB 的 q8 模型、镜像设置、进度显示、取消及清除缓存。本地推理优先使用 WebGPU，后备为 WASM。六个内置音色适用于英语。
- Chromium 包随附本地运行时，合成继续使用 Offscreen 播放和预取管线。Firefox 包使用浏览器系统语音。

## [1.7.2] - 2026-12-11

- 「外观与朗读」改用全宽语音引擎下拉框。本地音色和试听同排，自定义 API 在紧凑表单中展示地址、密钥设置、模型、音色和试听。
- 移除持续返回 403 的微软直连 WebSocket、GEC 设置、请求头规则及相关权限。旧微软引擎偏好自动迁移为本地朗读。
- OpenAI 兼容网关继续支持逐句播放、下一句预取及从失败句切换到本地语音。

## [1.7.1] - 2026-12-11

- Chromium 通过动态规则为扩展自身发出的微软朗读 WebSocket 补全请求头，并在发起合成前等待规则就绪。
- Edge Neural 的默认 GEC 协议版本更新为 `1-143.0.3650.75`，连接 ID 改为无横线的大写 UUID。可在微软云端音色设置的「高级」栏调整协议版本。
- Firefox 兼容包继续使用本地朗读，并移除 Chromium 专用的握手规则权限。

## [1.7.0] - 2026-12-11

- 新增浏览器原生离线、微软 Edge Neural 和 OpenAI 兼容 API 三种朗读引擎。微软音色包括粤语曉佳（女声）、雲龍（男声）及自动语种匹配。
- 在线语音通过 Chromium Offscreen 合成和播放，支持下一句预取、暂停与恢复。请求失败或超时后从当前句切换到可用的本地语音。
- 「外观与朗读」新增三语引擎设置和试听。API Key 在扩展页面录入，并按服务来源保存在本机。
- 本地脚本和发布工作流共享运行文件白名单，包含两个 Offscreen 文件。Firefox 包使用本地语音。

## [1.6.3] - 2026-12-09

### 修复

- **分块策略一级按钮激活态还原**：
  - 在 `updateStrategyControl()` 中新增对策略切换栏 4 个按钮（`[data-strategy]`）的 `classList.toggle('active', ...)` 同步，确保从 `chrome.storage.local` 异步加载 settings 后、重新打开阅读器或刷新页面时，第一级策略高亮与第二级控件完全一致。

### 改进

- **视觉视口（viewport）模式：双向区间约束，卡片高度更均匀**：
  - 引入最小填充下限 `minHeight = targetHeight * 0.72` 与上限 `maxHeight = targetHeight * 1.12`，消除卡片高度参差不齐的问题。
  - **按句补齐余量**：当当前卡片高度尚未达到 `minHeight`，且下一个普通段落整段加入会超出 `maxHeight` 时，按句末边界（`.!?。！？`）从该段落中切出前若干句补入当前卡片，直到高度接近 `targetHeight`（不超过 `maxHeight`），剩余句子开启下一张卡片。
  - **小尾巴向后合并**：若一段拆分后剩余的最后几句高度极小（`< targetHeight * 0.25`），优先继续吸纳后续段落的句子，避免产生只有两三行的超短残卡。

## [1.6.2] - 2026-12-09

### 改进

- **视觉视口（viewport）模式：真实离屏 DOM 测量替代字符估算**：
  - 重写 `buildChunksViewport()`：在 Shadow DOM 内创建临时离屏测量容器（`position: fixed; left: -9999px; visibility: hidden`），应用与正式 `.card` 完全一致的 `width: 720px`、`padding: 36px 44px`、`font-family`、`font-size`、`line-height: 1.85` 等样式，每次尝试加入节点时克隆进测量容器读取真实 `offsetHeight`，彻底消除字符估算误差。
  - 目标像素高度上限改为 `window.innerHeight * settings.viewportRatio`，45% 即为严格的屏幕高度 45%。

- **viewport 模式超长单段按句拆分**：
  - 当单个普通段落（非 `<pre>`/`<table>`/`<figure>` 原子块）的自身渲染高度超过 `targetHeight * 1.15` 时，按句末边界（`.!?。！？`）将其拆分为多个子块，确保超长论文段落不会撑爆视口高度上限。

- **viewport 模式标题前瞻预留空间**：
  - 保留 `hasOnlyHeading` 强制向后绑定（标题绝不单独成卡）；同时在准备放入新标题（H1–H4）到当前卡片末尾时，先探测"当前高度 + 标题高度 + 下一段首块高度"是否会超过 `targetHeight * 1.15`；若会超出，直接将标题推到下一张卡片开头，避免标题被硬塞进上一卡底部导致整卡超一屏。

- **恢复直观的 4 档视口比例标注**：
  - 4 档重新标定为 45% 舒适（默认） / 65% 饱满 / 85% 大屏 / 100% 满屏，真实像素测量下比例与视觉占屏高度完全一致。

## [1.6.1] - 2026-12-09

### 改进

- **默认分块策略确认**：保持默认策略为"固定词数（units）"（chunkSize: 500），viewport / semantic / cognitive 三种策略在设置面板中随时切换。

- **视觉视口（viewport）比例校准**：
  - 有效视口高度修正为 `window.innerHeight - 190`（扣除顶栏、底栏与卡片上下留白），单行有效字符容量收紧 0.72 倍（`charWidth = fontSize × 0.6 × 0.72`）以贴近真实折行高度。
  - 4 档视口比例重新标定为：30% 轻盈 / 45% 舒适（默认） / 65% 饱满 / 85% 满屏。

- **设置面板布局优化**：
  - "单块字数粒度"滑动条移至"分块策略"策略控件正下方，与另外三种策略的子参数控件位置保持一致。
  - "正文字号大小"行与"分块策略"行之间添加浅色水平分割线（`.pop-divider`），清晰分隔"字体外观"与"分块策略"区域。
  - `applyI18n()` 中 popRows 索引已适配新布局顺序（策略标签 → 策略控件 → 字数粒度）。

### 修复

- **标题单独成块（Heading Forward-Glue）**：
  - 修改全部 4 种分块策略的 `buildChunks*()` 函数：当标题（H1–H4）进入某张卡片且当前卡片仅包含标题、尚无正文或原子块时，设置 `hasOnlyHeading = true` 标志；只要该标志为 `true`，无论下一个节点是什么（普通段落或原子块），强制将其合入当前同一张卡片中（若下一个普通段落超长，至少将拆分出的第一块合并进当前标题卡），彻底消除孤立标题卡片。

- **上下流式模式无法滚动聚焦到最后一块**：
  - 流式阅读容器 `padding-bottom` 从 `120px` 改为 `45vh`，确保最后一块（即使高度较短）也能顺利向上滚动到屏幕中央阅读区。
  - 流式滚动事件监听器新增触底兜底检测：当 `scrollTop + clientHeight >= scrollHeight - 24` 时，直接将当前聚焦卡片切换为最后一块（`chunks.length - 1`），并同步更新顶部进度条至 100% 与本地进度存储。

## [1.6.0] - 2026-12-09

### 新增

- **4 种可切换的分块策略模式**：
  - **固定词数（units）**：沿用多语言阅读单元计数（CJK 1 字 = 1 单元，拉丁/数字词块 1 词 = 1 单元），按 `chunkSize`（150 – 1500）切分。
  - **视觉视口（viewport）**：根据当前阅读区可用宽度（默认 680px）、`settings.fontSize` 与行高 1.75 估算每个节点的视觉渲染像素高度，按视口可用高度比例档位（40% 轻盈 / 65% 舒适 / 85% 饱满 / 100% 满屏）动态装填卡片，实现"一屏刚好读完"。
  - **语义微观点（semantic）**：提取相邻段落的关键词集合（过滤停用词，支持中英文分词），计算 Jaccard 相似度；同时检测语义转换信号（新标题、列表/引用结束、段首转折/总结词）。提供 3 档灵敏度（fine 细粒度 / balanced 标准 / broad 宏观），保证每张卡片聚焦一个完整微观点。
  - **认知负荷（cognitive）**：为每个块计算加权脑力负载 `cognitiveScore = readingUnits × weightMultiplier`（普通段落 1.0 / 列表与引用 1.3 / 高信息密度段落 1.45 / 代码块与表格 2.0）。提供 3 档脑力节奏（light 轻松 300 / balanced 均衡 520 / deep 深度 800），遇到高负荷代码块或公式表时自动减少同卡文字量。

- **设置面板策略切换 UI**：
  - 在「外观与朗读设置」面板中新增「分块策略」4 选项切换控件（固定词数 / 视觉视口 / 语义观点 / 认知负荷）。
  - 下方粒度调节控件根据当前所选策略动态切换：固定词数显示 150–1500 滑块；视觉视口显示 4 档胶囊按钮；语义观点显示 3 档胶囊按钮；认知负荷显示 3 档胶囊按钮。
  - 切换策略或档位后立即实时重新分块并刷新当前阅读视图，保持当前阅读位置百分比不丢失。

- **完整三语文案**：
  - 新增 `chunkStrategyLabel`、`strategyUnits/Viewport/Semantic/Cognitive`、`viewportRatioLabel`、`viewportLight/Comfort/Full/Max`、`semanticGranularityLabel`、`semanticFine/Balanced/Broad`、`cognitiveLoadLabel`、`cognitiveLight/Balanced/Deep` 等翻译键，覆盖 zh_CN / en / fr 三语。

### 修复

- **PDF 双栏 Item-level First 彻底修复**：
  - 彻底重写 `parsePageContent()` 处理流水线：过滤页眉、页脚与旋转水印后，直接对原始 items（单个文本片段，尚未聚成行）按 Y 粗略分层（Y-band，gap > 30px 视为新层）；
  - 在每层内根据 item 水平分布检测是否属于双栏区域（左右簇 X 间距 > 页面宽度 15%）；
  - 双栏层内先根据 `itemCenterX = item.x + item.width / 2` 与页面内容区水平中线 `midX` 比较，将原始 items 严格分为 `leftItems` 和 `rightItems`；
  - 然后在 `leftItems` 内部独立执行"按 Y 降序聚类成行 → 判断标题/段落合并"，全部输出后再在 `rightItems` 内部独立执行相同流程；
  - 非双栏层按正常单栏流程处理。彻底消除左栏末行与右栏首行被聚成同一行的问题。

### 改进

- **设置面板 popRows 索引更新**：`applyI18n()` 中所有设置行引用索引已适配新增的策略行（popRows[5] = 策略标签、popRows[6] = 策略控件），语言切换时同步刷新策略胶囊按钮文案。

## [1.5.3] - 2026-12-09

### 新增

- **多语言"阅读单元（Reading Units）"统一计量**：
  - 新增 `countReadingUnits(text)` 函数：CJK 字符（汉字、假名、韩文）每字记 1 单元，剩余非空白词块每词记 1 单元。中文 500 字与英文/法文 500 词拥有完全一致的视觉长度和阅读时长。
  - 更新三语界面单位文案：英文 `500 words`、中文 `500 字/词`、法文 `500 mots`。

- **原子块保护（Atomic Block Protection）**：
  - 新增 `isAtomicBlock(node)` 检测：`<pre>`、`<table>`、`<figure>`、公式容器（`.katex-display`、`mjx-container`）及包含这些元素的块级容器视为不可拆分的原子块。
  - 绝对禁止对原子块进行按句切分，防止代码块中的 `.` 或表格数据被句号拆碎。
  - 容量溢出前瞻（Lookahead）：若当前卡片加入下一个原子块后超过 `targetUnits * 1.35`，立即结束当前卡片，让原子块完整作为下一张卡片的第一个元素。

- **防孤儿尾标题规则（No Orphan Trailing Headings）**：
  - 若标题准备放入当前卡片末尾，且放入后剩余空间不足以容纳紧随其后的下一个正文块，则将标题推迟到下一张卡片的开头，避免标题孤零零挂在卡片最底部。

### 修复

- **PDF 双栏左右栏混拼**：
  - 彻底重写双栏区段排序逻辑：在同一双栏区段内，先根据文本项中心点 `centerX = item.x + item.width / 2` 与页面有效内容区中线 `midX` 比较，将其严格划分为 `leftItems` 和 `rightItems` 两个桶。
  - 先对 `leftItems` 单独执行"按 Y 降序聚类成行 → 合并段落"，全部输出完成后，再对 `rightItems` 单独执行相同流程，彻底解决左右两栏同一高度文字交叉串行的问题。
  - 合并相邻的左/右区段为统一的 `dual` 区段后再处理，确保混合布局（如"上半部分双栏 + 中间全宽 Figure + 下半部分双栏"）中每个双栏区域都被正确处理。

### 改进

- **超长纯文本段落按句切分阈值调整**：
  - 仅当普通文本段落（非原子块、非标题）自身超过 `targetUnits * 1.4` 时才按自然句末边界拆分，保证纯长文阅读轻盈且不破坏代码或报表。

## [1.5.2] - 2026-12-09

### 修复

- **PDF 解析：英文单词粘连**：
  - 在同一行内拼接 `textContent.items` 时，根据前后 item 的水平间距 `gap` 判断：只要 `gap > fontSize * 0.15`（或前一项不以空白/连字符结尾且后一项不以标点开头），插入空格，彻底消除 `Verifyruns`、`toRewriteasfailure` 等粘连现象。

- **PDF 解析：双栏论文左右穿插**：
  - 采用基于 Y 轴分区的 Zone-based 双栏检测：将每页有效文本项按 Y 坐标聚类成水平行后，自上而下划分为连续的布局区段（Zones）。双栏区段内先完整输出左栏再输出右栏；遇到横跨页面中线的行则归入单栏区段独立输出。支持"上半部分双栏 + 中间全宽 Figure + 下半部分双栏"的混合布局。
  - 自动过滤旋转文字（竖排 arXiv 水印）和页眉页脚。

- **PDF 解析：巨型段落**：
  - 更敏锐的段落切分：垂直间距 `deltaY > avgLineHeight * 1.35`、行首缩进 `> fontSize * 1.2`、上一行以句末标点结束且右侧未排满（行宽 `< colWidth * 0.82`）、章节小标题识别，任一条件满足即断开为新段落。

### 改进

- **超长段落按句二次切分**：
  - `buildChunks()` 遇到单个超长 `<p>` 节点（字符数超过 `targetSize * 1.35`）时，按句子边界（英文 `.!?` / 中文 `。！？`）自动拆分成多个接近 `targetSize` 的虚拟子段落卡片，确保每一块的阅读体积始终轻盈可控。

- **智能鼠标滚轮切换块**：
  - 沉浸模式 + 单块卡片下，鼠标滚轮可切换上一块/下一块。
  - 450ms 冷却锁 + 最小滚动阈值 25，防止触控板惯性连跳。
  - 卡片外部区域滚动直接切换；卡片内部区域支持边界穿透（滚到顶部/底部边界时自动切换）。
  - 不干扰设置弹窗和图片灯箱内的滚动。

## [1.5.1] - 2026-12-09

### 修复

- **PDF 模式初始化崩溃**：
  - 将 PDF 解析出的结构化段落转换为真实 DOM 节点（`<h2>` / `<p>`）再传给 `buildChunks()`，确保 `getNodeReadingWeight()`、`renderChunk()`、TTS 朗读和 Markdown 导出拿到的都是标准 DOM 节点。
  - 为 `getNodeReadingWeight(node)` 增加类型安全防御：兼容读取 `(node?.innerText ?? node?.textContent ?? node?.text ?? '').trim()`，绝不因 `innerText` 为 `undefined` 而崩溃。

- **退出阅读器崩溃**：
  - 修复 `clearInPlaceMarks()` 中 `node.removeAttribute is not a function` 错误：先判断 `if (node && typeof node.removeAttribute === 'function')` 再调用。
  - 将 `cleanup()` 函数改为 `try...finally` 结构：Shadow DOM 容器移除和恢复页面滚动放在 `finally` 块中，确保无论内部状态是否异常，点击「退出 (ESC)」或按 ESC 键永远能 100% 关闭阅读器。

- **PDF 模式 UI 问题**：
  - 增加 PDF 页面检测的后备逻辑：即使 `window.__ChunkReaderPDFParser` 未注入，也能通过 `document.contentType`、`embed` 元素、URL 路径等检测 PDF 页面。
  - 增加 PDF 解析器可用性检查：如果 `window.__ChunkReaderPDFParser.parsePdfBuffer` 不存在，抛出明确错误而非静默失败。

## [1.5.0] - 2026-12-09

### 新增

- **PDF 文档与 arXiv 学术论文分块阅读支持**：
  - 引入本地轻量 pdf.js 运行时（pdfjs-dist 3.11.174），所有脚本随扩展本地打包，无远程 CDN 依赖。
  - 自动识别在线 PDF 页面（包括 arXiv 论文 URL 如 `arxiv.org/pdf/XXXX.XXXXX`），点击扩展图标或快捷键即可直接进入沉浸阅读。
  - **双栏论文智能重组**：自动检测学术论文的双栏布局（左右两簇 X 坐标），按先左栏后右栏的阅读顺序重排文本，解决 PDF 提取时左右串行问题。
  - **智能段落合并**：根据行间距与行首缩进判断段落边界，将同一段落内的多行文本平滑拼接；自动修复行尾连字符断词（如 `algo-\nrithm` → `algorithm`）。
  - **章节标题识别**：自动识别 Abstract、Introduction、Related Work、References 等章节标题并标记为小标题块。
  - **解析进度反馈**：解析多页 PDF 时显示居中加载遮罩，实时报告「正在解析第 X / Y 页...」。
  - **PDF 模式 UI 适配**：顶栏显示 `[PDF]` 徽章，自动隐藏「原位聚焦」按钮（PDF 无原生 DOM 段落），仅保留「单块卡片」与「上下流式」切换。
  - **进度保存优化**：PDF 阅读进度以规范化 URL（去掉 `#page=` 等哈希后缀）为 Key，下次打开同一篇 PDF 自动恢复阅读进度。

- **本地 PDF 文件导入**：
  - 弹窗面板新增「打开本地 PDF 文件」按钮，支持直接导入本地 `.pdf` 文件进入沉浸阅读。
  - 当检测到当前标签页为 `file://` 协议的 PDF 且扩展未获得文件访问权限时，友好引导用户通过弹窗导入或在扩展设置中开启「允许访问文件网址」。

### 技术变更

- `manifest.json` 新增 `web_accessible_resources` 配置，允许页面注入脚本访问 `lib/pdf.worker.min.js`。
- `background.js` 更新注入逻辑：PDF 页面先注入 `lib/pdf.min.js` 和 `pdf-parser.js`，再注入 `reader.js`。
- 新增 `pdf-parser.js` 模块，暴露 `window.__ChunkReaderPDFParser` API。
- Release workflow 更新，打包时包含 `lib/` 目录下的 PDF 运行时文件。

## [1.4.1] - 2026-12-08

### 修复

- **法语界面设置面板文字溢出**：
  - 字体选项卡文案简化为法语标准排版术语：`Sans-serif` / `Sérif` / `Monospace`（替换过长的 `Sans empattement` / `Avec empattement` / `Chasse fixe`）。
  - 设置面板分段按钮（`#fontSwitch .pill-btn`）添加 `flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis;` 防溢出。
  - 滑块标题行（`.pop-label`）左右结构添加 Flexbox 防挤压：左侧标签 `flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`，右侧数值 `flex-shrink: 0; white-space: nowrap; margin-left: 8px; text-align: right;`。

## [Unreleased]

### 计划新增

- **v1.7.0**：可选下载的 Piper / Kokoro ONNX WASM 离线神经网络语音包，实现完全离线的高质量语音合成。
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
