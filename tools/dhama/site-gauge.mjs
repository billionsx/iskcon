import { webkit } from "playwright"; import fs from "node:fs";
const out = process.argv[4]; fs.mkdirSync(out, { recursive: true });
const b = await webkit.launch(), c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }), p = await c.newPage();
await p.goto("https://www.apple.com/ru/iphone/", { waitUntil: "load", timeout: 60000 }).catch(() => p.goto("https://www.apple.com/iphone/", { waitUntil: "load" })); await p.waitForTimeout(2500);
const r = await p.evaluate(async () => {
  const S = [[12,-.12,"Text"],[14,-.224,"Text"],[17,-.374,"Text"],[19,.228,"Display"],[21,.231,"Display"],[24,.216,"Display"],[28,.196,"Display"],[32,.128,"Display"],[40,0,"Display"],[48,-.144,"Display"],[56,-.28,"Display"],[64,-.576,"Display"],[80,-1.2,"Display"],[96,-1.44,"Display"]];
  const T = { ru: "Шрила Прабхупада проводит посвящение и даёт имя", en: "The quick brown fox jumps over the lazy dog again" }, res = [];
  const box = document.createElement("div"); box.style.cssText = "position:fixed;inset:0;background:#000;color:#f5f5f7;z-index:99999999;padding:20px;overflow:hidden"; document.body.append(box);
  const mk = (t, fam, fs, w, ls) => { const s = document.createElement("span"); s.style.cssText = `position:static;display:inline-block;white-space:nowrap;font:${w} ${fs}px/1.3 ${fam};letter-spacing:${ls}`; s.textContent = t; box.append(s, document.createElement("br")); return s; };
  for (const [fs, k, f] of S) for (const w of [400, 600]) for (const l of ["ru", "en"]) {
    const web = `"SF Pro ${f}"`; await document.fonts.load(`${w} ${fs}px ${web}`, T[l]).catch(() => 0);
    const A = mk(T[l], `${web}, monospace`, fs, w, k + "px"), B = mk(T[l], "-apple-system", fs, w, "normal"), C = mk(T[l], "-apple-system", fs, w, k + "px"), D = mk(T[l], `"SF Pro ${fs < 20 ? "Text" : "Display"}x", -apple-system`, fs, w, "0px");
    const n = T[l].length, W = (x) => +x.getBoundingClientRect().width.toFixed(2);
    res.push({ fs, w, l, apple: W(A), sys0: W(B), sysTab: W(C), zero: W(D), need: +((W(A) - W(B)) / n).toFixed(3), now: k });
  }
  box.innerHTML = ""; for (const [fs, k, f] of S.slice(0, 9)) { mk(T.ru, `"SF Pro ${f}"`, fs, 400, k + "px"); mk(T.ru, "-apple-system", fs, 400, "normal"); mk(T.ru, "-apple-system", fs, 400, k + "px"); }
  return { res, fonts: [...document.fonts].filter((x) => x.status === "loaded").map((x) => x.family + " " + x.weight + " " + x.unicodeRange.slice(0, 30)), ua: navigator.userAgent };
});
fs.writeFileSync(out + "/m.json", JSON.stringify(r)); await p.screenshot({ path: out + "/m.png" }); fs.writeFileSync(out + "/found.json", "{}"); await b.close();
