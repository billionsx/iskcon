/**
 * Библиотека глазами читателя до выпуска: снимки и проверка дел в Safari и Chrome. node look.mjs <dist> <хранилище> <экран> [chrome]
 * LIVE=https://… — те же дела на живом сайте и проверка, что русская запись звучит.
 * Сервер отдаёт сборку и файлы хранилища по адресам сайта. Итог — out/<экран>-*.png и out/<экран>.txt; «✗» — дело не сделано.
 */
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import pw from "playwright";
const [dist, store, dev, eng] = process.argv.slice(2);
const DEV = { iphone: [402, 874, 3, true], se: [375, 667, 2, true], ipad: [834, 1194, 2, true], ipadl: [1194, 834, 2, true], mac: [1440, 900, 2, false], half: [735, 860, 2, false], wide: [1920, 1080, 1, false] };
const [w, h, scale, touch] = DEV[dev], tag = dev + (eng ? "-chrome" : ""), CT = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".webp": "image/webp" };
const srv = http.createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, "http://x").pathname); let f = p.startsWith("/media/library/") ? path.join(store, p.slice(7)) : path.join(dist, p);
  if (/^(\/ru)?\/prabhupada-books(\/|$)/.test(p)) f = path.join(dist, "library.html");
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end("нет"); return; }
  r.writeHead(200, { "content-type": CT[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r);
}).listen(0);
const LIVE = process.env.LIVE, O = LIVE || `http://localhost:${srv.address().port}`; fs.mkdirSync("out", { recursive: true });
const b = await pw[eng ? "chromium" : "webkit"].launch(), log = [], ok = (v, s) => log.push(`${v ? "✓" : "✗"} ${s}`);
const page = async (scheme = "light") => {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, hasTouch: touch, isMobile: touch && !!eng, colorScheme: scheme, reducedMotion: "reduce" });
  const p = await c.newPage(); p.on("pageerror", (e) => ok(false, "ошибка на странице: " + e.message.slice(0, 300))); p.on("console", (m) => { if (m.type() === "error" && !/favicon|404/.test(m.text())) log.push("· " + m.text().slice(0, 200)); });
  p.on("response", (r) => { if (r.status() >= 400 && !/\/api\//.test(r.url())) ok(false, `${r.status()} ${r.url().slice(O.length)}`); }); return p;
};
const wait = (p, ms = 450) => p.waitForTimeout(ms), shot = async (p, n) => { await wait(p); await p.screenshot({ path: `out/${tag}-${n}.png` }); };
const go = async (p, u) => { await p.goto(O + u, { waitUntil: "load" }); await p.waitForSelector(".lib > *, .lib-paper", { timeout: 20000 }).catch(() => ok(false, "пустая страница " + u)); await wait(p, 900); if (!u.startsWith("/ru")) await noRu(p, u); };
/* английская страница без русских слов: текст, подписи кнопок, заголовок окна; выбор языка не в счёт */
const noRu = async (p, u) => { const x = await p.evaluate(() => { const r = /[а-яё]{2,}/i, out = r.test(document.title) ? [document.title] : [], t = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
  for (let e = t.nextNode(); e; e = t.nextNode()) { if (e.closest("script,style,noscript,[hreflang=ru],a[href^='/ru']")) continue; for (const a of ["aria-label", "alt", "title", "placeholder"]) if (r.test(e.getAttribute(a) ?? "")) out.push(a + "=" + e.getAttribute(a)); for (const n of e.childNodes) if (n.nodeType === 3 && r.test(n.data)) out.push(n.data.trim()); }
  return [...new Set(out)].slice(0, 6); }); if (x.length) ok(false, "русские слова на английской странице " + u + ": " + x.join(" | ")); };
const wideText = (p, n) => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1).then((x) => ok(!x, `${n}: ничего не шире экрана`));
const see = (p, sel, n, t = 6000) => p.waitForSelector(sel, { timeout: t }).then(() => ok(true, n)).catch(() => ok(false, n));
try {
  for (const [l, R, W] of [["en", "/prabhupada-books", { fav: "Add to favorites", more: "More", next: "Next" }], ["ru", "/ru/prabhupada-books", { fav: "В избранное", more: "Ещё", next: "Вперёд" }]]) {
    const p = await page();
    /* читал и слушал по-русски, потом открыл английскую: место чтения, избранное и заметка сохранены русскими */
    await p.addInitScript(() => { if (localStorage.getItem("seed")) return; const put = (k, v) => localStorage.setItem("mdb:" + k, JSON.stringify(v)), at = Date.now(); localStorage.setItem("seed", "1");
      put("iol.player.v2", { kind: "book", book: "noi", scope: null, mode: "plain", chapter: 1, index: 0, file: null, time: 5, rate: 1 });
      put("iol:reading:v2", { iso: { work: "iso", ref: "iso.1.2", label: "Мантра вторая", href: "/sri-isopanisad/1/2", kind: "verse", chapters: { 1: { frac: 0.4, w: 19 } }, total: 1, totalWeight: 19, posFrac: 0, at }, noi: { work: "noi", ref: "noi.preface", label: "Предисловие", href: "/nectar-of-instruction/preface", kind: "prose", chapters: {}, total: 1, totalWeight: 11, posFrac: 0, at: at - 1 } });
      put("fav:book:iso", { ts: at, t: "Шри Ишопанишад", s: "", h: "/sri-isopanisad" }); put("fav:verse:noi/noi.1.3", { ts: at, t: "Нектар наставлений", s: "Глава 1 · Текст 3", h: "/nectar-of-instruction/1/3" }); put("fav:chapter:noi/noi.preface", { ts: at, t: "Предисловие", s: "Нектар наставлений", h: "/nectar-of-instruction/preface" });
      put("note:seed", { id: "seed", title: "Note", body: "<p>Note</p>", plain: "Note", kind: "verse", ref: "verse:noi/noi.1.3", srcTitle: "Нектар наставлений", srcSubtitle: "Глава 1 · Текст 3", srcHref: "/nectar-of-instruction/1/3", createdAt: at, updatedAt: at }); });
    await go(p, R); await shot(p, `${l}-1-shelf`); await wideText(p, l + " полка");
    if (w < 834) { await p.locator(".gn-burger").click(); await wait(p, 900); ok(await p.locator(".gn-top").first().isVisible(), l + " меню сайта открывается"); await shot(p, `${l}-0-menu`); await p.locator(".gn-burger").click(); await wait(p, 700); }
    else { await p.locator(".gn-item:nth-child(2) .gn-more").focus(); await p.keyboard.press("Enter"); await wait(p, 900); ok(await p.locator(".gn.open").count() === 1, l + " меню сайта открывается"); await shot(p, `${l}-0-menu`); await p.keyboard.press("Escape"); await wait(p, 600); }
    await p.evaluate(() => document.querySelector(".nx").scrollIntoView()); await wait(p, 1200); await shot(p, `${l}-0-next`); ok(await p.locator(".nx a").count() > 3, l + " внизу полки есть переход дальше");
    await p.evaluate(() => document.querySelector(".gf").scrollIntoView()); await shot(p, `${l}-0-foot`); await wideText(p, l + " подвал"); ok(await p.evaluate(() => [...document.querySelectorAll(".gf a, .gf h3")].filter((x) => x.offsetParent).every((x) => x.getBoundingClientRect().right <= innerWidth + 1)), l + " подвал виден целиком"); await p.evaluate(() => { document.querySelector(".lib-main").scrollTop = 0; });
    ok(await p.evaluate(() => [...document.querySelectorAll(".lib-grid article")].every((c) => { const j = c.querySelector(".lib-jacket img")?.getBoundingClientRect(); return !j || [...c.querySelectorAll("button[aria-pressed], h3")].every((x) => { const r = x.getBoundingClientRect(); return r.left >= j.right || r.top >= j.bottom || r.right <= j.left; }); })), l + " обложки не заходят под кнопки и название");
    ok(await p.locator(".lib-grid article").count() >= 2, `${l} полка: книг ${await p.locator(".lib-grid article").count()}`);
    await p.evaluate(() => { const m = document.querySelector(".lib-main"); m.scrollTop = m.scrollHeight; }); for (const x of await p.locator(".lib-more > button").all()) await x.click(); await shot(p, `${l}-2-shelf-end`);
    await go(p, R + "/nectar-of-instruction"); await see(p, ".bk", l + " страница книги"); await shot(p, `${l}-3-book`); await wideText(p, l + " книга"); await p.evaluate(() => document.querySelector(".nx").scrollIntoView()); await wait(p, 1200); await shot(p, `${l}-3-book-next`); ok(await p.locator(".gn, .nx, .gf").count() === 3, l + " на странице книги меню, переход и подвал"); await p.evaluate(() => { document.querySelector(".lib-main").scrollTop = 0; });
    for (const [i, x] of (await p.locator("[data-book-tabs] button").all()).entries()) if (i) { await x.click(); await shot(p, `${l}-4-tab${i}`); }
    await go(p, R + "/nectar-of-instruction/1"); await see(p, ".rd-chapter", l + " глава"); await shot(p, `${l}-5-chapter`); await wideText(p, l + " глава");
    await go(p, R + "/nectar-of-instruction/1/2"); await see(p, ".rd-verse", l + " стих"); await wait(p, 700); await shot(p, `${l}-6-verse`); await wideText(p, l + " стих");
    const has = await p.evaluate(() => document.querySelector(".rd-verse")?.innerText.length ?? 0); ok(has > 3000, `${l} стих с комментарием: ${has} знаков`);
    await p.locator(`.rd-verse [aria-label="${W.fav}"]`).first().click(); await wait(p);
    await p.locator(`.rd-verse [aria-label="${W.more}"]`).first().click(); await see(p, ".bms-sheet", l + " меню стиха"); await shot(p, `${l}-7-menu`);
    await p.locator(".bms-sheet button").first().click(); await wait(p, 900); ok(/\/note\//.test(p.url()), l + " заметка из стиха: " + p.url().slice(O.length)); await shot(p, `${l}-8-note`);
    await go(p, R + "/favorites"); ok((await p.locator(".rd-tab").innerText().catch(() => "")).length > 40, l + " избранное хранит стих"); await shot(p, `${l}-9-favorites`);
    await go(p, R + "/notes"); await shot(p, `${l}-10-notes`);
    await go(p, R + "/search"); await p.locator("input").first().fill(l === "en" ? "tongue" : "язык"); await see(p, ".lib-hits", l + " поиск по текстам"); await wait(p, 900); await shot(p, `${l}-11-search`);
    await p.locator(".lib-hit").first().click(); await wait(p, 1200); ok(p.url().split("/").length > 6, l + " из поиска в книгу: " + p.url().slice(O.length)); await shot(p, `${l}-12-from-search`);
    await go(p, R); ok(await p.locator(".lib-today section").count() >= 1, l + " на полке стоит «Продолжить чтение» или цель"); await shot(p, `${l}-13-shelf-after`);
    if (l === "en") { await go(p, R + "/beyond-birth-and-death/1"); await see(p, ".rd-chapter .rd-p", "en проза"); await shot(p, "en-14-prose"); await go(p, R + "/sri-isopanisad/1/invocation"); await see(p, ".rd-verse", "en мантра"); await shot(p, "en-15-mantra"); }
    if (l === "en") { await go(p, R + "/nectar-of-devotion"); await wait(p, 2500); ok(!(await p.locator(".mini-player").count()), "en русская запись не всплывает"); await noRu(p, "книга через три секунды"); }
    if (l === "ru") { await wait(p, 2500); const n = await p.locator(".mini-player").count(); if (LIVE) { ok(n === 1, "ru плеер помнит запись"); ok(/Нектар наставлений/.test(await p.locator(".mini-player").innerText().catch(() => "")), "ru в плеере стоит название книги");
      const o = await p.context().newPage(); await go(o, R + "/bhagavad-gita/2"); await wait(o, 3000); ok(!(await o.locator(".mini-player").count()), "ru на странице другой книги запись не всплывает"); await shot(o, "ru-15-other-book"); await go(o, R + "/nectar-of-instruction/1"); await wait(o, 3000); ok(await o.locator(".mini-player").count() === 1, "ru на странице своей книги плеер стоит"); await shot(o, "ru-15-own-book"); await o.close(); }
      const c = await p.evaluate((n) => { const s = document.querySelector(".app-shell"); if (!n) { const d = document.createElement("div"); d.className = "mini-player"; d.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);width:calc(100% - 24px);max-width:456px;height:58px;bottom:12px"; s.append(d); } const r = document.querySelector(".mini-player").getBoundingClientRect(), m = document.querySelector(".lib-main").getBoundingClientRect(); return { off: Math.round(r.left + r.width / 2 - m.left - m.width / 2), left: r.left - m.left, right: m.right - r.right }; }, n);
      ok(Math.abs(c.off) <= 1 && c.left >= 0 && c.right >= 0, `ru плеер стоит по середине страницы: сдвиг ${c.off}`); await shot(p, "ru-14-player");
      if (n) { const bg = () => p.evaluate(() => getComputedStyle(document.querySelector(".mini-player > div")).backgroundColor); const a = await bg(); await p.evaluate(() => document.documentElement.setAttribute("data-theme", "dark")); await wait(p); const z = await bg(); ok(a.startsWith("rgb(") && z.startsWith("rgb(") && a !== z, `ru плеер непрозрачен: ${a}, ${z}`); await shot(p, "ru-14-player-dark"); await p.evaluate(() => document.documentElement.setAttribute("data-theme", "light")); } }
    const links = await p.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"))); const far = [...new Set(links)].filter((x) => !x.startsWith("/") && !/^https:\/\/(www\.instagram\.com|t\.me)\//.test(x)); ok(!far.length, l + " ссылки ведут только по сайту Дхамы и в её каналы: " + far.slice(0, 6).join(" "));
    ok(links.filter((x) => (l === "ru" ? /^\/ru(\/|$)/ : /^\/(?!ru(\/|$))/).test(x)).length > 20, l + " с полки есть путь на страницы сайта на своём языке");
    await p.context().close();
    const d = await page("dark"); await go(d, R); await shot(d, `${l}-dark-1`); await go(d, R + "/nectar-of-instruction"); await shot(d, `${l}-dark-2`); await go(d, R + "/nectar-of-instruction/1/1"); await shot(d, `${l}-dark-3`); await d.context().close();
    const t = await page(); await t.setViewportSize({ width: 820, height: 1160 }); await go(t, R + "/print?work=noi&pdf=chapter&n=1&cover=1"); ok(await t.waitForFunction("window.__pdfReady===true", null, { timeout: 20000 }).then(() => 1, () => 0), l + " печать главы готова"); if (dev === "mac") await t.screenshot({ path: `out/${tag}-${l}-print.png`, clip: { x: 0, y: 0, width: 820, height: 2400 }, fullPage: true }); await t.context().close();
    /* новые книги перед выпуском: обложка и оглавление, первая и средняя глава */
    if (process.env.BOOKS) for (const slug of process.env.BOOKS.split(" ").filter((x) => x.startsWith(l + "/")).map((x) => x.slice(3))) {
      const g = await page(); await go(g, `${R}/${slug}`); await shot(g, `new-${l}-${slug}-1`);
      const toc = await g.evaluate(async () => { const x = performance.getEntriesByType("resource").map((e) => e.name).find((e) => /toc\.json/.test(e)); const t = await (await fetch(x)).json(); return (t.chapters ?? t.divisions.flatMap((d) => d.chapters)).map((c) => c.number); });
      for (const [i, n] of [toc[0], toc[1], toc[toc.length >> 1], toc.at(-1)].entries()) { await go(g, `${R}/${slug}/${n}`); await shot(g, `new-${l}-${slug}-${i + 2}`); ok((await g.evaluate(() => document.body.innerText.length)) > 300, `${l} ${slug}/${n} открывается`); }
      await g.context().close();
    }
    if (LIVE && l === "ru") for (const slug of ["nectar-of-instruction", "nectar-of-devotion", "sri-isopanisad"]) {
      const g = await page(); await g.addInitScript(() => { const A = window.Audio; window.__a = []; window.Audio = function (...x) { const a = new A(...x); window.__a.push(a); return a; }; });
      await go(g, `${R}/${slug}/1`); await g.locator('.rd-page [aria-label="Слушать"]').last().click({ timeout: 5000 }).catch(() => ok(false, `${slug}: нет кнопки «Слушать»`)); await wait(g, 12000);
      const t = await g.evaluate(() => Math.max(0, ...window.__a.map((a) => a.currentTime))); ok(t > 1, `ru запись «${slug}» звучит: ${t.toFixed(1)} с`); await shot(g, `ru-play-${slug}`); await g.context().close();
    }
    if (process.env.BOOKS?.includes(l + "/bhagavad-gita")) { const g = await page(); for (const [i, x] of ["2/13", "11/10-11", "18/66"].entries()) { await go(g, `${R}/bhagavad-gita/${x}`); await see(g, ".rd-verse", `${l} Гита ${x}`); await shot(g, `new-${l}-gita-${i + 1}`); } await g.context().close(); }
    /* файл кода не пришёл (src/ui/guard.js): одна перезагрузка, потом экран с кнопкой, без круга */
    for (const [n, u, kill] of LIVE ? [] : [["файл пропал", R, 99], ["файл пропал один раз", R, 1]]) {
      const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale }), g = await c.newPage(); let loads = 0, left = kill;
      g.on("domcontentloaded", () => loads++);
      await g.route(/\/assets\/library-[^/]*\.js/, (r) => (left-- > 0 ? r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html>" }) : r.continue()));
      await g.goto(O + u); await g.waitForTimeout(5000); const text = await g.evaluate(() => document.body.innerText);
      if (kill > 1) { ok(loads === 2 && /Обновить|Refresh/.test(text), `${l} ${n}: загрузок ${loads}, на экране «${text.slice(0, 60).replace(/\n/g, " · ")}»`); await g.screenshot({ path: `out/${tag}-${l}-lost.png` }); }
      else ok(loads === 2 && /Śrīla Prabhupāda|Шрилы Прабхупады/.test(text), `${l} ${n}: страница поправилась сама, загрузок ${loads}`);
      await c.close();
    }
  }
} catch (e) { ok(false, "проверка оборвалась: " + String(e).slice(0, 400)); }
fs.writeFileSync(`out/${tag}.txt`, log.join("\n") + "\n"); console.log(log.join("\n")); await b.close(); srv.close();
process.exit(log.some((x) => x[0] === "✗") ? 1 : 0);
