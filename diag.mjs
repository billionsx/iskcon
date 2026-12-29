import { webkit, chromium, devices } from "playwright";
for (const [name, eng] of [["webkit", webkit], ["chromium", chromium]]) {
  const b = await eng.launch(); let c;
  for (const u of ["/ru", "/", "/ru/history", "/ru/prabhupada-books"]) for (const pass of ["чистый", "повторный"]) {
    if (pass === "чистый") c = await b.newContext({ ...devices["iPhone 15"] });
    const p = await c.newPage(), t0 = Date.now(), log = [], big = []; let nav = 0;
    p.on("console", (m) => { if (m.type() === "error") log.push("консоль: " + m.text().slice(0, 200)); });
    p.on("pageerror", (e) => log.push("ошибка: " + String(e).slice(0, 300)));
    p.on("requestfailed", (r) => log.push("не загрузилось: " + r.url().slice(0, 120) + " " + r.failure()?.errorText));
    p.on("response", (r) => { if (r.status() >= 400) log.push(r.status() + " " + r.url().slice(0, 140)); if (/\/assets\/.*js/.test(r.url())) big.push(r.url().split("/").pop()); });
    p.on("framenavigated", (f) => { if (f === p.mainFrame()) nav++; });
    await p.goto("https://mahabhava.com" + u, { waitUntil: "domcontentloaded" });
    const seen = await p.waitForFunction(() => document.querySelector("h1") && !document.querySelector("[role=status][aria-label='Загрузка']"), null, { timeout: 25000 }).then(() => Date.now() - t0, () => "НЕ ПОЯВИЛОСЬ");
    await p.waitForTimeout(8000);
    console.log(`== ${name} ${u} ${pass}: содержимое через ${seen} мс, переходов ${nav}, файлов кода ${big.length}, текст ${await p.evaluate(() => document.body.innerText.length)}`); [...new Set(log)].slice(0, 8).forEach((x) => console.log("   " + x));
    await p.close();
  }
  await b.close();
}
