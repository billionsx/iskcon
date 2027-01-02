/**
 * Блоки раздела о Храме Ведического Планетария. Собраны из общих частей (parts.ts, kit.ts), своего вида у них нет; счёт дней и собрания с поиском: tovp.client.js, слова: ../content/tovp/.
 * Снимки подлинные; осмотр храма (pl-tv-look) ждёт объёмную модель: она встаёт в .pl-look-model и берёт те же части (data-part).
 * Строка источника у сведений о стройке ведёт прямо на страницу источника, у цитат к стиху, книге или в окно об издании.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Lang, Words } from "../heads";
import { dates, esc, gallery, nums, picture, quoted, set, sourced, w, type Block, type Ctx, type Scene } from "../kit";
import { bars, cards, lines, look, part, reel, shot, small, top, words } from "./parts";
import { near } from "../../langs";
import photosData from "../content/tovp/photos.json";

const own = <T,>(s: Scene, k: string) => s.own?.[k] as T;
/** Длинное имя в узкой карточке переносится по словам. */
const loose = (x: string) => x.replace(/(\p{L}{3,})\u00a0/gu, "$1 ");
/** Подпись источника: одно короткое имя в одну строку. Полное название, место, день, издание и ссылка стоят в окне; окна блока копятся здесь и ложатся за ним. */
let sheets: string[] = [], scene = "";
const host = (u: string) => new URL(u).hostname.replace(/^www\./, "");
const brief = (c: Ctx, name: string, title: string, more: string, about = "", url = ""): string => {
  const id = `src-tv-${scene}-${sheets.length}`, row = (x: string) => x && `<p class="pl-ept">${set(x, c.lang)}</p>`;
  sheets.push(`<dialog class="pl-sheet" id="${id}" aria-label="${esc(title)}"><form method="dialog"><button class="pl-x" aria-label="${ui(c, "close")}"></button></form><p class="pl-kick">${ui(c, "source")}</p><h3>${set(title, c.lang).replace(/\u2011/g, "-")}</h3>${row(more.replace(/^\p{Ll}/u, (x) => x.toUpperCase()))}${row(about)}${url ? `<p class="pl-ref"><a class="pl-src-go" href="${esc(url.startsWith("/") ? near(c.lang, url) : url)}"${url.startsWith("/") ? "" : ' target="_blank" rel="noopener"'}>${url.startsWith("/") ? ui(c, "shelf") : host(url)}</a></p>` : ""}</dialog>`);
  return `<a class="pl-src-go pl-place" href="#${id}" data-place="${id}" aria-haspopup="dialog">${set(name, c.lang)}</a>`;
};
/** Источник сведений о стройке: имя, остальное в окне. */
const from = (c: Ctx, v: Words, url: string) => { const [name, ...rest] = v[c.lang].split(" · "); return `<p class="pl-ref">${brief(c, name, name, rest.join(" · "), "", url)}</p>`; };
/** Источник цитаты. Писание стоит целиком и ведёт к стиху; у остального на странице только имя. */
const SHASTRA = /^(Śrī Navadvīpa-dhāma-māhātmya|Śrī Caitanya-caritāmṛta|Śrīmad-Bhāgavatam)$/;
const cite = (c: Ctx, k: string, href?: string): string => {
  const s = c.p.sources[k] as (typeof c.p.sources)[string] & { short?: Words; about?: Words; url?: string }, [name, ...rest] = s.ref[c.lang].split("\n");
  if (!SHASTRA.test(s.ref.en.split("\n")[0])) return brief(c, s.short?.[c.lang] ?? name, name, rest.join(" · "), s.about?.[c.lang] ?? "", href ?? s.url);
  const inner = `<span>${set(name, c.lang)}</span><i>${rest.join(" · ").split(" · ").map((x) => `<span>${set(x, c.lang)}</span>`).join("")}</i>`;
  return href ? `<a class="pl-src-go" href="${esc(near(c.lang, href))}">${inner}</a>` : sourced(c, k, inner);
};
const book = (c: Ctx, k: string, href?: string) => `<footer class="by"><cite>${cite(c, k, href)}</cite></footer>`;
/** Слова с подписью: крупно и в строке. */
const big = (c: Ctx, k: string) => `<blockquote class="pl-pull pl-io"><p>${quoted(c, k)}</p>${book(c, k)}</blockquote>`;
const said = (c: Ctx, k: string, href?: string) => `<blockquote class="verse"><p>${quoted(c, k)}</p>${book(c, k, href)}</blockquote>`;

interface Part { id: string; name: Words; text: Words; ref: Words; url: string; media: string }
interface Shot { id: string; w: number; h: number; tone: string; date: string; ru: string; en: string; author: string; license: string; licenseUrl: string; page: string }
const SHOTS = photosData as Shot[];

/** Вся хронология: файл на язык, приходит, когда человек её открыл. Строка: [дата, конец, текст, источник, адрес]. */
let fullPath: Partial<Record<Lang, string>> = {}, fullCount = 0, wordsPath: Partial<Record<Lang, string>> = {}, wordsCount = 0, archivePath: Partial<Record<Lang, string>> = {}, archiveCount: number[] = [];
/** Летопись и все слова приходят отдельными файлами, когда их открывают. */
export function files(root: string): [string, string][] {
  const read = <T,>(n: string): T[] => { const f = join(root, `content/tovp/${n}.json`); return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) as T[] : []; };
  const put = (n: string, l: Lang, rows: unknown[]): [string, string] => { const s = JSON.stringify(rows); return [`assets/tovp-${n}-${l}-${createHash("sha256").update(s).digest("hex").slice(0, 10)}.json`, s]; };
  const all = read<{ d: string; to?: string; ru: string; en: string; src: string; url: string }>("chronicle"), said = read<{ who: number; d: string; ru: string; en: string; q: { ru: string; en: string }[]; url: string; s?: Words }>("words"), out: [string, string][] = [];
  const kept = read<{ k: number; d: string; ru: string; en: string; url: string }>("archive");
  fullPath = {}; wordsPath = {}; archivePath = {}; archiveCount = [0, 1, 2, 3, 4, 5].map((k) => kept.filter((x) => x.k === k).length); fullCount = all.length; wordsCount = said.length;
  for (const l of ["en", "ru"] as const) {
    if (all.length) { const x = put("chronicle", l, all.map((e) => [e.d, e.to ?? "", e[l], e.src, e.url])); fullPath[l] = "/" + x[0]; out.push(x); }
    if (said.length) { const x = put("words", l, said.map((e) => [e.who, e.d, e[l], e.q.map((v) => v[l]), e.url.startsWith("/") ? near(l, e.url) : e.url, SHASTRA.test(e.en.split(" · ")[0]) ? "" : e.s?.[l] ?? e[l].split(" · ")[0]])); wordsPath[l] = "/" + x[0]; out.push(x); }
    if (kept.length) { const x = put("archive", l, kept.map((e) => [e.k, e.d, e[l], e.url.startsWith("/") ? near(l, e.url) : e.url])); archivePath[l] = "/" + x[0]; out.push(x); }
  }
  return out;
}
/** Длинное собрание внутри страницы: кнопка с числом, поиск, выбор и список. Строит tovp.client.js. */
const whole = (c: Ctx, kind: string, src: string | undefined, n: number, o: { all: Words; find: Words; none: Words; by?: Words[] }, label: string, kinds?: number[]) => src ? `<div class="pl-whole" data-kind="${kind}" data-src="${src}" data-none="${esc(o.none[c.lang])}"${o.by ? ` data-by="${esc(JSON.stringify(o.by.map((x) => x[c.lang])))}"` : ""}>${kinds ? `<ul class="pl-nums pair">${kinds.map((x, i) => `<li><button type="button" class="pl-whole-go" data-k="${i}"><b>${x}</b><span>${loose(w(c, o.by![i]))}</span></button></li>`).join("")}</ul>` : `<p class="pl-on"><button type="button" class="pill quiet pl-whole-go">${w(c, o.all)} · ${n}</button></p>`}<div class="pl-whole-in" hidden><label class="lf-ask"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12.8 12.8L17 17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><input type="search" placeholder="${w(c, o.find)}" aria-label="${w(c, o.find)}" autocomplete="off" enterkeyhint="search"></label><div class="pl-chips" role="group" aria-label="${label}"></div><dl class="pl-facts" aria-live="polite"></dl></div>${kind === "words" ? `<dialog class="pl-sheet" id="src-tv-said" data-shelf="${ui(c, "shelf")}"><form method="dialog"><button class="pl-x" aria-label="${ui(c, "close")}"></button></form><p class="pl-kick">${ui(c, "source")}</p><h3></h3><p class="pl-ept"></p><p class="pl-ref"><a class="pl-src-go" href="#"></a></p></dialog>` : ""}</div>` : "";

const UI = {
  what: { en: "Collection", ru: "Собрание" }, who: { en: "Whose words", ru: "Чьи слова" },
  close: { en: "Close", ru: "Закрыть" }, info: { en: "About the photograph", ru: "О снимке" }, next: { en: "Next", ru: "Следующий" }, prev: { en: "Previous", ru: "Предыдущий" },
  author: { en: "Photograph", ru: "Снимок" }, rights: { en: "Rights", ru: "Права" }, source: { en: "Source", ru: "Источник" }, shelf: { en: "Open in the library", ru: "Открыть в библиотеке" }, date: { en: "Date", ru: "Дата" }, place: { en: "Place", ru: "Место" }, google: { en: "Google Maps", ru: "Google Карты" }, apple: { en: "Apple Maps", ru: "Apple Карты" }, year: { en: "Year", ru: "Год" }, day: { en: "day|days", ru: "день|дня|дней" }, level: { en: "Level", ru: "Уровень" },
} as const;
const ui = (c: Ctx, k: keyof typeof UI) => UI[k][c.lang === "ru" ? "ru" : "en"];

const raw: Record<string, Block> = {
  /** Осмотр: часть храма выбрана, кадр подходит к ней. */
  "pl-tv-look": (c, s) => `<div class="wrap pl-part">${top(w(c, s.chapter), w(c, s.title))}</div>${look(picture(c, s.media!, "(max-width: 734px) 380vw, (max-width: 1068px) 200vw, 100vw"), own<Part[]>(s, "parts").map((p) => ({ id: p.id, img: picture(c, p.media, "760px"), name: w(c, p.name), text: `<p>${w(c, p.text)}</p>${from(c, p.ref, p.url)}` })), esc(s.title![c.lang]))}`,

  /** Предсказание: стихи подряд, последний светлее. Ниже слова Джаяпатаки Свами Махараджа о предсказанном храме. */
  "pl-tv-word": (c, s) => {
    const o = s.own as { verses: Words[]; bn: string; iast: string; href: string; said: Words; saidText: Words; when: Words[] }, [L, R] = c.lang === "ru" ? ["«", "»."] : ["“", ".”"];
    return part(c, s, { body: `<blockquote class="pl-pull long pl-io">${o.verses.map((v, i) => `<p>${i ? "" : L}${w(c, v)}</p>`).join("")}<p><em>${set(c.p.sources[s.cite!].key![c.lang].replace(/\.$/, ""), c.lang)}${R}</em></p><footer class="by"><cite>${w(c, c.p.sources[s.cite!].by)}</cite><i>${cite(c, s.cite!, o.href)}</i></footer></blockquote>${small(`<span lang="bn">${esc(o.bn)}</span><br><span lang="bn-Latn">${esc(o.iast.replace(/\n/g, " "))}</span>`)}` })
      + `<div class="wrap pl-part">${top("", w(c, o.said), w(c, o.saidText))}${cards((s.cites ?? []).map((k, i) => ({ label: w(c, o.when[i]), text: said(c, k) })))}</div>`;
  },

  /** Желания ачарьев: портрет, рядом год, что произошло и подлинные слова. */
  "pl-tv-will": (c, s) => `<div class="wrap pl-part">${top(w(c, s.chapter), w(c, s.title))}</div>${own<{ photo: { src: string; w: number; h: number }; href: string; cap: Words; rows: { year: string; text: Words; cite: string; href?: string }[] }[]>(s, "who").map((a) => part(c, s, { title: " ", kick: { en: " ", ru: " " } as Words,
    art: `<figure class="pl-io" style="--w:${a.photo.w}px"><a href="${esc(near(c.lang, a.href))}"><img src="/media/persona/${a.photo.src}-640.webp" srcset="/media/persona/${a.photo.src}-640.webp 640w, /media/persona/${a.photo.src}-${a.photo.w}.webp ${a.photo.w}w" sizes="(max-width: 734px) 100vw, 46vw" width="${a.photo.w}" height="${a.photo.h}" alt="${esc(a.cap[c.lang])}" loading="lazy" decoding="async"></a><figcaption>${w(c, a.cap)}</figcaption></figure>`,
    body: lines(a.rows.map((r) => ({ label: r.year, text: `<p>${w(c, r.text)}</p>${said(c, r.cite, r.href)}` }))) })).join("")}`,

  /** Макет и основание: три подлинных снимка, рассказ и слова того дня. */
  "pl-tv-stone": (c, s) => {
    const [a, ...two] = s.pics!, cap = own<Words[]>(s, "caps");
    return part(c, s, { shots: [{ id: a, cap: w(c, cap[0]) }], lead: w(c, own<Words>(s, "text")), body: `<div class="pl-shot two">${two.map((id, i) => shot(c, { id, cap: w(c, cap[i + 1]) }, false, 2)).join("")}</div>${big(c, s.cite!)}` });
  },

  "pl-tv-name": (c, s) => part(c, s, { body: big(c, s.cite!) }),

  /** Слова Шрилы Прабхупады по дням, последние слова стоят отдельно, за ними всё собрание. */
  "pl-tv-say": (c, s) => `<div class="wrap pl-part">${top("", w(c, s.title))}</div>${words((s.cites ?? []).map((k) => ({ label: set(c.p.sources[k].ref[c.lang].split(" · ").pop()!, c.lang), text: `<p>${quoted(c, k)}</p><p class="pl-ref">${cite(c, k)}</p>` })), esc(s.title![c.lang]))}<div class="wrap pl-part"><div class="pl-rest-of">${small(w(c, own<Words>(s, "last")))}${big(c, s.cite!)}${whole(c, "words", wordsPath[c.lang], wordsCount, own(s, "whole"), ui(c, "who"))}</div></div>`,

  /** Уровни модели вселенной, снизу вверх. */
  "pl-tv-cosmos": (c, s) => part(c, s, { body: `${lines(own<{ name: Words; text?: Words }[]>(s, "levels").map((l, i) => ({ label: String(i + 1), text: `<p><b>${loose(w(c, l.name))}</b></p>${l.text ? `<p>${w(c, l.text)}</p>` : ""}` })))}${big(c, s.cite!)}${small(w(c, own<Words>(s, "now")))}${from(c, own<Words>(s, "nowRef"), own<string>(s, "nowUrl"))}` }),

  /** Божества: три места под куполом так, как они встанут, и восточное крыло. */
  "pl-tv-deities": (c, s) => {
    const o = s.own as Record<string, Words> & { three: { side: Words; name: Words; text: Words }[]; sizeUrl: string; wingUrl: string };
    return part(c, s, { shots: [], body: `${cards(o.three.map((x) => ({ label: w(c, x.side), text: `<b>${loose(w(c, x.name))}</b><p>${w(c, x.text)}</p>` })))}${small(w(c, o.size))}${from(c, o.sizeRef, o.sizeUrl as unknown as string)}` })
      + part(c, s, { kick: { en: " ", ru: " " } as Words, title: w(c, o.wing), lead: w(c, o.wingText), shots: [], body: from(c, o.wingRef, o.wingUrl as unknown as string) });
  },

  /** Размеры: высоты в одном масштабе и шесть чисел. */
  "pl-tv-scale": (c, s) => {
    const o = s.own as { bars: { name: Words; m: number; own?: boolean }[]; unit: Words; ref: Words; url: string; tiles: { n: Words; text: Words; url: string }[] }, most = Math.max(...o.bars.map((b) => b.m));
    return part(c, s, { body: `${bars(o.bars.map((b) => ({ name: loose(w(c, b.name)), n: `${b.m}\u00a0${w(c, o.unit)}`, share: b.m / most, own: b.own })))}${from(c, o.ref, o.url)}${nums(o.tiles.map((t) => ({ n: w(c, t.n), text: w(c, t.text), url: t.url })))}` });
  },

  /** Годы стройки: кадр за кадром. */
  "pl-tv-film": (c, s) => {
    const o = s.own as { focus: number[]; steps: { year: string; text: Words; date: Words }[] };
    return `<div class="wrap pl-part">${top(w(c, s.chapter), w(c, s.title))}</div>${reel(s.pics!.map((m, i) => ({ img: picture(c, m, "(max-width: 734px) 230vw, (max-width: 1068px) 130vw, 1100px").replace("<img ", `<img style="object-position:${o.focus[i]}% 50%" `), title: o.steps[i].year, text: w(c, o.steps[i].text), note: w(c, o.steps[i].date) })), esc(s.title![c.lang]))}`;
  },

  /** Хронология: вехи по эпохам; вся летопись с годами и поиском приходит по нажатию. */
  "pl-tv-eras": (c, s) => {
    const o = s.own as { eras: { years: string; name: Words; rows: { date: Words; text: Words; url: string }[] }[]; all: Words; find: Words; none: Words };
    return part(c, s, { body: `${dates(o.eras.map((e) => ({ years: e.years, name: w(c, e.name), rows: e.rows.map((r) => ({ when: `<a class="pl-src-go" href="${esc(r.url)}" target="_blank" rel="noopener">${w(c, r.date)}</a>`, text: w(c, r.text) })) })))}${whole(c, "years", fullPath[c.lang], fullCount, o, ui(c, "year"))}` });
  },

  /** Архив: шесть собраний с числом; нажатие открывает список этого собрания, строка ведёт туда, где запись хранится. */
  "pl-tv-archive": (c, s) => part(c, s, { body: whole(c, "archive", archivePath[c.lang], 0, own(s, "whole"), ui(c, "what"), archiveCount) }),

  /** Открытие: день и сколько осталось. */
  "pl-tv-open": (c, s) => {
    const o = s.own as { left: Words; day: string; ref: Words; url: string };
    return part(c, s, { body: `${from(c, o.ref, o.url)}<ul class="pl-nums one" data-until="${o.day}" data-words="${ui(c, "day")}" hidden><li><b></b><span data-rest="${esc(o.left[c.lang])}"></span></li></ul>` });
  },

  /** Место: закат с колоннады храма, дорога, часы для посетителей, карты. */
  "pl-tv-place": (c, s) => {
    const o = s.own as Record<string, Words> & { wayUrl: string; google: string; apple: string; ways: { name: Words; text: Words; url?: string }[] }, go = (u: unknown, n: string) => `<a class="pill quiet" href="${esc(u as string)}" target="_blank" rel="noopener">${n}</a>`;
    return part(c, s, { shots: [{ id: s.media!, cap: w(c, o.cap), crop: "4 / 5", at: "50% 62%" }], body: `${lines((o.ways as unknown as { name: Words; text: Words; url?: string }[]).map((x) => ({ label: w(c, x.name), text: x.url ? `<a class="pl-src-go" href="${esc(x.url)}" target="_blank" rel="noopener">${w(c, x.text)}</a>` : w(c, x.text) })))}${from(c, o.wayRef, o.wayUrl as unknown as string)}<p class="pl-on">${go(o.google, ui(c, "google"))} ${go(o.apple, ui(c, "apple"))}</p>` });
  },

  "pl-tv-people": (c, s) => part(c, s, { body: `${lines(own<{ name: Words; text: Words }[]>(s, "rows").map((r) => ({ label: loose(w(c, r.name)), text: w(c, r.text) })))}${from(c, own<Words>(s, "ref"), own<string>(s, "url"))}` }),

  /** Фотографии: сетка без подписей, просмотр вырастает из снимка (docs/dhama/galereya.md). */
  "pl-tv-photos": (c, s) => {
    const l = c.lang === "ru" ? "ru" : "en", when = (d: string) => (d ? new Intl.DateTimeFormat(l === "ru" ? "ru" : "en-GB", { timeZone: "UTC", year: "numeric", ...(d.length > 4 ? { month: "long" } : {}), ...(d.length > 7 ? { day: "numeric" } : {}) }).format(new Date(d.length > 7 ? d : d.length > 4 ? `${d}-01` : `${d}-01-01`)).replace(/\s?г\.$/, "") : "");
    return `<div class="wrap pl-part">${top(w(c, s.chapter), w(c, s.title))}</div>${gallery(c, s.title![c.lang], SHOTS.map((p) => ({ w: p.w, h: p.h, text: p[l], date: when(p.date), tone: p.tone, thumb: `${c.base}/${p.id}-sq.webp`, low: `${c.base}/${p.id}-640.webp`, set: [...new Set([640, 1440, p.w])].filter((x) => x <= p.w).map((x) => `${c.base}/${p.id}-${x}.webp ${x}w`).join(", "), rows: ([[ui(c, "author"), [[p.author]]], [ui(c, "rights"), [[p.license, p.licenseUrl]]], [ui(c, "source"), [[new URL(p.page).hostname.replace(/^www\./, ""), p.page]]]] as [string, [string, string?][]][]).filter((r) => r[1][0][0]) })))}`;
  },
};
/** Окна источников блока ложатся сразу за ним. */
export const blocks: Record<string, Block> = Object.fromEntries(Object.entries(raw).map(([k, f]) => [k, (c: Ctx, s: Scene) => { sheets = []; scene = s.id ?? k.slice(6); const html = f(c, s); return html + sheets.join(""); }]));
