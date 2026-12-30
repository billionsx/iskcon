/**
 * Ученики Шрилы Прабхупады: одна страница на двух языках. Слово владельца 30.12.2026: «Сделай страницу учеников».
 * Все данные в одном файле disciples.json: место, имя на двух языках, дата первого посвящения той точности, какая известна (год, месяц, день), второе
 * посвящение и санньяса. Обновился список — меняется только он. Мирских имён и всего личного в нём нет и быть не может: проверка ниже.
 * Слова Шрилы Прабхупады — words.json, надписи — ui.json, разметка списка — view.ts (та же в браузере), поведение — client.js.
 * Зовётся из vite.config.ts при каждой сборке. Отдельно: bun apps/web/src/dhama/disciples/build.ts <папка>
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { set } from "../persons/kit";
import { ORIGIN } from "../../routes";
import { footBar, globalBar, localBar, nextBar, type Menu } from "../menu/menu";
import { hotIn, typeset } from "../type";
import { makeView } from "./view";

type Lang = "en" | "ru"; type Words = Record<Lang, string>;
interface More { day?: 1; q?: 1; b?: string; l?: string; s2?: [string, string]; s3?: [string, string, string, string] }
/** имя латиницей, имя по-русски, окончание: m — дас, f — деви даси, d — даси; дата; место; подробности */
type Row = [en: string, ru: string, end: string, date: string, at: number, more: More];
interface Data { places: [string, string][]; people: Row[] }
interface Word { id: string; en: string; ru: string; key: Words; src: Words }

const ALL: Lang[] = ["en", "ru"], SLUG = "disciples", at = (l: Lang) => `${l === "ru" ? "/ru" : ""}/${SLUG}`;
const read = <T,>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T, esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const I = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const LENS = I(`<circle cx="10.8" cy="10.8" r="6"/><path d="M15.4 15.4L20 20"/>`), CROSS = I(`<path d="M6 6l12 12M18 6L6 18"/>`);

function check(d: Data, ui: Record<string, Words>, words: Word[]): string[] {
  const bad: string[] = [], day = /^(19(53|6[6-9]|7[0-7])(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?)?$/;
  d.people.forEach((p, i) => {
    const say = (s: string) => bad.push(`ученик ${i + 1}, ${p[0]}: ${s}`), x = p[5];
    if (!p[0] || !p[1]) say("нет имени"); if (/[А-Яа-яЁё]/.test(p[0]) || /[A-Za-z]/.test(p[1])) say("имя не на своём языке"); if (!["m", "f", "d", ""].includes(p[2])) say("непонятное окончание");
    if (!day.test(p[3])) say(`дата «${p[3]}»`); if ((p[3].length === 10) !== !!x.day) say("день показан без обряда или обряд без дня"); if (p[4] >= d.places.length) say("нет такого места");
    for (const k of Object.keys(x)) if (!["day", "q", "b", "l", "s2", "s3"].includes(k)) say(`лишнее поле «${k}»: о человеке здесь только посвящения`);
  });
  if (d.people.length < 4000) bad.push(`в списке только ${d.people.length} имён`); if (d.people[0]?.[3] !== "1953") bad.push("первым стоит не Ачарья Прабхакара");
  for (const [k, v] of Object.entries(ui)) { for (const l of ALL) if (!v[l]) bad.push(`ui.${k}: нет текста на языке «${l}»`); if (/[А-Яа-яЁё]/.test(v.en)) bad.push(`ui.${k}: в английском тексте русские буквы`); }
  for (const w of words) for (const l of ALL) { if (!w[l].includes(w.key[l])) bad.push(`слова ${w.id}, ${l}: светлой части нет в тексте`); if (w.src[l].split("|").length !== 3) bad.push(`слова ${w.id}, ${l}: источник не полный`); }
  return bad;
}

/** Данные для браузера на одном языке; имя на другом языке лежит рядом, чтобы поиск находил его в любом написании. */
const pack = (d: Data, l: Lang, u: (k: string) => string) => {
  const k = l === "ru" ? 1 : 0, END: Record<string, number> = { "": 0, m: 1, f: 2, d: 3 };
  const p = d.people.map(([en, ru, end, date, place, x]) => { const y: More = { ...x }; delete y.b; if (x.s3) y.s3 = [x.s3[0], x.s3[1], x.s3[2 + k], x.s3[3 - k]]; return [k ? ru : en, END[end], date, place, y, [k ? en : ru, x.b].filter(Boolean).join(" ")]; });
  const w = Object.fromEntries(["undated", "noMonth", "noPlace", "unsure", "found", "none", "more", "first", "second", "sannyasa", "place", "dayKnown", "monthKnown", "yearKnown", "letter", "before", "noDate", "next"].map((x) => [x, u(x)]));
  return { ru: !!k, w, at: d.places.map((x) => x[k]), at2: d.places.map((x) => x[1 - k]), p };
};

const quote = (w: Word, l: Lang) => {
  const line = typeset(l === "ru" ? `«${w.ru.replace(/\.$/, "")}».` : `“${w.en}”`, l === "en"), hot = hotIn(line, w.key[l].replace(/\.$/, "")), i = hot ? line.indexOf(hot) : -1, [who, what, when] = w.src[l].split("|");
  return `<section class="word"><blockquote><p>${i < 0 || !hot ? esc(line) : `${esc(line.slice(0, i))}<em>${esc(hot)}</em>${esc(line.slice(i + hot.length))}`}</p><footer><cite>${set(who, l)}</cite><span>${set(what, l)}</span><span>${set(when, l)}</span></footer></blockquote></section>`;
};

function page(d: Data, l: Lang, ui: Record<string, Words>, words: Word[], css: string, js: string, list: string): string {
  const u = (k: string) => ui[k][l], t = (k: string) => set(u(k), l), a = (k: string) => esc(u(k)), other: Lang = l === "en" ? "ru" : "en", url = ORIGIN + at(l), P = pack(d, l, u), V = makeView(P), n = d.people.length;
  const by = new Map<string, number>(), at_ = new Map<number, number>(); for (const p of d.people) { const y = p[3].slice(0, 4); by.set(y, (by.get(y) ?? 0) + 1); if (p[4] >= 0) at_.set(p[4], (at_.get(p[4]) ?? 0) + 1); }
  const years = [...by.keys()].filter(Boolean).sort(), top = Math.max(...years.map((y) => by.get(y)!)), places = [...at_].sort((x, y) => y[1] - x[1] || x[0] - y[0]);
  const menu: Menu = { l: l === "ru" ? 1 : 0, here: SLUG, other: at(other), name: u("title"), title: u("title"), places: [{ label: u("yearsAndPlaces"), href: "#years" }, { label: u("words"), href: "#words" }] };
  const notes = `<h2>${t("about")}</h2><p>${t("about1")}</p><p>${t("about2")}</p><p>${t("exact")}</p>`;
  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${a("title")}</title><meta name="description" content="${a("description")}">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="theme-color" content="#000000">
<link rel="canonical" href="${url}">${ALL.map((x) => `<link rel="alternate" hreflang="${x}" href="${ORIGIN}${at(x)}">`).join("")}<link rel="alternate" hreflang="x-default" href="${ORIGIN}${at("en")}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Mahābhāva Dhāma"><meta property="og:title" content="${a("title")}"><meta property="og:description" content="${a("description")}"><meta property="og:url" content="${url}"><meta property="og:locale" content="${l === "ru" ? "ru_RU" : "en_US"}"><meta property="og:image" content="${ORIGIN}/media/persona/prabhupada/share-${l}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="${css}"><link rel="preload" as="fetch" type="application/json" href="${list}" crossorigin="anonymous">
</head>
<body class="dhs" data-list="${list}">
${globalBar(menu)}${localBar(menu)}
<main>
<section class="hero"><h1>${esc(u("title")).replace(/(Śrīla|Шрилы) \S+$/, '<span class="sp">$&</span>')}</h1><p class="founder">${t("founder")}</p>
<form id="ask" role="search">${LENS}<input type="search" id="q" placeholder="${a("search")}" aria-label="${a("search")}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" id="clear" aria-label="${a("clear")}" hidden>${CROSS}</button></form></section>
<div id="hits" hidden></div>
${quote(words[0], l)}
<section id="years" data-mode="y"><h2 class="total">${V.num(n)} ${set(u("names"), l)}</h2>
<fieldset id="facet" aria-label="${a("how")}">${[["y", "years"], ["p", "places"]].map(([v, k], i) => `<label><input type="radio" name="facet" value="${v}"${i ? "" : " checked"}><span>${a(k)}</span></label>`).join("")}</fieldset>
<div id="pick"><ul id="bars">${years.map((y) => `<li><button type="button" data-y="${y === "1953" ? "1966" : y}"${y <= "1966" ? ' aria-current="true"' : ""} aria-label="${y}: ${V.num(by.get(y)!)} ${V.many(by.get(y)!)}"><b>${y}</b><span style="--v:${(by.get(y)! / top).toFixed(4)}">${by.get(y)}</span></button></li>`).join("")}${by.get("") ? `<li class="last"><button type="button" class="none" data-y=""><b>${a("undated")}</b><span>${by.get("")}</span></button></li>` : ""}</ul>
<div id="at"><ul>${places.map(([k, c]) => `<li><button type="button" data-p="${k}">${esc(d.places[k][l === "ru" ? 1 : 0])}<span>${c}</span></button></li>`).join("")}</ul><button type="button" class="pill" id="all-places">${a("allPlaces")}</button></div></div>
<p class="exact">${t("exact")}</p></section>
<section id="list">${V.year("1966")}</section>
<div id="words">${words.slice(1).map((w) => quote(w, l)).join("\n")}</div>
</main>
<div id="rail" data-mode="y"><div class="r-y">${years.filter((y) => y > "1965").map((y) => `<button type="button" data-y="${y}"${y === "1966" ? ' aria-current="true"' : ""}>${y}</button>`).join("")}</div><div class="r-p">${places.slice(0, 24).map(([k]) => `<button type="button" data-p="${k}">${esc(d.places[k][l === "ru" ? 1 : 0])}</button>`).join("")}</div></div>
<dialog id="who" tabindex="-1" autofocus aria-labelledby="who-name"><button type="button" class="x" aria-label="${a("close")}">${CROSS}</button><div id="who-in"></div></dialog>
${nextBar(menu)}${footBar(menu, notes)}
<script src="${js}" defer></script>
</body>
</html>
`;
}

export function build(root: string, out: string | null): string[] {
  const d = read<Data>(join(root, "disciples.json")), ui = read<Record<string, Words>>(join(root, "ui.json")), words = read<Word[]>(join(root, "words.json")), bad = check(d, ui, words);
  if (bad.length) throw new Error(`Страница учеников не собрана:\n  ${bad.slice(0, 40).join("\n  ")}`);
  if (!out) return [];
  const put = (f: string, s: string) => { const to = join(out, f); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, s); return "/" + f; };
  const text = (f: string) => readFileSync(join(root, f), "utf8"), named = (n: string, ext: string, s: string) => put(`assets/${n}-${createHash("sha256").update(s).digest("hex").slice(0, 10)}.${ext}`, s), bare = (f: string) => text(f).replace(/^export /gm, "");
  const css = named("disciples", "css", text("../standard.css") + "\n" + text("../menu/menu.css") + "\n" + text("disciples.css")), js = named("disciples", "js", bare("../menu/menu.client.js") + "\n" + bare("view.ts") + "\n" + text("client.js"));
  return ALL.map((l) => put(`disciples-pages/${l}.html`, page(d, l, ui, words, css, js, named(`disciples-${l}`, "json", JSON.stringify(pack(d, l, (k) => ui[k][l]))))));
}

if ((import.meta as unknown as { main?: boolean }).main) {
  try { console.log(build(import.meta.dirname, process.argv[2] ?? null).join("\n")); } catch (e) { console.error((e as Error).message); process.exit(1); }
}
