import { webkit, devices } from "playwright"; import sharp from "sharp"; import fs from "fs";
const path = process.argv[2], name = path.replace(/\W+/g, "_") || "home"; fs.mkdirSync("out", { recursive: true });
const b = await webkit.launch(), c = await b.newContext({ ...devices["iPhone 14"], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const p = await c.newPage(), errors = []; p.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
const r = await p.goto("https://mahabhava.com" + path, { waitUntil: "domcontentloaded", timeout: 60000 });
const res = { path, status: r.status(), errors, rows: [] };
await p.waitForFunction(() => document.querySelector(".mds-main")?.children.length > 2 || (!document.querySelector("#root") && document.body.innerText.length > 300), null, { timeout: 40000 }).catch(() => (res.slow = true));
const info = () => p.evaluate(() => { const m = document.querySelector(".mds"), s = m && m.scrollHeight > m.clientHeight + 50 ? m : document.scrollingElement; window.__s = s;
  return { mds: s === m, h: s.scrollHeight, w: s.scrollWidth, snap: getComputedStyle(s).scrollSnapType, held: document.querySelectorAll("img.mds-hold").length, frozen: m ? [...m.querySelectorAll(".mds-main > *")].filter((n) => n.style.contentVisibility === "auto").length : 0 }; });
res.start = await info();
const look = () => p.evaluate(() => { const vis = (i) => { const q = i.getBoundingClientRect(); return q.width > 40 && q.height > 40 && q.top < innerHeight - 20 && q.bottom > 60 && q.left < innerWidth - 10 && q.right > 10; };
  const im = [...document.images].filter(vis); return { y: Math.round(__s.scrollTop), h: __s.scrollHeight, w: __s.scrollWidth, n: im.length, hidden: im.filter((i) => getComputedStyle(i).visibility === "hidden" && i.classList.contains("mds-hold")).length, unloaded: im.filter((i) => !i.complete || !i.naturalWidth).length }; });
const lit = async (buf) => { const { data, info: f } = await sharp(buf).extract({ left: 0, top: 60, width: 390, height: 780 }).greyscale().raw().toBuffer({ resolveWithObject: true }); let n = 0; for (const v of data) if (v > 45) n++; return +(100 * n / (f.width * f.height)).toFixed(2); };
const step = 760, shots = [], stop = Date.now() + 200000; let want = 0;
for (let k = 0; Date.now() < stop; k++) {
  const t0 = Date.now(); if (k) { want += step; await p.evaluate((d) => __s.scrollBy(0, d), step); await p.waitForTimeout(150); }
  const a = await look(), buf = await p.screenshot(), l = await lit(buf); const row = { k, ...a, lit: l };
  if (l < 0.6 || a.hidden || a.unloaded) { await p.waitForTimeout(1500); const a2 = await look(), b2 = await p.screenshot(); row.later = { y: a2.y, hidden: a2.hidden, unloaded: a2.unloaded, lit: await lit(b2) }; }
  res.rows.push(row); shots.push(buf); if (a.y + 844 >= a.h - 4) { res.reached = true; break; } if (k > 2 && a.y === res.rows[k - 1].y) { res.stuck = a.y; break; }
}
// обратно вверх: ход не теряется и страница не прыгает
const back = []; for (let k = 0; k < 6; k++) { const y0 = (await look()).y; await p.evaluate(() => __s.scrollBy(0, -1500)); await p.waitForTimeout(400); const z = await look(); back.push([y0, z.y, z.hidden]); } res.back = back;
res.end = await info(); await b.close();
const W = 156, H = 338, per = 24; for (let s = 0; s < shots.length; s += per) { const part = await Promise.all(shots.slice(s, s + per).map((x) => sharp(x).resize(W, H).toBuffer()));
  await sharp({ create: { width: 8 * (W + 6), height: Math.ceil(part.length / 8) * (H + 6), channels: 3, background: "#803" } }).composite(part.map((input, i) => ({ input, left: (i % 8) * (W + 6), top: Math.floor(i / 8) * (H + 6) }))).jpeg({ quality: 80 }).toFile(`out/${name}-${s / per}.jpg`); }
fs.writeFileSync(`out/${name}.json`, JSON.stringify(res)); console.log(path, res.status, JSON.stringify(res.start), "экранов", res.rows.length, "до конца", !!res.reached, "ошибок", errors.length);
