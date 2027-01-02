/**
 * Шапка страницы для поисковика и мессенджера: главный адрес, языки, хлебные крошки и данные schema.org. Один сборщик на все страницы сайта.
 * Шаблоны страниц ставят только <title>, описание и снимок превью. canonical, hreflang и og:locale они могут не ставить: чужие здесь снимаются
 * и пишутся заново по списку языков, поэтому новый язык появляется во всех шапках сам.
 * Факты берутся из тех же записей, что и страница: имена, годы, авторы. Здесь ничего не сочиняется.
 */
import { ROUTES, url as canonicalUrl } from "../routes";
import { DHAMA_NAME, SECTIONS, sectionOf, sitePage } from "../dhama/pages";
import { personaAt } from "../dhama/persons/address";
import { BOOK_NAME, bookAt, bookFiles } from "../dhama/book/address";
import { ACHARYAS, KINDS, WORKS, worksAt } from "../library/acharya/works";
import { titleOf } from "../library/acharya/native";
import { libraryRoad } from "../library/seo";
import { ALL_LANGS, LANGS, LANG_LIST, isOpen as openIn, say, tongueOf, type Lang } from "../dhama/langs";
import { join, split } from "./langs";
import { twinsOf, type Hint } from "./policy";
import verification from "./verification.json";

type Ld = Record<string, unknown>;
interface Seen { title: string; about: string; image: string; heading: string }
const abs = (p: string) => canonicalUrl(p.split("/").map((x) => encodeURIComponent(decodeURIComponent(x))).join("/"));
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const un = (s: string) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
/** Только публичные значения content, не полная разметка и не ключи доступа. */
const checks = ["google-site-verification", "yandex-verification", "msvalidate.01"] as const;
export function verificationTags(path: string, values: Partial<typeof verification> = verification): string {
  if (path !== "/") return "";
  return checks.map(name => {
    const value = values[name]?.trim();
    return value ? `<meta name="${name}" content="${esc(value)}">` : "";
  }).join("");
}

/** Имя страницы без имени сайта в конце. */
const short = (s: string) => s.replace(/[.।] (?:Mahābhāva Dhāma|Махабхава Дхама|महाभाव धाम|মহাভাব ধাম)$/, "");
export const ldTag = (x: unknown) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`;

const SITE_URL = canonicalUrl(ROUTES.home());
const SITE = SITE_URL + "#website", ORG = SITE_URL + "#organization", NAMES = ["Махабхава Дхама", "Mahabhava Dhama"];
const person = (name: string, slug?: string, l: Lang = "en"): Ld => ({ "@type": "Person", name, ...(slug ? { url: abs(join(l, "/" + slug)) } : {}) });
const YEAR = /^\d{4}$/;

/** Дорога к странице: раздел и страница внутри него. */
function road(bare: string, l: Lang, title: string): [name: string, bare: string][] {
  const w = worksAt(bare)?.page, one = w?.id ? WORKS.find((x) => x.id === w.id) : undefined, books = SECTIONS.find((s) => s.id === "books")!;
  if (w) {
    const all = sitePage("acharya-books/works")!, up = one?.in ? WORKS.find((x) => x.id === one.in) : undefined;
    return [[say(l, books.name), "/" + books.slug], [say(l, all.name), "/" + all.slug], ...(up ? [[titleOf(up, l), `/acharya-books/works/${up.id}`] as [string, string]] : []), ...(one ? [[titleOf(one, l), bare] as [string, string]] : [])];
  }
  const slug = bare.slice(1), sec = sectionOf(slug), page = sitePage(slug); if (!sec) return libraryRoad(join(l, bare)) ?? [[short(title), bare]];
  const own: [string, string] = [page ? say(l, page.name) : say(l, sec.name), bare], head = slug.includes("/") ? sitePage(slug.split("/")[0]) : undefined, up = head?.slug === sec.slug ? undefined : head;
  return sec.slug === slug ? [own] : [[say(l, sec.name), "/" + sec.slug], ...(up ? [[say(l, up.name), "/" + up.slug] as [string, string]] : []), own];
}
/** О чём страница: личность, книга, труд. Книги библиотеки ставят свои данные сами (library/seo.ts). */
function subject(path: string, l: Lang, s: Seen): Ld | null {
  const hit = personaAt(path); if (hit?.kind === "page") {
    const h = hit.head, names = [...new Set(Object.values(h.name).concat(Object.values(h.short)))].filter((x) => x !== h.name[hit.lang]);
    return { "@type": sitePage(h.slug)?.kind === "acharya" ? "Person" : "Thing", name: h.name[hit.lang], alternateName: names, image: s.image, url: abs(path), description: s.about };
  }
  if (path === join(l, "/dasa")) return { "@type": "Person", name: "dāsa", url: abs(path), description: s.about };
  if (path.startsWith(join(l, "/dasa/")) && bookAt(path)?.page) return { "@type": "Article", author: person("dāsa", "dasa", l), url: abs(path), description: s.about };
  if (path === join(l, "/s-class")) return { "@type": "Book", name: "В рай на S-class’e", inLanguage: "ru", datePublished: "2016", isbn: "978-5-906871-32-9", image: s.image, url: abs(path), author: [person("Олег Калашников"), person("Евгений Иванов")], publisher: { "@type": "Organization", name: "Перо" } };
  const book = bookAt(path); if (book?.page) {
    const at = canonicalUrl(`${bookFiles(book.lang!)}/GAURANGA`);
    return { "@type": "Book", "@id": abs(join(l, "/gauranga-book")) + "#book", name: BOOK_NAME[book.lang!], author: person("dāsa", l === "en" || l === "ru" ? "dasa" : undefined, l), inLanguage: LANGS[l].tag, bookFormat: "https://schema.org/EBook", isAccessibleForFree: true, image: s.image, url: abs(join(l, "/gauranga-book")), encoding: [["epub", "application/epub+zip"], ["pdf", "application/pdf"]].map(([x, t]) => ({ "@type": "MediaObject", contentUrl: `${at}.${x}`, encodingFormat: t })) };
  }
  const w = worksAt(path)?.page, one = w?.id ? WORKS.find((x) => x.id === w.id) : undefined; if (one && w) {
    const own = w.lang, up = one.in ? WORKS.find((x) => x.id === one.in) : undefined, who = ACHARYAS[one.by], kind = KINDS.find((x) => x[0] === one.kind)!;
    return { "@type": one.kind === "chapter" ? "Chapter" : one.kind === "article" ? "Article" : one.kind === "book" || one.kind === "commentary" || one.kind === "songs" ? "Book" : "CreativeWork", name: titleOf(one, own), ...(one.title.en !== titleOf(one, own) ? { alternateName: one.title.en } : {}), ...(one.kind === "article" ? { headline: titleOf(one, own) } : {}), genre: kind[1][own], author: person(who.name[own], who.slug, l), ...(YEAR.test(one.year ?? "") ? { datePublished: one.year } : {}), ...(one.lang?.length ? { inLanguage: one.lang } : {}), ...(up ? { isPartOf: { "@type": "Book", name: titleOf(up, own), url: abs(join(l, `/acharya-books/works/${up.id}`)) } } : {}), url: abs(path) };
  }
  return null;
}
function graph(path: string, s: Seen, way0?: Hint["way"]): Ld {
  const { l, t, bare } = split(path), url = abs(path), name = short(s.title), list: Ld[] = [];
  const org: Ld = { "@type": "Organization", "@id": ORG, name: DHAMA_NAME, alternateName: NAMES, url: SITE_URL, logo: { "@type": "ImageObject", url: canonicalUrl(ROUTES.siteIcon()), width: 512, height: 512 }, foundingDate: "2009" };
  const site: Ld = { "@type": "WebSite", "@id": SITE, name: DHAMA_NAME, alternateName: NAMES, url: SITE_URL, inLanguage: LANG_LIST.filter((x) => openIn(x, "")).map((x) => LANGS[x].tag), publisher: { "@id": ORG } };
  const what = subject(path, l, s), many = bare === "/disciples" || bare === "/acharya-books/works" || bare === "/prabhupada-books" || bare === "/acharya-books";
  const page: Ld = { "@type": many ? "CollectionPage" : "WebPage", "@id": url + "#page", url, name, description: s.about, inLanguage: t.tag, isPartOf: { "@id": SITE }, ...(s.image ? { primaryImageOfPage: { "@type": "ImageObject", url: s.image } } : {}) };
  if (bare === "/") { page.about = { "@id": ORG }; list.push(site, org, page); return { "@context": "https://schema.org", "@graph": list }; }
  const way: [string, string][] = [[DHAMA_NAME, "/"], ...(way0 ?? road(bare, l, s.title))];
  if (!way0 && bare.startsWith("/dasa/") && bookAt(path)?.page && s.heading) way[way.length - 1] = [s.heading, bare];
  page.breadcrumb = { "@id": url + "#way" }; if (what) page.mainEntity = what;
  list.push({ "@type": "WebSite", "@id": SITE, name: DHAMA_NAME, url: SITE_URL }, page, { "@type": "BreadcrumbList", "@id": url + "#way", itemListElement: way.map(([n, b], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: abs(join(l, b)) })) });
  return { "@context": "https://schema.org", "@graph": list };
}

/** Ставит шапку на страницу по её адресу. hint — что о своём месте знает библиотека. */
export function dress(look: HTMLRewriter, path: string, hint: Hint): void {
  type Handler = Parameters<HTMLRewriter["on"]>[1];
  const seen: Seen = { title: "", about: "", image: "", heading: "" }, twins = hint.twins ?? twinsOf(path), first = twins.en ?? Object.values(twins)[0], drop: Handler = { element(el) { el.remove(); } };
  // Сохраняем редакторское описание обложки на RU/EN странице книги.
  const keepImageAlt = path === "/s-class" || path === "/ru/s-class";
  let imageAltKept = false;
  const { t } = split(path), ogs = Object.keys(twins).map((x) => ALL_LANGS.map(tongueOf).find((y) => y.tag === x)!.og), take = (k: keyof Seen): Handler => ({ element(el) { seen[k] ||= un(el.getAttribute("content") ?? ""); } });
  if (path === "/") for (const name of checks) look.on(`meta[name="${name}"]`, drop);
  look.on("head > title", { text(x: { text: string }) { seen.title += x.text; } })
    .on('meta[name="description"]', take("about")).on('meta[property="og:image"]', take("image")).on('meta[property="og:title"]', take("heading"))
    .on('link[rel="canonical"]', drop).on("link[hreflang]", drop).on('meta[property^="og:locale"]', drop).on('meta[property^="og:image:"]', { element(el) {
      if (keepImageAlt && !imageAltKept && el.getAttribute("property") === "og:image:alt" && el.getAttribute("content")?.trim()) { imageAltKept = true; return; }
      el.remove();
    } })
    .on("head", { element(el) { el.onEndTag((end) => {
      seen.title = un(seen.title).trim();
      const langs = Object.entries(twins).length > 1 ? [...Object.entries(twins), ["x-default", first]] : [];
      end.before([
        verificationTags(path),
        `<link rel="canonical" href="${esc(abs(path))}">`,
        ...langs.map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${esc(abs(p))}">`),
        `<meta property="og:locale" content="${t.og}">`, ...ogs.filter((x) => x !== t.og).map((x) => `<meta property="og:locale:alternate" content="${x}">`),
        /* снимки превью всех открытых страниц одного размера: persona/share, share/, книга */
        ...(/\/share[-/.]/.test(seen.image) ? [`<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`] : []),
        ...(!imageAltKept ? [`<meta property="og:image:alt" content="${esc(short(seen.title))}">`] : []),
        ldTag(graph(path, seen, hint.way)),
      ].join(""), { html: true });
    }); } });
}
