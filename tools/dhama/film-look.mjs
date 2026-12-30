import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import { webkit } from "playwright";
const root = process.argv[2], T = { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", json: "application/json" };
const srv = http.createServer((q, r) => { const u = new URL(q.url, "http://x").pathname, m = /^\/(ru\/)?srila-prabhupada$/.exec(u), f = path.join(root, m ? `persona/prabhupada/${m[1] ? "ru" : "en"}.html` : u); if (u.startsWith("/media/")) { r.writeHead(302, { location: "https://mahabhava.com" + u }); r.end(); return; } if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": T[f.split(".").pop()] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
fs.mkdirSync("out", { recursive: true }); const b = await webkit.launch(), log = [];
await Promise.all([[390, 844, "ru"], [390, 844, "en"], [820, 1180, "ru"], [1440, 900, "ru"], [1440, 900, "en"]].map(async ([w, h, l]) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 1200, hasTouch: w < 1200 }), p = await c.newPage(), n = `${l}-${w}`; p.on("pageerror", (e) => log.push(`${n} ОШИБКА ${e.message}`));
  await p.goto(`http://localhost:${srv.address().port}/${l === "ru" ? "ru/" : ""}srila-prabhupada`); await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelector("#film").scrollIntoView()); await p.waitForTimeout(600); await p.evaluate(() => scrollBy(0, -20)); await p.waitForTimeout(4000); await p.screenshot({ path: `out/${n}-1.jpg`, type: "jpeg", quality: 80 });
  await p.evaluate(() => { const r = document.querySelector(".sp-reel").getBoundingClientRect(); scrollBy(0, r.bottom - innerHeight + 60); }); await p.waitForTimeout(2500); await p.screenshot({ path: `out/${n}-2.jpg`, type: "jpeg", quality: 80 });
  await p.click(".sp-reel .pill"); await p.waitForTimeout(12000); await p.screenshot({ path: `out/${n}-3.jpg`, type: "jpeg", quality: 80 });
  log.push(`${n} ${JSON.stringify(await p.evaluate(() => { const v = document.querySelector("dialog video"), l = document.querySelector(".sp-reel video"); return { wide: document.documentElement.scrollWidth, src: v.src, open: v.closest("dialog").open, t: v.currentTime, vw: v.videoWidth, err: v.error && v.error.message, loop: [l.currentTime, l.videoWidth, l.paused], box: v.getBoundingClientRect().toJSON() }; }))}`);
}));
fs.writeFileSync("out/log.txt", log.join("\n")); console.log(log.join("\n")); await b.close(); srv.close();
