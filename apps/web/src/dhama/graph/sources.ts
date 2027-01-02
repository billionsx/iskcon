/**
 * Сводка связей всего сайта: что есть на сайте и как одно связано с другим. Закон: docs/dhama/svyazi.md.
 *
 * Читает то, что уже есть (файлы сайта и снимок открытых таблиц базы, base.*.json.gz), и приводит сущности и связи к одному виду. Источники не меняет.
 * Одна сущность из нескольких источников сходится к одному ключу. Закрытое не входит: о составе Махабхава Дхамы говорит только открытый список
 * original-extras.json, личностей, чьё место ещё готовится, нет уже в снимке. Указатель для поиска из сводки делает pack.ts.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join as path } from "node:path";
import { KINDS, RELS, type Edge, type Kind, type Node, type Rel, type Sure } from "./model";
import { core, forms, index, near, split } from "./words";
import { HEADS } from "../persons/heads";
import { SITE_ORDER, SITE_PAGES, DHAMA_PARTS, LEVELS, sayOf, DHAMA_SLUGS } from "../pages";
import { ETERNAL, ETERNAL_RU, REFS, SOULS } from "../chrono/data";
import { lite } from "../lite";
import { thumbFor } from "../../personaGallery";
import { captionFact, compileCatalogue, code } from "../archive/photos/catalogue";
import { loadPublicSource } from "../events/compile";

export interface Entry extends Node { /** Слова, по которым ищут, но которые не показывают. */ extra?: string }
export interface Graph { nodes: Map<string, Entry>; edges: Map<string, Edge>; alias: Map<string, string>; lost: [string, number][]; merged: string[]; counts: { inDhama: number; life: number; photos: number; records: number } }
type P2 = { en: string; ru: string };

/** web — папка apps/web. */
export function collect(web: string): Graph {
const ROOT = path(web, "../.."), WEB = web, D = path(WEB, "src/dhama"), HERE = path(D, "graph");
const json = <T = any>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T, BASE = Object.assign({}, ...["registry", "places", "media"].map((n) => JSON.parse(gunzipSync(readFileSync(path(HERE, `base.${n}.json.gz`))).toString("utf8")))) as Record<string, any[]>, db = <T = any>(t: string): T[] => BASE[t] as T[];

const nodes = new Map<string, Entry>(), edges = new Map<string, Edge>(), alias = new Map<string, string>(), lost = new Map<string, number>();
const real = (k: string): string => { let n = 0; while (alias.has(k) && n++ < 5) k = alias.get(k)!; return k; };
const miss = (what: string) => lost.set(what, (lost.get(what) ?? 0) + 1);
const cut = (s: string | undefined | null, n: number) => { const t = (s ?? "").replace(/\s+/g, " ").trim(); if (t.length <= n) return t; const c = t.slice(0, n), at = c.lastIndexOf(" "); return c.slice(0, at > n * 0.6 ? at : n).replace(/[\s,;:.–-]+$/, "") + "…"; };
/** Новая сущность или дополнение к той, что уже есть: заполненное не затирается, имена и тексты складываются. */
function put(n: Entry): string {
  const key = real(n.key), old = nodes.get(key);
  if (!old) { nodes.set(key, { ...n, key }); return key; }
  for (const k of ["type", "ru", "en", "lineRu", "lineEn", "href", "img", "date", "to", "place", "lat", "lng", "dhama", "sure", "near"] as const) if ((old[k] === undefined || old[k] === "") && n[k] !== undefined) (old as any)[k] = n[k];
  old.rank = Math.max(old.rank, n.rank); old.names = [...new Set([...(old.names ?? []), ...(n.names ?? []), n.ru, n.en])].filter(Boolean);
  if (n.extra) old.extra = [old.extra, n.extra].filter(Boolean).join("\n");
  for (const k of ["textRu", "textEn"] as const) if (n[k] && !(old[k] ?? "").includes(n[k]!)) old[k] = [old[k], n[k]].filter(Boolean).join("\n");
  return key;
}
function tie(from: string | undefined, rel: Rel, to: string | undefined, src: string, more: { note?: string; sure?: Sure } = {}) {
  if (!from || !to) return; from = real(from); to = real(to); if (from === to) return;
  if ((RELS[rel] as any).same && from > to) [from, to] = [to, from];
  const k = `${from}|${rel}|${to}`; if (!edges.has(k)) edges.set(k, { from, rel, to, src, ...more });
}

const head = new Map<string, string>(); for (const h of HEADS) for (const l of (h as any).library ?? []) head.set(l, h.id);

/* ── места ── */
const region = { ru: new Intl.DisplayNames("ru", { type: "region" }), en: new Intl.DisplayNames("en", { type: "region" }) };
const COUNTRY_RU: Record<string, string> = { US: "США", GB: "Великобритания", HK: "Гонконг" }, COUNTRY_EN: Record<string, string> = { US: "USA", GB: "Great Britain", HK: "Hong Kong" };
const country = (c: string): string | undefined => {
  if (!/^[A-Z]{2}$/.test(c)) return; const key = `place:country-${c.toLowerCase()}`; if (nodes.has(key)) return key;
  const ru = COUNTRY_RU[c] ?? region.ru.of(c) ?? c, en = COUNTRY_EN[c] ?? region.en.of(c) ?? c; if (ru === c) return;
  const extra: Record<string, string[]> = { GB: ["England", "Англия", "Scotland", "United Kingdom"], US: ["America", "Америка", "United States"] };
  return put({ key, kind: "place", type: "country", ru, en, rank: 30, names: extra[c], src: "cities" });
};
/** Имя страны по-английски → код: центры записаны и так и так. */
const ISO = new Map<string, string>(Object.entries({ "united states of america": "US", "united kingdom": "GB", wales: "GB", scotland: "GB", netherland: "NL", "czech republic": "CZ", "burma(myanmar)": "MM", "ivory coast": "CI", swaziland: "SZ", macedonia: "MK", "bosina & herzegovina": "BA", turkey: "TR", "trinidad and tobago": "TT" }));
for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const c = String.fromCharCode(a, b), n = region.en.of(c); if (n && n !== c && !ISO.has(n.toLowerCase())) ISO.set(n.toLowerCase(), c); }
const iso = (s?: string | null): string | undefined => (!s ? undefined : /^[A-Z]{2}$/.test(s) ? s : ISO.get(s.toLowerCase()));
const km = (a: number, b: number, c: number, d: number) => { const r = Math.PI / 180, h = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const placeBy = new Map<string, string>();   // имя места в нижнем регистре → ключ
const nameKey = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").normalize("NFC").toLowerCase().replace(/ё/g, "е").replace(/[‐‑–—-]/g, "-").trim();
const know = (name: string, key: string) => { const k = nameKey(name); if (k && !placeBy.has(k)) placeBy.set(k, key); };
for (const line of readFileSync(path(HERE, "cities.txt"), "utf8").split("\n")) {
  if (!line || line.startsWith("#")) continue;
  const [id, en, ru, where, at, also = ""] = line.split("|"), [lat, lng] = at ? at.split(",").map(Number) : [], key = `place:${id}`, names = also.split(";").filter(Boolean), sea = where === "-", part = where.startsWith("~");
  put({ key, kind: "place", type: sea ? "sea" : part ? "region" : "city", ru, en, lat, lng, rank: 40, names, src: "cities" });
  const c = sea ? undefined : country(where.replace("~", "")); tie(key, "within", c, "cities"); for (const n of [en, ru, ...names]) know(n, key);
}
for (const [en, ru, c] of [["India", "Индия", "IN"], ["USA", "США", "US"], ["Germany", "Германия", "DE"], ["Mexico", "Мексика", "MX"], ["Australia", "Австралия", "AU"], ["England", "Англия", "GB"], ["Canada", "Канада", "CA"], ["France", "Франция", "FR"], ["Italy", "Италия", "IT"], ["Switzerland", "Швейцария", "CH"], ["Fiji", "Фиджи", "FJ"], ["Mauritius", "Маврикий", "MU"], ["South Africa", "Южная Африка", "ZA"], ["Japan", "Япония", "JP"], ["Kenya", "Кения", "KE"], ["Malaysia", "Малайзия", "MY"], ["New Zealand", "Новая Зеландия", "NZ"], ["Pakistan", "Пакистан", "PK"], ["Brazil", "Бразилия", "BR"], ["Russia", "Россия", "RU"], ["Ecuador", "Эквадор", "EC"], ["Trinidad", "Тринидад", "TT"], ["Indonesia", "Индонезия", "ID"], ["Dominican Republic", "Доминиканская Республика", "DO"], ["Argentina", "Аргентина", "AR"], ["Puerto Rico", "Пуэрто-Рико", "PR"], ["Sweden", "Швеция", "SE"], ["Philippines", "Филиппины", "PH"], ["Costa Rica", "Коста-Рика", "CR"], ["Colombia", "Колумбия", "CO"], ["Venezuela", "Венесуэла", "VE"], ["China", "Китай", "CN"], ["El Salvador", "Сальвадор", "SV"], ["Guatemala", "Гватемала", "GT"], ["Peru", "Перу", "PE"], ["East Pakistan", "Восточный Пакистан", "BD"]] as const) { const k = country(c)!; know(en, k); know(ru, k); }

/** Места страниц личностей (persons/places.json): те же места, что и города, если имя совпало. */
for (const [id, p] of Object.entries(json<Record<string, { name: P2; where: P2; about: P2; google: string; who?: string[] }>>(path(D, "persons/places.json")))) {
  const key = `place:${id.replace(/^place-/, "")}`, same = placeBy.get(nameKey(p.name.en)) ?? placeBy.get(nameKey(p.name.ru)), at = /query=(-?[\d.]+)(?:%2C|,)(-?[\d.]+)/.exec(p.google);
  if (same && same !== key) alias.set(key, same);
  const k = put({ key, kind: "place", type: (p as { photo?: unknown }).photo ? "city" : "holy", ru: p.name.ru, en: p.name.en, lineRu: p.where.ru, lineEn: p.where.en, ...((p as { photo?: unknown }).photo ? {} /* строка фотоархива: город известен, слова о нём сказаны о снимке, а не о месте */ : { textRu: p.about.ru, textEn: p.about.en }), lat: at ? +at[1] : undefined, lng: at ? +at[2] : undefined, rank: (p as { photo?: unknown }).photo ? 40 : 60, src: "persons/places.json" });
  for (const n of [p.name.ru, p.name.en]) know(n, k);
  if (/India|Индия/.test(p.where.en)) tie(k, "within", country("IN"), "persons/places.json");
  for (const w of p.who ?? []) tie(personKey(w), "was-at", k, "persons/places.json", { sure: "primary" });
}
const CUT = / (?:temple|airport|храм|аэропорт)$/i;
/** Строка места из летописи и архивов: «Juhu, Bombay», «Flight from Delhi to London» → точное место и города. */
function spots(en: string, ru: string, src: string, known = false): string[] {
  en = en.trim(); ru = ru.trim(); if (!en) return [];
  const whole = placeBy.get(nameKey(en)) ?? placeBy.get(nameKey(ru)); if (whole) return [whole];
  const key = nameKey(en), hit: [number, string][] = []; let left = ` ${key} `;
  for (const [n, k] of [...placeBy].filter(([n]) => /[a-z]/.test(n) && n.length > 3).sort((a, b) => b[0].length - a[0].length)) { const at = left.search(new RegExp(`(?<![a-z-])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z-])`)); if (at >= 0) { hit.push([at, k]); left = left.slice(0, at) + " ".repeat(n.length) + left.slice(at + n.length); } }
  const rest = left.replace(/[\s,]/g, "");
  let list = [...new Set(hit.sort((a, b) => a[0] - b[0]).map((x) => x[1]))];
  const cities = list.filter((k) => nodes.get(k)!.type !== "country" && nodes.get(k)!.type !== "region" && nodes.get(k)!.type !== "sea"); if (cities.length) list = cities;
  if (list.length === 1 && !rest) return list;   // «Butler, Pennsylvania»: город и край, а не место внутри города
  if (known) return list;
  if (!list.length) { miss(`место: ${en} = ${ru}`); return []; }
  if (list.length > 1 || /^(flight|train|night train|bus|on the road|traveling|at sea|aboard|near |a village|a mango)/i.test(en)) return list;
  // одно место внутри города: храм, улица, парк
  const id = `place:${slug(en)}`; if (!nodes.has(id)) { put({ key: id, kind: "place", type: "spot", ru, en, rank: CUT.test(en) ? 22 : 20, src }); tie(id, "within", list[0], src); know(en, id); know(ru, id); }
  return [id];
}
function slug(s: string) { return s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

/* ── личности ── */
function personKey(id: string): string { return real(`person:${head.get(id) ?? id}`); }
for (const [l, h] of head) if (l !== h) alias.set(`person:${l}`, `person:${h}`);
/** Номера, под которыми личность стоит в разных частях сайта. Слева номер части, справа номер личности. Проверено по именам. */
const SAME: Record<string, string> = { gauranga: "chaitanya", svarupa: "svarupa-damodara", sanatana: "sanatana-goswami", rupa: "rupa-goswami", rdasa: "raghunatha-das-goswami", rbhatta: "raghunatha-bhatta-goswami", gopala: "gopala-bhatta-goswami", padmanabha: "padmanabha-tirtha", madhava: "madhava-tirtha", akshobhya: "akshobhya-tirtha", rajendra: "rajendra-tirtha", jayadharma: "jayadharma-muni", lakshmipati: "lakshmipati-tirtha", purushottama: "purushottama-tirtha", dayanidhi: "dayanidhi-tirtha", brahmanya: "brahmanya-tirtha" };

const ENT = db("entities"), NAMES = db("entity_names"), PROF = new Map(db("entity_profiles").map((x: any) => [x.entity_id, x])), IMG = new Map(db("content_items").filter((x: any) => x.type === "personality" && x.hero_image).map((x: any) => [x.slug, x.hero_image]));
/** Тексты прежней базы перед показом: слова по закону сайта (docs/dhama/names.md). Предложение, где «Господь» стоит без имени или говорится об алтаре, не показывается, по нему только ищут. */
const CASE: Record<string, string> = { я: "Гауранга", и: "Гауранги", е: "Гауранге", ю: "Гаурангу", ей: "Гаурангой" };
/** Закон имён в строках о сущности: о Гауранге Махапрабху говорится этим именем. Слова внутри «ёлочек» (названия, цитаты) и собственные имена (Шри Чайтанья Матх, Чайтанья дас) не трогаются. */
const named = (t: string): string => t.replace(/(?<!«[^»]*)(?<!Байтхака )(?:Господ[ьауеом]+ )?(?:Шри )?(?:Кришн[аеыуой]+ )?Чайтань(ей|[иею])(?: Махапрабху)?(?![а-яё-])/g, (_m, c) => `${CASE[c]} Махапрабху`).replace(/(?<!«[^»]*)(?:Господь )?(?:Шри )?(?:Кришна )?Чайтанья Махапрабху/g, "Гауранга Махапрабху"), namedEn = (t: string): string => t.replace(/(?:Lord )?Śrī (?:Kṛṣṇa )?Caitanya Mahāprabhu|Śrī Caitanya(?! M| S|-)/g, "Gaurāṅga Mahāprabhu");
const law = (t?: string | null): string => (t ?? "").replace(/(?<!«)(?:Господ[ьауеом]+ )?(?:Шри )?(?:Кришн[аеыуой]+ )?Чайтань(ей|[яиею]) Махапрабху/g, (_m, c) => `${CASE[c]} Махапрабху`).replace(/Одиш(?=[аиеуой])/g, "Орисс").replace(/Ориссой/g, "Ориссой").replace(/Орисси/g, "Ориссы").split(/(?<=[.!?])\s+|\n/).filter((x) => !/Господ(?:ь|а|у|ом|е)(?! «?[А-ЯЁ])|алтар|Mah[āa]bh[āa]va Dh|Махабхава Дхам/.test(x)).join(" ").trim();
const CATS = new Map<string, string[]>(); for (const c of db("entity_categories") as any[]) (CATS.get(c.entity_id) ?? CATS.set(c.entity_id, []).get(c.entity_id)!).push(c.category);
const LILA: [string, string, string][] = [["lila-gauranga", "Гауранга Лила", "Gaurāṅga Līlā"], ["lila-krishna", "Кришна Лила", "Kṛṣṇa Līlā"], ["ramayana", "«Рамаяна»", "Rāmāyaṇa"], ["mahabharata", "«Махабхарата»", "Mahābhārata"], ["lila-bhagavatam", "«Шримад-Бхагаватам»", "Śrīmad-Bhāgavatam"]];
const canon = new Map<string, Record<string, string>>(), others = new Map<string, string[]>();
for (const n of NAMES as any[]) { if (n.kind === "canonical") (canon.get(n.entity_id) ?? canon.set(n.entity_id, {}).get(n.entity_id)!)[n.lang] ??= n.value; (others.get(n.entity_id) ?? others.set(n.entity_id, []).get(n.entity_id)!).push(n.value); }
const entKind = new Map<string, string>();
/** О ком сайт рассказывает сам: тексты прежней базы о них не показываются, по ним только ищут. */
const told = new Set([...HEADS.map((h) => `person:${h.id}`), ...["chaitanya", "svarupa-damodara-goswami", "sarvabhauma-bhattacharya", "rupa-goswami", "prataparudra", "bhavananda-raya", "pradyumna-mishra"].map((x) => `person:${x}`)]), own = (k: string) => told.has(k);
const KIND: Record<string, Kind> = { personality: "person", place: "place", scripture: "work" };
for (const e of ENT as any[]) {
  const c = canon.get(e.id) ?? {}, kind = KIND[e.type]; if (!kind) { miss(`вид сущности ${e.type}`); continue; }
  let key = kind === "person" ? personKey(e.id) : `${kind}:${e.id}`; const ru = c.ru ?? c.en ?? e.id, en = c.iast ?? c.en ?? ru, p = PROF.get(e.id) as any;
  if (kind === "place") { const same = placeBy.get(nameKey(ru)) ?? placeBy.get(nameKey(en)); if (same) { alias.set(key, same); key = same; } }
  entKind.set(e.id, key); const full = [p?.summary, p?.biography, p?.contribution].filter(Boolean).join("\n"), lila = kind === "person" ? LILA.find(([x]) => CATS.get(e.id)?.includes(x)) : undefined;
  put({ key, kind, type: kind === "place" ? "holy" : undefined, ru, en, lineRu: cut(law(e.note) || law(p?.summary), 150) || lila?.[1], lineEn: lila?.[2], img: kind === "person" ? thumbFor(e.id, IMG.get(e.id) as string) ?? undefined : undefined, names: others.get(e.id), extra: full, ...(own(key) ? {} : { textRu: law(full) || undefined }), rank: 30, src: `entities/${e.id}` });
  if (kind === "place") for (const n of others.get(e.id) ?? []) know(n, real(key));
}
/** Страницы личностей. */
const cards = new Map(json<any[]>(path(D, "persons/cards.json")).map((c) => [c.id, c]));
for (const h of HEADS as any[]) {
  if (h.status !== "live") continue; const c = cards.get(h.id);
  const k = put({ key: `person:${h.id}`, kind: "person", ru: h.short?.ru ?? h.name.ru, en: h.short?.en ?? h.name.en, lineRu: c?.line?.ru, lineEn: c?.line?.en, img: c?.photo?.src, href: `/${h.slug}`, rank: 100, names: [h.name.ru, h.name.en, ...(h.aliases ?? []), ...(h.aliasesRu ?? [])], src: `persons/${h.id}` }), n = nodes.get(k)!;
  n.ru = h.short?.ru ?? h.name.ru; n.en = h.short?.en ?? h.name.en; n.href = `/${h.slug}`; if (c) { n.img = c.photo?.src ?? n.img; n.lineRu = c.line?.ru ?? n.lineRu; n.lineEn = c.line?.en ?? n.lineEn; }
}
function resolvePerson(id: string, en?: string, ru?: string): string {
  const want = SAME[id] ?? id; for (const c of [want, `${want}-goswami`, `${want}-gosvami`, `${want}-thakura`, `${want}-dasa`]) { const k = personKey(c); if (nodes.has(k)) { if (c !== id) alias.set(`person:${id}`, k); return k; } }
  const a = byCore.get(core(en ?? "")) ?? byCore.get(core(ru ?? "")); if (a?.length === 1) { alias.set(`person:${id}`, a[0]); return a[0]; }
  return `person:${id}`;
}
const byCore = new Map<string, string[]>();
function remember() { byCore.clear(); for (const n of nodes.values()) if (n.kind === "person") for (const v of new Set([n.ru, n.en, ...(n.names ?? [])].map(core))) { const a = byCore.get(v) ?? byCore.set(v, []).get(v)!; if (!a.includes(n.key)) a.push(n.key); } }
remember();

/** Личности без своей страницы, о которых рассказывают страницы других. */
for (const [id, p] of Object.entries(json<Record<string, any>>(path(D, "persons/people.json")))) {
  const key = resolvePerson(id, p.name.en, p.name.ru), t = (l: "en" | "ru") => p.rows.flatMap((r: any) => r.items.map((i: any) => i.text[l])).join("\n");
  put({ key, kind: "person", ru: p.name.ru, en: p.name.en, lineRu: p.rows[0]?.items[0]?.text.ru, lineEn: p.rows[0]?.items[0]?.text.en, textRu: t("ru"), textEn: t("en"), rank: 70, names: [p.full.ru, p.full.en], src: "persons/people.json" });
  const n = nodes.get(real(key))!; n.ru = p.name.ru; n.en = p.name.en; n.lineRu = cut(p.rows[0]?.items[0]?.text.ru, 150); n.lineEn = cut(p.rows[0]?.items[0]?.text.en, 150);
}
remember();
const PAR: Record<string, [Rel, boolean?]> = { "see-also": ["see"], "appears-in": ["appears-in"], "disciple-of": ["disciple-of"], "gauranga-lila-identity": ["is-in-krishna-lila"], "author-of": ["author-of"], "son-of": ["child-of"], "father-of": ["child-of", true], "mother-of": ["child-of", true], "abode-of": ["was-at", true], "part-of": ["part-of"], "brother-of": ["sibling-of"], "sister-of": ["sibling-of"], "wife-of": ["spouse-of"], "husband-of": ["spouse-of"], "avatar-of": ["avatar-of"], "associate-of": ["associate-of"], "expansion-of": ["expansion-of"], near: ["near"], "godbrother-of": ["godbrother-of"], "shaktyavesha-of": ["avatar-of"], "nephew-of": ["kin-of"], "speaker-of": ["speaker-of"], "hearer-of": ["hearer-of"], "foster-son-of": ["child-of"], "grandson-of": ["kin-of"], "narrator-of": ["speaker-of"] };
for (const r of db("entity_relations") as any[]) {
  const a = entKind.get(r.from_id), b = entKind.get(r.to_id), m = PAR[r.relation]; if (!a || !b || !m) { miss(`связь ${r.relation}: ${a ? "" : r.from_id} ${b ? "" : r.to_id}`); continue; }
  let [rel, turn] = m; if (rel === "part-of" && a.startsWith("place:") && b.startsWith("place:")) rel = "within"; if (rel === "near" && !a.startsWith("place:")) rel = "see";
  if (rel === "was-at" && !(turn ? b : a).startsWith("person:")) rel = "see";
  turn ? tie(b, rel, a, "entity_relations", { sure: "secondary" }) : tie(a, rel, b, "entity_relations", { sure: "secondary" });
}
/** Открытый состав Махабхава Дхамы. */
const roster = json<any>(path(ROOT, "docs/data/dhama/original-extras.json")).roster as { title: string; items: { name: string; id?: string }[] }[];
let inDhama = 0; for (const g of roster) for (const i of g.items) { if (!i.id) continue; const n = nodes.get(personKey(i.id)) ?? nodes.get(real(`place:${i.id}`)); if (n) { n.dhama = 1; n.rank = Math.max(n.rank, 55); inDhama++; } else miss(`состав Дхамы: ${i.name} (${i.id})`); }

/* ── святые места ── */
const dhamaKey: Record<string, string> = {};
for (const d of db("dhamas") as any[]) dhamaKey[d.id] = placeBy.get(nameKey(d.name)) ?? put({ key: `place:${d.id}`, kind: "place", type: "holy", ru: d.name, en: d.iast, lat: d.center_lat, lng: d.center_lng, rank: 60, src: `dhamas/${d.id}` });
const tirtha = new Map<string, string>();
for (const t of db("tirthas") as any[]) {
  const same = placeBy.get(nameKey(t.name)) ?? (t.iast ? placeBy.get(nameKey(t.iast)) : undefined), key = same ?? `place:${t.dhama_id}-${t.id}`;
  const k = put({ key, kind: "place", type: "holy", ru: t.name, en: t.iast || t.name, lineRu: cut(law(t.blurb), 150) || undefined, textRu: law(t.about || ((t.blurb ?? "").length > 150 ? t.blurb : "") || "") || undefined, extra: [t.blurb, t.about].filter(Boolean).join("\n"), lat: t.lat ?? undefined, lng: t.lng ?? undefined, img: t.hero_image || undefined, rank: 35, href: `/dhama/${t.dhama_id}/${t.id}`, ruOnly: 1, src: `tirthas/${t.id}` });
  tirtha.set(t.id, k); tirtha.set(`${t.dhama_id}/${t.id}`, k); tie(k, "within", dhamaKey[t.dhama_id], "tirthas");
}
for (const r of db("tirtha_persons") as any[]) { const k = r.entity_id && entKind.get(r.entity_id); if (k) tie(k, k.startsWith("person:") ? "was-at" : "see", tirtha.get(r.tirtha_id), "tirtha_persons", { sure: "secondary" }); }
for (const r of db("entity_links") as any[]) { if (r.kind !== "tirtha") continue; const k = entKind.get(r.entity_id), t = tirtha.get(r.ref) ?? tirtha.get(String(r.ref).split("/").pop()!); if (k && t) tie(k, k.startsWith("person:") ? "was-at" : "see", t, "entity_links", { sure: "secondary" }); else miss(`тиртха ${r.ref}`); }

/* ── центры ── */
const CT: Record<string, P2> = { temple: { ru: "Храм", en: "Temple" }, restaurant: { ru: "Ресторан", en: "Restaurant" }, farm: { ru: "Ферма", en: "Farm" } };
const towns = [...nodes.values()].filter((n) => n.kind === "place" && n.type === "city" && n.lat);
/* Точки снимка, которые указывают на другой город: Вриндаван стоял в США, австралийский Ньюкасл в Англии, Остин в Нью-Йорке, Денпасар посреди Калимантана. Место остаётся, точка и связь по близости нет. Исправленная в базе точка проходит сама. */
const ASTRAY: Record<string, [number, number]> = { vrindavan: [39.967, -80.607], newcastle: [54.972, -1.63], austin: [40.713, -74.006], denpasar: [-0.789, 113.921] };
for (const c of db("centers") as any[]) {
  const wrong = ASTRAY[c.slug]; if (wrong && c.lat && km(c.lat, c.lng, ...wrong) < 5) c.lat = c.lng = null;
  const cc = iso(c.country), t = CT[c.type], where = (l: "ru" | "en") => [t?.[l], c.city, cc && nodes.get(country(cc) ?? "")?.[l]].filter(Boolean).join(", "); if (c.country && !cc) miss(`страна центра: ${c.country}`);
  const k = put({ key: `center:${c.slug}`, kind: "center", type: c.type, ru: c.name, en: c.name, lineRu: where("ru"), lineEn: where("en"), lat: c.lat ?? undefined, lng: c.lng ?? undefined, rank: 25, href: `/iskcon/centers/${c.slug}`, ruOnly: 1, src: `centers/${c.slug}` });
  const near = c.lat ? towns.map((n) => [km(c.lat, c.lng, n.lat!, n.lng!), n.key] as const).sort((a, b) => a[0] - b[0])[0] : undefined, city = (c.city && placeBy.get(nameKey(c.city))) || (near && near[0] < 25 ? near[1] : undefined);
  tie(k, "within", city || (cc ? country(cc) : undefined), "centers");
}

/* ── книги и труды ── */
const LIB = path(WEB, "src/library"), cat = json<any>(path(LIB, "catalog.json")), ready = json<any>(path(LIB, "ready.json")), PRABHUPADA = "person:prabhupada";
const bookBy = new Map<string, string>();
for (const b of cat.books) {
  const key = `book:${b.id}`, twin = [b.id, ...[...entKind].filter(([, k]) => k.startsWith("work:") && nodes.has(k) && [b.title.ru, b.title.en].some((t) => core(t) === core(nodes.get(k)!.ru) || core(t) === core(nodes.get(k)!.en)) && b.id !== "nod").map(([i]) => i)].find((i) => entKind.get(i)?.startsWith("work:")), ent = twin && entKind.get(twin); if (ent?.startsWith("work:")) alias.set(ent, key);
  const was = ent && nodes.get(ent); if (was && ent !== key) { nodes.delete(ent!); nodes.set(key, { ...was, key, kind: "book" }); }
  const k = put({ key, kind: "book", ru: b.title.ru, en: b.title.en, lineRu: b.about?.ru, lineEn: b.about?.en, date: /\d{4}/.exec(b.year?.en ?? "")?.[0], href: `/prabhupada-books/${b.slug}`, rank: 85, names: [b.slug.replace(/-/g, " ")], textRu: [b.about?.ru, b.edition?.ru, b.note?.ru].filter(Boolean).join("\n"), textEn: [b.about?.en, b.edition?.en, b.note?.en].filter(Boolean).join("\n"), src: "library/catalog.json" }), n = nodes.get(k)!;
  Object.assign(n, { kind: "book", ru: b.title.ru, en: b.title.en, lineRu: b.about?.ru, lineEn: b.about?.en, href: `/prabhupada-books/${b.slug}`, img: `/media/library/covers/${ready.ru[b.id] ? "*" : "en"}/${b.id}.jpg` });
  bookBy.set(b.id, k); tie(PRABHUPADA, "author-of", k, "library/catalog.json", { sure: "primary" });
}
for (const [f, t] of edges) { const a = real(t.from), b = real(t.to); if (a !== t.from || b !== t.to) { edges.delete(f); if (a !== b) edges.set(`${a}|${t.rel}|${b}`, { ...t, from: a, to: b }); } }
const BY: Record<string, string> = { bvt: "person:bhaktivinoda", bst: "person:bhaktisiddhanta", jdb: "person:jagannatha-dasa-babaji", gkdb: "person:gaurakishora-dasa-babaji" };
const WK: Record<string, P2> = { song: { en: "Song", ru: "Песня" }, songs: { en: "Songbook", ru: "Сборник песен" }, article: { en: "Article", ru: "Статья" }, chapter: { en: "Chapter", ru: "Глава" }, book: { en: "Book", ru: "Книга" }, commentary: { en: "Commentary", ru: "Комментарий" }, edition: { en: "Edition", ru: "Издание" }, poem: { en: "Poem", ru: "Поэма" }, journal: { en: "Journal", ru: "Журнал" }, speech: { en: "Speech", ru: "Речь" }, saying: { en: "Saying", ru: "Изречение" }, letter: { en: "Letter", ru: "Письмо" }, almanac: { en: "Almanac", ru: "Альманах" } };
const songs = json<Record<string, any>>(path(LIB, "acharya/texts.json"));
const works = new Map<string, string>(); for (const e of edges.values()) if (e.rel === "author-of" && Object.values(BY).includes(e.from) && nodes.get(e.to)?.kind === "work") works.set(core(nodes.get(e.to)!.en), e.to);
for (const w of json<any>(path(LIB, "acharya/works.json")).works) {
  const t = songs[w.id], all = (x: any): string => typeof x === "string" ? x : Array.isArray(x) ? x.map(all).join("\n") : x && typeof x === "object" ? Object.values(x).map(all).join("\n") : "";
  const twin = ["book", "poem", "songs", "commentary", "edition"].includes(w.kind) ? works.get(core(w.title.en)) : undefined; if (twin && twin !== `work:${w.id}` && !nodes.has(`work:${w.id}`)) { alias.set(`work:${w.id}`, twin); works.delete(core(w.title.en)); }
  const k = put({ key: `work:${w.id}`, kind: w.kind === "song" ? "song" : "work", type: w.kind, ru: w.title.ru ?? w.title.en, en: w.title.en, lineRu: [WK[w.kind]?.ru, w.about?.ru].filter(Boolean).join(". "), lineEn: [WK[w.kind]?.en, w.about?.en].filter(Boolean).join(". "), date: /\d{4}/.exec(w.year ?? "")?.[0], href: w.open ? w.href : undefined, rank: w.open ? 50 : 22, textRu: t ? all([t.iast, t.ru]) : undefined, textEn: t ? all([t.iast, t.en]) : undefined, src: "library/acharya/works.json" });
  tie(BY[w.by], "author-of", k, "library/acharya/works.json", { sure: "primary" });
}
for (const b of json<any>(path(LIB, "acharya/catalog.json")).books) { const k = put({ key: `book:${b.id}`, kind: "book", ru: b.title.ru, en: b.title.en, lineRu: b.about?.ru, lineEn: b.about?.en, date: /\d{4}/.exec(b.year?.en ?? "")?.[0], href: `/acharya-books/${b.slug}`, rank: 80, src: "library/acharya/catalog.json" }); bookBy.set(b.id, k); tie(BY[b.by], "author-of", k, "library/acharya/catalog.json", { sure: "primary" }); }

/* ── ученики Шрилы Прабхупады ── */
type Dis = [string, string, string, string, number, any];
const dis = json<{ places: [string, string, string, string][]; people: Dis[] }>(path(D, "disciples/disciples.json")), SP = "disciples/disciples.json";
const disAt = dis.places.map(([en, ru]) => (/Traveling|Gurukula/.test(en) ? undefined : spots(en, ru, SP)[0]));
const coreCount = new Map<string, number>(); for (const p of dis.people) coreCount.set(core(p[0]), (coreCount.get(core(p[0])) ?? 0) + 1);
const discOfSP = new Set([...edges.values()].filter((e) => e.rel === "disciple-of" && e.to === PRABHUPADA).map((e) => e.from)), merged: string[] = [];
const END_RU: Record<string, string> = { m: " дас", f: " деви даси", d: " даси", "": "" }, END_EN: Record<string, string> = { m: " dāsa", f: " devī dāsī", d: " dāsī", "": "" };
const sayRu = (d: string) => { const [y, m, k] = d.split("-"), M = "января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split(" "), N = "январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь".split(" "); return !m ? `${y} год` : k ? `${+k} ${M[+m - 1]} ${y} года` : `${N[+m - 1]} ${y} года`; };
const sayEn = (d: string) => { const [y, m, k] = d.split("-"), M = "January February March April May June July August September October November December".split(" "); return !m ? y : k ? `${M[+m - 1]} ${+k}, ${y}` : `${M[+m - 1]} ${y}`; };
/** Промежуток и приблизительная дата словами: день не выдаётся за точный. */
const span = (d: string, to: string | undefined, near: boolean, ru: boolean): string => {
  const say = ru ? sayRu : sayEn, a = d.split("-"), b = to?.split("-") ?? []; let s = say(d);
  if (to && to !== d) { if (a.length === 1 && b.length === 1) s = ru ? `${d}–${to} годы` : `${d}–${to}`; else if (a.length === 3 && b.length === 3 && a[0] === b[0] && a[1] === b[1]) s = ru ? say(d).replace(/^\d+/, `${+a[2]}–${+b[2]}`) : say(d).replace(/ \d+,/, ` ${+a[2]}–${+b[2]},`); else s = `${a[0] === b[0] && a.length > 1 && b.length > 1 ? say(d).replace(ru ? / \d{4} года$/ : /,? \d{4}$/, "") : say(d)} — ${say(to)}`; }
  return near ? (ru ? `примерно ${s}` : `about ${s}`) : s;
};
/** Что редакция держит спорным и какой рассказ говорит о том же обряде, что и список учеников: одно решение на весь сайт, dhama/events/compile.ts. */
const held = loadPublicSource(D).events, heldLife = new Set(held.filter((e) => e.conflict && e.kind !== "initiation").map((e) => `${e.iso}|${e.en}`)), heldStep = new Set(held.filter((e) => e.conflict && e.kind === "initiation").flatMap((e) => e.members!.map((m) => `${m.id}:${e.step}`))), sameRite = new Map(held.flatMap((e) => (e.context ?? []).map((c) => [`${e.iso}|${c.en}`, e] as const)));
const differ = (sure: Sure | undefined | false, ru: boolean) => (sure === "disputed" ? (ru ? ". Источники называют разные дни" : ". Sources give different days") : "");
interface Rite { date: string; step: number; at?: string; who: string[]; sure?: Sure } const RITE = [["initiation", "Посвящение учеников Шрилы Прабхупады", "Initiation of Śrīla Prabhupāda’s disciples"], ["second-initiation", "Второе посвящение от Шрилы Прабхупады", "Second initiation from Śrīla Prabhupāda"], ["sannyasa", "Шрила Прабхупада даёт санньясу", "Śrīla Prabhupāda gives sannyāsa"]] as const;
const rites = new Map<string, Rite>(), disName = new Map<string, string[]>();
for (const [en, ru, end, date, at, x] of dis.people) {
  const own = `person:${x.id}`, place = disAt[at], title = x.s3 as [string, string, string, string] | undefined;
  let key = own; if (x.dhama) key = personKey(x.dhama);
  else if (coreCount.get(core(en)) === 1) { const c = [...new Set([core(en), core(ru), ...(title ? [core(title[2]), core(title[3])] : [])].flatMap((v) => byCore.get(v) ?? []))].filter((k) => discOfSP.has(k)); if (c.length === 1) key = c[0]; }
  if (key !== own) { alias.set(own, key); merged.push(`${ru} → ${nodes.get(key)?.ru}`); }
  const where = [dis.places[at]?.[1], dis.places[at]?.[0]], full = title?.[3] && title[3] !== ru ? title[3] : ru + (END_RU[end] ?? ""), fullEn = title?.[2] && title[2] !== en ? title[2] : en + (END_EN[end] ?? "");
  const k = put({ key, kind: "person", type: "disciple", ru: full, en: fullEn, lineRu: ["Ученик Шрилы Прабхупады", "Ученица Шрилы Прабхупады"][end === "m" || !end ? 0 : 1] + (date ? `, ${sayRu(date)}` : "") + (place ? `, ${where[0]}` : ""), lineEn: "Disciple of Śrīla Prabhupāda" + (date ? `, ${sayEn(date)}` : "") + (place ? `, ${where[1]}` : ""), names: [en, ru, x.b].filter(Boolean), rank: 28, href: `/disciples#${x.id}`, src: SP });
  tie(k, "disciple-of", PRABHUPADA, SP, { sure: "primary" }); if (place) tie(k, "initiated-at", place, SP, { sure: x.q ? "disputed" : "primary", note: date || undefined });
  for (const s of ["s2", "s3"] as const) { const p = x.e?.[s[1]]?.p; if (x[s] && p !== undefined && disAt[p]) tie(k, "initiated-at", disAt[p], SP, { sure: "primary", note: x[s][0] || undefined }); }
  for (const [step, on, day, spot] of [[1, date, x.day, place], [2, x.s2?.[0], x.s2?.[1] === "c", disAt[x.e?.[2]?.p ?? -1]], [3, x.s3?.[0], x.s3?.[1] === "c", disAt[x.e?.[3]?.p ?? -1]]] as [number, string?, unknown?, string?][]) {
    if (!day || on?.length !== 10) continue; const sure = heldStep.has(`${x.id}:${step}`) ? "disputed" as const : undefined, id = `${RITE[step - 1][0]}-${on}${spot ? "-" + spot.slice(6) : ""}${sure && step > 1 ? "-disputed" : ""}`; (rites.get(id) ?? rites.set(id, { date: on, step, at: spot, who: [], sure }).get(id)!).who.push(k);
  }
  const c = core(en); (disName.get(c) ?? disName.set(c, []).get(c)!).push(k);
}
const names = (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "ученик" : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? "ученика" : "учеников"}`;
const riteAt = new Map<string, string>();
for (const [id, r] of rites) {
  const p = r.at ? nodes.get(r.at)! : undefined, t = RITE[r.step - 1], own = r.step > 1 && r.who.length < 4 ? r.who.map((w) => nodes.get(real(w))!) : undefined;
  const e = put({ key: `event:${id}`, kind: "event", type: "initiation", ru: t[1] + (p ? `, ${p.ru}` : ""), en: t[2] + (p ? `, ${p.en}` : ""), lineRu: (own?.map((w) => w.ru).join(", ") ?? names(r.who.length)) + differ(r.sure, true), lineEn: (own?.map((w) => w.en).join(", ") ?? `${r.who.length} ${r.who.length === 1 ? "disciple" : "disciples"}`) + differ(r.sure, false), date: r.date, place: r.at, rank: 24, src: SP, sure: r.sure });
  riteAt.set(`${r.date}|${r.step}`, e); tie(e, "at", r.at, SP); tie(e, "who", PRABHUPADA, SP); for (const w of r.who) tie(e, "who", w, SP, { sure: r.sure ?? "primary" });
}

/* ── Парампара и её годы ── */
const soul = new Map<string, string>();
for (const id of ETERNAL) soul.set(id, resolvePerson(id, undefined, ETERNAL_RU[id]));
for (const s of SOULS) { if (s.id === "disciples") continue; const k = resolvePerson(s.page ? HEADS.find((h) => h.slug === s.page)?.id ?? s.id : s.id, undefined, s.ru); soul.set(s.id, k); const w = s.when, d = w.b ?? w.lila?.[0] ?? w.seat?.[0]; put({ key: k, kind: "person", ru: s.ru, en: nodes.get(real(k))?.en ?? s.ru, date: d ? String(d) : undefined, to: w.d ? String(w.d) : w.lila ? String(w.lila[1]) : undefined, rank: 60, src: "chrono/data.ts" }); if (!nodes.get(real(k))!.src.startsWith("entities") && !HEADS.some((h) => `person:${h.id}` === real(k))) miss(`Парампара без записи в базе: ${s.ru} (${s.id})`); }
const TK = { d: "disciple-of", s: "instructed-by", m: "met", n: "follows" } as const;
for (const s of SOULS) for (const t of s.ties) tie(soul.get(s.id), TK[t.kind], soul.get(t.to), "chrono/data.ts", { sure: "primary" });
remember();

/* ── дни явления и ухода ── */
const CALN = json<Record<string, [string, string, string?]>>(path(HERE, "calendar.json"));
const cal = json<any>(path(WEB, "public/data/vaisnava-calendar.json")).events as { date: string; title: string; orig: string; type: string }[];
const dayOf = new Map<string, string>(); for (const [id, d] of Object.entries(json<Record<string, any>>(path(D, "persons/days.json")))) if (id !== "_") for (const w of ["appearance", "disappearance"]) if (d[w]?.event) dayOf.set(d[w].event, resolvePerson(id));
/** Личность календаря: о прежних временах, поэтому однофамильцы из списка учеников не подходят. */
const elder = (v: string) => { const a = (byCore.get(core(v)) ?? []).filter((k) => nodes.get(k)?.type !== "disciple" && !discOfSP.has(k)), b = a.length > 1 ? a.filter((k) => [nodes.get(k)!.ru, nodes.get(k)!.en].some((x) => core(x) === core(v))) : a, c = b.length > 1 ? b.filter((k) => index(nodes.get(k)!.en, ...(nodes.get(k)!.names ?? [])).includes(index(v.replace(/^(Sri|Srila|Srimati|Lord) /, "")))) : b; return c.length === 1 ? c[0] : undefined; };
const CAL: Record<string, string> = { "Sri Srivasa Pandita": "srivasa", "Sri Advaita Acarya": "advaita", "Sri Abhirama Thakura": "ramadasa-abhirama", "Sri Sridhara Pandita": "kholavecha-shridhara", "Lord Balarama": "balarama", "Srimati Sita Thakurani": "sita-advaita", "Sri Kaliya Krsnadasa": "kaliya-krishnadasa", "Sri Jayananda Prabhu": "jayananda-dasa" };
const TODAY = new Date().toISOString().slice(0, 10), days = new Map<string, { ev: (typeof cal)[0]; next?: string }>();
for (const e of cal) { if (e.type === "parana" || /Break fast|^\(|^-{3}|^Last day of the|\(Sun enters/.test(e.orig)) continue; const o = days.get(e.orig) ?? days.set(e.orig, { ev: e }).get(e.orig)!; if (e.date >= TODAY && (!o.next || e.date < o.next)) o.next = e.date; }
for (const [orig, { ev, next }] of days) {
  const own = CALN[orig], m = /^(.*?)\s+--\s+(Appearance|Disappearance)/.exec(orig), who = own ? own[2] && personKey(own[2]) : dayOf.get(orig) ?? (m ? ((v) => (CAL[v] && nodes.has(personKey(CAL[v])) ? personKey(CAL[v]) : elder(v)))(m[1].replace(/\s*\(.*$/, "")) : undefined);
  const n = who ? nodes.get(real(who))! : undefined, ru = own ? own[1] : n && m ? `${m[2] === "Appearance" ? "День явления" : "День ухода"}: ${n.ru}` : ev.title.replace(/\\'/g, "’"), en = own ? own[0] : n && m ? `${m[2] === "Appearance" ? "Appearance day" : "Disappearance day"}: ${n.en}` : orig.replace(/\\'/g, "’").replace(/\s+--\s+/, ". ");
  const k = put({ key: `event:day-${slug(orig)}`, kind: "event", type: m ? (m[2] === "Appearance" ? "appearance-day" : "disappearance-day") : "festival", ru, en, lineRu: next ? `Вайшнавский календарь: ${sayRu(next)}` : "Вайшнавский календарь", lineEn: next ? `Vaiṣṇava calendar: ${sayEn(next)}` : "Vaiṣṇava calendar", date: next, rank: who ? 45 : 38, names: [orig, ev.title], href: "/calendar", ruOnly: 1, src: "vaisnava-calendar.json" });
  if (who) tie(k, "who", who, "vaisnava-calendar.json", { sure: "primary" }); else if (m) miss(`день календаря: ${m[1]}`);
}

/* ── жизнь Шрилы Прабхупады, день за днём ── */
/** Имена учеников в тексте события: только если такое имя в списке одно, событие не раньше посвящения и имя не занято ни Божеством, ни местом. */
const single = new Map<string, string>();
{ const busy = new Set<string>(); for (const n of nodes.values()) if (n.kind !== "person" || n.type !== "disciple" && !discOfSP.has(n.key)) for (const v of [n.ru, n.en, ...(n.names ?? [])]) { const w = split(v); if (w.length <= 3) for (const x of w) for (const f of forms(x)) busy.add(f); }
  for (const [c, k] of disName) if (k.length === 1 && !c.includes(" ") && c.length > 4 && !busy.has(c)) single.set(c, k[0]); }
const landName = (json<any[]>(path(D, "persons/names.json")) as { id: string; page?: any; ru: string; en: string }[]).filter((x) => typeof x.page === "string" && HEADS.some((h) => "/" + h.slug === x.page)).map((x) => ({ k: `person:${HEADS.find((h) => "/" + h.slug === x.page)!.id}`, en: new RegExp(x.en) }));
const BOOKRE: [RegExp, string][] = [[/Bhagavad-g[īi]t[āa]/, "bg"], [/Śrīmad-Bhāgavatam/, "sb"], [/Caitanya-caritāmṛta/, "cc"], [/Nectar of Devotion/, "nod"], [/Īśopaniṣad/, "iso"], [/Nectar of Instruction/, "noi"], [/Kṛṣṇa book|Kṛṣṇa, the Supreme Personality/, "kb"], [/Teachings of Lord Caitanya/, "tlc"], [/Easy Journey to Other Planets/, "ej"]].filter(([, b]) => bookBy.has(b as string)) as [RegExp, string][];
const typeOf = (en: string): string => /^(The )?(appearance|disappearance) day/i.test(en) ? "festival" : /\b(lecture|class|talk|speech|address)\b/i.test(en) ? "lecture" : /\b(conversation|interview|discussion|morning walk|press)\b/i.test(en) ? "meeting" : /\b(arriv|flew|flight|depart|sail|left for)/i.test(en) ? "arrival" : /\binitiat/i.test(en) ? "initiation" : /\binstall/i.test(en) ? "installation" : /\b(publish|book was|printed)/i.test(en) ? "publication" : /\bopen(ed|ing)\b/i.test(en) ? "opening" : /\bfestival|Ratha-yātrā|Janmāṣṭamī/i.test(en) ? "festival" : "life";
const LIFE = path(D, "persons/content/prabhupada/life"); let lifeN = 0;
for (const f of readdirSync(LIFE).filter((x) => /^\d{4}\.json$/.test(x)).sort()) for (const r of json<any[]>(path(LIFE, f))) {
  const base = r.w ? spots(r.w[1] ?? "", r.w[0] ?? "", "life") : [];
  for (const [list, rec] of [[r.e, 0], [r.r, 1]] as const) for (const [w, ru, en, pRu, pEn] of (list ?? []) as [number, string, string, string?, string?][]) {
    const at = pEn || pRu ? spots(pEn || pRu!, pRu || "", "life") : base, id = createHash("sha256").update(r.d + en).digest("hex").slice(0, 10), pl = at.length === 1 ? at[0] : undefined, type = typeOf(en);
    const long = ru.length > 110 || en.length > 110;
    const hold = heldLife.has(`${r.d}|${en}`) ? "disputed" as const : undefined, rite = sameRite.get(`${r.d}|${en}`), its = rite && riteAt.get(`${rite.iso}|${rite.step}`); if (its) { const n = nodes.get(its)!; alias.set(`event:sp-${r.d}-${id}`, its); n.textRu = ru; n.textEn = en; n.rank = Math.max(n.rank, 10 + (3 - Math.min(3, w)) * 4); merged.push(`${n.ru} ← ${cut(ru, 60)}`); continue; }
    const k = put({ key: `event:sp-${r.d}-${id}`, kind: "event", type, ru: cut(ru, 110), en: cut(en, 110), lineRu: [span(r.d, r.to, !!r.a, true), pRu || r.w?.[0]].filter(Boolean).join(", ") + differ(hold, true), lineEn: [span(r.d, r.to, !!r.a, false), pEn || r.w?.[1]].filter(Boolean).join(", ") + differ(hold, false), textRu: long ? ru : undefined, textEn: long ? en : undefined, date: r.d, to: r.to, near: r.a ? 1 : undefined, sure: hold, place: pl, rank: 10 + (3 - Math.min(3, w)) * 4, href: `/srila-prabhupada#${r.d.slice(0, 4)}`, src: `life/${f}${r.a ? "#a" : ""}` }); lifeN++;
    tie(k, "who", PRABHUPADA, "life", { sure: "secondary" }); for (const p of at) tie(k, "at", p, "life");
    for (const t of en.match(/\p{Lu}[\p{L}\p{M}’'-]{4,}/gu) ?? []) { const p = single.get(core(t.replace(/’s$/, ""))); if (p && !(nodes.get(p)!.names?.some((v) => /^\d/.test(v)))) { const first = dis.people.find((q) => real(`person:${q[5].id}`) === p)?.[3] ?? ""; if (!first || first.slice(0, 4) <= r.d.slice(0, 4)) tie(k, "who", p, "life", { sure: "secondary" }); } }
    for (const h of landName) if (h.k !== PRABHUPADA && h.en.test(en)) tie(k, "who", h.k, "life", { sure: "secondary" });
    for (const [re, b] of BOOKRE) if (re.test(en)) tie(k, "about", bookBy.get(b), "life", { sure: "secondary" });
  }
}

/* ── фотоархив ── */
const arc = compileCatalogue(path(D, "archive/photos")); const SKIP = /^(R-Damodar bus|Radha-Damodar|India train|Africa)$/;
const author = new Map<string, string>([["Guru Dasa", real("person:gurudas")], ["Visakha", real("person:visakha-devi-dasi")]]); let photoN = 0;
for (const roll of arc.rolls) for (const row of roll.rows) {
  const id = code(roll.film, row[0]), c = arc.captions[id], g = captionFact(roll.groups[row[6]], c), at = g.place && !SKIP.test(g.place) ? spots(g.place, g.placeRu.replace(/‑/g, "-"), "photos")[0] : undefined, ru = g.placeRu.replace(/‑/g, "-"), date = (c as any)?.date || g.year || undefined; photoN++;
  const act = [c?.activityRu, c?.eventRu].filter(Boolean).join(". "), actEn = [c?.activity, c?.event].filter(Boolean).join(". ");
  const k = put({ key: `photo:${id}`, kind: "photo", ru: ["Шрила Прабхупада", ru, g.year].filter(Boolean).join(", "), en: ["Śrīla Prabhupāda", g.place, g.year].filter(Boolean).join(", "), lineRu: [act, g.authorRu && `Автор: ${g.authorRu}`].filter(Boolean).join(". "), lineEn: [actEn, g.author && `By ${g.author}`].filter(Boolean).join(". "), date, place: at, img: `/media/sp-archive/small/${id}.webp`, href: `/srila-prabhupada/photos#${id}`, rank: 5 + (c ? 5 : 0), src: "photos" });
  tie(k, "shown", PRABHUPADA, "photos", { sure: "primary" }); tie(k, "at", at, "photos", { sure: "primary" });
  if (g.author) { let a = author.get(g.author); if (a === undefined) { const x = [...new Set((byCore.get(core(g.author)) ?? []).filter((q) => nodes.get(q)?.type === "disciple" || discOfSP.has(q)))]; a = x.length === 1 && coreCount.get(core(g.author)) !== 2 ? x[0] : ""; author.set(g.author, a); if (!a) miss(`автор снимков: ${g.author}`); } if (a) tie(k, "made-by", a, "photos", { sure: "primary" }); }
}

/* ── страницы сайта и главы страниц личностей ── */
const strings = (x: any, l: "en" | "ru", o: string[] = []): string[] => { if (Array.isArray(x)) x.forEach((v) => strings(v, l, o)); else if (x && typeof x === "object") { if (typeof x[l] === "string") o.push(x[l]); else for (const v of Object.values(x)) strings(v, l, o); } return o; };
const dot = (x: string) => (/[.!?…:;»”]$/.test(x.trim()) ? x.trim() : x.trim() + ".");
const nameOf = new Map<string, any>(); for (const p of SITE_ORDER) nameOf.set(p.slug, p); for (const p of SITE_PAGES) if (!nameOf.has(p.slug)) nameOf.set(p.slug, p);
for (const [s, p] of nameOf) {
  if (s.startsWith("dasa/")) continue; const h = (HEADS as any[]).find((x) => x.slug === s), part = DHAMA_PARTS.find((x) => x.slug === s), say = DHAMA_SLUGS.includes(s) ? sayOf(s) : undefined;
  if (h) continue;
  put({ key: `page:${s || "home"}`, kind: "page", ru: part?.title[1] ?? p.name[1], en: part?.title[0] ?? p.name[0], lineRu: say?.[1], lineEn: say?.[0], names: part ? [part.name[0], part.name[1]] : undefined, href: s ? `/${s}` : "/", img: part?.image, rank: 75, src: "pages.ts" });
}
put({ key: "page:home", kind: "page", ru: "Махабхава Дхама", en: "Mahābhāva Dhāma", lineRu: sayOf("")?.[1], lineEn: sayOf("")?.[0], names: ["Главная страница", "Home page"], href: "/", rank: 78, src: "pages.ts" });
/* разделы приложения, открытые на сайте: прежний поиск их находил */
for (const m of readFileSync(path(WEB, "src/searchStatic.ts"), "utf8").matchAll(/\{ id: "(calendar|japa|darshan|verse|prasadam|cookbook|offering|dhama|centers|kirtans|katha)", title: "([^"]+)", subtitle: "([^"]+)", keywords: "([^"]*)", href: "?([^"\s}]+)"? \}/g)) {
  const href = m[5].startsWith("/") ? m[5] : undefined; if (href) put({ key: `page:app-${m[1]}`, kind: "page", ru: m[2], en: m[2], lineRu: m[3].includes("алтар") ? undefined : m[3], extra: m[4], href, ruOnly: 1, rank: 50, src: "searchStatic.ts" });
}
for (const h of HEADS as any[]) {
  if (h.status !== "live") continue; const dir = path(D, "persons/content", h.id), story = json<any[]>(path(dir, "story.json")), per = `person:${h.id}`;
  let src: Record<string, any> = {}; try { src = json(path(dir, "sources.json")); } catch { /* страница без источников */ }
  for (const b of story) {
    if (!b.id || b.id === "hero" || b.id === "tabs" || b.hidden) continue;
    const words = (l: "en" | "ru") => [...strings(b, l), ...(b.source && src[b.source] ? strings(src[b.source], l) : [])].map((x) => x.replace(/\n/g, " ").trim()).filter((x) => !/^(Где сказано|Where it is said|Источники?|Sources?|Читать( дальше)?|Read( more)?|Подробнее|Learn more)\.?$/i.test(x)), ru = words("ru"), en = words("en"); if (ru.join(" ").length < 60) continue;
    const t = b.title ?? b.chapter, title = (l: "en" | "ru") => cut((t?.[l] ?? (l === "ru" ? ru : en)[0] ?? "").replace(/\n/g, " "), 110);
    const k = put({ key: `text:${h.id}-${b.id}`, kind: "text", type: "chapter", ru: title("ru"), en: title("en"), lineRu: h.short?.ru ?? h.name.ru, lineEn: h.short?.en ?? h.name.en, textRu: [...new Set(ru)].map(dot).join(" "), textEn: [...new Set(en)].map(dot).join(" "), href: `/${h.slug}#${b.id}`, rank: 48, src: `persons/${h.id}` });
    tie(k, "about", per, `persons/${h.id}`, { sure: "primary" });
  }
  try { for (const s of json<any[]>(path(dir, "series.json"))) { if (!s.title) continue; const k = put({ key: `video:${h.id}-${s.n}`, kind: "video", type: "series", ru: `${h.short?.ru ?? h.name.ru}. Серия ${s.n}: ${s.title.ru}`, en: `${h.short?.en ?? h.name.en}. Episode ${s.n}: ${s.title.en}`, href: `/${h.slug}#series`, rank: 52, src: `persons/${h.id}` }); tie(k, "about", per, `persons/${h.id}`, { sure: "primary" }); } } catch { /* нет серий */ }
}
for (const id of ["disciples", "maths"] as const) { const B = "person:bhaktisiddhanta", S = `persons/bhaktisiddhanta/${id}.json`, j = json<any>(path(D, `persons/content/bhaktisiddhanta/${id}.json`));
  if (id === "disciples") for (const [i, d] of [...(j.dated ?? []), ...(j.list ?? j.others ?? [])].entries()) { if (!d.name) continue; const key = resolvePerson(d.id ? `bst-${d.id}` : `bst-n${i}`, d.name.en, d.name.ru), k = put({ key, kind: "person", ru: d.name.ru, en: d.name.en, lineRu: `Ученик Шрилы Бхактисиддханты Сарасвати Тхакура Прабхупады${d.when ? `, ${d.when.ru}` : ""}`, lineEn: `Disciple of Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura Prabhupāda${d.when ? `, ${d.when.en}` : ""}`, rank: 30, src: S }); tie(k, "disciple-of", B, S, { sure: "primary" }); const at = d.where && placeBy.get(nameKey(d.where.en)); if (at) tie(k, "initiated-at", at, S, { note: d.year ? String(d.year) : undefined }); }
  else for (const land of j) for (const m of land.list) { const k = put({ key: `group:${slug(m.name.en)}${m.year ? "-" + m.year : ""}`, kind: "group", type: "matha", ru: m.name.ru, en: m.name.en, lineRu: [m.where?.ru ?? land.land.ru, m.year && `${m.year} год`].filter(Boolean).join(", "), lineEn: [m.where?.en ?? land.land.en, m.year].filter(Boolean).join(", "), date: m.year ? String(m.year) : undefined, rank: 26, href: "/bhaktisiddhanta#maths", src: S }); tie(k, "founded-by", B, S, { sure: "primary" }); const w = m.where ?? land.land, at = placeBy.get(nameKey(w.en)) ?? placeBy.get(nameKey(w.en.split(/ and |,/)[0])); if (at) tie(k, "within", at, S); } }

/* ── то, что есть в приложении ── */
for (const p of db("prayers") as any[]) { if (!p.name) continue; const k = put({ key: `song:${p.slug}`, kind: "song", ru: p.name, en: p.name, lineRu: p.author_name || undefined, textRu: cut(p.text, 3000), rank: 32, href: `/bhajans/${p.slug}`, ruOnly: 1, src: `prayers/${p.slug}` }), a = p.author_name && byCore.get(core(p.author_name)); if (a?.length === 1) tie(a[0], "author-of", k, "prayers", { sure: "secondary" }); }
for (const r of db("recipes") as any[]) put({ key: `recipe:${r.slug}`, kind: "recipe", ru: r.title, en: r.title, lineRu: cut(r.subtitle, 150), rank: 18, href: `/prasad/${r.slug}`, ruOnly: 1, src: `recipes/${r.slug}` });
for (const r of db("recipe_deities") as any[]) tie(`recipe:${r.recipe_slug}`, "offered-to", entKind.get(r.entity_id), "recipe_deities", { sure: "secondary" });
const artist = new Map<string, string>();
for (const a of db("kirtan_artists") as any[]) { const c = a.entity_id ? entKind.get(a.entity_id) : ((x) => (x?.length === 1 ? x[0] : undefined))(byCore.get(core(a.name))), k = put({ key: c ?? `person:${a.slug}`, kind: "person", ru: a.name, en: a.name, lineRu: cut(a.role, 150), rank: 26, src: `kirtan_artists/${a.slug}` }); artist.set(a.slug, k); }
const count = new Map<string, number>(), titles = new Map<string, string[]>(); for (const t of [...db("katha_tracks"), ...[]] as any[]) { count.set(t.album_id, (count.get(t.album_id) ?? 0) + 1); (titles.get(t.album_id) ?? titles.set(t.album_id, []).get(t.album_id)!).push(t.title); }
for (const a of db("kirtan_albums") as any[]) { const k = put({ key: `audio:kirtan-${a.id}`, kind: "audio", type: "kirtan", ru: a.title, en: a.title, lineRu: `Киртан, ${nodes.get(artist.get(a.artist_slug) ?? "")?.ru ?? ""}`, lineEn: "Kīrtana", date: /\d{4}/.exec(a.year ?? "")?.[0], rank: 24, href: `/kirtans/${a.artist_slug}`, ruOnly: 1, src: `kirtan_albums/${a.id}` }); tie(k, "made-by", artist.get(a.artist_slug), "kirtan_albums", { sure: "secondary" }); }
const byArtist = new Map<string, any[]>(); for (const t of db("kirtan_tracks") as any[]) (byArtist.get(t.artist_slug) ?? byArtist.set(t.artist_slug, []).get(t.artist_slug)!).push(t);
for (const [s, list] of byArtist) for (const t of list) { const k = put({ key: `audio:k-${createHash("sha256").update(t.id).digest("hex").slice(0, 12)}`, kind: "audio", type: "kirtan", ru: t.title, en: t.title, lineRu: `Киртан, ${nodes.get(artist.get(s) ?? "")?.ru ?? ""}`, lineEn: "Kīrtana", rank: 12, href: `/kirtans/${s}`, ruOnly: 1, src: "kirtan_tracks" }); tie(k, "made-by", artist.get(s), "kirtan_tracks", { sure: "secondary" }); }
const speaker = new Map<string, string>(); for (const s of db("katha_speakers") as any[]) { const c = byCore.get(core(s.name)); speaker.set(s.slug, put({ key: c?.length === 1 ? c[0] : `person:${s.slug}`, kind: "person", ru: s.name, en: s.name, lineRu: cut(s.role, 150), rank: 28, src: `katha_speakers/${s.slug}` })); }
for (const a of db("katha_albums") as any[]) { const k = put({ key: `audio:katha-${a.id}`, kind: "audio", type: "katha", ru: a.title, en: a.title, lineRu: [nodes.get(speaker.get(a.speaker_slug) ?? "")?.ru, a.note].filter(Boolean).join(". "), textRu: (titles.get(a.id) ?? []).join("\n").slice(0, 12000), date: /\d{4}/.exec(a.year ?? "")?.[0], rank: 24, href: `/katha/${a.id}`, ruOnly: 1, src: `katha_albums/${a.id}` }); tie(k, "made-by", speaker.get(a.speaker_slug), "katha_albums", { sure: "secondary" }); }

/* ── цитаты с источниками и события жизни со страниц личностей ── */
const MON = "январ феврал март апрел ма[йя] июн июл август сентябр октябр ноябр декабр".split(" ").map((x) => new RegExp(`^${x}`, "i"));
/** День или год из слов «Ула, 2 сентября 1838 года»; если назван не один год, это не дата события. */
const dated = (t: string): string | undefined => {
  const years = [...new Set(t.match(/(?<!\d)(1[4-9]\d\d|20\d\d)(?!\d)/g) ?? [])]; if (years.length !== 1 || /\d{4}[–-]\d/.test(t)) return;
  const m = /(?:(?<!\d)(\d{1,2})\s+)?([а-яё]+)\s+\d{4}/i.exec(t), n = m ? MON.findIndex((x) => x.test(m[2])) : -1; return n < 0 ? years[0] : `${years[0]}-${String(n + 1).padStart(2, "0")}${m![1] ? "-" + m![1].padStart(2, "0") : ""}`;
};
/** Якорь стиха в разделе чтения страницы, как его ставит persons/kit.ts. */
const verseId = (en: string) => { const m = /(Ādi|Madhya|Antya)-līlā · Chapter (\d+) · Texts? (\d+)(?:–\d+)?$/.exec(en); return m ? `v-${m[1].toLowerCase().replace("ā", "a")}-${m[2]}-${m[3]}` : ""; };
const VOICE = new Map<string, string | undefined>(), voice = (en: string) => { if (!VOICE.has(en)) { const a = (byCore.get(core(en)) ?? []).filter((k) => nodes.get(k)?.type !== "disciple"); VOICE.set(en, /^Śrīla Prabhupāda$/.test(en) ? PRABHUPADA : /^Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura/.test(en) ? "person:bhaktisiddhanta" : a.length === 1 ? a[0] : undefined); } return VOICE.get(en); };
const WHOSE = (json<any[]>(path(D, "persons/names.json")) as { id: string; en: string }[]).filter((x) => !/^(book|place)-/.test(x.id)).map((x) => ({ k: [x.id, SAME[x.id], `${x.id}-raya`, `${x.id}-dasa-babaji`, x.id.replace("-babaji", "-dasa-babaji")].filter(Boolean).map((i) => personKey(i!)).find((k) => nodes.has(k)), en: new RegExp(x.en) })).filter((x) => x.k);
/** Короткая запись стиха, какой её набирают: «ЧЧ Мадхья 8.282», «CC Madhya 8.282». */
const short = (en: string): string[] | undefined => { const m = /(Ādi|Madhya|Antya)-līlā · Chapter (\d+) · Texts? (\d+)/.exec(en); return m ? [`ЧЧ ${{ Ādi: "Ади", Madhya: "Мадхья", Antya: "Антья" }[m[1]]} ${m[2]}.${m[3]}`, `CC ${m[1]} ${m[2]}.${m[3]}`] : undefined; };
const SCRIPT: [RegExp, string][] = [[/^Śrī Caitanya-caritāmṛta/, "cc"], [/^Śrīmad-Bhāgavatam/, "sb"], [/^Bhagavad-gītā/, "bg"]];
for (const h of HEADS as any[]) {
  if (h.status !== "live") continue; const dir = path(D, "persons/content", h.id), per = real(`person:${h.id}`), S = `persons/${h.id}`, story = json<any[]>(path(dir, "story.json"));
  const used = new Map<string, string>(), read = new Set<string>(); for (const b of story) { if (!b.id || b.hidden) continue; if (b.block === "pl-read") for (const i of b.own?.items ?? []) for (const k of i.verses ?? []) read.add(k); for (const m of JSON.stringify(b).matchAll(/"(?:cite|source|verse)":"([^"]+)"/g)) if (!used.has(m[1])) used.set(m[1], b.id); }
  let src: Record<string, any> = {}; try { src = json(path(dir, "sources.json")); } catch { /* страница без источников */ }
  for (const [id, q] of Object.entries(src)) {
    if (!q.text?.ru || !q.ref?.ru) continue; const line = (l: "en" | "ru") => q.ref[l].replace(/\n| · /g, ", ").replace(/, (Глава|Текст|Часть|Песнь|Стих)(?= )/g, (_: string, w: string) => ", " + w.toLowerCase()), v = verseId(q.ref.en), inside = (t: string) => t.replace(/\n/g, " ").replace(/^«([^»]*)»$/, "$1");
    const k = put({ key: `quote:${h.id}-${id}`, kind: "quote", ru: `«${cut(inside(q.text.ru), 150)}»`, en: `“${cut(inside(q.text.en).replace(/“/g, "‘").replace(/”/g, "’"), 150)}”`, lineRu: line("ru"), lineEn: line("en"), textRu: q.text.ru.length > 150 ? q.text.ru : undefined, textEn: q.text.en.length > 150 ? q.text.en : undefined, href: `/${h.slug}${v && read.has(id) ? "#" + v : used.has(id) ? "#" + used.get(id) : ""}`, rank: 30, names: short(q.ref.en), src: S });
    tie(k, "about", per, S, { sure: "primary" }); const w = voice(q.who?.en ?? ""); if (w) tie(w, "said", k, S, { sure: "primary" });
    for (const [re, b] of SCRIPT) if (re.test(q.ref.en) && bookBy.has(b)) tie(k, "cites", bookBy.get(b), S, { sure: "primary", note: line("ru") });
    for (const n of WHOSE) if (n.k !== per && n.en.test(q.text.en)) tie(k, "about", n.k, S, { sure: "primary" });
  }
  const self = WHOSE.find((x) => x.k === per)?.en, exact = new Set<string>();
  const happened = (title: { ru: string; en: string }, where: { ru: string; en: string }, text: { ru: string; en: string } | undefined, at: string, cites: string[], date = dated(where.ru) ?? dated(title.ru)) => {
    const k = put({ key: `event:${h.id}-${slug(title.en).slice(0, 60)}`, kind: "event", type: "lila", ru: cut(title.ru, 130), en: cut(title.en, 130), lineRu: where.ru, lineEn: where.en, textRu: text?.ru, textEn: text?.en, date, rank: 36, href: `/${h.slug}#${at}`, src: S });
    tie(k, !self || self.test(`${title.en} ${text?.en ?? ""}`) || at === "life" ? "who" : "about", per, S, { sure: "primary" }); if (date?.length === 10) exact.add(date); for (const p of spots(at === "life" ? title.en : where.en, at === "life" ? title.ru : where.ru, S, true)) tie(k, "at", p, S, { sure: "primary" });
    for (const n of WHOSE) if (n.k !== per && n.en.test(`${title.en} ${text?.en ?? ""}`)) tie(k, "who", n.k, S, { sure: "primary" });
    for (const c of cites) if (nodes.has(`quote:${h.id}-${c}`)) tie(k, "see", `quote:${h.id}-${c}`, S, { sure: "primary" });
  };
  for (const b of story) { if (!b.id || b.hidden) continue;
    if (b.block === "pl-lila") for (const i of b.own?.items ?? []) if (i.title?.ru && i.where?.ru) happened(i.title, i.where, i.text, b.id, i.cite ? [i.cite] : []);
    if (Array.isArray(b.own?.stops)) for (const x of b.own.stops) { if (!x.name?.en) continue; for (const p of spots(x.name.en, x.name.ru, S, true)) tie(per, "was-at", p, S, { sure: "primary", note: (x.year ?? x.when)?.ru }); }
  }
  if (existsSync(path(dir, "years.json"))) for (const part of json<any[]>(path(dir, "years.json"))) for (const x of part.list ?? []) if (x.text?.ru && x.when?.ru && !exact.has(dated(x.when.ru) ?? "")) { const say = (l: "en" | "ru") => x.text[l].replace(/\.$/, ""); happened({ ru: say("ru"), en: say("en") }, { ru: `${h.short?.ru ?? h.name.ru}, ${x.when.ru}`, en: `${h.short?.en ?? h.name.en}, ${x.when.en}` }, undefined, "life", []); }
}

/* ── книга «GAURANGA!» и заметки dāsa ── */
const DASA = put({ key: "person:dasa", kind: "person", ru: "dāsa", en: "dāsa", names: ["даса", "dasa"], href: "/dasa", rank: 60, src: "pages.ts" });
{ const ru = json<any>(path(D, "book/book.json")), en = json<any>(path(D, "book/book.en.json")), G = put({ key: "book:gauranga", kind: "book", ru: "GAURANGA!", en: "GAURANGA!", lineRu: `${ru.subtitle}. Книга dāsa`, lineEn: `${en.subtitle}. A book by dāsa`, names: ["Гауранга книга"], date: String(ru.year), href: "/gauranga-book", rank: 82, src: "book/book.json" });
  tie(DASA, "author-of", G, "book/book.json", { sure: "primary" }); tie(G, "about", real("person:chaitanya"), "book/book.json", { sure: "primary" });
  const flat = (x: any): string => typeof x === "string" ? x : Array.isArray(x) ? (typeof x[0] === "string" && /^[a-z]\w{0,8}$/.test(x[0]) ? x.slice(1) : x).map(flat).join("\n") : x && typeof x === "object" ? Object.values(x).map(flat).join("\n") : "", enBy = new Map<number, any>(en.parts.flatMap((p: any) => p.chapters.map((c: any) => [c.n, c])));
  for (const p of ru.parts) for (const c of p.chapters) { const e = enBy.get(c.n), k = put({ key: `text:gauranga-${c.n}`, kind: "text", type: "chapter", ru: c.title, en: e?.title ?? c.title, lineRu: `GAURANGA!, ${p.title.toLowerCase()} «${p.name}», глава ${c.n}`, lineEn: `GAURANGA!, chapter ${c.n}`, textRu: flat(c.text), textEn: flat(e?.text) || undefined, href: `/gauranga-book/read#c${c.n}`, rank: 34, src: "book/book.json" }); tie(k, "part-of", G, "book/book.json", { sure: "primary" }); } }
for (const f of readdirSync(path(D, "editorial/sources")).filter((x) => x.endsWith(".json"))) for (const a of json<any[]>(path(D, "editorial/sources", f))) { const t = a.translations.ru, k = put({ key: `text:dasa-${a.slug}`, kind: "text", type: "note", ru: cut(t.title, 110), en: cut(t.title, 110), lineRu: `Заметка dāsa, ${sayRu(a.date)}`, textRu: t.paragraphs.join("\n"), date: a.date, href: `/dasa/${a.slug}`, ruOnly: 1, rank: 24, src: "editorial" }); tie(DASA, "author-of", k, "editorial", { sure: "primary" }); }

/* ── новые записи: docs/dhama/zapis.md ── */
const REC = path(D, "graph/records"); const later: [string, any, string][] = []; let recN = 0;
if (existsSync(REC)) for (const f of readdirSync(REC).filter((x) => x.endsWith(".jsonl")).sort()) for (const [i, line] of readFileSync(path(REC, f), "utf8").split("\n").entries()) {
  if (!line.trim()) continue; const r = JSON.parse(line), S = `records/${f}`; if (!r.key || !(r.key.split(":")[0] in KINDS) || (!r.ru && !r.en)) { miss(`${f}:${i + 1}: нет ключа или имени`); continue; } recN++;
  const k = put({ key: r.key, kind: r.key.split(":")[0], type: r.type, ru: cut(r.ru ?? r.en, 160), en: cut(r.en ?? r.ru, 160), names: r.names, date: r.date, to: r.to, lat: r.lat, lng: r.lng, img: r.img, href: r.href, textRu: [r.ru, r.note?.ru ?? (typeof r.note === "string" ? r.note : ""), r.quote?.text].filter(Boolean).join("\n"), textEn: [r.en, r.note?.en, r.quote?.text].filter(Boolean).join("\n"), rank: r.rank ?? 34, sure: r.sure, src: S }); later.push([k, r, S]);
}
/** Ключ или имя словами → сущность. */
const find = (v: string, kind?: Kind): string | undefined => { if (!v) return; if (/^[a-z]+:[^\s]/.test(v) && nodes.has(real(v))) return real(v); const p = placeBy.get(nameKey(v)); if (p && kind !== "person") return p; const a = byCore.get(core(v)); if (a?.length === 1 && kind !== "place") return a[0]; if (kind === "place") return spots(v, v, "records")[0]; return; };
const TOVP = "place:navadvipa-tovp"; /* храм называют по-разному: «TOVP, Sridham Mayapur», «строящийся TOVP»; это одно место */
for (const [k, r, S] of later) {
  const at = r.place && (/\bTOVP\b|Vedic Planetarium|Ведического Планетария/i.test(r.place) && nodes.has(real(TOVP)) ? real(TOVP) : find(r.place, "place")); if (at) { nodes.get(k)!.place ??= at; tie(k, k.startsWith("place:") ? "within" : "at", at, S, { sure: r.sure }); }
  for (const w of r.who ?? []) { const p = find(typeof w === "string" ? w : w.key ?? w.name, "person"); if (p) tie(k, k.startsWith("photo:") ? "shown" : "who", p, S, { sure: r.sure, note: w.role }); else miss(`${S}: личность «${typeof w === "string" ? w : w.key ?? w.name}»`); }
  if (S === "records/tovp.jsonl" && at !== real(TOVP) && k !== real(TOVP) && nodes.has(real(TOVP))) tie(k, /TOVP|Planetarium|Планетари|temple|храм/i.test(`${r.ru} ${r.en}`) ? "about" : "see", real(TOVP), S, { sure: r.sure }); /* записи собраны об этом храме */
  for (const l of r.links ?? []) { const t = find(l.to); if (t) tie(k, (l.rel in RELS ? l.rel : "see") as Rel, t, S, { sure: r.sure }); else miss(`${S}: связь с «${l.to}»`); }
}

/* ── проверка и выпуск ── */
/* страница о храме собрана тем же набором, что страницы личностей, но храм — место: снимок, слова и связи страницы переходят к нему */
for (const [from, to] of [["person:tovp", TOVP]]) { const a = nodes.get(from), b = nodes.get(real(to)); if (!a || !b || a === b) continue; b.names = [...new Set([...(b.names ?? []), a.ru, a.en, ...(a.names ?? [])])]; b.img ??= a.img; b.lineEn ??= a.lineEn; b.textEn ??= a.textEn; b.rank = Math.max(b.rank ?? 0, a.rank ?? 0); nodes.delete(from); alias.set(from, b.key); }
for (const [k, e] of [...edges]) { const a = real(e.from), b = real(e.to); if (!nodes.has(a) || !nodes.has(b)) { edges.delete(k); miss(`связь без конца: ${e.rel} ${nodes.has(a) ? b : a}`); } else if (a !== e.from || b !== e.to) { edges.delete(k); if (a !== b) edges.set(`${a}|${e.rel}|${b}`, { ...e, from: a, to: b }); } }
for (const x of nodes.values()) {
  for (const l of ["ru", "en"] as const) if (/[<>]/.test(x[l])) x[l] = x[l].replace(/<[^>]*>/g, "");
  if (x.kind === "person") { x.ru = x.ru.replace(/ Деви Даси(?= |$)/, " деви даси").replace(/ Дас(а?)(?= |$)/g, " дас$1"); x.en = x.en.replace(/ Dev[īi] Dās[īi](?= |$)/, " devī dāsī").replace(/ Dāsa(?= |$)/g, " dāsa"); }
  if ((x.lineRu ?? "").length < 12 && x.kind === "place" && x.type === "holy") x.lineRu = undefined;
}
/* как имя говорят вслух и пишут коротко: источник такого написания не даёт, а ищут так */
const SPOKEN: Record<string, { names: string[]; en?: string; href?: string }> = { "person:jayapataka-swami": { names: ["Джай Патака", "Джай Патака Свами"] }, "place:navadvipa-tovp": { names: ["TOVP", "ТОВП", "Temple of the Vedic Planetarium", "Адбхута Мандир"], en: "Temple of the Vedic Planetarium, ISKCON", href: "/tovp" } };
for (const [k, v] of Object.entries(SPOKEN)) { const n = nodes.get(real(k)); if (!n) { miss(`написание без личности: ${k}`); continue; } n.names = [...new Set([...(n.names ?? []), ...v.names])]; if (v.en) n.en = v.en; if (v.href) { n.href = v.href; n.ruOnly = undefined; } }
/* личность, у которой в источнике есть только русское имя: простая запись латиницей, без диакритики, которой источник не даёт */
const LATIN: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "ph", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };
const latin = (t: string) => t.replace(/Дж/g, "J").replace(/дж/g, "j").replace(/Свами/g, "Swami").replace(/[А-Яа-яЁё]/g, (c) => { const v = LATIN[c.toLowerCase()]; return c === c.toLowerCase() ? v : v.replace(/^./, (x) => x.toUpperCase()); });
for (const n of nodes.values()) if (n.kind === "person" && /[А-Яа-яЁё]/.test(n.en)) n.en = latin(n.en);
for (const n of nodes.values()) if (["person", "place", "work", "book", "group", "song", "audio"].includes(n.kind)) { if (n.lineRu) n.lineRu = named(n.lineRu); if (n.lineEn) n.lineEn = namedEn(n.lineEn); }
return { nodes, edges, alias: new Map([...alias.keys()].map((k) => [k, real(k)] as [string, string]).filter(([a, b]) => a !== b && nodes.has(b))), lost: [...lost].sort((a, b) => b[1] - a[1]), merged, counts: { inDhama, life: lifeN, photos: photoN, records: recN } };
}

/** Лента Махабхава Дхамы, гости и снимки @mahabhava: видео, записи и фотографии, которые уже стоят на главной. Список живёт в блоках главной: сборка берёт живые, без сети берёт запасной снимок seo/blocks.json. */
export function siteMedia(g: Graph, web: string, live?: { kind: string; text: string | null }[]): number {
  const say = JSON.parse(readFileSync(path(web, "src/dhama/en.json"), "utf8")) as Record<string, string>, blocks = live ?? (JSON.parse(readFileSync(path(web, "src/seo/blocks.json"), "utf8")).blocks as { kind: string; text: string | null }[]);
  const M = "январ феврал март апрел ма[йя] июн июл август сентябр октябр ноябр декабр".split(" ").map((x) => new RegExp(`^${x}`, "i")), ME = "January February March April May June July August September October November December".split(" ");
  const day = (t: string) => { const m = /(?:(\d{1,2})\s+)?([а-яё]+)\s+(20\d\d)/i.exec(t), n = m ? M.findIndex((x) => x.test(m[2])) : -1; return n < 0 ? undefined : { iso: `${m![3]}-${String(n + 1).padStart(2, "0")}${m![1] ? "-" + m![1].padStart(2, "0") : ""}`, en: m![1] ? `${ME[n]} ${+m![1]}, ${m![3]}` : `${ME[n]} ${m![3]}` }; };
  /* Кто назван в подписи: все слова имени из состава Дхамы стоят в тексте. По лицам никого не узнаём. */
  const who = [...g.nodes.values()].filter((n) => n.kind === "person" && (n.dhama || n.type !== "disciple")).map((n) => ({ k: n.key, w: core(n.ru).split(" ").filter(Boolean), d: n.dhama ? 1 : 0 })).filter((x) => x.w.length > 1).sort((a, b) => b.d - a.d || b.w.length - a.w.length);
  const named = (t: string) => { const have = new Set((t.toLowerCase().replace(/ё/g, "е").match(/[\p{L}\p{M}]+/gu) ?? []).flatMap((w) => forms(w))), out: string[] = []; const used = new Set<string>(); for (const p of who) if (p.w.every((w) => have.has(w)) && !used.has(p.w.join(" "))) { used.add(p.w.join(" ")); out.push(p.k); } return out.slice(0, 6); };
  let n = 0; const DH = "Махабхава Дхама", DE = "Mahābhāva Dhāma";
  for (const b of blocks) if (["guests", "chronicle", "instagram"].includes(b.kind)) {
    let list: { who: string; when?: string; items: { kind: string; src: string; poster?: string; cap?: string; when?: string; who?: string }[] }[]; try { list = JSON.parse(b.text || "[]"); } catch { continue; }
    for (const v of list) for (const x of v.items) {
      if (!/^\/media\/[\w/.-]+$/.test(x.src)) continue; const kind: Kind = x.kind === "video" ? "video" : x.kind === "audio" ? "audio" : "photo", key = `${kind}:md-${x.src.split("/").pop()!.replace(/\.\w+$/, "")}`; if (g.nodes.has(key)) continue;
      const cap = x.cap && !/алтар/i.test(x.cap) ? x.cap.replace(/\s+/g, " ").trim() : "", guest = b.kind === "guests" ? v.who : "", when = x.when || (b.kind === "instagram" ? "" : v.when || v.who), d = when ? day(when) : undefined, pic = kind === "photo" ? x.src : x.poster;
      const ru = cap || guest || DH, en = (cap && say[x.cap!]) || (!cap && guest && say[guest]) || (cap ? "" : DE);
      g.nodes.set(key, { key, kind, type: "dhama", ru: ru.length > 150 ? ru.slice(0, ru.lastIndexOf(" ", 148)) + "…" : ru, en: en ? (en.length > 150 ? en.slice(0, en.lastIndexOf(" ", 148)) + "…" : en) : ru, lineRu: [cap && guest ? guest : "", ru === DH || guest ? "" : DH, guest && !cap ? DH : "", when && when !== ru ? when.replace(/^[А-ЯЁ]/, (c) => c.toLowerCase()) : ""].filter(Boolean).join(", ") || undefined, lineEn: [en === DE ? "" : DE, d?.en].filter(Boolean).join(", ") || undefined, date: d?.iso, img: pic ? lite(pic) : undefined, file: x.src, rank: b.kind === "guests" ? 40 : 30, names: ["mahabhava", "лента", "даршан"], src: `blocks/${b.kind}` });
      const tie = (rel: Rel, to: string) => { if (g.nodes.has(to)) g.edges.set(`${key}|${rel}|${to}`, { from: key, rel, to, src: `blocks/${b.kind}`, sure: "primary" }); };
      tie("part-of", "page:home"); for (const k of named(`${guest} ${x.cap ?? ""}`)) tie(kind === "photo" ? "shown" : "about", k); n++;
    }
  }
  return n;
}

/** Слова частей презентации. Их страницы собирает браузер, поэтому текст берётся из уже готовой разметки без скриптов (tools/seo/text.cjs → dist/seo): одна сцена под своим заголовком, один текст. */
export function siteTexts(g: Graph, seo: string): number {
  let n = 0; if (!existsSync(path(seo, "ru"))) return 0;
  const plain = (x: string) => x.replace(/<\/(?:p|li|h\d|footer|blockquote|dt|dd|header)>/g, "\n").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[\u2011]/g, "-").replace(/[ \u00a0\t]+/g, " ").replace(/ *\n\s*/g, "\n").trim();
  const scenes = (l: string, f: string) => { const at = path(seo, l, f); if (!existsSync(at)) return []; return readFileSync(at, "utf8").split(/(?=<h2)/).slice(1).map((x) => { const m = /^<h2[^>]*>([\s\S]*?)<\/h2>/.exec(x); return m ? { t: plain(m[1]).replace(/\n/g, " "), x: plain(x.slice(m[0].length)) } : { t: "", x: plain(x) }; }); };
  for (const f of readdirSync(path(seo, "ru")).filter((x) => /^[a-z-]+\.html$/.test(x))) {
    const s = f.slice(0, -5), ru = scenes("ru", f), en = scenes("en", f), page = g.nodes.get(`page:${s}`); if (!page) continue;
    ru.forEach((a, i) => { if (!a.t || a.x.length < 60 || a.t.length > 160) return; const b = en.length === ru.length ? en[i] : undefined, key = `text:${s}-${i + 1}`; g.nodes.set(key, { key, kind: "text", type: "chapter", ru: a.t, en: b?.t || page.en, lineRu: page.ru, lineEn: page.en, textRu: a.x, textEn: b?.x || undefined, href: page.href, rank: 44, ...(b ? {} : { ruOnly: 1 as const }), src: `seo/${s}` }); g.edges.set(`${key}|part-of|${page.key}`, { from: key, rel: "part-of", to: page.key, src: `seo/${s}`, sure: "primary" }); n++; });
  }
  return n;
}

