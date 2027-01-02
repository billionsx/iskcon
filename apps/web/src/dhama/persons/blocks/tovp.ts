/**
 * Блоки раздела о Храме Ведического Планетария. Вид: tovp.css, движение: tovp.client.js, слова: ../content/tovp/.
 * Снимки подлинные; место осмотра храма (pl-tv-look) ждёт объёмную модель: она встаёт в .tv-model и берёт те же части (data-part).
 * Строка источника у сведений о стройке ведёт прямо на страницу источника, у цитат к стиху, книге или в окно об издании.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Lang, Words } from "../heads";
import { gallery, nums, dates, esc, picture, quoted, set, sourced, w, type Block, type Ctx, type Scene } from "../kit";
import { near } from "../../langs";
import photosData from "../content/tovp/photos.json";

const own = <T,>(s: Scene, k: string) => s.own?.[k] as T;
/** Длинное имя в узкой карточке переносится по словам. */
const loose = (x: string) => x.replace(/(\p{L}{3,})\u00a0/gu, "$1 ");
const head = (c: Ctx, s: Scene) => `<div class="pl-head rise">${s.chapter ? `<p class="pl-kick">${w(c, s.chapter)}</p>` : ""}<h2>${w(c, s.title)}</h2>${s.text ? `<p class="pl-lead">${w(c, s.text)}</p>` : ""}</div>`;
const spans = (c: Ctx, v: Words) => v[c.lang].split(" · ").map((x) => `<span>${set(x, c.lang)}</span>`).join("");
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
  const inner = `<cite>${set(name, c.lang)}</cite><i>${rest.join(" · ").split(" · ").map((x) => `<span>${set(x, c.lang)}</span>`).join("")}</i>`;
  return href ? `<a class="pl-src-go" href="${esc(near(c.lang, href))}">${inner}</a>` : sourced(c, k, inner);
};
const book = (c: Ctx, k: string, href?: string) => `<footer class="tv-by">${cite(c, k, href)}</footer>`;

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
const whole = (c: Ctx, kind: string, src: string | undefined, n: number, o: { all: Words; find: Words; none: Words; by?: Words[] }, label: string, kinds?: number[]) => src ? `<div class="tv-full" data-kind="${kind}" data-src="${src}" data-none="${esc(o.none[c.lang])}"${o.by ? ` data-by="${esc(JSON.stringify(o.by.map((x) => x[c.lang])))}"` : ""}>${kinds ? `<div class="tv-kinds">${kinds.map((x, i) => `<button type="button" class="tv-open" data-k="${i}"><b>${x}</b><span>${loose(w(c, o.by![i]))}</span></button>`).join("")}</div>` : `<button type="button" class="pill quiet tv-open">${w(c, o.all)} · ${n}</button>`}<div class="tv-full-in" hidden><label class="wk-find"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12.8 12.8L17 17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><input type="search" placeholder="${w(c, o.find)}" aria-label="${w(c, o.find)}" autocomplete="off" enterkeyhint="search"></label><div class="tv-chips" role="group" aria-label="${label}"></div><ol class="tv-list" aria-live="polite"></ol></div>${kind === "words" ? `<dialog class="pl-sheet" id="src-tv-said" data-shelf="${ui(c, "shelf")}"><form method="dialog"><button class="pl-x" aria-label="${ui(c, "close")}"></button></form><p class="pl-kick">${ui(c, "source")}</p><h3></h3><p class="pl-ept"></p><p class="pl-ref"><a class="pl-src-go" href="#"></a></p></dialog>` : ""}</div>` : "";

const UI = {
  what: { en: "Collection", ru: "Собрание" }, who: { en: "Whose words", ru: "Чьи слова" },
  close: { en: "Close", ru: "Закрыть" }, info: { en: "About the photograph", ru: "О снимке" }, next: { en: "Next", ru: "Следующий" }, prev: { en: "Previous", ru: "Предыдущий" },
  author: { en: "Photograph", ru: "Снимок" }, rights: { en: "Rights", ru: "Права" }, source: { en: "Source", ru: "Источник" }, shelf: { en: "Open in the library", ru: "Открыть в библиотеке" }, date: { en: "Date", ru: "Дата" }, place: { en: "Place", ru: "Место" }, maps: { en: "Open in maps", ru: "Открыть на карте" }, google: { en: "Google Maps", ru: "Google Карты" }, apple: { en: "Apple Maps", ru: "Apple Карты" }, year: { en: "Year", ru: "Год" }, day: { en: "day|days", ru: "день|дня|дней" }, level: { en: "Level", ru: "Уровень" },
} as const;
const ui = (c: Ctx, k: keyof typeof UI) => UI[k][c.lang === "ru" ? "ru" : "en"];

const raw: Record<string, Block> = {
  /** Первый экран: купол во весь кадр, имя под ним, рядом вход к осмотру храма. */
  "pl-tv-hero": (c, s) => `<div class="tv-hero"><figure class="tv-hero-pic">${picture(c, s.media!, "(max-width: 734px) 100vw, 62vw", { eager: true })}</figure><div class="tv-hero-in"><p class="pl-kick">${w(c, s.chapter)}</p><h1>${s.title![c.lang].split("\n").map((x) => `<span>${set(x, c.lang).replace(/\u00a0/g, " ")}</span>`).join(" ")}</h1><p class="pl-hero-line tv-hero-line">${w(c, s.text)}</p><p class="tv-go"><a class="pill" href="${own<string>(s, "to")}">${w(c, own<Words>(s, "go"))}</a></p></div></div>`,

  /** Осмотр: часть храма выбрана в списке, кадр подходит к ней. */
  "pl-tv-look": (c, s) => {
    const parts = own<Part[]>(s, "parts");
    return `<div class="wrap">${head(c, s)}<div class="tv-look" data-at=""><div class="tv-stage"><div class="tv-model" hidden></div>${picture(c, s.media!, "(max-width: 734px) 230vw, (max-width: 1068px) 140vw, 1480px", { cls: "tv-shot on" })}${parts.map((p) => `<div class="tv-shot" data-part="${p.id}">${picture(c, p.media, "(max-width: 734px) 120vw, 980px")}</div>`).join("")}</div><div class="tv-parts">${parts.map((p) => `<details name="tv-part" data-part="${p.id}"><summary><i class="pl-plus" aria-hidden="true"></i><b>${w(c, p.name)}</b></summary><div><p>${w(c, p.text)}</p>${from(c, p.ref, p.url)}</div></details>`).join("")}</div></div></div>`;
  },

  /** Предсказание: стих за стихом загорается под пальцем, последний стоит один. */
  "pl-tv-word": (c, s) => {
    const o = s.own as { verses: Words[]; bn: string; iast: string; href: string; said: Words; saidText?: Words; when: Words[] };
    const [L, R] = c.lang === "ru" ? ["«", "»."] : ["“", ".”"];
    return `<div class="tv-mist">${picture(c, s.media!, "(max-width: 734px) 200vw, 1440px")}</div><div class="wrap tv-word">${head(c, s)}<blockquote class="tv-verses">${o.verses.map((v, i) => `<p>${i ? "" : L}${w(c, v)}</p>`).join("")}<p class="tv-last">${set(c.p.sources[s.cite!].key![c.lang].replace(/\.$/, ""), c.lang)}${R}</p><p class="tv-orig" lang="bn">${esc(o.bn)}</p><p class="tv-orig" lang="bn-Latn">${o.iast.split("\n").map((x) => `<span>${esc(x)}</span>`).join(" ")}</p><p class="pl-ref tv-whose">${w(c, c.p.sources[s.cite!].by)}</p>${book(c, s.cite!, o.href)}</blockquote><div class="tv-said"><h3>${w(c, o.said)}</h3>${o.saidText ? `<p class="tv-tell">${w(c, o.saidText)}</p>` : ""}<ol>${(s.cites ?? []).map((k, i) => `<li class="pl-io"><p class="tv-said-who">${w(c, o.when[i])}</p><blockquote><p>${quoted(c, k)}</p>${book(c, k)}</blockquote></li>`).join("")}</ol></div></div>`;
  },

  /** Желания ачарьев: год, что произошло, подлинные слова. */
  "pl-tv-will": (c, s) => `<div class="wrap">${head(c, s)}${own<{ photo: { src: string; w: number; h: number }; href: string; cap: Words; rows: { year: string; text: Words; cite: string; href?: string }[] }[]>(s, "who").map((a) => `<div class="tv-will"><figure class="pl-io"><a href="${esc(near(c.lang, a.href))}"><img src="/media/persona/${a.photo.src}-640.webp" srcset="/media/persona/${a.photo.src}-640.webp 640w, /media/persona/${a.photo.src}-${a.photo.w}.webp ${a.photo.w}w" sizes="(max-width: 734px) 100vw, 320px" width="${a.photo.w}" height="${a.photo.h}" alt="${esc(a.cap[c.lang])}" loading="lazy" decoding="async"></a><figcaption>${w(c, a.cap)}</figcaption></figure><ol>${a.rows.map((r) => `<li class="pl-io"><p class="tv-year">${r.year}</p><p class="tv-tell">${w(c, r.text)}</p><blockquote><p>${quoted(c, r.cite)}</p>${book(c, r.cite, r.href)}</blockquote></li>`).join("")}</ol></div>`).join("")}</div>`,

  /** Макет и основание: три подлинных снимка, рассказ и слова того дня. */
  "pl-tv-stone": (c, s) => {
    const [a, b, d] = s.pics!, cap = own<Words[]>(s, "caps"), fig = (id: string, t: Words, sizes: string, cls: string) => `<figure class="${cls} pl-io"><div>${picture(c, id, sizes)}</div><figcaption>${w(c, t)}</figcaption></figure>`;
    return `<div class="wrap">${head(c, s)}<div class="tv-stone">${fig(a, cap[0], "(max-width: 734px) 100vw, 980px", "tv-wide")}${fig(b, cap[1], "(max-width: 734px) 100vw, 480px", "tv-tall")}${fig(d, cap[2], "(max-width: 734px) 100vw, 480px", "tv-tall")}<div class="tv-stone-in"><p class="tv-tell">${w(c, own<Words>(s, "text"))}</p><blockquote class="tv-big"><p>${quoted(c, s.cite!)}</p>${book(c, s.cite!)}</blockquote></div></div></div>`;
  },

  /** Имя храма: одни слова, во всю ширину. */
  "pl-tv-name": (c, s) => `<div class="wrap tv-name">${head(c, s)}<blockquote><p>${quoted(c, s.cite!)}</p>${book(c, s.cite!)}</blockquote></div>`,

  /** Слова Шрилы Прабхупады по дням: ряд под пальцем; последние слова стоят отдельно. */
  "pl-tv-say": (c, s) => `<div class="wrap tv-say-head"><div class="pl-head rise"><h2>${w(c, s.title)}</h2></div></div><div class="pl-row tv-say" tabindex="0" role="region" aria-label="${esc(s.title![c.lang])}"><ol>${(s.cites ?? []).map((k) => { const day = c.p.sources[k].ref[c.lang].split(" · ").pop()!; return `<li><p class="tv-when">${set(day, c.lang)}</p><blockquote><p>${quoted(c, k)}</p></blockquote><p class="pl-ref">${cite(c, k)}</p></li>`; }).join("")}</ol></div><div class="wrap tv-do"><p class="tv-tell">${w(c, own<Words>(s, "last"))}</p><blockquote class="tv-big"><p>${quoted(c, s.cite!)}</p>${book(c, s.cite!)}</blockquote></div><div class="wrap">${whole(c, "words", wordsPath[c.lang], wordsCount, own(s, "whole"), ui(c, "who"))}</div>`,

  /** Подъём по модели вселенной: сцена стоит, уровни сменяются прокруткой, снизу вверх. */
  "pl-tv-cosmos": (c, s) => {
    const ls = own<{ name: Words; text?: Words }[]>(s, "levels"), n = ls.length;
    return `<div class="wrap tv-cosmos-head">${head(c, s)}</div><div class="tv-rise" data-steps="${n}" style="--n:${n}"><div class="tv-rise-in"><ol class="tv-scale" aria-hidden="true">${ls.map(() => "<li></li>").join("")}</ol><ol class="tv-levels">${ls.map((l, i) => `<li${i ? "" : ' class="on"'}><p class="tv-no">${i + 1}</p><h3>${loose(w(c, l.name))}</h3>${l.text ? `<p>${w(c, l.text)}</p>` : ""}</li>`).join("")}</ol></div></div><div class="wrap tv-cosmos-end"><blockquote class="tv-big"><p>${quoted(c, s.cite!)}</p>${book(c, s.cite!)}</blockquote><div class="tv-nowadays"><p class="tv-tell">${w(c, own<Words>(s, "now"))}</p>${from(c, own<Words>(s, "nowRef"), own<string>(s, "nowUrl"))}</div></div>`;
  },

  /** Божества: три места под куполом так, как они встанут, и восточное крыло. */
  "pl-tv-deities": (c, s) => {
    const o = s.own as Record<string, Words> & { three: { side: Words; name: Words; text: Words }[]; sizeUrl: string; wingUrl: string };
    return `<div class="wrap">${head(c, s)}<ol class="tv-three">${o.three.map((x) => `<li class="pl-io"><p class="pl-eye">${w(c, x.side)}</p><h3>${loose(w(c, x.name))}</h3><p>${w(c, x.text)}</p></li>`).join("")}</ol><div class="tv-under"><p class="tv-tell">${w(c, o.size)}</p>${from(c, o.sizeRef, o.sizeUrl as unknown as string)}</div><div class="tv-wing${s.media ? "" : " solo"}">${s.media ? `<figure class="pl-io"><div>${picture(c, s.media, "(max-width: 734px) 100vw, 490px")}</div><figcaption>${w(c, o.wingCap)}</figcaption></figure>` : ""}<div><h3>${w(c, o.wing)}</h3><p class="tv-tell">${w(c, o.wingText)}</p>${from(c, o.wingRef, o.wingUrl as unknown as string)}</div></div></div>`;
  },

  /** Размеры: высоты рядом в одном масштабе и шесть чисел. */
  "pl-tv-scale": (c, s) => {
    const o = s.own as { bars: { name: Words; m: number; own?: boolean }[]; unit: Words; ref: Words; url: string; tiles: { n: Words; text: Words; url: string }[] }, top = Math.max(...o.bars.map((b) => b.m));
    return `<div class="wrap">${head(c, s)}<ol class="tv-bars pl-io">${o.bars.map((b) => `<li${b.own ? ' class="own"' : ""} style="--h:${(b.m / top).toFixed(4)}"><b>${b.m}\u00a0${w(c, o.unit)}</b><i aria-hidden="true"></i><span>${loose(w(c, b.name))}</span></li>`).join("")}</ol>${from(c, o.ref, o.url)}${nums(o.tiles.map((t) => ({ n: w(c, t.n), text: w(c, t.text), url: t.url })))}</div>`;
  },

  /** Годы стройки: кадр стоит, год меняется прокруткой. */
  "pl-tv-film": (c, s) => {
    const o = s.own as { focus: number[]; steps: { year: string; text: Words; date: Words }[] }, n = s.pics!.length;
    return `<div class="wrap tv-film-head">${head(c, s)}</div><div class="tv-film" data-steps="${n}" style="--n:${n}"><div class="tv-film-in"><div class="tv-film-pic">${s.pics!.map((m, i) => picture(c, m, "(max-width: 1068px) 220vw, 1160px", { cls: i ? "" : "on" }).replace("<img ", `<img style="object-position:${o.focus[i]}% 50%" `)).join("")}</div><ol>${o.steps.map((x, i) => `<li${i ? "" : ' class="on"'}><p class="tv-film-year">${x.year}</p><p class="tv-tell">${w(c, x.text)}</p><p class="tv-film-date">${w(c, x.date)}</p></li>`).join("")}</ol></div></div>`;
  },

  /** Хронология: вехи по эпохам; вся летопись с годами и поиском приходит по нажатию. */
  "pl-tv-eras": (c, s) => {
    const o = s.own as { eras: { years: string; name: Words; rows: { date: Words; text: Words; url: string }[] }[]; all: Words; find: Words; none: Words };
    return `<div class="wrap">${head(c, s)}${dates(o.eras.map((e) => ({ years: e.years, name: w(c, e.name), rows: e.rows.map((r) => ({ when: `<a class="pl-src-go" href="${esc(r.url)}" target="_blank" rel="noopener">${w(c, r.date)}</a>`, text: w(c, r.text) })) })))}${whole(c, "years", fullPath[c.lang], fullCount, o, ui(c, "year"))}</div>`;
  },

  /** Архив: шесть собраний с числом; нажатие открывает список этого собрания, строка ведёт туда, где запись хранится. */
  "pl-tv-archive": (c, s) => `<div class="wrap">${head(c, s)}${whole(c, "archive", archivePath[c.lang], 0, own(s, "whole"), ui(c, "what"), archiveCount)}</div>`,

  /** Открытие: день и сколько осталось. */
  "pl-tv-open": (c, s) => {
    const o = s.own as { left: Words; day: string; ref: Words; url: string };
    return `<div class="wrap tv-open-in"><div class="pl-head rise"><p class="pl-kick">${w(c, s.chapter)}</p><h2 class="tv-day-big">${w(c, s.title)}</h2><p class="pl-lead">${w(c, s.text)}</p>${from(c, o.ref, o.url)}<p class="tv-left" data-until="${o.day}" data-words="${ui(c, "day")}" hidden><b></b><span data-rest="${esc(o.left[c.lang])}"></span></p></div></div>`;
  },

  /** Место: закат с колоннады храма, дорога, часы для посетителей, карты. */
  "pl-tv-place": (c, s) => {
    const o = s.own as Record<string, Words> & { url: string; wayUrl: string; google: string; apple: string; ways: { name: Words; text: Words; url?: string }[] };
    return `<div class="wrap tv-place"><figure class="pl-io"><div>${picture(c, s.media!, "(max-width: 734px) 100vw, 490px")}</div><figcaption>${w(c, o.cap)}</figcaption></figure><div class="tv-place-in">${head(c, s)}<dl class="tv-people">${(o.ways as unknown as { name: Words; text: Words; url?: string }[]).map((r) => `<div><dt>${w(c, r.name)}</dt><dd>${r.url ? `<a class="pl-src-go" href="${esc(r.url)}" target="_blank" rel="noopener">${w(c, r.text)}</a>` : w(c, r.text)}</dd></div>`).join("")}</dl>${from(c, o.wayRef, o.wayUrl as unknown as string)}<p class="pl-eye">${ui(c, "maps")}</p><p class="tv-maps"><a class="pill quiet" href="${esc(o.google as unknown as string)}" target="_blank" rel="noopener">${ui(c, "google")}</a><a class="pill quiet" href="${esc(o.apple as unknown as string)}" target="_blank" rel="noopener">${ui(c, "apple")}</a></p></div></div>`;
  },

  "pl-tv-people": (c, s) => `<div class="wrap">${head(c, s)}<dl class="tv-people">${own<{ name: Words; text: Words }[]>(s, "rows").map((r) => `<div><dt>${w(c, r.name)}</dt><dd>${w(c, r.text)}</dd></div>`).join("")}</dl>${from(c, own<Words>(s, "ref"), own<string>(s, "url"))}</div>`,

  /** Фотографии: сетка без подписей, просмотр вырастает из снимка (docs/dhama/galereya.md). */
  "pl-tv-photos": (c, s) => {
    const l = c.lang === "ru" ? "ru" : "en", when = (d: string) => (d ? new Intl.DateTimeFormat(l === "ru" ? "ru" : "en-GB", { timeZone: "UTC", year: "numeric", ...(d.length > 4 ? { month: "long" } : {}), ...(d.length > 7 ? { day: "numeric" } : {}) }).format(new Date(d.length > 7 ? d : d.length > 4 ? `${d}-01` : `${d}-01-01`)).replace(/\s?г\.$/, "") : "");
    return `<div class="wrap">${head(c, s)}</div>${gallery(c, s.title![c.lang], SHOTS.map((p) => ({ w: p.w, h: p.h, text: p[l], date: when(p.date), tone: p.tone, thumb: `${c.base}/${p.id}-sq.webp`, low: `${c.base}/${p.id}-640.webp`, set: [...new Set([640, 1440, p.w])].filter((x) => x <= p.w).map((x) => `${c.base}/${p.id}-${x}.webp ${x}w`).join(", "), rows: ([[ui(c, "author"), [[p.author]]], [ui(c, "rights"), [[p.license, p.licenseUrl]]], [ui(c, "source"), [[new URL(p.page).hostname.replace(/^www\./, ""), p.page]]]] as [string, [string, string?][]][]).filter((r) => r[1][0][0]) })))}`;
  },
};
/** Окна источников блока ложатся сразу за ним. */
export const blocks: Record<string, Block> = Object.fromEntries(Object.entries(raw).map(([k, f]) => [k, (c: Ctx, s: Scene) => { sheets = []; scene = s.id ?? k.slice(6); const html = f(c, s); return html + sheets.join(""); }]));
