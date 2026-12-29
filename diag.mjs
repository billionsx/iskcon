import { webkit, chromium, devices } from "playwright";
const site = "https://mahabhava.com", b = await webkit.launch(), t0 = Date.now(), sec = () => Math.round((Date.now() - t0) / 1000), stop = Number(process.env.SECS || 420) * 1000;
const hash = async () => (await (await fetch(site + "/ru", { cache: "no-store" })).text()).match(/index-([\w-]+)\.js/)?.[1];
const first = await hash(); console.log("сборка до выпуска", first);
// вкладка, открытая до выпуска
const old = await (await b.newContext({ ...devices["iPhone 15"] })).newPage(); await old.goto(site + "/ru"); await old.waitForSelector("h1", { timeout: 30000 });
const names = await old.evaluate(async () => { const s = [...document.querySelectorAll("script[src]")].map((x) => x.src).find((x) => /index-/.test(x)); return [...new Set((await (await fetch(s)).text()).match(/assets\/[\w.-]+\.(?:js|css)/g))]; });
console.log("файлов прежней сборки", names.length);
let n = 0, bad = 0, changed = 0; const seen = new Set();
while (Date.now() - t0 < stop && !(changed && Date.now() - changed > 100000)) {
  await Promise.all(["/ru", "/", "/ru/prabhupada-books"].map(async (u) => {
    const c = await b.newContext({ ...devices["iPhone 15"], serviceWorkers: "block" }), p = await c.newPage(); let miss = [];
    p.on("response", (r) => { if (/\/assets\//.test(r.url()) && (r.status() >= 400 || /html/.test(r.headers()["content-type"] || ""))) miss.push(r.status() + " " + r.url().split("/").pop()); });
    const ok = await p.goto(site + u).then(() => p.waitForSelector("h1", { timeout: 15000 })).then(() => 1, () => 0); n++;
    const h = await p.evaluate(() => [...document.querySelectorAll("script[src]")].map((x) => x.src.split("/").pop()).join()).catch(() => "?");
    if (!seen.has(h)) { seen.add(h); console.log(sec() + " с: " + u + " → " + h); }
    if (!ok || miss.length) { bad += ok ? 0 : 1; console.log(`${sec()} с: ${u} ${ok ? "открылась" : "НЕ ОТКРЫЛАСЬ"}, не пришло: ${miss.join(" ")}`); }
    await c.close();
  }));
  const h = await hash(); if (h !== first && !changed) { changed = Date.now(); console.log(sec() + " с: новая сборка " + h); }
}
console.log(`заходов ${n}, пустых ${bad}, смена ${changed ? "видна" : "не видна"}`);
const lost = await old.evaluate(async (ns) => { const r = []; for (const x of ns) { const a = await fetch("/" + x + "?t=1", { cache: "no-store" }); if (!a.ok || /html/.test(a.headers.get("content-type"))) r.push(x + " " + a.status); } return r; }, names).catch((e) => ["вкладка обновилась сама: " + String(e).slice(0, 80)]);
console.log("старая вкладка: не нашлось файлов", lost.length, lost.slice(0, 5));
await old.evaluate(() => { history.pushState({}, "", "/japa"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }); await old.waitForTimeout(5000);
console.log("старая вкладка, переход на другой экран:", old.url(), "текста", await old.evaluate(() => document.body.innerText.length), (await old.evaluate(() => document.body.innerText)).slice(0, 120).replace(/\n/g, " · "));
await b.close();
