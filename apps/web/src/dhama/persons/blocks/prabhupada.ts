/**
 * Блоки страницы Шрилы Прабхупады. Вид: prabhupada.css, движение хронологии: prabhupada.client.js.
 * Снимки подлинные: лицо не дорисовано, не раскрашено и не оживлено, движется только рамка.
 * Хинди и бенгали хронологии: content/prabhupada/life-words/<язык>.json по английской строке. Нет перевода хотя бы одного события: сборка останавливается и называет строки.
 * Вся жизнь по дням лежит в content/prabhupada/life/<год>.json, её собирает tools/dhama/life/build_life.py из общей хронологии.
 */
import photoUI from "./photos-ui.json";
import { PHOTOS } from "../../archive/photos/address";
import { compileCatalogue, photoOf, type Photo } from "../../archive/photos/catalogue";
import placesData from "../places.json";
import catalog from "../../../library/catalog.json";
import ready from "../../../library/ready.json";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Lang, Words } from "../heads";
import { go as toBook, signed, nums, by, date, esc, cover, filled, whole, picture, PLAY, set, verse, w, type Block, type Ctx, sharp } from "../kit";
import { sitePage } from "../../pages";
import { typeset } from "../../type";
import { at, cited, closed, indic, langsOf, MONTHS, near, opening } from "../../langs";

interface Row { label?: Words; text: Words; n?: Words; /** place: запись места в ../places.json; название места в строке открывает её окно (В26, В71). */ place?: string; /** src: том и глава «Шрила Прабхупада-лиламриты» либо строка источника словами. */ src?: [number, number] | Words }
const PLACES = placesData as unknown as Record<string, { name: Words }>;
/** Строка с местом: название места из записи становится ссылкой на окно места, остальное стоит как было. */
const placed = (c: Ctx, r: Row) => { const t = w(c, r.label), n = r.place && PLACES[r.place]?.name[c.lang] ? set(PLACES[r.place].name[c.lang], c.lang) : ""; return n && t.includes(n) ? t.replace(n, `<a class="pl-nm pl-place" href="#${r.place}" data-place="${r.place}" aria-haspopup="dialog">${n}</a>`) : t; };
/** Источник под событием жизни: та же строка и то же окно, что в «Основных сведениях». Только английский и русский: вид хинди и бенгали прежний (В69). */
const sourceOf = (c: Ctx, r: Row) => { if (!r.src || indic(c.lang)) return ""; const s = Array.isArray(r.src) ? { en: `Śrīla Prabhupāda-līlāmṛta · Volume ${r.src[0]} · Chapter ${r.src[1]}`, ru: `«Шрила Прабхупада-лиламрита» · том ${r.src[0]} · глава ${r.src[1]}` } : r.src, ed = Array.isArray(r.src) ? "spl" : undefined; return `<p class="pl-ref">${signed(c, s.en, c.lang === "ru" ? s.ru : s.en, (x) => toBook(c, s.en, ed, x))}</p>`; };
const own = <T,>(o: Record<string, unknown> | undefined, k: string) => o?.[k] as T;
/** Книга из каталога библиотеки сайта: открытая (id, slug, group) или та, что ждёт текста (life: вышла при Шриле Прабхупаде или после). */
interface Tome { id?: string; slug?: string; group?: string; life?: boolean; title: Record<"en" | "ru", string>; year?: string | Record<"en" | "ru", string> }
const TOMES = [...catalog.books, ...catalog.waiting] as unknown as Tome[], READY = ready as unknown as Record<"en" | "ru", Record<string, unknown>>;
/** Дорога на другую страницу сайта. Пока страницы нет в общем списке, ссылка не ставится. */
const go = (c: Ctx, slug: string, t?: Words, hash = "") => (t && (slug === "prabhupada-books" || sitePage(slug)) ? `<p class="sp-go"><a class="pill quiet" href="${near(c.lang, "/" + slug + hash)}">${w(c, t)}</a></p>` : "");

/* ── хронология ── */
/** Строка события: вес (1 веха, 2 остальное), по-русски, по-английски, место по-русски, по-английски. */
type Fact = [number, string, string, string?, string?];
/** День или срок: d начало, to конец, a «около», e события, r записи, l число писем, i число посвящений, w место дня. */
interface Day { d: string; to?: string; a?: 1; e?: Fact[]; r?: Fact[]; l?: number; i?: number; w?: [string, string] }
let life: Record<string, Day[]> = {}, urls: Partial<Record<Lang, string>> = {};
/** Жизнь на языке: на хинди и бенгали строки подставлены из life-words. */
let lives: Partial<Record<Lang, Record<string, Day[]>>> = {};
function told(l: Lang, words: Record<string, string>): Record<string, Day[]> {
  const gone = new Set<string>(), need = (t: string) => { if (!words[t]) gone.add(t); return words[t] ?? t; };
  const fact = (f: Fact): Fact => [f[0], f[1], need(f[2]), f[3], f[4] && need(f[4])];
  const out = Object.fromEntries(Object.entries(life).map(([y, ds]) => [y, ds.map((x) => ({ ...x, w: x.w && [x.w[0], need(x.w[1])] as [string, string], e: x.e?.map(fact), r: x.r?.map(fact) }))]));
  if (gone.size) throw new Error(`life-words/${l}.json: нет перевода, строк ${gone.size}:\n${[...gone].slice(0, 20).join("\n")}`);
  return out;
}
/** Один файл на язык: места отдельным списком, дни короткими строками. Поисковику и телефону он приходит только тогда, когда человек дошёл до хронологии. */
function packed(lang: Lang): string {
  const at = lang === "ru" ? 0 : 1, places: string[] = [], spot = (p?: string) => { if (!p) return -1; let i = places.indexOf(p); if (i < 0) i = places.push(p) - 1; return i; };
  const y = Object.fromEntries(Object.entries(lives[lang]!).map(([k, ds]) => [k, ds.map((x) => [x.d, x.to ?? "", x.a ?? 0, spot(x.w?.[at]), (x.e ?? []).map((f) => [f[0], f[1 + at], spot(f[3 + at] as string)]), (x.r ?? []).map((f) => [f[1 + at], spot(f[3 + at] as string)]), x.l ?? 0, x.i ?? 0])]));
  return JSON.stringify({ places, y });
}
let archive: { total: number; shots: Photo[] } = { total: 0, shots: [] };
/** Три снимка на входе в фотоархив: разные годы и места, подпись из журнала плёнок. */
const SHOTS = ["ct60-106", "ct05-182", "ct14-003"];
export function files(root: string): [string, string][] {
  const d = join(root, "content/prabhupada/life"); life = Object.fromEntries(readdirSync(d).sort().map((f) => [f.slice(0, 4), JSON.parse(readFileSync(join(d, f), "utf8")) as Day[]]));
  lives = Object.fromEntries(langsOf("srila-prabhupada").map((l) => [l, indic(l) ? told(l, JSON.parse(readFileSync(join(root, `content/prabhupada/life-words/${l}.json`), "utf8"))) : life]));
  const all = compileCatalogue(join(root, "../archive/photos"));
  archive = { total: all.total, shots: SHOTS.map((id) => { const roll = all.rolls.find((r) => id.startsWith(r.film))!; return photoOf(roll, roll.rows.find((r) => r[0] === Number(id.slice(5)))!); }) };
  return langsOf("srila-prabhupada").map((l) => { const s = packed(l), f = `assets/life-${l}-${createHash("sha256").update(s).digest("hex").slice(0, 10)}.json`; urls[l] = "/" + f; return [f, s] as [string, string]; });
}
const part = (d: string, l: Lang) => { const [y, m, n] = d.split("-").map(Number), own = MONTHS[l]; if (own) return m ? `${n ? `${n} ` : ""}${own[m - 1]}` : ""; const t = Date.UTC(y, (m || 1) - 1, n || 1), f = (o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleDateString(l === "ru" ? "ru" : "en-US", { timeZone: "UTC", ...o }); return n ? f({ day: "numeric", month: "long" }) : m ? f({ month: "long" }) : ""; };
const count = (ds: Day[]) => ds.reduce((n, x) => n + (x.e?.length ?? 0) + (x.r?.length ?? 0) + (x.l ? 1 : 0) + (x.i ? 1 : 0), 0);
const FROM = 1896, TO = 1977;

export const blocks: Record<string, Block> = {
  /** Скамейка: его слова загораются одно предложение за другим. */
  "sp-bench": (c, s) => {
    const q = c.p.sources[s.cite!], t = q.text[c.lang].split(/(?<=[.।]) /);
    return `<div class="sp-hold"><div>${date(c, s)}<blockquote><p>${t.map((x, i) => `<span style="--a:${12 + i * 15}%;--b:${26 + i * 15}%">${set((i ? "" : opening(c.lang)) + (i === t.length - 1 ? closed(x, c.lang) : x), c.lang)}</span>`).join(" ")}</p>${by(c, s.cite!)}</blockquote><p class="sp-none">${w(c, s.text)}</p></div></div>`;
  },
  /** Двенадцать лет спустя: каждое число во всю ширину, следующая строка мельче. */
  "sp-twelve": (c, s) => `<div class="wrap"><h2 class="head">${w(c, s.title)}</h2>${nums(own<Row[]>(s.own, "rows").map((r) => ({ n: set(r.n![c.lang], c.lang), text: w(c, r.text) })))}</div>`,
  /** До корабля: счёт идёт его возрастом. */
  "sp-ages": (c, s) => `<div class="wrap narrow"><h2 class="head">${w(c, s.title)}</h2></div><ol class="sp-road">${own<Row[]>(s.own, "rows").map((r) => `<li><p class="sp-age"><b>${r.n![c.lang]}</b><span>${c.lang === "ru" && /[^1][2-4]$/.test(r.n!.ru) ? "года" : w(c, own<Words>(s.own, "unit"))}</span></p><div><h3>${placed(c, r)}</h3><p>${w(c, r.text)}</p>${sourceOf(c, r)}</div></li>`).join("")}</ol>${go(c, "movement", own<Words>(s.own, "go"))}`,
  /** Фильм: рассвет в океане стоит кадром и тихо движется, нажатие открывает проигрыватель. data-best берёт prabhupada.client.js, если экран и браузер его тянут. */
  "sp-film": (c, s) => {
    const f = own<Record<Lang, string>>(s.own, "files")[c.lang], play = own<Words>(s.own, "play"), m = c.p.media[s.clip!];
    return `<div class="sp-reel-words"><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><a class="sp-reel" href="${c.base}/${f}.mp4" data-film="${c.base}/${f}.mp4" data-best="${c.base}/${f}-1080.mp4" aria-label="${esc(`${play[c.lang]}, ${own<Words>(s.own, "say")[c.lang]}`)}">${picture(c, s.media!, `(max-width: 734px) ${filled(c.p.media[s.media!], 100, 0.8)}, 100vw`)}<video data-src="${c.base}/${s.clip}.mp4" width="${m.w}" height="${m.h}" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video><span class="pill">${PLAY}${w(c, play)}<i>${own<string>(s.own, "long")}</i></span></a>`;
  },
  /** Последнее письмо: лист, который приближается к читающему. */
  "sp-letter": (c, s) => `<div class="sp-sheet">${date(c, s)}${verse(c, s.cite!)}</div><p class="sp-after">${w(c, s.text)}</p>`,
  /** Семь целей: одна сетка в колонке 980. Слева номер, под ним цель его словами, справа то, что по ней сделано при нём, на первой строке цели.
      Источник стоит под текстом целей, на той же оси, перед делами последней цели. */
  "sp-seven": (c, s) => {
    const did = own<Row[][]>(s.own, "did"), last = s.cites!.length - 1;
    return `<div class="wrap narrow">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2></div><ol class="sp-aims">${s.cites!.map((k, i) => { const t = whole(typeset(c.p.sources[k].text[c.lang], c.lang)); return `<li><b class="sp-n">${i + 1}</b><p class="sp-aim">${esc(t)}</p>${i === last ? by(c, s.cites![0]) : ""}<ul>${did[i].map((r) => `<li><i>${w(c, r.label)}</i><span>${w(c, r.text)}</span></li>`).join("")}</ul></li>`; }).join("")}</ol>`;
  },
  /** Поездки: каждый следующий снимок накрывает прежний, как карточка в руках. Подпись стоит под своим снимком (В65). */
  "sp-lands": (c, s) => `<div class="wrap narrow"><h2 class="head">${w(c, s.chapter)}</h2>${s.text ? `<p class="lead">${w(c, s.text)}</p>` : ""}</div><div class="sp-deck">${s.pics!.map((p, i) => { const n = own<Row[]>(s.own, "notes")[i]; return `<figure style="${sharp(c.p.media[p])};--ar:${((c.p.media[p].w ?? 3) / (c.p.media[p].h ?? 2)).toFixed(3)}">${picture(c, p, cover(c.p.media[p]))}<figcaption><b>${w(c, n.label)}</b> <span>${w(c, n.text)}</span></figcaption></figure>`; }).join("")}</div>${go(c, "movement", own<Words>(s.own, "go"))}`,
  /** Книги: час ночи, под ним полка по годам. Прежний блок, остаётся на хинди и бенгали. */
  "sp-books": (c, s) => `<div class="sp-night"><p class="sp-hour" aria-hidden="true">${own<Words>(s.own, "clock")[c.lang]}</p><div class="rise">${verse(c, s.cites![0])}</div></div><ol class="sp-shelf">${own<Row[]>(s.own, "rows").map((r) => `<li><i>${w(c, r.label)}</i><b>${w(c, r.text)}</b></li>`).join("")}</ol><div class="wrap narrow rise sp-law">${verse(c, s.cites![1])}</div>${go(c, "prabhupada-books", own<Words>(s.own, "go"))}`,
  /** Все книги: наверху крупное число из слов о книгах (own.clock) и сами слова; ниже полный перечень из каталога библиотеки сайта (library/catalog.json: открытые книги и те, что ждут текста), годы оттуда же.
      Ссылка стоит у книги, у которой на сайте есть страница (library/ready.json); если текста на языке страницы нет, ссылки нет: страница не уводит на другой язык.
      Две первые группы открыты, длинные сложены. Всё стоит на одной левой оси в колонке 980. */
  "sp-library": (c, s) => {
    const l = c.lang === "ru" ? "ru" : "en", names = own<Record<string, Words>>(s.own, "groups"), only = own<Words>(s.own, "english");
    const year = (b: Tome) => (typeof b.year === "string" ? b.year : b.year?.[l]) ?? "", first = (b: Tome) => Number(/\d{4}/.exec(year(b))?.[0] ?? 9999);
    const row = (b: Tome) => { const on = b.id && b.slug && READY[l][b.id] ? l : "", t = set(c.lang === "ru" && /[А-Яа-я]/.test(b.title.ru) ? `«${b.title.ru}»` : b.title[l], c.lang), y = year(b);
      return `<li><b>${on ? `<a class="pl-nm" href="${at(on, `prabhupada-books/${b.slug}`)}"${on !== l ? ` hreflang="en"` : ""}>${t}</a>` : t}${on && on !== l ? ` <small>${w(c, only)}</small>` : ""}</b>${y ? `<span>${set(y, c.lang)}</span>` : ""}</li>`; };
    const groups = catalog.groups.map(({ id }, i) => { const mine = TOMES.filter((b) => (b.group ?? (b.life ? "life" : "later")) === id), rows = i < 2 ? mine : [...mine].sort((a, b) => first(a) - first(b));
      return `<details${i < 2 ? " open" : ""}><summary><h3>${w(c, names[id])}</h3><em>${rows.length}</em><i class="pl-plus" aria-hidden="true"></i></summary><ol class="sp-titles">${rows.map(row).join("")}</ol></details>`; }).join("");
    return `<div class="sp-lib"><h2 class="head">${w(c, s.chapter)}</h2><p class="sp-hour" aria-hidden="true">${own<Words>(s.own, "clock")[c.lang]}</p>${verse(c, s.cites![0])}<div class="sp-lib-groups">${groups}</div>${s.cites![1] ? verse(c, s.cites![1]) : ""}${go(c, "prabhupada-books", own<Words>(s.own, "go"))}</div>`;
  },
  /** Святое имя: он поёт во весь экран, студия ложится углом на край. */
  "sp-name": (c, s) => { const n = own<Words[]>(s.own, "notes"); return `<div class="sp-sing"><figure class="sp-voice">${picture(c, s.media!, "(max-width: 734px) 100vw, 56vw")}<figcaption>${w(c, n[0])}</figcaption></figure><div class="sp-rec"><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p><figure>${picture(c, s.pics![0], "(max-width: 734px) 100vw, 52vw")}<figcaption>${w(c, n[1])}</figcaption></figure></div></div>`; },
  /** Вриндаван: ночь над самадхи, слова под ним. */
  "sp-last": (c, s) => `<figure class="sp-samadhi">${picture(c, s.media!, cover(c.p.media[s.media!]))}<figcaption>${w(c, s.note)}</figcaption></figure><div class="sp-leave"><div>${date(c, s)}<h2 class="head">${w(c, s.title)}</h2></div><div class="rise">${verse(c, s.cite!)}</div></div>`,
  /** Вопрос репортёра и ответ. */
  "sp-never": (c, s) => { const q = c.p.sources[s.cite!], k = q.key![c.lang], t = q.text[c.lang], stop = indic(c.lang) ? "।" : ".", ask = own<Words>(s.own, "ask"); return `<div class="sp-talk"><p class="sp-ask"><small>${w(c, own<Words>(s.own, "who"))}</small>${set(cited(ask[c.lang], c.lang), c.lang)}</p><blockquote><p class="sp-big">${set(opening(c.lang) + k, c.lang)}${stop}</p><p class="sp-rest">${set(closed(t.slice(k.length + 2), c.lang), c.lang)}</p>${by(c, s.cite!)}</blockquote></div>`; },
  /** Кого ждали, слова «Шри Чайтанья Мангалы» и дальше: парампара идёт через учеников. */
  "sp-next": (c, s) => `<div class="wrap narrow"><h2 class="sp-jewel">${w(c, s.title).replace(/Это(\u00a0|&nbsp;)/, "Это ")}</h2><div class="rise">${verse(c, s.cites![0])}</div></div><div class="wrap narrow sp-flow"><h2 class="head">${w(c, own<Words>(s.own, "on"))}</h2><div class="rise">${verse(c, s.cites![1])}</div></div>${go(c, "disciples", own<Words>(s.own, "go"))}`,
  /** Вся жизнь: волна лет, год, месяц, день и поиск. Без программы остаётся список главного. */
  "sp-life": (c, s) => {
    const u = own<Record<string, Words>>(s.own, "ui"), at = c.lang === "ru" ? 1 : 2, life = lives[c.lang]!, years = Object.keys(life).map(Number), top = Math.max(...years.map((y) => count(life[y]))), W = (TO - FROM + 1) * 10;
    const bars = years.map((y) => { const h = 5 + 95 * Math.sqrt(count(life[y]) / top); return `<rect data-y="${y}" x="${(y - FROM) * 10 + 1.5}" y="${(100 - h).toFixed(1)}" width="7" height="${h.toFixed(1)}" rx="1.5"/>`; }).join("");
    const main = years.map((y) => [y, life[y].flatMap((x) => (x.e ?? []).filter((f) => f[0] === 1).map((f) => `<li><i>${esc(part(x.d, c.lang))}</i><span>${set(f[at] as string, c.lang)}</span></li>`))] as const).filter((x) => x[1].length);
    return `<div class="wrap narrow"><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div>
<div class="pl-life" data-life="${urls[c.lang]}" data-say="${esc(JSON.stringify({ ...Object.fromEntries(Object.entries(u).map(([k, v]) => [k, v[c.lang]])), months: MONTHS[c.lang] }))}">
<form class="lf-ask" role="search"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.6" cy="8.6" r="5.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12.8 12.8L17 17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><input type="search" autocomplete="off" enterkeyhint="search" placeholder="${esc(u.find[c.lang])}" aria-label="${esc(u.find[c.lang])}"><button type="button" hidden>${w(c, u.clear)}</button></form>
<div class="lf-hits" hidden></div>
<div class="lf-pick"><div class="lf-wave"><svg viewBox="0 0 ${W} 100" preserveAspectRatio="none" aria-hidden="true">${bars}</svg><input type="range" min="${FROM}" max="${TO}" value="1965" step="1" aria-label="${esc(u.year[c.lang])}"></div><p class="lf-marks" aria-hidden="true">${[1896, 1922, 1944, 1965, 1977].map((y) => `<span style="left:${((y - FROM + .5) / (TO - FROM + 1) * 100).toFixed(2)}%">${y}</span>`).join("")}</p>
<div class="lf-year" aria-live="polite"></div></div>
<details class="lf-all"><summary><span class="pill quiet">${w(c, u.all)}</span></summary>${main.map(([y, x]) => `<section><h3>${y}</h3><ul>${x.join("")}</ul></section>`).join("")}</details>
</div>`;
  },
  /** Фотоархив: своя сцена со своим пунктом в ленте глав, чтобы содержание страницы и лента совпадали (В40). Адрес #photos несёт сама сцена. */
  "sp-photos": (c) => { const ph = photoUI[c.lang as keyof typeof photoUI];
    /* Полный архив живёт своей страницей (../../archive/photos): глава ведёт в неё, показывает три снимка и их число. Где архива на этом языке нет, ведёт на ближайший. */
    const ru = c.lang === "ru", to = near(c.lang, `/${PHOTOS}`), who = ru ? "Шрила Прабхупада" : "Śrīla Prabhupāda", own = ru || c.lang === "en";
    return `<div class="wrap sp-door"><h2 class="head">${ru ? "Фотоархив Шрилы Прабхупады" : own ? "Śrīla Prabhupāda Photo Archive" : esc(ph[0])}</h2><p class="sp-sum">${archive.total.toLocaleString(ru ? "ru" : "en-US")}${own ? (ru ? " фото" : " photographs") : ""}</p><ul>${archive.shots.map((x) => { const where = `${ru ? x.fact.placeRu : x.fact.place}, ${x.fact.year}`; return `<li><a href="${esc(to)}"><img src="/media/sp-archive/small/${x.id}.webp" width="${x.width}" height="${x.height}" alt="${esc(`${who}, ${where}`)}" loading="lazy" decoding="async"><span>${esc(where)}</span></a></li>`; }).join("")}</ul><p class="sp-go"><a class="pill quiet" href="${esc(to)}">${esc(ph[1])}</a></p></div>`;
  },
};
