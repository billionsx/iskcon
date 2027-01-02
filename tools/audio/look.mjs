import { webkit } from "playwright"; import fs from "node:fs";
const size = process.argv[2], S = { iphone: [390, 745, 2, true], small: [390, 664, 2, true], ipad: [820, 1180, 1.5, true], mac: [1440, 900, 1, false] }[size], out = "out"; fs.mkdirSync(out, { recursive: true });
const plan = JSON.parse(fs.readFileSync("plan.json", "utf8")), log = [], say = (...a) => { log.push(a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" ")); fs.writeFileSync(`${out}/${size}.txt`, log.join("\n")); };
const b = await webkit.launch(), cx = await b.newContext({ viewport: { width: S[0], height: S[1] }, deviceScaleFactor: S[2], isMobile: S[3], hasTouch: S[3], ignoreHTTPSErrors: true, locale: "ru-RU" }), H = "https://localhost:8787", L = "https://mahabhava.com";
await cx.route(/\/(media|api)\//, async (r) => { try { await r.fulfill({ response: await r.fetch({ url: r.request().url().replace(H, L) }) }); } catch { await r.abort(); } });
const p = await cx.newPage(); p.on("console", (m) => m.type() === "error" && say("console", m.text().slice(0, 200))); p.on("pageerror", (e) => say("ОШИБКА", String(e.stack || e).slice(0, 400)));
const shot = async (n, full) => { await p.screenshot({ path: `${out}/${size}-${n}.jpg`, type: "jpeg", quality: 72, fullPage: !!full }); const o = await p.evaluate(() => [document.documentElement.scrollWidth - innerWidth, [...document.querySelectorAll("#au-main *")].filter((x) => { const r = x.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !x.closest(".au-shelf,.au-locks,.au-jump"); }).slice(0, 3).map((x) => x.className || x.tagName)]); say("снимок", n, o); };
for (const st of plan) { if (st.only && !st.only.split(",").includes(size)) continue; try {
  if (st.go) { await p.goto(H + st.go, { waitUntil: "load" }); await p.waitForTimeout(900); }
  if (st.click) { const t = p.locator(st.click).filter({ visible: true }).nth(st.n || 0); await t.scrollIntoViewIfNeeded(); S[3] ? await t.tap() : await t.click(); await p.waitForTimeout(st.wait ?? 700); }
  if (st.type) { await p.fill(st.type[0], st.type[1]); await p.waitForTimeout(900); }
  if (st.back) { await p.goBack(); await p.waitForTimeout(700); }
  if (st.scroll !== undefined) { await p.evaluate((y) => scrollTo(0, y), st.scroll); await p.waitForTimeout(700); }
  if (st.run) say(st.name || "проверка", await p.evaluate(st.run));
  if (st.shot) await shot(st.shot, st.full);
} catch (e) { say("НЕ ВЫШЛО", JSON.stringify(st), String(e).slice(0, 260)); } }
await b.close();
