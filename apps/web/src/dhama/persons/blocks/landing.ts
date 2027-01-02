/**
 * Блоки лендинга личности (docs/dhama/landing-lichnosti.md). Страница проектируется с iPhone:
 * первый экран во весь снимок, лента глав под пальцем, «Главное» как галерея больших карточек, «Коротко» плиткой,
 * главы каждая своей формы, подробности по нажатию. Вид: ../landing.css, движение: ../landing.client.js.
 * Лендинги идут на английском и русском; слова блоков стоят здесь на этих двух языках.
 */
import namesList from "../names.json";
import placesData from "../places.json";
import peopleData from "../people.json";
import gcalMayapur from "../../../../public/data/gcal/mayapur-india.json";
import mapRamananda from "../content/ramananda-raya/map.json";
import mapBhaktisiddhanta from "../content/bhaktisiddhanta/map.json";
import mapGaurakishora from "../content/gaurakishora-dasa-babaji/map.json";
import mapJagannatha from "../content/jagannatha-dasa-babaji/map.json";
import { HEADS, type Words } from "../heads";
import { by, dasa, esc, flat, go as toVerse, picture, quoted, set, signed, sourced, sharp, sourcedFree, verse, verseId, w, widthsOf, type Block, type Ctx, type Scene, sung } from "../kit";
import { brief } from "../podpis";
import { near } from "../../langs";
import { SOULS } from "../../chrono/data";
import { years } from "../../chrono/view";
import chronoEn from "../../chrono/words/en.json";
import chronoRu from "../../chrono/words/ru.json";

type Two = { en: string; ru: string };
const two = (c: Ctx) => (c.lang === "ru" ? "ru" : "en");
const say = (c: Ctx, v: Two) => set(v[two(c)], c.lang);
const UI = {
  glance: { en: "Highlights", ru: "Главное" }, brief: { en: "In brief", ru: "Коротко" }, tabs: { en: "Chapters", ru: "Главы" },
  pause: { en: "Pause", ru: "Пауза" }, play: { en: "Play", ru: "Пуск" }, card: { en: "Card", ru: "Карточка" }, of: { en: "of", ru: "из" },
  more: { en: "Read the verses", ru: "Прочитать стихи" }, edition: { en: "Edition", ru: "Издание" }, source: { en: "Source", ru: "Источник" }, step: { en: "Step", ru: "Ступень" }, top: { en: "The summit", ru: "Вершина" },
};
/** Источник одной строкой, целиком: писание, часть, глава, текст. */
/** Имена личностей и святых мест в своих словах: размечены из одного списка (../names.json). Где у личности или места есть страница, имя ведёт на неё; где страницы ещё нет, разметка уже стоит. Имя после дефиса или перед дефисом с буквой — часть другого слова («Нью‑Вриндаван», «Шрила Прабхупада-лиламрита») и не размечается. Те же выражения читает проверка tools/dhama/links-lint.py. */
const NAMES = (namesList as { id: string; page?: string | Record<string, string>; ru: string; en: string }[]).map((n) => ({ ...n, re: { ru: new RegExp(`(?<![-\u2010\u2011])(?:${n.ru})(?![-\u2010\u2011]\\p{L})`, "gu"), en: new RegExp(`(?<![-\u2010\u2011])(?:${n.en})(?![-\u2010\u2011]\\p{L})`, "gu") } }));
export const named = (c: Ctx, html: string, own: string = `/${c.p.head.slug}`, sheets = true, me = "") => { const keep: string[] = []; let t = html; for (const n of NAMES) t = t.replace(n.re[two(c)], (m) => { const pg = typeof n.page === "string" ? n.page : n.page?.[two(c)]; if ((own && pg === own) || (!sheets && n.id in PLACES) || n.id === me) { keep.push(m); return `\u0001${keep.length - 1}\u0002`; } keep.push(n.id in PLACES ? `<a class="pl-nm pl-place" href="#${n.id}" data-place="${n.id}" aria-haspopup="dialog">${m}</a>` : pg ? `<a class="pl-nm" href="${esc(near(c.lang, pg))}">${m}</a>` : hasSheet(c, n.id) ? `<a class="pl-nm pl-place" href="#person-${n.id}" data-place="person-${n.id}" data-person="${n.id}" aria-haspopup="dialog">${m}</a>` : `<span class="pl-nm" data-to="${n.id}">${m}</span>`); return `\u0001${keep.length - 1}\u0002`; }); return t.replace(/\u0001(\d+)\u0002/g, (_, k) => keep[+k]); };
/** Имена и места на всей странице: размечается текст вне ссылок, кнопок, заголовков, надзаголовков, окон и уже размеченных имён; строка автора под цитатой, хронологии и раздел чтения размечаются тоже. Имя самой личности на её странице ссылкой не становится. */
const SKIP = new Set(["a", "button", "h1", "h2", "h3", "script", "style", "dialog", "nav", "svg", "summary", "title", "select", "textarea", "video", "audio"]);
const VOID = new Set(["img", "br", "hr", "input", "source", "meta", "link", "track", "wbr", "col", "area", "base", "embed", "param"]);
export const nameAll = (c: Ctx, html: string): string => { if (c.lang !== "ru" && c.lang !== "en") return html; const own = `/${c.p.head.slug}`; const out: string[] = []; const stack: boolean[] = []; let off = 0;
  for (const part of html.split(/(<[^>]+>)/)) { if (!part) continue;
    if (part[0] === "<") { out.push(part); const m = /^<\/?([a-zA-Z0-9-]+)/.exec(part); if (!m || part.startsWith("<!")) continue; const tag = m[1].toLowerCase();
      if (part[1] === "/") { const was = stack.pop(); if (was) off--; } else if (!VOID.has(tag) && !part.endsWith("/>")) { const skip = SKIP.has(tag) || /class="[^"]*\b(pl-nm|pl-ref|pl-eye|pl-kick|gn-|ln-)/.test(part); stack.push(skip); if (skip) off++; } continue; }
    out.push(off ? part : named(c, part, own)); }
  return out.join(""); };
const named2 = (c: Ctx, html: string) => named(c, html, `/${c.p.head.slug}`);
/** Места: одно всплывающее окно на место. В нём где это на земле, что это за место, карты Google и Apple и кто ещё из героев сайта там был. */
const PLACES = placesData as unknown as Record<string, { name: Words; where: Words; about: Words; google: string; apple: string; who: string[] }>;
/** Личности без своей страницы: одна запись на личность (../people.json). name — имя в списках, full — имя с титулом в шапке окна, rows — строки окна: у каждой строки свои слова и своя полная ссылка на источник;
    at — строка источника, по которой ищется стих на сайте, если она точнее показанной; note — адрес страницы источника и дословные слова, на которых стоит запись (на страницу не выводится). Чего источник не говорит, той строки нет. */
type Two2 = { en: string; ru: string };
type PersonItem = { text: Two2; ref: Two2; edition?: string; at?: string };
type Person = { name: Words; full: Two2; rows: { k: string; items: PersonItem[] }[] };
const PEOPLE = peopleData as unknown as Record<string, Person>;
/** Окно личности есть только на английском и русском: прежние страницы хинди и бенгали остаются как были (В69). */
const hasSheet = (c: Ctx, id: string) => (c.lang === "ru" || c.lang === "en") && !!PEOPLE[id]?.rows?.length;
const PUI = { maps: { en: "Open in maps", ru: "Открыть на карте" }, who: { en: "Who else was here", ru: "Кто ещё здесь был" }, close: { en: "Close", ru: "Закрыть" } };
/** «Кто ещё здесь был»: личности без страницы (people.json) и личности со страницей (номер из heads.ts); личность самой страницы в её окнах не стоит. Пустой список строки не даёт. */
const whoHere = (c: Ctx, who: string[]) => who.filter((k) => k !== c.p.head.id);
export const placeSheets = (c: Ctx) => Object.entries(PLACES).map(([id, p]) => `<dialog class="pl-sheet" id="${id}" aria-label="${esc(p.name[c.lang])}"><form method="dialog"><button class="pl-x" aria-label="${PUI.close[two(c)]}"></button></form><p class="pl-kick">${w(c, p.where)}</p><h3>${w(c, p.name)}</h3><p class="pl-ept">${named(c, w(c, p.about), `/${c.p.head.slug}`, false)}</p><p class="pl-eye">${PUI.maps[two(c)]}</p><p class="pl-maps"><a href="${esc(p.google)}" target="_blank" rel="noopener">Google Maps</a><a href="${esc(p.apple)}" target="_blank" rel="noopener">Apple Maps</a></p>${whoHere(c, p.who).length ? `<p class="pl-eye">${PUI.who[two(c)]}</p><ul class="pl-whos">${whoHere(c, p.who).map((k) => { const h = HEADS.find((x) => x.id === k); if (h) return `<li><a href="${esc(near(c.lang, `/${h.slug}`))}">${w(c, h.short)}</a></li>`; const n = NAMES.find((x) => x.id === k), pg = n && (typeof n.page === "string" ? n.page : n.page?.[two(c)]); return `<li>${pg ? `<a href="${esc(near(c.lang, pg))}">${w(c, PEOPLE[k].name)}</a>` : hasSheet(c, k) ? `<a class="pl-place" href="#person-${k}" data-place="person-${k}" data-person="${k}" aria-haspopup="dialog">${w(c, PEOPLE[k].name)}</a>` : `<span data-to="${k}">${w(c, PEOPLE[k].name)}</span>`}</li>`; }).join("")}</ul>` : ""}</dialog>`).join("");
/** Окна личностей: по одному на личность, на которую ведёт имя на этой странице или в другом её окне. Вид и движение те же, что у окна места. Строки: кто это, явление, уход, время жизни, кто в Кришна Лиле, кем был прежде,
    главное в Гауранга Лиле; под каждой своя строка источника, она ведёт к стиху или открывает окно об издании. Последняя строка «На страницах» ставится сборкой, когда собраны все страницы (build.ts, personPages). */
const WUI: Record<string, Two2> = { who: { en: "Who", ru: "Кто" }, born: { en: "Appearance", ru: "Явление" }, left: { en: "Disappearance", ru: "Уход" }, time: { en: "Lifetime", ru: "Время жизни" }, krishna: { en: "In Kṛṣṇa Līlā", ru: "В Кришна Лиле" }, former: { en: "Formerly", ru: "Прежде" }, deed: { en: "In Gaurāṅga Līlā", ru: "В Гауранга Лиле" }, pages: { en: "On the pages", ru: "На страницах" } };
const personSheet = (c: Ctx, id: string) => { const p = PEOPLE[id], l = two(c), own = `/${c.p.head.slug}`;
  const item = (x: PersonItem) => `<p>${named(c, set(x.text[l], c.lang), own, false, id)}</p><p class="pl-ref">${signed(c, x.ref.en, x.ref[l], (q) => toVerse(c, x.at ?? x.ref.en, x.edition, q))}</p>`;
  return `<dialog class="pl-sheet pl-person" id="person-${id}" aria-label="${esc(p.full[l])}"><form method="dialog"><button class="pl-x" aria-label="${PUI.close[l]}"></button></form><h3>${set(p.full[l], c.lang)}</h3><dl class="pl-ed">${p.rows.map((r) => `<div><dt>${WUI[r.k][l]}</dt><dd>${r.items.map(item).join("")}</dd></div>`).join("")}\u0003${id}\u0004</dl></dialog>`; };
export const personSheets = (c: Ctx, html: string): string => { if (c.lang !== "ru" && c.lang !== "en") return ""; const made = new Map<string, string>(); let look = html;
  for (;;) { const fresh = [...new Set([...look.matchAll(/data-person="([^"]+)"/g)].map((m) => m[1]))].filter((k) => !made.has(k) && PEOPLE[k]?.rows?.length); if (!fresh.length) break; look = ""; for (const k of fresh) { const x = personSheet(c, k); made.set(k, x); look += x; } }
  return Object.keys(PEOPLE).filter((k) => made.has(k)).map((k) => made.get(k)).join(""); };
/** «На страницах»: лендинги, в тексте которых названа эта личность (сквозные связи). Страница, на которой стоит окно, названа без ссылки. */
export const personPages = (html: string, lang: "en" | "ru", own: string, on: (id: string) => { slug: string; name: string }[]): string => html.replace(/\u0003([^\u0004]+)\u0004/g, (_, id: string) => { const ps = on(id); return ps.length ? `<div><dt>${WUI.pages[lang]}</dt><dd><ul class="pl-whos">${ps.map((p) => `<li>${p.slug === own ? `<span>${p.name}</span>` : `<a href="${esc(near(lang, `/${p.slug}`))}">${p.name}</a>`}</li>`).join("")}</ul></dd></div>` : ""; });
/** Окна об изданиях: по одному на издание, на которое ведёт строка источника этой страницы. В окне слова из content/editions.json; имена в них ведут на страницы. */
export const sourceSheets = (c: Ctx, html: string) => [...new Set([...html.matchAll(/data-place="src-([^"]+)"/g)].map((m) => m[1]))].filter((k) => k === "line" || c.p.editions[k]).map((k) => `<dialog class="pl-sheet" id="src-${k}" aria-label="${UI.source[two(c)]}"><form method="dialog"><button class="pl-x" aria-label="${PUI.close[two(c)]}"></button></form><p class="pl-kick">${say(c, UI.source)}</p><p class="pl-full"></p>${k === "line" ? "" : `<p class="pl-ept">${named(c, set(c.p.editions[k][c.lang].replace(/\n/g, " · "), c.lang), `/${c.p.head.slug}`, false)}</p>`}</dialog>`).join("");
/** Строка источника одной строкой: ведёт к стиху в книге, к стиху в разделе чтения или открывает окно об издании (kit.ts, sourced). plain: строка стоит внутри карточки-ссылки, а ссылку в ссылку не вкладывают. */
export const ref = (c: Ctx, k: string, plain = false) => { const q = c.p.sources[k].ref, full = q[c.lang].replace(/^\p{Ll}/u, (x) => x.toUpperCase()); if (plain) return `<p class="pl-ref">${(c.lang === "ru" || c.lang === "en" ? brief(q.en, full, c.lang) : full).split(/\n| · /).map((x) => `<span>${set(x, c.lang)}</span>`).join("")}</p>`; return `<p class="pl-ref">${signed(c, q.en, full, (x) => sourced(c, k, x))}</p>`; };
/** Строка источника без своей записи (сведения, полка книг): book — название книги, если оно стоит отдельно от строки. */
const refFree = (c: Ctx, v: Words, book?: Words, edition?: string) => { const go = (x: string) => sourcedFree(c, (book ? book.en + "\n" : "") + v.en, x, book?.en, edition); return `<p class="pl-ref">${book ? go(v[c.lang].split(" · ").map((y) => `<span>${set(y, c.lang)}</span>`).join("")) : signed(c, v.en, v[c.lang], go)}</p>`; };
/** Слова, ради которых стих стоит на странице, в кавычках: цельная фраза, слово в слово. Сам стих целиком стоит в своей главе. */
export const keyOf = (c: Ctx, k: string) => { const s = c.p.sources[k]; if (!s?.key) throw new Error(`нет главных слов у источника «${k}»`); const t = s.key[c.lang].replace(/[.।]$/, ""); return set(c.lang === "ru" ? `«${t}»` : `“${t.replace(/“/g, "‘").replace(/”/g, "’")}”`, c.lang); };
/** День личности на текущий год: берётся из вайшнавского календаря сайта для Маяпура (расчёт GCAL), а не вписывается рукой.
    На странице стоят все известные календарю даты; показана ближайшая от дня сборки, а в браузере ближайшая от сегодняшнего дня. */
const dayOf = (c: Ctx, event: string, label: Words) => {
  const days = (gcalMayapur as { events: { date: string; summary: string }[] }).events.filter((e) => e.summary === event).map((e) => e.date).sort();
  if (!days.length) throw new Error(`в календаре Маяпура нет дня «${event}»`);
  const today = new Date().toISOString().slice(0, 10), d = days.find((x) => x >= today) ?? days[days.length - 1], l = two(c) === "ru" ? "ru" : "en";
  const say = new Intl.DateTimeFormat(l, { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
  return `<span class="pl-eye" data-day-label="${esc(label[c.lang])}">${set(label[c.lang].replace("{y}", d.slice(0, 4)), c.lang)}</span><b data-days="${days.join(",")}" data-lang="${l}">${set(say, c.lang)}</b>`;
};
/** Основные сведения в начале страницы: явление, уход, места, семья, самадхи, последователи. Где источники молчат, так и сказано.
    Строка: метка, текст, под ним источник; день по календарю сайта стоит последней строкой значения, одинаково в каждой строке, где он есть. */
const facts = (c: Ctx, s: Scene) => { const rows = (s.own?.facts ?? []) as { label: Words; text: Words; cite?: string; src?: Words; edition?: string; day?: boolean | string }[]; return rows.length ? `<dl class="pl-facts pl-io">${rows.map((x) => `<div><dt>${w(c, x.label)}</dt><dd><p>${named(c, w(c, x.text))}</p>${x.cite ? ref(c, x.cite) : x.src ? refFree(c, x.src, undefined, x.edition) : ""}${x.day ? `<p class="pl-fday">${dayOf(c, typeof x.day === "string" ? x.day : String(s.own?.event), s.own!.dayLabel as Words)}</p>` : ""}</dd></div>`).join("")}</dl>` : ""; };
/** Окно об издании книги: только то, что стоит в названном источнике. */
interface Edition { id: string; kick: Words; title: Words; rows: [Words, Words][]; src: Words }
const editionSheets = (c: Ctx, s: Scene) => ((s.own?.editions ?? []) as Edition[]).map((e) => `<dialog class="pl-sheet" id="${e.id}" aria-label="${esc(e.title[c.lang])}"><form method="dialog"><button class="pl-x" aria-label="${PUI.close[two(c)]}"></button></form><p class="pl-kick">${w(c, e.kick)}</p><h3>${w(c, e.title)}</h3><dl class="pl-ed">${e.rows.map(([k, v]) => `<div><dt>${w(c, k)}</dt><dd>${w(c, v)}</dd></div>`).join("")}</dl><p class="pl-note">${w(c, e.src)}</p></dialog>`).join("");
/** Число со словом: «3 стиха», “3 verses”. */
const count = (c: Ctx, n: number, f: Record<string, string[]>) => { const l = two(c), k = l === "ru" ? (n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2) : n === 1 ? 0 : 1; return `${n} ${f[l][k]}`; };
/** В крупном заголовке титул отпускает имя на новую строку: иначе цепочка «от Шрилы Бхактивиноды» шире экрана iPhone. */
const loose = (t: string) => t.replace(/(Шрил[а-яё]+|Śrīla)\u00a0/g, "$1 ");
const head = (c: Ctx, s: Scene) => `<div class="pl-head rise">${s.chapter?.[c.lang] === s.title?.[c.lang] ? "" : `<p class="pl-kick">${w(c, s.chapter)}</p>`}<h2>${loose(w(c, s.title))}</h2>${s.text ? `<p class="pl-lead">${named(c, w(c, s.text))}</p>` : ""}</div>`;
const go = (c: Ctx, href: string) => (href.startsWith("#") ? href : near(c.lang, href));
/** Линия Парампары вокруг личности (Д5, слово владельца: «Парампара до него и после него»; «До Шрилы Прабхупады и дальше»): двое до, сама личность, двое после.
    Порядок, годы и вид звена берутся только из хронологии сайта (../../chrono/data.ts и её слова): в сцене стоит одно имя ряда, own.line.me. Слово над именем говорит, что звено получило
    от предыдущего в ряду: посвящение, наставления, преемство. Имя ведёт на страницу, где она есть; у кого нет ни страницы, ни записи в names.json, имя стоит словом.
    own.line.names заменяет имя звена словами, которые уже стоят на странице. Имя переносится по словам, как на первом экране: в узкой колонке iPad длинное имя не шире своей колонки. Края линии растворяются: ряд идёт дальше в обе стороны. Только английский и русский (В69). */
const CHRONO = { en: chronoEn, ru: chronoRu } as unknown as Record<"en" | "ru", { ui: Record<string, string>; notes: Record<string, string>; names: Record<string, string> }>;
const LINE = { en: "The paramparā", ru: "Парампара" };
const chain = (c: Ctx, s: Scene): string => { const o = s.own?.line as { me: string; before?: number; after?: number; names?: Record<string, Two> } | undefined; if (!o || (c.lang !== "ru" && c.lang !== "en")) return "";
  const l = two(c), W = CHRONO[l], i = SOULS.findIndex((x) => x.id === o.me); if (i < 0 || SOULS[i].page !== c.p.head.slug) throw new Error(`линия Парампары: «${o.me}» не стоит в хронологии как страница /${c.p.head.slug}`);
  const from = Math.max(0, i - (o.before ?? 2)), row = SOULS.slice(from, i + (o.after ?? 2) + 1);
  return `<div class="pl-chain pl-io" role="group" aria-label="${esc(LINE[l])}"><p class="pl-eye">${say(c, LINE)}</p><ol>${row.map((x, k) => { const me = x.id === o.me, name = set(o.names?.[x.id]?.[l] ?? W.names[x.id], c.lang).replace(/([\p{L}\p{M}]{3,})\u00a0/gu, "$1 "), kind = k ? x.ties.find((t) => t.to === row[k - 1].id)?.kind : undefined, when = x.id === "disciples" ? W.ui.now : years({ w: W }, x.when);
    const whole = NAMES.find((n) => new RegExp(`^(?:${n[l]})$`, "u").test(name)), b = me ? `<b aria-current="true">${name}</b>` : x.page ? `<b><a class="pl-nm" href="${esc(near(c.lang, `/${x.page}`))}">${name}</a></b>` : `<b>${whole ? named(c, name) : name}</b>`;
    return `<li${me ? ' class="me"' : ""}>${kind ? `<span class="pl-rel">${set(W.ui[kind], c.lang)}</span>` : ""}${b}${when && when !== W.ui.none ? `<small>${set(when, c.lang)}</small>` : ""}</li>`; }).join("")}</ol></div>`; };
/** Ширина снимка, который стоит целиком: не шире самого файла, не шире 820 и не выше 680, чтобы старый отпечаток был чётким и помещался на экран. */
const plate = (m: { w?: number; h?: number; real?: number }) => Math.round(Math.min(820, (m.real ?? m.w ?? 820) / 1.04, m.w && m.h ? (680 * m.w) / m.h : 820));
/** Подробности по нажатию: плюс раскрывает стихи целиком. */
const more = (c: Ctx, keys: string[], label?: Words) => (keys.length ? `<details class="pl-more"><summary><span>${label ? w(c, label) : say(c, UI.more)}</span><i aria-hidden="true"></i></summary><div>${keys.map((k) => verse(c, k)).join("")}</div></details>` : "");

/** Остановка пути. at: долгота и широта из данных сайта; без них место стоит в списке без точки на карте. year: когда (в сцене с датами); place: запись места в ../places.json, имя открывает её окно;
    cite: источник из sources.json; ref и read: источник своей строкой, ведёт в раздел чтения страницы, как у лилы. */
interface Stop { name: Words; at?: [number, number]; year?: Words; place?: string; text: Words; cite?: string; ref?: Words; read?: string; now?: Words; map?: string; /** side: "right" ставит подпись справа от точки и у восточного края карты, когда слева стоит подпись соседней точки. */ side?: "right" }
export interface MapData { w: number; h: number; box: number[]; k: number; land: string; rivers: string }
/** Точки остановок на карте. Остановка без координат точки не имеет. Остановки ближе NEAR единиц холста друг к другу (Навадвипа и Маяпур на карте страны) стоят одной точкой:
    host называет остановку, чья это точка. Линия идёт по порядку остановок от точки к точке и стоит только там, где порядок известен. */
const NEAR = 16;
const plot = (m: MapData, stops: Stop[]) => {
  const [W, , , N] = m.box, sc = m.w / ((m.box[2] - W) * m.k), pts = stops.map((x) => (x.at ? [(x.at[0] - W) * m.k * sc, (N - x.at[1]) * sc] : null));
  const host = pts.map((p, i) => { if (!p) return -1; const j = pts.findIndex((q, k) => k < i && !!q && Math.hypot(q[0] - p[0], q[1] - p[1]) < NEAR); return j < 0 ? i : j; });
  const way = host.filter((h, i) => h >= 0 && h !== host.slice(0, i).reverse().find((x) => x >= 0)).map((h) => pts[h]!);
  const line = way.slice(1).map((p, i) => { const a = way[i], mx = (a[0] + p[0]) / 2, my = (a[1] + p[1]) / 2 - Math.hypot(p[0] - a[0], p[1] - a[1]) * .18; return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`; }).join("");
  return { pts, host, line };
};
/** keep: круг стоит у каждой остановки, и у той, что без своей точки (нулевой): движение карты считает круги и подписи по номеру остановки (../landing.client.js). */
const chart = (m: MapData, stops: Stop[], label: string, r = 7, keep = false, route = true) => { const { pts, host, line: way } = plot(m, stops), line = route ? way : ""; return `<svg viewBox="0 0 ${m.w} ${m.h}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(label)}"><path class="pl-land" d="${m.land}"/><path class="pl-river" d="${m.rivers}"/>${line ? `<path class="pl-route" d="${line}" pathLength="1"/>` : ""}${pts.map((p, i) => (p && host[i] === i ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r}"/>` : keep ? `<circle r="0"/>` : "")).join("")}</svg>`; };

/** «Путь», один блок на все лендинги (pl-path): карта области из открытых данных (content/<личность>/map.json, пишет tools/dhama/person_map.py), на ней подписанные места, под ней остановки по порядку,
    каждая со своим временем и источником. Линия соединяет остановки там, где это путь личности; own.route: false оставляет точки без линии (места служения по годам, а не дорога). Место с записью в places.json открывает своё окно; место без записи стоит словом. Место без координат в данных сайта стоит в списке без точки на карте. */
export const pathBlock = (m: MapData): Block => (c, s) => {
  const stops = (s.own?.stops ?? []) as Stop[], { pts, host } = plot(m, stops), says = s.own?.versesLabel as Words | undefined;
  const name = (x: Stop) => (x.place && PLACES[x.place] ? `<a class="pl-nm pl-place" href="#${x.place}" data-place="${x.place}" aria-haspopup="dialog">${w(c, x.name)}</a>` : w(c, x.name));
  const many = (i: number) => host.filter((h) => h === i).length > 1;
  /* две точки рядом по высоте: подпись северной стоит над точкой, южной под точкой; у точки с несколькими местами подпись длиннее, ей нужно больше места */
  const lift = (p: number[], i: number) => { const k = pts.findIndex((o, j) => !!o && j !== i && host[j] === j && Math.abs(o[0] - p[0]) < 250 && Math.abs(o[1] - p[1]) < (many(i) || many(j) ? 70 : 45)); return k < 0 ? "" : p[1] < pts[k]![1] ? " up" : " down"; };
  const pin = (p: number[] | null, i: number) => (p && host[i] === i ? `<b class="pl-pin${p[0] > m.w * .62 && stops[i].side !== "right" ? " left" : ""}${lift(p, i)}" style="left:${(p[0] / m.w * 100).toFixed(2)}%;top:${(p[1] / m.h * 100).toFixed(2)}%">${[...new Set(stops.filter((_, k) => host[k] === i).map((x) => w(c, x.name)))].join(" · ")}</b>` : `<b class="pl-pin" hidden></b>`);
  const src = (x: Stop) => (x.cite ? ref(c, x.cite) : x.ref ? `<p class="pl-links"><a href="#read-${(x.read ?? "sources").replace("/", "-")}" data-open>${says ? `${w(c, says)}: ` : ""}${w(c, x.ref)}</a></p>` : "");
  return `<div class="wrap">${head(c, s)}</div><div class="pl-trip${stops.length > 6 ? " pl-many" : ""}" data-pin style="--n:${stops.length}"><div class="pl-trip-in"><figure class="pl-map rise" style="--ar:${(m.w / m.h).toFixed(4)}">${chart(m, stops, s.title![c.lang], 7, true, s.own?.route !== false)}${pts.map(pin).join("")}${((s.own?.labels ?? []) as { name: Words; x: number; y: number }[]).map((l) => `<span class="pl-geo" style="left:${l.x}%;top:${l.y}%">${w(c, l.name)}</span>`).join("")}</figure><div class="wrap pl-under"><ol class="pl-stops">${stops.map((x, i) => `<li class="rise"><span class="pl-n">${i + 1}</span>${x.year ? `<p class="pl-when">${w(c, x.year)}</p>` : ""}<h3>${name(x)}</h3><p>${w(c, x.text)}</p>${x.now ? `<p class="pl-now">${w(c, x.now)}</p>` : ""}${x.map ? `<p class="pl-links"><a href="${x.map}" target="_blank" rel="noopener">${w(c, s.own!.mapLabel as Words)}</a></p>` : ""}${src(x)}</li>`).join("")}</ol></div></div></div>`;
};

/** Карты путей по личностям: у каждой свой масштаб, рамка задана жизнью личности. */
const MAPS: Record<string, MapData> = { "ramananda-raya": mapRamananda as MapData, bhaktisiddhanta: mapBhaktisiddhanta as MapData, "gaurakishora-dasa-babaji": mapGaurakishora as MapData, "jagannatha-dasa-babaji": mapJagannatha as MapData };

interface Card { kind: "photo" | "quote" | "words" | "map" | "name" | "date"; label: Words; to: string; cite?: string; media?: string; big?: Words; small?: Words; lines?: Words[] }
/** «Главное»: галерея больших карточек, каждая своего вида; листается сама и под пальцем, каждая ведёт к своей главе. */
export const glanceBlock = (m?: MapData): Block => (c, s) => {
  const stops = (c.p.story.find((x) => x.own?.stops)?.own?.stops ?? []) as Stop[];
  const cards = (s.own?.cards ?? []) as Card[];
  const body = (x: Card) => {
    if (x.kind === "photo") return `${picture(c, x.media!, "(max-width: 734px) 200vw, 870px")}<span class="pl-shade"></span><span class="pl-eye">${w(c, x.label)}</span><p class="pl-cap">${w(c, x.small)}</p>`;
    if (x.kind === "words") return `<span class="pl-eye">${w(c, x.label)}</span><p class="pl-gold">${(x.lines ?? []).map((l) => `<span>${w(c, l)}</span>`).join("")}</p><p class="pl-cap">${w(c, x.small)}</p>`;
    if (x.kind === "map" && m) return `<span class="pl-chart">${chart(m, stops, x.label[c.lang], 12)}</span><span class="pl-eye">${w(c, x.label)}</span><p class="pl-cap">${w(c, x.small)}</p>`;
    if (x.kind === "name" || x.kind === "date") return `<span class="pl-eye">${w(c, x.label)}</span><p class="pl-big">${w(c, x.big)}</p><p class="pl-cap">${w(c, x.small)}</p>`;
    return `<span class="pl-eye">${w(c, x.label)}</span><p class="pl-say">${keyOf(c, x.cite!)}</p>${ref(c, x.cite!, true)}`;
  };
  return `<div class="wrap pl-bar"><h2>${say(c, UI.glance)}</h2></div><div class="pl-row pl-auto" tabindex="0" role="region" aria-label="${say(c, UI.glance)}"><ol>${cards.map((x) => `<li class="pl-card pl-card-${x.kind}"><a href="#${x.to}">${body(x)}</a></li>`).join("")}</ol></div><div class="pl-dots"><ol>${cards.map((_, i) => `<li><button type="button" aria-label="${esc(UI.card[two(c)])} ${i + 1} ${UI.of[two(c)]} ${cards.length}"${i ? "" : ' aria-current="true"'}></button></li>`).join("")}</ol><button type="button" class="pl-play" data-pause="${esc(UI.pause[two(c)])}" data-play="${esc(UI.play[two(c)])}" aria-label="${esc(UI.pause[two(c)])}"><svg viewBox="0 0 36 36" aria-hidden="true"><path class="pl-ic-pause" d="M14 12v12M22 12v12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path class="pl-ic-play" d="M14.5 11.5v13l10-6.5z" fill="currentColor"/></svg></button></div>`;
};

interface Tile { label: Words; value: Words; cite?: string; note?: Words; href?: string; wide?: boolean; big?: boolean }
interface Step { say: string; reply: string }

export const blocks: Record<string, Block> = {
  /** Первый экран, один на все лендинги личностей: снимок, имя с титулом, одна строка и подпись руки, где она есть (pics[0]).
      Строка: свои слова сцены (text) либо слова писания (cite). Имя переносится по словам: неразрывным остаётся только короткое слово.
      Рамка снимка: на MacBook портрет стоит целиком, широкий кадр не шире 4:3; на iPhone и iPad рамка от 4:5 до 4:3.
      sizes те же, что у предзагрузки первого снимка в build.ts: браузер берёт один файл, а не два. Вид: ../landing.css. */
  "pl-hero": (c, s) => {
    const m = c.p.media[s.media!], r = (m.w ?? 1) / (m.h ?? 1), sign = s.pics?.[0], g = sign ? c.p.media[sign] : null;
    const name = s.title![c.lang].split("\n").map((x) => `<span>${set(x, c.lang).replace(/([\p{L}\p{M}]{3,})\u00a0/gu, "$1 ")}</span>`).join(" ");
    const line = s.text ? `<p class="pl-hero-line">${w(c, s.text)}</p>` : s.cite ? `<blockquote class="pl-line"><p>${keyOf(c, s.cite)}</p>${ref(c, s.cite)}</blockquote>` : "";
    const hand = g ? `<figure class="pl-hero-sign"><i role="img" aria-label="${esc(g.alt![c.lang])}" style="aspect-ratio:${g.w}/${g.h};--ink-of:url(${c.base}/${sign}-${widthsOf(g).pop()}.webp)"></i>${s.note ? `<figcaption>${w(c, s.note)}</figcaption>` : ""}</figure>` : "";
    return `<div class="pl-hero"><div class="pl-hero-top"><figure class="pl-hero-pic" style="--w:${Math.floor(Math.min(m.w ?? 1, (m.real ?? 9999) / 1.82))};--ar:${Math.min(r, 4 / 3).toFixed(4)};--ar-s:${Math.min(Math.max(r, 4 / 5), 4 / 3).toFixed(4)}">${picture(c, s.media!, "(max-width: 734px) 112vw, (max-width: 1068px) 130vw, 600px", { eager: true })}</figure><div class="pl-hero-in">${s.chapter ? `<p class="pl-kick">${w(c, s.chapter)}</p>` : ""}<h1${s.title![c.lang].split(/[\s-]/).some((x) => [...x].length > 13) ? ' class="long"' : ""}>${name}</h1>${line}</div></div>${hand}</div>`;
  },
  /** Лента глав: всегда под рукой, показывает, где читатель. */
  "pl-tabs": (c) => `<nav class="pl-tabs" aria-label="${say(c, UI.tabs)}"><ol>${c.p.story.filter((x) => x.own?.tab && !x.old).map((x) => `<li><a href="#${x.id}">${w(c, x.own!.tab as Words)}</a></li>`).join("")}</ol></nav>`,
  "pl-glance": glanceBlock(),
  /** Путь на карте: карта берётся по личности страницы (MAPS). */
  "pl-path": (c, s) => { const m = MAPS[c.p.head.id]; if (!m) throw new Error(`pl-path: у страницы «${c.p.head.id}» нет карты (content/${c.p.head.id}/map.json, tools/dhama/person_map.py)`); return pathBlock(m)(c, s); },
  /** «Коротко»: плитка ответов разного размера. Волна Гауранга Лилы стоит первой и ведёт на страницу волн. */
  "pl-bento": (c, s) => `<div class="wrap"><div class="pl-head rise"><h2>${say(c, UI.brief)}</h2></div><ul class="pl-bento">${((s.own?.tiles ?? []) as Tile[]).map((t) => { const v = `<span class="pl-eye">${w(c, t.label)}</span><b>${w(c, t.value)}</b>${t.note ? `<p class="pl-note">${w(c, t.note)}</p>` : ""}${t.cite ? ref(c, t.cite, !!t.href) : ""}${t.href ? `<i class="pl-plus" aria-hidden="true"></i>` : ""}`; return `<li class="rise${t.wide ? " wide" : ""}${t.big ? " big" : ""}">${t.href ? `<a href="${esc(go(c, t.href))}">${v}</a>` : `<div>${v}</div>`}</li>`; }).join("")}</ul></div>`,
  /** Глава: название, вывод, одна крупная цитата; остальные стихи по нажатию. */
  "pl-chapter": (c, s) => `<div class="wrap">${head(c, s)}${s.cite ? `<blockquote class="pl-pull rise"><p>${quoted(c, s.cite)}</p>${by(c, s.cite)}</blockquote>` : ""}${more(c, s.cites ?? [])}</div>`,
  /** Ступени: ряд больших карточек, одна ступень на экран; палец ведёт вверх по беседе. */
  "pl-steps": (c, s) => { const steps = (s.own?.steps ?? []) as Step[], top = String(s.own?.top), n = steps.length + 1;
    return `<div class="wrap">${head(c, s)}</div><div class="pl-row pl-stairs" tabindex="0" role="region" aria-label="${esc(s.title![c.lang])}"><ol>${steps.map((x, i) => `<li><span class="pl-num" aria-label="${esc(UI.step[two(c)])} ${i + 1}">${i + 1}</span><blockquote><p class="pl-ans">${quoted(c, x.say)}</p>${ref(c, x.say)}</blockquote><blockquote class="pl-reply"><p>${quoted(c, x.reply)}</p>${ref(c, x.reply)}</blockquote></li>`).join("")}<li class="pl-peak"><span class="pl-eye">${say(c, UI.top)}</span><blockquote><p class="pl-ans">${quoted(c, top)}</p>${ref(c, top)}</blockquote></li></ol></div><div class="pl-dots pl-count"><ol>${Array.from({ length: n }, (_, i) => `<li><button type="button" aria-label="${i + 1} ${UI.of[two(c)]} ${n}"${i ? "" : ' aria-current="true"'}></button></li>`).join("")}</ol></div>`; },
  /** Главная сцена: что от личности живёт в беспрецедентной волне. Линия идёт от её времени к нашему, у каждого шага свой источник. */
  "pl-wave": (c, s) => `<div class="wrap">${head(c, s)}<ol class="pl-wave">${((s.own?.steps ?? []) as { label?: Words; text: Words; cite?: string; dasa?: boolean; editions?: string[] }[]).map((x) => `<li>${x.label ? `<p class="pl-when">${w(c, x.label)}</p>` : ""}<p class="pl-what">${named2(c, w(c, x.text))}</p>${x.editions ? `<p class="pl-eds">${x.editions.map((id) => { const e = ((s.own?.editions ?? []) as Edition[]).find((y) => y.id === id)!; return `<a class="pl-ed-go pl-place" href="#${id}" data-place="${id}">${w(c, s.own!.edLabel as Words)}: ${w(c, e.title)}</a>`; }).join("")}</p>` : ""}${x.cite ? `<blockquote><p>${keyOf(c, x.cite)}</p>${ref(c, x.cite)}</blockquote>` : ""}${x.dasa ? `<p class="pl-ref">${dasa(c.lang)}</p>` : ""}</li>`).join("")}</ol></div>${editionSheets(c, s)}`,
  /** Связи: ряд карточек под пальцем. У каждой связи источник. */
  "pl-ties": (c, s) => `<div class="wrap">${head(c, s)}${chain(c, s)}</div><div class="pl-row pl-people" tabindex="0" role="region" aria-label="${esc(s.title![c.lang])}"><ol>${((s.own?.items ?? []) as { kind: Words; name: Words; cite: string; to: string; media?: string }[]).map((x) => `<li>${x.media ? `<figure>${picture(c, x.media, "96px")}</figure>` : ""}<span class="pl-eye">${w(c, x.kind)}</span><b>${w(c, x.name)}</b><p>${keyOf(c, x.cite)}</p>${ref(c, x.cite)}</li>`).join("")}</ol></div>${s.own?.note ? `<div class="wrap pl-under"><p class="pl-note">${w(c, s.own.note as Words)}</p></div>` : ""}`,
  /** В двух лилах: имя в Гауранга Лиле и имя в Радха Кришна Лиле сходятся; слова тех, кто говорит иначе, открываются по нажатию. */
  "pl-two": (c, s) => { const o = s.own as Record<string, Words>; return `<div class="wrap"><div class="pl-head rise"><p class="pl-kick">${w(c, s.chapter)}</p><h2 class="pl-hide">${w(c, s.title)}</h2></div><div class="pl-pair"><p class="pl-a"><span>${w(c, o.hereIn)}</span><b>${w(c, o.here)}</b></p><p class="pl-b"><span>${w(c, o.thereIn)}</span><b>${w(c, o.there)}</b></p></div><blockquote class="pl-pull"><p>${keyOf(c, s.cite!)}</p>${by(c, s.cite!)}</blockquote>${more(c, [s.cite!, ...(s.cites ?? [])], o.other)}</div>`; },
  /** Конец страницы плиткой: место в Махабхава Дхаме и святой день. */
  /** Пранама-мантра личности: строки санскрита как в источнике и под ними строка источника. Смысла своими словами нет: слова писания стоят только из источника.
      own.mantras: стихи по порядку, у каждого sa (строки латиницей, знак в знак по источнику) и script (те же строки деванагари и бенгальским письмом для хинди и бенгали). Сцена без пометок: стоит на всех языках страницы. */
  "pl-pranama": (c, s) => `<div class="wrap pl-bow">${((s.own?.mantras ?? []) as { sa: string[]; script?: Record<string, string> }[]).map((m) => sung(c, m.sa.join("\n").replace(/-/g, "\u2011"), "p", "", "sa", m.script?.[c.lang])).join("")}<div class="rise">${by(c, s.cite!)}</div></div>`,
  "pl-end": (c, s) => { const o = s.own as Record<string, Words>; return `<div class="wrap"><ul class="pl-bento pl-last"><li class="rise wide pl-in"><a href="${esc(go(c, String(s.own?.href)))}"><figure>${picture(c, s.media!, "(max-width: 734px) 40vw, 300px")}</figure><span class="pl-eye">${w(c, s.chapter)}</span><b>${w(c, s.title)}</b><p class="pl-note">${w(c, s.text)}</p><i class="pl-plus" aria-hidden="true"></i></a></li><li class="rise wide big" id="day"><div>${dayOf(c, String(s.own?.event), o.dayLabel)}<p class="pl-note">${w(c, o.tithi)}</p><p class="pl-note">${w(c, o.note)}</p></div></li></ul></div>`; },
  /** «Кто он»: один абзац и плитка ответов; числа стоят цифрами. */
  "pl-who": (c, s) => { const tiles = (s.own?.tiles ?? []) as (Tile & { num?: boolean })[]; return `<div class="wrap">${head(c, s)}${facts(c, s)}${tiles.length ? `<ul class="pl-bento">${tiles.map((t) => { const v = `<span class="pl-eye">${w(c, t.label)}</span><b>${t.href ? w(c, t.value) : named(c, w(c, t.value))}</b>${t.note ? `<p class="pl-note">${w(c, t.note)}</p>` : ""}${t.cite ? ref(c, t.cite, !!t.href) : ""}${t.href ? `<i class="pl-plus" aria-hidden="true"></i>` : ""}`; return `<li class="pl-io${t.wide ? " wide" : ""}${t.big ? " big" : ""}${t.num ? " num" : ""}">${t.href ? `<a href="${esc(go(c, t.href))}">${v}</a>` : `<div>${v}</div>`}</li>`; }).join("")}</ul>` : ""}</div>`; },
  /** Часть жизни: открытый раздел. Сверху снимок места, если он есть; ниже все лилы части по порядку книги, у каждой место, рассказ, стих и переход к стихам главы. Источник в одной лиле назван один раз (В54): перед источником ничего не пишется (В83): если он повторяет строку под цитатой или её начало (та же книга и глава), остаётся строка под цитатой. */
  "pl-lila": (c, s) => { const items = (s.own?.items ?? []) as { title: Words; where: Words; text: Words; ref: Words; read: string; href?: string; cite?: string; media?: string; cap?: Words }[];
    let n = 0; for (const x of c.p.story) { if (x.id === s.id) break; if (x.block === "pl-lila") n += ((x.own?.items ?? []) as unknown[]).length; }
    const shot = (id: string, cap?: Words) => c.p.media[id]?.whole ? `<figure class="pl-lila-pic pl-plate"><div style="--plate:${plate(c.p.media[id])}px">${picture(c, id, "(max-width: 734px) 100vw, 820px")}</div>${cap ? `<figcaption>${w(c, cap)}</figcaption>` : ""}</figure>` : `<figure class="pl-lila-pic" data-sp style="${sharp(c.p.media[id], Math.max(1.04, (.66 * (c.p.media[id].w ?? 1)) / (c.p.media[id].h ?? 1)))}"><div>${picture(c, id, "(max-width: 734px) 250vw, 130vw")}</div>${cap ? `<figcaption>${w(c, cap)}</figcaption>` : ""}</figure>`;
    return `${s.media ? shot(s.media, s.own?.cap as Words) : ""}<div class="wrap"><div class="pl-head pl-lila-head"><p class="pl-kick">${w(c, s.chapter)}</p><h2>${w(c, s.title)}</h2><p class="pl-lead">${w(c, s.text)}</p></div><ol class="pl-lilas" data-sp>${items.map((e) => `<li class="pl-io"><span class="pl-epn">${++n}</span><h3>${w(c, e.title)}</h3><p class="pl-where">${named(c, w(c, e.where))}</p><p class="pl-ept">${named(c, w(c, e.text))}</p>${e.cite ? `<blockquote class="pl-said"><p>${set(c.p.sources[e.cite].text[c.lang], c.lang)}</p>${ref(c, e.cite)}</blockquote>` : ""}${e.media ? shot(e.media, e.cap) : ""}${((twice: boolean) => (e.href || !twice ? `${twice ? "" : `<p class="pl-ref"><a href="#read-${e.read.replace("/", "-")}" data-open>${(c.lang === "ru" || c.lang === "en" ? brief(e.ref.en, e.ref[c.lang], c.lang) : e.ref[c.lang]).split(" · ").map((y, i) => `<span>${set(i ? y : y.replace(/^\p{Ll}/u, (x) => x.toUpperCase()), c.lang)}</span>`).join("")}</a></p>`}${e.href ? `<p class="pl-links"><a href="${e.href}">${w(c, s.own!.toScene as Words)}</a></p>` : ""}` : ""))(!!e.cite && (flat(c.p.sources[e.cite].ref[c.lang]) + " ").startsWith(flat(e.ref[c.lang]) + " "))}</li>`).join("")}</ol></div>`; },
  /** Беседа лестницей: каждая ступень выше и шире прежней; ответ раскрывается по нажатию, слово Господа стоит под ним. */
  "pl-ladder": (c, s) => { const steps = (s.own?.steps ?? []) as { label: Words; cite: string; reply?: string }[], n = steps.length;
    return `<div class="wrap">${head(c, s)}<ol class="pl-ladder">${steps.map((x, i) => `<li class="pl-io" style="--at:${((i + 1) / n).toFixed(3)}"><details><summary><span class="pl-stepn">${i + 1}</span><b>${w(c, x.label)}</b><i class="pl-plus" aria-hidden="true"></i></summary><div><blockquote><p>${quoted(c, x.cite)}</p>${ref(c, x.cite)}</blockquote>${x.reply ? `<blockquote class="pl-reply"><p>${quoted(c, x.reply)}</p>${ref(c, x.reply)}</blockquote>` : ""}</div></details></li>`).join("")}</ol><blockquote class="pl-summit pl-io"><span class="pl-eye">${w(c, s.own!.topLabel as Words)}</span><p>${quoted(c, String(s.own!.top))}</p>${ref(c, String(s.own!.top))}</blockquote></div>`; },
  /** Места сегодня: настоящие снимки один под другим во всю ширину; снимок медленно движется в своей раме, пока идёт прокрутка. */
  "pl-shots": (c, s) => { const items = (s.own?.items ?? []) as { media: string; name: Words; text: Words; credit: Words }[];
    return `<div class="wrap">${head(c, s)}</div><ol class="pl-scenes">${items.map((x, i) => `<li data-sp><figure><div class="pl-scene-pic">${picture(c, x.media, "(max-width: 734px) 130vw, 1100px")}</div><figcaption><span class="pl-n">${i + 1}</span><b>${w(c, x.name)}</b><span>${w(c, x.text)}</span></figcaption></figure></li>`).join("")}</ol>`; },
  /** Связи: семья деревом, остальные строками; слова источника раскрываются по нажатию. */
  "pl-kin": (c, s) => { const t = s.own!.tree as { father: Words; fatherKind: Words; sonsKind: Words; sons: Words[]; sonIds: string[]; cite: string; eldest: Words; eldestCite: string }, items = (s.own?.items ?? []) as { kind: Words; name: Words; cite: string; to: string; media?: string }[];
    return `<div class="wrap">${head(c, s)}${chain(c, s)}<div class="pl-tree pl-io"><p class="pl-father"><span class="pl-eye">${w(c, t.fatherKind)}</span><b>${w(c, t.father)}</b></p><i class="pl-trunk" aria-hidden="true"></i><span class="pl-eye">${w(c, t.sonsKind)}</span><ol class="pl-sons">${t.sons.map((x, i) => `<li${i ? "" : ' class="me"'} data-to="${t.sonIds[i]}"><b>${w(c, x)}</b>${i ? "" : `<small>${w(c, t.eldest)}</small>`}</li>`).join("")}</ol><blockquote><p>${keyOf(c, t.cite)}</p>${ref(c, t.cite)}${ref(c, t.eldestCite)}</blockquote></div><ul class="pl-kin">${items.map((x) => `<li class="pl-io"><details><summary>${x.media ? `<figure>${picture(c, x.media, "56px")}</figure>` : ""}<span data-to="${x.to}"><b>${w(c, x.name)}</b><span class="pl-rel">${w(c, x.kind)}</span></span><i class="pl-plus" aria-hidden="true"></i></summary><blockquote><p>${keyOf(c, x.cite)}</p>${ref(c, x.cite)}</blockquote></details></li>`).join("")}</ul>${s.own?.note ? `<p class="pl-note pl-kinnote">${w(c, s.own.note as Words)}</p>` : ""}</div>`; },
  /** Прочитать целиком: главы книги, где действует личность. Глава раскрывается здесь со всеми стихами о нём; под стихами ссылка на всю главу с комментариями. */
  "pl-read": (c, s) => `<div class="wrap">${head(c, s)}<ol class="pl-read">${((s.own?.items ?? []) as { ref: Words; text: Words; read: string; verses: string[] }[]).map((x) => `<li><details id="read-${x.read.replace("/", "-")}"><summary><span><small>${w(c, x.ref)}</small><b>${w(c, x.text)}</b></span><em>${count(c, x.verses.length, s.own!.count as Record<string, string[]>)}</em><i class="pl-plus" aria-hidden="true"></i></summary><ol class="pl-verses">${x.verses.map((k) => { const v = c.p.sources[k], no = v.ref[c.lang].split(" · ").pop()!; return `<li id="${verseId(v.ref.en)}"><span>${set(no[0].toUpperCase() + no.slice(1), c.lang)}</span><p>${set(v.text[c.lang], c.lang)}</p></li>`; }).join("")}</ol><p class="pl-links">${c.lang === "en" && !x.read.startsWith("antya") ? `<a href="/prabhupada-books/caitanya-caritamrta/${x.read}">${w(c, s.own!.full as Words)}</a>` : `<a href="https://vedabase.io/${two(c)}/library/cc/${x.read}/" target="_blank" rel="noopener">${w(c, s.own!.full as Words)}</a>`}</p></details></li>`).join("")}</ol><p class="pl-note pl-readmore">${w(c, s.own!.more as Words)}</p></div>`,
  /** В других книгах: что говорят о личности другие писания и ачарьи. Книга крупно, под ней кто говорит, что сказано и точное место. */
  "pl-books": (c, s) => `<div class="wrap">${head(c, s)}<ol class="pl-shelf">${((s.own?.items ?? []) as { book: Words; by: Words; ref: Words; text: Words; edition?: string }[]).map((x) => `<li class="pl-io"><h3>${named(c, w(c, x.book))}</h3><p class="pl-where">${w(c, x.by)}</p><p class="pl-ept">${named(c, w(c, x.text))}</p>${refFree(c, x.ref, x.book, x.edition)}</li>`).join("")}</ol></div>`,
};
