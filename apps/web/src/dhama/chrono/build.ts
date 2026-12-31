/**
 * Отдельная страница хронологии на всех вариантах языков: тот же график, что под океаном на «Парампаре», и места, где источники расходятся.
 * Данные data.ts, слова words/<язык>.json. Зовётся из vite.config.ts при каждой сборке. Отдельно: bun apps/web/src/dhama/chrono/build.ts <папка>
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ORIGIN } from "../../routes";
import { at, tongueOf, tonguesOf, twins, type AnyLang } from "../langs";
import { footBar, globalBar, localBar, nextBar, type Menu } from "../menu/menu";
import { CHRONO } from "../pages";
import { check, SOULS } from "./data";
import { chart, differs, type Voice, type Words } from "./view";

const ALL = tonguesOf(CHRONO), esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const words = (root: string, l: AnyLang) => JSON.parse(readFileSync(join(root, `words/${l}.json`), "utf8")) as Words;
function proof(root: string): string[] {
  const bad = check(), en = words(root, "en"), native = ["ru", "hi", "bn", "zh-hans", "zh-hant", "ja", "ko", "ar"];
  for (const l of ALL) { const w = words(root, l); for (const part of ["ui", "notes"] as const) for (const [k, v] of Object.entries(en[part])) { if (!w[part][k]) bad.push(`${l}: нет ${part}.${k}`); else if (v.includes("{0}") !== w[part][k].includes("{0}")) bad.push(`${l}: ${part}.${k} потерял место числа`); const n = (s: string) => (s.match(/\d{4}/g) ?? []).sort().join(); if (part === "notes" && n(v) !== n(w[part][k])) bad.push(`${l}: в notes.${k} другие годы`); }
    if (l !== "ru" && /[А-Яа-яЁё]/.test(JSON.stringify(w))) bad.push(`${l}: русские буквы`); if (native.includes(l)) for (const k of Object.keys(en.names)) if (!w.names[k]) bad.push(`${l}: нет имени ${k}`); }
  for (const s of SOULS) { if (!en.names[s.id]) bad.push(`нет имени ${s.id}`); if (s.note && !en.notes[s.note]) bad.push(`нет пояснения ${s.note}`); }
  return bad;
}
function page(v: Voice, css: string, js: string): string {
  const { l } = v, u = v.w.ui, t = tongueOf(l), menu: Menu = { l, here: CHRONO, name: u.title, title: u.title, places: [{ label: u.notes, href: "#differ" }] }, share = `/media/persona/prabhupada/share-${l === "ru" ? "ru" : "en"}.jpg`;
  return `<!doctype html>
<html lang="${t.tag}"${l === "ar" ? ' dir="rtl"' : ""}>
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(u.title)}</title><meta name="description" content="${esc(u.description)}">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="theme-color" content="#000000">
<meta property="og:type" content="website"><meta property="og:site_name" content="Mahābhāva Dhāma"><meta property="og:title" content="${esc(u.title)}"><meta property="og:description" content="${esc(u.description)}"><meta property="og:url" content="${ORIGIN}${at(l, CHRONO)}"><meta property="og:image" content="${ORIGIN}${share}"><meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${ORIGIN}${at(l, CHRONO)}">${twins(CHRONO).map(([h, u2]) => `<link rel="alternate" hreflang="${h}" href="${ORIGIN}${u2}">`).join("")}
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="${css}">
</head>
<body class="dhs chr-page-own">
${globalBar(menu)}${localBar(menu)}
<main><section class="chr" id="chrono">${chart(v, { tag: "h1" })}</section><div id="differ">${differs(v)}</div></main>
${nextBar(menu)}${footBar(menu)}
<script src="${js}" defer></script>
</body>
</html>
`;
}
export function build(root: string, out: string | null): string[] {
  const bad = proof(root); if (bad.length) throw new Error(`Хронология Парампары не собрана:\n  ${bad.slice(0, 40).join("\n  ")}`); if (!out) return [];
  const put = (f: string, s: string) => { const to = join(out, f); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, s); return "/" + f; }, text = (f: string) => readFileSync(join(root, f), "utf8"), named = (ext: string, s: string) => put(`assets/chrono-${createHash("sha256").update(s).digest("hex").slice(0, 10)}.${ext}`, s), bare = (f: string) => text(f).replace(/^export /gm, "");
  const css = named("css", ["../standard.css", "../menu/menu.css", "chrono.css", "page.css"].map(text).join("\n")), js = named("js", `${bare("../menu/menu.client.js")}\n${bare("client.js")}\nwireMenu(document.body); wireFoot(document.body); wireChrono(document.querySelector(".chr"));\n`), en = words(root, "en");
  return ALL.map((l) => put(`chrono-pages/${l}.html`, page({ l, w: words(root, l), en }, css, js)));
}
if ((import.meta as unknown as { main?: boolean }).main) { try { console.log(build(import.meta.dirname, process.argv[2] ?? null).join("\n")); } catch (e) { console.error((e as Error).message); process.exit(1); } }
