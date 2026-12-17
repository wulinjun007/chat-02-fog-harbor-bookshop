// UI 回归测试：node tests/ui.mjs <url> <outdir>
// 依赖：playwright（全局或本地均可）与 tests/vendor/axe.min.txt
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function loadPlaywright() {
  const roots = [
    process.env.NODE_MODULES_DIR,
    path.join(process.env.HOME || "", ".local/lib/node_modules"),
    "/usr/local/lib/node_modules",
    "/opt/homebrew/lib/node_modules",
  ].filter(Boolean);
  for (const r of roots) {
    try { return createRequire(path.join(r, "x.js"))("playwright"); } catch (e) {}
  }
  try { return createRequire(path.join(root, "x.js"))("playwright-core"); } catch (e) {}
  throw new Error("找不到 playwright，请设置 NODE_MODULES_DIR");
}
const { chromium } = loadPlaywright();
const axeSrc = fs.readFileSync(path.join(root, "tests/vendor/axe.min.txt"), "utf8");
const url = process.argv[2] || "http://127.0.0.1:8781/";
const out = process.argv[3] || path.join(root, "screenshots");
fs.mkdirSync(out, { recursive: true });

const b = await chromium.launch();
const res = [];
const t = (n, ok, info = "") => res.push({ name: n, ok: !!ok, info: String(info).slice(0, 180) });

const p = await b.newPage({ viewport: { width: 1360, height: 900 } });
const errs = [];
p.on("pageerror", e => errs.push(String(e)));
p.on("console", m => { if (m.type() === "error") errs.push(m.text()); });
p.on("dialog", d => d.accept());
await p.goto(url, { waitUntil: "networkidle", timeout: 45000 });
await p.evaluate(() => localStorage.clear());
await p.reload({ waitUntil: "networkidle" });
await p.waitForTimeout(1300);

// —— 视觉 / 信息结构 ——
t("导航：7 个章节锚点都存在", await p.evaluate(() => {
  const links = [...document.querySelectorAll(".nav a[href^='#']")];
  return links.length === 7 && links.every(a => document.getElementById(a.getAttribute("href").slice(1)));
}), await p.evaluate(() => document.querySelectorAll(".nav a").length + " links"));
const heroStats = await p.evaluate(() => [...document.querySelectorAll(".hero-stats .count")].map(e => e.textContent.trim()).join(","));
t("首屏数据：6,5,5,30,10,9", heroStats === "6,5,5,30,10,9", heroStats);
await p.locator(".desk-photo").scrollIntoViewIfNeeded();
await p.waitForFunction(() => [...document.querySelectorAll("img[data-img]")].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 8000 }).catch(() => {});
t("两张 AI 图已加载（hero 1200 / board 900）", await p.evaluate(() => {
  const imgs = [...document.querySelectorAll("img[data-img]")];
  return imgs.length === 2 && imgs.every(i => i.complete && i.naturalWidth > 0) && imgs.some(i => i.naturalWidth === 1200) && imgs.some(i => i.naturalWidth === 900);
}));
await p.evaluate(() => window.scrollTo(0, 0));
t("所有图片带 alt 属性", await p.evaluate(() => [...document.images].every(i => i.hasAttribute("alt"))));

// 世界地图
const pins = await p.evaluate(() => document.querySelectorAll(".map-pin").length);
await p.click('.map-pin[data-loc="L003"]');
await p.waitForTimeout(150);
const md = await p.textContent("#map-detail");
t("世界地图：5 个地点，点 L003 切换档案", pins === 5 && /旧港码头/.test(md) && /WSG-SND003/.test(md) && /3 部/.test(md), md.replace(/\s+/g, " ").slice(0, 90));
await p.click('.map-pin[data-loc="L001"]');

// 编号解剖
const idText = () => p.$$eval("#id-display .id-seg b", els => els.map(e => e.textContent.trim()).join("-"));
await p.click('.type-tab[data-type="SB"]');
const sbId = await idText();
const sbInfo = await p.textContent("#anatomy-info");
t("编号解剖：SB → WSG-SB001-03", sbId === "WSG-SB-001-03" && /SB001-03/.test(sbInfo) && /WSG-SND004/.test(sbInfo), sbId);
await p.click('.type-tab[data-type="A"]');
const aId = await idText();
t("编号解剖：A → WSG-A-C001-01", aId === "WSG-A-C001-01" && /归属/.test(await p.textContent("#id-display")), aId);

// 仓库调研
await p.evaluate(() => document.querySelectorAll(".reveal").forEach(e => e.classList.add("in")));
const repoInfo = await p.evaluate(() => ({
  rows: document.querySelectorAll(".repo-row").length,
  cats: document.querySelectorAll("#repo-cats .cat").length,
  spots: document.querySelectorAll(".repo-spotlight .spot").length,
  firstTotal: document.querySelector(".repo-row .rr-total")?.textContent.trim(),
}));
await p.click(".repo-row summary");
const firstBody = await p.textContent(".repo-row .rr-body");
t("仓库调研：20 行排行 + 5 分类 + Top3", repoInfo.rows === 20 && repoInfo.cats === 5 && repoInfo.spots === 3 && repoInfo.firstTotal === "85", JSON.stringify(repoInfo));
t("仓库行可展开，含可移植机制", /选角表/.test(firstBody) && /breakdown/i.test(firstBody));

// 风险筛选
await p.click('.filter-chip[data-risk="高"]');
const hiCount = await p.evaluate(() => [...document.querySelectorAll("#risk-grid .risk-card")].filter(c => !c.hidden).length);
await p.click('.filter-chip[data-risk="all"]');
const allCount = await p.evaluate(() => [...document.querySelectorAll("#risk-grid .risk-card")].filter(c => !c.hidden).length);
t("风险筛选：高 3 项 / 全部 20 项", hiCount === 3 && allCount === 20, hiCount + "/" + allCount);

// 设计基准
t("设计基准：6 个 GitHub 参考 + 页脚链接", await p.evaluate(() =>
  document.querySelectorAll(".dr-list li a").length === 6 &&
  !!document.querySelector('.footer a[href="DESIGN.md"]') &&
  !!document.querySelector('.footer a[href="report.md"]')));

// —— 场记台（保留原有 17 项行为）——
const st = await p.textContent("#ws-stats");
t("台账：2 处冲突", /2处冲突/.test(st), st.replace(/\s+/g, " ").slice(0, 70));
t("台账卡片 65 张（全部类型）", (await p.$$("#rg-list .card")).length === 65, (await p.$$("#rg-list .card")).length);
await p.fill("#rg-q", "钥匙");
t("搜索「钥匙」命中 SP022 与 SD002", await p.$eval("#rg-list", e => /SP022/.test(e.textContent) && /SD002/.test(e.textContent)));
await p.fill("#rg-q", "");
await p.click("#rg-list .card[data-id=L003]");
const det = await p.textContent("#rg-detail");
t("L003 反查：条目 SD006、镜头 SB002-01 分开列出", /被条目引用（6）/.test(det) && /SD006/.test(det) && /出现在镜头（1）：WSG-SB002-01/.test(det), det.slice(0, 80));

await p.click("button[data-pane=p-ck]");
await p.selectOption("#ck-level", "错误");
const ck = await p.textContent("#ck-list");
t("冲突 = SP004 自愿 + C004 说法不一", /SP004/.test(ck) && /C004/.test(ck) && (await p.$$("#ck-list .iss")).length === 2);

// Tab 键盘可达性
await p.click("button[data-pane=p-rg]");
await p.focus("#tab-rg");
await p.keyboard.press("ArrowRight");
t("Tab 键盘方向键可切换（WAI-ARIA tabs）", await p.$eval("#tab-ck", e => e.getAttribute("aria-selected") === "true" && document.activeElement === e));

await p.click("button[data-pane=p-sb]");
await p.click("#sb-demo");
const sb = await p.textContent("#sb-out");
t("分镜校验：演员表外角色 + 不存在场景都被指出", /不在 WSG-SD003 的演员表/.test(sb) && /WSG-L009 不存在/.test(sb), sb.slice(0, 40));
t("分镜校验：码头用书店声音被提醒", /与场景默认声音/.test(sb));
await p.locator(".tool").scrollIntoViewIfNeeded();
await p.screenshot({ path: path.join(out, "03-tool-shots.png") });

await p.click("button[data-pane=p-mx]");
const hot = await p.$$eval("#mx td.hot", e => e.length);
t("复用矩阵有镜头数格子", hot >= 8, hot + " 格");
await p.click("button[data-pane=p-nx]");
await p.fill("#nx-name", "书店的猫");
t("新编号：下一个角色 WSG-C007", /WSG-C007/.test(await p.textContent("#nx-out")));
await p.click("#nx-add");
t("登记后台账多一条", /7<\/b>角色/.test(await p.innerHTML("#ws-stats")));
await p.selectOption("#nx-type", "A");
await p.selectOption("#nx-owner", "L003");
t("资产取号按归属：WSG-A-L003-01", /WSG-A-L003-01/.test(await p.textContent("#nx-out")));
await p.click("button[data-pane=p-ex]");
await p.selectOption("#ex-sd", "SD002");
const fo = await p.inputValue("#ex-out");
t("Fountain：SD002 含 EXT 与 INT 场景头", /EXT\. 旧港码头/.test(fo) && /INT\. 记忆之页书店/.test(fo));
const [d1] = await Promise.all([p.waitForEvent("download"), p.click("#ex-csv")]);
t("CSV 可下载", /\.csv$/.test(d1.suggestedFilename()), d1.suggestedFilename());

// 截图（桌面）
await p.evaluate(() => { localStorage.clear(); });
await p.reload({ waitUntil: "networkidle" });
await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
await p.waitForTimeout(1300);
await p.screenshot({ path: path.join(out, "01-hero.png") });
const shot = async (sel, file, wait = 450) => {
  await p.evaluate((s) => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); window.scrollTo({ top: r.top + window.scrollY - 76, behavior: "instant" }); }, sel);
  await p.waitForTimeout(wait);
  await p.screenshot({ path: path.join(out, file) });
};
await p.evaluate(() => document.querySelectorAll(".reveal").forEach(e => e.classList.add("in")));
await shot("#world .bento", "02-world.png", 1100);
await shot("#codex .sec-head", "04-codex.png");
await shot("#repos .sec-head", "05-repos.png", 900);
await shot("#tool .sec-head", "06-tool.png");
await shot("#method .sec-head", "07-method.png");
await shot("#scale .sec-head", "08-scale.png");
await shot("#craft .sec-head", "09-craft.png");

// axe（默认状态整页）
await p.evaluate(axeSrc);
const ax = await p.evaluate(async () => (await axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations.map(v => v.id + ":" + v.nodes.length + ":" + v.nodes.slice(0, 2).map(n => n.target.join(" ")).join(",")));
t("axe WCAG A/AA 无违规", ax.length === 0, ax.join(" | ").slice(0, 170));

// —— 减少动效 ——
const rm = await b.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
await rm.goto(url, { waitUntil: "networkidle" });
await rm.waitForTimeout(500);
const rmInfo = await rm.evaluate(() => {
  const r = document.querySelector(".sec-head.reveal");
  return { opacity: r ? getComputedStyle(r).opacity : "none", count: document.querySelector(".hero-stats .count")?.textContent.trim(), stat: document.querySelector(".fun-row .count")?.textContent.trim() };
});
t("减少动效：内容直接可见且计数为终值", rmInfo.opacity === "1" && rmInfo.count === "6" && rmInfo.stat === "30", JSON.stringify(rmInfo));
await rm.close();

// —— 390px 移动端 ——
const m = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 1 });
await m.goto(url, { waitUntil: "networkidle" });
await m.waitForTimeout(900);
const ov = await m.evaluate(() => document.documentElement.scrollWidth - innerWidth);
t("390px 宽无横向溢出", ov <= 1, "溢出 " + ov + "px");
await m.screenshot({ path: path.join(out, "10-mobile-hero.png") });
const mshot = async (sel, file, wait = 450) => {
  await m.evaluate((s) => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); window.scrollTo({ top: r.top + window.scrollY - 62, behavior: "instant" }); }, sel);
  await m.waitForTimeout(wait);
  await m.screenshot({ path: path.join(out, file) });
};
await m.evaluate(() => document.querySelectorAll(".reveal").forEach(e => e.classList.add("in")));
await mshot("#world .map-tile", "11-mobile-world.png");
await mshot(".tool", "12-mobile-tool.png");
await mshot(".repo-chart-tile", "13-mobile-repos.png");
await mshot(".risk-grid", "14-mobile-risks.png");
await m.close();

t("无脚本报错", errs.length === 0, errs.join(" | ").slice(0, 200));

await b.close();
const pass = res.filter(r => r.ok).length;
fs.writeFileSync(path.join(out, "ui_result.json"), JSON.stringify({ url, time: new Date().toISOString(), pass, total: res.length, res }, null, 1));
res.forEach(r => console.log((r.ok ? "PASS " : "FAIL ") + r.name + (r.info !== "" ? "  · " + r.info : "")));
console.log(pass + "/" + res.length);
process.exit(pass === res.length ? 0 : 1);
