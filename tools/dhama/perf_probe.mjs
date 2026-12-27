// Плавность mahabhava.com: телефонный экран, процессор замедлен, страница прокручивается целиком.
// Печатает долю медленных кадров и самые тяжёлые сцены. Запуск: node perf_probe.mjs [адрес]
import { chromium } from "playwright";
const url = process.argv[2] || "https://mahabhava.com/";
const b = await chromium.launch({ args: ["--enable-gpu-rasterization", "--ignore-gpu-blocklist"] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await c.newPage(); await p.goto(url, { waitUntil: "load" }); await p.waitForSelector(".mds-pin", { timeout: 60000 }); await p.waitForTimeout(3000);
const cdp = await c.newCDPSession(p); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 }); await cdp.send("Performance.enable");
const met = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
const m0 = await met();
const r = await p.evaluate(async () => {
  const el = document.querySelector(".mds"); const pins = [...el.querySelectorAll("[data-p]")].map((n) => { const q = n.getBoundingClientRect(); return { top: q.top + el.scrollTop, end: q.bottom + el.scrollTop, name: n.className }; });
  const by = {}; const all = []; let last = 0, y = 0; const end = el.scrollHeight - el.clientHeight;
  await new Promise((done) => { const f = (t) => { if (last) { const d = t - last; all.push(d); const mid = y + 400; const s = pins.find((x) => mid >= x.top && mid < x.end); const k = s ? s.name : "поток"; (by[k] ??= []).push(d); } last = t; y += 60; el.scrollTop = y; if (y < end) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  const st = (a) => { const s = [...a].sort((x, z) => x - z); return { n: a.length, avg: +(a.reduce((x, z) => x + z, 0) / a.length).toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), slow: +(100 * a.filter((x) => x > 34).length / a.length).toFixed(0) }; };
  return { nodes: document.querySelectorAll("*").length, height: end, all: st(all), by: Object.entries(by).map(([k, v]) => ({ k, ...st(v) })).sort((x, z) => z.avg - x.avg) };
});
const m1 = await met(); const d = (k) => +(m1[k] - m0[k]).toFixed(2);
console.log(JSON.stringify({ nodes: r.nodes, height: r.height, all: r.all, script: d("ScriptDuration"), style: d("RecalcStyleDuration"), layout: d("LayoutDuration"), task: d("TaskDuration") }));
for (const x of r.by) console.log(String(x.avg).padStart(6), String(x.p95).padStart(6), String(x.slow).padStart(4) + "%", String(x.n).padStart(5), x.k);
await b.close();
