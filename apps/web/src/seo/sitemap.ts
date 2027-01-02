/**
 * robots.txt и карта сайта. Собираются из тех же списков, по которым живут страницы: новая страница попадает в карту сама.
 * В карту идут только открытые страницы (policy.ts) и только языки, на которых страница есть.
 */
import { ROUTES, SITE_HOST, url as canonicalUrl } from "../routes";
import { noteSlugs } from "../dhama/langs";
import { AUDIO_SLUGS } from "../dhama/audio/address";
import { CHRONO, DHAMA_SLUGS } from "../dhama/pages";
import { HEADS } from "../dhama/persons/heads";
import { at as addressOf, tongueOf, tonguesOf } from "../dhama/langs";
import { textBooks, textMap } from "../library/seo";
import { WORKS, worksAt } from "../library/acharya/works";
import dates from "./lastmod.json";
import { split } from "./langs";
import { libraryBooks, placeAt } from "../library/server";
import { isOpen } from "./policy";

type Store = Parameters<typeof textMap>[1];

/** Одна страница на всех её языках: тег языка → адрес. */
export type Twins = Record<string, string>;
const each = (slug: string): Twins => Object.fromEntries(tonguesOf(slug).map((l) => [tongueOf(l).tag, addressOf(l, slug)]));   // языки, на которых страница открыта: src/dhama/langs.ts

export const MAPS: Record<string, () => Twins[]> = {
  pages: () => [
    each(""), ...DHAMA_SLUGS.map(each), ...HEADS.filter((h) => h.status === "live").map((h) => each(h.slug)),
    each("dasa"), ...noteSlugs.map(x => each("dasa/" + x)), each("disciples"), each("srila-prabhupada/photos"), each(CHRONO), each("s-class"), each("gauranga-book"), each("gauranga-book/read"),
  ],
  audio: () => AUDIO_SLUGS.map(each),
  books: () => libraryBooks(),
  works: () => [each("acharya-books/works"), ...WORKS.map((w) => each(`acharya-books/works/${w.id}`)).filter((x) => worksAt(x.en)?.page?.open)],
};

const xml = (body: string) => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
const at = (p: string) => canonicalUrl(p === "/" ? "/" : p.split("/").map(encodeURIComponent).join("/"));
const revisions = new Map(Object.entries(dates.revisions));
const pages = new Map(Object.entries(dates.pages));

/** Дата именно открытой версии. Неизвестный выпуск не наследует старую дату или часы сборки. */
export function modified(path: string): string | undefined {
  const { slug } = split(path);
  const page = pages.get(slug);
  if (page) return page;
  const item = placeAt(path);
  if (!item?.book) return;
  const { lang, book, side } = item;
  const edition = side.ready[lang][book.id];
  return edition && revisions.get(`${lang}/${book.id}/${edition.rev}`);
}
function lastmod(p: string): string {
  const day = modified(p);
  return day ? `<lastmod>${day}</lastmod>` : "";
}
const entry = (x: Twins) => {
  const live = Object.entries(x).filter(([, p]) => isOpen(p)), links = live.length > 1 ? [...live, ["x-default", x.en && isOpen(x.en) ? x.en : live[0][1]]].map(([l, p]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${at(p)}"/>`).join("") : "";
  return live.map(([, p]) => `<url><loc>${at(p)}</loc>${lastmod(p)}${links}</url>`).join("\n");
};

const ROBOTS = `# ${SITE_HOST}
User-agent: *
Allow: /
Disallow: /api/
Allow: /api/content/
Disallow: /pdf

Sitemap: ${canonicalUrl(ROUTES.sitemap())}
`;

/** Ключ IndexNow: открытый файл в корне, по которому Bing, Яндекс и другие видят, что адреса присылает сам сайт (tools/seo/tell.mjs). Это не секрет. */
export const INDEXNOW = "03555e9928d7da04b856f388788b76f2";
/** Ответ на /robots.txt, /sitemap.xml и части карты; чужой адрес → null. Главы и стихи книги: sitemap-text-<книга>.xml. */
export async function sitemapAt(path: string, store?: Store): Promise<Response | null> {
  if (path === ROUTES.robots()) return new Response(ROBOTS, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
  if (path === `/${INDEXNOW}.txt`) return new Response(INDEXNOW, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  if (path === ROUTES.sitemap()) return xml(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...Object.keys(MAPS), ...(store ? textBooks().map(([, b]) => `text-${b.id}`) : [])].map((k) => `<sitemap><loc>${canonicalUrl(ROUTES.sitemap(k))}</loc></sitemap>`).join("\n")}\n</sitemapindex>\n`);
  const part = /^\/sitemap-([a-z-]+)\.xml$/.exec(path)?.[1]; if (!part) return null;
  const list = part.startsWith("text-") && store ? await textMap(part.slice(5), store) : MAPS[part]?.();
  return list ? xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${(list as Twins[]).map(entry).join("\n")}\n</urlset>\n`) : null;
}
