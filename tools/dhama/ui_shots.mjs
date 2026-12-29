// Снимки интерфейса до публикации: меню, строка страницы и блоки на трёх экранах, рядом с apple.com (слово владельца 29.12.2026: «точь в точь»).
// Страницу раздаёт page_shots.mjs (SERVE=1). Запуск: node ui_shots.mjs "1440x900,820x1180,390x844" "menu,page" "ru,en" "/ru адреса через запятую"
import { chromium, webkit } from "playwright"; import { spawn } from "node:child_process"; import fs from "node:fs";
const [repo, sizes, what = "menu", paths = "/ru"] = process.argv.slice(2), want = new Set(what.split(",")), OUT = "shots"; fs.mkdirSync(OUT, { recursive: true });
const srv = spawn("node", ["page_shots.mjs", repo, "1440", "900"], { env: { ...process.env, SERVE: "1" }, stdio: ["ignore", "pipe", "inherit"] });
await new Promise((ok, no) => { srv.stdout.on("data", (d) => { process.stdout.write(d); if (String(d).includes("страница готова")) ok(); }); setTimeout(() => no(new Error("сервер не поднялся")), 120000); });
const b = await (process.env.ENGINE === "webkit" ? webkit.launch() : chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }));
const log = [];
if (want.has("words")) {   // ни одно слово и ни одна ссылка на писание не должны пропасть: страницы main и ветки сверяются здесь же, в отчёт идёт только разница
  const gather = async () => { const all = {}; for (const path of paths.split(",")) { const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto("http://localhost:8098" + path); await p.waitForSelector(".gf", { timeout: 40000 }); await p.waitForTimeout(4000);
    all[path] = await p.evaluate(() => { const words = {}, refs = {}, add = (o, k) => { o[k] = (o[k] || 0) + 1; }, box = document.querySelector(".mds"); box.querySelectorAll(".gn, .ln, style, script").forEach((x) => x.remove()); const text = (e) => [...e.childNodes].map((n) => (n.nodeType === 3 ? n.data : n.nodeType === 1 ? " " + text(n) + (/^(SPAN|EM|B|I|A|STRONG)$/.test(n.tagName) ? "" : " ") : "")).join(""); for (const w of text(box).toLowerCase().replace(/\u00ad/g, "").match(/[\p{L}\p{M}\d]+/gu) ?? []) add(words, w); box.querySelectorAll(".mds-src").forEach((x) => add(refs, x.textContent.replace(/\s+/g, " ").trim())); return { words, refs }; }); await p.close(); } return all; };
  const now = await gather(); srv.kill(); await new Promise((r) => setTimeout(r, 1500));
  const old = spawn("node", ["page_shots.mjs", process.env.BASE, "1440", "900"], { env: { ...process.env, SERVE: "1" }, stdio: ["ignore", "pipe", "inherit"] }); await new Promise((ok) => old.stdout.on("data", (d) => { if (String(d).includes("страница готова")) ok(); })); const was = await gather(); old.kill();
  const sum = (o) => Object.values(o).reduce((a, x) => a + x, 0); for (const k of Object.keys(now)) { const lost = Object.keys(was[k].words).filter((w) => !now[k].words[w]), gone = Object.keys(was[k].refs).filter((w) => !now[k].refs[w]); log.push(`слова ${k}: было ${sum(was[k].words)}, стало ${sum(now[k].words)}, пропали слова: ${lost.join(" ") || "нет"}; ссылок на писание было ${sum(was[k].refs)}, стало ${sum(now[k].refs)}, пропали: ${gone.join(" | ") || "нет"}`); }
  fs.writeFileSync(`${OUT}/log.txt`, log.join("\n")); console.log(log.join("\n")); await b.close(); process.exit(0);
}
for (const size of sizes.split(",")) {
  const [w, h] = size.split("x").map(Number), touch = w < 1000, c = await b.newContext({ colorScheme: want.has("dark") ? "dark" : "light", viewport: { width: w, height: h }, deviceScaleFactor: w < 800 ? 2 : 1, hasTouch: touch, isMobile: touch && process.env.ENGINE !== "webkit" });
  for (const path of paths.split(",")) {
    const p = await c.newPage(), tag = `${w}${path.replace(/\//g, "-")}`; p.on("pageerror", (e) => log.push(`${tag} ОШИБКА ${e.message.slice(0, 200)}`));
    await p.goto("http://localhost:8098" + path); if (!await p.waitForSelector(".gn-bar", { timeout: 20000 }).catch(() => null)) { log.push(`${tag} ОШИБКА: меню нет; ${(await p.evaluate(() => document.body.innerText)).slice(0, 200)}`); await p.screenshot({ path: `${OUT}/${tag}-нет.jpg`, type: "jpeg" }); await p.close(); continue; } await p.waitForTimeout(3500);
    const snap = async (n, o = {}) => { await p.screenshot({ path: `${OUT}/${tag}-${n}.jpg`, type: "jpeg", quality: 84, ...o }).catch((e) => log.push(`${tag} ОШИБКА снимка ${n}: ${e.message.split("\n")[0]}`)); };
    const box = (s, n = 40) => p.evaluate(([s, n]) => [...document.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility === "visible").slice(0, n).map((e) => { const r = e.getBoundingClientRect(), x = getComputedStyle(e); return `${s} ${[r.x, r.y, r.width, r.height].map((v) => +v.toFixed(1)).join(",")} ${x.fontSize}/${x.lineHeight} ${x.letterSpacing} ${x.fontWeight} ${x.color} ${e.textContent.trim().slice(0, 24)}`; }), [s, n]);
    const roll = (y) => p.evaluate((y) => { const s = document.querySelector(".mds") ?? document.scrollingElement; s.scrollTop = y; }, y);
    if (want.has("menu")) {
      await snap("0-top"); log.push(...await box(".gn-bar"), ...await box(".gn-mark"), ...await box(".gn-top"), ...await box(".gn-lang"));
      if (w >= 834) { await p.focus(".gn-item:nth-child(5) .gn-more"); await p.keyboard.press("Enter"); await p.waitForTimeout(1200); await snap("1-sheet"); log.push(...await box(".gn-panel h3"), ...await box(".gn-panel a"), ...await box(".gn-sheet")); await p.keyboard.press("Escape"); await p.waitForTimeout(700); }
      else { await p.click(".gn-burger"); await p.waitForTimeout(1200); await snap("1-full"); log.push(...await box(".gn-top")); await p.click(".gn-item:nth-child(5) .gn-top"); await p.waitForTimeout(900); await snap("2-sub"); log.push(...await box(".gn-panel h3"), ...await box(".gn-panel a")); await p.click(".gn-back"); await p.waitForTimeout(700); await snap("3-back"); await p.click(".gn-burger"); await p.waitForTimeout(700); }
      await roll(h * 2.2); await p.waitForTimeout(1500); await snap("4-strip"); log.push(...await box(".ln-strip"), ...await box(".ln-name"), ...await box(".ln-open"), ...await box(".ln-strip .ln-go"));
      await p.click(".ln-open"); await p.waitForTimeout(1200); await snap("5-card"); log.push(...await box(".ln-card"), ...await box(".ln-close"), ...await box(".ln-family img"), ...await box(".ln-family span"), ...await box(".ln-head h2"), ...await box(".ln-head .ln-go"), ...await box(".ln h3"), ...await box(".ln-places a"), ...await box(".ln-more a")); await p.click(".ln-close"); await p.waitForTimeout(600);
    }
    if (want.has("keys")) {   // страница проходится клавишами и колесом без щелчка: сразу после открытия, сквозь самую длинную сцену и до самого низа
      const at = () => p.evaluate(() => { const s = document.querySelector(".mds"); return [Math.round(s.scrollTop), s.scrollHeight - s.clientHeight, document.activeElement?.className || document.activeElement?.tagName]; }), row = [(await at()).join("/")];
      for (const k of ["Space", "PageDown", "ArrowDown"]) { await p.keyboard.press(k); await p.waitForTimeout(700); row.push(`${k} ${(await at())[0]}`); }
      const long = await p.evaluate(() => { const s = document.querySelector(".mds"), x = [...document.querySelectorAll(".mds-main > *")].map((e) => [e, e.getBoundingClientRect().height]).sort((a, b) => b[1] - a[1])[0]; s.scrollTop += x[0].getBoundingClientRect().top; return [x[0].className, Math.round(s.scrollTop), Math.round(x[1])]; }); await p.waitForTimeout(900); let n = 0;
      while ((await at())[0] < long[1] + long[2] - 40 && n < 60) { await p.keyboard.press("Space"); await p.waitForTimeout(420); n++; } row.push(`длинная сцена ${long.join(" ")}: пробел ${n} раз, стоим на ${(await at())[0]}`);
      if (process.env.ENGINE !== "webkit" || !touch) { await roll(long[1]); await p.waitForTimeout(600); await p.mouse.move(w / 2, h / 2); let m = 0; while ((await at())[0] < long[1] + long[2] - 40 && m < 90) { await p.mouse.wheel(0, h * 0.8); await p.waitForTimeout(120); m++; } row.push(`колесо ${m} раз, стоим на ${(await at())[0]}`); }
      await p.keyboard.press("End"); await p.waitForTimeout(2500); row.push(`End ${(await at()).slice(0, 2).join("/")}`); await p.keyboard.press("Home"); await p.waitForTimeout(2000); row.push(`Home ${(await at())[0]}`); row.push(`круглых стрелок ${await p.locator(".mds-skip").count()}`);
      log.push(`${tag} клавиши: ${row.join("; ")}`);
    }
    if (want.has("blocks")) {   // каждый блок главной отдельным снимком: от своего верха, целиком или первым экраном
      const all = await p.evaluate(() => [...document.querySelectorAll(".mds-main > *")].map((e, i) => (e.matches(".ab, .mds-enter") || e.querySelector(":scope > .ab, :scope .mds-cast") ? [i, e.className] : null)).filter(Boolean)); log.push(`${tag} блоков ${all.length}: ${all.map((x) => x.join(" ")).join(" | ")}`);
      for (const [i, name] of all) {
        const y = await p.evaluate((i) => { const s = document.querySelector(".mds"), e = document.querySelectorAll(".mds-main > *")[i]; e.style.contentVisibility = "visible"; for (let k = 0; k < 4; k++) s.scrollTop += e.getBoundingClientRect().top; return e.getBoundingClientRect().height; }, i); await p.waitForTimeout(1500);
        const r = await p.evaluate((i) => { const e = document.querySelectorAll(".mds-main > *")[i], x = e.getBoundingClientRect(), wide = [...e.querySelectorAll("h2,h3,p,blockquote,figcaption,img,button,a")].filter((q) => { const z = q.getBoundingClientRect(), row = q.closest(".ab-row, .ab-drift, .mds-cast ul, .mds-beyond ul"); return !row && z.width && (z.right > innerWidth + 1 || z.left < -1); }).length; return [Math.round(x.top), Math.round(x.height), wide]; }, i);
        const short = (name.match(/ab-(?!in|white|grey|black)[a-z]+/) ?? name.match(/mds-(?!scene|after|reveal)[a-z]+/) ?? ["блок"])[0]; log.push(`${tag} ${i} ${short} верх ${r[0]} высота ${r[1]} (${Math.round(y)}) за краем ${r[2]}`);
        await snap(`b${String(i).padStart(2, "0")}-${short}`); if (r[1] > h * 1.25) { await p.evaluate((d) => { document.querySelector(".mds").scrollTop += d; }, Math.min(r[1] - h, h * 0.85)); await p.waitForTimeout(1200); await snap(`b${String(i).padStart(2, "0")}-${short}-2`); }
      }
    }
    if (want.has("foot")) {   // подвал: мерки, снимок у верха и у низа, на узком экране с раскрытыми разделами
      const down = () => p.evaluate(() => { const s = document.querySelector(".mds") ?? document.scrollingElement; s.scrollTop = s.scrollHeight; }); await down(); await p.waitForTimeout(1500); await down(); await p.waitForTimeout(700); await snap("foot-low");
      const rel = (s, n = 3) => p.evaluate(([s, n]) => { const f = document.querySelector(".gf").getBoundingClientRect(); return [...document.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().width > 0).slice(0, n).map((e) => { const r = e.getBoundingClientRect(), x = getComputedStyle(e); return `  ${s} ${[r.x, r.y - f.y, r.width, r.height].map((v) => +v.toFixed(1)).join(",")} ${x.fontSize}/${x.lineHeight} ${x.fontWeight} ${x.color} ${e.textContent.trim().slice(0, 22)}`; }); }, [s, n]);
      log.push(`${tag} подвал`); for (const s of [".gf", ".gf-notes", ".gf-path", ".gf-home i", ".gf-path span", ".gf-map section", ".gf h3 span", ".gf h3 button", ".gf-map li a", ".gf-society", ".gf-end", ".gf-end p"]) log.push(...await rel(s));
      const links = await p.evaluate(() => [...document.querySelectorAll(".gf a")].map((e) => e.getAttribute("href"))); log.push(`${tag} ссылок в подвале ${links.length}: ${links.join(" ")}`); const edge = await p.evaluate(() => [...document.querySelectorAll(".gf *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility === "visible" && (r.right > innerWidth + 0.5 || r.left < -0.5); }).length); log.push(`${tag} за краем ${edge}`);
      if (w < 834) { const b = p.locator(".gf h3 button"); await b.nth(0).click(); await b.nth(2).click(); await p.waitForTimeout(700); await p.evaluate(() => { const s = document.querySelector(".mds") ?? document.scrollingElement; s.scrollTop += document.querySelector(".gf-path").getBoundingClientRect().top - 90; }); await p.waitForTimeout(500); await snap("foot-open"); log.push(...await rel(".gf section.on", 3), ...await rel(".gf section.on li a", 3)); }
    }
    if (want.has("page")) {   // вся страница по экрану
      const H = await p.evaluate(() => (document.querySelector(".mds") ?? document.scrollingElement).scrollHeight), step = Math.round(h * 0.9); let k = 0; log.push(`${tag} высота ${H}, экранов ${(H / h).toFixed(1)}`);
      for (let y = 0; y < H - h * 0.2 && k < Number(process.env.MAX || 110); y += step, k++) { await roll(y); await p.waitForTimeout(900); await snap(`p${String(k).padStart(2, "0")}`); }
    }
    await p.close();
  }
  await c.close();
}
fs.writeFileSync(`${OUT}/log.txt`, log.join("\n")); console.log(log.filter((x) => /ОШИБКА|высота|клавиши|ссылок|за краем/.test(x)).join("\n")); await b.close(); srv.kill(); process.exit(0);
