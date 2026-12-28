// Вся страница презентации до публикации: каждая закреплённая сцена на каждом шаге, со словами, на размере экрана телефона.
// Слово владельца 28.12.2026: «Наляписто» — слова лежали на рисунке. Здесь видно рисунок и слова вместе.
// Запуск: node page_shots.mjs репозиторий ширина высота [сцены: is-tree,is-waves… или css-селектор через запятую]. Ленты — в папку shots.
import { chromium } from "playwright"; import { build } from "esbuild"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const [repo, W, H] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])], only = (process.argv[5] || "").split(",").filter(Boolean), src = repo + "/apps/web/src"; fs.mkdirSync("shots", { recursive: true });
const stub = { name: "stub", setup(b) { b.onResolve({ filter: /AudioShowcaseCard$/ }, () => ({ path: "audio", namespace: "stub" })); b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const AudioShowcaseCard = () => null;", loader: "js" })); } };
const out = await build({ stdin: { contents: `import "${src}/ui/globals.css"; import "${src}/styles.css"; import { createRoot } from "react-dom/client"; import { createElement as h } from "react"; import { MahabhavaShow } from "${src}/dhama/MahabhavaShow.tsx"; createRoot(document.getElementById("root")).render(h(MahabhavaShow, { name: window.D.name, blocks: window.D.blocks, onBack() {}, cover: true, onOpen() {} }));`, resolveDir: repo }, plugins: [stub], nodePaths: [process.cwd() + "/node_modules"], jsx: "automatic", loader: { ".webp": "dataurl", ".woff2": "dataurl", ".ttf": "dataurl", ".svg": "dataurl", ".png": "dataurl", ".jpg": "dataurl" }, external: ["/media/*"], bundle: true, write: false, outdir: "x", format: "iife" });
const js = out.outputFiles.find((f) => f.path.endsWith(".js")).text, css = out.outputFiles.find((f) => f.path.endsWith(".css")).text; const live = "https://mahabhava.com";
let D = null; for (const u of ["/api/content/detail?slug=-mahabhava", "/content/detail?slug=-mahabhava"]) { try { const r = await fetch(live + u); const j = await r.json(); if (j.blocks?.length) { D = j; break; } } catch (e) { console.log("нет", u, String(e).slice(0, 80)); } }
D.blocks = D.blocks.map((b) => (b.kind === "extras" ? { ...b, text: fs.readFileSync(repo + "/docs/data/dhama/original-extras.json", "utf8") } : b));
const srv = http.createServer(async (q, r) => {
  const u = q.url.split("?")[0]; if (u === "/") { r.setHeader("content-type", "text/html; charset=utf-8"); return r.end(`<!doctype html><html lang="ru"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="/x.css"><div id="root"></div><script>window.D=${JSON.stringify(D).replace(/</g, "\\u003c")}</script><script src="/x.js"></script>`); }
  if (u === "/x.js") { r.setHeader("content-type", "text/javascript"); return r.end(js); } if (u === "/x.css") { r.setHeader("content-type", "text/css"); return r.end(css); }
  const f = path.join(repo, "apps/web/public", u); if (fs.existsSync(f) && fs.statSync(f).isFile()) { if (u.endsWith(".svg")) r.setHeader("content-type", "image/svg+xml"); return r.end(fs.readFileSync(f)); }
  if (/\.(mp4|mov|m4v)$/.test(u)) { r.statusCode = 404; return r.end(); }
  try { const a = await fetch(live + q.url); r.statusCode = a.status; r.setHeader("content-type", a.headers.get("content-type") || ""); r.end(Buffer.from(await a.arrayBuffer())); } catch { r.statusCode = 502; r.end(); }
}).listen(8098);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: W < 760, hasTouch: W < 760 }); const p = await c.newPage(); p.on("pageerror", (e) => console.log("ОШИБКА", e.message.slice(0, 300)));
await p.goto("http://localhost:8098/"); await p.waitForSelector(".mds-pin", { timeout: 40000 }); await p.waitForTimeout(3500);
const wait = Number(process.env.WAIT || 1700); const list = await p.evaluate(([only, part]) => { const root = document.querySelector(".mds"); const all = [...root.querySelectorAll(".mds-pin, .mds-chain, .mds-rows, .mds-people")]; window.PINS = all.filter((n) => !only.length || only.some((x) => n.classList.contains(x))).filter((_, k) => k % 4 === part); return window.PINS.map((n) => ({ c: n.className, pin: n.classList.contains("mds-pin"), n: Number(n.dataset.steps ?? 1) })); }, [only, Number(process.env.PART || 0)]);
const strip = await c.newPage(); await strip.setViewportSize({ width: 100, height: 100 });
for (let i = 0; i < list.length; i++) {
  const x = list[i], shots = []; const n = x.pin ? Math.min(x.n, 16) : 3; const name = (x.c.match(/is-[a-z]+|mds-(?!pin)[a-z-]+/) || ["scene"])[0] + "-" + String(i * 4 + Number(process.env.PART || 0)).padStart(2, "0"); const t0 = Date.now();
  for (let k = 0; k < n; k++) {
    const on = await p.evaluate(([i, k, n, pin]) => { const root = document.querySelector(".mds"), e = window.PINS[i], r = e.getBoundingClientRect(), vh = root.clientHeight; const top = root.scrollTop + r.top; const q = pin ? (k + 0.72) / (n + 0.8) : 0; root.classList.add("mds-jump"); root.scrollTop = pin ? top + q * (r.height - vh) : top - 70 + k * (vh - 120); return r.height > 0; }, [i, k, n, x.pin]);
    if (!on) break; await p.waitForTimeout(k ? wait : wait + 1600);
    // слова на рисунке: сколько света лежит под строками, если слова спрятать
    const mess = x.pin ? await p.evaluate((i) => { const e = window.PINS[i]; const vh = document.querySelector(".mds").clientHeight, vw = document.documentElement.clientWidth; const bad = []; for (const n of e.querySelectorAll(".mds-step.on *, .mds-lines, figure > small")) { if (n.tagName === "IMG") continue; const r = n.getBoundingClientRect(); if (r.width && (r.right > vw + 1 || r.left < -1 || r.bottom > vh + 1 || r.top < 52)) bad.push(n.tagName + " " + Math.round(r.top) + "–" + Math.round(r.bottom) + " " + n.textContent.slice(0, 24)); } return bad.slice(0, 3); }, i) : [];
    if (mess.length) console.log("ЗА КРАЕМ", name, "шаг", k, JSON.stringify(mess)); shots.push((await p.screenshot({ type: "jpeg", quality: 82 })).toString("base64"));
  }
  if (!shots.length) continue; const per = W < 760 ? 7 : 2, rows = Math.ceil(shots.length / per), cols = Math.min(per, shots.length); await strip.setViewportSize({ width: cols * (W + 6), height: rows * (H + 6) });
  await strip.setContent(`<body style="margin:0;background:rgb(90,90,90);display:grid;grid-template-columns:repeat(${cols},${W}px);gap:6px">${shots.map((s) => `<img src="data:image/jpeg;base64,${s}" width="${W}" height="${H}">`).join("")}`); await strip.waitForTimeout(150); await strip.screenshot({ path: `shots/${name}-${W}.jpg`, type: "jpeg", quality: 80 }); console.log("СЦЕНА", name, "шагов", n, Math.round((Date.now() - t0) / 1000), "с");
}
await b.close(); srv.close();
