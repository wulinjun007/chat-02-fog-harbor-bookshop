# 雾山书港 WSG · 设计说明（V2）

> 把「山城、雾港、一家旧书店」的故事世界资料库，包装成一场 Apple Keynote 式的浏览体验：
> 深色画布 + 纸页章节交替，Bento 瓦片承载信息，数据全部直接标注，动效只做一件事——让视线顺着内容走。

## 1. 设计方向

| 维度 | 做法 |
|---|---|
| 气质 | 雾港的冷、旧书店的暖。深墨绿夜色 + 台灯琥珀 + 纸张米白，不做紫蓝渐变、不做发光球。 |
| 版式 | 12 栏 Bento 网格；28px 大圆角瓦片；超大标题（clamp 到 62px）；数字一律等宽字形（`tabular-nums`）。 |
| 节奏 | 深色（Hero / 世界）→ 纸色（编号）→ 深色（场记台 / 调研）→ 纸色（方法）→ 深色（规模）→ 纸色（验证）→ 深色页脚。 |
| 图像 | 2 张 AI 氛围图直接展示（首图全幅、分镜稿配场记台），角标统一「AI 生成」。其余视觉由手写 SVG 与数据图承担：世界地图、编号解剖、胶片分镜带、仓库堆叠条形图、三分支流程图。 |
| 识别度 | 每种编号类型固定颜色（W 琥珀 / C 青 / L 蓝 / SND 紫 / A 草绿 / SP 锈橙 / SD 玫瑰 / SB 沙金），在芯片、卡片、矩阵、分镜带里复用同一套色。 |

## 2. 颜色 Token

深色主题（默认）：

- 背景 `#080e0d` / 次级背景 `#0a1211`；卡片 `#101a18` / `#14211e` / `#1a2a26`
- 正文 `#edf2ee`、次级 `#c9d5d0`、弱化 `#93a59f`
- 强调琥珀 `#f2b45a`、亮琥珀 `#f6c97f`、深琥珀 `#c98a3a`
- 数据维度：适配 `#f2b45a`、协同 `#7cc4b2`、追踪 `#8fb4d9`、维护 `#6d8a82`
- 语义色：冲突 `#ef8269`、提醒 `#f3c681`、通过 `#6cc5a3`

纸张主题（`.section-paper` 内覆盖同名 token）：

- 纸底 `#f3efe6`、卡片 `#fbf9f3`、次级卡片 `#f0ebdf`
- 墨色 `#16211f`、次级 `#2f3f3b`、弱化 `#5a6863`
- 链接 `#1d564a`、聚焦环 `#8a5208`
- 8 类芯片在纸面上切换为深色变体，保证 ≥ 4.5:1 对比度

## 3. 字体与字号

- 无衬线：`-apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif`
- 标题衬线（仅 Hero H1 与规则引文）：`"Songti SC", "Noto Serif SC", Georgia, serif` —— 给「旧书店」一点书卷气
- 等宽（编号、数据、代码）：`"SF Mono", ui-monospace, "JetBrains Mono", Menlo, monospace`
- 字号阶梯：Hero `clamp(46px, 7.4vw, 102px)`；章节标题 `clamp(32px, 4.7vw, 62px)`；小节 29px；正文 13–16px；标签 10.5–12px

## 4. 组件规范（参考 GitHub 高星设计系统）

- **按钮**：胶囊形，最小高度 44px（触控）；主按钮琥珀底深字，次按钮半透明描边；`active` 缩放到 0.975，`focus-visible` 2px 焦点环。
- **Tabs（场记台）**：`role=tablist/tab/tabpanel`、`aria-selected`、`aria-controls`；支持 ←/→/Home/End 键盘切换；只有当前 tab 进入 Tab 顺序（roving tabindex）。
- **Details / 折叠**：仓库排行用原生 `<details>`，零 JS 也可展开；`summary` 带 `aria-label`，焦点环内收。
- **筛选芯片**：`aria-pressed` 切换，筛选结果用 `aria-live` 文本播报数量。
- **地图热点**：SVG `<g role=button tabindex=0 aria-pressed>`，回车/空格触发；点击后详情区 `aria-live=polite` 更新；移动端自动平滑滚动到当前地点。
- **芯片**：8 类编号色彩 token 化，11px 等宽大写字距；不做彩色外发光。
- **卡片**：统一 1px 低对比描边 + 极轻内高光；悬停只上移 2–3px 或描边提亮，不放大阴影堆叠。
- **数据图**：不用图表库。仓库排行是 CSS 堆叠条形图（4 段比例 = 适配 40 / 协同 30 / 追踪 20 / 维护 10），每行带总分与可展开说明；分类概览给出均分与最高分；所有刻度都有直接文字标签。
- **布局**：间距以 4/8 为基准；桌面 12 栏，≤1080px 两栏，≤600px 单栏；SVG 地图在窄屏内横向滚动而不撑破页面。

## 5. 动效细节

| 场景 | 参数 |
|---|---|
| 缓出曲线 | `cubic-bezier(.22, 1, .36, 1)` |
| 滚动显现 `.reveal` | 20px 上移 + 透明度，800ms，阈值 8%，只触发一次 |
| Hero 图 | 14s 极慢缩放 1.075 → 1；文字分 4 段 80ms 错峰上浮 |
| 数字滚动 | 900ms easeOutCubic，进入视口前为 0 避免回跳 |
| 条形图生长 | `transform: scaleX(0 → 1)`，800–1000ms，4 段每段错开 45ms |
| 悬停 | 卡片上移 2–3px / 描边提亮，纯 `transform` + `border-color` |
| 顶栏 | 滚动 18px 后切换深色毛玻璃；顶部 2px 进度条 `scaleX` 随滚动更新 |
| 减少动效 | `prefers-reduced-motion: reduce` 下所有动画/过渡缩到 0.001ms、`.reveal` 直接可见、计数直接给终值 |

只动 `transform`、`opacity`、颜色；不监听 mousemove 做视差，不做滚动劫持、不做自动轮播。

## 6. 无障碍与性能

- 语义地标：`header/nav/main/section/footer`、每节 `aria-labelledby`、跳过链接。
- axe WCAG A/AA 0 违规（含所有深/浅主题组合）；焦点环、键盘 Tab、`aria-live`、图表替代文字（`aria-label`）。
- 两类动效偏好（reduced-motion / reduced-transparency）均有降级。
- 零运行时依赖：`styles.css` + `app.js` + `site.js`；图片从 base64 迁出为独立 JPG（共约 160KB），支持缓存，首图 `preload`，分镜稿 `loading=lazy`；其余视觉全部是内联/独立 SVG。
- 首屏只加载 `hero.jpg`；320–1440px 宽度下均无横向页面溢出。

## 7. 参考清单（2026-12-17 查询）

- **Apple Human Interface Guidelines** — 排版层次、克制动效、无障碍与减少动效、Liquid Glass 的透明度克制用法（这里仅用轻量 `backdrop-filter` 顶栏/标签卡，并留降级）
- **appleslides.com（Apple Bento Slides）** — 深色画布上陈列 Apple 发布会 Bento 幻灯片：大圆角、密集但有序的瓦片、超大字重、明亮强调色。本站的 Bento 网格、深色底 + 大圆角、章节式节奏都源于此
- GitHub 高星设计系统 / 组件库（star 数为查询当天）：
  - [shadcn-ui/ui](https://github.com/shadcn-ui/ui)（130.9k★）— 语义 token、可组合组件
  - [tailwindlabs/tailwindcss](https://github.com/tailwindlabs/tailwindcss)（99.2k★）— 间距与排版比例
  - [motiondivision/motion](https://github.com/motiondivision/motion)（36.8k★）— 缓出与 reduced-motion 实践
  - [radix-ui/primitives](https://github.com/radix-ui/primitives)（19.8k★）— Tabs / Details 的 ARIA 与键盘规范
  - [adobe/react-spectrum](https://github.com/adobe/react-spectrum)（16.1k★）— 自适应与对比度
  - [primer/react](https://github.com/primer/react)（4.0k★）— GitHub 自家设计规范与无障碍基线

## 8. 去 AI 味清单

- 不用紫色/蓝色发光渐变、不用 emoji、不用「✨ 智能」「🚀 一键」式文案、不用无意义漂浮光球。
- 不堆玻璃拟态：只有顶栏与 Hero 信息卡使用半透明模糊，其余是实色瓦片。
- 内容全部来自真实台账数据（seed.js、repos-ranked.json），没有占位图文。
- 手写 SVG 地图与流程图，视觉母题（雾、台灯琥珀、胶片分镜带、编号色）贯穿全站。
- 空态、错误态、加载态都有明确文案；数字、引用、冲突可追溯。
