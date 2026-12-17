# 雾山书港 WSG · 故事世界编号台账与场记台

线上：https://wulinjun007.github.io/chat-02-fog-harbor-bookshop/

山城、雾港、一家旧书店。每个人、每个地方、每种声音都有编号，换一部短剧也认得出是同一个世界。

## 站点结构（V2 视觉改版）

深色画布 + 纸页章节交替的 Apple Keynote / Bento Slides 式长页：

1. **01 世界** — 手写 SVG 互动世界地图（5 个地点）、W004 核心规则、6 角色、5 声音波形、故事漏斗
2. **02 编号** — 8 类编号解剖（可切换类型）、8 类元素概览、6 类已知问题、9 个已写分镜的胶片带
3. **03 场记台** — 编号台账 / 一致性检查 / 分镜校验 / 复用矩阵 / 新编号 / 导出（纯前端、localStorage），以及 K1–K9 规则看板
4. **04 调研** — 20 个全球开源项目的分类概览、4 维堆叠条形排行（可展开）、Top 3 实测、可移植机制、三分支流程图、完整数据表
5. **05 方法** — 专家 4 问、重写后的 5 条需求、第一性原理 7 问、年薪四档（推断）
6. **06 规模** — 100× 放大分析 8 项、20 项 HMI 风险（可按等级筛选）、20 个思维模型
7. **07 验证** — 5 轮去 AI 味记录、测试结果、线上 curl HEAD、设计基准

设计规范、色板、动效与参考清单见 [DESIGN.md](DESIGN.md)。

## 文件

- `index.html` — 页面结构
- `styles.css` — 设计 token、双主题（深色 / 纸色）、响应式与动效
- `app.js` — 场记台逻辑；`site.js` — 页面交互与可视化（导航、地图、编号解剖、仓库图、筛选、复制、计数）
- `data/seed.js` — 台账（世界设定、角色、场景、声音、资产、30 个故事提案、10 部短剧、分镜）。来源：用户 Grok 对话；标 `[补]` 的 SD002 镜头为本站补写
- `data/repos-ranked.json` — 20 个仓库调研原始数据；`data/repos.js` — 同一份数据加上 `cat` 分类字段，供页面渲染
- `lib/core.js` — 规则（K1–K9，浏览器与 Node 共用）
- `assets/hero.jpg`、`assets/board.jpg` — AI 生成氛围图（角标已标明「AI 生成」）
- `media/branches.svg` — 三分支流程图
- `report.md` — 内容报告；`iterations/ROUND_LOG.md` — 五轮修改记录；`trials/` — Top 3 试跑脚本
- `screenshots/` — 本地与线上 UI 测试截图及结果

## 本地运行与测试

```bash
# 本地静态服务
python3 -m http.server 8781

# 核心单测（14 项）
node tests/core.test.js

# UI 测试（29 项：含 axe WCAG A/AA、减少动效、390px 无溢出）
# 需要 playwright；axe-core 已放在 tests/vendor/axe.min.txt
node tests/ui.mjs http://127.0.0.1:8781/ screenshots

# 线上回归
node tests/ui.mjs https://wulinjun007.github.io/chat-02-fog-harbor-bookshop/ screenshots/live
```

## 部署

GitHub Pages 从 `gh-pages` 分支根目录提供（legacy build，未使用 Actions）；`.nojekyll` 已保留。`main` 与 `gh-pages` 保持同一内容。

## 授权

代码 MIT；故事内容（`data/seed.js` 中的文字）© guoc vxd007，保留所有权利，授权方式待定。`assets/hero.jpg`、`assets/board.jpg` 为 AI 生成。
