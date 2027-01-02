// Образцы для раздела записей: живые страницы music.apple.com и podcasts.apple.com на трёх экранах. Снимок и мерки видимых слов, кнопок и обложек. На сайт не идёт.
import { webkit, devices } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
const OUT = process.argv[2], PAGES = JSON.parse(process.env.PAGES), only = process.argv[3];
mkdirSync(OUT, { recursive: true });
const SIZES = { iphone: { ...devices["iPhone 15"], viewport: { width: 390, height: 844 } }, ipad: { ...devices["iPad (gen 7)"], viewport: { width: 820, height: 1180 } }, mac: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 } };
const grab = () => {
  const out = [], seen = new Set(), all = (r) => [...r.querySelectorAll("*")].flatMap((e) => [e, ...(e.shadowRoot ? all(e.shadowRoot) : [])]);
  for (const e of all(document)) {
    const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > 3200) continue;
    const s = getComputedStyle(e); if (s.visibility === "hidden" || +s.opacity === 0) continue;
    const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data.trim()).join(" ").trim(), tag = e.tagName.toLowerCase();
    const box = s.borderRadius !== "0px" || /blur/.test(s.backdropFilter || s.webkitBackdropFilter || "") || (s.borderTopWidth !== "0px" && s.borderTopStyle !== "none");
    if (!own && !/^(img|svg|button|input|amp-lcd|amp-playback-controls-play|picture)$/.test(tag) && !box) continue;
    const row = { t: tag, c: (e.getAttribute("class") || "").slice(0, 90), id: e.getAttribute("data-testid") || undefined, x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) };
    if (own) Object.assign(row, { s: own.slice(0, 60), f: `${s.fontSize}/${s.lineHeight} ${s.fontWeight} ${s.letterSpacing}`, col: s.color });
    if (s.borderRadius !== "0px") row.r = s.borderRadius; if (s.backgroundColor !== "rgba(0, 0, 0, 0)") row.bg = s.backgroundColor;
    if (s.boxShadow !== "none") row.sh = s.boxShadow.slice(0, 120); const bf = s.backdropFilter || s.webkitBackdropFilter; if (bf && bf !== "none") row.bf = bf; if (s.borderTopWidth !== "0px" && s.borderTopStyle !== "none") row.bt = s.borderTopWidth + " " + s.borderTopColor;
    const k = JSON.stringify(row); if (!seen.has(k)) { seen.add(k); out.push(row); }
  }
  return out;
};
const b = await webkit.launch();
for (const [size, opt] of Object.entries(SIZES)) {
  if (only && only !== size) continue;
  const ctx = await b.newContext({ ...opt, colorScheme: "dark", locale: "en-US" }), p = await ctx.newPage();
  for (const [name, url, ...acts] of PAGES) {
    try {
      await p.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 }); await p.waitForTimeout(6000);
      const save = async (n) => { await p.screenshot({ path: `${OUT}/${size}-${n}.png` }).catch(() => {}); writeFileSync(`${OUT}/${size}-${n}.json`, JSON.stringify({ url: p.url(), rows: await p.evaluate(grab) })); };
      await save(name); await p.screenshot({ path: `${OUT}/${size}-${name}-full.jpg`, fullPage: true, type: "jpeg", quality: 60, scale: "css" }).catch(() => {});
      for (const [an, how, sel] of acts) { try { const l = p.locator(sel).first(); if (how === "scroll") await p.mouse.wheel(0, +sel); else if (how === "hover") await l.hover({ timeout: 6000 }); else if (how === "fill") await l.fill("krishna", { timeout: 6000 }); else await l.click({ timeout: 6000 }); await p.waitForTimeout(4000); await save(`${name}-${an}`); } catch (e) { console.log("не вышло", size, name, an, String(e).slice(0, 160)); } }
      console.log(size, name, p.url());
    } catch (e) { console.log("ошибка", size, name, String(e).slice(0, 200)); }
  }
  await ctx.close();
}
await b.close();
