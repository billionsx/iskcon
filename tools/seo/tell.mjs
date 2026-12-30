/**
 * Сказать поисковикам о новых адресах: протокол IndexNow (Bing, Яндекс, Seznam, Naver). Кабинетов и входа не нужно: право подтверждает файл ключа в корне сайта.
 *   node tools/seo/tell.mjs <файл с прошлым списком> [all]
 * Шлёт только адреса, которых в прошлом списке не было, с «all» — всю карту. Google этого протокола не слушает: он читает карту сайта из robots.txt.
 */
import fs from "node:fs";
const SITE = "https://mahabhava.com", [file, all] = process.argv.slice(2), KEY = /INDEXNOW = "(\w+)"/.exec(fs.readFileSync(new URL("../../apps/web/src/seo/sitemap.ts", import.meta.url), "utf8"))[1];
const get = async (u) => { for (let i = 0; i < 3; i++) { const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (compatible; mahabhava-seo-check)" } }).catch(() => null); if (r?.ok) return r.text(); await new Promise((f) => setTimeout(f, 3000)); } throw new Error("не отвечает: " + u); };
const locs = (s) => [...s.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&"));
if ((await get(`${SITE}/${KEY}.txt`)).trim() !== KEY) throw new Error("файл ключа не на месте");
const now = []; for (const m of locs(await get(SITE + "/sitemap.xml"))) now.push(...locs(await get(m)));
console.log(`в карте ${now.length}`); let ok = true;
/* у каждого приёмника свой список отправленного: один может подтвердить сайт позже другого, и его адреса уйдут со следующей выкладкой */
for (const to of ["https://api.indexnow.org/indexnow", "https://yandex.com/indexnow"]) {
  const mine = file && `${file}.${new URL(to).hostname}`, was = new Set(mine && fs.existsSync(mine) ? fs.readFileSync(mine, "utf8").split("\n") : []), list = all === "all" ? now : now.filter((u) => !was.has(u)); let sent = true;
  for (let i = 0; i < list.length && sent; i += 5000) {
    const r = await fetch(to, { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify({ host: "mahabhava.com", key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: list.slice(i, i + 5000) }) }).catch((e) => ({ status: 0, text: async () => String(e) }));
    const t = await r.text(); console.log(`${to}: новых ${list.length}, ответ ${r.status} ${t.slice(0, 200)}`); sent = r.status === 200 || r.status === 202;
  }
  if (sent && mine) fs.writeFileSync(mine, now.join("\n")); ok &&= sent;
}
if (!ok) console.log("::warning::один из приёмников не взял адреса: уйдут со следующей выкладкой");
