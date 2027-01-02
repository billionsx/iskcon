/**
 * Ученики Шрилы Прабхупады: одна страница на всех языках сайта. Слово владельца 30.12.2026: «Сделай страницу учеников».
 * Список в disciples.json, проверенные дополнения с источниками в profiles.ts: место, имя на двух языках, дата первого посвящения той точности, какая известна (год, месяц, день), второе
 * посвящение и санньяса. Обновился список — меняется только он. Мирских имён и всего личного в нём нет и быть не может: проверка ниже.
 * Хинди и бенгали: имя переводится письмом из латиницы само (../translit.ts); имя без диакритики сначала дополняет marks.json.
 * Слова Шрилы Прабхупады — words.json, надписи — ui.json, разметка списка — view.ts (та же в браузере), поведение — client.js.
 * Зовётся из vite.config.ts при каждой сборке. Отдельно: bun apps/web/src/dhama/disciples/build.ts <папка>
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { set } from "../persons/kit";
import { HEADS } from "../persons/heads";
import { pathOf } from "../persons/address";
import { sitePage } from "../pages";
import { isOpen } from "../langs";
import anchors from "../../../../../docs/dhama/disciples-history/anchors.json";
import originalExtras from "../../../../../docs/data/dhama/original-extras.json";
import { ORIGIN } from "../../routes";
import { footBar, globalBar, localBar, type Menu } from "../menu/menu";
import { hotIn, typeset } from "../type";
import { LANGS, at as siteAt, cited, langsOf, type Lang } from "../langs";
import { native } from "../translit";
import marks from "./marks.json";
import photoPeople from "../archive/photos/people.json";
import { profilesFor } from "./profiles";
import { makeView } from "./view";

type Words = Record<Lang, string>;
interface More { id: string; dhama?: string; e?: Record<string, { u: string[]; p?: number }>; day?: 1; q?: 1; b?: string; l?: string; s2?: [string, string]; s3?: [string, string, string, string] }
/** имя латиницей, имя по-русски, окончание: m — дас, f — деви даси, d — даси; дата; место; подробности */
type Row = [en: string, ru: string, end: string, date: string, at: number, more: More];
interface Data { places: [string, string, string, string][]; people: Row[] }
interface Word extends Words { id: string; key: Words; src: Words }

const SLUG = "disciples", ALL: Lang[] = langsOf(SLUG), COL: Record<Lang, number> = { en: 0, ru: 1, hi: 2, bn: 3 }, at = (l: Lang) => siteAt(l, SLUG);
const MARKS = marks as Record<string, string>, own = (en: string, l: Lang) => native(MARKS[en] ?? en, l);
const read = <T,>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T, esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const I = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const LENS = I(`<circle cx="10.8" cy="10.8" r="6"/><path d="M15.4 15.4L20 20"/>`), CROSS = I(`<path d="M6 6l12 12M18 6L6 18"/>`);

function check(d: Data, ui: Record<string, Words>, words: Word[]): string[] {
  const bad: string[] = [], day = /^(19(53|6[6-9]|7[0-7])(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?)?$/;
  const publicIds = new Set(originalExtras.roster.flatMap(g => g.items.flatMap(i => "id" in i && i.id ? [i.id] : []))), marked = new Set<string>(), ids = new Set<string>(), sp = anchors.sp as Record<string, string>;
  d.people.forEach((p, i) => {
    const say = (s: string) => bad.push(`ученик ${i + 1}, ${p[0]}: ${s}`), x = p[5];
    if (!p[0] || !p[1]) say("нет имени"); if (/[А-Яа-яЁё]/.test(p[0]) || /[A-Za-z]/.test(p[1])) say("имя не на своём языке"); if (!["m", "f", "d", ""].includes(p[2])) say("непонятное окончание");
    if (!day.test(p[3])) say(`дата «${p[3]}»`); if ((p[3].length === 10) !== !!x.day) say("день показан без обряда или обряд без дня"); if (p[4] >= d.places.length) say("нет такого места");
    for (const k of Object.keys(x)) if (!["day", "q", "b", "l", "s2", "s3", "e", "dhama", "id"].includes(k)) say(`лишнее поле «${k}»: о человеке здесь только посвящения`);
    const anchor = createHash("sha256").update(JSON.stringify([p[0], p[3], p[4], x.l ?? null])).digest("hex").slice(0, 24);
    if (!/^sp-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x.id) || x.id !== sp[anchor] || ids.has(x.id)) say("постоянный ID не совпадает с утверждённой картой");
    ids.add(x.id);
    if (x.dhama !== undefined) { if (!publicIds.has(x.dhama) || marked.has(x.dhama)) say("неподтверждённая или повторная связь с публичным составом Дхамы"); marked.add(x.dhama); }
    for (const [step,e] of Object.entries(x.e || {})) {
      if (!["1","2","3"].includes(step) || (step !== "1" && !x[step === "2" ? "s2" : "s3"])) say("источник неизвестной ступени");
      if (!e.u?.length || e.u.some(u => !/^https:\/\//.test(u))) say("неверная ссылка источника");
      if (e.p !== undefined && (!Number.isInteger(e.p) || e.p < 0 || e.p >= d.places.length || step === "1")) say("неверное место ступени");
    }
  });
  if (ids.size !== Object.keys(sp).length) bad.push("карта постоянных ID не покрывает реестр");
  for (const p of d.places) for (const l of ALL) if (!p[COL[l]]) bad.push(`место «${p[0]}»: нет имени на языке «${l}»`);
  if (d.people.length < 4000) bad.push(`в списке только ${d.people.length} имён`); if (d.people[0]?.[3] !== "1953") bad.push("первым стоит не Ачарья Прабхакара");
  for (const [k, v] of Object.entries(ui)) { for (const l of ALL) if (!v[l]) bad.push(`ui.${k}: нет текста на языке «${l}»`); if (/[А-Яа-яЁё]/.test(v.en)) bad.push(`ui.${k}: в английском тексте русские буквы`); }
  for (const w of words) for (const l of ALL) { if (!w[l].includes(w.key[l])) bad.push(`слова ${w.id}, ${l}: светлой части нет в тексте`); if (w.src[l].split("|").length !== 3) bad.push(`слова ${w.id}, ${l}: источник не полный`); }
  return bad;
}

/** Данные для браузера на одном языке; имя на другом языке лежит рядом, чтобы поиск находил его в любом написании. */
const pack = (d: Data, l: Lang, u: (k: string) => string) => {
  const ru = l === "ru", k = ru ? 1 : 0, name = (en: string, r: string) => (ru ? r : l === "en" ? en : own(en, l)), END: Record<string, number> = { "": 0, m: 1, f: 2, d: 3 };
  const p = d.people.map(([en, rus, end, date, place, x]) => { const y: More = { ...x }; delete y.b; if (x.s3) y.s3 = [x.s3[0], x.s3[1], name(x.s3[2], x.s3[3]), x.s3[3 - k]]; const other = ru || l !== "en" ? en : rus; return [name(en, rus), END[end], date, place, y, [other, x.b].filter(Boolean).join(" "), x.b ? other.length : 0]; });
  const w = Object.fromEntries(["undated", "noMonth", "noPlace", "unsure", "found", "none", "more", "first", "second", "sannyasa", "place", "dayKnown", "monthKnown", "yearKnown", "letter", "before", "noDate", "next", "initiations", "stepFilter", "stepAll", "stepFirst", "stepSecond", "stepThird", "orderAll", "orderFirst", "orderSecond", "orderThird", "byLetter", "noEventYear", "byLetterOn", "letterTo", "stepExact", "allPlaces", "stepDhama", "orderDhama", "manifested", "manifestedF", "cardMissing", "cardOutside"].map((x) => [x, u(x)]));
  const dhamaPages = Object.fromEntries(HEADS.filter(h => h.status === "live" && sitePage(h.slug) && isOpen(l, h.slug) && d.people.some(row => row[5].dhama === h.id)).map(h => [h.id, pathOf(h, l)]));
  const links=photoPeople.filter(row=>row.status==="accepted"&&row.relation==="pictured");
  for(const row of links)if(!d.people.some(([en,rus,,,,x])=>x.id===row.person&&en===row.name&&rus===row.nameRu))throw Error("Photo person identity "+row.person);
  const photoLinks=ru||l==="en"?links:[];
  return { l, w, dhamaPages, photoLinks, profiles: profilesFor(d.people, l), at: d.places.map((x) => x[COL[l]]), at2: d.places.map((x) => x[ru || l !== "en" ? 0 : 1]), p };
};

const quote = (w: Word, l: Lang) => {
  const line = typeset(l === "en" ? `“${w.en}”` : cited(w[l], l), l), hot = hotIn(line, w.key[l].replace(/[.।]$/, "")), i = hot ? line.indexOf(hot) : -1, [who, what, when] = w.src[l].split("|");
  return `<section class="word"><blockquote><p>${i < 0 || !hot ? esc(line) : `${esc(line.slice(0, i))}<em>${esc(hot)}</em>${esc(line.slice(i + hot.length))}`}</p><footer><cite>${set(who, l)}</cite><span>${set(what, l)}</span><span>${set(when, l)}</span></footer></blockquote></section>`;
};

function page(d: Data, l: Lang, ui: Record<string, Words>, words: Word[], css: string, js: string, list: string): string {
  const u = (k: string) => ui[k][l], t = (k: string) => set(u(k), l), a = (k: string) => esc(u(k)), url = ORIGIN + at(l), P = pack(d, l, u), V = makeView(P), n = d.people.length;
  const C = V.controls();
  const menu: Menu = { l, here: SLUG, name: u("title"), title: u("title"), places: [{ label: u("yearsAndPlaces"), href: "#years" }, { label: u("words"), href: "#words" }] };
  const notes = `<h2>${t("about")}</h2><p>${t("about1")}</p><p>${t("about2")}</p><p>${t("exact")}</p>`;
  return `<!doctype html>
<html lang="${LANGS[l].tag}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${a("title")}</title><meta name="description" content="${a("description")}">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="theme-color" content="#000000">
<link rel="canonical" href="${url}">${ALL.map((x) => `<link rel="alternate" hreflang="${LANGS[x].tag}" href="${ORIGIN}${at(x)}">`).join("")}<link rel="alternate" hreflang="x-default" href="${ORIGIN}${at("en")}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Mahābhāva Dhāma"><meta property="og:title" content="${a("title")}"><meta property="og:description" content="${a("description")}"><meta property="og:url" content="${url}"><meta property="og:locale" content="${LANGS[l].og}"><meta property="og:image" content="${ORIGIN}${l === "en" || l === "ru" ? `/media/persona/prabhupada/share-${l}.jpg` : `/share/persons/prabhupada-${l}.jpg`}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="${css}"><link rel="preload" as="fetch" type="application/json" href="${list}" crossorigin="anonymous">
</head>
<body class="dhs" data-list="${list}">
${globalBar(menu)}${localBar(menu)}
<main>
<section class="hero"><h1>${esc(u("title")).replace(/(Śrīla|Шрилы) \S+$|^(?:श्रील प्रभुपाद|শ্রীল প্রভুপাদের)/, '<span class="sp">$&</span>')}</h1>
<form id="ask" role="search">${LENS}<input type="search" id="q" placeholder="${a("search")}" aria-label="${a("search")}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="button" id="clear" aria-label="${a("clear")}" hidden>${CROSS}</button></form>
<div id="catalogue-state" hidden data-loading="${a("catalogueLoading")}" data-error="${a("catalogueError")}"><p id="catalogue-status" role="status" aria-live="polite" aria-atomic="true"></p><button type="button" class="pill" id="catalogue-retry" hidden>${a("catalogueRetry")}</button></div><p id="card-address-status" class="sum" role="status" tabindex="-1" hidden></p></section>
<div id="hits" hidden></div>
<section id="years" data-mode="y"><h2 class="total" aria-live="polite">${V.num(n)} ${V.many(n)} ${a("orderAll").replace(" ", "\u00a0")}</h2>
<fieldset id="step-filter" aria-label="${a("stepFilter")}">${["stepAll","stepFirst","stepSecond","stepThird"].map((k,i)=>`<label><input type="radio" name="initiation-step" value="${i}"${i?"":" checked"}><span>${a(k)}</span></label>`).join("")}</fieldset>
<button type="button" id="dhama-filter" aria-pressed="false">${a("stepDhama")}</button>
<details id="browse"><summary id="browse-toggle"><span>${a("yearsAndPlaces")}</span><span id="browse-current">1966</span></summary>
<fieldset id="facet" aria-label="${a("how")}">${[["y", "years"], ["p", "places"]].map(([v, k], i) => `<label><input type="radio" name="facet" value="${v}"${i ? "" : " checked"}><span>${a(k)}</span></label>`).join("")}</fieldset>
<div id="pick"><ul id="bars">${C.bars}</ul>
<div id="at"><ul>${C.at}</ul><button type="button" class="pill" id="all-places"${V.byPlace.size<=24?" hidden":""}>${a("allPlaces")}</button></div></div>
<p class="exact">${t("exact")}</p><p id="step-exact" class="exact" hidden>${t("stepExact")}</p></details></section>
<section id="list">${V.year("1966")}</section>
<div id="words"><p class="founder">${t("founder")}</p>${words.map((w) => quote(w, l)).join("\n")}</div>
</main>
<div id="rail" data-mode="y"><div class="r-y">${C.ry}</div><div class="r-p">${C.rp}</div></div>
<dialog id="who" tabindex="-1" autofocus aria-labelledby="who-name"><div id="who-close"><button type="button" class="x" aria-label="${a("close")}">${CROSS}</button></div><div id="who-in"></div></dialog>
${footBar(menu, notes)}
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
