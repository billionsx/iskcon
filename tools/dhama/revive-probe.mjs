// Оживает ли главная: после ухода в приложение и возврата; после сбоя данных; без лишних запросов на первом экране.
import { webkit } from "playwright";
import fs from "node:fs";
const base = process.argv[2], LIVE = "https://mahabhava.com", out = []; const b = await webkit.launch();
const run = async (name, path, size, { fail = 0, away = false } = {}) => {
  const [w, h] = size, c = await b.newContext({ viewport: { width: w, height: h }, ignoreHTTPSErrors: true, serviceWorkers: "block" }), p = await c.newPage(), asked = []; let left = fail;
  await c.route(/\/(media|api|content|cdn-cgi)\//, async (r) => { const u = new URL(r.request().url()); if (u.origin !== base) return r.continue(); if (/content\/detail/.test(u.pathname) && left-- > 0) return r.fulfill({ status: 503, body: "{}" }); try { const a = await fetch(LIVE + u.pathname + u.search); await r.fulfill({ status: a.status, headers: { "content-type": a.headers.get("content-type") ?? "" }, body: Buffer.from(await a.arrayBuffer()) }); } catch { await r.abort(); } });
  p.on("request", (r) => asked.push(r.url().replace(base, ""))); const errs = []; p.on("pageerror", (e) => errs.push(String(e).slice(0, 120)));
  const live = () => p.evaluate(() => { const s = document.querySelector(".mds:not(#first)"); return !!s && s.scrollHeight > innerHeight * 2 && (document.querySelector(".mds-main")?.children.length ?? 0) > 0; });
  const until = async (ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await live().catch(() => false)) return Date.now() - t; await p.waitForTimeout(100); } return -1; };
  await p.goto(base + path, { waitUntil: "commit" }); const first = await until(30000), res = { "ожила, мс": first }; await p.waitForTimeout(2500);
  const js = asked.filter((x) => /AcharyaScreen|BooksHub|bookCatalog|BookHeroCard|PracticeHub|reading-|AccountScreen|bookSearch|auth\/me|Gentium/.test(x)); res["лишние запросы"] = js.length; res["данные запрошены раз"] = asked.filter((x) => /content\/detail/.test(x)).length;
  if (away) { await p.evaluate(() => window.dispatchEvent(new CustomEvent("iol:auth-required"))); await p.waitForTimeout(1500); res["ушли на"] = new URL(p.url()).pathname; await p.goBack(); await p.waitForTimeout(300); res["вернулись на"] = new URL(p.url()).pathname; res["снова жива, мс"] = await until(8000); res["язык"] = await p.evaluate(() => document.querySelector(".mds:not(#first)")?.lang || document.documentElement.lang); }
  if (errs.length) res["ошибки"] = errs; out.push(`${name} ${path} ${w}: ${JSON.stringify(res)}`); console.log(out.at(-1)); await p.screenshot({ path: `out/${name}-${w}-${path.replace(/\W/g, "") || "en"}.jpg`, type: "jpeg", quality: 60 }); await c.close();
};
// Заметка: набрали и сразу «Назад» — слова на месте; дописали старую и сразу «Назад» — тоже.
const note = async (path, size) => {
  const [w, h] = size, c = await b.newContext({ viewport: { width: w, height: h }, ignoreHTTPSErrors: true, serviceWorkers: "block" }), p = await c.newPage(), res = {};
  const all = () => p.evaluate(() => Object.keys(localStorage).map((k) => localStorage.getItem(k)).join(" "));
  try {
    await p.goto(base + path, { waitUntil: "load" }); await p.getByRole("button", { name: /^(Новая заметка|New note)$/ }).first().click({ timeout: 15000 });
    const ed = p.locator("[contenteditable=true]").first(); await ed.waitFor({ timeout: 8000 }); await p.keyboard.type("Слово первое"); await p.goBack(); await p.waitForTimeout(900);
    res["новая сохранена"] = (await all()).includes("Слово первое"); res["в списке"] = await p.locator("[data-note-row]").count(); res["адрес"] = new URL(p.url()).pathname;
    await p.locator("[data-note-row]").first().click(); await p.getByRole("button", { name: /^(Редактировать|Edit)$/ }).first().click({ timeout: 8000 }); await ed.waitFor({ timeout: 8000 }); await p.keyboard.type(" и второе"); await p.goBack(); await p.waitForTimeout(900);
    res["правка сохранена"] = (await all()).includes("и второе");
    await p.getByRole("button", { name: /^(Новая заметка|New note)$/ }).first().click(); await ed.waitFor({ timeout: 8000 }); await p.goBack(); await p.waitForTimeout(900); res["пустая не осталась, в списке"] = await p.locator("[data-note-row]").count();
  } catch (e) { res["сорвалось"] = String(e).slice(0, 200); }
  out.push(`заметка ${path} ${w}: ${JSON.stringify(res)}`); console.log(out.at(-1)); await p.screenshot({ path: `out/note-${w}-${path.replace(/\W/g, "")}.jpg`, type: "jpeg", quality: 60 }); await c.close();
};
fs.mkdirSync("out", { recursive: true });
const P = [390, 844], T = [820, 1180], M = [1440, 900];
for (const s of [P, T, M]) for (const l of ["/prabhupada-books/notes", "/ru/prabhupada-books/notes"]) await note(l, s);
if (!process.env.ONLYNOTE) for (const s of [P, T, M]) for (const l of ["/", "/ru"]) { await run("возврат", l, s, { away: true }); await run("сбой", l, s, { fail: 2 }); }
fs.writeFileSync("out/itog.txt", out.join("\n") + "\n"); await b.close();
