#!/usr/bin/env node
/**
 * Все страницы mahabhava.com связаны между собой. Слово владельца 29.12.2026: «Все страницы должны быть связаны со всеми страницами единого
 * сайта mahabhava.com через удобную навигацию в точности apple.com».
 *
 * Страницы собираются так же, как на сайте, на всех языках, где они открыты (src/dhama/langs.ts), из них берутся настоящие ссылки. Выкладка не идёт, если: с какой-то страницы до
 * другой больше двух нажатий; ссылка никуда не ведёт; место на странице (#…) не найдено; ссылка меню, строки страницы, «Дальше» или подвала
 * увела на другой язык; на странице нет меню, строки, «Дальше» или подвала; страницы нет в списке src/dhama/pages.ts.
 *   node tools/dhama/site_links.cjs [папка: положить туда таблицу путей]
 */
const fs = require("fs"), os = require("os"), path = require("path"), Module = require("module"), ROOT = path.resolve(__dirname, "../.."), SRC = ROOT + "/apps/web/src/";
const ts = ((c) => { for (const p of c) { try { return require(p); } catch { /* следующий */ } } throw new Error("нет typescript"); })([ROOT + "/apps/web/node_modules/typescript", ROOT + "/node_modules/typescript", "typescript", "/opt/node22/lib/node_modules/typescript"]);
/* исходники сайта читаются как есть */
const find = Module._resolveFilename; Module._resolveFilename = function (id, from, ...r) { if (id.startsWith(".") && from) { const at = path.resolve(path.dirname(from.filename), id); for (const e of [".ts", ".tsx", "/index.ts"]) if (!path.extname(at) && fs.existsSync(at + e)) return at + e; } return find.call(this, id, from, ...r); };
for (const e of [".ts", ".tsx"]) require.extensions[e] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, "utf8").replace(/import\.meta/g, "({})"), { compilerOptions: { jsx: 2, module: 1, target: 9, esModuleInterop: true } }).outputText, f);
const LS = require(SRC + "dhama/langs.ts"), PG = require(SRC + "dhama/pages.ts"), { HOME_CHAPTERS } = require(SRC + "dhama/home.ts"), MENU = require(SRC + "dhama/menu/menu.ts"), { HEADS } = require(SRC + "dhama/persons/heads.ts"), { personaAt } = require(SRC + "dhama/persons/address.ts"), persons = require(SRC + "dhama/persons/build.ts"), book = require(SRC + "dhama/book/build.ts"), disciples = require(SRC + "dhama/disciples/build.ts"), photos = require(SRC + "dhama/archive/photos/build.ts"), chrono = require(SRC + "dhama/chrono/build.ts"), audio = require(SRC + "dhama/audio/build.ts"), { audioAt } = require(SRC + "dhama/audio/address.ts"), shelves = require(SRC + "library/shelf.build.ts");
const bad = [], own = LS.at, tongueOf = (to) => LS.langAt(to)[0], bare = (to) => LS.langAt(to)[1], tmp = fs.mkdtempSync(path.join(os.tmpdir(), "links-"));

/* ── страницы: адрес → разметка ── */
const pages = new Map(), kind = new Map(), put = (at, html, what) => { pages.set(at, html); kind.set(at, what); };
const shell = (m, end = true) => MENU.globalBar(m) + MENU.localBar(m) + (end ? MENU.nextBar(m) : "") + MENU.footBar(m);
for (const slug of ["", ...PG.DHAMA_SLUGS]) for (const l of LS.langsOf(slug)) put(own(l, slug), shell({ l, here: slug }, !!slug), slug ? "презентация" : "главная");
persons.build(SRC + "dhama/persons", tmp); for (const h of HEADS.filter((x) => x.status === "live")) LS.langsOf(h.slug).forEach((l) => put(own(l, h.slug), fs.readFileSync(`${tmp}/persona/${h.id}/${l}.html`, "utf8"), "личность"));
shelves.build(SRC + "library", tmp); book.build(SRC + "dhama/book", tmp, ROOT + "/apps/web/public/gauranga-book"); disciples.build(SRC + "dhama/disciples", tmp); photos.build(SRC + "dhama/archive/photos", tmp); chrono.build(SRC + "dhama/chrono", tmp); audio.build(SRC + "dhama/audio", tmp, "first"); const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? walk(d + "/" + x.name) : [d + "/" + x.name]));
for (const f of walk(tmp)) { const s = f.endsWith(".html") && !f.includes("/persona/") && fs.readFileSync(f, "utf8"), at = s && /<link rel="canonical" href="https?:\/\/[^/"]+([^"]*)"/.exec(s)?.[1]; if (at) put(at, s, /-books$/.test(at) ? "полка" : at.endsWith("/read") ? "чтение" : /disciples$/.test(at) ? "ученики" : /photos$/.test(at) ? "фотоархив" : /audio$/.test(at) ? "аудиотека" : /parampara-chronology$/.test(at) ? "хронология" : "книга"); }
/* поиск служебный: раздела у него нет (docs/dhama/site-map.md §8), поэтому он стоит не в pages.ts, а здесь. Ссылки самих находок собирает браузер */
const SERVICE = ["search"]; require(SRC + "dhama/find/build.ts").build(SRC + "dhama/find", tmp, { nodes: new Map() }); for (const l of LS.langsOf("search")) put(own(l, "search"), fs.readFileSync(`${tmp}/search-pages/${l}.html`, "utf8"), "поиск");
/* полка — приложение: меню и подвал она берёт из того же menu.ts. Поиск, избранное и заметки — её же экраны */
const lib = walk(SRC + "library").filter((f) => /\.tsx?$/.test(f)).map((f) => fs.readFileSync(f, "utf8")).join("\n");
for (const w of ["globalBar(", "localBar(", "footBar(", "wireMenu(", "wireFoot("]) if (!lib.includes(w)) bad.push(`полка книг не ставит общее меню: в src/library нет ${w}…)`);
for (const slug of ["prabhupada-books", ...PG.SITE_PAGES.filter((x) => /^(prabhupada-books\/|acharya-books(\/|$))/.test(x.slug)).map((x) => x.slug)]) for (const l of LS.langsOf(slug)) { if (pages.has(own(l, slug))) continue; const m = { l, here: slug }, leaf = /favorites$|notes$/.test(slug); put(own(l, slug), leaf ? MENU.globalBar(m) + MENU.localBar(m) : shell(m, /-books$/.test(slug)), leaf ? "лист полки" : /-books$/.test(slug) ? "полка" : "экран полки"); }   // избранное и заметки: листы со своей прокруткой, на них только меню

/* ── список страниц полон ── */
const listed = new Set([...SERVICE, ...PG.SITE_ORDER.map((x) => x.slug), ...PG.SITE_PAGES.map((x) => x.slug), ""]);
for (const at of pages.keys()) { const slug = bare(at); if (!listed.has(slug)) bad.push(`${at}: страницы нет в src/dhama/pages.ts`); }
for (const slug of listed) for (const l of LS.langsOf(slug)) if (!pages.has(own(l, slug))) bad.push(`${own(l, slug)}: стоит в списке, но такой страницы нет`);
for (const p of PG.SITE_PAGES) { if (!PG.SECTIONS.some((s) => s.id === p.under)) bad.push(`${p.slug}: нет раздела «${p.under}»`); for (const n of p.near ?? []) if (!PG.SECTIONS.some((s) => s.id === n)) bad.push(`${p.slug}: нет раздела «${n}»`); }
/* закон карты сайта (docs/dhama/site-map.md): у каждой страницы есть вид, адрес стоит в списке один раз, каждый раздел стоит ровно в одном пункте меню */
for (const p of PG.SITE_PAGES) { if (!p.kind) bad.push(`${p.slug}: у страницы нет вида (kind)`); if (PG.SITE_PAGES.filter((x) => x.slug === p.slug).length > 1) bad.push(`${p.slug}: адрес стоит в списке дважды`); }
for (const s of PG.SECTIONS) { const n = PG.MENU_GROUPS.filter((g) => g.sections.includes(s.id)).length; if (n !== 1) bad.push(`раздел «${s.id}» стоит в ${n} пунктах меню, а должен в одном`); for (const x of s.near ?? []) if (!PG.SECTIONS.some((y) => y.id === x)) bad.push(`${s.slug}: нет раздела «${x}»`); }
for (const g of PG.MENU_GROUPS) for (const id of g.sections) if (!PG.SECTIONS.some((s) => s.id === id)) bad.push(`пункт меню «${g.id}»: нет раздела «${id}»`);

/* ── ссылки ── */
const linksOf = (html) => [...html.matchAll(/<a\b([^>]*)>/g)].map((m) => ({ href: (/\bhref="([^"]*)"/.exec(m[1])?.[1] ?? "").replace(/&amp;/g, "&"), tongue: /\bhreflang=/.test(m[1]) })), at = (l, slug) => pages.get(own(l, slug));
/* места главной — главы src/dhama/home.ts; прежние семь адресов (/#now и другие) остаются верными: course.tsx приводит их к ближайшей главе (HOME_WAS) */
const HOME = new Set([...HOME_CHAPTERS.map((x) => x.id), ...PG.DHAMA_PARTS.map((x) => x.id), "feed", "instagram"]), CH = Object.fromEntries(PG.DHAMA_PARTS.map((x, k) => [x.slug, MENU.CHAPTERS[k].length]));
const block = JSON.parse(fs.readFileSync(ROOT + "/docs/data/dhama/original-extras.json", "utf8")), story = new Set(JSON.stringify(block).match(/"id":"[a-z0-9-]+"/g)?.map((x) => x.slice(6, -1)) ?? []);
const spot = (to, hash) => { const slug = bare(to); if (slug === "") return HOME.has(hash); if (slug in CH) return +hash >= 1 && +hash <= CH[slug]; if (slug === "movement") return story.has(hash); if (/^gauranga-book\/read$/.test(slug)) return /^(c\d+|p\d+|cover)$/.test(hash); return pages.get(to).includes(`id="${hash}"`); };
/* книга на полке: такой адрес есть в списке полки, и текст для этого языка готов. Страница труда ачарьи: адрес есть в общем списке, а сами страницы проверяет tools/library/works-pages.ts */
const shelfBook = (() => { const ok = new Set(), json = (x) => JSON.parse(fs.readFileSync(SRC + "library/" + x, "utf8")); for (const [root, dir] of [["prabhupada-books", ""], ["acharya-books", "acharya/"]]) { const { books } = json(dir + "catalog.json"), ready = json(dir + "ready.json"); for (const l of LS.LANG_LIST) for (const b of books) if (ready[l]?.[b.id]) ok.add(own(l, `${root}/${b.slug}`)); } for (const w of json("acharya/works.json").works) if (w.href) for (const l of LS.langsOf("acharya-books/works")) ok.add(own(l, w.href.slice(1))); return (to) => ok.has(to) || [...ok].some((b) => to.startsWith(b + "/") && /^\/(adi|madhya|\d+)(\/\d+){0,2}$/.test(to.slice(b.length))); })();   // глава и стих открытой книги: сервер отдаёт их по тому же адресу
/* страницы, которой на языке читателя ещё нет, ссылка открывает по-английски */
const elsewhere = (l, to) => tongueOf(to) === "en" && !LS.isOpen(l, bare(to));
const roads = new Map();
for (const [from, html] of pages) {
  const mine = tongueOf(from), out = new Set(); roads.set(from, out);
  for (const { href, tongue } of linksOf(html)) {
    if (!href || /^(https?:|mailto:|tel:)/.test(href)) { const m = /^https?:\/\/(?:www\.)?mahabhava\.com(\/[^"]*)?$/.exec(href); if (m) bad.push(`${from}: ссылка на свой же сайт с полным адресом: ${href}`); if (!href) bad.push(`${from}: ссылка без адреса`); continue; }
    const [p0, hash = ""] = href.split("#"), to = p0.replace(/\?.*$/, "") || from; if (/^\/(media|gauranga-book)\/.*\.(epub|pdf|jpg|webp|mp4)$/.test(to)) continue;
    if (!pages.has(to) && !hash && shelfBook(to)) { if (tongueOf(to) !== mine && !elsewhere(mine, to)) bad.push(`${from}: ссылка меняет язык: ${href}`); continue; }
    if (!pages.has(to)) { const hit = personaAt(to); if (hit?.kind !== "page" && !audioAt(to)?.page) bad.push(`${from}: ссылка в никуда: ${href}`); continue; }
    if (hash && !spot(to, hash)) bad.push(`${from}: на странице ${to} нет места #${hash}`);
    if (tongue) { if (bare(to) !== bare(from) || !LS.isOpen(tongueOf(to), bare(to))) bad.push(`${from}: язык ведёт не на ту же страницу: ${to}`); continue; }
    if (tongueOf(to) !== mine) { if (!elsewhere(mine, to)) bad.push(`${from}: ссылка меняет язык: ${href}`); continue; }
    out.add(to);
  }
  const k = kind.get(from); if (k !== "чтение") for (const [cls, name] of [["gn", "верхнего меню"], ["ln", "строки страницы"], ...(k === "лист полки" ? [] : [["gf", "подвала"]])]) if (!new RegExp(`class="${cls}[ "]`).test(html)) bad.push(`${from}: нет ${name}`);
}
/* ── с любой страницы на любую не больше двух нажатий ── */
const far = { 1: 0, 2: 0 }; let worst = 0;
for (const from of pages.keys()) {
  const mine = tongueOf(from), steps = new Map([[from, 0]]), line = [from]; while (line.length) { const x = line.shift(); for (const y of roads.get(x)) if (!steps.has(y)) { steps.set(y, steps.get(x) + 1); line.push(y); } }
  for (const to of pages.keys()) { if (to === from || tongueOf(to) !== mine) continue; const n = steps.get(to) ?? Infinity; if (n > 2) bad.push(`${from} → ${to}: ${n === Infinity ? "пути нет" : n + " нажатия"}`); else far[n]++; worst = Math.max(worst, n); }
}
fs.rmSync(tmp, { recursive: true, force: true });
if (process.argv[2]) fs.writeFileSync(path.join(process.argv[2], "links.json"), JSON.stringify(Object.fromEntries([...roads].map(([k, v]) => [k, [...v]])), null, 1));
if (bad.length) { console.log([...new Set(bad)].map((x) => "::error::" + x).join("\n")); process.exit(1); }
console.log(`СВЯЗЬ СТРАНИЦ: ${pages.size} страниц на языках ${[...new Set([...pages.keys()].map(tongueOf))].join(", ")}, пар в одно нажатие ${far[1]}, в два ${far[2]}, больше двух нет`);
