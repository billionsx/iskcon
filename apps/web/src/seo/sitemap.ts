/**
 * robots.txt и карта сайта. Собираются из тех же списков, по которым живут страницы: новая страница попадает в карту сама.
 * В карту идут только открытые страницы (policy.ts) и только языки, на которых страница есть.
 */
import { ORIGIN, ROUTES } from "../routes";
import { DHAMA_SLUGS } from "../dhama/pages";
import { HEADS } from "../dhama/persons/heads";
import { LANGS, pathOf } from "../dhama/persons/address";
import { WORKS, worksAt } from "../library/acharya/works";
import { libraryBooks } from "../library/server";
import { isOpen } from "./policy";

/** Одна страница на всех её языках: тег языка → адрес. */
export type Twins = Record<string, string>;
const TONGUES = Object.values(LANGS);
const each = (slug: string): Twins => Object.fromEntries(TONGUES.map((x) => [x.tag, `${x.prefix}/${slug}`]));

export const MAPS: Record<string, () => Twins[]> = {
  pages: () => [
    { en: ROUTES.home(), ru: ROUTES.homeRu() },
    ...DHAMA_SLUGS.map(each),
    ...HEADS.filter((h) => h.status === "live").map((h) => Object.fromEntries((Object.keys(LANGS) as (keyof typeof LANGS)[]).map((l) => [LANGS[l].tag, pathOf(h, l)]))),
    each("disciples"), each("gauranga-book"), each("gauranga-book/read"),
  ],
  books: () => libraryBooks(),
  works: () => [each("acharya-books/works"), ...WORKS.map((w) => each(`acharya-books/works/${w.id}`)).filter((x) => worksAt(x.en)?.page?.open)],
};

const xml = (body: string) => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
const at = (p: string) => ORIGIN + (p === "/" ? "/" : p.split("/").map(encodeURIComponent).join("/"));
const entry = (x: Twins) => {
  const live = Object.entries(x).filter(([, p]) => isOpen(p)), links = live.length > 1 ? [...live, ["x-default", x.en && isOpen(x.en) ? x.en : live[0][1]]].map(([l, p]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${at(p)}"/>`).join("") : "";
  return live.map(([, p]) => `<url><loc>${at(p)}</loc>${links}</url>`).join("\n");
};

const ROBOTS = `# mahabhava.com
User-agent: *
Allow: /
Disallow: /api/
Allow: /api/content/
Disallow: /pdf

Sitemap: ${ORIGIN}/sitemap.xml
`;

/** Ответ на /robots.txt, /sitemap.xml и части карты; чужой адрес → null. */
export function sitemapAt(path: string): Response | null {
  if (path === "/robots.txt") return new Response(ROBOTS, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
  if (path === "/sitemap.xml") return xml(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(MAPS).map((k) => `<sitemap><loc>${ORIGIN}/sitemap-${k}.xml</loc></sitemap>`).join("\n")}\n</sitemapindex>\n`);
  const part = /^\/sitemap-([a-z]+)\.xml$/.exec(path)?.[1], list = part ? MAPS[part] : undefined;
  return list ? xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${list().map(entry).join("\n")}\n</urlset>\n`) : null;
}
