// Сколько секунд от открытия страницы до меню и до прокрутки на медленной связи. Слово владельца 02.01.2027: «при загрузке главной страницы проходит
// примерно 20 секунд прежде чем появится меню и возможность прокручивать». Страница открывается без кэша, связь сужена до заданной скорости.
//   node first-menu.mjs <начало адреса> <webkit|chromium> <ширина> <высота> <кбит/с> <адреса через запятую> [предел, с]
//   node first-menu.mjs https://localhost:8787 chromium 1440 900 1500 /ru,/ 3
// Связь сужается одинаково в обоих движках, на уровне запросов: у WebKit другого способа нет. Все ответы делят одну полосу поровну (как потоки одного
// соединения), у каждого запроса задержка 150 мс, размер считается сжатым. Начало адреса не mahabhava.com — снимки и данные берутся с живого сайта.
// Итог по каждой странице: когда видно меню, когда оно отвечает на нажатие, когда страница листается, когда встала живая страница и сохранила ли она
// место, до которого читатель успел долистать. Предел задан — меню или прокрутка позже него считаются замечанием (код выхода 1).
import { webkit, chromium } from "playwright"; import { gzipSync } from "node:zlib";
const [base, eng, W, H, kbit = "1500", list = "/ru", limit = "0"] = process.argv.slice(2), touch = +W < 1069, RATE = (+kbit * 1000) / 8, LAG = 150, STEP = 40; let bad = 0;
const b = await (eng === "webkit" ? webkit : chromium).launch({ args: eng === "webkit" ? [] : ["--ignore-certificate-errors"] });

/** Одна полоса на все ответы: каждые 40 мс её доля достаётся каждому идущему ответу поровну. */
const going = new Set(); const pump = setInterval(() => { const n = going.size; if (!n) return; const share = (RATE * STEP) / 1000 / n; for (const t of going) { t.left -= share; if (t.left <= 0) { going.delete(t); t.done(); } } }, STEP);
const through = (bytes) => new Promise((done) => { setTimeout(() => going.add({ left: bytes, done }), LAG); });
const wire = (type, body) => (/text|javascript|json|svg|xml/.test(type) ? gzipSync(body).length : body.length) + 300;

const probe = () => {
  const T = (window.__t = { menu: 0, works: 0, scroll: 0, live: 0 }), now = () => Math.round(performance.now());
  const shown = (x) => { if (!x) return false; const r = x.getBoundingClientRect(), c = getComputedStyle(x); return r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < innerHeight && c.visibility === "visible" && c.display !== "none" && +c.opacity > 0.5; };
  const look = () => {
    const first = document.getElementById("first"), live = document.querySelector(".mds:not(#first)"), page = first ?? live, S = page ?? document.scrollingElement;
    if (!T.menu && page) { const bar = page.querySelector(".gn .gn-bar"), item = innerWidth >= 834 ? page.querySelector(".gn .gn-top") : page.querySelector(".gn .gn-burger"); if (shown(bar) && shown(item)) T.menu = now(); }
    if (!T.works && ((first && first.__menu) || (!first && live && live.querySelector(".gn") && live.querySelector(".mds-main")?.children.length))) T.works = now();
    if (!T.scroll && S && S.scrollHeight > innerHeight * 1.5) { const was = S.scrollTop; S.scrollTop = was + 1; if (S.scrollTop > was) T.scroll = now(); S.scrollTop = was; }
    if (!T.live && !first && live && live.querySelector(".mds-main")?.children.length) T.live = now();
    if (!T.live) setTimeout(look, 50);
  };
  new MutationObserver(() => { if (document.body) look(); }).observe(document, { childList: true, subtree: true }); setTimeout(look, 0);
};

for (const at of list.split(",")) {
  const c = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 2, isMobile: touch && eng !== "firefox", hasTouch: touch, ignoreHTTPSErrors: true, serviceWorkers: "block" }), p = await c.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message.slice(0, 160)));
  let bytes = 0;
  await p.route("**/*", async (r) => {
    const u = new URL(r.request().url()), far = !/mahabhava\.com/.test(base) && u.origin === new URL(base).origin && /^\/(media|api)\//.test(u.pathname) && r.request().method() === "GET";
    try {
      let status, headers, body;
      if (far) { const a = await fetch("https://mahabhava.com" + u.pathname + u.search); status = a.status; headers = { "content-type": a.headers.get("content-type") ?? "" }; body = Buffer.from(await a.arrayBuffer()); }
      else { const a = await r.fetch(); status = a.status(); headers = a.headers(); body = await a.body(); }
      const n = wire(headers["content-type"] ?? "", body); bytes += n; await through(n); await r.fulfill({ status, headers, body });
    } catch { await r.abort().catch(() => {}); }
  });
  await p.addInitScript(probe);
  await p.goto(base + at, { waitUntil: "commit", timeout: 90000 }).catch((e) => errs.push(String(e).slice(0, 120)));
  /* читатель листает сразу, как только страница это позволяет: на два с половиной экрана вниз, и ждёт живую страницу */
  await p.waitForFunction(() => window.__t?.scroll > 0, null, { timeout: 90000 }).catch(() => {});
  const tag = `${eng}-${W}-${kbit}-${at.replace(/\W+/g, "_") || "home"}`; await p.waitForFunction(() => { const i = document.querySelector("#first img"); return !i || (i.complete && i.naturalWidth > 0); }, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(1500); if (!(await p.evaluate(() => window.__t?.live > 0))) await p.screenshot({ path: `shots/${tag}-1.jpg`, type: "jpeg", quality: 70 }).catch(() => {});
  const seat = await p.evaluate(() => { const f = document.getElementById("first"); if (!f) return null; f.scrollTop = innerHeight * 2.5; let at = null; for (const h of f.querySelectorAll(".mds-pre :is(h2, h3)")) { if (h.getBoundingClientRect().top > innerHeight * 0.5) break; at = h; } return at ? at.textContent.replace(/\s+/g, " ").trim() : ""; }).catch(() => null);
  if (!(await p.evaluate(() => window.__t?.live > 0))) await p.screenshot({ path: `shots/${tag}-2.jpg`, type: "jpeg", quality: 70 }).catch(() => {});
  await p.waitForFunction(() => window.__t?.live > 0, null, { timeout: 120000 }).catch(() => {}); await p.waitForTimeout(900);
  const t = await p.evaluate(() => window.__t).catch(() => ({ menu: 0, works: 0, scroll: 0, live: 0 }));
  const kept = seat === null ? "страница до скриптов не стояла" : seat === "" ? "заголовка над серединой не было" : await p.evaluate((key) => { const S = document.querySelector(".mds:not(#first)"), plain = (s) => (s ?? "").replace(/[\u2060\u00ad]/g, "").replace(/\s+/g, " ").trim().toLowerCase(), to = [...S.querySelectorAll(".mds-main [data-ch], .mds-main :is(h2, h3)")].find((x) => plain(x.dataset.ch) === plain(key) || plain(x.textContent) === plain(key)); if (!to) return `заголовка «${key.slice(0, 40)}» в живой странице нет, место по доле страницы: ${S.scrollTop > innerHeight ? "да" : "НЕТ"}`; const y = to.getBoundingClientRect().top; return y > -innerHeight * 0.5 && y < innerHeight ? "да" : `НЕТ (заголовок на ${Math.round(y)})`; }, seat).catch((e) => "? " + String(e).slice(0, 80));
  const sec = (ms) => (ms ? (ms / 1000).toFixed(1) + " с" : "НЕ ДОЖДАЛИСЬ"), cap = +limit * 1000, ok = t.menu > 0 && t.scroll > 0 && t.live > 0 && (!cap || (t.menu <= cap && t.scroll <= cap)) && !/НЕТ/.test(kept) && !errs.length; if (!ok) bad++;
  console.log(ok ? "ДА " : "НЕТ", eng, `${W}×${H}`, at, `${kbit} кбит/с`, "| меню видно", sec(t.menu), "| меню отвечает", sec(t.works), "| листается", sec(t.scroll), "| живая страница", sec(t.live), "| место сохранено:", kept, "| пришло", Math.round(bytes / 1024), "КБ", errs.join(" ; "));
  await c.close();
}
clearInterval(pump); await b.close(); console.log(bad ? `ЗАМЕЧАНИЙ ${bad}` : "МЕНЮ И ПРОКРУТКА: с первого кадра"); process.exit(bad ? 1 : 0);
