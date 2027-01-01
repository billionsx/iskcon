/** Дополнительная диагностика Г7. Только локальный HTTP(S), без переходов по внешним URL.
 * node tools/seo/lengths-local.mjs http://localhost:8787
 * Состав карт фиксируется; карты текстов R2 и книги без R2 отмечаются как пропуски, не как прошедшие.
 * Для текстов книг из локального экспорта: tools/seo/library-local.ts.
 */
import { execFileSync } from "node:child_process";

const base = new URL(process.argv[2] || "http://localhost:8787");
const SITE = "https://mahabhava.com";
if (!["http:", "https:"].includes(base.protocol) || !["localhost", "127.0.0.1", "[::1]"].includes(base.hostname) || base.username || base.password || base.pathname !== "/" || base.search || base.hash) throw Error("Только локальный сервер.");
// Полный набор именованных сущностей HTML5 из стандартной библиотеки Python, без пакетов и сети.
const entities = JSON.parse(execFileSync("python3", ["-c", "import json, html.entities; print(json.dumps(html.entities.html5))"], { encoding: "utf8" }));
const decode = (s) => s.replace(/&(#x[0-9a-f]+;?|#\d+;?|[A-Za-z][A-Za-z0-9]*;?)/gi, (m, k) => {
  if (k[0] !== "#") return entities[k] ?? m;
  const hex = k[1].toLowerCase() === "x", n = parseInt(k.slice(hex ? 2 : 1), hex ? 16 : 10);
  return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : "\ufffd";
});
const counts = (s, segmenter) => {
  const value = decode(s).trim();
  return [value.length, Array.from(value).length, Array.from(segmenter.segment(value)).length];
};
const code = (p) => {
  const u = new URL(decode(p));
  if (u.origin !== SITE || u.search || u.hash) throw Error("Неверный адрес карты.");
  return u.pathname;
};
const get = (path) => {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) throw Error("Неверный локальный путь.");
  const url = new URL(path, base);
  if (url.origin !== base.origin) throw Error("Внешний адрес.");
  return fetch(url, { redirect: "manual", signal: AbortSignal.timeout(30000) });
};
const locations = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => code(m[1]));
const pages = new Set(), omitted = [];
let unreadMaps = 0, duplicate = 0, visited = 0, missing = 0, raw = 0, titleLong = 0, short = 0, long = 0;
const readMap = async (p) => {
  const r = await get(p); if (!r.ok) throw Error("Карта недоступна.");
  const paths = locations(await r.text()); if (!paths.length) throw Error("Карта пуста.");
  return paths;
};
const parts = await readMap("/sitemap.xml").catch(() => []);
if (!parts.length) unreadMaps++;
for (const map of new Set(parts)) {
  if (map.startsWith("/sitemap-text-")) { omitted.push(map); continue; }
  const list = await readMap(map).catch(() => null);
  if (!list) { unreadMaps++; console.log("missing-map", map); continue; }
  for (const p of list) {
    if (pages.has(p)) { duplicate++; console.log("duplicate-address", p); }
    pages.add(p);
  }
}
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const scan = async (p) => {
  const r = await get(p).catch(() => null);
  if (!r?.ok) { missing++; console.log("missing-page", p, r?.status ?? 0); return; }
  const s = await r.text();
  // Соответствует действующей локальной проверке check.mjs: без R2 у книги нет настоящего H1.
  if (/^(\/ru)?\/(prabhupada|acharya)-books\/[a-z-]+$/.test(p) && !p.endsWith("/works") && !/<h1[\s>]/.test(s)) { raw++; console.log("needs-R2", p); return; }
  const head = s.split(/<\/head>/i)[0];
  const t = [...head.matchAll(/<title>([^<]*)<\/title>/gi)], d = [...head.matchAll(/<meta name="description" content="([^"]*)"/gi)];
  if (t.length !== 1 || d.length !== 1 || !decode(t[0][1]).trim() || !decode(d[0][1]).trim()) { missing++; console.log("missing-meta", p, t.length, d.length); return; }
  visited++;
  const a = counts(t[0][1], segmenter), b = counts(d[0][1], segmenter);
  // Совпадаем с прежним счётом JS length; code points и graphemes показываем отдельно.
  const bad = a[0] > 60 || b[0] < 120 || b[0] > 160;
  titleLong += Number(a[0] > 60); short += Number(b[0] < 120); long += Number(b[0] > 160);
  console.log(JSON.stringify({ path: p, title: a, description: b, outside: bad }));
};
const list = [...pages];
for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(scan));
console.log(JSON.stringify({ unit: ["utf16", "unicode-codepoints", "grapheme-clusters"], maps: parts.length, omitted, unreadMaps, urls: pages.size, visited, missing, needsR2: raw, duplicate, titleLong, short, long }));
// Неполный охват никогда не выдаём за полный успех, даже если проверенные страницы корректны.
process.exitCode = unreadMaps || omitted.length || missing || raw ? 2 : duplicate || titleLong || short || long ? 1 : 0;
