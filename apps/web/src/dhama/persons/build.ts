/**
 * Сборка страниц личностей: проверяет данные и пишет готовые страницы на всех языках.
 * Зовётся из vite.config.ts при каждой сборке сайта: нет перевода, снимка или стиха — сайт не публикуется.
 * Отдельно: bun apps/web/src/dhama/persons/build.ts <папка>   (проверка без записи: bun …/build.ts --check)
 */
import { createHash } from "node:crypto";
import { elki } from "../elki";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { FILES } from "./blocks";
import { placeSheets, personSheets, personPages, sourceSheets, nameAll } from "./blocks/landing";
/** Знак препинания после ссылки или имени не уходит на новую строку один. */
/* В заголовке и в шапке узкой карточки длинное имя с титулом переносится по словам: неразрывный пробел остаётся только после короткого слова (предлог, «дас»), иначе заголовок уходит за край экрана iPhone. */
const heads = (html: string) => html.replace(/<h([1-4])\b[^>]*>[\s\S]*?<\/h\1>|<span class="pl-eye">(?:(?!<\/span>)[\s\S])*<\/span><b>(?:(?!<\/b>)[\s\S])*<\/b>/g, (h) => h.replace(/([A-Za-zА-Яа-яЁёĀ-ſḀ-ỿ]{5,}[»”,.:]?(?:<\/(?:a|span)>)?\u2060?)\u00a0/g, "$1 "));
/** Две цитаты подряд из одного источника: источник стоит один раз, под второй цитатой. Слово владельца 1 января 2027: «зачем в одном блоке два раза один и тот же источник?» */
const once = (html: string) => { for (let was = ""; was !== html;) { was = html; html = html.replace(/(<footer class="by">(?:(?!<\/footer>)[\s\S])*<\/footer>)(<\/blockquote>(?:<\/div>)?(?:<div[^>]*>)?<blockquote class="verse"><p>(?:(?!<\/p>)[\s\S])*<\/p>)\1/g, "$2$1"); } return html; };
const glue = (html: string) => html.replace(/ (—|–) /g, "\u00a0$1 ").replace(/(<(a|span|button) class="pl-nm[^>]*>[^<]*)(<\/\2>)\u2060?((?:’s)?[.,;:!?»)]+|’s)/g, "$1$4$3").replace(/([\s>(«])(и|в|к|с|о|у|а|на|по|из|от|до|за|не|для|со|во|the|a|an|of|to|in|and|by) (<(?:a|span|button) class="pl-nm)/g, "$1$2\u00a0$3").replace(/(<\/(?:a|span)>)(?=[.,;:!?»)])/g, "$1\u2060").replace(/(^|[\s>(«\u00a0])([А-Яа-яЁё]|на|по|из|от|до|за|не|для|при|над|под|без|of|in|to|by|on|at) (?=<(?:a|span) class="pl-nm)/g, "$1$2\u00a0");
import { BLOCKS, fileOf, set, sourced, widthsOf, type Cite, type Ctx, type Episode, type Media, type Persona, type Scene } from "./kit";
import { HEADS, type Head, type Lang, type Words } from "./heads";
import { LANGS, LANG_CODES, mediaBase, pathOf, plain } from "./address";
import { ORIGIN, ROOTS, ROUTES } from "../../routes";
import { footBar, globalBar, localBar, nextBar, type Menu } from "../menu/menu";
import { sitePage } from "../pages";
import { at as siteAt, langsOf } from "../langs";

/** Языки, на которых страница открыта: перевод нужен для них, остальные ждут своего часа (../langs.ts, CLOSED). */
const openOf = (h: { slug: string }): Lang[] => langsOf(h.slug);
const read = <T,>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T;
export function load(root: string): Persona[] {
  const editions = read<Record<string, Words>>(join(root, "content/editions.json"));
  return HEADS.map((head) => { const d = join(root, "content", head.id), j = <T,>(n: string) => read<T>(join(d, n + ".json")); return { head, editions, story: j<Scene[]>("story"), sources: j<Record<string, Cite>>("sources"), notes: j<Record<string, Words>>("notes"), media: j<Record<string, Media>>("media"), series: j<Episode[]>("series") }; });
}

const citesOf = (s: Scene): string[] => [s.cite, ...(s.cites ?? []), ...(s.steps ?? []).map((x) => x.cite), ...(s.places ?? []).map((x) => x.cite)].filter(Boolean) as string[];
/** Что запрещено каноном слов: слова владельца 27–28.12.2026. Цитаты сюда не входят. «Радха Кришна Лила» (слово владельца, группа в списке Дхамы) и названия книг остаются как есть. */
const RU_BANNED: [RegExp, string][] = [[/алтар/i, "говорим «Махабхава Дхама», не «алтарь»"], [/Гауранга-лил/i, "«Гауранга Лила» без дефиса"], [/Чайтань[яеюи] Махапрабху/, "имя Господа: «Гауранга Махапрабху»"], [/Гауранг[аиеуой]+(?! (?:Махапрабху|Лил))/, "имя Господа целиком: «Гауранга Махапрабху»"], [/(^|[^а-яё-])Гаур(?!анг|ачандр|а Кишор)[а-яё]*/i, "в наших словах только «Гауранга», не «Гаура»"], [/(^|[^а-яё-])Радх(а|и|е|у|ой|ою|арани)(?![а-яё-])/i, "в наших словах «Шримати Радхарани»"], [/Бхактисиддхант[а-яё]+ Сарасвати(?! Тхакур[а-яё]* Прабхупад)/, "полный титул: «Шрила Бхактисиддханта Сарасвати Тхакур Прабхупада»"], [/даса(?![а-яё])(?! (?:Бабаджи|Госвами|Тхакур))/i, "пишем «dāsa»"]];

export function check(ps: Persona[], repo?: string): string[] {
  const bad: string[] = [], taken = new Map<string, string>();
  let ALL: Lang[] = [];
  const words = (v: unknown, at: string, quote = false) => {
    if (!v || typeof v !== "object") return; if (Array.isArray(v)) { v.forEach((x, i) => words(x, `${at}[${i}]`, quote)); return; }
    const o = v as Record<string, unknown>;
    if ((["en", "ru"] as Lang[]).some((l) => typeof o[l] === "string")) {
      for (const l of ALL) if (typeof o[l] !== "string" || !(o[l] as string).trim()) bad.push(`${at}: нет текста на языке «${l}»`);
      if (/[А-Яа-яЁё]/.test(String(o.en ?? ""))) bad.push(`${at}: в английском тексте русские буквы`);
      if (!quote) for (const [re, why] of RU_BANNED) if (re.test(String(o.ru ?? "").replace(/Махабхава Сварупини Гауранги Шри Радха/g, "").replace(/Гауранг[а-яё]+ ?Махапрабху/g, "").replace(/Шримати Радхаран[а-яё]+/g, "").replace(/Радха Кришна Лил[а-яё]+/g, "").replace(/«Гаура-ганоддеша-дипик[а-яё]+»/g, ""))) bad.push(`${at}: ${why}`);
      return;
    }
    for (const [k, x] of Object.entries(o)) words(x, `${at}.${k}`, quote);
  };
  const claim = (word: string, who: string) => { const k = plain(word), was = taken.get(k); if (was && was !== who) bad.push(`адрес «${word}» (${who}) уже занят: ${was}`); taken.set(k, who); };
  for (const r of ROOTS) if (r) taken.set(plain(r), "раздел сайта"); for (const l of LANG_CODES) taken.set(l, "код языка");
  for (const f of Object.values(ROUTES)) { try { const r = (f as () => string)().split("/")[1]; if (r && !r.includes("undefined")) taken.set(plain(r), "раздел сайта"); } catch { /* адрес с параметром */ } }
  const books = repo ? join(repo, "apps/web/src/books.ts") : ""; if (books && existsSync(books)) for (const m of readFileSync(books, "utf8").matchAll(/^\s+slug: "([^"]+)"/gm)) taken.set(plain(m[1]), "книга");
  const csv = repo ? join(repo, "docs/entity-registry/entities_all.csv") : ""; const lib = new Set<string>();
  if (csv && existsSync(csv)) readFileSync(csv, "utf8").split("\n").slice(1).forEach((x) => { const id = x.split(",")[0]?.replace(/"/g, "").trim(); if (id) lib.add(id); });
  // Слово владельца 2.01.2027: страница называется «Гауранга» и стоит по адресу /gauranga вместо карточки приложения (docs/chatgpt/gauranga.md). Только для неё.
  if (ps.some((p) => p.head.id === "gauranga")) taken.delete(plain("gauranga"));
  for (const p of ps) {
    const h = p.head, id = h.id; ALL = openOf(h);
    if (h.status === "live" && !sitePage(h.slug)) bad.push(`${id}: открытой страницы нет в списке страниц сайта (src/dhama/pages.ts, SITE_PAGES): на неё не попасть из меню`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(h.slug)) bad.push(`${id}: адрес только из латиницы и дефисов`);
    if (lib.size) { if (lib.has(h.slug)) bad.push(`${id}: адрес /${h.slug} занят карточкой библиотеки`); h.library.forEach((x) => { if (!lib.has(x)) bad.push(`${id}: в библиотеке нет карточки «${x}»`); }); }
    [h.slug, ...h.aliases, ...h.aliasesRu].forEach((x) => claim(x, id)); Object.entries({ ...h.guests }).forEach(([g, xs]) => xs.forEach((x) => claim(x, g))); Object.entries({ ...h.guestsRu }).forEach(([g, xs]) => xs.forEach((x) => claim(x, g)));
    words(id === "gauranga" ? { ...h, name: { ...h.name, ru: h.name.ru === "Гауранга" ? "Гауранга Махапрабху" : h.name.ru }, short: { ...h.short, ru: h.short.ru === "Гауранга" ? "Гауранга Махапрабху" : h.short.ru }, title: { ...h.title, ru: h.title.ru.replace(/^Гауранга(?=\.)/, "Гауранга Махапрабху") } } : h, id); words(p.story.filter((x) => !x.two), `${id}.story`); { const keep = ALL; ALL = ALL.filter((l) => l === "en" || l === "ru"); words(p.story.filter((x) => x.two), `${id}.story`); ALL = keep; } words(p.notes, `${id}.notes`); words(p.media, `${id}.media`); words(p.series, `${id}.series`); const twoOnly = new Set(p.story.filter((x) => x.two).flatMap(citesOf)); p.story.filter((x) => !x.two).flatMap(citesOf).forEach((c) => twoOnly.delete(c)); /* источник, на который ссылаются только сцены с пометкой two, нужен лишь на английском и русском */
    const langsOf = (k: string) => twoOnly.has(k) ? ALL.filter((l) => l === "en" || l === "ru") : ALL;
    Object.entries(p.sources).forEach(([k, c]) => { const keep = ALL; ALL = langsOf(k); words(c, `${id}.sources.${k}`, true); ALL = keep; });
    const seen = new Set<string>(); const pic = (m: string | undefined, at: string) => { if (!m) return; if (!p.media[m]) bad.push(`${at}: нет снимка или видео «${m}»`); else if (p.media[m].kind === "image" && !p.media[m].alt) bad.push(`${m}: снимок без описания`); };
    for (const s of p.story) {
      const at = `${id}.${s.id}`; if (seen.has(s.id)) bad.push(`${at}: два места с одним именем`); seen.add(s.id);
      if (!BLOCKS[s.block]) bad.push(`${at}: нет блока «${s.block}»`);
      [s.media, ...(s.pics ?? []), s.clip, s.before, s.after, s.map, ...(s.items ?? []).map((x) => x.media), ...(s.water ? ["wide", "tall"].map((k) => `${s.water}-${k}`) : []), typeof s.sound === "string" ? s.sound : undefined, ...(s.film ?? []).flatMap((f) => [`${f}-wide`, `${f}-tall`])].forEach((m) => pic(m, at));
      citesOf(s).forEach((c) => { if (c && !p.sources[c]) bad.push(`${at}: нет источника «${c}»`); });
      [s.source, ...(s.steps ?? []).map((x) => x.source)].forEach((c) => { if (c && !p.notes[c]) bad.push(`${at}: нет примечания «${c}»`); });
      if (s.episode && !p.series.some((e) => e.n === s.episode)) bad.push(`${at}: серия ${s.episode} не вышла`);
    }
    p.series.forEach((e) => pic(e.media, `${id}.series.${e.n}`)); pic(h.share, `${id}.share`);
    if (repo) for (const l of ALL) { const f = shareOf(h, l); if (f.startsWith("/share/") && !existsSync(join(repo, "apps/web/public", f))) bad.push(`${id}: нет снимка для ссылки public${f} (1200×630)`); }
    Object.entries(p.sources).forEach(([k, c]) => { for (const l of langsOf(k)) if (!c.key?.[l] || !c.text[l].includes(c.key[l])) bad.push(`${id}.${k}: главные слова стиха не найдены в нём самом («${l}»)`); if (!p.editions[c.edition]) bad.push(`${id}.${k}: не названо издание`); });
  }
  return bad;
}

/** Снимок для ссылки, 1200×630. Английский и русский лежат в хранилище рядом со снимками страницы, остальные в public/share/persons. */
export const shareOf = (h: Head, l: Lang): string => (l === "en" || l === "ru" ? `${mediaBase(h)}/share-${l}.jpg` : `/share/persons/${h.id}-${l}.jpg`);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
function page(p: Persona, lang: Lang, ui: Record<string, Words>, css: string, js: string, own = "", act = ""): string {
  const h = p.head, u = (k: string) => ui[k][lang], c: Ctx = { p, lang, base: mediaBase(h), ui: u }, ALL = openOf(h), other = ALL.filter((l) => l !== lang), url = ORIGIN + pathOf(h, lang);
  /* сцена с пометкой two есть только на английском и русском: новые блоки стандарта лендинга личности (docs/dhama/landing-lichnosti.md) */
  /* сцена с пометкой old — прежний блок страницы: он остаётся только там, где новых блоков стандарта ещё нет (хинди, бенгали) */
  const story = p.story.filter((s) => (lang === "en" || lang === "ru") ? !s.old : !s.two);
  const chapters = story.filter((s) => s.chapter), cites = [...new Set(story.flatMap(citesOf))], eds = [...new Set(cites.map((k) => p.sources[k].edition))];
  /* одно издание называется один раз: если короткая строка целиком стоит внутри более полной, остаётся полная */
  const all = eds.map((k) => p.editions[k]), books = all.filter((v) => !all.some((x) => x !== v && x[lang].includes(v[lang].replace(/\.$/, ""))));
  const share = ORIGIN + shareOf(h, lang), home = siteAt(lang), hero = p.media[p.story[0].media!], img = widthsOf(hero).map((x) => `${c.base}/${fileOf(p, p.story[0].media!)}-${x}.webp ${x}w`).join(", ");
  const t = (k: string) => set(u(k), lang), line = (v: Words) => set(v[lang].replace(/\n/g, " · "), lang);
  const extra = (s: Scene) => (s.water ? ` data-water="${esc(JSON.stringify(Object.fromEntries(["wide", "tall"].map((k) => { const m = p.media[`${s.water}-${k}`]; return [k, { ...m.cam, map: `${c.base}/${s.water}-${k}.webp` }]; }))))}"` : "");
  /* меню одно на весь сайт: ../menu/ */
  const menu: Menu = { l: lang, here: h.slug, name: h.short[lang], title: h.name[lang], places: (story.some((s) => s.own?.tab) ? story.filter((s) => s.own?.tab) : chapters).map((s) => ({ label: ((s.own?.tab as Words | undefined) ?? s.chapter!)[lang], href: `#${s.id}` })) };
  /* на лендинге с лентой глав длинный список источников открывается по нажатию, счёт виден сразу */
  /* строка источника в подвале ведёт туда же, куда в блоке: к стиху или в окно об издании; имена в примечаниях размечены тем же проходом, что и страница */
  const first = new Map<string, string>(); for (const k of cites) { const x = line(p.sources[k].ref); if (!first.has(x)) first.set(x, k); }
  const two = lang === "en" || lang === "ru", refs = [...first].map(([x, k]) => sourced(c, k, x)), fold = story.some((x) => x.block === "pl-tabs");
  const notes = ((x: string) => (two ? glue(nameAll(c, x)) : x))(`${fold ? `<details class="pl-src"><summary><h2>${t("sources")} · ${refs.length}</h2></summary>` : `<h2>${t("sources")}</h2>`}<ul>${refs.map((x) => `<li>${x}</li>`).join("")}</ul>${fold ? "</details>" : ""}${books.map((v) => `<p>${line(v)}</p>`).join("")}${Object.values(p.notes).map((v) => `<p>${line(v)}</p>`).join("")}${Object.values(p.media).some((m) => m.drawn) ? `<p>${t("drawn")}</p>` : ""}`);
  return `<!doctype html>
<html lang="${LANGS[lang].tag}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(h.title[lang])}</title><meta name="description" content="${esc(h.description[lang])}">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="theme-color" content="#000000">
<link rel="canonical" href="${url}">${ALL.map((l) => `<link rel="alternate" hreflang="${LANGS[l].tag}" href="${ORIGIN}${pathOf(h, l)}">`).join("")}<link rel="alternate" hreflang="x-default" href="${ORIGIN}${pathOf(h, "en")}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Mahābhāva Dhāma"><meta property="og:locale" content="${LANGS[lang].og}">${other.map((l) => `<meta property="og:locale:alternate" content="${LANGS[l].og}">`).join("")}<meta property="og:title" content="${esc(h.name[lang])}"><meta property="og:description" content="${esc(h.description[lang])}"><meta property="og:url" content="${url}"><meta property="og:image" content="${share}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${share}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" as="image" imagesrcset="${img}" imagesizes="(max-width: 734px) 112vw, (max-width: 1068px) 130vw, 600px" fetchpriority="high"><link rel="stylesheet" href="${css}">${own ? `<link rel="stylesheet" href="${own}">` : ""}
</head>
<body class="dhs" data-persona="${h.id}" data-sound="${esc(u("sound"))}" data-mute="${esc(u("mute"))}">
${globalBar(menu)}${localBar(menu)}
<main id="top">
${((body: string) => { const all = body + notes, places = all.includes('data-place="place-') ? placeSheets(c) : "", people = personSheets(c, all + places), sheets = places + people + sourceSheets(c, all + people); return body + (sheets ? `\n<div class="b-pl-sheets">${sheets}</div>` : ""); })(heads(glue(nameAll(c, story.map((s) => `<section id="${s.id}" class="b-${s.block}"${extra(s)}>${two ? once(BLOCKS[s.block](c, s)) : BLOCKS[s.block](c, s)}</section>`).join("\n")))))}
</main>
<div class="end"><div class="end-go"><a class="pill" href="${home}">${t("toHome")}</a><button type="button" class="pill quiet share" data-done="${esc(u("copied"))}">${t("share")}</button></div></div>
${nextBar(menu)}${footBar(menu, notes)}
<dialog><video controls playsinline></video><button type="button" aria-label="${esc(u("close"))}"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></dialog>
<script src="${js}" defer></script>${act ? `<script src="${act}" defer></script>` : ""}
</body>
</html>
`;
}


/**
 * Карточка личности для главной (../blocks/blocks.tsx → Persons): портрет и строка первого экрана её же страницы. Слово владельца 02.01.2027: главная
 * есть «страница о Самом алтаре Махабхава Дхамы, а оттуда уже связи со всем остальным». Список лежит в cards.json и пишется отсюда: новая открытая
 * страница личности встаёт на главную сама. Строка: слова первого экрана, а где их нет, имя первой главы или подпись снимка. Нарисованный снимок на карточку не идёт.
 */
export interface PersonCard { slug: string; id: string; photo?: { src: string; set: string; ar: [number, number]; at?: string }; alt?: Partial<Words>; line?: Partial<Words> }
export function cardsOf(ps: Persona[]): PersonCard[] {
  return ps.filter((p) => p.head.status === "live").map((p): PersonCard => {
    const hero = p.story.find((s) => s.block === "pl-hero") ?? p.story[0], m = hero?.media ? p.media[hero.media] : undefined, ws = m?.kind === "image" && !m.drawn && m.w && m.h ? widthsOf(m) : [], file = (x: number) => `${mediaBase(p.head)}/${hero.media}-${x}.webp`;
    return { slug: p.head.slug, id: p.head.id, ...(ws.length && m ? { photo: { src: file([...ws].reverse().find((x) => x <= 960) ?? ws[0]), set: ws.map((x) => `${file(x)} ${x}w`).join(", "), ar: [m.w!, m.h!], ...(m.focus ? { at: m.focus } : {}) }, alt: m.alt } : {}), line: hero?.text ?? hero?.chapter ?? hero?.note };
  });
}
export const CARDS_FILE = "cards.json";

/** fix — записать cards.json, если он отстал от страниц; проверка (--check) вместо этого останавливается. */
export function build(root: string, out: string | null, repo?: string, fix = true): string[] {
  const ps = load(root), ui = read<Record<string, Words>>(join(root, "ui.json")), bad = check(ps, repo);
  for (const [k, v] of Object.entries(ui)) for (const l of new Set(ps.flatMap((p) => openOf(p.head)))) if (!v[l]) bad.push(`ui.${k}: нет текста на языке «${l}»`);
  { const f = join(root, CARDS_FILE), now = JSON.stringify(cardsOf(ps), null, 1) + "\n"; if (!existsSync(f) || readFileSync(f, "utf8") !== now) { if (fix) writeFileSync(f, now); else bad.push(`${CARDS_FILE}: карточки личностей для главной отстали от страниц. Записать заново: bun apps/web/src/dhama/persons/build.ts`); } }
  if (bad.length) throw new Error(`Страницы личностей не собраны:\n  ${bad.join("\n  ")}`);
  if (!out) return ps.map((p) => p.head.id);
  const put = (f: string, s: string) => { const to = join(out, f); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, s); return "/" + f; };
  /* мерка Apple и меню одни на весь сайт: ../standard.css и ../menu/ идут первыми */
  const named = (f: string[], ext: string) => { const s = (ext === "css" ? ["standard.css", "menu/menu.css"] : ["menu/menu.client.js"]).map((x) => readFileSync(join(root, "..", x), "utf8").replace(/^export /gm, "")).join("\n") + "\n" + f.map((x) => readFileSync(join(root, x), "utf8")).join("\n"); return put(`assets/persona-${createHash("sha256").update(s).digest("hex").slice(0, 10)}.${ext}`, s); };
  const css = named(["persona.css", "works.css", "landing.css"], "css"), js = named(["persona.client.js", "persona.water.js", "landing.client.js", "gallery.client.js"], "js"), made: string[] = [], pages: [Persona, Lang, string][] = [];
  for (const p of ps) {
    /* свой вид страницы: blocks/<личность>.css грузится только на ней */
    const mine = join(root, "blocks", `${p.head.id}.css`), look = existsSync(mine) ? readFileSync(mine, "utf8") : "", own = look ? put(`assets/persona-${p.head.id}-${createHash("sha256").update(look).digest("hex").slice(0, 10)}.css`, look) : "";
    /* своё движение страницы: blocks/<личность>.client.js, и её данные: FILES в blocks/index.ts */
    const move = join(root, "blocks", `${p.head.id}.client.js`), run = existsSync(move) ? readFileSync(move, "utf8") : "", act = run ? put(`assets/persona-${p.head.id}-${createHash("sha256").update(run).digest("hex").slice(0, 10)}.js`, run) : "";
    for (const [f, x] of FILES[p.head.id]?.(root) ?? []) made.push(put(f, x));
    for (const l of openOf(p.head)) pages.push([p, l, page(p, l, ui, css, js, own, act)]);
    // та же карточка для приложения
    made.push(put(`persona/${p.head.id}/data.json`, JSON.stringify({ version: 1, ...p.head, urls: Object.fromEntries(openOf(p.head).map((l) => [l, ORIGIN + pathOf(p.head, l)])), mediaBase: ORIGIN + mediaBase(p.head), story: p.story, sources: p.sources, notes: p.notes, media: Object.fromEntries(Object.entries(p.media).map(([k, m]) => [k, { ...m, files: m.kind === "image" ? widthsOf(m).map((x) => `${k}-${x}.webp`) : m.kind === "data" ? [`${k}.webp`] : m.kind === "video" ? [`${k}.mp4`, `${k}.webp`] : [`${k}.m4a`] }])), series: p.series })));
  }
  /* окно личности, строка «На страницах»: страницы, в тексте которых названа личность (имя вне окон). Считается по готовым страницам, поэтому ставится вторым проходом. */
  const said = new Map<string, Set<string>>();
  for (const [p, l, html] of pages) said.set(`${p.head.id}/${l}`, new Set([...html.replace(/<dialog class="pl-sheet[\s\S]*?<\/dialog>/g, "").matchAll(/data-person="([^"]+)"/g)].map((m) => m[1])));
  for (const [p, l, html] of pages) for (const [k, m] of Object.entries(p.media)) if (m.kind === "image" && !m.real && html.includes(`/${fileOf(p, k)}-`)) throw new Error(`${p.head.id}/${l}: у снимка «${k}» нет настоящей ширины real в media.json (В86, python3 tools/dhama/real_width.py <файл>)`);
  for (const x of pages) if (x[1] === "ru") x[2] = x[2].replace(/>([^<]+)(?=<)/g, (_, t: string) => ">" + elki(t));
  for (const [p, l, html] of pages) { const t = html.replace(/<(script|style)[\s\S]*?<\/\1>|<(\w+) class="unseen">[^<]*<\/\2>/g, "").replace(/<[^>]+>/g, "\n"), m = t.match(/(Где (это )?сказано|Источники?|Where it is (told|said)|Sources?)\s*:|Понимание dāsa|Слова dāsa|По словам dāsa|understanding of dāsa|[Ww]ords of dāsa/) ?? (l === "ru" ? t.match(/.{0,20}[„“”].{0,20}/) : null); if (m) throw new Error(`${p.head.id}/${l}: «${m[0]}». Перед источником ничего не пишется (В83), русские кавычки только «ёлочки» (В84), dāsa стоит источником (В85)`); }
  for (const [p, l, html] of pages) made.push(put(`persona/${p.head.id}/${l}.html`, l === "en" || l === "ru" ? personPages(html, l, p.head.slug, (id) => ps.filter((x) => said.get(`${x.head.id}/${l}`)?.has(id)).map((x) => ({ slug: x.head.slug, name: set(x.head.name[l], l) }))) : html));
  return made;
}

if ((import.meta as unknown as { main?: boolean }).main) {
  const root = import.meta.dirname, to = process.argv[2] === "--check" ? null : process.argv[2] ?? null, repo = join(root, "../../../../..");
  try { console.log(build(root, to, repo, process.argv[2] !== "--check").join("\n")); } catch (e) { console.error((e as Error).message); process.exit(1); }
}
