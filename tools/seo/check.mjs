/**
 * Сайт глазами поисковика: без запуска скриптов. node tools/seo/check.mjs <сайт> [all]
 * Берёт карту сайта, открывает каждую страницу и сверяет: ответ 200, поиск разрешён, один заголовок, одно описание, главный адрес свой,
 * языки ссылаются друг на друга, заголовки и описания не повторяются. Закрытые адреса обязаны остаться закрытыми.
 * Без «all» из трудов ачарьев и глав берётся каждая десятая страница.
 */
const BASE = (process.argv[2] ?? "https://mahabhava.com").replace(/\/$/, ""), ALL = process.argv[3] === "all", SITE = "https://mahabhava.com", LOCAL = /localhost/.test(BASE);
const UA = "Mozilla/5.0 (compatible; mahabhava-seo-check)", bad = [], note = [], say = (x) => bad.push(x);
const get = async (p, o = {}) => { for (let i = 0; ; i++) { try { const r = await fetch(BASE + p, { headers: { "User-Agent": UA }, redirect: "manual", ...o }), text = o.method === "HEAD" ? "" : await r.text(); return { status: r.status, h: r.headers, text }; } catch (e) { if (i > 2) return { status: 0, h: new Headers(), text: String(e) }; await new Promise((f) => setTimeout(f, 1500)); } } };
const un = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const all = (s, re) => [...s.matchAll(re)].map((m) => un(m[1]));
const pathOf = (u) => u.replace(SITE, "") || "/";

/* ── что закрыто ── */
const SHUT = ["/hero", "/books", "/bhagavad-gita", "/id", "/japa", "/feed", "/center/moscow", "/prabhupada-books/search", "/ru/prabhupada-books/favorites", "/prabhupada-books/notes", "/prabhupada-books/print", "/acharya-books/works/no-such-work", "/no-such-page", "/manifest.webmanifest", ...(LOCAL ? [] : ["/api/content/pkl", "/api/content/detail?slug=-mahabhava", "/books/manifest.json"])];
for (const p of SHUT) { const r = await get(p); if (r.status >= 300 && r.status < 400) continue; if (!/noindex/.test(r.h.get("x-robots-tag") ?? "")) say(`${p}: адрес должен быть закрыт от поиска, а он открыт (${r.status})`); }

/* ── robots.txt и карта ── */
const robots = await get("/robots.txt"); if (robots.status !== 200 || !/^Sitemap: /m.test(robots.text) || /^Disallow: \/\s*$/m.test(robots.text)) say(`robots.txt: ${robots.status} ${robots.text.slice(0, 200)}`);
const index = await get("/sitemap.xml"), parts = all(index.text, /<loc>([^<]+)<\/loc>/g).map(pathOf).filter((x) => !LOCAL || !/-text-/.test(x));   // тексты книг лежат в хранилище, в пробной сборке их нет: tools/seo/library.ts
 if (!parts.length) say("sitemap.xml пуст");
const pages = [], inventory = new Map(); let total = 0;
for (const part of parts) {
  const m = await get(part), urls = [...m.text.matchAll(/<url>(.*?)<\/url>/gs)].map((x) => ({ at: pathOf(un(/<loc>([^<]+)/.exec(x[1])[1])), twins: [...x[1].matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map((y) => [y[1], pathOf(un(y[2]))]) }));
  if (m.status !== 200 || !urls.length) say(`${part}: ${m.status}, страниц ${urls.length}`); if (urls.length > 50000 || m.text.length > 50e6) say(`${part}: карта больше допустимого`);
  for (const row of urls) { if (inventory.has(row.at)) say(`${row.at}: повторный адрес в карте сайта`); else inventory.set(row.at, row.twins); }
  total += urls.length; note.push(`${part}: ${urls.length}`); pages.push(...(ALL || /pages|books/.test(part) ? urls : urls.filter((_, i) => i % 10 < 1)));
}

for (const [at, twins] of inventory) {
  for (const [lang, url] of twins) {
    const other = inventory.get(url);
    if (!other) say(`${at}: hreflang ${lang} ведёт на адрес вне карты: ${url}`);
    else if (other.map((x) => x.join(" ")).sort().join() !== twins.map((x) => x.join(" ")).sort().join()) say(`${at}: hreflang не взаимны с ${url}`);
  }
}

/* ── каждая страница ── */
const titles = new Map(), words = new Map(), rows = [], one = async ({ at, twins }) => {
  const r = await get(at), s = r.text, head = s.split("</head>")[0]; if (r.status !== 200) return say(`${at}: ответ ${r.status}`);
  if (/noindex/.test(r.h.get("x-robots-tag") ?? "")) say(`${at}: закрыта заголовком`);
  const meta = all(head, /<meta name="(?:robots|googlebot)" content="([^"]*)"/g); if (meta.length > 1 || meta.some((x) => /noindex|nofollow/.test(x))) say(`${at}: мета robots: ${meta.join(" | ")}`);
  const title = all(head, /<title>([^<]*)<\/title>/g), about = all(head, /<meta name="description" content="([^"]*)"/g), canon = all(head, /<link rel="canonical" href="([^"]*)"/g);
  if (title.length !== 1 || !title[0]?.trim()) say(`${at}: заголовков ${title.length}`); if (about.length !== 1 || !about[0]?.trim()) say(`${at}: описаний ${about.length}`);
  if (canon.length !== 1 || decodeURI(pathOf(canon[0] ?? "")) !== decodeURI(at)) say(`${at}: главный адрес ${canon.join(" | ") || "не назван"}`);
  const lang = /<html[^>]* lang="([^"]+)"/.exec(s)?.[1], own = twins.find(([l, p]) => p === at && l !== "x-default")?.[0]; if (own && lang !== own) say(`${at}: язык страницы ${lang}, а в карте ${own}`);
  const alt = [...head.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((x) => `${x[1]} ${pathOf(un(x[2]))}`).sort().join(), want = twins.map((x) => x.join(" ")).sort().join(); if (twins.length && alt !== want) say(`${at}: языки на странице «${alt}», в карте «${want}»`);
  const img = all(head, /<meta property="og:image" content="([^"]*)"/g); if (img.length !== 1 || !img[0]?.trim()) say(`${at}: снимков для превью ${img.length}`);
  for (const tag of ["og:title", "og:description", "og:image:alt"]) { const v = all(head, new RegExp(`<meta property="${tag}" content="([^"]*)"`, "g")); if (v.length !== 1 || !v[0]?.trim()) say(`${at}: ${tag} отсутствует, пуст или повторяется`); }
  const seen = (m, k, what) => { if (!k) return; const key = `${lang ?? ""}\n${k.trim()}`, was = m.get(key); if (was) say(`${at}: ${what} как у ${was}: ${k.slice(0, 80)}`); else m.set(key, at); }; seen(titles, title[0], "заголовок"); seen(words, about[0], "описание");
  const raw = LOCAL && /^(\/ru)?\/(prabhupada|acharya)-books\/[a-z-]+$/.test(at) && !/works$/.test(at);   // книга библиотеки: её тексты лежат в хранилище
  const h1 = (s.match(/<h1[\s>]/g) ?? []).length, ld = all(s, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g); for (const x of ld) try { JSON.parse(x); } catch { say(`${at}: данные ld+json не читаются`); }
  if (!ld.length) say(`${at}: нет данных schema.org`); if (h1 !== 1 && !raw) say(`${at}: заголовков h1 ${h1}`);
  const body = s.replace(/<head>[\s\S]*?<\/head>/, "").replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (body.split(" ").length < 40 && !raw) say(`${at}: без скриптов видно слов ${body.split(" ").length}`);
  const noAlt = (s.match(/<img(?![^>]*\balt\s*=)[^>]*>/g) ?? []).length; if (noAlt) say(`${at}: изображений без alt ${noAlt}`);
  rows.push({ at, title: title[0], about: about[0], img: img[0], h1, ld: ld.length, words: body.split(" ").length, noAlt });
};
for (let i = 0; i < pages.length; i += 6) await Promise.all(pages.slice(i, i + 6).map(one));
if (!LOCAL) for (const u of new Set(rows.map((x) => x.img))) { const r = await get(pathOf(u), { method: "HEAD" }); if (r.status !== 200 || !/^image\//.test(r.h.get("content-type") ?? "")) say(`снимок превью не открывается: ${u} (${r.status})`); }
rows.sort((a, b) => a.words - b.words);
for (const x of ALL ? rows.filter((y, i) => i % 12 === 0 || y.words < 60) : rows) console.log(`${x.at}\t${x.title}\t${(x.about ?? "").slice(0, 160)}\th1 ${x.h1}\tld ${x.ld}\tслов ${x.words}\tбез подписи ${x.noAlt}`);
console.log(`\n${note.join("\n")}\n\nВ карте ${total}, просмотрено ${rows.length}, нарушений ${bad.length}`);
for (const x of bad.slice(0, 200)) console.log("::error::" + x);
process.exitCode = bad.length ? 1 : 0;   // не exit(): он обрывает журнал
