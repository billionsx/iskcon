/** П7: готовые сцены для сборщика. Единственные данные о жизни и дорогах — life.json и route.json. */
import type { Words } from "../../heads";
import { go, set, type Block, type Ctx, type Scene } from "../../kit";
import { pathBlock } from "../../blocks/landing";
import { libBase, libSides } from "../../../../library/server";
import { versePath } from "../../../../bookPath";
// Уже подготовленный в проекте слой Natural Earth, вся Индия. Без внешних тайлов.
import india from "../bhaktisiddhanta/map.json";

type Pair = { ru: string; en: string };
type Source = Pair & { work: string; ref: string; part: string; first?: string };
type Event = Pair & { id: string; order: number; rawPlace: Pair | null; source: Source[];
  age?: { min?: number; max?: number; years?: number; year?: number; period?: string }; saka?: number | null };
type Stop = Pair & { id: string; order: number; journey: string; name: Pair; place: string | null;
  coords: { lat: number; lng: number; source: string } | null; source: string[];
  alternatives?: Pair & { source: string } };
type Paths = { journeys: Record<string, Pair>; stops: Stop[]; notes: (Pair & { journey: string; source: string[] })[] };
type Registry = Record<string, Source>;
const words = (ru: string, en: string) => ({ ru, en }) as Words;
const show = (c: Ctx, phrase: Pair) => set(c.lang === "ru" ? phrase.ru : phrase.en, c.lang);
const strip = (s: string) => s.replace(" · ", "\n");

/** Диапазон открывается с первой группы. На закрытом языке не направлять к английской книге. */
export function source(c: Ctx, entry: Source): string {
  const lang = c.lang === "ru" ? "ru" : "en", label = show(c, entry);
  if (entry.work !== "cc") return label;
  const [part, chapter] = entry.ref.split(".");
  const side = libSides.find(s => s.books.some(b => b.id === entry.work));
  const book = side?.books.find(b => b.id === entry.work);
  const version = side?.ready[lang]?.[entry.work] as { parts?: number; in?: string } | undefined;
  const n = ["adi", "madhya", "antya"].indexOf(part);
  if (book && side && version && (!version.in || version.in === lang) && n >= 0 && n < (version.parts ?? 3) && entry.first) {
    const root = libBase(side, lang) + "/" + book.slug;
    const href = versePath(entry.work, { divisionId: entry.work + "." + part + "." + chapter }, entry.first, root);
    if (!href) throw new Error("П7: нет ссылки на " + entry.ref);
    return '<a class="pl-src-go" href="' + href + (entry.part === "purport" ? "#purport" : "") + '">' + label + '</a>';
  }
  // Общая читалка умеет вернуть к стиху страницы, затем к данным издания.
  return go(c, strip(entry.en).replace(/Texts (\d+)–\d+/, "Text $1"), "bbt", label);
}

const eras = [
  ["appearance", "Явление в Навадвипе", "Appearance in Navadvīpa"],
  ["school", "Годы учёбы и семейная жизнь", "School and family life"],
  ["east", "От Восточной Бенгалии до Гаи", "From East Bengal to Gayā"],
  ["nityananda", "Санкиртана в Навадвипе", "Saṅkīrtana in Navadvīpa"],
  ["sannyasa", "От санньясы до Джаганнатха Пури", "From sannyāsa to Jagannātha Purī"],
  ["south", "Путешествие по Южной Индии", "The journey through South India"],
  ["ratha", "Ратха-ятра и возвращение в Бенгалию", "Ratha-yātrā and the return to Bengal"],
  ["forest", "По лесной дороге во Вриндаван", "Through the forest to Vṛndāvana"],
  ["rupa", "Встречи в Праяге и Варанаси", "Meetings in Prayāga and Vārāṇasī"],
  ["puri", "Последние годы в Пури", "The final years in Purī"]
];

function at(c: Ctx, e: Event): string {
  const place = e.rawPlace ? show(c, e.rawPlace) : "";
  const a = e.age, ru = c.lang === "ru";
  let time = "";
  if (e.saka) time = ru ? e.saka + " год эры Шака" : "Śaka " + e.saka;
  if (a?.min && a.max) time = ru ? a.min + " или " + a.max + " лет" : "Aged " + a.min + " or " + a.max;
  if (a?.years) time = ru ? a.years + " лет" : "Aged " + a.years;
  if (a?.year) time = ru ? (a.period === "end" ? "Конец " + a.year + "‑го года жизни" : "На " + a.year + "‑м году жизни")
    : (a.period === "end" ? "End of year " : "Year ") + a.year + " of life";
  return [time, place].filter(Boolean).join(" · ");
}

export function lifeAndPaths(life: Event[], routes: Paths, registry: Registry) {
  const src = (key: string) => {
    if (!Object.hasOwnProperty.call(registry, key)) throw new Error("П7: нет источника " + key);
    return registry[key];
  };
  const ids = new Set<string>();
  for (const list of [life, routes.stops]) list.forEach((v, i) => {
    if (v.order !== i + 1 || !/^[a-z0-9-]+$/.test(v.id) || ids.has(v.id) || !v.source.length || !v.ru || !v.en)
      throw new Error("П7: неверная запись " + v.id);
    ids.add(v.id);
  });
  const starts = eras.map(([key]) => life.findIndex(e => e.id === "gauranga-" + key));
  if (starts[0] !== 0 || starts.some((x, i) => i && x <= starts[i - 1])) throw new Error("П7: нарушен порядок глав");

  const chronology: Block = c => eras.map(([, ru, en], i) => {
    const group = life.slice(starts[i], starts[i + 1]);
    const rows = group.map(e => {
      const refs = e.source.map(x => '<p class="pl-ref">' + source(c, x) + '</p>').join("");
      const label = at(c, e);
      return '<li id="' + e.id + '">' + (label ? '<p class="pl-when">' + label + '</p>' : "") +
        '<p class="pl-what">' + show(c, e) + '</p>' + refs + '</li>';
    });
    return '<div class="wrap"><div class="pl-head rise"><h2>' + show(c, { ru, en }) +
      '</h2></div><ol class="pl-wave">' + rows.join("") + '</ol></div>';
  }).join("");

  const maps = pathBlock(india);
  const path: Block = (c, section) => {
    const key = String(section.own?.journey);
    const list = routes.stops.filter(s => s.journey === key);
    if (!list.length) throw new Error("П7: нет остановок " + key);
    const stops = list.map(s => {
      if (s.coords) {
        const { lng, lat, source } = s.coords, [w, south, east, n] = india.box;
        if (!source.startsWith("apps/web/") || !Number.isFinite(lng) || !Number.isFinite(lat) ||
          lng < w || lng > east || lat < south || lat > n) throw new Error("П7: точка вне каталога или рамки " + s.id);
      }
      return {
        name: s.name, side: s.id === "bengal-panihati" ? "right" : undefined, place: s.place ?? undefined, text: words(s.ru, s.en),
        at: s.coords ? [s.coords.lng, s.coords.lat] : undefined
      };
    });
    const labels = [{ name: words("Индия", "India"), x: 36, y: 38 },
      { name: words("Бенгальский залив", "Bay of Bengal"), x: 77, y: 83 }];
    const raw = maps(c, { ...section, own: { ...section.own, stops, labels, route: false } });
    // У каждой строки может быть несколько разных источников, а у ссылки — свойство «комментарий».
    // Общее окно и карта остаются у pathBlock. Сохраняем видимой всю цепочку, не закрепляем 109 остановок.
    let j = 0;
    let mark = 0;
    const rendered = raw.replace(/<b class="pl-pin[^"]*"/g, tag => {
      const site = list[mark++].id;
      if (site === "south-puri" || site === "vraja-mathura") return '<b class="pl-pin up"';
      if (site === "vraja-prayaga") return '<b class="pl-pin left down"';
      return tag;
    }).replace(" data-pin ", " ").replace(/<li class="rise">([\s\S]*?)<\/li>/g, (_, body) => {
      const item = list[j++];
      const refs = item.source.map(k => '<p class="pl-ref">' + source(c, src(k)) + '</p>').join("");
      return '<li class="rise" id="stop-' + item.id + '">' + body + refs + '</li>';
    });
    if (j !== list.length) throw new Error("П7: пропущены строки карты " + key);
    const notes: (readonly [Pair, string[]])[] = routes.notes.filter(x => x.journey === key)
      .map(x => [x, x.source] as const);
    for (const item of list) if (item.alternatives) notes.push([item.alternatives, [item.alternatives.source]]);
    return rendered + (notes.length ? '<div class="wrap"><dl class="pl-facts">' + notes.map(([n, keys]) =>
      '<div><dt>' + show(c, words("Примечание", "Note")) + '</dt><dd><p>' + show(c, n) + '</p>' +
      keys.map(k => '<p class="pl-ref">' + source(c, src(k)) + '</p>').join("") + '</dd></div>').join("") + '</dl></div>' : "");
  };
  const scenes: Scene[] = [{ id: "life", block: "pl-gauranga-life", two: true,
    chapter: words("Жизнь Гауранги Махапрабху", "The life of Gaurāṅga Mahāprabhu"), own: { tab: words("Жизнь", "Life") } }];
  for (const [journey, title] of Object.entries(routes.journeys)) {
    if (!/^[a-z-]+$/.test(journey)) throw new Error("П7: неверный ключ пути");
    scenes.push({ id: "path-" + journey, block: "pl-gauranga-path", two: true,
      chapter: words("Путь Гауранги Махапрабху", "The travels of Gaurāṅga Mahāprabhu"),
      title: words(title.ru, title.en), own: { journey, tab: title } });
  }
  return { scenes, blocks: { "pl-gauranga-life": chronology, "pl-gauranga-path": path } };
}
