// Наложение текста на mahabhava.com: iPhone, страница прокручивается, и на ходу проверяется, не стоят ли две надписи
// одна на другой и не уходит ли текст закреплённой сцены за край экрана. Слово владельца 28.12.2026:
// «При скроле сейчас текст накладывается один на другой и получается криво».
// Запуск: node text_probe.mjs адрес ширина высота часть частей. Снимки — в папку shots.
import { webkit } from "playwright"; import fs from "node:fs"; import { execSync } from "node:child_process";
const [url, W, H, part, parts] = [process.argv[2], ...process.argv.slice(3).map(Number)];
const b = await webkit.launch(); const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await c.newPage(); let at = 0;
await p.addInitScript((gl) => { const was = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { if (/webgl/.test(k)) { if (!gl) return null; const g = was.call(this, k, ...a); console.log("webgl " + (g ? "есть" : "нет") + " · " + (this.parentElement?.closest("section")?.className || "")); return g; } return was.call(this, k, ...a); }; }, process.env.GL !== "0"); p.on("crash", () => { console.log("СТРАНИЦА УПАЛА", W, H, "часть", part, "у", Math.round(at), mem()); process.exit(1); }); p.on("console", (m) => { if (/webgl|context|memory|shade/i.test(m.text())) console.log("КОНСОЛЬ", Math.round(at), m.text().slice(0, 160)); });
const mem = () => execSync("ps -eo rss,comm --sort=-rss | head -4").toString().replace(/\s+/g, " ");
// без чего страница перестаёт падать: 2d — холстов нет, img — снимков, vid — роликов, css — нового набора строк, look — самой проверки
const off = process.env.OFF || "";
if (off === "2d") await p.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
// cpu — холсты без видеопамяти; keep — холст не ужимается до точки; comp — без режимов наложения; draw — без drawImage
if (/^(cpu|keep|comp|draw)$/.test(off)) await p.addInitScript((off) => {
  const H = HTMLCanvasElement.prototype, G = CanvasRenderingContext2D.prototype;
  if (off === "cpu") { const was = H.getContext; H.getContext = function (k, a) { return was.call(this, k, k === "2d" ? { ...a, willReadFrequently: true } : a); }; }
  if (off === "keep") for (const k of ["width", "height"]) { const d = Object.getOwnPropertyDescriptor(H, k); Object.defineProperty(H, k, { ...d, set(v) { if (v === 1 && d.get.call(this) > 1) return; d.set.call(this, v); } }); }
  if (off === "comp") { const d = Object.getOwnPropertyDescriptor(G, "globalCompositeOperation"); Object.defineProperty(G, "globalCompositeOperation", { ...d, set() {} }); }
  if (off === "draw") G.drawImage = () => {};
}, off);
if (off === "img") await c.route(/\.(webp|jpe?g|png|avif)(\?|$)/, (r) => r.abort());
if (off === "vid") await c.route(/\.(mp4|mov|webm|m4v)(\?|$)/, (r) => r.abort());
await p.goto(url, { waitUntil: "load" }); await p.waitForSelector(".mds-pin", { timeout: 60000 }); await p.waitForTimeout(2500);
fs.mkdirSync("shots", { recursive: true });
if (off === "css") await p.addStyleTag({ content: "* { text-wrap: wrap !important; hyphens: manual !important; }" });
await p.evaluate(() => {
  const root = document.querySelector(".mds"); const nav = root.querySelector(".mds-nav");
  const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  let list = []; const collect = () => { list = [...root.querySelectorAll(".mds-main *")].filter((e) => own(e) && !e.closest("[aria-hidden=true],canvas,svg")); };
  const dim = (e) => { let o = 1; for (let n = e; n && n !== root; n = n.parentElement) { const s = getComputedStyle(n); if (s.visibility === "hidden" || s.display === "none") return 0; o *= Number(s.opacity); if (o < 0.12) return 0; } return o; };
  const place = (e) => { const s = e.closest(".mds-pin,section,.mds-look"); return (s?.className || "поток").toString().slice(0, 60); };
  const seen = new Set();
  window.__look = () => {
    const vh = root.clientHeight, vw = root.clientWidth; const boxes = []; const bad = [];
    for (const e of list) {
      const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw || !r.width) continue; if (!dim(e)) continue;
      for (const n of e.childNodes) { if (n.nodeType !== 3 || !n.textContent.trim()) continue; const g = document.createRange(); g.selectNodeContents(n); for (const q of g.getClientRects()) if (q.width > 6 && q.bottom > 0 && q.top < vh && q.right > 0 && q.left < vw) boxes.push({ e, l: q.left, r: q.right, t: q.top + q.height * 0.2, b: q.bottom - q.height * 0.2 }); }
      const st = e.closest(".mds-stage"); if (st) { const s = st.getBoundingClientRect(); if (Math.abs(s.top) < 2 && (r.bottom > s.bottom + 1 || r.top < 50)) { const id = "край|" + place(e) + e.textContent.slice(0, 20); if (!seen.has(id)) { seen.add(id); bad.push({ kind: r.top < 50 ? "за верхним краем" : "за нижним краем", at: place(e), a: e.textContent.trim().slice(0, 50), top: Math.round(r.top), bottom: Math.round(r.bottom) }); } } }
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const x = boxes[i], y = boxes[j]; if (x.e === y.e || x.e.contains(y.e) || y.e.contains(x.e)) continue;
      if (Math.min(x.r, y.r) - Math.max(x.l, y.l) < 8 || Math.min(x.b, y.b) - Math.max(x.t, y.t) < 3) continue;
      const id = place(x.e) + "|" + place(y.e) + "|" + x.e.tagName + y.e.tagName + "|" + (x.e.closest("[data-step]")?.dataset.step ?? "") + (y.e.closest("[data-step]")?.dataset.step ?? ""); if (seen.has(id)) continue; seen.add(id);
      bad.push({ kind: "наложение", at: place(x.e), on: place(y.e), a: x.e.textContent.trim().slice(0, 50), b: y.e.textContent.trim().slice(0, 50), oa: +dim(x.e).toFixed(2), ob: +dim(y.e).toFixed(2) });
    }
    return bad;
  };
  // набор: слово, разорванное посередине; точка или разделитель в начале строки; строка из одного короткого слова посреди текста
  window.__set = () => {
    const bad = []; const step = [...root.querySelectorAll(".mds-step")]; const was = step.map((e) => e.style.cssText); step.forEach((e) => { e.style.visibility = "visible"; });
    for (const e of root.querySelectorAll(".mds-main :is(blockquote, h2, h3, h4, p, figcaption, cite, small, b, .mds-src i)")) {
      if (e.closest("[aria-hidden=true]") || !e.getClientRects().length) continue; const chars = []; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n, box = null;
      while ((n = w.nextNode())) { let q = n.parentElement; while (q !== e && getComputedStyle(q).display === "inline") q = q.parentElement; if (q !== box) { box = q; chars.push([" ", null, 0]); } for (let i = 0; i < n.length; i++) { const c = n.data[i]; if (c === "\u2060") continue; const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const r = g.getClientRects()[0]; chars.push([c, r && r.width ? r.top + r.height / 2 : null, r ? r.right : 0]); } }
      const say = (kind, i) => bad.push({ kind, at: place(e), a: chars.slice(Math.max(0, i - 24), i + 24).map((x) => x[0]).join("") }); let prev = null;
      for (let i = 0; i < chars.length; i++) { const [c, y] = chars[i]; if (y === null || /\s/.test(c)) { prev = null; continue; } if (prev && y - prev[1] > 8 && !/[-—–]/.test(prev[0])) { say("разрыв внутри слова", i); break; } prev = chars[i]; }
      if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display === "block") bad.push({ kind: "шире своего места", at: place(e), a: e.textContent.slice(0, 60) });
    }
    step.forEach((e, i) => { e.style.cssText = was[i]; }); return bad;
  };
  // едем, как палец: по нескольку пикселей на кадр, взгляд — каждый третий кадр
  window.__still = false; window.__run = (from, to, px) => new Promise((done) => { collect(); let y = from, k = 0; const f = () => { y += px; root.scrollTop = y; if (++k % 3 === 0 && !window.__still) { const bad = window.__look(); if (bad.length) return done({ y, bad }); } if (y < to) requestAnimationFrame(f); else done({ y, bad: [] }); }; root.scrollTop = from; setTimeout(() => requestAnimationFrame(f), 250); });
});
if (off === "look") await p.evaluate(() => { window.__still = true; });
const end = await p.evaluate(() => { const r = document.querySelector(".mds"); return r.scrollHeight - r.clientHeight; });
if (part === 0) for (const x of await p.evaluate(() => window.__set())) console.log("НАБОР", JSON.stringify(x));
let told = 0; const t0 = Date.now(); let y = (end * part) / parts, n = 0; const stop = (end * (part + 1)) / parts;
while (y < stop && Date.now() - t0 < 200000) {
  at = y; if (Date.now() - told > 5000) { told = Date.now(); console.log("ПАМЯТЬ", Math.round(y), mem()); }
  const r = await p.evaluate(([a, z]) => window.__run(a, z, 34), [y, Math.min(stop, y + 1500)]); y = r.y;
  if (r.bad.length) { for (const x of r.bad) console.log("НАЙДЕНО", Math.round(y), JSON.stringify(x)); if (n < 24) await p.screenshot({ path: `shots/${W}x${H}-${part}-${String(n++).padStart(2, "0")}-${Math.round(y)}.png` }).catch(() => {}); }
}
console.log("ПРОЙДЕНО", W, H, "часть", part, "до", Math.round(y), "из", Math.round(stop), "за", Math.round((Date.now() - t0) / 1000), "с");
await b.close();
