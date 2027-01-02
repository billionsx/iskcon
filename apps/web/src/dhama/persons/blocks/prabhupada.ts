/**
 * Блоки страницы Шрилы Прабхупады. Вид: prabhupada.css, движение хронологии: prabhupada.client.js.
 * Снимки подлинные: лицо не дорисовано, не раскрашено и не оживлено, движется только рамка.
 * Хинди и бенгали хронологии: content/prabhupada/life-words/<язык>.json по английской строке. Нет перевода хотя бы одного события: сборка останавливается и называет строки.
 * Вся жизнь по дням лежит в content/prabhupada/life/<год>.json, её собирает tools/dhama/life/build_life.py из общей хронологии.
 */
import photoUI from "./photos-ui.json";
import { PHOTOS } from "../../archive/photos/address";
import { AUDIO } from "../../audio/address";
import sounds from "../../audio/slugs.json";
import { compileCatalogue, photoOf, type Photo } from "../../archive/photos/catalogue";
import placesData from "../places.json";
import catalog from "../../../library/catalog.json";
import ready from "../../../library/ready.json";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Lang, Words } from "../heads";
import { nums, by, esc, whole, picture, PLAY, set, w, type Block, type Ctx, dates } from "../kit";
import { film, lines, loud, part, pics, pill, said, shot, small } from "./parts";
import { sitePage } from "../../pages";
import { typeset } from "../../type";
import { at, cited, closed, indic, langsOf, MONTHS, near, opening } from "../../langs";

interface Row { label?: Words; text: Words; n?: Words; /** place: запись места в ../places.json; название места в строке открывает её окно (В26, В71). */ place?: string }
const PLACES = placesData as unknown as Record<string, { name: Words }>;
/** Строка с местом: название места из записи становится ссылкой на окно места, остальное стоит как было. */
const placed = (c: Ctx, r: Row) => { const t = w(c, r.label), n = r.place && PLACES[r.place]?.name[c.lang] ? set(PLACES[r.place].name[c.lang], c.lang) : ""; return n && t.includes(n) ? t.replace(n, `<a class="pl-nm pl-place" href="#${r.place}" data-place="${r.place}" aria-haspopup="dialog">${n}</a>`) : t; };
const own = <T,>(o: Record<string, unknown> | undefined, k: string) => o?.[k] as T;
/** Книга из каталога библиотеки сайта: открытая (id, slug, group) или та, что ждёт текста (life: вышла при Шриле Прабхупаде или после). */
interface Tome { id?: string; slug?: string; group?: string; life?: boolean; title: Record<"en" | "ru", string>; year?: string | Record<"en" | "ru", string> }
const TOMES = [...catalog.books, ...catalog.waiting] as unknown as Tome[], READY = ready as unknown as Record<"en" | "ru", Record<string, unknown>>;
/** Дорога на другую страницу сайта. Пока страницы нет в общем списке, ссылка не ставится. */
const go = (c: Ctx, slug: string, t?: Words, hash = "") => (t && (slug === "prabhupada-books" || sitePage(slug)) ? pill(near(c.lang, "/" + slug + hash), w(c, t)) : "");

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
const dayIn = (d: string, l: Lang) => { const [y, m, n] = d.split("-").map(Number), own = MONTHS[l]; if (own) return m ? `${n ? `${n} ` : ""}${own[m - 1]}` : ""; const t = Date.UTC(y, (m || 1) - 1, n || 1), f = (o: Intl.DateTimeFormatOptions) => new Date(t).toLocaleDateString(l === "ru" ? "ru" : "en-US", { timeZone: "UTC", ...o }); return n ? f({ day: "numeric", month: "long" }) : m ? f({ month: "long" }) : ""; };
const count = (ds: Day[]) => ds.reduce((n, x) => n + (x.e?.length ?? 0) + (x.r?.length ?? 0) + (x.l ? 1 : 0) + (x.i ? 1 : 0), 0);
const FROM = 1896, TO = 1977;

export const blocks: Record<string, Block> = {
  "sp-bench": (c, s) => part(c, s, { title: "", lead: "", body: `${loud(c, s.cite!)}${small(w(c, s.text))}` }),
  "sp-twelve": (c, s) => part(c, s, { body: nums(own<Row[]>(s.own, "rows").map((r) => ({ n: set(r.n![c.lang], c.lang), text: w(c, r.text) }))) }),
  /** До корабля: счёт идёт его возрастом. */
  "sp-ages": (c, s) => part(c, s, { body: `${lines(own<Row[]>(s.own, "rows").map((r) => ({ label: `${r.n![c.lang]} ${c.lang === "ru" && /(^|[^1])[2-4]$/.test(r.n!.ru) ? "года" : w(c, own<Words>(s.own, "unit"))}`, text: `<p><b>${placed(c, r)}</b></p><p>${w(c, r.text)}</p>` })))}${go(c, "movement", own<Words>(s.own, "go"))}` }),
  /** Фильм. data-best берёт prabhupada.client.js, если экран и браузер его тянут. */
  "sp-film": (c, s) => {
    const f = own<Record<Lang, string>>(s.own, "files")[c.lang], play = own<Words>(s.own, "play"), m = c.p.media[s.clip!];
    return part(c, s, { shots: [], body: film({ href: `${c.base}/${f}.mp4`, best: `${c.base}/${f}-1080.mp4`, label: esc(`${play[c.lang]}, ${own<Words>(s.own, "say")[c.lang]}`), img: picture(c, s.media!, "(max-width: 1068px) 100vw, 980px"), loop: `<video data-src="${c.base}/${s.clip}.mp4" width="${m.w}" height="${m.h}" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>`, play: `${PLAY}${w(c, play)}`, long: own<string>(s.own, "long") }) });
  },
  "sp-letter": (c, s) => part(c, s, { title: "", lead: "", body: `${loud(c, s.cite!)}${small(w(c, s.text))}` }),
  /** Семь целей: номер, цель его словами, под ней то, что по ней сделано при нём. */
  "sp-seven": (c, s) => { const did = own<Row[][]>(s.own, "did"); return part(c, s, { body: `${lines(s.cites!.map((k, i) => ({ label: String(i + 1), text: `<p>${esc(whole(typeset(c.p.sources[k].text[c.lang], c.lang)))}</p>${did[i].map((r) => `<p><b>${w(c, r.label)}</b> ${w(c, r.text)}</p>`).join("")}` })))}${by(c, s.cites![0])}` }); },
  "sp-lands": (c, s) => part(c, s, { title: w(c, s.chapter), body: `${pics(s.pics!.map((p, i) => { const n = own<Row[]>(s.own, "notes")[i]; return { img: picture(c, p, "(max-width: 734px) 130vw, (max-width: 1068px) 60vw, 640px"), title: `${w(c, n.label)}.`, text: w(c, n.text) }; }), "3 / 2", 2)}${go(c, "movement", own<Words>(s.own, "go"))}` }),
  /** Книги по годам. Прежний блок, остаётся на хинди и бенгали. */
  "sp-books": (c, s) => part(c, s, { title: w(c, s.chapter), body: `${loud(c, s.cites![0])}${lines(own<Row[]>(s.own, "rows").map((r) => ({ label: w(c, r.label), text: w(c, r.text) })))}${said(c, s.cites![1])}${go(c, "prabhupada-books", own<Words>(s.own, "go"))}` }),
  /** Все книги: полный перечень из каталога библиотеки сайта (library/catalog.json: открытые книги и те, что ждут текста), годы оттуда же.
      Ссылка стоит у книги, у которой на сайте есть страница (library/ready.json); если текста на языке страницы нет, ссылки нет: страница не уводит на другой язык. */
  "sp-library": (c, s) => {
    const l = c.lang === "ru" ? "ru" : "en", names = own<Record<string, Words>>(s.own, "groups");
    const year = (b: Tome) => (typeof b.year === "string" ? b.year : b.year?.[l]) ?? "", first = (b: Tome) => Number(/\d{4}/.exec(year(b))?.[0] ?? 9999);
    const row = (b: Tome) => { const t = set(b.title[l], c.lang); return { when: set(year(b), c.lang), text: b.id && b.slug && READY[l][b.id] ? `<a class="pl-nm" href="${at(l, `prabhupada-books/${b.slug}`)}">${t}</a>` : t }; };
    const groups = catalog.groups.map(({ id }, i) => { const mine = TOMES.filter((b) => (b.group ?? (b.life ? "life" : "later")) === id), rows = i < 2 ? mine : [...mine].sort((a, b) => first(a) - first(b)); return { years: w(c, names[id]), name: String(rows.length), rows: rows.map(row) }; });
    return part(c, s, { title: w(c, s.chapter), body: `${loud(c, s.cites![0])}${dates(groups)}${s.cites![1] ? said(c, s.cites![1]) : ""}${go(c, "prabhupada-books", own<Words>(s.own, "go"))}` });
  },
  /** Святое имя: он поёт, рядом студия. */
  "sp-name": (c, s) => { const n = own<Words[]>(s.own, "notes"); return part(c, s, { shots: [{ id: s.media!, cap: w(c, n[0]) }], body: `<div class="pl-shot">${shot(c, { id: s.pics![0], cap: w(c, n[1]) }, true, 1)}</div>` }); },
  "sp-last": (c, s) => part(c, s, { body: loud(c, s.cite!) }),
  /** Вопрос репортёра и ответ. */
  "sp-never": (c, s) => part(c, s, { kick: own<Words>(s.own, "who"), title: set(cited(own<Words>(s.own, "ask")[c.lang], c.lang), c.lang), body: loud(c, s.cite!) }),
  /** Кого ждали, слова «Шри Чайтанья Мангалы» и дальше: парампара идёт через учеников. */
  "sp-next": (c, s) => `${part(c, s, { body: said(c, s.cites![0]) })}${part(c, s, { title: w(c, own<Words>(s.own, "on")), lead: "", body: `${said(c, s.cites![1])}${go(c, "disciples", own<Words>(s.own, "go"))}` })}`,
  /** Вся жизнь: волна лет, год, месяц, день и поиск. Без программы остаётся список главного. */
  "sp-life": (c, s) => {
    const u = own<Record<string, Words>>(s.own, "ui"), at = c.lang === "ru" ? 1 : 2, life = lives[c.lang]!, years = Object.keys(life).map(Number), top = Math.max(...years.map((y) => count(life[y]))), W = (TO - FROM + 1) * 10;
    const bars = years.map((y) => { const h = 5 + 95 * Math.sqrt(count(life[y]) / top); return `<rect data-y="${y}" x="${(y - FROM) * 10 + 1.5}" y="${(100 - h).toFixed(1)}" width="7" height="${h.toFixed(1)}" rx="1.5"/>`; }).join("");
    const main = years.map((y) => [y, life[y].flatMap((x) => (x.e ?? []).filter((f) => f[0] === 1).map((f) => `<li><i>${esc(dayIn(x.d, c.lang))}</i><span>${set(f[at] as string, c.lang)}</span></li>`))] as const).filter((x) => x[1].length);
    return `${part(c, s, { body: `<div class="pl-life" data-life="${urls[c.lang]}" data-say="${esc(JSON.stringify({ ...Object.fromEntries(Object.entries(u).map(([k, v]) => [k, v[c.lang]])), months: MONTHS[c.lang] }))}">
<form class="lf-ask" role="search"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.6" cy="8.6" r="5.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12.8 12.8L17 17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><input type="search" autocomplete="off" enterkeyhint="search" placeholder="${esc(u.find[c.lang])}" aria-label="${esc(u.find[c.lang])}"><button type="button" hidden>${w(c, u.clear)}</button></form>
<div class="lf-hits" hidden></div>
<div class="lf-pick"><div class="lf-wave"><svg viewBox="0 0 ${W} 100" preserveAspectRatio="none" aria-hidden="true">${bars}</svg><input type="range" min="${FROM}" max="${TO}" value="1965" step="1" aria-label="${esc(u.year[c.lang])}"></div><p class="lf-marks" aria-hidden="true">${[1896, 1922, 1944, 1965, 1977].map((y) => `<span style="left:${((y - FROM + .5) / (TO - FROM + 1) * 100).toFixed(2)}%">${y}</span>`).join("")}</p>
<div class="lf-year" aria-live="polite"></div></div>
<details class="lf-all"><summary><span class="pill quiet">${w(c, u.all)}</span></summary>${main.map(([y, x]) => `<section><h3>${y}</h3><ul>${x.join("")}</ul></section>`).join("")}</details>
</div>` })}`;
  },
  /** Аудиозаписи: вход в аудиотеку (../../audio): три собрания и число записей. */
  "sp-audio": (c, s) => {
    const k = Math.max(0, ["ru", "en", "hi", "bn"].indexOf(c.lang)), root = near(c.lang, `/${AUDIO}`), n = sounds.ids.length, last = n % 10, say = last === 1 && n % 100 !== 11 ? "запись" : last > 1 && last < 5 && (n % 100 < 12 || n % 100 > 14) ? "записи" : "записей";
    const sets: [string, string, number, string[]][] = [["morning-walks", "ct46-022", 634, ["Утренние прогулки", "Morning walks", "सुबह की सैर", "প্রাতঃভ্রমণ"]], ["lectures", "ct15-096", 647, ["Лекции", "Lectures", "प्रवचन", "প্রবচন"]], ["bhajans", "ct03-069", 634, ["Бхаджаны", "Bhajans", "भजन", "ভজন"]]];
    return part(c, s, { title: ["Аудиозаписи Шрилы Прабхупады", "Śrīla Prabhupāda Audio", "श्रील प्रभुपाद के ऑडियो", "শ্রীল প্রভুপাদের অডিও"][k], lead: [`${n.toLocaleString("ru")} ${say}`, `${n.toLocaleString("en-US")} recordings`, `${n.toLocaleString("en-US")}`, `${n.toLocaleString("en-US")}`][k], body: `${pics(sets.map(([to, id, width, name]) => ({ img: `<img src="/media/sp-archive/small/${id}.webp" width="${width}" height="420" alt="${esc(["Шрила Прабхупада", "Śrīla Prabhupāda", "श्रील प्रभुपाद", "শ্রীল প্রভুপাদ"][k])}" loading="lazy" decoding="async">`, text: esc(name[k]), href: esc(`${root}/${to}`) })), "3 / 2")}${pill(esc(root), ["Слушать", "Listen", "सुनें", "শুনুন"][k])}` });
  },
  /** Фотоархив: своя сцена со своим пунктом в ленте глав, чтобы содержание страницы и лента совпадали (В40). Адрес #photos несёт сама сцена. */
  "sp-photos": (c, s) => { const ph = photoUI[c.lang as keyof typeof photoUI];
    /* Полный архив живёт своей страницей (../../archive/photos): глава ведёт в неё, показывает три снимка и их число. Где архива на этом языке нет, ведёт на ближайший. */
    const ru = c.lang === "ru", to = near(c.lang, `/${PHOTOS}`), who = ru ? "Шрила Прабхупада" : "Śrīla Prabhupāda", own = ru || c.lang === "en";
    return part(c, s, { title: ru ? "Фотоархив Шрилы Прабхупады" : own ? "Śrīla Prabhupāda Photo Archive" : esc(ph[0]), lead: `${archive.total.toLocaleString(ru ? "ru" : "en-US")}${own ? (ru ? " фото" : " photographs") : ""}`, body: `${pics(archive.shots.map((x) => { const where = `${ru ? x.fact.placeRu : x.fact.place}, ${x.fact.year}`; return { img: `<img src="/media/sp-archive/small/${x.id}.webp" width="${x.width}" height="${x.height}" alt="${esc(`${who}, ${where}`)}" loading="lazy" decoding="async">`, text: esc(where), href: esc(to) }; }), "3 / 2")}${pill(esc(to), esc(ph[1]))}` });
  },
};
