# 验证

时间均为上海时间（2026-12-17）。

## 自动测试
- 核心单测 `node tests/core.test.js`：14/14 通过（对话原始设定查出 2 处冲突、编号全部保留、取号规则、坏镜头四类问题、复用矩阵、Fountain 场景头、CSV、无个人信息）
- 本地 UI 测试 `tests/ui.mjs`（Playwright + axe）：17/17 通过
- 线上 UI 测试（同一脚本跑 https://wulinjun007.github.io/chat-02-fog-harbor-bookshop/ ，15:21）：17/17 通过
- 含 axe WCAG A/AA 0 违规、390px 宽无横向溢出、无脚本报错

## Top 3 试跑
- Kitsu：实测受限（本机无 Docker），命令待核验
- t1 OpenTimelineIO 0.18.1：ok=true（5 个片段、15.0 秒、metadata 读回完整）
- t2 screenplain：ok=true（FDX 3 个场景标题，HTML 命中场景名）

## 线上 curl HEAD（15:21）
| 路径 | 状态 |
|---|---|
| / | 200 |
| report.md | 200 |
| app.js | 200 |
| lib/core.js | 200 |
| data/seed.js | 200 |
| assets/img-data.js | 200 |
| media/branches.svg | 200 |
| media/repos/01.svg | 200 |
| .nojekyll | 200 |

## 其它
- Pages 只从 gh-pages 分支提供，未使用 Actions；gh-pages 根目录有 .nojekyll
- 首次提交 726b818（main 与 gh-pages 相同）；本次提交补充本节
