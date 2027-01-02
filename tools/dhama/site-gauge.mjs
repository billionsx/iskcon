import { webkit } from "playwright"; import fs from "node:fs";
const out = process.argv[4]; fs.mkdirSync(out, { recursive: true });
const b = await webkit.launch(), all = {};
const U = ["iphone/", "iphone-18-pro/", "macbook-pro/", "airpods-pro/", "apple-watch-ultra-3/", "ipad-pro/", "ios/ios-26/", "apple-vision-pro/"];
await Promise.all([[390, 844], [820, 1180], [1440, 900]].map(async ([w, h]) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  for (const u of U) { const p = await c.newPage(); try {
    const r0 = await p.goto("https://www.apple.com/" + u, { waitUntil: "domcontentloaded", timeout: 45000 }); await p.waitForTimeout(2500);
    all[w + " " + u] = { code: r0.status(), at: p.url(), rows: await p.evaluate(() => { const m = {}; for (const e of document.querySelectorAll("main *, .main *, [role=main] *")) { const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(" ").replace(/\s+/g, " ").trim(); if (t.length < 2 || !e.getClientRects().length) continue; const s = getComputedStyle(e), k = [e.closest("h1,h2,h3,h4,p,figcaption,a,button,li")?.tagName ?? "-", s.fontSize + "/" + s.lineHeight, s.letterSpacing, s.fontWeight].join(" "), cls = ((e.closest("h1,h2,h3,h4,p") ?? e).className + "").match(/typography-[\w-]+/)?.[0] ?? ""; const o = (m[k] ??= { n: 0, cls, say: t.slice(0, 60) }); o.n++; } return m; }) };
    if (u === "iphone/" || u === "iphone-18-pro/") await p.screenshot({ path: `${out}/${w}-${u.replace(/\W/g, "")}.png` }); } catch (e) { all[w + " " + u] = { err: String(e).slice(0, 200) }; } await p.close(); }
}));
fs.writeFileSync(out + "/m.json", JSON.stringify(all)); fs.writeFileSync(out + "/found.json", "{}"); await b.close();
