// Читалка на настоящих книгах: сосед из другой главы, место в главе после обновления, отмена «Поделиться», окно PDF; список учеников: поиск и смена языка.
import { webkit } from "playwright";
import fs from "node:fs";
const base = process.argv[2], LIVE = "https://mahabhava.com", out = []; const b = await webkit.launch(); fs.mkdirSync("out", { recursive: true });
const say = (s) => { out.push(s); console.log(s); }, path = (p) => new URL(p.url()).pathname;
const open = async ([w, h]) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, ignoreHTTPSErrors: true, serviceWorkers: "block" }), p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(String(e).slice(0, 120)));
  await c.route(/\/(media|api|content|cdn-cgi)\//, async (r) => { const u = new URL(r.request().url()); if (u.origin !== base) return r.continue(); if (/\/pdf/.test(u.pathname)) { await new Promise((k) => setTimeout(k, 6000)); return r.abort().catch(() => {}); } try { const a = await fetch(LIVE + u.pathname + u.search); await r.fulfill({ status: a.status, headers: { "content-type": a.headers.get("content-type") ?? "" }, body: Buffer.from(await a.arrayBuffer()) }); } catch { await r.abort().catch(() => {}); } });
  return [c, p];
};
const shot = (p, n) => p.screenshot({ path: `out/${n}.jpg`, type: "jpeg", quality: 65 });
const step = async (name, res, f) => { try { await f(); } catch (e) { res[name + " сорвалось"] = String(e).split("\n")[0].slice(0, 160); } };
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
const pupils = async (l, size) => {
  const L = l ? "/" + l : "", tag = `${size[0]}-${l || "en"}`, res = {}, [c, p] = await open(size);
  await step("ученики", res, async () => {
    await p.goto(base + L + "/disciples?step=2", { waitUntil: "load" }); await p.waitForTimeout(1500); await p.fill("#q", l ? "Сатсварупа" : "Satsvarupa"); await p.waitForTimeout(1200);
    await shot(p, `poisk-${tag}`); res["найдено"] = await p.locator("#hits [data-i], [data-i]:visible").count(); await p.locator("[data-i]:visible").first().click(); await p.waitForTimeout(900); res["окно"] = await p.locator("#who[open]").count(); res["ссылка на учителя"] = await p.locator("#who .context-person").count(); await shot(p, `uchenik-${tag}`);
    await p.keyboard.press("Escape"); await p.waitForTimeout(600); await p.reload({ waitUntil: "load" }); await p.waitForTimeout(1500); res["после обновления"] = await p.inputValue("#q"); if (!l) { }
    await p.locator("[data-i]:visible").first().click(); await p.waitForTimeout(700); if (await p.locator("#who .context-person").count()) { await p.locator("#who .context-person").first().click(); await p.waitForTimeout(2000); res["ушли"] = path(p); await p.goBack(); await p.waitForTimeout(2500); res["вернулись"] = path(p); res["поиск цел"] = await p.inputValue("#q"); res["окно снова"] = await p.locator("#who[open]").count(); await p.keyboard.press("Escape"); await p.waitForTimeout(700); } else { await p.keyboard.press("Escape"); await p.waitForTimeout(700); }
    await p.locator("#clear").click(); await p.reload({ waitUntil: "load" }); await p.waitForTimeout(1200); res["после очистки"] = await p.inputValue("#q");
  });
  if (p.errs.length) res["ошибки"] = p.errs; say(`ученики ${l || "en"} ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
const centers = async (size) => {
  const res = {}, [c, p] = await open(size); await step("центры", res, async () => { await p.goto(base + "/iskcon/centers", { waitUntil: "load" }); await p.waitForTimeout(4000); res["карточек"] = await p.locator("article").count(); res["адрес"] = path(p); await shot(p, `centry-${size[0]}`); });
  if (p.errs.length) res["ошибки"] = p.errs; say(`центры ${size[0]}: ${JSON.stringify(res)}`); await c.close();
};
for (const s of [[390, 844], [820, 1180], [1440, 900]]) { await Promise.all([pupils("ru", s), pupils("", s)]); }
fs.writeFileSync("out/itog.txt", out.join("\n") + "\n"); await b.close();
