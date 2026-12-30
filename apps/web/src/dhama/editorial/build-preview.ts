/**
 * Isolated editorial migration preview. Output must be a separate directory.
 * Not registered in routes, vite, sitemap or permanent navigation.
 * Uses the project-wide menu and standard typography; only truthful language variants.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { globalBar, localBar, footBar, type Menu } from "../menu/menu";
import { ORIGIN } from "../../routes";
import { LANGS, type Lang } from "../langs";

type Copy = { title: string; paragraphs: string[]; sourceStrongText?: string[] };
type Article = { slug: string; status: "draft"; author: string; source: string; date: string; originalLanguage: Lang; translations: Partial<Record<Lang, Copy>>; articleMedia: string[] };
const root = dirname(fileURLToPath(import.meta.url));
const read = (name: string) => readFileSync(join(root, name), "utf8");
const e = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const labels = { ru: { category: "Заметки на полях сердца", source: "Оригинал", content: "Текст", notes: "Все заметки" }, en: { category: "Notes in the margins of the heart", source: "Original", content: "Text", notes: "All notes" }, hi: { category: "हृदय के हाशिये पर टिप्पणियाँ", source: "मूल", content: "पाठ", notes: "सभी टिप्पणियाँ" }, bn: { category: "হৃদয়ের প্রান্তে টীকা", source: "মূল", content: "পাঠ", notes: "সব টীকা" } };
const articles: Article[] = readdirSync(join(root, "sources")).filter(n => /^dasa-\d+\.json$/.test(n)).sort().flatMap(n => JSON.parse(read("sources/" + n)));
if (!articles.length || new Set(articles.map(a => a.slug)).size !== articles.length) throw new Error("Duplicate or empty editorial source corpus");
for (const a of articles) if (a.status !== "draft" || !a.translations[a.originalLanguage] || a.articleMedia.length || !/^[a-z0-9-]+$/.test(a.slug) || !/^\d{4}-\d{2}-\d{2}$/.test(a.date)) throw new Error("Unverified or invalid editorial source: " + a.slug);
const destination = process.argv[2];
if (!destination) throw new Error("Specify a separate preview output directory");
const out = resolve(destination), assets = join(out, "assets");
mkdirSync(assets, { recursive: true });
writeFileSync(join(assets, "editorial.css"), [read("../standard.css"), read("../menu/menu.css"), read("editorial.css")].join("\n"));
writeFileSync(join(assets, "editorial.js"), read("../menu/menu.client.js").replace(/^export /gm, "") + "\nwireMenu(document.body); wireFoot(document.body);\n");
const dateOf = (iso: string, lang: Lang) => new Intl.DateTimeFormat(LANGS[lang].tag, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));
const indexPath = (lang: Lang) => LANGS[lang].prefix + "/dasa";
const pathOf = (lang: Lang, slug: string) => indexPath(lang) + "/" + slug;
const langs = (a: Article) => Object.keys(a.translations) as Lang[];
const indexLangs = [...new Set(articles.flatMap(langs))];
const emit = (path: string, content: string) => { const d = join(out, path.slice(1)); mkdirSync(d,{recursive:true}); writeFileSync(join(d,"index.html"),content); };
const head = (lang: Lang, title: string, desc: string, path: string) => `<!doctype html><html lang="${LANGS[lang].tag}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(title)} · Mahābhāva Dhāma</title><meta name="description" content="${e(desc)}"><meta name="robots" content="noindex, nofollow, noarchive"><link rel="canonical" href="${e(ORIGIN + path)}"><meta name="theme-color" content="#000000"><link rel="stylesheet" href="/assets/editorial.css"></head><body class="dhs editorial">`;
const finish = (menu: Menu) => footBar(menu) + '<script src="/assets/editorial.js" defer></script></body></html>';
function paragraphs(copy: Copy) {
  const spans = copy.sourceStrongText ?? [];
  // Preserve source emphasis as explicit data; HTML is escaped, never interpreted from Tilda.
  for (const s of spans) if (!s || copy.paragraphs.reduce((n, p) => n + (p.split(s).length - 1), 0) !== 1) throw new Error("Ambiguous source emphasis");
  return copy.paragraphs.map(p => {
    let text = e(p);
    for (const s of spans) if (p.includes(s)) text = text.replace(e(s), () => "<strong>" + e(s) + "</strong>");
    return '<p class="t-sub2">' + text + '</p>';
  }).join("");
}
for (const article of articles) {
  const tongues = Object.fromEntries(langs(article).map(k => [k, pathOf(k, article.slug)]));
  for (const lang of langs(article)) {
    const copy = article.translations[lang]!, l = labels[lang], path = pathOf(lang, article.slug);
    const menu: Menu = { l: lang, here: "dasa/" + article.slug, name: l.category, title: copy.title, places: [{ label: l.content, href: "#content" }], more: [{ label: l.notes, href: indexPath(lang) + "/" }], tongues };
    const body = `<main id="content"><article class="article"><header><p class="eyebrow t-note"><a href="${indexPath(lang)}/">${e(l.category)}</a></p><h1 class="t-hero">${e(copy.title)}</h1><p class="meta t-note"><span>${e(article.author)}</span><time datetime="${e(article.date)}">${e(dateOf(article.date, lang))}</time></p></header><div class="copy">${paragraphs(copy)}</div><p class="source t-note"><a href="${e(article.source)}">${e(l.source)}</a></p></article></main>`;
    emit(path, head(lang, copy.title + " · " + article.author, copy.title + " " + l.category + " · " + article.author, path) + globalBar(menu) + localBar(menu) + body + finish(menu));
  }
}
for (const lang of indexLangs) {
  const l = labels[lang], path = indexPath(lang), menu: Menu = { l:lang, here:"dasa", name:l.category, title:l.category, places:[{label:l.notes,href:"#content"}], tongues:Object.fromEntries(indexLangs.map(k=>[k,indexPath(k)])) };
  const list = articles.filter(a => a.translations[lang]).sort((a,b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  const body = `<main id="content"><section class="article"><header><p class="eyebrow t-note">dāsa</p><h1 class="t-hero">${e(l.category)}</h1></header><ul class="editorial-list">${list.map(a=>`<li><a href="${pathOf(lang,a.slug)}/"><span class="t-sub2">${e(a.translations[lang]!.title)}</span><time class="t-note" datetime="${e(a.date)}">${e(dateOf(a.date,lang))}</time></a></li>`).join("")}</ul></section></main>`;
  emit(path, head(lang,l.category,l.category+" · dāsa",path)+globalBar(menu)+localBar(menu)+body+finish(menu));
}
console.log("Editorial draft articles:",articles.length,"catalogues:",indexLangs.length);
