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
import { DHAMA_NAME, DHAMA_PARTS, SECTIONS, SITE_ORDER, SITE_PAGES, pagesOf, sectionOf, type Pair, type Section, type SitePage } from "../pages";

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
  [b("The paramparā and the waves", "Парампара и волны", "tide"), b("Rādhā-Dāmodara", "Радха Дамодар", "tale"), b("The unprecedented wave", "Беспрецедентная волна", "wave"), v("Prema in the form of a seed", "Према в форме семени", "seed"), b("Ācārya Śiromaṇi", "Ачарья Широмани", "prophecy"), v("The garland of holy names", "Гирлянда святых имён", "garland")],
  [b("The seven purposes of ISKCON", "Семь целей ИСККОН", "aims"), v("Our beloved spiritual master", "Возлюбленный духовный учитель", "lamps"), b("The story of the manifestation", "История проявления", "chapter", "История проявления"), b("The main Deities", "Главные Божества", "chapter", "В июне 2017"), v("The nitya-rūpa of Govardhana", "Нитья-рупа Говардхана", "hill"), v("Signs of the golden age", "Знаки золотого века", "dawn")],
  [b("The companions of Gaurāṅga Mahāprabhu", "Спутники Гауранги Махапрабху", "chapter", "Спутники Гауранги"), v("The Lord’s expansions and energies", "Экспансии Господа и Его энергии", "candles"), b("The personalities of Mahābhāva Dhāma", "Личности Махабхава Дхамы", "rail", "Личности Махабхава Дхамы"), b("There is nothing else like it in the world", "Такого в мире больше нет", "chapter", "Такого в мире больше нет"), b("Vraja and Māyāpur", "Врадж и Маяпур", "road"), b("Guests of Mahābhāva Dhāma", "Гости Махабхава Дхамы", "guests")],
  [v("The holy name", "Святое имя", "name"), b("The six forms of Kṛṣṇa", "Шесть форм Кришны", "forms"), v("The journey of the soul", "Путешествие души", "journey"), v("Goloka Dhāma", "Голока Дхама", "goloka")],
  [v("The four sampradāyas", "Четыре сампрадаи", "braid"), v("Ten thousand years", "Десять тысяч лет", "years"), v("One tree", "Одно древо", "one")],
];

const UI = {
  menu: ["Menu", "Меню"], close: ["Close", "Закрыть"], back: ["Back", "Назад"], parts: ["Mahābhāva Dhāma", "Махабхава Дхама"], home: ["home", "на главную"], more: ["More pages", "Другие страницы"], open: ["Open the menu", "Открыть меню"],
  explore: ["Explore", "Содержание"], next: ["Next", "Далее"], over: ["Overview", "На этой странице"], lang: ["Читать по-русски", "Read in English"], feed: ["Latest", "Новое"], on: ["Next", "Дальше"],
} satisfies Record<string, Pair>;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
/** Предлог не остаётся в конце строки, а имя не рвётся после инициала. */
const glue = (s: string) => esc(s).replace(/(^|[\s«])([А-Яа-яёЁ]{1,2}|the|a|of|to|in) /gi, "$1$2\u00a0").replace(/(Махабхава|Гауранги) (?=[ДМ])/g, "$1\u00a0").replace(/(Mahābhāva|Gaurāṅga) (?=[DM])/g, "$1\u00a0");
const line = (d: string, w = 1.6) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const LEFT = `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${line("M14.5 4.5L7 12l7.5 7.5", 1.5)}</svg>`, RIGHT = `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${line("M9.5 4.5L17 12l-7.5 7.5", 1.5)}</svg>`;
const DOWN = `<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">${line("M1.5 3.2L5 6.7l3.5-3.5", 1.3)}</svg>`, CROSS = `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">${line("M2 2l10 10M12 2L2 12", 1.7)}</svg>`;

export interface Menu {
  /** 0 — английская страница, 1 — русская. */
  l: 0 | 1;
  /** Слаг открытой страницы: «» — главная, другой — адрес из ../pages.ts. */
  here: string;
  /** Адрес этой же страницы на другом языке. */
  other: string;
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

const at = (l: 0 | 1, slug: string, hash = "") => (((l ? "/ru" : "") + (slug ? "/" + slug : "") || "/") + (hash ? "#" + hash : ""));
const a = (x: Link, cls = "") => `<a${cls ? ` class="${cls}"` : ""} href="${esc(x.href)}"${x.to === undefined ? "" : ` data-to="${esc(x.to)}" data-hash="${esc(x.hash ?? "")}"`}>${glue(x.label)}</a>`;
const place = (l: 0 | 1, slug: string, label: string, hash = ""): Link => ({ label, href: at(l, slug, hash), to: slug, hash });
/** Ссылка на страницу сайта: внутри презентации она меняется без перезагрузки. */
const link = (l: 0 | 1, slug: string, name: Pair, spa?: boolean): Link => (spa ? place(l, slug, name[l]) : { label: name[l], href: at(l, slug) });
const page = (l: 0 | 1) => (p: SitePage): Link => link(l, p.slug, p.name, p.spa);
/** Страницы раздела, за ними те, о которых в нём уместно напомнить. not — открытая сейчас. */
const near = (l: 0 | 1, s: Section, not = "", minor = true): Link[] => [...SITE_PAGES.filter((p) => p.under === s.id), ...SITE_PAGES.filter((p) => p.near?.includes(s.id))].filter((p) => p.slug !== not && (minor || !p.minor)).map(page(l));
/** Все страницы сайта вне семи частей. */
const others = (l: 0 | 1): Link[] => [...SECTIONS.slice(DHAMA_PARTS.length).map((s) => link(l, s.slug, s.title, s.spa)), ...SITE_PAGES.filter((p) => !p.minor).map(page(l))];
const chapters = (l: 0 | 1, k: number): Link[] => (CHAPTERS[k] ?? []).map((c, i) => place(l, SECTIONS[k].slug, c.name[l], String(i + 1)));
/**
 * Столбцы листа, как у Apple: крупно — страницы раздела, рядом мелко — главы, соседние страницы, новое. Раздел из одной страницы показывает крупно её главы.
 * Поэтому все страницы раздела видны сразу, как только он раскрыт.
 */
const sheet = (l: 0 | 1, s: Section, k: number): { big: Link[]; small: [head: string, list: Link[]][] } => {
  const pages = pagesOf(s.id).map(page(l)), parts = chapters(l, k), big = [link(l, s.slug, s.title, s.spa), ...(pages.length ? pages : parts)], rest = near(l, s).filter((x) => !big.some((y) => y.href === x.href));
  return { big, small: ([[UI.explore[l], pages.length ? parts : []], [UI.more[l], rest], [UI.feed[l], feed(l)]] as [string, Link[]][]).filter(([, list]) => list.length) };
};
const feed = (l: 0 | 1): Link[] => [place(l, "", ["The Mahābhāva Dhāma feed", "Лента Махабхава Дхамы"][l], "feed"), place(l, "", "Instagram", "instagram")];

/** Верхняя строка: знак, разделы, язык, две черты. На iPhone и iPad список разделов становится меню на весь экран. */
export function globalBar(m: Menu): string {
  const { l } = m, u = (k: keyof typeof UI) => UI[k][l];
  const item = (x: Section, k: number) => {
    const { big, small } = sheet(l, x, k), to = x.spa ? ` data-to="${x.slug}" data-hash=""` : "";
    const g = (n: number, head: string, list: Link[]) => `<section style="--g:${n}"><h3 style="--i:0">${head}</h3><ul class="gn-small">${list.map((y, j) => `<li style="--i:${j + 1}">${a(y)}</li>`).join("")}</ul></section>`;
    return `<li class="gn-item" style="--i:${k}"><a class="gn-top" href="${at(l, x.slug)}"${to}${m.here === x.slug ? ` aria-current="page"` : ""}>${glue(x.name[l])}<span class="gn-go" aria-hidden="true">${RIGHT}</span></a><button type="button" class="gn-more" aria-expanded="false" aria-label="${esc(`${u("open")}: ${x.name[l]}`)}">${DOWN}</button>`
      + `<div class="gn-panel" role="group" aria-label="${esc(x.name[l])}"><div class="gn-cols"><section style="--g:0"><h3 style="--i:0">${glue(x.name[l])}</h3><ul class="gn-big">${big.map((y, n) => `<li style="--i:${n + 1}">${a(y)}</li>`).join("")}</ul></section>`
      + small.map(([head, list], n) => g(n + 1, head, list)).join("") + `</div></div></li>`;
  };
  return `<header class="gn${m.here ? "" : " deep"}${m.light ? " lit" : ""}"><div class="gn-bar">${m.back ? `<button type="button" class="gn-exit" aria-label="${u("back")}">${LEFT}</button>` : ""}<a class="gn-mark" href="${at(l, "")}" data-to="" data-hash="" aria-label="ISKCON ${DHAMA_NAME}: ${u("home")}"><i></i></a><button type="button" class="gn-back" aria-label="${u("back")}">${LEFT}</button>`
    + `<nav class="gn-nav" aria-label="${u("parts")}"><ul class="gn-list">${SECTIONS.map(item).join("")}</ul></nav>`
    + `<a class="gn-lang" href="${esc(m.other)}" hreflang="${l ? "en" : "ru"}" lang="${l ? "en" : "ru"}" aria-label="${u("lang")}">${l ? "EN" : "RU"}</a><button type="button" class="gn-burger" aria-expanded="false" data-open="${u("menu")}" data-close="${u("close")}" aria-label="${u("menu")}"><i></i><i></i></button></div><div class="gn-sheet" aria-hidden="true"></div><div class="gn-veil" aria-hidden="true"></div></header>`;
}

/** Куда ведёт «Далее»: на следующую страницу по порядку чтения, с последней — к началу. */
const nextOf = (slug: string) => (l: 0 | 1): Link | undefined => { const i = SITE_ORDER.findIndex((x) => x.slug === slug), x = SITE_ORDER[(i + 1) % SITE_ORDER.length]; return i < 0 ? undefined : link(l, x.slug, x.name, x.spa); };
/**
 * Конец страницы, как у Apple под каждой линейкой (apple.com/iphone: «Explore iPhone», «Shop iPhone», «More from iPhone»): крупно — остальные страницы
 * этого раздела, рядом следующий раздел и другие страницы. Раздел из одной страницы сразу показывает следующие. Первая ссылка — та же, что у «Далее».
 */
export function nextBar(m: Menu): string {
  const { l } = m, own = sectionOf(m.here); if (!own || !SITE_ORDER.some((x) => x.slug === m.here)) return "";
  const whole = (s: Section) => [{ slug: s.slug, name: s.title, spa: s.spa }, ...pagesOf(s.id)], k = SECTIONS.indexOf(own), i = whole(own).findIndex((x) => x.slug === m.here), ahead = [...whole(own).slice(i + 1), ...whole(own).slice(0, i)];
  const ways = [...(i + 1 < whole(own).length ? [[own, ahead] as const] : []), ...[1, 2].map((d) => SECTIONS[(k + d) % SECTIONS.length]).map((s) => [s, whole(s)] as const)].slice(0, 2);
  const shown = new Set([m.here, ...ways.flatMap(([, list]) => list.map((x) => x.slug))]), rest = [...ahead.map((x) => link(l, x.slug, x.name, x.spa)), ...near(l, own, m.here, false), ...others(l)].filter((x, j, all) => all.findIndex((y) => y.href === x.href) === j && ![...shown].some((s) => at(l, s) === x.href)).slice(0, 4);
  const col = (n: number, head: string, list: Link[]) => `<section style="--g:${n}"><h3 style="--i:0">${glue(head)}</h3><ul>${list.map((x, j) => `<li style="--i:${j + 1}">${a(x)}</li>`).join("")}</ul></section>`;
  return `<nav class="nx${m.light ? " lit" : ""}" data-light aria-label="${UI.on[l]}"><h2>${UI.on[l]}</h2><div class="nx-cols">${ways.map(([s, list], n) => col(n, s.name[l], list.map((x) => link(l, x.slug, x.name, x.spa)))).join("")}${rest.length ? col(2, UI.more[l], rest) : ""}</div></nav>`;
}

/** Строка страницы и карточка, в которую она раскрывается. */
export function localBar(m: Menu): string {
  const { l } = m, u = (k: keyof typeof UI) => UI[k][l], k = DHAMA_PARTS.findIndex((x) => x.slug === m.here), part = DHAMA_PARTS[k], home = m.here === "", own = sectionOf(m.here), after = nextOf(m.here)(l);
  const name = m.name ?? own?.name[l] ?? DHAMA_NAME, title = m.title ?? name;
  const places = m.places ?? (part ? chapters(l, k) : home ? DHAMA_PARTS.map((x) => place(l, "", x.name[l], x.id)) : []);
  const more = [...(m.more ?? []), ...(home ? [...others(l), ...feed(l)] : own ? [...(own.slug === m.here ? [] : [link(l, own.slug, own.spa ? own.name : own.title, own.spa)]), ...near(l, own, m.here, false).filter((x) => !m.more?.some((y) => y.href === x.href))] : [])];
  const go = !home && after ? `<a class="ln-go" href="${esc(after.href)}"${after.to === undefined ? "" : ` data-to="${after.to}" data-hash=""`} aria-label="${esc(`${u("next")}: ${after.label}`)}">${u("next")}</a>` : "";
  return `<div class="ln${m.light ? " lit" : ""}" inert><div class="ln-strip${name.length > 14 ? " long" : ""}${name.length > 20 ? " full" : ""}"><a class="ln-name" href="${at(l, m.here)}" data-top>${esc(name)}</a><button type="button" class="ln-open" aria-haspopup="dialog" aria-expanded="false">${u("explore")}</button>${go}</div>`
    + `<div class="ln-card" role="dialog" aria-modal="true" aria-label="${esc(title)}" inert><button type="button" class="ln-close" aria-label="${u("close")}">${CROSS}</button><div class="ln-in">`
    + `<div class="ln-head"><h2>${glue(title)}</h2>${go}</div>${places.length ? `<h3>${u("over")}</h3><ul class="ln-places" style="--rows:${Math.ceil(places.length / 2)}">${places.map((x) => `<li>${a(x)}</li>`).join("")}</ul>` : ""}${more.length ? `<ul class="ln-more">${more.map((x) => `<li>${a(x)}</li>`).join("")}</ul>` : ""}</div></div></div><div class="ln-veil" aria-hidden="true"></div>`;
}

/* ── подвал ── */
const SOCIAL: readonly (readonly [string, readonly (readonly [string, string])[]])[] = [["Instagram", ["mahabhava", "gaurangers", "billions.x"].map((x) => [`@${x}`, `https://www.instagram.com/${x}`] as const)], ["Telegram", [["@anudasa", "https://t.me/anudasa"]]]];
/** Слова знака ISKCON целиком: Общество и его Ачарья-основатель. */
const SOCIETY: Pair = ["The International Society for Krishna Consciousness. Founder\u2011Ācārya His Divine Grace A.C.\u00a0Bhaktivedanta Swami Shrila\u00a0Prabhupada", "Международное общество сознания Кришны. Ачарья\u2011основатель Его Божественная Милость Абхай Чаранаравинда Бхактиведанта Свами Шрила\u00a0Прабхупада"];
/** Тема страницы: белая, чёрная или как на устройстве. Имена как в iOS. */
const TONES: readonly Pair[] = [["Appearance", "Оформление"], ["Light", "Светлое"], ["Dark", "Тёмное"], ["Auto", "Авто"]];
/** Тема до первой отрисовки: выбор человека, иначе настройка устройства. Тот же ключ и те же правила, что в src/theme.ts и index.html. */
export const TONE_FIRST = `<script>try{var p=localStorage.getItem("ol-theme"),d=matchMedia("(prefers-color-scheme: dark)").matches,t=p==="light"||p==="dark"?p:d?"dark":"light";document.documentElement.dataset.theme=t;document.querySelector('meta[name="theme-color"]').content=t==="dark"?"#000000":"#ffffff"}catch(e){}</script>`;
const TURN = `<svg width="11" height="6" viewBox="0 0 11 6" aria-hidden="true">${line("M0.8 0.7L5.5 5.2L10.2 0.7", 1.2)}</svg>`, STEP = `<svg width="6" height="11" viewBox="0 0 6 11" aria-hidden="true">${line("M0.7 0.8L5.3 5.5L0.7 10.2", 1)}</svg>`;
/**
 * Подвал: один на все страницы, как у Apple. Слово владельца 29.12.2026: «Явно, что этот подвал не по стандарту apple.com».
 * Сверху сноски страницы (notes — готовая разметка: источники, издание), путь к странице, указатель всех страниц сайта в пять столбцов, строка об Обществе, внизу имя и язык.
 * На iPhone и iPad столбцы становятся списком разделов, раздел раскрывается на месте.
 */
export function footBar(m: Menu, notes = ""): string {
  const { l } = m, u = (k: keyof typeof UI) => UI[k][l], own = sectionOf(m.here), top = !own || own.slug === m.here, name = (top ? undefined : SITE_PAGES.find((x) => x.slug === m.here)?.name[l]) ?? m.title ?? own?.name[l] ?? m.name ?? DHAMA_NAME;
  const out = ([label, href]: readonly [string, string]) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  const block = (n: number, head: string, list: string[]) => `<section style="--n:${n}"><h3><button type="button" aria-expanded="false" aria-controls="gf-${n}">${head}${TURN}</button><span>${head}</span></h3><ul id="gf-${n}">${list.map((x) => `<li>${x}</li>`).join("")}</ul></section>`;
  /* раздел указателя: его страница, все страницы внутри него, главы */
  const part = (j: number) => { const s = SECTIONS[j]; return block(j + 1, glue(s.name[l]), [link(l, s.slug, s.title, s.spa), ...SITE_PAGES.filter((p) => p.under === s.id).map(page(l)), ...chapters(l, j)].map((x) => a(x))); }, N = SECTIONS.length;
  const news = block(N + 1, u("feed"), feed(l).slice(0, 1).map((x) => a(x))), [insta, tele] = SOCIAL.map(([head, list], j) => block(N + 2 + j, head, list.map(out)));
  const crumb = own && !top ? `<a class="gf-up" href="${at(l, own.slug)}"${own.spa ? ` data-to="${own.slug}" data-hash=""` : ""}>${glue(own.name[l])}</a>${STEP}` : "";
  const tongue = (i: 0 | 1, word: string, code: string) => (i === l ? `<span lang="${code}">${word}</span>` : `<a class="gf-tongue" href="${esc(m.other)}" hreflang="${code}" lang="${code}">${word}</a>`);
  const tones = `<fieldset class="gf-theme"><legend>${TONES[0][l]}</legend>${(["light", "dark", "auto"] as const).map((v, j) => `<label><input type="radio" name="gf-theme" value="${v}"><span>${TONES[j + 1][l]}</span></label>`).join("")}</fieldset>`;
  return `<footer class="gf" data-light><div class="gf-in">${notes ? `<div class="gf-notes">${notes}</div>` : ""}`
    + `<nav class="gf-path" aria-label="${esc(name)}"><a class="gf-home" href="${at(l, "")}" data-to="" data-hash="" aria-label="ISKCON ${DHAMA_NAME}: ${u("home")}"><i></i></a>${STEP}${crumb}<span aria-current="page">${glue(name)}</span></nav>`
    + `<nav class="gf-map" aria-label="${u("parts")}">${[part(0) + part(1), part(2) + news, part(3) + part(7), part(4) + insta, part(5) + part(6) + tele].map((x) => `<div>${x}</div>`).join("")}</nav>`
    + `<div class="gf-tones"><p class="gf-society">${esc(SOCIETY[l])}</p>${tones}</div><div class="gf-end"><p>ISKCON ${DHAMA_NAME}</p><p class="gf-lang">${tongue(0, "English", "en")}${tongue(1, "Русский", "ru")}</p></div></div></footer>`;
}
