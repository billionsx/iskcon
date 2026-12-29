// Снимков в папке нет: они берутся с живого сайта.
// Мерка страниц личностей в настоящем Safari (раннер macOS): Georgia и SF на Linux нет, и строки там рвутся в других местах.
//   node persons-gauge.mjs <папка сайта> <ширина> <высота> <ru|en> <адрес страницы>   — снимки экран за экраном в out/shots и находки в out/*.txt
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import { webkit } from "playwright";
const [repo, view, tone, W, H, lang] = process.argv.slice(2), root = path.join(repo, view), slug = 'prabhupada', tag = `${view}-${tone}-${lang}-${W}`, w = +W, h = +H, T = { html: "text/html; charset=utf-8", json: "application/json", css: "text/css", js: "text/javascript", webp: "image/webp", svg: "image/svg+xml" };
const srv = http.createServer((q, r) => { const u = new URL(q.url, "http://x").pathname, m = /^\/(ru\/)?([a-z-]+)$/.exec(u), f = path.join(root, m && !u.includes(".") ? `persona/${m[2]}/${m[1] ? "ru" : "en"}.html` : u); if (u.startsWith('/media/') && fs.existsSync(path.join(repo, u))) { r.writeHead(200, { 'content-type': 'image/webp' }); fs.createReadStream(path.join(repo, u)).pipe(r); return; } if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { if (u.startsWith("/media/")) { r.writeHead(302, { location: "https://mahabhava.com" + u }); r.end(); return; } r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": T[f.split(".").pop()] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
const b = await webkit.launch(), c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 1200 ? 2 : 1, isMobile: w < 1200, hasTouch: w < 1200, reducedMotion: tone.endsWith('-still') ? 'reduce' : 'no-preference' }), p = await c.newPage(), bad = []; await p.addInitScript((t) => { try { localStorage.setItem('ol-theme', t); } catch {} }, tone.replace('-still', '')); p.on("pageerror", (e) => bad.push("ОШИБКА " + e.message));
await p.goto(`http://localhost:${srv.address().port}/${lang === "ru" ? "ru/" : ""}${slug}`); await p.waitForTimeout(1500);
bad.push(...await p.evaluate(() => {
  const out = [], G = parseFloat(getComputedStyle(document.querySelector("main .wrap")).paddingLeft), R = document.createRange();
  if (document.documentElement.scrollWidth > innerWidth) out.push(`страница шире экрана: ${document.documentElement.scrollWidth}`);
  for (const el of document.querySelectorAll("main :is(h1 span, .sp-aim, .sp-road p, dd, .sp-shelf b, .sp-aims span, h2, h3, p, .by cite, .by i, .by small, li b, figcaption, .who, .date)")) {
    if (el.closest(".row, .land") || !el.offsetWidth) continue; const L = []; const tw = document.createTreeWalker(el, 4);
    for (let n; (n = tw.nextNode());) for (let i = 0; i < n.length; i++) { const ch = n.data[i]; R.setStart(n, i); R.setEnd(n, i + 1); const a = R.getClientRects(), r = a[a.length - 1]; if (/[\s\u2060]/.test(ch) || !r || !r.width) { if (L.length) L[L.length - 1].t += /\s/.test(ch) ? " " : ""; continue; } const m = (r.top + r.bottom) / 2, q = L[L.length - 1]; if (!q || (m > q.m + r.height * .55 && r.left < q.r)) L.push({ t: ch, l: r.left, r: r.right, m }); else { q.t += ch; q.r = Math.max(q.r, r.right); } }
    const t = L.map((x) => x.t.trim()).join(" / "), wide = Math.max(...L.map((x) => x.r - x.l)), say = (k) => out.push(`${k} | ${el.closest("section").id} | ${t}`);
    if (L.some((x) => x.r > innerWidth - Math.min(G, 24) + 2 || x.l < Math.min(G, 24) - 2)) say("за полем"); if (L.length > 1) { const z = L[L.length - 1]; if ((z.r - z.l) < wide * .22) say("короткий хвост"); if (L.length > 2 && L.slice(0, -1).some((x) => x.r - x.l < wide * .5)) say("дыра в строке"); }
    L.forEach((x, i) => { const s = x.t.trim(); if (i && /^[)\]»”’.,;:!?…–—]/.test(s)) say("знак в начале строки"); if (i < L.length - 1 && /(^|\s)[«“(\[]*([А-Яа-яЁё]{1,2}|для|при|над|под|без|про|или|что|a|an|the|The|A)$/.test(s)) say("предлог в конце строки"); if (i < L.length - 1 && /[«“(\[]$/.test(s)) say("скобка в конце строки"); });
  }
  out.push("ведёт прокрутка: " + CSS.supports("animation-timeline: view()"));
  const f = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e).fontFamily.slice(0, 60) : ""; }; out.push("шрифты: " + f(".verse p") + " · " + f("h2")); return out;
}));
const tops = await p.evaluate(() => [...document.querySelectorAll('main > section')].map((e) => `${e.id} ${Math.round(e.getBoundingClientRect().top + scrollY)} ${e.offsetHeight}`)); 
fs.mkdirSync(`out/${tag}`, { recursive: true }); const tall = await p.evaluate(() => document.documentElement.scrollHeight); let n = 0;
for (let y = 0; y < tall; y += h * .86) { await p.evaluate(async (y) => { const a = scrollY; for (let i = 1; i <= 5; i++) { scrollTo(0, a + (y - a) * i / 5); await new Promise((r) => requestAnimationFrame(r)); } }, y); await p.waitForTimeout(650); await p.screenshot({ path: `out/${tag}/${String(n++).padStart(2, "0")}.jpg`, type: "jpeg", quality: 80 }); }

const go = async (y) => { await p.evaluate(async (y) => { const a = scrollY; for (let i = 1; i <= 6; i++) { scrollTo(0, a + (y - a) * i / 6); await new Promise((r) => requestAnimationFrame(r)); } }, y); await p.waitForTimeout(600); };
const topOf = (q) => p.evaluate((q) => document.querySelector(q).getBoundingClientRect().top + scrollY, q), snap = (f) => p.screenshot({ path: `out/${tag}/x-${f}.jpg`, type: 'jpeg', quality: 82 });
await go(await topOf('.lf') - 120); await p.waitForSelector('.lf-head'); await snap('life0'); await go(await p.evaluate(() => document.querySelectorAll('.sp-deck figure')[0].getBoundingClientRect().top + scrollY + 40)); await snap('deck0'); await go(await p.evaluate(() => scrollY) + h * 1.34); await snap('deck1'); await go(await p.evaluate(() => scrollY) + h * 1.34); await snap('deck2');
await p.evaluate(() => { const r = document.querySelector('.lf-wave input'); r.value = 1966; r.dispatchEvent(new Event('input')); }); await p.waitForTimeout(400); await go(await topOf('.lf-year') - 70); await snap('life1');
await p.click('.lf-months button[data-m="07"]'); await p.waitForTimeout(900); await snap('life2'); await go(await p.evaluate(() => scrollY) + h * .8); await snap('life3');
await go(await topOf('.lf') - 80); await p.fill('.lf-ask input', lang === 'ru' ? 'джаганнатха пури' : 'jagannatha puri'); await p.waitForTimeout(900); await snap('find1');
await p.click('.lf-hits li:nth-child(2) button'); await p.waitForTimeout(1200); await snap('find2');
const t0 = await p.evaluate(() => { const a = performance.now(); const i = document.querySelector('.lf-ask input'); i.value = 'a'; i.dispatchEvent(new Event('input')); return performance.now() - a; });
bad.push('шире экрана после: ' + await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
fs.writeFileSync(`out/${tag}.txt`, `высота ${tall}\n${tops.join("\n")}\n` + [...new Set(bad)].join("\n") + "\n"); console.log(bad.join("\n")); await b.close(); srv.close();
