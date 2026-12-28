// Плавность страницы на настоящем macOS (раннер GitHub на Apple Silicon): движок Safari, экран MacBook Air, двойная плотность.
// scroll — ровная прокрутка всей страницы; hold — остановка в каждой сцене. Печатает кадры, долгие паузы, работу скриптов и память.
// node mac_probe.mjs <адрес> <webkit|chromium> <scroll|hold> [ширина высота плотность]
import { webkit, chromium } from "playwright"; import { execSync, spawn } from "node:child_process"; import { readFileSync } from "node:fs";
const [url, eng = "webkit", mode = "scroll", W = "1440", H = "780", D = "2", PART = "0", PARTS = "1", PLAYER = ""] = process.argv.slice(2); const phone = +W < 760;
const b = await (eng === "webkit" ? webkit : chromium).launch({ headless: true, args: eng === "webkit" ? [] : ["--enable-gpu", "--use-angle=metal"] });
const c = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +D, isMobile: phone, hasTouch: phone }); const p = await c.newPage(); let crashed = false;
p.on("crash", () => { crashed = true; console.log("!!! страница упала"); }); p.on("pageerror", (e) => console.log("ОШИБКА", e.message.slice(0, 200)));
if (PLAYER) await p.addInitScript((kind) => { try { localStorage.setItem("iol.player.v2", JSON.stringify({ kind, book: kind === "book" ? "bg" : "all", mode: "plain", chapter: 1, index: 3, time: 40, rate: 1 })); } catch { /* без памяти */ } }, PLAYER);   // человек уже слушал запись в приложении
await p.addInitScript(() => {
  // время каждого обработчика кадра: где работа самого рисунка, а где видеопроцессор и страница
  const raf = window.requestAnimationFrame.bind(window); window.__js = 0; window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); f(t); window.__js += performance.now() - a; });
  // остальная работа скриптов: наблюдатели, таймеры, загрузка снимков — и сколько точек снимков пришло к кадру
  window.__etc = []; const wrap = (name, f) => function (...a) { const x = performance.now(); try { return f.apply(this, a); } finally { const d = performance.now() - x; if (d > 3) window.__etc.push(name + " " + Math.round(d)); } };
  for (const K of ["IntersectionObserver", "ResizeObserver", "MutationObserver"]) { const O = window[K]; window[K] = class extends O { constructor(f, ...o) { super(wrap(K.slice(0, 6), f), ...o); } }; }
  const st = window.setTimeout.bind(window); window.setTimeout = (f, ...o) => st(typeof f === "function" ? wrap("таймер", f) : f, ...o); const th = Promise.prototype.then; Promise.prototype.then = function (f, g) { return th.call(this, typeof f === "function" ? wrap("обещание", f) : f, g); };
  window.__im = [0, 0]; document.addEventListener("load", (e) => { const n = e.target; if (n.tagName === "IMG") { window.__im[0]++; window.__im[1] += n.naturalWidth * n.naturalHeight / 1e6; } }, true);
  const get = HTMLCanvasElement.prototype.getContext; window.__gl = 0; window.__cv = new Set(); HTMLCanvasElement.prototype.getContext = function (k, ...a) { const g = get.call(this, k, ...a); if (g && !this.__k) { this.__k = k; window.__cv.add(new WeakRef(this)); if (/webgl/.test(k)) window.__gl++; } return g; };
});
const mem = () => { try { return execSync("ps -axo rss,command").toString().split("\n").filter((l) => /WebContent|WebKit.*GPU|MiniBrowser|Playwright|chrom/i.test(l) && !/node/.test(l)).reduce((s, l) => s + parseInt(l) / 1024, 0) | 0; } catch { return 0; } };
const t0 = Date.now(); await p.goto(url, { waitUntil: "domcontentloaded" }); await p.waitForSelector(".mds-pin", { timeout: 60000 }); await p.waitForTimeout(4000); console.log("ОТКРЫТА", ((Date.now() - t0 - 4000) / 1000).toFixed(1) + " с", "ПАМЯТЬ", mem(), "МБ");
// SAMPLE=1: системный sample снимает стеки процесса страницы кусками по полторы секунды — видно, чем занят движок в долгую паузу
const procs = [["WebContent", "страница"], ["WebKit.GPU", "видео"]], shots = []; const find = (re) => execSync("ps -axo pid,rss,command").toString().split("\n").filter((l) => l.includes(re) && !l.includes("ps -axo")).map((l) => l.trim().split(/\s+/)).sort((a, z) => z[1] - a[1])[0]?.[0];
if (process.env.SAMPLE === "1") for (const [re, name] of procs) { const id = find(re); if (!id) { console.log("ПРОБА нет процесса", re); continue; } const f = `/tmp/${name}.txt`; shots.push([name, f, new Promise((ok) => { const q = spawn("sudo", ["sample", id, "40", "5", "-mayDie", "-file", f], { stdio: "ignore" }); q.on("exit", ok); q.on("error", ok); })]); }
let top = 0; const watch = setInterval(() => { const m = mem(); if (m > top) top = m; }, 1500);
const run = p.evaluate(async ([mode, part, parts]) => {
  const el = document.querySelector(".mds"), vh = el.clientHeight, end0 = el.scrollHeight - vh; const zone = (n) => { const m = /is-([a-z]+)/.exec(n.className) || /mds-([a-z]+)(?=[^]*$)/.exec(n.className.replace("mds-pin", "").replace("mds-scene", "")); return m ? m[1] : "поток"; };
  const pins = [...el.querySelectorAll(".mds-main > *")].map((n) => { const inner = n.matches(".mds-pin") ? n : n.querySelector(".mds-pin") || n; const r = n.getBoundingClientRect(); return { k: zone(inner), pin: !!n.closest(".mds-pin") || !!n.querySelector(".mds-pin"), a: r.top + el.scrollTop, z: r.bottom + el.scrollTop }; });
  const frame = () => new Promise((ok) => requestAnimationFrame(ok)); const by = new Map(), worst = []; let peak = 0, played = 0;
  const add = (k, i, d, j) => { const q = by.get(i) ?? { k, i, n: 0, sum: 0, slow: 0, max: 0, js: 0 }; q.n++; q.sum += d; q.js += j; if (d > 34) q.slow++; if (d > q.max) q.max = d; by.set(i, q); if (d > 100) worst.push([Math.round(d), Math.round(performance.timeOrigin + performance.now()), Math.round(j), window.__etc.join("+"), `${window.__im[0]} сн ${window.__im[1].toFixed(1)} Мп`, i, k]); window.__etc.length = 0; window.__im[0] = window.__im[1] = 0; };
  const census = () => { let px = 0; for (const w of window.__cv) { const c = w.deref(); if (c && c.isConnected) px += c.width * c.height; } if (px > peak) peak = px; const v = [...document.querySelectorAll("video")].filter((x) => !x.paused).length; if (v > played) played = v; };
  if (mode === "scroll") {
    let y = end0 * part / parts, stop = end0 * (part + 1) / parts, last = 0, js = window.__js, f = 0; el.scrollTop = y; await new Promise((ok) => setTimeout(ok, 1500));
    while (y < stop) { const t = await frame(); const j = window.__js - js; js = window.__js; if (last) { const mid = y + vh / 2; const i = pins.findIndex((x) => mid >= x.a && mid < x.z); add(i < 0 ? "поток" : pins[i].k, i, t - last, j); y += Math.min(160, (t - last)) * vh / 900; el.scrollTop = y; } last = t; if (++f % 20 === 0) census(); }
  } else {
    const list = pins.map((x, i) => ({ ...x, i })).filter((x) => x.pin).filter((_, k) => k % parts === part);
    for (const x of list) for (const at of [0.15, 0.5, 0.92]) { el.scrollTop = x.a + (x.z - x.a - vh) * at; await new Promise((ok) => setTimeout(ok, 500)); let last = 0, js = window.__js; const until = performance.now() + 1100; while (performance.now() < until) { const t = await frame(); const j = window.__js - js; js = window.__js; if (last) add(x.k, x.i, t - last, j); last = t; } census(); }
  }
  return { by: [...by.values()], worst: worst.sort((a, b) => b[0] - a[0]).slice(0, 40), peak, shown: [...document.querySelectorAll(".mds img")].filter((x) => x.complete && x.naturalWidth).reduce((s, x) => s + x.naturalWidth * x.naturalHeight / 1e6, 0) | 0, played, gl: window.__gl, dpr: window.devicePixelRatio, h: end0 };
}, [mode, +PART, +PARTS]);
const r = await Promise.race([run, new Promise((ok) => setTimeout(() => ok(null), 400000))]).catch((e) => (console.log("НЕ ДОШЛА", String(e).slice(0, 200)), null)); clearInterval(watch);
if (r) { const all = r.by.reduce((s, x) => ({ n: s.n + x.n, sum: s.sum + x.sum, slow: s.slow + x.slow, js: s.js + x.js }), { n: 0, sum: 0, slow: 0, js: 0 });
  console.log("ИТОГ", eng, mode, `${W}x${H}@${r.dpr}`, "кадров", all.n, "средний", (all.sum / all.n).toFixed(1), "мс · медленных", (100 * all.slow / all.n).toFixed(1) + "% · скрипт на кадр", (all.js / all.n).toFixed(1), "мс · холсты до", (r.peak / 1e6).toFixed(1), "Мпикс · видео сразу", r.played, "· контекстов GL", r.gl, "· загружено снимков", r.shown, "Мпикс · память до", top, "МБ");
  for (const x of r.by.sort((a, z) => z.sum / z.n - a.sum / a.n).slice(0, 45)) console.log("СЦЕНА", String(x.i).padStart(3), x.k.padEnd(12), "ср", (x.sum / x.n).toFixed(1).padStart(6), "макс", x.max.toFixed(0).padStart(5), "медл", (100 * x.slow / x.n).toFixed(0).padStart(3) + "%", "скрипт", (x.js / x.n).toFixed(1).padStart(6), "n", x.n);
  for (const x of r.worst) console.log("ПАУЗА", x.join(" | "));
for (const [name, f, done] of shots) { await done; try { const t = readFileSync(f, "utf8"), tree = t.slice(t.indexOf("Call graph:"), t.indexOf("Total number in stack")).split("\n").filter((l) => /^[ +!:|]*\d+ /.test(l)).map((l) => [parseInt(l.replace(/^[ +!:|]*/, "")), l.search(/\d/), l.replace(/^[ +!:|]*\d+ +/, "").replace(/\(in ([^)]*)\).*/, "[$1]").trim().slice(0, 120)]);
  // самые тяжёлые листья ветвей: своё время каждой функции, кроме ожидания
  const own = new Map(), path = []; tree.forEach(([n, d, name2], i) => { while (path.length && path[path.length - 1][0] >= d) path.pop(); path.push([d, name2]); let kids = 0; for (let j = i + 1; j < tree.length && tree[j][1] > d; j++) if (tree[j][1] === d + 2) kids += tree[j][0]; const self = n - kids; if (self > 5 && !/mach_msg|__psynch|semaphore|kevent|workq_|ulock|start_wqthread|__select|bsdthread/.test(name2)) { const key = path.slice(-7).map((x) => x[1].replace(/\(.*?\)|\[.*?\]|WebCore::|WebKit::|WTF::/g, "").slice(0, 46)).join(" < "); own.set(key, (own.get(key) || 0) + self); } });
  console.log("СТЕК процесс", name); for (const [k, v] of [...own].sort((a, z) => z[1] - a[1]).slice(0, 14)) console.log("СТЕК", v * 5, "мс", k);
  // крупные узлы страницы по имени: сколько всего ушло на раскладку, краску, слои
  const big = new Map(); let skip = -1, last = ""; for (const [n, d, x] of tree) { const m = /(updateLayout|layoutBlock|updateRendering|updateCompositing|flushLayers|resolveStyle|styleResol|updateStyle|paintContents|paintLayer|ImageDecod|createImage|waitFor|sendSync|runJavaScript|GraphicsLayer|RemoteLayer|IOSurface|MTL\w*Pipeline|newRenderPipeline|Texture|CARenderServer|CGContextDraw|garbage|Heap::collect|putImageData|flush\w*)/i.exec(x); if (skip >= 0 && d > skip) continue; skip = -1; if (m && n > 4) { const key = x.slice(0, 90); big.set(key, (big.get(key) || 0) + n); skip = d; } }
  for (const [k, v] of [...big].sort((a, z) => z[1] - a[1]).slice(0, 22)) console.log("СТЕК итого", v * 5, "мс", k);
} catch (e) { console.log("СТЕК не прочитан", String(e).slice(0, 80)); } }
}
await Promise.race([b.close(), new Promise((ok) => setTimeout(ok, 5000))]); process.exit(0);
