// Движение сцен и окон: слова сцены сменяются мягко и по одной, окна гаснут при закрытии, прокрутка нигде не останавливается сама.
// node anim_check.mjs <адрес> <webkit|chromium> <ширина> <высота>. Около минуты на размер.
import { webkit, chromium } from "playwright";
const [url, eng = "webkit", W = "390", H = "844"] = process.argv.slice(2), touch = +W < 1069; let bad = 0; const say = (ok, ...x) => { if (!ok) bad++; console.log(ok ? "ДА " : "НЕТ", ...x); };
const b = await (eng === "webkit" ? webkit : chromium).launch(), c = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 2, isMobile: touch, hasTouch: touch }), p = await c.newPage(); p.on("pageerror", (e) => { console.log("ОШИБКА", e.message.slice(0, 200)); bad++; });
await p.goto(url, { waitUntil: "domcontentloaded" }); await p.waitForSelector(".mds-pin", { timeout: 60000 }); await p.waitForTimeout(3000);
say((await p.evaluate(() => getComputedStyle(document.querySelector(".mds")).scrollSnapType)) === "none", "прокрутка страницы без остановок");
const out = await p.evaluate(async () => {
  const el = document.querySelector(".mds"), res = [], frame = () => new Promise((ok) => requestAnimationFrame(ok)), rest = (ms) => new Promise((ok) => setTimeout(ok, ms));
  for (const n of [...el.querySelectorAll(".mds-pin[data-steps]")].filter((x) => +x.dataset.steps > 1 && x.querySelectorAll(".mds-step").length > 1 && !x.classList.contains("mds-turn")).slice(0, 7)) {
    const all = +n.dataset.steps, top = n.getBoundingClientRect().top + el.scrollTop, room = n.offsetHeight - el.clientHeight, lists = [...n.querySelectorAll(".mds-steps")]; if (room < 50) continue;
    const at = (k) => top + room * ((k + 0.5) / (all + 0.8)); el.scrollTop = at(0); await rest(900); let two = 0, soft = 0, dark = 0;
    for (let k = 1; k < Math.min(all, 4); k++) { el.scrollTop = at(k); for (let f = 0; f < 45; f++) { await frame(); for (const L of lists) { const on = [...L.children].filter((x) => { const s = getComputedStyle(x); return s.visibility !== "hidden" && +s.opacity > 0.02; }); if (on.length > 1) two++; const o = on[0] ? +getComputedStyle(on[0]).opacity : 0; if (o > 0.03 && o < 0.97) soft++; if (!on.length) dark++; } } }
    const k = Math.min(all, 4) - 1, last = lists.every((L) => { const x = [...L.children].filter((y) => y.classList.contains("on")); return x.length === 1 && +getComputedStyle(x[0]).opacity > 0.97; }); res.push([n.className.replace(/mds-/g, "").slice(0, 34), two, soft, dark, last, k]);
  }
  return res;
});
for (const [name, two, soft, dark, last] of out) say(!two && soft > 2 && last, name, "| двух надписей сразу:", two, "| мягких кадров:", soft, "| пустых:", dark, "| слово стоит:", last);
// окно: открывается и уходит движением
const opener = p.locator("button[aria-haspopup=dialog], .mds-tide button, .mds-road button, .mds-film button, .mds-cast li button, .ab-high li button").first();
if (await opener.count()) {
  await opener.scrollIntoViewIfNeeded(); await p.waitForTimeout(1200); await opener.click(); await p.waitForTimeout(700); const kind = await p.evaluate(() => (document.querySelector("dialog[open]") ? "dialog[open]" : document.querySelector(".mds-view") ? ".mds-view" : "")); say(!!kind, "окно открылось", kind);
  if (kind) { const t = await p.evaluate(async (q) => { const d = document.querySelector(q); (d.querySelector("button[aria-label]") ?? d).click(); const t0 = performance.now(); let soft = 0; while (performance.now() - t0 < 1500) { await new Promise((ok) => requestAnimationFrame(ok)); const x = document.querySelector(q); if (!x) return [Math.round(performance.now() - t0), soft]; const o = +getComputedStyle(x).opacity; if (o < 0.97) soft++; } return [-1, soft]; }, kind); say(t[0] > 120 && t[0] < 600 && t[1] > 2, "окно закрылось за", t[0], "мс, мягких кадров", t[1]); }
} else console.log("—   окна на странице нет");
console.log(bad ? `ЗАМЕЧАНИЙ ${bad}` : "ДВИЖЕНИЕ: всё мягко"); await b.close(); process.exit(bad ? 1 : 0);
