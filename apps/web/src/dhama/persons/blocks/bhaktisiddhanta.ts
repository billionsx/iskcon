/**
 * Блоки страницы Шрилы Бхактисиддханты Сарасвати Тхакура Прабхупады. Все собраны из общих частей (parts.ts), своей вёрстки нет.
 * Снимки подлинные: не раскрашены, не дорисованы и не оживлены.
 * Ученики, матхи и ветви лежат в content/bhaktisiddhanta: disciples.json, maths.json, branches.json. Поправить имя или дату можно там, код не трогая.
 */
import type { Words } from "../heads";
import { by, dates, esc, go, quoted, set, w, type Block, type Ctx, type Scene } from "../kit";
import { cards, lines, loud, part, pill, said, small } from "./parts";
import { closed, near, opening } from "../../langs";
import people from "../content/bhaktisiddhanta/disciples.json";
import maths from "../content/bhaktisiddhanta/maths.json";
import branches from "../content/bhaktisiddhanta/branches.json";
import life from "../content/bhaktisiddhanta/years.json";

interface Row { label: Words; text: Words }
interface Photo { name: string; type: string; href: string }
interface Person { id: string; year?: number; name: Words; was?: Words | null; when?: Words; where?: Words | null; path?: Words | null; src: string[] }
/** Русский и английский идут по общему стандарту (В69): слова о потоке и о духовных братьях стоят там один раз, в связях (#ties), и в ветвях не повторяются (В5). */
const two = (c: Ctx) => c.lang === "ru" || c.lang === "en";
const rows = (o?: Record<string, unknown>) => (o?.rows ?? []) as Row[];
const SAY = { was: { en: "Name before", ru: "Прежнее имя", hi: "पहले का नाम", bn: "আগের নাম" }, src: { en: "Source", ru: "Источник", hi: "स्रोत", bn: "সূত্র" }, founder: { en: "Founder", ru: "Основатель", hi: "संस्थापक", bn: "প্রতিষ্ঠাতা" }, founders: { en: "Founders", ru: "Основатели", hi: "संस्थापक", bn: "প্রতিষ্ঠাতা" }, after: { en: "After the founder", ru: "После основателя", hi: "उनके बाद", bn: "তাঁর পরে" }, line: { en: "Ācāryas", ru: "Ачарьи", hi: "आचार्य", bn: "আচার্য" }, photo: { en: "Photo", ru: "Фото", hi: "फ़ोटो", bn: "ছবি" }, now: { en: "Today", ru: "Сегодня", hi: "आज", bn: "আজ" }, cut: { en: "cropped", ru: "кадрировано", hi: "काटी हुई", bn: "ছাঁটা" } } satisfies Record<string, Words>;
/** Подпись под сегодняшним снимком: что на нём, где и когда. На русском и английском автор и лицензия стоят в примечаниях внизу страницы (В16, notes.json: photos); на хинди и бенгали строка автора остаётся под снимком (В69). */
const credit = (c: Ctx, s: Scene) => { const p = s.own!.photo as Photo; return two(c) ? w(c, s.note) : `${w(c, s.note)} ${w(c, SAY.photo)}: <a href="${p.href}" target="_blank" rel="license noopener noreferrer">${esc(p.name)}, ${esc(p.type).replace(/ /g, "\u00a0")}</a>`; };
const books = people.sources as Record<string, Words & { edition?: string }>;
/** Источник ученика: где издание записано в content/editions.json (поле edition у источника в disciples.json), строка открывает окно об издании. */
const book = (c: Ctx, k: string) => go(c, books[k].en, books[k].edition, w(c, books[k]));
/** Строка ученика: когда и где посвящён, имя, прежнее имя, путь и источник. */
const person = (c: Ctx, p: Person) => ({ id: `d-${p.id}`, when: p.when ? w(c, p.when) : "", text: `<b>${w(c, p.name)}</b>${[p.where ? w(c, p.where) : "", p.was ? `${w(c, SAY.was)}: ${w(c, p.was)}` : "", p.path ? w(c, p.path) : ""].filter(Boolean).map((t) => `<p>${t}</p>`).join("")}<p class="pl-ref">${p.src.map((k) => book(c, k)).join("; ")}</p>` });
const list = (c: Ctx, rs: Row[]) => lines(rs.map((r) => ({ label: w(c, r.label), text: w(c, r.text) })));
const own = (c: Ctx, s: Scene) => [{ id: s.media!, cap: credit(c, s) }];

export const blocks: Record<string, Block> = {
  "bs-cart": (c, s) => part(c, s, { shots: [{ id: s.media! }], body: lines([{ label: w(c, s.who), text: w(c, s.note) }]) }),
  "bs-learned": (c, s) => part(c, s, { body: list(c, rows(s.own)) }),
  "bs-guru": (c, s) => part(c, s, { body: loud(c, s.cite!) }),
  "bs-vow": (c, s) => part(c, s),
  /** Наставление отца: его слова и то, что по ним сделано. */
  "bs-will": (c, s) => part(c, s, { body: `${cards((s.own!.done as Row[]).map((r, i) => ({ text: `<p>${quoted(c, s.cites![i])}</p><b>${w(c, r.label)}</b><p class="pl-note">${w(c, r.text)}</p>` })))}${by(c, s.cites![0])}` }),
  "bs-staff": (c, s) => part(c, s, { body: list(c, rows(s.own)) }),
  "bs-crowd": (c, s) => part(c, s),
  "bs-press": (c, s) => part(c, s, { body: `${list(c, rows(s.own))}${loud(c, s.cite!)}` }),
  "bs-temple": (c, s) => part(c, s),
  /** Следы: восемь камней по датам. */
  "bs-feet": (c, s) => part(c, s, { shots: own(c, s), body: lines((s.own!.steps as { name: Words; when: Words; where?: Words }[]).map((x) => ({ label: w(c, x.when), text: `<p><b>${w(c, x.name)}</b></p>${x.where ? `<p>${w(c, x.where)}</p>` : ""}` }))) }),
  "bs-yoga": (c, s) => part(c, s, { shots: own(c, s), body: `${list(c, rows(s.own))}<p class="pl-ref">${w(c, s.own!.from as Words)}</p>` }),
  "bs-letter": (c, s) => part(c, s, { kick: s.chapter?.[c.lang] === s.title?.[c.lang] ? undefined : s.date, body: `${loud(c, s.cite!)}${small(w(c, s.note))}${pill(near(c.lang, "/movement"), w(c, s.play))}` }),
  /** Матхи: число и края, под ними список по странам. */
  "bs-places": (c, s) => part(c, s, { title: `${w(c, s.title)}\u00a0${w(c, s.text)}`, lead: "", body: dates(maths.map((x) => ({ years: w(c, x.land), rows: x.list.map((m) => ({ when: m.year ? String(m.year) : "", text: `<b>${w(c, m.name)}</b>${m.where ? `<p>${w(c, m.where)}</p>` : ""}` })) }))) }),
  "bs-car": (c, s) => part(c, s),
  "bs-west": (c, s) => { const n = (s.own?.pics ?? []) as Words[]; return part(c, s, { shots: [{ id: s.media!, cap: w(c, n[0]) }, { id: s.pics![0], cap: w(c, n[1]) }], body: loud(c, s.cite!) }); },
  /** Последние наставления: главное в них стоит белым. */
  "bs-last": (c, s) => {
    const q = c.p.sources[s.cite!], t = q.text[c.lang], k = q.key![c.lang], i = t.indexOf(k);
    return `<div class="wrap pl-part">${loud(c, s.cite!, `${set(opening(c.lang) + t.slice(0, i), c.lang)}<em>${set(k, c.lang)}</em>${set(closed(t.slice(i + k.length), c.lang), c.lang)}`)}</div>`;
  },
  /** Ученики по годам посвящения. */
  "bs-roll": (c, s) => part(c, s, { body: dates([...[...new Set(people.dated.map((x) => x.year))].map((y) => ({ years: String(y), rows: people.dated.filter((x) => x.year === y).map((x) => person(c, x)) })), { years: `${w(c, s.play)}: ${people.rest.length}`, rows: people.rest.map((x) => person(c, x)) }]) }),
  "bs-one": (c, s) => `<div class="wrap pl-part">${loud(c, s.cite!)}</div>`,
  /** Ветви: матхи учеников и их преемники до наших дней. Две цитаты стоят только на хинди и бенгали. */
  "bs-stream": (c, s) => part(c, s, { shots: own(c, s), body: `${two(c) ? "" : said(c, s.cites![0])}${dates(branches.map((b) => ({ years: w(c, b.name), name: [b.year, b.where && w(c, b.where)].filter(Boolean).join(". "), rows: [{ when: b.id === "caitanya" || b.id === "mission" || b.id === "iskcon" ? "" : w(c, / and /.test(b.founder.en) ? SAY.founders : SAY.founder), text: w(c, b.founder) }, ...(b.line.length ? [{ when: w(c, b.id === "caitanya" || b.id === "mission" ? SAY.line : SAY.after), text: b.line.map((x) => `<p>${w(c, x.name)}${x.years ? ` <small>${w(c, x.years)}</small>` : ""}</p>`).join("") }] : []), { when: w(c, SAY.now), text: w(c, b.now) }] })))}${two(c) ? "" : said(c, s.cites![1])}` }),
  /** Год за годом: четыре поры его жизни, каждая раскрывается. */
  "bs-life": (c, s) => part(c, s, { body: dates(life.map((a) => ({ years: a.years, name: w(c, a.name), rows: a.list.map((x) => ({ when: w(c, x.when), text: w(c, x.text) })) }))) }),
  /** Уход: последние часы, слово и его самадхи. */
  "bs-close": (c, s) => part(c, s, { shots: own(c, s), body: `${list(c, rows(s.own))}${loud(c, s.cite!)}` }),
};
