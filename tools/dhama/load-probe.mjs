// Замер холодной загрузки живой страницы: когда виден первый экран, когда появилось меню, когда страница прокручивается, и что шло по сети.
import { chromium, webkit } from "playwright";
import fs from "node:fs";
const [url, engine = "chromium", size = "1440x900", net = ""] = process.argv.slice(2), [w, h] = size.split("x").map(Number);
const b = await (engine === "webkit" ? webkit : chromium).launch(), c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, serviceWorkers: process.env.SW ? "allow" : "block" }); if (process.env.SW) { const q = await c.newPage(); await q.goto(url, { waitUntil: "load" }); await q.waitForTimeout(9000); await q.close(); } const p = await c.newPage(); let navs = 0; p.on("framenavigated", (f) => { if (f === p.mainFrame()) navs++; });
if (net && engine === "chromium") { const s = await c.newCDPSession(p), [down, up, lat] = net.split("/").map(Number); await s.send("Network.enable"); await s.send("Network.emulateNetworkConditions", { offline: false, downloadThroughput: down * 125000, uploadThroughput: up * 125000, latency: lat }); }
const reqs = new Map(), t0 = Date.now(), rows = [];
p.on("request", (r) => reqs.set(r, Date.now() - t0));
p.on("requestfinished", async (r) => { const z = await r.sizes().catch(() => null); rows.push([reqs.get(r), Date.now() - t0, z?.responseBodySize ?? 0, r.resourceType(), r.url().replace(/^https:\/\/[^/]+/, "").slice(0, 110)]); });
p.on("requestfailed", (r) => rows.push([reqs.get(r), Date.now() - t0, -1, "FAILED " + (r.failure()?.errorText ?? ""), r.url().slice(0, 110)]));
p.on("console", (m) => { if (m.type() === "error") rows.push([Date.now() - t0, Date.now() - t0, 0, "console", m.text().slice(0, 160)]); });
await p.addInitScript(() => {
  const t = {}, mark = (k) => { if (!(k in t)) t[k] = Math.round(performance.now()); }; window.__t = t;
  const look = () => {
    if (document.getElementById("first")) mark("первый экран в странице");
    if (document.querySelector(".gn")) mark("меню в странице");
    const gn = document.querySelector(".gn"); if (gn && gn.getBoundingClientRect().height > 0 && getComputedStyle(gn).visibility !== "hidden" && +getComputedStyle(gn).opacity > 0.5) mark("меню видно");
    const s = document.querySelector(".mds:not(#first)"); if (s) mark("живая страница"); if (s && s.scrollHeight > innerHeight * 1.5) mark("есть что прокручивать");
    if (document.querySelector("html.first") === null && t["первый экран в странице"]) mark("класс first снят");
    if (t["первый экран в странице"] && !document.getElementById("first")) mark("первый экран убран");
    if (document.querySelector("#root > *")) mark("приложение встало");
  };
  new MutationObserver(look).observe(document, { subtree: true, childList: true, attributes: true }); setInterval(look, 50);
  new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.duration > 200) (t.long ??= []).push([Math.round(e.startTime), Math.round(e.duration)]); })).observe({ entryTypes: ["longtask"] });
});
await p.goto(url, { waitUntil: "commit" });
let can = 0; for (let i = 0; i < 120 && !can; i++) { await p.waitForTimeout(250); can = await p.evaluate(() => { const s = document.querySelector(".mds:not(#first)"); if (!s) return 0; const a = s.scrollTop; s.scrollTop = a + 300; const ok = s.scrollTop > a; s.scrollTop = a; return ok ? Math.round(performance.now()) : 0; }).catch(() => 0); }
await p.waitForTimeout(3000);
const t = await p.evaluate(() => ({ ...window.__t, nav: (() => { const n = performance.getEntriesByType("navigation")[0]; return { ttfb: Math.round(n.responseStart), dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; })() }));
rows.sort((a, b) => a[0] - b[0]); const total = rows.reduce((a, r) => a + Math.max(0, r[2]), 0);
const out = [`${url} · ${engine} ${size} ${net || "сеть без ограничений"}`, JSON.stringify({ ...t, "прокрутка работает": can, "загрузок страницы": navs, "с начала, мс": Date.now() - t0 }), `запросов ${rows.length}, всего ${(total / 1e6).toFixed(2)} МБ`, ...rows.filter((r) => r[1] - r[0] > 400 || r[2] > 150000 || r[2] < 0 || r[3] === "console" || /\.(js|css)$/.test(r[4]) || /api|content/.test(r[4])).map((r) => `${String(r[0]).padStart(6)} → ${String(r[1]).padStart(6)} мс ${String(Math.round(r[2] / 1024)).padStart(6)} КБ ${r[3]} ${r[4]}`)];
fs.mkdirSync("out", { recursive: true }); fs.writeFileSync(`out/${process.env.SW ? "sw-" : ""}${engine}-${size}-${net.replace(/\//g, "_") || "full"}-${url.replace(/\W+/g, "_").slice(-20)}.txt`, out.join("\n") + "\n"); await p.screenshot({ path: `out/${engine}-${size}-${net.replace(/\//g, "_") || "full"}.jpg`, type: "jpeg", quality: 60 }); console.log(out.slice(0, 3).join("\n")); await b.close();
