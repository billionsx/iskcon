/**
 * Меню Махабхава Дхамы: одно на все страницы. Слово владельца 29.12.2026: «Меню сейчас не по стандарту apple.com ни для мака ни для айфона
 * и айпада. Сделай исключительно по их стандарту интерфейса».
 *
 * Две строки, как у Apple. Верхняя (.gn) стоит в начале страницы и уезжает вместе с ней: знак, разделы, язык; на Маке под пунктом
 * раскрывается лист, на iPhone и iPad меню открывается на весь экран, и часть раскрывается своим листом с шагом назад. Когда верхняя уехала,
 * у края экрана парит строка этой страницы (.ln): имя, «Содержание» и «Далее»; «Содержание» раскрывает её в карточку с семью знаками и главами.
 *
 * Здесь только слова, адреса и разметка строкой: её одинаково берут презентация (../course.tsx), страницы личностей (../persons/build.ts) и любая
 * новая страница. Поведение — menu.client.js, вид — menu.css, мерки — ../standard.css.
 *
 * Какие страницы есть на сайте и в каком разделе они стоят, знает один список: ../pages.ts (SECTIONS и SITE_PAGES). Меню, строка страницы, переход
 * к следующей (nextBar) и указатель внизу строятся из него. Слово владельца 29.12.2026: «Все страницы должны быть связаны со всеми страницами
 * единого сайта mahabhava.com через удобную навигацию в точности apple.com».
 */
import { DHAMA_NAME, DHAMA_PARTS, SECTIONS, SITE_ORDER, SITE_PAGES, pagesOf, sectionOf, type Section, type SitePage } from "../pages";
import { ALL_LANGS, at as siteAt, isMore, isOpen, say, tongueOf, tonguesOf, type AnyLang, type Pair, near as nearest } from "../langs";

import bookWords from "./books.words.json";

type Lang = AnyLang;
/** Адрес страницы; с новых языков (../langs.ts, MORE) на страницу, которой на них ещё нет, ведёт английская. */
const at = (l: Lang, slug = "", hash = ""): string => (isMore(l) && !isOpen(l, slug) ? siteAt("en", slug, hash) : siteAt(l, slug, hash));

export type { Pair };
export interface Link { label: string; href: string; to?: string; hash?: string }

/**
 * Главы семи частей: имя и блок, у которого глава начинается (t — вид блока, fx — его сцена, has — слово внутри). Порядок тот же, что на странице:
 * сверяет tools/dhama/two_langs.cjs. Имена взяты из слов самой страницы.
 */
export interface Chapter { name: Pair; t: string; fx?: string; has?: string }
const v = (en: string, ru: string, fx: string): Chapter => ({ name: [en, ru], t: "vision", fx }), b = (en: string, ru: string, t: string, has?: string): Chapter => ({ name: [en, ru], t, has });
export const CHAPTERS: readonly (readonly Chapter[])[] = [
  [b("The creeper of bhakti", "Лиана бхакти", "path"), v("Two oceans of divine love", "Два океана любви к Богу", "oceans"), v("The lotus of Navadvīpa", "Лотос Навадвипы", "lotuses")],
  [v("Kṛṣṇa’s līlā is happening now", "Кришна Лила прямо сейчас", "wait"), v("The hidden līlā of Kṛṣṇa", "Скрытая Лила Кришны", "hidden"), b("To whom He foretold His coming", "Кому Он открыл Свой приход", "heard"), b("Companions from Goloka", "Спутники из Голоки", "aside")],
  [b("The paramparā and the waves", "Парампара и волны", "tide"), b("The chronology of the paramparā", "Хронология Парампары", "chrono"), b("Rādhā-Dāmodara", "Радха Дамодар", "tale"), b("The unprecedented wave", "Беспрецедентная волна", "wave"), v("Prema in the form of a seed", "Према в форме семени", "seed"), b("Ācārya Śiromaṇi", "Ачарья Широмани", "prophecy"), v("The garland of holy names", "Гирлянда святых имён", "garland")],
  [b("The seven purposes of ISKCON", "Семь целей ИСККОН", "aims"), v("Our beloved spiritual master", "Возлюбленный духовный учитель", "lamps"), b("The story of the manifestation", "История проявления", "chapter", "История проявления"), b("The main Deities", "Главные Божества", "chapter", "В июне 2017"), v("The nitya-rūpa of Govardhana", "Нитья-рупа Говардхана", "hill"), v("Signs of the golden age", "Знаки золотого века", "dawn")],
  [b("The companions of Gaurāṅga Mahāprabhu", "Спутники Гауранги Махапрабху", "chapter", "Спутники Гауранги"), v("The Lord’s expansions and energies", "Экспансии Господа и Его энергии", "candles"), b("The personalities of Mahābhāva Dhāma", "Личности Махабхава Дхамы", "rail", "Личности Махабхава Дхамы"), b("There is nothing else like it in the world", "Такого в мире больше нет", "chapter", "Такого в мире больше нет"), b("Vraja and Māyāpur", "Врадж и Маяпур", "road"), b("Guests of Mahābhāva Dhāma", "Гости Махабхава Дхамы", "guests")],
  [v("The holy name", "Святое имя", "name"), b("The six forms of Kṛṣṇa", "Шесть форм Кришны", "forms"), v("The journey of the soul", "Путешествие души", "journey"), v("Goloka Dhāma", "Голока Дхама", "goloka")],
  [v("The four sampradāyas", "Четыре сампрадаи", "braid"), v("Ten thousand years", "Десять тысяч лет", "years"), v("One tree", "Одно древо", "one")],
];

const UI = {
  menu: ["Menu", "Меню"], close: ["Close", "Закрыть"], back: ["Back", "Назад"], parts: ["Mahābhāva Dhāma", "Махабхава Дхама"], home: ["home", "на главную"], more: ["More pages", "Другие страницы"], open: ["Open the menu", "Открыть меню"],
  photos: ["Photo archive", "Фотоархив"], directory: ["All sections", "Все разделы"], related: ["Related pages", "Связанные страницы"],
  explore: ["Explore", "Содержание"], next: ["Next", "Далее"], over: ["Overview", "На этой странице"], lang: ["Language", "Язык"], feed: ["Latest", "Новое"], stream: ["The Mahābhāva Dhāma feed", "Лента Махабхава Дхамы"], on: ["Next", "Дальше"],
} satisfies Record<string, Pair>;

/** Имя Дхамы в строке страницы и в пути подвала. */
const HOME: Pair = [DHAMA_NAME, DHAMA_NAME];
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
/** Предлог не остаётся в конце строки, а имя не рвётся после инициала. */
const glue = (s: string) => esc(s).replace(/(^|[\s«])([А-Яа-яёЁ]{1,2}|the|a|of|to|in) /gi, "$1$2\u00a0").replace(/(Махабхава|Гауранги) (?=[ДМ])/g, "$1\u00a0").replace(/(Mahābhāva|Gaurāṅga) (?=[DM])/g, "$1\u00a0");
const line = (d: string, w = 1.6) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const LEFT = `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${line("M14.5 4.5L7 12l7.5 7.5", 1.5)}</svg>`, RIGHT = `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${line("M9.5 4.5L17 12l-7.5 7.5", 1.5)}</svg>`;
const GLOBE = `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.1"><circle cx="8" cy="8" r="6.45"/><ellipse cx="8" cy="8" rx="2.9" ry="6.45"/><path d="M1.55 8h12.9M2.5 4.7h11M2.5 11.3h11"/></g></svg>`;
const DOWN = `<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">${line("M1.5 3.2L5 6.7l3.5-3.5", 1.3)}</svg>`, CROSS = `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">${line("M2 2l10 10M12 2L2 12", 1.7)}</svg>`;

export interface Menu {
  /** Язык страницы. */
  l: Lang;
  /** Слаг открытой страницы: «» — главная, другой — адрес из ../pages.ts. */
  here: string;
  /** Адреса этой же страницы на всех языках. Нет — берутся по here: языки, на которых страница открыта (../langs.ts). */
  tongues?: Partial<Record<Lang, string>>;
  /** Имя в строке страницы. Для семи частей и главной берётся само. */
  name?: string;
  /** Полное имя вверху карточки; нет — то же, что name. */
  title?: string;
  /** Места этой страницы: label и hash. Для семи частей и главной берутся сами. */
  places?: Link[];
  /** Свои ссылки этой страницы под местами. Соседние страницы раздела встают за ними сами. */
  more?: Link[];
  /** Страница светлая: верхняя строка, строка страницы и переход к следующей сразу светлые. */
  light?: boolean;
  /** Страница стоит внутри приложения: слева в верхней строке шаг назад. */
  back?: boolean;
}

/** Языки этой страницы и её адреса на них. */
const tongues = (m: Menu): [Lang, string][] => (m.tongues ? ALL_LANGS.filter((x) => m.tongues![x]) : tonguesOf(m.here)).map((x) => [x, m.tongues?.[x] ?? siteAt(x, m.here)]);
/** Открыта ли страница или раздел на языке меню: ссылка на страницу, которой на нём ещё нет, не ставится. */
const has = (l: Lang) => (x: { slug: string }) => isOpen(isMore(l) ? "en" : l, x.slug);
const SHOWN = (l: Lang) => SECTIONS.filter(has(l)), pagesIn = (l: Lang, id: string) => pagesOf(id).filter(has(l)), PAGES = (l: Lang) => SITE_PAGES.filter(x => !x.slug.startsWith("dasa/") && has(l)(x)), ORDER = (l: Lang) => SITE_ORDER.filter(has(l));
const a = (x: Link, cls = "") => `<a${cls ? ` class="${cls}"` : ""} href="${esc(x.href)}"${x.to === undefined ? "" : ` data-to="${esc(x.to)}" data-hash="${esc(x.hash ?? "")}"`}>${glue(x.label)}</a>`;
const place = (l: Lang, slug: string, label: string, hash = ""): Link => ({ label, href: at(l, slug, hash), to: slug, hash });
/** Ссылка на страницу сайта: внутри презентации она меняется без перезагрузки. */
/** Раздел, которого на этом языке ещё нет, открывается по-английски. */
const open = (l: Lang, slug: string) => nearest(l, at("en", slug));
const link = (l: Lang, slug: string, name: Pair, spa?: boolean): Link => (spa ? place(l, slug, say(l, name)) : { label: say(l, name), href: open(l, slug) });
const page = (l: Lang) => (p: SitePage): Link => link(l, p.slug, p.name, p.spa);
/** Три полки. Маршруты не меняются; #books — существующая глава страницы dāsa.
 * Поиск — одна общая точка входа. Избранное, заметки и чтение остаются в своих продуктах. */
export const bookShelves = (l: Lang, search = true): Link[] => [
  { label: bookWords[l][0], href: nearest(l, "/dasa#books") },
  { label: bookWords[l][1], href: open(l, "prabhupada-books") },
  { label: bookWords[l][2], href: open(l, "acharya-books") },
  ...(search ? [{ label: bookWords[l][3], href: open(l, "prabhupada-books/search") }] : []),
];
/** Если биография ещё не переведена, меню даёт прямой доступ к местному изданию.
 * Полка остаётся общей. Язык перехода указан явно, название книги не повторяется на её странице. */
function menuLink(m: Menu, x: Link): string {
  const { l, here } = m;
  if (isOpen(l, "dasa") || x.href !== "/dasa#books") return a(x);
  const shelf = `<a href="${esc(x.href)}"><span>${glue(x.label)} <bdi class="book-lang" lang="en">English</bdi></span></a>`;
  const local = SITE_PAGES.find(p => p.slug === "s-class" && p.slug !== here && isOpen(l, p.slug));
  return local ? `<span role="group" aria-label="${esc(x.label)}">${shelf}<span class="book-local gn-small">${a(page(l)(local))}</span></span>` : shelf;
}
const isBookLeaf = (p: SitePage) => p.under === "books";
const ownBookShelf = (l: Lang, slug: string) => bookShelves(l, false).find(x => x.href === open(l, slug));
/** Действия принадлежат продукту, а не глобальному каталогу. */
const bookActions = (l: Lang, here: string): Link[] => {
  const slugs = here === "prabhupada-books" ? ["prabhupada-books/favorites", "prabhupada-books/notes"] : here === "acharya-books" ? ["acharya-books/works"] : [];
  return slugs.map(slug => SITE_PAGES.find(p => p.slug === slug)).filter((p): p is SitePage => !!p && isOpen(l, p.slug)).map(page(l));
};

/** Страницы раздела, за ними те, о которых в нём уместно напомнить. not — открытая сейчас. */
const near = (l: Lang, s: Section, not = "", minor = true): Link[] => s.id === "books" ? bookShelves(l, minor).filter(x => x.href !== open(l, not)) : [...PAGES(l).filter((p) => p.under === s.id), ...PAGES(l).filter((p) => p.near?.includes(s.id))].filter((p) => p.slug !== not && !isBookLeaf(p) && (minor || !p.minor)).map(page(l));
/** Все страницы сайта вне семи частей. */
const others = (l: Lang): Link[] => [...bookShelves(l), ...SECTIONS.slice(DHAMA_PARTS.length).filter(has(l)).filter(s => s.id !== "books").map((s) => link(l, s.slug, s.title, s.spa)), ...PAGES(l).filter((p) => !p.minor && !isBookLeaf(p)).map(page(l))];
const chapters = (l: Lang, k: number): Link[] => (CHAPTERS[k] ?? []).map((c, i) => place(l, SECTIONS[k].slug, say(l, c.name), String(i + 1)));
/** Тематические группы навигации. Порядок чтения и адреса остаются в pages.ts. */
const GROUPS = [
  { ids: ["dhama", "now", "unprecedented"], name: UI.parts },
  { ids: ["lineage", "everyone"], name: ["Paramparā", "Парампара"] },
  { ids: ["here"], name: ["Personalities", "Личности"] },
  { ids: ["home"], name: ["Goloka", "Голока"] },
  { ids: ["books"], name: ["Books", "Книги"] },
] as const satisfies readonly { ids: readonly string[]; name: Pair }[];
const groups = (l: Lang) => GROUPS.map(g => ({ ...g, sections: SHOWN(l).filter(s => (g.ids as readonly string[]).includes(s.id)) })).filter(g => g.sections.length);
const unique = (xs: readonly Link[]) => xs.filter((x, i) => xs.findIndex(y => y.href === x.href) === i);
const photoLink = (l: Lang): Link => ({ label: say(l, UI.photos), href: nearest(l, siteAt("en", "srila-prabhupada", "photos")) });
const sectionLinks = (l: Lang, s: Section) => s.id === "books" ? bookShelves(l) : unique([link(l, s.slug, s.name, s.spa), ...PAGES(l).filter(p => p.under === s.id).map(page(l)), ...(s.id === "lineage" ? [photoLink(l)] : [])]);
const groupLinks = (l: Lang, ss: readonly Section[]) => unique(ss.flatMap(s => sectionLinks(l, s)));
const feed = (l: Lang): Link[] => [place(l, "", say(l, UI.stream), "feed"), place(l, "", "Instagram", "instagram")];

/** Верхнее меню: тематические группы, под ними прямые ссылки на страницы и главы. */
export function globalBar(m: Menu): string {
  const { l } = m, u = (k: keyof typeof UI) => say(l, UI[k]), gs = groups(l);
  const col = (n: number, head: string, list: Link[], small = false) => list.length ? `<section style="--g:${n}"><h3 style="--i:0">${glue(head)}</h3><ul class="${small ? "gn-small" : "gn-big"}">${list.map((y, j) => `<li style="--i:${j + 1}">${menuLink(m, y)}</li>`).join("")}</ul></section>` : "";
  const item = (g: typeof gs[number], k: number) => {
    const entries = groupLinks(l, g.sections), minor = new Set(PAGES(l).filter(p => p.minor).map(p => open(l, p.slug)));
    const main = g.sections.map((s, n) => {
      const own = s.id === "books" ? bookShelves(l, false) : sectionLinks(l, s).filter(y => !minor.has(y.href));
      const list = (xs: Link[], cls: string, shift: number) => xs.length ? `<ul class="${cls}">${xs.map((y, j) => `<li style="--i:${j + shift}">${a(y)}</li>`).join("")}</ul>` : "";
      return s.id === "books" ? col(n, u("explore"), own) : `<section style="--g:${n}"><h3 style="--i:0">${glue(say(l, s.title))}</h3>${list(own.slice(0, 1), "gn-big", 1)}${list(own.slice(1), "gn-small", 2)}</section>`;
    });
    const chaptersIn = unique(g.sections.flatMap(s => chapters(l, SECTIONS.indexOf(s))));
    const extra = g.sections.some(s => s.id === "books") ? bookShelves(l).slice(3) : unique([...entries.filter(y => minor.has(y.href)), ...g.sections.flatMap(s => near(l, s)).filter(y => !entries.some(z => z.href === y.href))]);
    const title = say(l, g.name), current = g.sections.some(s => sectionOf(m.here)?.id === s.id);
    return `<li class="gn-item" style="--i:${k}"><button type="button" class="gn-top" aria-expanded="false" aria-controls="gn-panel-${k}"${current ? ' data-current="true"' : ""}>${glue(title)}<span class="gn-go" aria-hidden="true">${RIGHT}</span></button><button hidden type="button" class="gn-more" aria-expanded="false" tabindex="-1" aria-label="${esc(u("open"))}">${DOWN}</button>`
      + `<div id="gn-panel-${k}" class="gn-panel" role="group" aria-label="${esc(title)}" inert><div class="gn-cols grouped">${main.join("")}${col(main.length, u("explore"), chaptersIn, true)}${col(main.length + 1, u("more"), extra, true)}${k === 0 ? col(main.length + 2, u("feed"), feed(l), true) : ""}</div></div></li>`;
  };
  const tongue = `<li class="gn-item gn-tongues" style="--i:${gs.length}"><button type="button" class="gn-top" aria-expanded="false" aria-controls="gn-panel-lang" aria-label="${esc(`${u("lang")}: ${tongueOf(l).label}`)}">${GLOBE}<b>${u("lang")}</b><span class="gn-go" aria-hidden="true">${RIGHT}</span></button><button hidden type="button" class="gn-more" aria-expanded="false" tabindex="-1" aria-label="${esc(u("open"))}">${DOWN}</button>`
    + `<div id="gn-panel-lang" class="gn-panel" role="group" aria-label="${u("lang")}" inert><div class="gn-cols tongues"><section style="--g:0"><h3 style="--i:0">${u("lang")}</h3><ul class="gn-big">${tongues(m).map(([x, href], n) => `<li style="--i:${n + 1}"><a class="gn-tongue" href="${esc(href)}" hreflang="${tongueOf(x).tag}" lang="${tongueOf(x).tag}"${x === l ? ` aria-current="true"` : ""}>${tongueOf(x).label}</a></li>`).join("")}</ul></section></div></div></li>`;
  // На узких экранах прямой указатель оставляет путь в два касания: открыть меню, выбрать страницу.
  const directory = `<li class="gn-directory"><h3>${u("directory")}</h3><div>${gs.map(g => `<section><h4>${glue(say(l, g.name))}</h4><ul>${groupLinks(l, g.sections).map(x => `<li>${menuLink(m, x)}</li>`).join("")}</ul></section>`).join("")}</div></li>`;
  return `<header class="gn${m.light ? " lit" : ""}"><div class="gn-bar">${m.back ? `<button type="button" class="gn-exit" aria-label="${u("back")}">${LEFT}</button>` : ""}<a class="gn-mark" href="${at(l, "")}" data-to="" data-hash="" aria-label="ISKCON ${DHAMA_NAME}: ${u("home")}"><i></i></a><button type="button" class="gn-back" aria-label="${u("back")}">${LEFT}</button>`
    + `<nav class="gn-nav" aria-label="${u("parts")}"><ul class="gn-list">${gs.map(item).join("")}${tongue}${directory}</ul></nav>`
    + `<button type="button" class="gn-lang" aria-label="${esc(`${u("lang")}: ${tongueOf(l).label}`)}">${GLOBE}</button><button type="button" class="gn-burger" aria-expanded="false" data-open="${u("menu")}" data-close="${u("close")}" aria-label="${u("menu")}"><i></i><i></i></button></div><div class="gn-sheet" aria-hidden="true"></div><div class="gn-veil" aria-hidden="true"></div></header>`;
}

/** Куда ведёт «Далее»: на следующую страницу по порядку чтения, с последней — к началу. */
const nextOf = (slug: string) => (l: Lang): Link | undefined => {
  const section = sectionOf(slug);
  if (section?.id === "books") {
    const shelves = bookShelves(l, false), current = slug.startsWith("prabhupada-books") ? 1 : slug.startsWith("acharya-books") ? 2 : 0;
    return shelves[(current + 1) % shelves.length];
  }
  const all = ORDER(l), i = all.findIndex(x => x.slug === slug), x = all[(i + 1) % all.length];
  return i < 0 ? undefined : sectionOf(x.slug)?.id === "books" ? bookShelves(l, false)[0] : link(l, x.slug, x.name, x.spa);
};
/**
 * Конец страницы, как у Apple под каждой линейкой (apple.com/iphone: «Explore iPhone», «Shop iPhone», «More from iPhone»): крупно — остальные страницы
 * этого раздела, рядом следующий раздел и другие страницы. Раздел из одной страницы сразу показывает следующие. Первая ссылка — та же, что у «Далее».
 */
export function nextBar(m: Menu): string {
  const { l } = m, own = sectionOf(m.here); if (!own || !SITE_ORDER.some((x) => x.slug === m.here)) return ""; const S = SHOWN(l);
  const whole = (s: Section) => [{ slug: s.slug, name: s.title, spa: s.spa }, ...pagesIn(l, s.id)].filter(has(l)), k = Math.max(0, S.indexOf(own)), i = whole(own).findIndex((x) => x.slug === m.here), ahead = [...whole(own).slice(i + 1), ...whole(own).slice(0, i)];
  const ways = [...(i + 1 < whole(own).length ? [[own, ahead] as const] : []), ...[1, 2].map((d) => S[(k + d) % S.length]).map((s) => [s, whole(s)] as const)].slice(0, 2);
  const shown = new Set([m.here, ...ways.flatMap(([, list]) => list.map((x) => x.slug))]), rest = [...(own.id === "books" ? [] : ahead.map((x) => link(l, x.slug, x.name, x.spa))), ...near(l, own, m.here, false), ...others(l)].filter((x, j, all) => all.findIndex((y) => y.href === x.href) === j && ![...shown].some((s) => at(l, s) === x.href) && !((own.id === "books" || ways.some(([s]) => s.id === "books")) && bookShelves(l).some(b => b.href === x.href))).slice(0, 4);
  const col = (n: number, head: string, list: Link[]) => `<section style="--g:${n}"><h3 style="--i:0">${glue(head)}</h3><ul>${list.map((x, j) => `<li style="--i:${j + 1}">${menuLink(m, x)}</li>`).join("")}</ul></section>`;
  return `<nav class="nx${m.light ? " lit" : ""}"${m.light ? " data-light" : ""} aria-label="${say(l, UI.on)}"><h2>${say(l, UI.on)}</h2><div class="nx-cols">${(own.id === "books" ? col(0, say(l, ["Books","Книги"]), unique([nextOf(m.here)(l)!, ...bookShelves(l)].filter(x => x.href !== open(l, m.here)))) + ways.filter(([s]) => s.id !== "books").slice(0,1).map(([s,list]) => col(1,say(l,s.name),list.map(x => link(l,x.slug,x.name,x.spa)))).join("") : ways.map(([s, list], n) => col(n, say(l, s.name), s.id === "books" ? bookShelves(l) : list.map((x) => link(l, x.slug, x.name, x.spa)))).join(""))}${rest.length ? col(2, say(l, UI.more), rest) : ""}</div></nav>`;
}

/** Строка страницы и карточка, в которую она раскрывается. */
export function localBar(m: Menu): string {
  const { l } = m, u = (k: keyof typeof UI) => say(l, UI[k]), k = DHAMA_PARTS.findIndex((x) => x.slug === m.here), part = DHAMA_PARTS[k], home = m.here === "", own = sectionOf(m.here), after = nextOf(m.here)(l);
  const name = m.name ?? (own ? say(l, own.name) : say(l, HOME)), title = m.title ?? name;
  const localPlaces = m.places ?? (part ? chapters(l, k) : home ? DHAMA_PARTS.map((x) => place(l, "", say(l, x.name), x.id)) : []);
  const places = m.here === "srila-prabhupada" && !localPlaces.some(x => x.href.endsWith("#photos")) ? [...localPlaces, { label: u("photos"), href: "#photos" }] : localPlaces;
  const more = [...(m.more ?? []), ...bookActions(l, m.here), ...(home ? [...others(l), ...feed(l)] : own ? [...(own.slug === m.here ? [] : [ownBookShelf(l, own.slug) ?? link(l, own.slug, own.spa ? own.name : own.title, own.spa)]), ...near(l, own, m.here, false).filter((x) => !m.more?.some((y) => y.href === x.href))] : [])];
  const go = !home && after ? `<a class="ln-go" href="${esc(after.href)}"${after.to === undefined ? "" : ` data-to="${after.to}" data-hash=""`} aria-label="${esc(`${u("next")}: ${after.label}`)}">${u("next")}</a>` : "";
  return `<div class="ln${m.light ? " lit" : ""}" inert><div class="ln-strip${name.length > 14 ? " long" : ""}${name.length > 20 ? " full" : ""}"><a class="ln-name" href="${at(l, m.here)}" data-top>${esc(name)}</a><button type="button" class="ln-open" aria-haspopup="dialog" aria-expanded="false">${u("explore")}</button>${go}</div>`
    + `<div class="ln-card" role="dialog" aria-modal="true" aria-label="${esc(title)}" inert><button type="button" class="ln-close" aria-label="${u("close")}">${CROSS}</button><div class="ln-in">`
    + `<div class="ln-head"><h2>${glue(title)}</h2>${go}</div>${places.length ? `<h3>${u("over")}</h3><ul class="ln-places" style="--rows:${Math.ceil(places.length / 2)}">${places.map((x) => `<li>${a(x)}</li>`).join("")}</ul>` : ""}${more.length ? `<h3>${u("related")}</h3><ul class="ln-more">${unique(more).map((x) => `<li>${menuLink(m, x)}</li>`).join("")}</ul>` : ""}<h3>${u("directory")}</h3><div class="ln-directory">${groups(l).map(g => ({...g, links: groupLinks(l, g.sections).filter(x => x.href !== at(l, m.here) && !more.some(y => y.href === x.href))})).filter(g => g.links.length).map(g => `<section><h4>${glue(say(l, g.name))}</h4><ul>${g.links.map(x => `<li>${menuLink(m, x)}</li>`).join("")}</ul></section>`).join("")}</div></div></div></div><div class="ln-veil" aria-hidden="true"></div>`;
}

/* ── подвал ── */
const SOCIAL: readonly (readonly [string, readonly (readonly [string, string])[]])[] = [["Instagram", ["mahabhava", "gaurangers", "billions.x"].map((x) => [`@${x}`, `https://www.instagram.com/${x}`] as const)], ["Telegram", [["@anudasa", "https://t.me/anudasa"]]]];
/** Слова знака ISKCON целиком: Общество и его Ачарья-основатель. */
const SOCIETY: Pair = ["The International Society for Krishna Consciousness. Founder\u2011Ācārya His Divine Grace A.C.\u00a0Bhaktivedanta Swami Shrila\u00a0Prabhupada", "Международное общество сознания Кришны. Ачарья\u2011основатель Его Божественная Милость Абхай Чаранаравинда Бхактиведанта Свами Шрила\u00a0Прабхупада"];
const TURN = `<svg width="11" height="6" viewBox="0 0 11 6" aria-hidden="true">${line("M0.8 0.7L5.5 5.2L10.2 0.7", 1.2)}</svg>`, STEP = `<svg width="6" height="11" viewBox="0 0 6 11" aria-hidden="true">${line("M0.7 0.8L5.3 5.5L0.7 10.2", 1)}</svg>`;
/**
 * Подвал: один на все страницы, как у Apple. Слово владельца 29.12.2026: «Явно, что этот подвал не по стандарту apple.com».
 * Сверху сноски страницы (notes — готовая разметка: источники, издание), путь к странице, указатель всех страниц сайта в пять столбцов, строка об Обществе, внизу имя и язык.
 * На iPhone и iPad столбцы становятся списком разделов, раздел раскрывается на месте.
 */
export function footBar(m: Menu, notes = ""): string {
  const { l } = m, u = (k: keyof typeof UI) => say(l, UI[k]), own = sectionOf(m.here), top = !own || own.slug === m.here, mine = top ? undefined : SITE_PAGES.find((x) => x.slug === m.here), name = (mine && say(l, mine.name)) ?? m.title ?? (own && say(l, own.name)) ?? m.name ?? say(l, HOME);
  const out = ([label, href]: readonly [string, string]) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  const block = (n: number, head: string, list: string[]) => `<section style="--n:${n}"><h3><button type="button" aria-expanded="false" aria-controls="gf-${n}">${head}${TURN}</button><span>${head}</span></h3><ul id="gf-${n}">${list.map((x) => `<li>${x}</li>`).join("")}</ul></section>`;
  const gs = groups(l), N = gs.length;
  const group = (g: typeof gs[number], j: number) => block(j + 1, glue(say(l, g.name)), unique(g.sections.flatMap(s => [...sectionLinks(l, s), ...chapters(l, SECTIONS.indexOf(s))])).map(x => menuLink(m, x)));
  const news = block(N + 1, u("feed"), feed(l).map(x => a(x))), [insta, tele] = SOCIAL.map(([head, list], j) => block(N + 2 + j, head, list.map(out)));
  const crumb = own && !top ? `<a class="gf-up" href="${open(l, own.slug)}"${own.spa ? ` data-to="${own.slug}" data-hash=""` : ""}>${glue(say(l, own.name))}</a>${STEP}` : "";
  const tongue = ([x, href]: [Lang, string]) => (x === l ? `<span lang="${tongueOf(x).tag}">${tongueOf(x).label}</span>` : `<a class="gf-tongue" href="${esc(href)}" hreflang="${tongueOf(x).tag}" lang="${tongueOf(x).tag}">${tongueOf(x).label}</a>`);
  return `<footer class="gf${m.light ? " lit" : ""}"${m.light ? " data-light" : ""}><div class="gf-in">${notes ? `<div class="gf-notes">${notes}</div>` : ""}`
    + `<nav class="gf-path" aria-label="${esc(name)}"><a class="gf-home" href="${at(l, "")}" data-to="" data-hash="" aria-label="ISKCON ${DHAMA_NAME}: ${u("home")}"><i></i></a>${STEP}${crumb}<span aria-current="page">${glue(name)}</span></nav>`
    + `<nav class="gf-map" aria-label="${u("parts")}">${gs.map(group).join("") + news + insta + tele}</nav>`
    + `<p class="gf-society">${esc(say(l, SOCIETY))}</p><div class="gf-end"><p>ISKCON ${DHAMA_NAME}</p><p class="gf-lang">${tongues(m).map(tongue).join("")}</p></div></div></footer>`;
}
