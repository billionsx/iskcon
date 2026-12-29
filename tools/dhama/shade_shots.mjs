// Снимки сцен видеопроцессора до публикации: каждая сцена в нескольких моментах хода, одной лентой.
// Запуск: node shade_shots.mjs путь_к_репозиторию [сцены через запятую]. Снимки — в папку shots.
import { chromium } from "playwright"; import { build } from "esbuild"; import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const repo = process.argv[2], only = (process.argv[3] || "").split(",").filter(Boolean); fs.mkdirSync("shots", { recursive: true });
const out = await build({ stdin: { contents: `import { SHADES, brush } from ${JSON.stringify(repo + "/apps/web/src/dhama/shade.ts")}; window.SH = SHADES; window.brush = brush; import { SCENES } from ${JSON.stringify(repo + "/apps/web/src/dhama/visions.tsx")}; window.FLAT = SCENES;`, resolveDir: repo }, nodePaths: [process.cwd() + "/node_modules"], jsx: "automatic", loader: { ".css": "empty", ".webp": "dataurl" }, bundle: true, write: false, format: "iife" });
const srv = http.createServer((q, r) => { const u = q.url.split("?")[0]; if (u === "/") { r.setHeader("content-type", "text/html"); return r.end("<body style='margin:0;background:rgb(0,0,0);display:flex;gap:6px'><script>" + out.outputFiles[0].text.replace(/<\/script/g, "<\\/script") + "</script>"); } const f = path.join(repo, "apps/web/public", u); if (fs.existsSync(f)) return r.end(fs.readFileSync(f)); r.statusCode = 404; r.end(); }).listen(8099);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const sizes = { phone: [390, 700], wide: [1200, 720] };
for (const [name, [w, h]] of Object.entries(sizes)) {
  const p = await b.newPage({ viewport: { width: name === "phone" ? 14 * 396 : 2 * 1206, height: h } }); p.on("console", (m) => console.log("СТРАНИЦА", m.text().slice(0, 900))); p.on("pageerror", (e) => console.log("ОШИБКА", e.message));
  await p.goto("http://localhost:8099/"); const keys = (await p.evaluate(() => Object.keys(window.SH))).filter((k) => !only.length || only.includes(k));
  for (const k of keys) {
    const ms = await p.evaluate(async ([k, w, h, ps]) => {
      document.querySelectorAll("canvas").forEach((c) => c.remove()); let sum = 0;
      for (const q of ps) { const c = document.createElement("canvas"); c.width = w; c.height = h; const s = window.SH[k]; let done; const wait = new Promise((r) => (done = r)); const br = window.brush(c, s, done, () => done("нет карт")); if (!br) return "НЕ СОБРАЛСЯ"; await wait; if (!br.ready()) return "НЕ СОБРАЛСЯ"; const t0 = performance.now(); br.paint(w, h, q, 12.3 + q * 9, ...(s.over ? (w < 700 ? [112, 308] : [56, h * 0.52]) : [])); const g = c.getContext("webgl2"); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); sum += performance.now() - t0; const i = document.createElement("canvas"); i.width = w; i.height = h; br.paint(w, h, q, 12.3 + q * 9, ...(s.over ? (w < 700 ? [112, 308] : [56, h * 0.52]) : [])); i.getContext("2d").drawImage(c, 0, 0); document.body.append(i); br.free(); }
      return Math.round(sum / ps.length);
    }, [k, w, h, name === "phone" ? (k === "globe" ? [0.02, 0.1, 0.2, 0.34, 0.5, 0.7, 1] : /journey|mantra/.test(k) ? Array.from({ length: 14 }, (_, i) => (i + 0.62) / 14.8) : [0.12, 0.32, 0.52, 0.74, 1]) : [0.45, 1]]);
    console.log("СЦЕНА", name, k, ms, "мс программно"); await p.screenshot({ path: `shots/${k}-${name}.jpg`, type: "jpeg", quality: 80 });
  }
  // сцены обычного холста — те, что названы
  for (const k of only) {
    if (keys.includes(k)) continue;
    const ms = await p.evaluate(async ([k, w, h, ps]) => {
      document.querySelectorAll("canvas").forEach((c) => c.remove()); const draw = window.FLAT[k]; if (!draw) return "нет такой"; let sum = 0;
      for (const q of ps) { const c = document.createElement("canvas"); c.width = w; c.height = h; document.body.appendChild(c); const g = c.getContext("2d"); draw(g, w, h, q, 12.3); await new Promise((r) => setTimeout(r, 60)); const t0 = performance.now(); draw(g, w, h, q, 12.34); g.getImageData(0, 0, 1, 1); sum += performance.now() - t0; } return Math.round(sum / ps.length);
    }, [k, w, h, name === "phone" ? (/journey|mantra/.test(k) ? Array.from({ length: 14 }, (_, i) => (i + 0.62) / 14.8) : [0.12, 0.32, 0.52, 0.74, 1]) : [0.45, 1]]);
    console.log("СЦЕНА", name, k, ms, "мс холст"); await p.screenshot({ path: `shots/${k}-${name}.jpg`, type: "jpeg", quality: 80 });
  }
  await p.close();
}
await b.close(); srv.close();
