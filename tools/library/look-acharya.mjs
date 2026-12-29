/** Вторая полка библиотеки глазами читателя: node look-acharya.mjs <dist> <хранилище> <экран>. Снимки и проверки в out/. */
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import pw from "playwright";
const [dist, store, dev] = process.argv.slice(2), ROOTS = /^(\/ru)?\/(prabhupada|acharya)-books(\/|$)/;
const DEV = { iphone: [402, 874, 3, true], ipad: [834, 1194, 2, true], mac: [1440, 900, 2, false] }, [w, h, scale, touch] = DEV[dev];
const CT = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".webp": "image/webp" };
const srv = http.createServer((q, r) => { const p = decodeURIComponent(new URL(q.url, "http://x").pathname); let f = p.startsWith("/media/library/") ? path.join(store, p.slice(7)) : path.join(dist, p); if (ROOTS.test(p)) f = path.join(dist, "library.html"); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end("нет"); return; } r.writeHead(200, { "content-type": CT[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
const O = `http://localhost:${srv.address().port}`, b = await pw.webkit.launch(), log = [], ok = (v, s) => log.push(`${v ? "✓" : "✗"} ${s}`); fs.mkdirSync("out", { recursive: true });
const open = async (scheme) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, hasTouch: touch, colorScheme: scheme, reducedMotion: "reduce" }), p = await c.newPage(); p.on("pageerror", (e) => ok(false, "ошибка: " + e.message.slice(0, 200))); p.on("response", (r) => { if (r.status() >= 400 && !/\/api\//.test(r.url())) ok(false, `${r.status()} ${r.url().slice(O.length)}`); }); return p; };
const go = async (p, u) => { await p.goto(O + u, { waitUntil: "load" }); await p.waitForFunction(() => (document.querySelector("#root")?.innerText || "").trim().length > 40, null, { timeout: 12000 }).catch(() => ok(false, "пусто " + u)); await p.waitForTimeout(1100); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "не шире экрана " + u); };
const shot = (p, n) => p.screenshot({ path: `out/${dev}-${n}.png` });
const slugs = JSON.parse(fs.readFileSync(path.join(store, "library/slugs.json"), "utf8"));
try {
  for (const [l, R] of [["en", "/acharya-books"], ["ru", "/ru/acharya-books"]]) {
    const p = await open("light"); await go(p, R); await shot(p, `${l}-1-shelf`); ok(await p.locator(".lib-grid article").count() === slugs.length, `${l}: книг ${await p.locator(".lib-grid article").count()}`);
    await p.evaluate(() => { const m = document.querySelector(".lib-main"); m.scrollTop = m.scrollHeight; }); for (const x of await p.locator(".lib-more > button").all()) await x.click(); await p.waitForTimeout(300); await shot(p, `${l}-2-shelf-end`);
    for (const s of slugs) { await go(p, `${R}/${s}`); await shot(p, `${l}-3-${s}`); for (const [i, x] of (await p.locator("[data-book-tabs] button").all()).entries()) if (i) { await x.click(); await p.waitForTimeout(350); await shot(p, `${l}-3-${s}-tab${i}`); } await go(p, `${R}/${s}/1`); ok((await p.evaluate(() => document.body.innerText.length)) > 800, `${l} ${s}: глава читается`); await shot(p, `${l}-4-${s}-read`); }
    await go(p, R + "/search"); await p.locator("input").first().fill("Krishna"); await p.waitForSelector(".lib-hits", { timeout: 8000 }).then(() => ok(true, l + " поиск"), () => ok(false, l + " поиск")); await p.waitForTimeout(700); await shot(p, `${l}-5-search`);
    await go(p, l === "en" ? "/prabhupada-books" : "/ru/prabhupada-books"); ok((await p.locator(".lib-grid article").count()) >= 2 && /Prabhupāda|Шрилы Прабхупады/.test(await p.title()), l + " первая полка на месте: " + await p.title()); await shot(p, `${l}-6-first-shelf`); await p.context().close();
    const d = await open("dark"); await go(d, R); await shot(d, `${l}-dark-1`); await go(d, `${R}/${slugs[0]}/1`); await shot(d, `${l}-dark-2`); await d.context().close();
  }
} catch (e) { ok(false, "сорвалось: " + e.message.slice(0, 300)); }
fs.writeFileSync(`out/${dev}.txt`, log.join("\n") + "\n"); console.log(log.join("\n")); await b.close(); srv.close();
