/** Обвязка страниц трудов на всех языках: меню, подвал, вид. Зовётся из vite.config.ts при каждой сборке; середину ставит воркер (works.ts). Сверяет сам список. */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { footBar, globalBar, localBar, nextBar, type Menu } from "../../dhama/menu/menu";
import texts from "./texts.json";
import { missing, unsaid } from "./native";
import { ACHARYAS, KINDS, MARK, WORKS, goTo, twin, type Text } from "./works";
import { LANGS, langsOf } from "../../dhama/langs";

/** Что не так в works.json. */
export function check(): string[] {
  const bad: string[] = [], ids = new Set<string>(), kinds = new Set(KINDS.map((k) => k[0]));
  for (const w of WORKS) {
    if (!/^[a-z0-9-]+$/.test(w.id) || ids.has(w.id)) bad.push(`${w.id}: такой номер уже есть или он не из латиницы`); ids.add(w.id);
    if (!ACHARYAS[w.by]) bad.push(`${w.id}: нет ачарьи «${w.by}»`); if (!kinds.has(w.kind)) bad.push(`${w.id}: нет вида «${w.kind}»`);
    if (/[А-Яа-яЁё]/.test(JSON.stringify([w.title.en, w.about?.en, w.source?.en, w.note?.en, w.part?.en]))) bad.push(`${w.id}: в английском русские буквы`);
    for (const p of [w.title, w.about, w.source, w.note, w.part, w.date]) if (p && !(p.en?.trim() && p.ru?.trim())) bad.push(`${w.id}: нет слов на одном из языков`);
    if ((!w.open || w.text) && w.href !== `/acharya-books/works/${w.id}`) bad.push(`${w.id}: текст не открыт, адрес должен вести на его страницу`);
  }
  for (const w of WORKS) if (w.in && !ids.has(w.in)) bad.push(`${w.id}: нет сборника «${w.in}»`);
  const T = texts as Record<string, Text>; for (const w of WORKS) if (!!w.text !== !!(T[w.id]?.bn ?? T[w.id]?.iast ?? T[w.id]?.own ?? T[w.id]?.en ?? T[w.id]?.prose)) bad.push(`${w.id}: текст и отметка о нём расходятся`); for (const k of Object.keys(T)) if (!ids.has(k)) bad.push(`${k}: текст без записи в списке`);
  for (const [k, t] of Object.entries(T)) if (t.ownRu && t.ownRu.length !== t.own?.length) bad.push(`${k}: слова на двух языках не поровну`);
  for (const [k, t] of Object.entries(T)) if ((t.ru && t.ru.length !== (t.bn ?? t.iast)?.length) || (t.proseRu && t.proseRu.length !== t.prose?.length) || (t.notesRu && t.notesRu.length !== t.notes?.length)) bad.push(`${k}: русский текст и подлинник не поровну`);
  for (const [k, t] of Object.entries(T)) for (const [l, x] of Object.entries(t.to ?? {})) if ((x.v && x.v.length !== (t.bn ?? t.iast)?.length) || (x.prose && x.prose.length !== t.prose?.length) || (x.notes && x.notes.length !== t.notes?.length)) bad.push(`${k}: ${l}, перевод и подлинник не поровну`);
  for (const [k, t] of Object.entries(T)) if ([t.say, t.sing].some((v) => v && v.length !== t.prose?.filter((x) => /^[=~] /.test(x)).length)) bad.push(`${k}: сутр и их звучания не поровну`);
  for (const [k, t] of Object.entries(T)) if (t.bn && ((t.iast && t.bn.length !== t.iast.length) || (t.cyr && t.bn.length !== t.cyr.length))) bad.push(`${k}: строф бенгальским письмом и в передаче не поровну`);
  return bad;
}
export function build(root: string, out: string | null): void {
  const bad = check(); if (bad.length) throw new Error(`Список трудов двух ачарьев не принят:\n  ${bad.join("\n  ")}`); if (!out) return;
  /* Нет пояснения на хинди или бенгали: на этих языках труд стоит без него, выпуск не ждёт. Полный список: node tools/dhama/two_langs.cjs. */
  const gone = [...missing(WORKS), ...unsaid([...WORKS.flatMap((w) => [w.part, w.source, w.note, w.date]), ...Object.values(texts as Record<string, Text>).map((t) => t.source)].filter((p) => p !== undefined)).map((x) => `source.json: «${x}»`)]; if (gone.length) console.log(`Труды ачарьев, хинди и бенгали: пояснений без перевода ${gone.length}\n  ${gone.slice(0, 6).join("\n  ")}`);
  const put = (f: string, s: string) => { const to = join(out, f); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, s); return "/" + f; }, src = (f: string) => readFileSync(join(root, f), "utf8");
  const named = (ext: string, s: string) => put(`assets/works-${createHash("sha256").update(s).digest("hex").slice(0, 10)}.${ext}`, s);
  const css = named("css", ["../../dhama/standard.css", "../../dhama/menu/menu.css", "works.css"].map(src).join("\n")), js = named("js", src("../../dhama/menu/menu.client.js").replace(/^export /gm, "") + "\nwireMenu(document.body, {}); wireFoot(document.body, {});\n" + src("works.client.js"));
  for (const [k, v] of Object.entries(texts)) put(`works-shell/t/${k}.json`, JSON.stringify(v));
  const ALL = langsOf("acharya-books/works"); for (const l of ALL) {
    const menu: Menu = { l, here: "acharya-books/works", tongues: Object.fromEntries(ALL.map((x) => [x, goTo(x)])) };
    put(`works-shell/${l}.html`, `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${MARK.title}</title><meta name="description" content="${MARK.about}">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="theme-color" content="#000000">
<link rel="canonical" href="${MARK.url}">${ALL.map((x) => `<link rel="alternate" hreflang="${LANGS[x].tag}" href="${twin(x)}">`).join("")}<link rel="alternate" hreflang="x-default" href="${twin("en")}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Mahābhāva Dhāma"><meta property="og:title" content="${MARK.title}"><meta property="og:description" content="${MARK.about}"><meta property="og:url" content="${MARK.url}"><meta property="og:locale" content="${LANGS[l].og}"><meta property="og:image" content="${MARK.image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="stylesheet" href="${css}">
</head>
<body class="dhs">
${globalBar(menu)}${localBar(menu)}
<main id="top">${MARK.main}</main>
${nextBar(menu)}${footBar(menu)}
<script src="${js}" defer></script>
</body>
</html>
`);
  }
}
