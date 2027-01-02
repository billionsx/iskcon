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
const shest = async (l, size) => {
  const tag = `${size[0]}-${l || "en"}`, res = {}, [c, p] = await open(size);
  await step("дхама", res, async () => {
    await p.goto(base + P(l) + "/disciples?step=4", { waitUntil: "load" }); await p.waitForTimeout(1800); await p.locator("#step-filter").scrollIntoViewIfNeeded(); await shot(p, `mdhama-${tag}`);
    res["знаков"] = await p.locator("#list .dhama-mark").count(); res["вширь"] = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); res["кнопок"] = await p.locator("#step-filter button").count();
    res["низкие кнопки"] = await p.evaluate(() => [...document.querySelectorAll("#step-filter button")].filter((x) => x.getBoundingClientRect().height < 43.5).length);
    await p.goto(base + P(l) + "/disciples", { waitUntil: "load" }); await p.waitForTimeout(1200); await p.fill("#q", l ? "Ямуна" : "Yamuna"); await p.waitForTimeout(900); res["Ямуна"] = (await p.locator("#hits .dhama-mark").allInnerTexts()).slice(0, 2); await p.locator("#hits li", { has: p.locator(".dhama-mark") }).first().locator("button").click(); await p.waitForTimeout(900); res["в окне"] = await p.locator("#who .dhama-mark").allInnerTexts(); await shot(p, `mokno-${tag}`);
  });
  if (p.errs.length) res["ошибки"] = p.errs; say(`проявленные ${l || "en"} ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
const foto = async (l, size) => {
  const tag = `${size[0]}-${l || "en"}`, res = {}, [c, p] = await open(size);
  await step("фото", res, async () => {
    await p.goto(base + P(l) + "/srila-prabhupada/photos", { waitUntil: "load" }); await p.waitForTimeout(2500); res["адрес"] = path(p); await shot(p, `foto-${tag}`);
    res["снимков"] = await p.locator(".ph-grid article").count(); res["без снимка"] = await p.locator(".ph-unavailable").count(); res["вширь"] = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); res["меню"] = await p.locator("nav.gn, .gn").count(); res["подвал"] = await p.locator("footer").count();
    await p.locator(".ph-tile").nth(3).click(); await p.waitForTimeout(2500); res["окно"] = await p.evaluate(() => { const i = document.querySelector(".ph-large"); return [i.naturalWidth, i.hidden, location.hash, document.querySelector(".ph-counter").innerText]; }); await shot(p, `fotookno-${tag}`);
    await p.locator(".ph-next").click(); await p.waitForTimeout(2000); res["дальше"] = await p.evaluate(() => location.hash); await p.goBack(); await p.waitForTimeout(800); res["закрыто"] = [await p.locator("dialog[open]").count(), path(p)];
    await p.locator(".ph-filter input").fill("214"); await p.waitForTimeout(900); res["поиск"] = await p.locator("#ph-count").innerText(); await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(700); await shot(p, `fotoniz-${tag}`);
  });
  if (p.errs.length) res["ошибки"] = p.errs; say(`фото ${l || "en"} ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
const vozvrat = async (size) => {
  const tag = size[0], res = {}, [c, p] = await open(size);
  for (const [q, name] of [["Бхагавад-гита", "книга"], ["душа вечна", "стих"]]) await step(name, res, async () => {
    await p.goto(base + "/search", { waitUntil: "load" }); const f = p.getByPlaceholder("Поиск по всему приложению"); await f.waitFor({ timeout: 15000 }); await f.fill(q); await p.waitForTimeout(3500); if (name === "книга") await shot(p, `pstr-${tag}`);
    const row = p.locator("[data-search-resume-key]").first(); res[name] = await row.getAttribute("data-search-resume-key"); await row.click(); await p.waitForTimeout(3000); res[name + " ведёт"] = path(p); await p.goBack(); await p.waitForTimeout(3500); res[name + " назад"] = [path(p), await f.inputValue().catch(() => "нет поля")];
  });
  await step("дубль", res, async () => { await p.goto(base + "/prabhupada-lilamrita", { waitUntil: "load" }); await p.waitForTimeout(3000); res["дубль ведёт"] = path(p); res["дубль имя"] = (await p.locator("h1,h2").allInnerTexts()).slice(0, 2); await shot(p, `dubl-${tag}`); });
  await step("архив", res, async () => { let down = true; await c.route(/\/api\/calendar\?past=1/, async (r) => { if (down) return r.fulfill({ status: 503, body: "" }); return r.fallback(); }); await p.goto(base + "/calendar/2019-05", { waitUntil: "load" }); await p.waitForTimeout(4000); res["архив адрес"] = path(p); const b2 = p.getByRole("button", { name: /^Повтор/ }); res["повтор есть"] = await b2.count(); await shot(p, `arhiv-${tag}`); down = false; if (await b2.count()) { await b2.first().click(); await p.waitForTimeout(4000); res["после повтора"] = await b2.count(); await shot(p, `arhivok-${tag}`); } });
  if (p.errs.length) res["ошибки"] = p.errs; say(`возврат ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
const sboy = async (l, size) => {
  const tag = `${size[0]}-${l || "en"}`, B = P(l) + "/prabhupada-books/bhagavad-gita", res = {}, [c, p] = await open(size); let down = true;
  await step("сбой", res, async () => {
    await c.route(/\/media\/library\/app\/bg\/.*\.json/, async (r) => (down ? r.fulfill({ status: 503, body: "" }) : r.fallback()));
    await p.goto(base + B + "/2/13", { waitUntil: "load" }); await p.waitForTimeout(4000); const b2 = () => p.getByRole("button", { name: /^(Повторить загрузку|Try again|Retry)/i }); res["повтор"] = await b2().count(); await shot(p, `sboy-${tag}`); down = false; if (await b2().count()) { await b2().last().click(); await p.waitForTimeout(4000); } res["после"] = [path(p), (await p.locator("h1").allInnerTexts()).slice(0, 1), await b2().count()]; await shot(p, `sboyok-${tag}`);
    await p.goto(base + B + "/2/999", { waitUntil: "load" }); await p.waitForTimeout(3000); await shot(p, `netst-${tag}`); res["нет стиха"] = path(p);
    await p.goto(base + P(l) + "/prabhupada-books/favorites", { waitUntil: "load" }); await p.waitForTimeout(1500); await shot(p, `izbr-${tag}`);
  });
  if (p.errs.length) res["ошибки"] = p.errs; say(`сбой ${l || "en"} ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
const sem = async (l, size) => {
  const tag = `${size[0]}-${l || "en"}`, res = {}, [c, p] = await open(size);
  await step("фото", res, async () => {
    await p.goto(base + P(l) + "/srila-prabhupada/photos", { waitUntil: "load" }); await p.waitForTimeout(2000); res["счёт"] = await p.locator("#ph-count").innerText(); res["группы"] = await p.locator(".ph-groups").innerText(); await shot(p, `s-foto-${tag}`);
    const f = p.locator(".ph-filter input"); await f.fill(l ? "Париж" : "Paris"); await p.waitForTimeout(1500); res["Париж"] = await p.locator("#ph-count").innerText(); res["пусто"] = await p.locator(".ph-unavailable").count(); await shot(p, `s-parizh-${tag}`);
    await p.locator(".ph-tile").nth(1).click(); await p.waitForTimeout(2500); res["окно"] = await p.evaluate(() => [document.querySelector(".ph-large").naturalWidth, location.hash, document.querySelector(".ph-cap").innerText.replace(/\s+/g, " ")]); await shot(p, `s-okno-${tag}`); await p.goBack(); await p.waitForTimeout(700); res["назад"] = [await f.inputValue(), await p.locator("dialog[open]").count()];
  });
  await step("404", res, async () => { await p.goto(base + P(l) + "/srila-prabhupada/no-such-page-x", { waitUntil: "load" }); await p.waitForTimeout(1200); await shot(p, `s-404-${tag}`); await p.fill("#missing-query", "Маяпур"); await p.locator(".missing-search button").click(); await p.waitForTimeout(3500); res["404 ведёт"] = path(p); res["404 запрос"] = await p.getByPlaceholder("Поиск по всему приложению").inputValue().catch(() => "нет"); await p.goBack(); await p.waitForTimeout(1500); res["404 назад"] = await p.inputValue("#missing-query").catch(() => "нет"); });
  await step("место", res, async () => { const B = P(l) + "/prabhupada-books/bhagavad-gita"; await p.goto(base + B + "/2", { waitUntil: "load" }); await p.locator(".rd-chapter [data-vref]").nth(30).waitFor({ timeout: 20000 }); await p.evaluate((h) => { Object.keys(localStorage).filter((k) => k.includes("reading:v3")).forEach((k) => localStorage.removeItem(k)); localStorage.setItem("mdb:iol:reading:v2", JSON.stringify({ bg: { work: "bg", ref: "bg.4", label: "4", href: h + "/4", kind: "chapter", chapters: {}, total: 18, totalWeight: 700, posFrac: .5, at: Date.now() } })); }, B); await p.goto(base + P(l) + "/prabhupada-books", { waitUntil: "load" }); await p.waitForTimeout(2500); res["продолжить"] = await p.evaluate(() => /Продолжить чтение|Continue reading/i.test(document.body.innerText)); await shot(p, `s-polka-${tag}`); });
  await step("труд", res, async () => { await p.goto(base + P(l) + "/acharya-books/works/to-love-god", { waitUntil: "load" }); await p.waitForTimeout(900); res["пояснение"] = (await p.locator(".about").allInnerTexts()).slice(0, 1); await p.goto(base + P(l) + "/acharya-books/works/kalyana-kalpataru-19", { waitUntil: "load" }); await p.waitForTimeout(700); res["песня"] = await p.locator(".about").count(); });
  if (!l) await step("календарь", res, async () => { await p.goto(base + "/calendar", { waitUntil: "load" }); await p.waitForTimeout(4500); await shot(p, `s-kal-${tag}`); res["оговорка"] = await p.evaluate(() => /не целиком|подтвержд/i.test(document.body.innerText)); await p.getByRole("tab", { name: "Экадаши" }).first().click(); await p.waitForTimeout(900); const ev = p.locator("button").filter({ hasText: /экадаши/i }); res["экадаши"] = await ev.count(); await ev.last().scrollIntoViewIfNeeded(); await ev.last().click(); await p.waitForTimeout(3500); res["экадаши адрес"] = new URL(p.url()).pathname + new URL(p.url()).search; await shot(p, `s-ekad-${tag}`); await p.goBack(); await p.waitForTimeout(3000); res["экадаши назад"] = path(p); });
  if (p.errs.length) res["ошибки"] = p.errs; say(`семь ${l || "en"} ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
if (process.env.ONLYSEM) { for (const s of [[390, 844], [820, 1180], [1440, 900]]) await Promise.all([sem("ru", s), sem("", s)]); fs.writeFileSync("out/itog.txt", out.join("\n") + "\n"); await b.close(); process.exit(0); }
const vos = async (l, size) => {
  const tag = `${size[0]}-${l || "en"}`, res = {}, [c, p] = await open(size), wide = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth), cnt = () => p.locator("#ph-count").innerText();
  await step("фото", res, async () => {
    await p.goto(base + P(l) + "/srila-prabhupada/photos", { waitUntil: "load" }); await p.waitForTimeout(3000); res["счёт"] = await cnt(); res["вширь"] = await wide(); await shot(p, `v-foto-${tag}`);
    await p.locator(".ph-films summary").click(); await p.waitForTimeout(600); res["плёнок"] = await p.locator("[data-film-summary]:not([hidden])").count(); await shot(p, `v-plenki-${tag}`); await p.locator(".ph-films summary").click();
    for (const k of [.25, .5, .75, 1]) { await p.evaluate((k) => scrollTo(0, (document.body.scrollHeight - innerHeight) * k - (k === 1 ? document.querySelector("footer").offsetHeight : 0)), k); await p.waitForTimeout(3500); res["место " + k] = await p.evaluate(() => { const v = [...document.querySelectorAll(".ph-grid article")].filter((a) => { const r = a.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }); return [v[0]?.id, v.length, v.filter((a) => a.querySelector("img")?.naturalWidth > 0).length]; }); await shot(p, `v-k${k}-${tag}`); }
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500); await p.locator("select[name=place]").selectOption("Vrndavana"); await p.waitForTimeout(1500); res["Вриндаван"] = await cnt(); const yrs = await p.locator("select[name=year] option").allInnerTexts(); res["годы"] = yrs.join(",").slice(0, 120);
    await p.locator("select[name=year]").selectOption("1972"); await p.waitForTimeout(3000); res["Вриндаван 1972"] = await cnt(); await shot(p, `v-vrn-${tag}`);
    await p.evaluate(() => scrollBy(0, innerHeight * 1.5)); await p.waitForTimeout(2500); const y = await p.evaluate(() => scrollY); const t = await p.evaluate(() => [...document.querySelectorAll(".ph-tile")].find((a) => { const r = a.getBoundingClientRect(); return r.top > 120 && r.bottom < innerHeight; })?.dataset.photo); await p.locator(`[data-photo="${t}"]`).click(); await p.waitForTimeout(3000);
    res["окно"] = await p.evaluate(() => [document.querySelector(".ph-large").naturalWidth, location.hash, document.querySelector(".ph-cap").innerText.replace(/\s+/g, " ")]); await shot(p, `v-okno-${tag}`); await p.goBack(); await p.waitForTimeout(900); res["назад"] = [await p.locator("dialog[open]").count(), Math.abs(await p.evaluate(() => scrollY) - y), new URL(p.url()).search];
    await p.goto(base + P(l) + "/srila-prabhupada/photos#ct33-015", { waitUntil: "load" }); await p.waitForTimeout(4000); res["прямой"] = await p.evaluate(() => [document.querySelector(".ph-large").naturalWidth, document.querySelector(".ph-cap").innerText.replace(/\s+/g, " ")]);
  });
  await step("ученик", res, async () => {
    await p.goto(base + P(l) + "/disciples", { waitUntil: "load" }); await p.waitForTimeout(1500); await p.fill("#q", l ? "Сатсварупа" : "Satsvarupa"); await p.waitForTimeout(900); await p.locator("#hits [data-i]").first().click(); await p.waitForTimeout(900); const u = p.url(), name = await p.locator("#who-name").innerText(); res["ученик"] = [new URL(u).hash, name]; await p.goBack(); await p.waitForTimeout(800); res["ученик назад"] = [await p.locator("#who[open]").count(), await p.inputValue("#q")];
    await p.goto("about:blank"); await p.goto(u, { waitUntil: "load" }); await p.waitForTimeout(2000); res["по адресу"] = await p.locator("#who-name").innerText().catch(() => "нет"); await shot(p, `v-uch-${tag}`); await p.locator("#who .x").first().click(); await p.waitForTimeout(700); res["закрыт"] = [await p.locator("#who[open]").count(), new URL(p.url()).hash];
    await p.goto("about:blank"); await p.goto(base + P(l) + "/disciples#sp-000", { waitUntil: "load" }); await p.waitForTimeout(1800); res["чужой адрес"] = await p.locator("#card-address-status").innerText(); await shot(p, `v-netuch-${tag}`);
  });
  await step("поиск", res, async () => {
    await p.goto(base + P(l) + "/search", { waitUntil: "load" }); await p.waitForTimeout(3000); const f = p.locator("main input, input[type=search], input").first(); res["поле"] = await f.getAttribute("placeholder"); await f.fill(l ? "Лондон" : "London"); await p.waitForTimeout(3500); await shot(p, `v-poisk-${tag}`); res["lang"] = await p.evaluate(() => document.documentElement.lang); const row = p.locator("[data-search-resume-key]").first(); res["строка"] = (await row.innerText()).replace(/\s+/g, " ").slice(0, 90); await row.click(); await p.waitForTimeout(3000); res["ведёт"] = path(p); await shot(p, `v-pcentr-${tag}`); await p.goBack(); await p.waitForTimeout(3000); res["поиск назад"] = [path(p), await f.inputValue().catch(() => "нет")];
  });
  await step("труды", res, async () => {
    await p.goto(base + P(l) + "/acharya-books/works", { waitUntil: "load" }); const f = p.locator(".works input[type=search]"); await f.fill("harmonist"); await p.waitForTimeout(700); await p.locator(".works .list li:not([hidden]) a").first().click(); await p.waitForTimeout(3000); res["труд"] = path(p); await p.goBack(); await p.waitForTimeout(2000); res["труды назад"] = [await f.inputValue(), await p.locator(".works .list li:not([hidden])").count()]; await f.fill("harmonist"); await p.waitForTimeout(700); await p.locator(".works .list li:not([hidden]) a").nth(1).click(); await p.waitForTimeout(3000); res["труд 2"] = path(p); await p.goBack(); await p.waitForTimeout(2000); res["труды назад 2"] = [await f.inputValue(), await p.locator(".works .list li:not([hidden])").count()];
  });
  await step("полка", res, async () => {
    await p.goto(base + P(l) + "/prabhupada-books", { waitUntil: "load" }); await p.waitForTimeout(2500); await shot(p, `v-polka-${tag}`); res["далее"] = await p.locator(".nx").count(); res["подвал"] = await p.locator("footer, .ft").count(); const f = p.locator("main input").first(); if (await f.count()) { await f.fill(l ? "гита" : "gita"); await p.waitForTimeout(1200); res["найдено книг"] = await p.locator("main .lib-grid h3").count(); } await shot(p, `v-polka2-${tag}`); res["карточек"] = await p.locator("main article, main li").count(); const h3 = p.locator("main .lib-grid h3").first(); res["первая"] = (await h3.innerText()).replace(/\s+/g, " "); const ob = p.locator("main .lib-grid article button").filter({ hasNot: p.locator("svg") }).first(); res["кнопки"] = await p.locator("main .lib-grid article button").evaluateAll((b) => b.map((x) => x.getAttribute("aria-label")).join("|")); await p.locator('main .lib-grid article button[aria-label="Открыть книгу"], main .lib-grid article button[aria-label="Open book"], main .lib-grid article button[aria-label="Open the book"]').first().click({ timeout: 8000 }); await p.waitForTimeout(3000); res["книга"] = path(p); await shot(p, `v-kniga-${tag}`); await p.goBack(); await p.waitForTimeout(2500); res["полка назад"] = [path(p), await f.inputValue().catch(() => "нет")];
  });
  await step("язык", res, async () => {
    await p.goto(base + P(l) + "/prabhupada-books/bhagavad-gita/2", { waitUntil: "load" }); await p.locator(".rd-chapter [data-vref]").nth(40).waitFor({ timeout: 20000 }); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelectorAll(".rd-chapter [data-vref]")[40].scrollIntoView({ block: "start" })); await p.waitForTimeout(1200);
    const top = () => p.evaluate(() => { const b = document.querySelector("[data-read-scroll] .rd-chapter, .rd-chapter"), s = [...document.querySelectorAll("[data-vref]")].find((r) => r.getBoundingClientRect().bottom > 80); return s?.dataset.vref; }); const was = await top(); await p.evaluate((h) => { const a = document.querySelector(`a[hreflang="${h}"]`); a.click(); }, l ? "en" : "ru"); await p.waitForTimeout(6000); res["язык"] = [was, path(p), await top()]; await shot(p, `v-yazyk-${tag}`);
  });
  if (!l) await step("шапка", res, async () => { await p.goto(base + "/iskcon", { waitUntil: "load" }); await p.waitForTimeout(5000); await shot(p, `v-shapka-${tag}`); await p.goto(base + "/iskcon/centers", { waitUntil: "load" }); await p.waitForTimeout(4000); const ids = await p.evaluate(async () => (await (await fetch("/api/places?kind=centre&limit=3")).json()).items?.map((x) => x.id)); await p.goto(base + "/place/" + encodeURIComponent(ids[0]), { waitUntil: "load" }); await p.waitForTimeout(4000); const b2 = p.getByRole("button", { name: /страниц|Открыть центр|полн/i }); res["кнопка листа"] = (await b2.allInnerTexts()).slice(0, 3); await shot(p, `v-list-${tag}`); if (await b2.count()) { await b2.first().click(); await p.waitForTimeout(3500); res["лист ведёт"] = path(p); await shot(p, `v-centr-${tag}`); } });
  if (p.errs.length) res["ошибки"] = p.errs; say(`восемь ${l || "en"} ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
if (process.env.ONLYVOS) { for (const s of [[390, 844], [820, 1180], [1440, 900]]) await Promise.all([vos("ru", s), vos("", s)]); fs.writeFileSync("out/itog.txt", out.join("\n") + "\n"); await b.close(); process.exit(0); }
const num = async (l, size) => {
  const tag = `${size[0]}-${l || "en"}`, res = {}, [c, p] = await open(size), at = base + P(l) + "/srila-prabhupada/photos";
  const seen = () => p.evaluate(() => { const t = [...document.querySelectorAll("main, dialog")].map((e) => e.innerText).join(" "), a = [...document.querySelectorAll("[alt],[aria-label],[title],[placeholder]")].map((e) => [e.alt, e.getAttribute("aria-label"), e.title, e.placeholder].join(" ")).join(" "); return (t + a).match(/CT\s?\d\d[-\d]*/gi) || 0; });
  await p.goto(at, { waitUntil: "load" }); await p.waitForTimeout(3500); res["номера в сетке"] = await seen(); res["счёт"] = await p.locator("#ph-count").innerText(); res["вширь"] = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); await shot(p, `n-setka-${tag}`);
  await p.evaluate(() => scrollTo(0, 30000)); await p.waitForTimeout(3000); await shot(p, `n-glub-${tag}`); res["плиток"] = await p.locator(".ph-grid article").count();
  const y = await p.evaluate(() => scrollY), t = p.locator(".ph-grid [data-photo]"); const k = await t.evaluateAll((e) => e.findIndex((x) => { const r = x.getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight; })); await t.nth(Math.max(0, k)).click(); await p.waitForTimeout(2500); await p.keyboard.press("Escape"); await p.waitForTimeout(1200); res["место после закрытия"] = [y, await p.evaluate(() => scrollY)];
  for (const id of ["ct05-099", "ct05-050", "ct12-224"]) { await p.goto("about:blank"); await p.goto(at + "#" + id, { waitUntil: "load" }); await p.waitForTimeout(4000); res[id] = [await p.locator(".ph-cap").innerText().then((x) => x.replace(/\s+/g, " ")), await seen(), await p.locator(".ph-original").getAttribute("href")]; await shot(p, `n-${id}-${tag}`); }
  await p.goto("about:blank"); await p.goto(at + "?q=" + encodeURIComponent(l ? "Париж 1976" : "Paris 1976"), { waitUntil: "load" }); await p.waitForTimeout(3000); res["поиск"] = await p.locator("#ph-count").innerText();
  await p.goto("about:blank"); await p.goto(at + "#ct14-094", { waitUntil: "load" }); await p.waitForTimeout(3500); res["имя"] = [await p.locator(".ph-cap").innerText().then((x) => x.replace(/\s+/g, " ")), await p.locator(".ph-person").getAttribute("href")]; await shot(p, `n-imya-${tag}`);
  await p.locator(".ph-person").click(); await p.waitForTimeout(3500); res["карточка"] = [p.url().replace(base, ""), await p.locator("#who").innerText().then((x) => x.replace(/\s+/g, " ").slice(0, 420)), await p.locator(".context-photo").count()]; await p.locator(".context-photo").first().scrollIntoViewIfNeeded().catch(() => {}); await shot(p, `n-uchenik-${tag}`); await p.locator(".context-photo").first().click(); await p.waitForTimeout(3000); res["обратно к снимку"] = p.url().replace(base, "");
  await p.goto(at + "?q=" + encodeURIComponent(l ? "Буддхиманта" : "Buddhimanta"), { waitUntil: "load" }); await p.waitForTimeout(2500); res["поиск имени"] = await p.locator("#ph-count").innerText();
  for (const w of l ? ["Гоур-Кишор-дас-Бабаджи", "Бхактиведанта Свами"] : ["ac-bhaktivedanta-swami", "Gaurakisora"]) { await p.goto(base + P(l) + "/search", { waitUntil: "load" }); await p.waitForTimeout(2500); const f = p.locator("main input, input[type=search], input").first(); await f.fill(w); await p.waitForTimeout(3000); res["поиск " + w] = (await p.locator("[data-search-resume-key]").first().innerText().catch(() => "нет")).replace(/\s+/g, " ").slice(0, 90); }
  if (p.errs.length) res["ошибки"] = p.errs; say(`номера ${l || "en"} ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
const merka = async (size) => {
  const [c, p] = await open(size), w = size[0];
  const LIST = [["foto", "/ru/srila-prabhupada/photos"], ["ucheniki", "/ru/disciples"], ["knigi", "/ru/prabhupada-books"], ["kniga", "/ru/prabhupada-books/bhagavad-gita"], ["glava", "/ru/prabhupada-books/bhagavad-gita/2"], ["stih", "/ru/prabhupada-books/bhagavad-gita/2/13"], ["acharya", "/ru/acharya-books"], ["trudy", "/ru/acharya-books/works"], ["pesnya", "/ru/acharya-books/works/saranagati-01"], ["chitalka", "/ru/acharya-books/the-harmonist/3"], ["izbr", "/ru/prabhupada-books/favorites"], ["kalendar", "/ru/calendar"], ["centry", "/ru/centers"], ["centry2", "/ru/centres"]];
  for (const [n, u] of LIST) { const res = {}; await step(n, res, async () => {
    const t0 = Date.now(), r = await p.goto(base + u, { waitUntil: "domcontentloaded" }); res.http = r.status(); await p.waitForFunction(() => { const h = document.querySelector("h1"); return h && h.getClientRects().length && getComputedStyle(h).opacity !== "0"; }, null, { timeout: 9000 }).then(() => { res.h1ms = Date.now() - t0; }).catch(() => { res.h1ms = -1; }); await p.waitForTimeout(3000); res.url = path(p); await shot(p, `m-${n}-${w}`);
    Object.assign(res, await p.evaluate(() => { const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && +s.opacity > .05 && !e.closest("[inert],[aria-hidden=true]"); };
      const txt = [...document.querySelectorAll("body *")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && vis(e)).slice(0, 4000), cnt = (f) => { const m = {}; for (const e of txt) { const k = f(getComputedStyle(e), e); if (k !== null) m[k] = (m[k] || 0) + 1; } return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 14).map((x) => x.join("×")).join(" "); };
      const h = document.querySelector("h1"), hs = h && getComputedStyle(h), tap = [...document.querySelectorAll("a[href],button,input,select,summary,[role=button]")].filter(vis), small = tap.filter((e) => { const r = e.getBoundingClientRect(); return r.height < 43.5 && !(e.tagName === "A" && e.closest("p")); });
      const cards = {}; for (const e of document.querySelectorAll("body *")) { const q = getComputedStyle(e).borderTopLeftRadius; if (q !== "0px" && vis(e)) cards[q] = (cards[q] || 0) + 1; }
      const lefts = {}; for (const e of txt) { const x = Math.round(e.getBoundingClientRect().left); lefts[x] = (lefts[x] || 0) + 1; }
      return { h1: h && [h.innerText.slice(0, 50), hs.fontSize, hs.lineHeight, hs.fontWeight, hs.letterSpacing, Math.round(h.getBoundingClientRect().top)], size: cnt((s) => s.fontSize), weight: cnt((s) => s.fontWeight), font: cnt((s) => s.fontFamily.split(",")[0]), color: cnt((s) => s.color), small: [small.length, tap.length, [...new Set(small.map((e) => (e.className?.baseVal ?? e.className ?? "").toString().split(" ")[0] + ":" + (e.innerText || e.getAttribute("aria-label") || "").trim().slice(0, 18) + ":" + Math.round(e.getBoundingClientRect().height)))].slice(0, 12)], radius: Object.entries(cards).sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x.join("×")).join(" "), left: Object.entries(lefts).sort((a, b) => b[1] - a[1]).slice(0, 5).map((x) => x.join("×")).join(" "), over: document.documentElement.scrollWidth - innerWidth, bg: getComputedStyle(document.body).backgroundColor, tall: Math.round(document.documentElement.scrollHeight / innerHeight * 10) / 10 }; }));
    await p.evaluate(() => { const e = [...document.querySelectorAll("[data-read-scroll]")].filter((x) => x.getClientRects().length).pop(); if (e) e.scrollTop += innerHeight * .85; else scrollBy(0, innerHeight * .85); }); await p.waitForTimeout(1500); await shot(p, `m2-${n}-${w}`);
  }); say(`мерка ${n} ${w}: ${JSON.stringify(res)}`); }
  await c.close();
};
if ((process.env.RUN || "").includes("devmerka")) { await Promise.all([[390, 844], [820, 1180], [1440, 900]].map(merka)); fs.writeFileSync("out/itog.txt", out.join("\n") + "\n"); await b.close(); process.exit(0); }
const smotr = async (l, size) => {
  const tag = `${size[0]}-${l || "en"}`, res = {}, [c, p] = await open(size);
  const st = () => p.evaluate(() => { const q = (x) => document.querySelector(x), d = q(".ph-dialog"); const f = q(".ph-frame")?.getBoundingClientRect(); return { open: d.open, title: q(".ph-title")?.innerText.replace(/\s+/g, " "), cur: d.dataset.current, w: Math.round(f?.width || 0), cls: d.className, hash: location.hash, over: document.documentElement.scrollWidth - innerWidth, cut: [...d.querySelectorAll("button")].filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight); }).length }; });
  const gest = (pts) => p.evaluate(async (pts) => { const el = document.querySelector(".ph-image-stage"), r = el.getBoundingClientRect(); for (const [n, x, y, id = 1, w = 16] of pts) { el.dispatchEvent(new PointerEvent("pointer" + n, { bubbles: true, cancelable: true, pointerType: "touch", pointerId: id, isPrimary: id === 1, clientX: r.left + r.width * x, clientY: r.top + r.height * y })); await new Promise((q) => setTimeout(q, w)); } }, pts);
  const smooth = async (go) => { await p.evaluate(() => { window.__t = []; const f = (t) => { __t.push(t); if (__t.length < 40) requestAnimationFrame(f); }; requestAnimationFrame(f); }); await go(); await p.waitForTimeout(800); return p.evaluate(() => { const d = __t.slice(1).map((t, i) => t - __t[i]); return [Math.round(Math.max(...d)), d.filter((x) => x > 34).length]; }); };
  await step("просмотр", res, async () => {
    await p.goto(base + P(l) + "/srila-prabhupada/photos", { waitUntil: "load" }); await p.waitForTimeout(3000); await p.evaluate(() => scrollTo(0, 2600)); await p.waitForTimeout(2500); const y0 = await p.evaluate(() => scrollY);
    const t = p.locator(".ph-tile").nth(size[0] < 1000 ? 9 : 12), id = await t.getAttribute("data-photo"); await t.scrollIntoViewIfNeeded(); const y1 = await p.evaluate(() => scrollY);
    await t.click(); await p.waitForTimeout(120); await shot(p, `s-polet-${tag}`); await p.waitForTimeout(2500); res["открыт"] = [id, await st()]; await shot(p, `s-snimok-${tag}`);
    res["листание мс"] = await smooth(() => gest([["down", .8, .5], ["move", .6, .5], ["move", .4, .5], ["move", .2, .5], ["up", .15, .5]])); await p.waitForTimeout(1500); res["следующий"] = await st();
    await p.locator(".ph-prev").click().catch(() => 0); await p.waitForTimeout(1500); res["назад"] = (await st()).cur;
    await gest([["down", .5, .5], ["up", .5, .5, 1, 90], ["down", .5, .5], ["up", .5, .5]]); await p.waitForTimeout(900); res["крупно"] = [(await st()).w, (await st()).cls]; await shot(p, `s-krupno-${tag}`);
    await gest([["down", .5, .5], ["up", .5, .5, 1, 90], ["down", .5, .5], ["up", .5, .5]]); await p.waitForTimeout(900); res["снова весь"] = (await st()).w;
    await gest([["down", .5, .5], ["up", .5, .5]]); await p.waitForTimeout(900); res["без панелей"] = (await st()).cls; await shot(p, `s-tiho-${tag}`); await gest([["down", .5, .5], ["up", .5, .5]]); await p.waitForTimeout(700);
    await p.locator(".ph-info").click(); await p.waitForTimeout(900); res["сведения"] = (await p.locator("#ph-info").innerText()).replace(/\s+/g, " ").slice(0, 200); await shot(p, `s-sved-${tag}`); await p.locator(".ph-done").click(); await p.waitForTimeout(600);
    await gest([["down", .5, .3], ["move", .5, .45], ["move", .5, .65], ["move", .5, .85], ["up", .5, .9]]); await p.waitForTimeout(1500); const s2 = await st(); res["закрыт"] = [s2.open, s2.hash, await p.evaluate(() => [scrollY, document.activeElement?.dataset?.photo || document.activeElement?.tagName]), y1];
    for (const i of ["ct51-054", "ct14-094", "ct55-150"]) { await p.goto("about:blank"); await p.goto(base + P(l) + "/srila-prabhupada/photos#" + i, { waitUntil: "load" }); await p.waitForTimeout(3000); res[i] = await st(); await shot(p, `s-${i}-${tag}`); }
    await p.goto("about:blank"); await p.goto(base + P(l) + "/srila-prabhupada/photos#ct14-094", { waitUntil: "load" }); await p.waitForTimeout(2500); await p.locator(".ph-info").click(); await p.waitForTimeout(700); await p.locator(".ph-person").click(); await p.waitForTimeout(3000); const u = path(p); await p.goBack(); await p.waitForTimeout(3000); res["к ученику и обратно"] = [u, path(p), await st()];
  });
  await step("поиск", res, async () => { for (const q of l ? ["Гоур-Кишор-дас-Бабаджи", "Шрила Бхактивинода Тхакур", "Рамананда Рай", "69-05"] : ["Ramananda Raya", "Bhaktivinoda Thakura", "69-05"]) { await p.goto(base + P(l) + "/search", { waitUntil: "load" }); await p.waitForTimeout(2000); await p.locator("input").first().fill(q); await p.waitForTimeout(3500); res["? " + q] = (await p.locator("[data-search-resume-key]").evaluateAll((b) => b.slice(0, 3).map((x) => x.dataset.searchResumeKey + " | " + x.innerText.replace(/\s+/g, " ").slice(0, 60)))); } await shot(p, `s-poisk-${tag}`); });
  await step("первый", res, async () => { await p.goto(base + P(l) + "/search", { waitUntil: "load" }); await p.waitForTimeout(2000); await p.locator("input").first().fill(l ? "Гоур-Кишор-дас-Бабаджи" : "Ramananda Raya"); await p.waitForTimeout(3500); await p.locator("[data-search-resume-key]").first().click(); await p.waitForTimeout(3500); const u = path(p); await p.goBack(); await p.waitForTimeout(3500); res["первый ведёт"] = [u, path(p), await p.locator("input").first().inputValue()]; });
  await step("места", res, async () => { await p.goto(base + P(l) + "/ramananda-ray", { waitUntil: "load" }); await p.waitForTimeout(3000); res["страница личности"] = await p.evaluate(() => [document.querySelectorAll("dialog").length, document.documentElement.outerHTML.length, document.documentElement.scrollWidth - innerWidth]); });
  if (p.errs.length) res["ошибки"] = p.errs; say(`смотр ${l || "en"} ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
if ((process.env.RUN || "").includes("devsmotr")) { for (const s of [[390, 844], [820, 1180], [1440, 900]]) await Promise.all([smotr("ru", s), smotr("", s)]); fs.writeFileSync("out/itog.txt", out.join("\n") + "\n"); await b.close(); process.exit(0); }
const podp = async (l, size) => {
  const tag = `${size[0]}-${l || "en"}`, res = {}, [c, p] = await open(size);
  await step("подписи", res, async () => {
    await p.goto(base + P(l) + "/srila-prabhupada/photos", { waitUntil: "load" }); await p.waitForTimeout(3000); res["счёт"] = await p.locator("#ph-count").innerText();
    for (const q of l ? ["джапу", "1976 джапу", "Ратха-ятра", "караталах"] : ["japa", "1976 japa", "Ratha-yātrā", "karatālas"]) { await p.locator(".ph-filter input").first().fill(q); await p.waitForTimeout(1200); res[q] = await p.locator("#ph-count").innerText(); }
    for (const id of ["ct32-091", "ct55-150", "ct51-054", "ct60-110", "ct09-096", "ct31-160"]) { await p.goto("about:blank"); await p.goto(base + P(l) + "/srila-prabhupada/photos#" + id, { waitUntil: "load" }); await p.waitForTimeout(3000); res[id] = await p.evaluate(() => [document.querySelector(".ph-large").naturalWidth, document.querySelector(".ph-cap").innerText.replace(/\s+/g, " ").slice(0, 170)]); await shot(p, `p-${id}-${tag}`); }
  });
  await step("язык", res, async () => {
    const B = P(l) + "/prabhupada-books/bhagavad-gita/2/13", top = () => p.evaluate(() => { const e = [...document.querySelectorAll("[data-read-scroll]")].filter((x) => x.getClientRects().length).pop(); return e ? Math.round(e.scrollTop) : -1; });
    await p.goto(base + B, { waitUntil: "load" }); await p.waitForTimeout(4500); await p.evaluate(() => { const e = [...document.querySelectorAll("[data-read-scroll]")].filter((x) => x.getClientRects().length).pop(); e.scrollTop = 420; }); await p.waitForTimeout(900); const was = await top();
    const n = p.locator(".gn-lang:visible"); if (await n.count()) await n.click(); else await p.locator(".gn-tongues .gn-top:visible").first().click(); await p.waitForTimeout(900); await p.locator(`.gn-tongue[hreflang="${l ? "en" : "ru"}"]:visible`).last().click();
    await p.waitForTimeout(4500); const there = [path(p), await top()]; await p.goBack(); await p.waitForTimeout(4500); res["язык"] = [was, ...there, path(p), await top()]; await shot(p, `p-yazyk-${tag}`);
  });
  if (p.errs.length) res["ошибки"] = p.errs; say(`подписи ${l || "en"} ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
if ((process.env.RUN || "").includes("devpodp")) { for (const s of [[390, 844], [820, 1180], [1440, 900]]) await Promise.all([podp("ru", s), podp("", s)]); fs.writeFileSync("out/itog.txt", out.join("\n") + "\n"); await b.close(); process.exit(0); }
if ((process.env.RUN || "").includes("devnum")) { for (const s of [[390, 844], [820, 1180], [1440, 900]]) await Promise.all([num("ru", s), num("", s)]); fs.writeFileSync("out/itog.txt", out.join("\n") + "\n"); await b.close(); process.exit(0); }
const dev = async (l, size) => {
  const tag = `${size[0]}-${l || "en"}`, res = {}, [c, p] = await open(size), cap = () => p.evaluate(() => [document.querySelector(".ph-large").naturalWidth, document.querySelector(".ph-cap").innerText.replace(/\s+/g, " "), document.querySelector(".ph-caption-source")?.href?.slice(0, 110)]);
  await step("подписи", res, async () => {
    await p.goto(base + P(l) + "/srila-prabhupada/photos", { waitUntil: "load" }); await p.waitForTimeout(3000); res["счёт"] = await p.locator("#ph-count").innerText(); 
    await p.locator(".ph-filter input").first().fill(l ? "туласи" : "tulasi"); await p.waitForTimeout(1500); res["туласи"] = await p.locator("#ph-count").innerText();
    for (const id of ["ct08-066", "ct05-099", "ct05-050", "ct60-104", "ct42-213"]) { await p.goto("about:blank"); await p.goto(base + P(l) + "/srila-prabhupada/photos#" + id, { waitUntil: "load" }); await p.waitForTimeout(3500); res[id] = id === "ct42-213" ? await p.locator("#ph-address-status").innerText() : await cap(); await shot(p, `d-${id}-${tag}`); }
  });
  await step("труды", res, async () => { for (const n of [1, 0, 2]) { await p.goto(base + P(l) + "/acharya-books/works", { waitUntil: "load" }); const f = p.locator(".works input[type=search]"); await f.fill("harmonist"); await p.waitForTimeout(700); await p.locator(".works .list li:not([hidden]) a").nth(n).click(); await p.waitForTimeout(3500); const to = path(p); await p.goBack(); await p.waitForTimeout(2500); res["труды " + n] = [to, await f.inputValue(), await p.locator(".works .list li:not([hidden])").count()]; } });
  await step("избранное", res, async () => { const B = P(l) + "/prabhupada-books"; await p.goto(base + B + "/bhagavad-gita/2/13", { waitUntil: "load" }); await p.waitForTimeout(4500); const top = () => p.evaluate(() => { const e = [...document.querySelectorAll("[data-read-scroll]")].filter((x) => x.getClientRects().length).pop(); return e ? Math.round(e.scrollTop) : -1; }); await p.evaluate(() => { const e = [...document.querySelectorAll("[data-read-scroll]")].filter((x) => x.getClientRects().length).pop(); e.scrollTop = 300; }); await p.waitForTimeout(700); const was = await top(); await p.evaluate(() => [...document.querySelectorAll("[data-lib-book-source]")].filter((x) => x.getClientRects().length).pop().click()); await p.waitForTimeout(2500); const to = path(p); await p.goBack(); await p.waitForTimeout(3000); res["стих назад"] = [was, to, path(p), await top()]; await shot(p, `d-stih-${tag}`);
    await p.goto(base + B + "/favorites", { waitUntil: "load" }); await p.waitForTimeout(1500); res["избранное"] = [path(p), (await p.locator("main").innerText()).replace(/\s+/g, " ").slice(0, 80)]; });
  await step("песня", res, async () => { await p.goto(base + P(l) + "/acharya-books/works/saranagati-01", { waitUntil: "load" }); await p.waitForTimeout(1500); res["строф"] = await p.locator(".song-stanza").count(); res["слои"] = await p.locator("[data-song-choice]").evaluateAll((b) => b.map((x) => x.dataset.songChoice + (x.checked ? "+" : "-")).join(" ")); res["песня вширь"] = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); await shot(p, `d-pesnya-${tag}`); await p.locator(".song-settings summary").click(); await p.waitForTimeout(400); await shot(p, `d-nastr-${tag}`); const b = p.locator("[data-song-choice=translation]"); if (await b.count()) { await b.click({ force: true }); await p.reload({ waitUntil: "load" }); await p.waitForTimeout(1000); res["перевод скрыт"] = await p.locator("[data-song-layer=translation]:visible").count(); } });
  await step("путь", res, async () => { for (const u of ["/prabhupada-books/bhagavad-gita/2/13", "/acharya-books"]) { await p.goto(base + P(l) + u, { waitUntil: "load" }); res["путь " + u] = await p.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => { const g = JSON.parse(s.textContent)["@graph"] ?? []; return g.filter((x) => x["@type"] === "BreadcrumbList").flatMap((x) => x.itemListElement.map((i) => i.name)); }).join(" > ")); } });
  await step("ученик", res, async () => { await p.goto(base + P(l) + "/disciples", { waitUntil: "load" }); await p.waitForTimeout(1500); await p.fill("#q", l ? "Ямуна" : "Yamuna"); await p.waitForTimeout(900); await p.locator("#hits [data-i]").first().click(); await p.waitForTimeout(900); res["ступени"] = (await p.locator("#who .steps").innerText()).replace(/\s+/g, " ").slice(0, 260); await shot(p, `d-uch-${tag}`); });
  await step("поиск", res, async () => { await p.goto(base + P(l) + "/search", { waitUntil: "load" }); await p.waitForTimeout(2500); await p.locator("input").first().fill(l ? "Маяпур" : "Mayapur"); await p.waitForTimeout(3500); const r = await p.locator("[data-search-resume-key]").evaluateAll((b) => b.map((x) => x.innerText.replace(/\s+/g, " ").slice(0, 40))); res["находок"] = [r.length, ...r.slice(0, 5)]; await shot(p, `d-poisk-${tag}`); });
  if (p.errs.length) res["ошибки"] = p.errs; say(`девять ${l || "en"} ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
if (process.env.ONLYDEV) { for (const s of [[390, 844], [820, 1180], [1440, 900]]) await Promise.all([dev("ru", s), dev("", s)]); fs.writeFileSync("out/itog.txt", out.join("\n") + "\n"); await b.close(); process.exit(0); }
const adi = async (size) => {
  const tag = size[0], B = "/ru/prabhupada-books/caitanya-caritamrta", res = {}, [c, p] = await open(size);
  const look = async (u, n, wait = 4000) => { await p.goto(base + u, { waitUntil: "load" }); await p.waitForTimeout(wait); await shot(p, `adi-${n}-${tag}`); return [path(p), (await p.locator("h1").allInnerTexts()).slice(0, 2).join(" | ").slice(0, 90), await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)]; };
  await step("ади", res, async () => {
    res["книга"] = await look(B, "kniga"); res["строк содержания"] = await p.locator("[data-read-scroll] button, .rd-book button").count();
    res["глава 1"] = await look(B + "/adi/1", "glava"); res["стихов в главе"] = await p.locator(".rd-chapter [data-vref]").count();
    res["1.1"] = await look(B + "/adi/1/1", "stih"); res["текст 1.1"] = (await p.locator("[data-read-scroll]").last().innerText()).replace(/\s+/g, " ").slice(0, 220);
    await p.evaluate(() => { const e = [...document.querySelectorAll("[data-read-scroll]")].pop(); e.scrollTop = e.scrollHeight / 2; }); await p.waitForTimeout(500); await shot(p, `adi-stih2-${tag}`);
    res["17.336"] = await look(B + "/adi/17/336", "konec"); res["7.1 группа"] = await look(B + "/adi/17/57-58", "gruppa");
    res["мадхья закрыта"] = await look(B + "/madhya/1", "madhya"); res["en цела"] = await look("/prabhupada-books/caitanya-caritamrta/adi/1/1", "en");
    res["полка"] = await look("/ru/prabhupada-books", "polka", 3000); res["на полке"] = await p.getByText(/Чайтанья-чаритамрита/).count();
  });
  if (p.errs.length) res["ошибки"] = p.errs; say(`ади ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
if (process.env.ONLYADI) { for (const s of [[390, 844], [820, 1180], [1440, 900]]) await adi(s); fs.writeFileSync("out/itog.txt", out.join("\n") + "\n"); await b.close(); process.exit(0); }
if (!process.env.NOARCH) { const ids = Array.from({ length: 216 }, (_, i) => "ct14-" + String(i + 1).padStart(3, "0")), bad = []; let sum = 0;
  for (const [k, e] of [["small", "webp"], ["full", "webp"], ["o", "jpg"]]) for (let i = 0; i < ids.length; i += 12) await Promise.all(ids.slice(i, i + 12).map(async (id) => { try { const r = await fetch(`${LIVE}/media/sp-archive/${k}/${id}.${e}`), a = await r.arrayBuffer(); if (!r.ok || !/^image/.test(r.headers.get("content-type") || "") || a.byteLength < 2000) bad.push(k + "/" + id + ":" + r.status); sum += a.byteLength; } catch (x) { bad.push(k + "/" + id + ":" + x); } }));
  say(`архив: проверено 648, плохих ${bad.length} ${bad.slice(0, 20).join(" ")}, всего ${Math.round(sum / 1e6)} МБ`); }
const ALL = [[390, 844], [820, 1180], [1440, 900]];
for (const s of ALL) await Promise.all([reader("ru", s), reader("", s), prilozhenie(s), spisok("ru", s), spisok("", s), trudy("ru", s), shest("ru", s), shest("", s), foto("ru", s), foto("", s), vozvrat(s), sboy("ru", s), sboy("", s)]);
fs.writeFileSync("out/itog.txt", out.join("\n") + "\n"); await b.close();
