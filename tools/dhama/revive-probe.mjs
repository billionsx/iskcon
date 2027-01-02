// Читалка на настоящих книгах: сосед из другой главы, место в главе после обновления, отмена «Поделиться», окно PDF; список учеников: поиск и смена языка.
import { webkit } from "playwright";
import fs from "node:fs";
const base = process.argv[2], LIVE = "https://mahabhava.com", out = []; const b = await webkit.launch(); fs.mkdirSync("out", { recursive: true });
const say = (s) => { out.push(s); console.log(s); }, path = (p) => new URL(p.url()).pathname;
const open = async ([w, h]) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, ignoreHTTPSErrors: true, serviceWorkers: "block" }), p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(String(e).slice(0, 120)));
  await c.route(/\/(media|api|content|cdn-cgi)\//, async (r) => { const u = new URL(r.request().url()); if (u.origin !== base) return r.continue(); if (base === LIVE && !/\/pdf/.test(u.pathname)) return r.continue(); if (/\/pdf/.test(u.pathname)) { await new Promise((k) => setTimeout(k, 6000)); return r.abort().catch(() => {}); } try { const a = await fetch(LIVE + u.pathname + u.search); await r.fulfill({ status: a.status, headers: { "content-type": a.headers.get("content-type") ?? "" }, body: Buffer.from(await a.arrayBuffer()) }); } catch { await r.abort().catch(() => {}); } });
  return [c, p];
};
const shot = (p, n) => p.screenshot({ path: `out/${n}.jpg`, type: "jpeg", quality: 65 });
const step = async (name, res, f) => { try { await f(); } catch (e) { res[name + " сорвалось"] = String(e).split("\n")[0].slice(0, 160); } };
const P = (l) => (l ? "/" + l : "");
const act = (p) => p.evaluate(() => { const a = document.activeElement; return (a?.textContent || a?.getAttribute("aria-label") || a?.tagName || "").trim().slice(0, 50); });
const trudy = async (l, size) => {
  const tag = `${size[0]}-${l || "en"}`, res = {}, [c, p] = await open(size);
  await step("труды", res, async () => {
    await p.goto(base + P(l) + "/acharya-books/works", { waitUntil: "load" }); const f = p.locator(".works input[type=search]"); await f.fill("harmonist"); await p.waitForTimeout(600);
    res["найдено"] = await p.locator(".works .list li:not([hidden])").count(); await shot(p, `trudy-${tag}`);
    await p.locator(".works .list li:not([hidden]) a").first().click(); await p.waitForTimeout(1500); res["труд"] = path(p); await shot(p, `trud-${tag}`);
    await p.goBack(); await p.waitForTimeout(1200); res["поиск после назад"] = await f.inputValue(); await p.locator(".find-clear").click(); await p.waitForTimeout(400); res["очищено"] = (await f.inputValue()) === ""; res["раскрыто"] = await p.locator(".works details[open]").count();
    await p.goto(base + P(l) + "/acharya-books/works/the-harmonist-shree-sajjanatoshani", { waitUntil: "load" }); res["журнал"] = await p.locator(".soon").first().innerText().catch(() => ""); await shot(p, `zhurnal-${tag}`);
  });
  if (p.errs.length) res["ошибки"] = p.errs; say(`труды ${l || "en"} ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
const spisok = async (l, size) => {
  const tag = `${size[0]}-${l || "en"}`, res = {}, [c, p] = await open(size);
  await step("ученики", res, async () => {
    await p.goto(base + P(l) + "/disciples", { waitUntil: "load" }); await p.waitForTimeout(1500); await p.locator("#years, #pick").first().scrollIntoViewIfNeeded(); await p.waitForTimeout(500); await shot(p, `gody-${tag}`);
    res["узкие столбцы"] = await p.evaluate(() => [...document.querySelectorAll("#bars button, #at ul button, .g li button")].filter((x) => x.getClientRects().length && x.getBoundingClientRect().width < 43.5).length); res["вширь"] = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await p.fill("#q", "das"); if (l) await p.fill("#q", "кришна"); else await p.fill("#q", "krsna"); await p.waitForTimeout(1200); const n = () => p.locator("#hits [data-i]").count(); res["строк"] = await n();
    await p.locator("#more").click(); await p.waitForTimeout(600); res["после ещё"] = await n(); await p.reload({ waitUntil: "load" }); await p.waitForTimeout(1800); res["после обновления"] = await n();
    await p.fill("#q", l ? "Сатсварупа" : "Satsvarupa"); await p.waitForTimeout(900); await p.locator("#hits [data-i]").first().click(); await p.waitForTimeout(900); await p.evaluate(() => { const w = document.querySelector("#who"); w.scrollTop = w.scrollHeight; }); await p.waitForTimeout(400); res["окно"] = await p.locator("#who[open]").count(); await shot(p, `niz-${tag}`);
  });
  if (p.errs.length) res["ошибки"] = p.errs; say(`ученики ${l || "en"} ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
const prilozhenie = async (size) => {
  const tag = size[0], res = {}, [c, p] = await open(size);
  await step("центр", res, async () => {
    await p.goto(base + "/iskcon/centers", { waitUntil: "load" }); const cards = p.locator("article"); await cards.first().waitFor({ timeout: 20000 }); const ids = await p.evaluate(async () => (await (await fetch("/api/places?kind=centre&limit=3")).json()).items?.map((x) => x.id)); res["карточек"] = await cards.count();
    const more = p.getByRole("button", { name: /^Показать ещё/ }); await more.scrollIntoViewIfNeeded(); await more.click(); await p.waitForTimeout(2500); res["после ещё"] = await cards.count(); await shot(p, `centry-${tag}`);
    await p.goto(base + "/place/" + encodeURIComponent(ids[1]), { waitUntil: "load" }); await p.waitForTimeout(4000); res["карточка по адресу"] = path(p); res["вкладка"] = await p.locator("h2").allInnerTexts().then((x) => x.slice(0, 3)); await shot(p, `mesto-${tag}`);
  });
  await step("поиск", res, async () => {
    await p.goto(base + "/search", { waitUntil: "load" }); const f = p.getByPlaceholder("Поиск по всему приложению"); await f.waitFor({ timeout: 15000 }); await f.fill("Маяпур"); await p.waitForTimeout(3000); await shot(p, `poisk-${tag}`);
    await p.keyboard.press("ArrowDown"); await p.waitForTimeout(200); await p.keyboard.press("Enter"); await p.waitForTimeout(2500); res["Enter ведёт"] = path(p); await p.goBack(); await p.waitForTimeout(2500); res["назад"] = path(p); res["запрос цел"] = await f.inputValue().catch(() => "нет поля");
  });
  await step("календарь", res, async () => {
    await p.goto(base + "/calendar", { waitUntil: "load" }); await p.waitForTimeout(4000); await p.getByRole("tab", { name: "Праздники" }).first().click(); await p.waitForTimeout(800); await shot(p, `kalendar-${tag}`); res["адрес"] = path(p); res["нажат"] = await p.getByRole("tab", { name: "Праздники" }).first().getAttribute("aria-selected").catch(() => "");
    const ev = p.locator("button").filter({ hasText: /явлени|уход|Явлени|Уход/i }); res["событий"] = await ev.count(); if (await ev.count()) { await ev.first().scrollIntoViewIfNeeded(); await ev.first().click(); await p.waitForTimeout(2500); res["событие ведёт"] = path(p); if (path(p) !== "/calendar") { await p.goBack(); await p.waitForTimeout(3500); res["после назад"] = path(p); res["отбор цел"] = await p.getByRole("tab", { name: "Праздники" }).first().getAttribute("aria-selected"); } }
  });
  if (p.errs.length) res["ошибки"] = p.errs; say(`приложение ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
const reader = async (l, size) => {
  const L = l ? "/" + l : "", B = L + "/prabhupada-books/bhagavad-gita", tag = `${size[0]}-${l || "en"}`, res = {}, [c, p] = await open(size);
  const next = () => p.getByRole("button", { name: /^(Вперёд|Next)$/ }).last(), up = () => p.getByRole("button", { name: /^(К главе|Chapter)$/ }).last();
  await step("сосед", res, async () => {
    await p.goto(base + B + "/2/72", { waitUntil: "load" }); await next().waitFor({ timeout: 20000 }); await p.waitForTimeout(1200); await next().click(); await p.waitForTimeout(2500);
    res["2.72 → дальше"] = path(p); res["заголовок"] = await p.locator("h1").first().innerText().catch(() => "?"); await shot(p, `sosed-${tag}`);
    await up().click(); await p.waitForTimeout(1500); res["к главе"] = path(p);
  });
  await step("место", res, async () => {
    const at = () => p.evaluate(() => { const r = [...document.querySelectorAll(".rd-chapter [data-vref]")].find((x) => x.getBoundingClientRect().bottom > 130); return r ? [r.dataset.vref, Math.round(r.getBoundingClientRect().top)] : null; });
    await p.goto(base + B + "/2", { waitUntil: "load" }); await p.locator(".rd-chapter [data-vref]").nth(30).waitFor({ timeout: 20000 }); await p.waitForTimeout(800);
    await p.mouse.move(size[0] / 3, size[1] / 2); for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, 400); await p.waitForTimeout(120); } await p.waitForTimeout(1600);
    res["было"] = await at(); await p.reload({ waitUntil: "load" }); await p.locator(".rd-chapter [data-vref]").nth(30).waitFor({ timeout: 20000 }); await p.waitForTimeout(3000); res["после обновления"] = await at();
  });
  await step("поделиться", res, async () => {
    await p.goto(base + B + "/2/13", { waitUntil: "load" }); await next().waitFor({ timeout: 20000 }); await p.waitForTimeout(1200);
    await p.evaluate(() => { window.__w = 0; Object.defineProperty(navigator, "share", { configurable: true, value: async () => { window.__s = 1; throw new DOMException("x", "AbortError"); } }); Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => { window.__w++; } } }); });
    await p.getByRole("button", { name: /^(Ещё|More)$/ }).last().click(); await p.waitForTimeout(500); await p.getByText(/^(Поделиться|Share)$/).last().click(); await p.waitForTimeout(700);
    res["поделиться вызвано"] = await p.evaluate(() => window.__s ?? 0); res["в буфер"] = await p.evaluate(() => window.__w); res["фокус"] = await p.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.tagName);
  });
  await step("пдф", res, async () => {
    await p.goto(base + B, { waitUntil: "load" }); await p.waitForTimeout(3000); await p.getByRole("button", { name: /^(Ещё|More)$/ }).last().click(); await p.waitForTimeout(500); await p.getByText(/^(Скачать PDF|Download PDF)$/).last().click(); await p.waitForTimeout(1500);
    res["окно пдф"] = await p.locator("dialog.lib-pdf-dialog").count(); await shot(p, `pdf-${tag}`);
  });
  if (p.errs.length) res["ошибки"] = p.errs; say(`читалка ${l || "en"} ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
const ALL = [[390, 844], [820, 1180], [1440, 900]];
for (const s of ALL) await Promise.all([reader("ru", s), reader("", s), prilozhenie(s), spisok("ru", s), spisok("", s), trudy("ru", s)]);
fs.writeFileSync("out/itog.txt", out.join("\n") + "\n"); await b.close();
