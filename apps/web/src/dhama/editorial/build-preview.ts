/**
 * Isolated editorial pilot. Writes only to the explicit preview directory.
 * Not registered in routes, vite, sitemap or global navigation.
 * Uses the project-wide menu and standard typography; only truthful language variants.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { globalBar, localBar, footBar, type Menu } from "../menu/menu";
import { ORIGIN } from "../../routes";
import { LANGS, type Lang } from "../langs";

type Article = { slug: string; status: "draft"; author: string; source: string; date: string; originalLanguage: Lang; translations: Partial<Record<Lang, { title: string; paragraphs: string[] }>>; articleMedia: string[] };
const root = dirname(fileURLToPath(import.meta.url));
const read = (name: string) => readFileSync(join(root, name), "utf8");
const e = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const labels = { ru: { category: "Заметки на полях сердца", source: "Оригинал", content: "Текст" }, en: { category: "Notes in the margins of the heart", source: "Original", content: "Text" }, hi: { category: "हृदय के हाशिये पर टिप्पणियाँ", source: "मूल", content: "पाठ" }, bn: { category: "হৃদয়ের প্রান্তে টীকা", source: "মূল", content: "পাঠ" } };
const article: Article = JSON.parse(read("pilot-dasa.json"));
if (article.status !== "draft" || !article.translations[article.originalLanguage] || article.articleMedia.length) throw new Error("Pilot is draft text only; integrate and verify media separately");
const destination = process.argv[2];
if (!destination) throw new Error("Specify a separate preview output directory");
const out = resolve(destination);
mkdirSync(out, { recursive: true });
const css = [read("../standard.css"), read("../menu/menu.css"), read("editorial.css")].join("\n");
const js = read("../menu/menu.client.js").replace(/^export /gm, "") + "\nwireMenu(document.body); wireFoot(document.body);\n";
writeFileSync(join(out, "editorial.css"), css);
writeFileSync(join(out, "editorial.js"), js);
const tongues = Object.fromEntries(Object.keys(article.translations).map(k => [k, LANGS[k as Lang].prefix + "/dasa/" + article.slug]));
for (const [lang, copy] of Object.entries(article.translations) as [Lang, NonNullable<Article["translations"][Lang]>][]) {
  const l = labels[lang], path = tongues[lang], url = ORIGIN + path, menu: Menu = { l: lang, here: "dasa/" + article.slug, name: l.category, title: copy.title, places: [{ label: l.content, href: "#content" }], tongues };
  const date = new Intl.DateTimeFormat(LANGS[lang].tag, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(article.date + "T00:00:00Z"));
  const title = copy.title + " · " + article.author + " · Mahābhāva Dhāma";
  const page = `<!doctype html><html lang="${LANGS[lang].tag}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(title)}</title><meta name="description" content="${e(copy.title + " " + l.category + " · " + article.author)}"><meta name="robots" content="noindex, nofollow, noarchive"><link rel="canonical" href="${e(url)}"><meta name="theme-color" content="#000000"><link rel="stylesheet" href="./editorial.css"></head><body class="dhs editorial">${globalBar(menu)}${localBar(menu)}<main id="content"><article class="article"><header><p class="eyebrow t-note">${e(l.category)}</p><h1 class="t-hero">${e(copy.title)}</h1><p class="meta t-note"><span>${e(article.author)}</span><time datetime="${e(article.date)}">${e(date)}</time></p></header><div class="copy">${copy.paragraphs.map(p => `<p class="t-sub2">${e(p)}</p>`).join("")}</div><p class="source t-note"><a href="${e(article.source)}">${e(l.source)}</a></p></article></main>${footBar(menu)}<script src="./editorial.js" defer></script></body></html>`;
  writeFileSync(join(out, lang + ".html"), page);
}
