// Снимки интерфейса до публикации: меню, строка страницы и блоки на трёх экранах, рядом с apple.com (слово владельца 29.12.2026: «точь в точь»).
// Страницу раздаёт page_shots.mjs (SERVE=1). Запуск: node ui_shots.mjs "1440x900,820x1180,390x844" "menu,page" "ru,en" "/ru адреса через запятую"
import { chromium, webkit } from "playwright"; import { spawn } from "node:child_process"; import fs from "node:fs";
const [repo, sizes, what = "menu", paths = "/ru"] = process.argv.slice(2), want = new Set(what.split(",")), OUT = "shots"; fs.mkdirSync(OUT, { recursive: true });
const srv = spawn("node", ["page_shots.mjs", repo, "1440", "900"], { env: { ...process.env, SERVE: "1" }, stdio: ["ignore", "pipe", "inherit"] });
await new Promise((ok, no) => { srv.stdout.on("data", (d) => { process.stdout.write(d); if (String(d).includes("страница готова")) ok(); }); setTimeout(() => no(new Error("сервер не поднялся")), 120000); });
const b = await (process.env.ENGINE === "webkit" ? webkit.launch() : chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }));
const log = [];
for (const size of sizes.split(",")) {
  const [w, h] = size.split("x").map(Number), touch = w < 1000, c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 800 ? 2 : 1, hasTouch: touch, isMobile: touch && process.env.ENGINE !== "webkit" });
  for (const path of paths.split(",")) {
    const p = await c.newPage(), tag = `${w}${path.replace(/\//g, "-")}`; p.on("pageerror", (e) => log.push(`${tag} ОШИБКА ${e.message.slice(0, 200)}`));
    await p.goto("http://localhost:8098" + path); await p.waitForSelector(".gn-bar", { timeout: 40000 }); await p.waitForTimeout(3500);
    const snap = async (n, o = {}) => { await p.screenshot({ path: `${OUT}/${tag}-${n}.jpg`, type: "jpeg", quality: 84, ...o }); };
    const box = (s, n = 40) => p.evaluate(([s, n]) => [...document.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility === "visible").slice(0, n).map((e) => { const r = e.getBoundingClientRect(), x = getComputedStyle(e); return `${s} ${[r.x, r.y, r.width, r.height].map((v) => +v.toFixed(1)).join(",")} ${x.fontSize}/${x.lineHeight} ${x.letterSpacing} ${x.fontWeight} ${x.color} ${e.textContent.trim().slice(0, 24)}`; }), [s, n]);
    const roll = (y) => p.evaluate((y) => { const s = document.querySelector(".mds") ?? document.scrollingElement; s.scrollTop = y; }, y);
    if (want.has("menu")) {
      await snap("0-top"); log.push(...await box(".gn-bar"), ...await box(".gn-mark"), ...await box(".gn-top"), ...await box(".gn-lang"));
      if (w >= 834) { await p.focus(".gn-item:nth-child(5) .gn-more"); await p.keyboard.press("Enter"); await p.waitForTimeout(1200); await snap("1-sheet"); log.push(...await box(".gn-panel h3"), ...await box(".gn-panel a"), ...await box(".gn-sheet")); await p.keyboard.press("Escape"); await p.waitForTimeout(700); }
      else { await p.click(".gn-burger"); await p.waitForTimeout(1200); await snap("1-full"); log.push(...await box(".gn-top")); await p.click(".gn-item:nth-child(5) .gn-top"); await p.waitForTimeout(900); await snap("2-sub"); log.push(...await box(".gn-panel h3"), ...await box(".gn-panel a")); await p.click(".gn-back"); await p.waitForTimeout(700); await snap("3-back"); await p.click(".gn-burger"); await p.waitForTimeout(700); }
      await roll(h * 2.2); await p.waitForTimeout(1500); await snap("4-strip"); log.push(...await box(".ln-strip"), ...await box(".ln-name"), ...await box(".ln-open"), ...await box(".ln-strip .ln-go"));
      await p.click(".ln-open"); await p.waitForTimeout(1200); await snap("5-card"); log.push(...await box(".ln-card"), ...await box(".ln-close"), ...await box(".ln-family img"), ...await box(".ln-family span"), ...await box(".ln-head h2"), ...await box(".ln-head .ln-go"), ...await box(".ln h3"), ...await box(".ln-places a"), ...await box(".ln-more a")); await p.click(".ln-close"); await p.waitForTimeout(600);
    }
    if (want.has("page")) {   // вся страница по экрану
      const H = await p.evaluate(() => (document.querySelector(".mds") ?? document.scrollingElement).scrollHeight), step = Math.round(h * 0.9); let k = 0; log.push(`${tag} высота ${H}, экранов ${(H / h).toFixed(1)}`);
      for (let y = 0; y < H - h * 0.2 && k < Number(process.env.MAX || 60); y += step, k++) { await roll(y); await p.waitForTimeout(900); await snap(`p${String(k).padStart(2, "0")}`); }
    }
    await p.close();
  }
  await c.close();
}
fs.writeFileSync(`${OUT}/log.txt`, log.join("\n")); console.log(log.filter((x) => x.includes("ОШИБКА") || x.includes("высота")).join("\n")); await b.close(); srv.kill(); process.exit(0);
