// Где Safari рвёт строку у скобки: «Кали-югу],» на каждой ширине от 180 до 400, разные способы склейки.
// node break_test.mjs [sim] — без sim меряет WebKit из Playwright; с sim ждёт, что ту же страницу откроет Safari в симуляторе iPhone.
import http from "node:http"; import fs from "node:fs";
const GENT = (process.env.REPO || ".") + "/apps/web/src/fonts"; const PAGE = `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
@font-face{font-family:"Gentium Book Plus";src:url(/GentiumBookPlus-Italic.sub.woff2) format("woff2");font-style:italic;unicode-range:U+0000-024F,U+02B0-02FF,U+0300-036F,U+0400-04FF,U+1E00-1EFF,U+2000-206F}
body{margin:0;background:#000;color:#eee} #b{hyphens:manual;-webkit-hyphens:manual;overflow-wrap:normal;word-break:normal;font-size:19px;line-height:27px;letter-spacing:.228px;font-style:italic}</style><div id="b"></div><pre id="o"></pre><script>
(async () => {
  const W = "\\u2060", N = "\\u00a0", H = "\\u2011", Z = "\\ufeff", b = document.getElementById("b"), out = [];
  const pre = "«Всякий раз, когда я" + N + "вспоминал об" + N, hot = "обещании Шримана Махапрабху", post = ", меня переполняла према и" + N + "я" + N + "терял" + N + "покой».";
  const V = {
    "без склейки": "[низойти в" + N + "Кали-югу]", "U+2060 только после дефиса": "[низойти в" + N + "Кали-" + W + "югу]", "U+2060 перед ] (сейчас на сайте)": "[низойти в" + N + "Кали-" + W + "югу" + W + "]",
    "U+2060 перед ] без других": "[низойти в" + N + "Кали-югу" + W + "]", "U+2060 с двух сторон ]": "[низойти в" + N + "Кали-" + W + "югу" + W + "]" + W, "U+FEFF перед ]": "[низойти в" + N + "Кали-" + Z + "югу" + Z + "]", "U+2011 и U+2060 перед ]": "[низойти в" + N + "Кали" + H + "югу" + W + "]", "U+2011 без U+2060": "[низойти в" + N + "Кали" + H + "югу]",
    "nowrap: <span>Кали-югу],</span>": "[низойти в" + N + "<span style=white-space:nowrap>Кали-югу],</span>", "nowrap: <span>в Кали-югу],</span>": "[низойти <span style=white-space:nowrap>в" + N + "Кали-югу],</span>", "nowrap вокруг слова, запятая снаружи": "[низойти в" + N + "<span style=white-space:nowrap>Кали-югу]</span>", "inline-block": "[низойти в" + N + "<span style=display:inline-block>Кали-югу],</span>", "<nobr>": "[низойти в" + N + "<nobr>Кали-югу],</nobr>" };
  const FONT = { Georgia: "Georgia,'Gentium Book Plus','Times New Roman',serif", "только Georgia": "Georgia", Gentium: "'Gentium Book Plus'", SF: "-apple-system" };
  await document.fonts.load("italic 19px 'Gentium Book Plus'", "ю\\u2060"); await document.fonts.ready;
  for (const [fn, ff] of Object.entries(FONT)) for (const [vn, v] of Object.entries(V)) for (const em of [1, 0]) for (const wrap of ["auto", "pretty", "balance"]) for (const hy of fn === "Georgia" && em ? ["manual", "none", "auto"] : ["manual"]) {
    b.style.fontFamily = ff; b.style.textWrap = wrap === "auto" ? "wrap" : wrap; b.style.hyphens = b.style.webkitHyphens = hy; const tail = v.includes("],<") ? post.slice(1) : post;
    b.innerHTML = "<blockquote style=margin:0>" + (em ? "<span>" + pre + "<em>" + hot + "</em>" + " " + v + tail + "</span>" : pre + hot + " " + v + tail) + "</blockquote>"; const bad = {}, ex = {};
    // координаты каждой видимой буквы: собираем строки
    const L = [], w = document.createTreeWalker(b, 4); for (let n; (n = w.nextNode());) for (let i = 0; i < n.length; i++) if (!/[\\s\\u2060\\ufeff\\u00a0]/.test(n.data[i])) L.push([n, i]); const r = document.createRange();
    for (let x = 180; x <= 400; x++) { b.style.width = x + "px"; let top = null, line = "", prev = "", lines = []; for (const [n, i] of L) { r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getBoundingClientRect(), c = q.top + q.height / 2; if (top !== null && c > top + 12) { lines.push(line); line = ""; } top = c; line += n.data[i]; } lines.push(line);
      for (let k = 1; k < lines.length; k++) { const a = lines[k - 1], z = lines[k]; const kind = /^[\\]),.;:!?»]/.test(z) ? "знак в начале строки" : /[\\[(«]$/.test(a) ? "скобка в конце строки" : /Кали[-\\u2011]$/.test(a) ? "разрыв на дефисе" : null; if (kind) { (bad[kind] ??= []).push(x); ex[kind] ??= a.slice(-14) + " / " + z.slice(0, 10); } } }
    out.push({ шрифт: fn, способ: vn, em, wrap, hyphens: hy, плохо: Object.fromEntries(Object.entries(bad).map(([k, a]) => [k, a.length + " ширин: " + a.slice(0, 6).join(",")])), пример: ex });
  }
  const c = document.createElement("canvas").getContext("2d"); const has = (f) => { c.font = "40px monospace"; const a = c.measureText("Всякий mil").width; c.font = "40px " + f + ", monospace"; return c.measureText("Всякий mil").width !== a; };
  await fetch("/done", { method: "POST", body: JSON.stringify({ ua: navigator.userAgent, dpr: devicePixelRatio, w: innerWidth, Georgia: has("Georgia"), out }) }); document.getElementById("o").textContent = "готово";
})();
</script>`;
let ok; const got = new Promise((r) => { ok = r; });
const srv = http.createServer((q, r) => { if (q.url === "/done") { let s = ""; q.on("data", (d) => { s += d; }); q.on("end", () => { r.end("ok"); ok(JSON.parse(s)); }); return; } const f = GENT + q.url; if (/woff2$/.test(q.url) && fs.existsSync(f)) return r.end(fs.readFileSync(f)); r.setHeader("content-type", "text/html; charset=utf-8"); r.end(PAGE); }).listen(8099);
let b; if (process.argv[2] !== "sim") { const pw = await import("playwright"); b = await (process.env.ENGINE === "chromium" ? pw.chromium : pw.webkit).launch(); const c = await b.newContext({ viewport: { width: 402, height: 714 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); const p = await c.newPage(); p.on("pageerror", (e) => console.log("ОШИБКА", e.message)); await p.goto("http://localhost:8099/"); } else console.log("жду симулятор");
const d = await got; console.log("ДВИЖОК", d.ua, "плотность", d.dpr, "ширина", d.w, "Georgia есть:", d.Georgia);
for (const x of d.out) if (Object.keys(x.плохо).length) console.log("РВЁТСЯ", JSON.stringify(x)); const clean = {}; for (const x of d.out) { const k = x.способ; clean[k] ??= [0, 0]; clean[k][1]++; if (!Object.keys(x.плохо).length) clean[k][0]++; } for (const [k, v] of Object.entries(clean)) console.log("ИТОГ", k, "— чисто", v[0], "из", v[1]);
await b?.close(); srv.close(); process.exit(0);
