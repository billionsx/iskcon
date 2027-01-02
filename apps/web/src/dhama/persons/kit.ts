/**
 * Набор блоков, из которого собираются страницы личностей. Блок получает данные и язык и отдаёт готовую разметку:
 * страница приходит человеку уже со словами и снимками, без пустого экрана и без ожидания программы.
 * Слова живут в content/, вид — в persona.css, движение — в persona.client.js.
 */
import type { Head, Lang, Words } from "./heads";
import { brief, scripture } from "./podpis";
import { typeset } from "../type";
import { cited, near } from "../langs";
import { native } from "../translit";
import { aboutOf, latin, titleOf } from "../../library/acharya/native";
import shelf from "../../library/acharya/works.json";
import ready from "../../library/ready.json";

export interface Media { kind: "image" | "video" | "audio" | "data"; cam?: Record<string, number[]>; w?: number; /** ширины, которых нет на сервере */ lack?: number[]; h?: number; focus?: string; whole?: boolean; small?: boolean; /** номер версии файла */ v?: number; /** настоящая ширина: до неё в снимке есть подробности (tools/dhama/real_width.py, В86) */ real?: number; drawn?: boolean; sound?: boolean; seconds?: number; peaks?: number[]; alt?: Words; from?: { episode?: number; at?: string; telegram?: number } }
/** by: чьё это слово (ачарья или книга); who: кто говорит в самом стихе; key: слова, ради которых стих стоит здесь. */
export interface Cite { ref: Words; by?: Words; who: Words; text: Words; key?: Words; edition: string; /** Текст уже несёт свои кавычки: печатается как в издании, без вторых кавычек вокруг. */ bare?: boolean }
export interface Step { cite?: string; text?: Words; source?: string }
export interface Scene {
  id: string; block: string; two?: boolean; old?: boolean; chapter?: Words; title?: Words; text?: Words; date?: Words; quote?: Words; note?: Words; who?: Words; play?: Words;
  media?: string; side?: "left" | "right"; flip?: boolean; whole?: boolean; plain?: boolean; tall?: boolean; quiet?: boolean; sound?: boolean | string; dasa?: boolean;
  cite?: string; source?: string; episode?: number; clip?: string; clock?: string; film?: string[]; steps?: Step[]; before?: string; after?: string; labels?: Words[];
  lines?: (Partial<Words> & { sung?: string; /** Та же строка деванагари, когда запись латиницей не побуквенная. */ deva?: string })[]; items?: { title?: Words; text: Words; media?: string }[]; cites?: string[]; water?: string; levels?: number[]; map?: string; places?: Place[];
  /** Для своих блоков страницы (blocks/<личность>.ts): снимки и любые поля со словами на всех языках. */
  pics?: string[]; own?: Record<string, unknown>;
}
/** Запись общего списка произведений: library/acharya/works.json. */
export interface Work { id: string; by: string; kind: string; in?: string; title: { en: string; ru: string }; lang?: string[]; year?: string; href?: string | null; open?: boolean; about?: { en: string; ru: string }; ord?: number }
export interface Place { id: string; name: Words; at: [number, number]; top: [number, number]; text: Words; cite: string }
export interface Episode { n: number; code: string; title: Words; media: string }
export interface Persona { head: Head; story: Scene[]; sources: Record<string, Cite>; notes: Record<string, Words>; media: Record<string, Media>; series: Episode[]; editions: Record<string, Words> }
export interface Ctx { p: Persona; lang: Lang; base: string; ui: (k: string) => string }

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Имена этой страницы и «до сих пор» строкой не рвутся; местоимение стоит при своём глаголе. */
export const whole = (s: string) => s.replace(/Картик (?=Чандр)/g, "Картик\u00a0").replace(/Kartik (?=Chandra)/g, "Kartik\u00a0").replace(/сих (?=пор)/g, "сих\u00a0")
  .replace(/(т[ьи]) (её|его|их|ей|ему|им)\u00a0(?=(?:в|на|с|к|у|из|от|за)\u00a0)/g, "$1\u00a0$2 ").replace(/(^|\s)([Oo]f|[Aa]s) (?=[A-ZĀĪŚṚṬḌṆ])/g, "$1$2\u00a0").replace(/(^|[\s\u00a0(])([А-Яа-яЁё]|на|по|из|от|до|за|для|при|над|под|без) (?=[«“])/g, "$1$2\u00a0");   // «предложить её / в тех местах», «of Māyāpur»
/** Набор по тем же правилам, что в презентации: ../type.ts. */
export const set = (s: string, lang: Lang): string => esc(whole(typeset(s, lang)));
export const w = (c: Ctx, v?: Words) => (v ? set(v[c.lang], c.lang) : "");
/** Стих целиком, одним блоком и одним цветом (В66): слова внутри цитаты цветом не выделяются. */
export const quoted = (c: Ctx, k: string) => {
  const s = c.p.sources[k], raw = s.text[c.lang], own = !!s.bare && (c.lang === "ru" ? raw.includes("«") : raw.includes("“")), asIs = c.lang === "ru" || /^[“‘]/.test(raw) ? raw : `“${raw.replace(/“/g, "‘").replace(/”/g, "’")}”`;
  return esc(whole(typeset(own ? asIs : cited(raw, c.lang), c.lang)));
};
/** Стих «Шри Чайтанья-чаритамриты», который открыт на этой странице в разделе чтения: его адрес. */
export const verseId = (en: string) => { const m = /(Ādi|Madhya|Antya)-līlā · Chapter (\d+) · Texts? (\d+)(?:–\d+)?$/.exec(en); return m ? `v-${m[1].toLowerCase().replace("ā", "a")}-${m[2]}-${m[3]}` : ""; };
const open = new WeakMap<object, Set<string>>();
export const opened = (c: Ctx) => { let s = open.get(c.p); if (!s) { s = new Set(); for (const x of c.p.story) if (x.block === "pl-read") for (const it of (x.own?.items ?? []) as { verses: string[] }[]) for (const k of it.verses) s.add(verseId(c.p.sources[k].ref.en)); open.set(c.p, s); } return s; };
/** Стих в книге на mahabhava.com (В21, В36). Какая книга и сколько её частей открыто на языке страницы, отвечает библиотека (library/ready.json): пока книги на этом языке нет, адреса нет. en: английская строка источника, книга первой строкой. */
const READY = ready as unknown as Record<string, Record<string, { parts?: number }>>, LILAS = ["adi", "madhya", "antya"];
export const inBook = (c: Ctx, en: string): string => {
  const [book, ...rest] = en.split("\n"), tail = rest.join(" · "), lib = READY[c.lang] ?? {}, root = `${c.lang === "ru" ? "/ru" : ""}/prabhupada-books`;
  const cc = lib.cc && /Caitanya-caritāmṛta$/.test(book) && /^(Ādi|Madhya|Antya)-līlā · chapter (\d+) · (?:text|verse) (\d+)(?: · purport)?$/i.exec(tail), lila = cc ? cc[1].toLowerCase().replace("ā", "a") : "";
  if (cc && LILAS.indexOf(lila) < (lib.cc.parts ?? 3)) return `${root}/caitanya-caritamrta/${lila}/${cc[2]}/${cc[3]}`;
  const sb = lib.sb && /^Śrīmad-Bhāgavatam$/.test(book) && /^Canto (\d+) · chapter (\d+) · (?:text|verse) (\d+)(?: · purport)?$/i.exec(tail);
  return sb ? `${root}/srimad-bhagavatam/${sb[1]}/${sb[2]}/${sb[3]}` : "";
};
/** Строка источника ведёт (В21, В30, В51, В55): к стиху в книге на сайте; иначе к стиху в разделе чтения этой страницы; иначе открывает окно об издании (content/editions.json).
    Сплошная линия ведёт на страницу или к стиху, пунктир открывает окно. Только английский и русский: прежние блоки хинди и бенгали остаются как были (В69). */
export const go = (c: Ctx, en: string, edition: string | undefined, inner: string): string => {
  if (c.lang !== "en" && c.lang !== "ru") return inner;
  const book = inBook(c, en); if (book) return `<a class="pl-src-go" href="${book}">${inner}</a>`;
  const id = verseId(en); if (id && opened(c).has(id)) return `<a class="pl-src-go" href="#${id}" data-open>${inner}</a>`;
  return edition && c.p.editions[edition] ? `<a class="pl-src-go pl-place" href="#src-${edition}" data-place="src-${edition}" aria-haspopup="dialog">${inner}</a>` : inner;
};
export const sourced = (c: Ctx, k: string, inner: string): string => go(c, c.p.sources[k].ref.en, c.p.sources[k].edition, inner);
/** Написание без знаков и регистра: так сравниваются две записи одного источника. */
export const flat = (s: string): string => s.replace(/[\u00a0\u2060]/g, " ").replace(/\u2011/g, "-").replace(/[·,;:.«»“”"'()\n]/g, " ").toLowerCase().split(/\s+/).filter(Boolean).join(" ");
/** То же для строки источника без своей записи в sources.json (сведения, полка книг). Стих находится по самой строке. Издание берётся у источника этой же страницы,
    чьё название (первая строка целиком или до запятой, где за названием идёт автор) стоит в этой строке; если такого нет, то у издания этой страницы, в словах которого
    стоит название книги целиком (title, либо вся строка). Подходит несколько изданий, ни одно, или в строке два источника через «;»: строка остаётся текстом.
    en: английская строка, книга первой строкой, если она названа отдельно. named: издание, названное у самой строки (edition в сведениях и на полке книг); оно берётся первым. */
export const sourcedFree = (c: Ctx, en: string, inner: string, title = en, named?: string): string => {
  const hay = ` ${flat(en)} `, used = Object.values(c.p.sources), key = flat(title), has = (x: string) => { const t = flat(x); return t.length >= 10 && hay.includes(` ${t} `); };
  let eds = new Set(used.filter((s) => { const line = s.ref.en.split("\n")[0]; return has(line) || has(line.split(",")[0]); }).map((s) => s.edition));
  if (!eds.size && key.length >= 16) eds = new Set(used.map((s) => s.edition).filter((k) => c.p.editions[k] && ` ${flat(c.p.editions[k].en)} `.includes(` ${key} `)));
  return go(c, en, named && c.p.editions[named] ? named : eds.size === 1 && !en.includes(";") ? [...eds][0] : undefined, inner);
};
/** Источник пишется целиком: чьё слово, писание, под ним своей строкой часть, глава и стих, последней кто говорит в самом стихе. Строки источника ведут к стиху или открывают окно об издании. */
/** Подпись источника (В87): en и full — полная строка по-английски и на языке страницы, link ставит ссылку. Если строка сокращена, полная стоит в окне: у окна об издании своей строкой, без издания в общем окне src-line. */
export const signed = (c: Ctx, en: string, full: string, link: (inner: string) => string, tail = ""): string => {
  const spans = (t: string) => t.split(/\n| · /).map((x) => `<span>${set(x, c.lang)}</span>`).join("");
  if (c.lang !== "ru" && c.lang !== "en") return link(spans(full));
  const short = brief(en, full, c.lang), inner = spans(short), made = link(inner), all = full.replace(/\n/g, " · ") + (tail ? ` · ${tail}` : "");
  if (short === full && !tail || scripture(en)) return made;
  if (made === inner) return `<a class="pl-src-go pl-place" href="#src-line" data-place="src-line" data-ref="${esc(all)}" aria-haspopup="dialog">${inner}</a>`;
  return made.includes('data-place="src-') ? made.replace('data-place="src-', `data-ref="${esc(all)}" data-place="src-`) : made;
};
export const by = (c: Ctx, k: string) => { const s = c.p.sources[k], head = (s.by ?? s.who)[c.lang], all = s.ref[c.lang].split("\n"), short = (c.lang === "ru" || c.lang === "en") && !scripture(s.ref.en), rows = short && all.includes(head) ? [] : all.filter((x) => x !== head), body = short ? `<i>${signed(c, s.ref.en, rows.join("\n"), (x) => sourced(c, k, x), s.by ? s.who[c.lang] : "")}</i>` : rows.map((x) => `<i>${x.split(" · ").map((q) => `<span>${set(q, c.lang)}</span>`).join("")}</i>`).join(""); return `<footer class="by"><cite>${rows.length ? set(head, c.lang) : sourced(c, k, set(head, c.lang))}</cite>${!rows.length ? "" : short ? body : sourced(c, k, body)}${s.by && !short ? `<small>${w(c, s.who)}</small>` : ""}</footer>`; };
export const verse = (c: Ctx, k: string) => `<blockquote class="verse"><p>${quoted(c, k)}</p>${by(c, k)}</blockquote>`;
/** Строка песни или санскрита рядом с переводом. На бенгали бенгальская строка уже стоит подлинником, поэтому здесь её нет; на хинди она стоит деванагари. exact: та же строка готовым письмом, когда латиница записана по слуху или слова в ней разделены. */
export const sung = (c: Ctx, latin: string, tag = "p", cls = "", from: "bn" | "sa" = "bn", exact?: string): string => {
  if (from === "bn" && c.lang === "bn") return "";
  const own = c.lang === "hi" || c.lang === "bn"; if (own && exact) latin = exact;
  return `<${tag}${cls ? ` class="${cls}"` : ""} lang="${own ? from : `${from}-Latn`}">${latin.split("\n").map((x) => `<span>${esc(own && !exact ? native(x, c.lang) : x)}</span>`).join(" ")}</${tag}>`;
};
export const date = (c: Ctx, s: Scene) => (s.date ? `<p class="date">${w(c, s.date)}</p>` : "");
/** Имя файла снимка или ролика. Файл в хранилище не переписывается: новая, более чёткая версия ложится под новым именем (v в media.json). */
export const fileOf = (p: { media: Record<string, Media> }, id: string): string => id + (p.media[id]?.v ? `-v${p.media[id].v}` : "");
/** Наибольшая ширина рамки, при которой снимок ещё чёткий (В86): на точку экрана не меньше одной настоящей точки снимка. */
export const sharp = (m?: Media, zoom = 1): string => (m?.real ? `--sharp:${Math.floor(m.real / 1.04 / zoom)}px` : "");
const src = (c: Ctx, id: string, size: number | string, ext: string) => `${c.base}/${fileOf(c.p, id)}-${size}.${ext}`;

const WIDTHS = [640, 960, 1440, 1920];
export const widthsOf = (m: Media): number[] => { const all = WIDTHS.filter((x) => x < (m.w ?? 0) && !m.lack?.includes(x)); return [...all, m.w ?? 0]; };
/** Снимок шире своей рамки подрезан по бокам: браузеру называется его настоящая ширина, иначе он берёт мелкую копию. box — ширина рамки к высоте. */
export const filled = (m: Media, w: number, box: number, unit = "vw"): string => `${Math.ceil(w * Math.max(1, (m.w ?? 1) / (m.h ?? 1) / box))}${unit}`;
/** То же для рамки во весь экран высотой: снимок не уже экрана и не ниже его. */
export const cover = (m: Media, high = 100): string => `max(100vw, ${Math.ceil(((m.w ?? 1) / (m.h ?? 1)) * high)}vh)`;
/** Safari не понимает max() в sizes, если им начинается список: «не уже 160vw и не ниже 132vh» расписывается условиями. */
const plain = (sizes: string): string => sizes.replace(/(^|, )(\([^()]*\) )?max\((\d+)vw, (\d+)vh\)/g, (_, a, on = "", x, y) => `${a}${on ? on.trim() + " and " : ""}(max-aspect-ratio: ${y}/${x}) ${y}vh, ${on}${x}vw`);
/** Снимок: размеры известны заранее, поэтому страница не прыгает; браузер сам берёт нужную ширину. */
export function picture(c: Ctx, id: string, sizes: string, o: { eager?: boolean; cls?: string; tall?: string } = {}): string {
  const m = c.p.media[id], ws = widthsOf(m), set_ = ws.map((x) => `${src(c, id, x, "webp")} ${x}w`).join(", ");
  const t = o.tall ? c.p.media[o.tall] : null, tall = t && o.tall ? `<source media="(max-aspect-ratio: 4/5)" srcset="${widthsOf(t).map((x) => `${src(c, o.tall!, x, "webp")} ${x}w`).join(", ")}" sizes="${plain("max(120vw, 92vh)")}" width="${t.w}" height="${t.h}">` : "";
  return `<picture${o.cls ? ` class="${o.cls}"` : ""}>${tall}<img src="${src(c, id, ws[Math.min(1, ws.length - 1)], "webp")}" srcset="${set_}" sizes="${plain(sizes)}" width="${m.w}" height="${m.h}"${m.real ? ` data-real="${m.real}"` : ""} alt="${m.alt ? esc(m.alt[c.lang]) : ""}"${m.focus ? ` style="object-position:${m.focus}"` : ""} ${o.eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}></picture>`;
}
const film = (c: Ctx, id: string, o: { sound?: boolean; once?: boolean } = {}) => { const m = c.p.media[id]; return `<video data-src="${c.base}/${fileOf(c.p, id)}.mp4" poster="${c.base}/${fileOf(c.p, id)}.webp" width="${m.w}" height="${m.h}"${m.real ? ` data-real="${m.real}"` : ""} muted${o.once ? "" : " loop"} playsinline preload="none"${o.sound ? " data-sound" : ""}></video>`; };

/** dāsa как источник: одно слово, ссылкой на его страницу (В85). */
export const dasa = (l: Lang) => `<a class="dasa" href="${near(l, "/dasa")}" lang="sa-Latn">dāsa</a>`;
const SPEAKER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5H4z" fill="currentColor"/><path class="wave" d="M15.2 9a4.2 4.2 0 0 1 0 6M17.8 6.6a7.6 7.6 0 0 1 0 10.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path class="cross" d="M15.4 9.6l5 5M20.4 9.6l-5 5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;
export const PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="go" d="M8 5.6v12.8c0 .7.8 1.1 1.4.7l9.6-6.4c.5-.3.5-1.1 0-1.4L9.4 4.9C8.8 4.5 8 4.9 8 5.6z" fill="currentColor"/><path class="hold" d="M8 5h2.8v14H8zM13.2 5H16v14h-2.8z" fill="currentColor"/></svg>`;

/** Хронология: один блок на все страницы (каталог docs/dhama/bloki.md). Периоды раскрываются строкой, как вопросы apple.com/apple-music; внутри дата и событие, на iPad и MacBook в две колонки, как таблица характеристик iPhone. */
export interface Dated { when: string; text: string; id?: string }
export interface Period { years: string; name?: string; rows: Dated[] }
const datedRows = (rows: Dated[]): string => `<dl>${rows.map((x) => `<div${x.id ? ` id="${x.id}"` : ""}><dt>${x.when}</dt><dd>${x.text}</dd></div>`).join("")}</dl>`;
export const dates = (periods: Period[], shut = false): string => `<div class="pl-dates">${periods.map((p, i) => `<details${i || shut ? "" : " open"}><summary><span><b>${p.years}</b>${p.name ? `<small>${p.name}</small>` : ""}</span><i class="pl-plus" aria-hidden="true"></i></summary>${datedRows(p.rows)}</details>`).join("")}</div>`;
/** Те же строки без периодов: первые видны, остальные по нажатию. */
export const datesShort = (rows: Dated[], shown: number, all: string): string => `<div class="pl-dates">${datedRows(rows.slice(0, shown))}${rows.length > shown ? `<details class="pl-rest"><summary><span class="pill quiet">${all}</span></summary>${datedRows(rows.slice(shown))}</details>` : ""}</div>`;

/** Числа с подписью: один блок на все страницы. Образец: apple.com/iphone-18-pro, раздел #battery: число 48/48, под ним подпись серым. Короткие числа стоят на iPhone по два в ряд. */
export const nums = (items: { n: string; text: string; url?: string }[]): string => `<ul class="pl-nums${items.every((x) => x.n.length < 7) ? " pair" : ""}">${items.map((x) => `<li class="pl-io">${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">` : ""}<b>${x.n}</b><span>${x.text}</span>${x.url ? "</a>" : ""}</li>`).join("")}</ul>`;

/** Фотографии страницы: сетка квадратов и просмотр. Образец: приложение «Фото» Apple, закон docs/dhama/galereya.md; движение в gallery.client.js. Один блок на все страницы. */
export interface Photo { w: number; h: number; text: string; /** место и дата стоят вверху просмотра, как в «Фото» */ place?: string; date?: string; thumb: string; set: string; low: string; tone?: string; /** шире этого снимок не показывается (В86) */ real?: number; map?: string; rows?: [string, [string, string?][]][] }
const GALLERY = { close: { en: "Close", ru: "Закрыть" }, info: { en: "About the photograph", ru: "О снимке" }, next: { en: "Next photograph", ru: "Следующий снимок" }, prev: { en: "Previous photograph", ru: "Предыдущий снимок" } };
export const gallery = (c: Ctx, title: string, items: Photo[]): string => { const l = c.lang === "ru" ? "ru" : "en"; return `<div class="pl-photos" role="group" aria-label="${esc(title)}" data-ui="${esc(JSON.stringify(Object.fromEntries(Object.entries(GALLERY).map(([k, v]) => [k, v[l]]))))}">${items.map((p, i) => `<button type="button" data-i="${i}" aria-label="${esc([p.text, p.date].filter(Boolean).join(", "))}"${p.tone ? ` style="background-color:${p.tone}"` : ""}><img src="${p.thumb}" width="320" height="320" alt="" loading="lazy" decoding="async"></button>`).join("")}</div><script type="application/json" class="pl-photos-data">${JSON.stringify(items).replace(/</g, "\\u003c")}</script>`; };

export type Block = (c: Ctx, s: Scene) => string;
export const BLOCKS: Record<string, Block> = {
  /** Первый экран: Личность во весь рост кадра, имя рядом, никогда не поверх. */
  hero: (c, s) => `<div class="hero-art">${picture(c, s.media!, "(max-width: 734px) 100vw, (max-width: 1068px) 128vw, 62vw", { eager: true })}</div><div class="hero-words"><h1>${s.title![c.lang].split("\n").map((x) => `<span>${set(x, c.lang)}</span>`).join(" ")}</h1><p class="intro">${w(c, s.text)}</p></div>`,
  /** Стих. Рядом может стоять снимок. */
  verse: (c, s) => {
    const q = verse(c, s.cite!);
    if (!s.media) return `<div class="wrap narrow rise">${q}</div>`;
    const whole = c.p.media[s.media].whole;
    return `<div class="duo${s.side === "left" ? " flip" : ""}${whole ? " whole" : ""}"><div class="duo-art">${picture(c, s.media, "(max-width: 734px) 100vw, max(50vw, 117vh)")}</div><div class="duo-words rise">${q}</div></div>`;
  },
  say: (c, s) => `<div class="wrap narrow rise">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div>`,
  /** Фильм: сцена стоит на месте, кадры сменяют друг друга, слова проходят поверх нижнего края. */
  film: (c, s) => {
    const names = s.film ?? [], uniq = [...new Set(names)];
    return `<div class="stage">${uniq.map((f, i) => picture(c, `${f}-wide`, "100vw", { cls: `shot${i ? "" : " on"}`, tall: `${f}-tall` })).join("")}</div><div class="steps"><div class="step" data-to="0" data-level="0"></div>${(s.steps ?? []).map((x, i) => `<div class="step" data-to="${uniq.indexOf(names[i + 1] ?? names[names.length - 1])}" data-level="${s.levels?.[i + 1] ?? uniq.indexOf(names[i + 1] ?? names[names.length - 1])}"><div class="step-words">${x.cite ? verse(c, x.cite) : `<p class="tale">${w(c, x.text)}</p>`}</div></div>`).join("")}</div>`;
  },
  /** Карта: земля Навадвипы стоит на месте, взгляд переходит от одного места к другому, путь проявляется между ними. */
  map: (c, s) => {
    const ps = s.places ?? [], m = c.p.media[s.map!], X = m.w!, Y = m.h!, a = ps[0].at, b = ps[ps.length - 1].at, line = `M${a[0] * X} ${a[1] * Y}Q${((a[0] + b[0]) / 2 + .02) * X} ${(Math.max(a[1], b[1]) + .035) * Y} ${b[0] * X} ${b[1] * Y}`;
    const eye = (q: [number, number]) => `--mx:${((.5 - q[0]) * 100).toFixed(2)}%`, mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    return `<div class="stage" data-at="0"><div class="land" style="--ar:${(X / Y).toFixed(4)};${eye(mid)}">${picture(c, s.map!, "max(160vw, 210vh)")}<svg viewBox="0 0 ${X} ${Y}" aria-hidden="true"><path d="${line}" pathLength="1"/></svg>${ps.map((q, i) => `<p class="pin" data-pin="${i + 1}" style="left:${q.top[0] * 100}%;top:${q.top[1] * 100}%"><b>${w(c, q.name)}</b></p>`).join("")}</div></div><div class="steps"><div class="step" data-to="0"></div>${ps.map((q, i) => `<div class="step" data-to="${i + 1}"><div class="step-words"><p class="tale">${w(c, q.text)}</p>${q.cite ? verse(c, q.cite) : ""}</div></div>`).join("")}</div>`;
  },
  /** Огонь в сосуде, потом шила: огонь построен нами, шила настоящая и показана целиком. */
  birth: (c, s) => `<div class="stage"><div class="flame">${film(c, s.clip!, { once: true })}</div><div class="born">${picture(c, s.media!, "(max-width: 734px) 92vw, 1000px")}</div></div>`,
  /** Крупные планы. */
  details: (c, s) => `<div class="wrap"><div class="near">${(s.items ?? []).map((x) => `<figure class="card rise">${picture(c, x.media!, `(max-width: 734px) ${filled(c.p.media[x.media!], 92, 0.76)}, ${filled(c.p.media[x.media!], 48, 0.9)}`)}<figcaption>${w(c, x.text)}</figcaption></figure>`).join("")}</div></div>`,
  /** Одна Личность под разными именами. */
  faces: (c, s) => `<div class="wrap narrow"><ul class="faces">${(s.items ?? []).map((x) => `<li class="rise"><span>${w(c, x.text)}</span><b>${w(c, x.title)}</b></li>`).join("")}</ul><div class="rise">${verse(c, s.cite!)}</div></div>`,
  two: (c, s) => `<div class="wrap"><div class="words center rise"><h2>${w(c, s.title)}</h2></div><div class="twin">${(s.items ?? []).map((x) => `<div class="rise"><h3>${w(c, x.title)}</h3><p>${w(c, x.text)}</p></div>`).join("")}</div><div class="narrow rise">${verse(c, s.cite!)}</div></div>`,
  pairverse: (c, s) => `<div class="wrap"><div class="twin quotes">${(s.cites ?? []).map((k) => `<div class="rise">${verse(c, k)}</div>`).join("")}</div></div>`,
  photo: (c, s) => {
    const m = c.p.media[s.media!];
    return `<div class="pair-row${s.flip ? " flip" : ""}${m.small ? " small" : ""}${m.whole ? " whole" : ""}"><figure class="card">${picture(c, s.media!, m.small ? "(max-width: 734px) 80vw, 380px" : "(max-width: 734px) 88vw, 46vw")}</figure><div class="words rise">${date(c, s)}<h2>${w(c, s.title)}</h2><p>${w(c, s.text)}</p></div></div>`;
  },
  /** Ночь: время во весь экран, подлинная запись голоса, строки одна за другой. */
  night: (c, s) => {
    const a = c.p.media[s.sound as string], peaks = a.peaks ?? [], lo = Math.min(...peaks), n = peaks.length;
    const bars = peaks.map((v, i) => { const h = 6 + 44 * ((v - lo) / (1 - lo)) ** 2.2; return `<rect x="${(i * 5).toFixed(0)}" y="${(28 - h / 2).toFixed(1)}" width="2.6" height="${h.toFixed(1)}" rx="1.3"/>`; }).join("");
    const wave = (cls: string) => `<svg class="${cls}" viewBox="0 0 ${n * 5 - 2} 56" preserveAspectRatio="none" aria-hidden="true">${bars}</svg>`;
    return `<div class="wrap night"><p class="date rise">${w(c, s.date)}</p><p class="clock" aria-label="${s.clock}">${s.clock}</p><p class="lead rise">${w(c, s.text)}</p><div class="voice" data-audio="${c.base}/${s.sound}.m4a" data-seconds="${a.seconds ?? 0}"><button type="button" class="voice-play" aria-label="${w(c, s.play)}">${PLAY}</button><div class="voice-wave">${wave("under")}${wave("over")}</div><span class="voice-name">${w(c, s.play)}</span></div><div class="lines">${(s.lines ?? []).map((l) => `<p class="line rise">${l.sung ? (l.deva && c.lang === "hi" ? `<i lang="bn">${esc(l.deva)}</i>` : sung(c, l.sung, "i")) : ""}${set(l[c.lang] ?? "", c.lang)}</p>`).join("")}</div></div>`;
  },
  vision: (c, s) => `<div class="vision-art${c.p.media[s.media!].small ? " soft" : ""}">${picture(c, s.media!, `(max-width: 734px) max(${filled(c.p.media[s.media!], 100, 0.82)}, 138vh), max(100vw, 130vh)`)}</div><div class="wrap narrow vision-words rise">${date(c, s)}${s.title ? `<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p>` : `<p class="tale">${w(c, s.text)}</p>`}${s.quote ? `<p class="cry">${set(cited(s.quote[c.lang], c.lang), c.lang)}</p>` : ""}</div>`,
  clip: (c, s) => `<div class="wrap clip${s.tall ? " tall" : ""}${s.sound ? " heard" : ""}"><div class="words rise"><h2>${w(c, s.title)}</h2><p>${w(c, s.text)}</p></div><figure class="card reel"${sharp(c.p.media[s.clip!]) ? ` style="${sharp(c.p.media[s.clip!])}"` : ""}>${film(c, s.clip!, { sound: !!s.sound })}${s.sound ? `<button type="button" class="hear" aria-pressed="false">${SPEAKER}<span>${c.ui("sound")}</span></button>` : ""}<figcaption>${w(c, s.note)}</figcaption></figure></div>`,
  /** Тогда и сегодня: край ведут пальцем в сторону, вниз страница листается как обычно. */
  pair: (c, s) => `<div class="wrap"><div class="words center rise"><h2>${w(c, s.title)}</h2><p>${w(c, s.text)}</p></div><div class="then" style="${sharp([c.p.media[s.after!], c.p.media[s.before!]].sort((a, b) => (a.real ?? 9999) - (b.real ?? 9999))[0])}"><div class="then-frame" style="--x:50%">${picture(c, s.after!, "(max-width: 734px) 92vw, 980px", { cls: "after" })}${picture(c, s.before!, "(max-width: 734px) 92vw, 980px", { cls: "before" })}<i class="edge" aria-hidden="true"></i><input type="range" min="0" max="100" value="50" aria-label="${w(c, s.labels?.[0])} / ${w(c, s.labels?.[1])}"></div><div class="then-names"><span>${w(c, s.labels?.[0])}</span><span>${w(c, s.labels?.[1])}</span></div></div></div>`,
  word: (c, s) => `<div class="wrap narrow rise"><p class="${s.quiet ? "tale" : "big"}">${s.block === "word" && s.who && !s.quiet ? set(cited(s.text![c.lang], c.lang), c.lang) : w(c, s.text)}</p>${s.who ? `<p class="who">${w(c, s.who)}</p>` : ""}${s.dasa ? `<p class="who">${dasa(c.lang)}</p>` : ""}</div>`,
  close: (c, s) => `<div class="vision-art close-art">${picture(c, s.media!, "100vw")}</div><div class="wrap narrow rise">${verse(c, s.cite!)}</div>`,
  episodes: (c, s) => `<div class="wrap"><h2 class="rise">${w(c, s.title)}</h2></div><div class="row" tabindex="0" role="region" aria-label="${w(c, s.title)}"><ol>${c.p.series.map((e) => `<li><a href="https://www.instagram.com/reel/${e.code}/" target="_blank" rel="noopener noreferrer" data-film="/media/chronicle/ig-${e.code}.mp4">${picture(c, e.media, `(max-width: 1068px) ${filled(c.p.media[e.media], 214, 0.75, "px")}, ${filled(c.p.media[e.media], 260, 0.75, "px")}`)}<span class="n">${e.n}</span><span class="t">${w(c, e.title)}</span></a></li>`).join("")}</ol></div>`,
  /** Все произведения одного ачарьи: книги, бхаджаны, статьи и речи, с поиском. Список ведёт библиотека (library/acharya/works.json), здесь только own.by: bvt, bst, jdb, gkdb. Есть страница чтения: строка ведёт на неё; нет: сведения стоят здесь же. */
  works: (c, s) => {
    const l = c.lang, mine = (shelf.works as Work[]).filter((x) => x.by === s.own?.by), part = (k: string[]) => mine.filter((x) => k.includes(x.kind));
    const plainly = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const row = (x: Work) => {
      const more = [x.kind === "song" ? "" : x.year, x.kind === "song" ? "" : aboutOf(x, l)].filter(Boolean).map((v) => set(v!, l)).join(" · "), full = x.open ? `<em>${set(c.ui("wk-full"), l)}</em>` : "", body = `<b${l !== "en" && l !== "ru" && latin(x) ? ' lang="en"' : ""}>${set(titleOf(x, l), l)}</b>${more || full ? `<small>${full}${full && more ? " · " : ""}${more}</small>` : ""}`;
      return `<li data-q="${esc(plainly(`${x.title.en} ${l === "hi" || l === "bn" ? titleOf(x, l) : x.title.ru}`))}">${x.href ? `<a href="${esc(near(l, x.href))}">${body}</a>` : `<div>${body}</div>`}</li>`;
    };
    const group = (xs: Work[], t?: string) => (xs.length ? `<section class="wk-group">${t ? `<h3>${t}<i>${xs.length}</i></h3>` : ""}<ol>${xs.map(row).join("")}</ol></section>` : "");
    /* песни и статьи стоят под именем своего сборника или журнала; имя даёт запись самого сборника */
    const named = (id: string) => { const x = mine.find((y) => y.id === id); return x ? titleOf(x, l) : ""; }, bySet = (xs: Work[]) => [...new Set(xs.map((x) => x.in ?? ""))].map((k) => group(xs.filter((x) => (x.in ?? "") === k).sort((a, b) => (a.ord ?? 0) - (b.ord ?? 0)), k ? set(named(k), l) : undefined)).join("");
    const books: [string[], string][] = [[["book", "poem", "songs"], "wk-own"], [["commentary"], "wk-notes"], [["edition"], "wk-editions"], [["journal", "almanac"], "wk-journals"]], texts = ["speech", "letter", "saying", "article"];
    const tabs = ([["books", part(books.flatMap((x) => x[0])).length, books.map(([k, t]) => group(part(k), set(c.ui(t), l))).join("")], ["songs", part(["song"]).length, bySet(part(["song"]))], ["texts", part(texts).length, bySet(part(texts).sort((a, b) => Number(!!a.in) - Number(!!b.in)))]] as [string, number, string][]).filter((x) => x[1]);
    return `<div class="wrap works" data-all="${esc(c.ui("wk-all"))}"><div class="wk-head rise"><h2 class="head">${w(c, s.title)}</h2>${s.cite ? verse(c, s.cite) : ""}</div><div class="wk-bar"><label class="wk-find"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12.8 12.8L17 17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><input type="search" placeholder="${esc(c.ui("wk-find"))}" aria-label="${esc(c.ui("wk-find"))}" autocomplete="off" enterkeyhint="search"></label>${tabs.length > 1 ? `<div class="wk-tabs">${tabs.map((x, i) => `<button type="button" aria-pressed="${!i}" data-tab="${x[0]}">${c.ui(`wk-${x[0]}`)} <i>${x[1]}</i></button>`).join("")}</div>` : ""}</div>${tabs.map((x) => `<div class="wk-part" data-part="${x[0]}"><h3 class="wk-name">${c.ui(`wk-${x[0]}`)}</h3>${x[2]}</div>`).join("")}<p class="wk-none" hidden>${c.ui("wk-none")}</p></div>`;
  },
};
