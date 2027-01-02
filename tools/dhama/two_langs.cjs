#!/usr/bin/env node
/**
 * Русская и английская презентация — одна страница. Слово владельца 28.12.2026: «все, что мы вносим правки в русскую, все это также
 * автоматически нужно вносить в английскую со всеми визуализациями, анимациями».
 *
 * Блоки и сцены у двух языков одни и те же (их собирает один build), разные только слова. Здесь страница собирается из живой базы и
 * docs/data/dhama/original-extras.json на обоих языках, и выкладка не идёт, если: число блоков разошлось; в английской осталась русская
 * строка; светлые слова цитаты не нашлись в её английском тексте; в коде сцен стоит русская надпись без английской.
 *   node tools/dhama/two_langs.cjs [файл с живыми данными]
 */
const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, "../.."), D = ROOT + "/apps/web/src/dhama/";
const ts = ((c) => { for (const p of c) { try { return require(p); } catch { /* следующий */ } } throw new Error("нет typescript"); })([ROOT + "/apps/web/node_modules/typescript", ROOT + "/node_modules/typescript", "typescript", "/opt/node22/lib/node_modules/typescript"]);
const RU = /[А-Яа-яЁё]/, js = (f) => ts.transpileModule(fs.readFileSync(D + f, "utf8"), { compilerOptions: { jsx: 2, module: 1, target: 9 } }).outputText;
const load = (code, req) => { const m = { exports: {} }; new Function("module", "exports", "require", code)(m, m.exports, req); return m.exports; };
const json = (f) => JSON.parse(fs.readFileSync(D + f, "utf8")), EN = json("en.json"), DICT = { en: EN, hi: json("hi.json"), bn: json("bn.json") };
/* langs.ts читается как есть, кроме одного: здесь страницы хинди и бенгали открыты все, чтобы сверить их до выхода */
const LS = load(js("langs.ts"), (n) => json(n.replace("./", ""))), PG = load(js("pages.ts"), () => LS), HM = load(js("home.ts"), () => LS), MENU = load(js("menu/menu.ts"), (n) => (n.includes("langs") ? LS : /\/home$/.test(n) ? HM : PG)), TYPE = load(js("type.ts"), () => ({}));
const set = (l) => {
  if (l === true || l === false) l = l ? "en" : "ru"; global.location = { pathname: LS.at(l), search: "", hash: "" }; global.history = { state: null, replaceState() {} }; global.localStorage = undefined;
  const lang = load(js("lang.ts"), (n) => (/(en|hi|bn)\.json/.test(n) ? { __esModule: true, default: DICT[/(en|hi|bn)\.json/.exec(n)[1]] } : n.includes("langs") ? { ...LS, isOpen: () => true } : n.includes("pages") ? PG : { useSyncExternalStore: () => "ru" }));
  const canon = load(js("canon.ts"), (n) => (n.includes("lang") ? lang : n.includes("type") ? TYPE : {})); const any = new Proxy({}, { get: () => () => 1 });
  const show = load(js("MahabhavaShow.tsx") + "\nexports.build=build;", (n) => (n.includes("elki") ? load(js("elki.ts"), () => ({})) : n.includes("canon") ? canon : n.includes("/langs") ? LS : n.includes("/lang") ? lang : n.includes("/pages") ? PG : /\/home$/.test(n) ? HM : n.includes("menu/menu") && !n.includes("client") ? MENU : any)); lang.readLang(); return { lang, canon, show };
};
/** На экране всегда одна надпись («Косяк», владелец, 29.12.2026: титул лежал поверх стиха). Смена слов проигрывается с рваными кадрами и прыжками прокрутки. */
function oneWord() {
  const { turns } = load(js("turns.ts"), () => ({})), out = [], n = 6, on = new Set([0]), els = Array.from({ length: n }, () => ({ style: { opacity: "" } })); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const go = turns((k) => [els[k]], (k) => { on.clear(); on.add(k); }), seen = () => els.map((x, k) => (on.has(k) ? (x.style.opacity === "" ? 1 : +x.style.opacity) : 0)); let want = 0;
  for (let i = 0; i < 20000; i++) { if (rnd() < 0.04) want = Math.floor(rnd() * n); const was = seen(); go(want, rnd() < 0.05 ? 0.05 : rnd() / 50, rnd() < 0.002); const now = seen(); if (now.filter((x) => x > 0).length > 1 || els.some((x, k) => !on.has(k) && x.style.opacity !== "")) { out.push("смена слов: две надписи сразу"); break; } const a = was.findIndex((x) => x > 0.4), z = now.findIndex((x) => x > 0.4); if (a >= 0 && z >= 0 && a !== z && now[z] < 1) { out.push("смена слов: новая надпись встала раньше, чем погасла прежняя"); break; } }
  for (let i = 0; i < 60; i++) go(want, 1 / 60); if (seen()[want] !== 1) out.push("смена слов: надпись не дошла до полного света");
  const css = fs.readFileSync(D + "show.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, ""); for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/\.(mds-step|beat)(\.on|\.own)?\s*(,|$)/.test(m[1].trim()) && !/mds-turn|mds-calm/.test(m[1]) && /transition\s*:/.test(m[2])) out.push("у надписи сцены свой переход, свет должен вести turns.ts: " + m[1].trim().slice(0, 80));
  return out;
}
(async () => {
  let live; if (process.argv[2]) live = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  else for (let i = 0; i < 4 && !live; i++) { try { const r = await fetch("https://mahabhava.com/api/content/detail?slug=-mahabhava", { headers: { "User-Agent": "Mozilla/5.0" } }); const j = await r.json(); if (j.blocks?.length) live = j; } catch { await new Promise((r) => setTimeout(r, 3000)); } }
  if (!live) { console.log("::warning::живые данные не отвечают, сверяется только код сцен"); }
  const bad = [...oneWord()]; const raw = new Set(["src", "poster", "id", "img", "images", "link", "t", "fx", "look", "kind", "mark"]);
  if (live) {
    const blocks = (live.page ?? live.item ?? live).blocks ?? live.blocks, eb = blocks.find((b) => b.kind === "extras"); eb.text = JSON.stringify({ ...JSON.parse(eb.text), ...JSON.parse(fs.readFileSync(ROOT + "/docs/data/dhama/original-extras.json", "utf8")) });
    // семь страниц частей по порядку, потом главная и /movement (слова владельца 29.12.2026): вместе в них все блоки прежней длинной главной
    const both = (show) => { const at = (p) => show.build(structuredClone(blocks), p), m = at(""), whole = PG.DHAMA_PARTS.map((x) => at(x.slug).scenes), q = at("movement").scenes; if (at(PG.LEVELS).scenes.length !== 1) throw new Error("страница ступеней: " + PG.LEVELS + " собралась не из одной сцены пути"); return { ...m, home: m.scenes, book: whole.map((x) => x.length), scenes: [...whole.flat(), ...m.scenes, ...q] }; };
    const ru = set(false), a = both(ru.show), en = set(true); await new Promise((r) => setTimeout(r, 50));
    const e = en.lang.tr(en.lang.inRussian(() => both(en.show))); if (!en.lang.english()) bad.push("английские слова не загрузились");
    bad.push(...accepted(a.scenes), ...short(a));
    if (a.scenes.length !== e.scenes.length) bad.push(`блоков по-русски ${a.scenes.length}, по-английски ${e.scenes.length}`);
    // меню называет главы списком: каждая должна найти свой блок, и в том же порядке, иначе ссылка приведёт не туда
    ru.show.build(structuredClone(blocks), "").book.forEach((x, k) => { const want = MENU.CHAPTERS[k].map((_, i) => i).join(); if (x.join() !== want) bad.push(`меню, часть ${k + 1}: главы стоят ${x.join() || "нигде"}, ждали ${want}`); });
    a.scenes.forEach((s, i) => { if (s.t !== e.scenes[i]?.t) bad.push(`блок ${i}: ${s.t} против ${e.scenes[i]?.t}`); });
    let n = 0; const walk = (p, v, k) => {
      if (typeof v === "string") { n++; const s = en.canon.typo(en.canon.own(v)); if (!raw.has(k) && RU.test(s)) bad.push(`нет английского: ${p}: ${s.slice(0, 120)}`); }
      else if (Array.isArray(v)) v.forEach((y, i) => walk(`${p}.${i}`, y, k));
      else if (v && typeof v === "object") { const x = v.text ?? v.quote; if (v.key && typeof x === "string" && !en.canon.hotIn(en.canon.typo(x), v.key) && en.canon.typo(x) !== v.key) MISS.push(`${p}: ${v.key} | ${x.slice(0, 80)}`); for (const q in v) walk(`${p}.${q}`, v[q], q); }
    }; const MISS = [];
    e.scenes.forEach((s, i) => walk(`${i}.${s.t}${s.fx ? ":" + s.fx : ""}`, s, "")); walk("lead", e.lead, ""); for (const k of ["eyebrow", "slogan", "visitors", "icons"]) walk("x." + k, e.extras[k], k);
    if (MISS.length > 1) bad.push(...MISS.map((x) => "светлые слова не найдены: " + x)); console.log(`блоков ${a.scenes.length} и ${e.scenes.length} (части ${a.book.join(" + ")}, главная ${a.home.length}, /movement ${a.scenes.length - a.home.length - a.book.reduce((x, y) => x + y, 0)}), строк ${n}`);
  }
  // надписи внутри сцен и кнопки: русская строка в коде обязана стоять рядом с английской или лежать в словаре
  const flat = (s) => s.replace(/\u2060/g, "").replace(/\u00a0/g, " ").trim(), { canon } = set(false); let k = 0;
  for (const f of ["MahabhavaShow.tsx", "beyond.tsx", "pages.ts", "ascent.tsx", "course.tsx", "galleries.tsx", "gift.ts", "journey.tsx", "life.tsx", "path.tsx", "levels.tsx", "stage.tsx", "visions.tsx", "waters.ts", "shade.ts", "dasa.tsx", "FilmViewer.tsx", "blocks/blocks.tsx", "turn.tsx", "numbers.tsx", "trip.tsx", "passage.tsx", "travels.ts"]) {
    if (!fs.existsSync(D + f)) continue; const text = fs.readFileSync(D + f, "utf8"), sf = ts.createSourceFile(f, text, 99, true, f.endsWith("x") ? 4 : 3);
    const go = (nd) => {
      if ((ts.isStringLiteral(nd) || ts.isNoSubstitutionTemplateLiteral(nd) || ts.isJsxText(nd)) && RU.test(nd.text)) {
        let p = nd, ok = false; for (let i = 0; i < 9 && p; i++, p = p.parent) if (/english\(\)|\bphrase\(|\ben:|lang === "en"/.test(p.getText?.().slice(0, 1400) ?? "")) { ok = true; break; }
        const row = nd.parent; if (ts.isArrayLiteralExpression(row) && row.elements[1] === nd && ts.isStringLiteral(row.elements[0]) && !RU.test(row.elements[0].text)) ok = true;   // [английское, русское]
        const q = flat(nd.text); k++; if (!ok && !(q in EN) && !(flat(canon.own(q)) in EN) && !(flat(canon.canon(q)) in EN)) ODD.push(`${f}:${sf.getLineAndCharacterOfPosition(nd.getStart()).line + 1}: ${q.slice(0, 90)}`);
      }
      ts.forEachChild(nd, go);
    }; go(sf);
  }
  console.log(`русских надписей в коде ${k}`); bad.push(...ODD.filter((x) => !KNOWN.some((r) => r.test(x))).map((x) => "надпись в коде без английской: " + x));
  if (live) bad.push(...await tongues(live));
  if (bad.length) { bad.forEach((x) => console.log("::error::" + x)); console.log(`ДВА ЯЗЫКА: разошлось ${bad.length}`); process.exit(1); } console.log("ДВА ЯЗЫКА: одно и то же");
})();
/**
 * Принятые владельцем блоки. Слово владельца 28.12.2026: «Кто тебя просил с первых экранов убрать определение Махабхавы Дхаммы с лианами?»
 * docs/dhama/accepted.json хранит блоки страницы по порядку, со сценой каждого. Блок или его сцена исчезли, сменили порядок либо между двумя
 * соседями из «рядом» встало другое — выкладка останавливается. Новый блок добавить можно. Убрать принятое можно только по слову владельца:
 *   node tools/dhama/two_langs.cjs файл --accept "слова владельца и дата"
 */
function accepted(scenes) {
  const file = ROOT + "/docs/dhama/accepted.json", first = (o) => { let r = ""; const go = (v, k) => { if (r) return; if (typeof v === "string") { v = v.replace(/-l\.webp$/, ".webp"); /* тот же снимок крупнее */ if (!["t", "fx", "look", "as", "kind", "id"].includes(k) && v.trim()) r = v; } else if (Array.isArray(v)) v.forEach((x) => go(x, k)); else if (v && typeof v === "object") for (const [q, x] of Object.entries(v)) go(x, q); }; go(o, ""); return (r || o.id || "").replace(/[\u00a0\u2060]/g, (c) => (c === "\u2060" ? "" : " ")).slice(0, 70); };
  const steps = (s) => { const v = s.parts ?? s.steps ?? s.rows ?? s.items ?? s.images ?? s.photos ?? s.quotes ?? s.more; return Array.isArray(v) ? v.length : 0; };
  const now = scenes.map((s) => ({ t: s.t, ...(s.fx ? { fx: s.fx } : {}), has: first(s), n: steps(s), proofs: (s.proofs ?? []).reduce((m, p) => m + (p.items?.length ?? 1), 0) })), id = (x) => `${x.t}${x.fx ? ":" + x.fx : ""}|${x.has}`;
  const say = process.argv.indexOf("--accept"); const was = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { words: [], near: [], blocks: [] };
  if (say > 0) { if (!process.argv[say + 1]) throw new Error("--accept: нужны слова владельца"); was.words.push(process.argv[say + 1]); was.blocks = now; fs.writeFileSync(file, JSON.stringify({ words: was.words, near: was.near, blocks: 0 }, null, 1).replace('"blocks": 0', '"blocks": [\n' + now.map((x) => "  " + JSON.stringify(x)).join(",\n") + "\n ]") + "\n"); console.log(`принято блоков: ${now.length}`); return []; }
  const out = [], ids = now.map(id); let at = -1;
  for (const x of was.blocks) {
    const j = ids.indexOf(id(x)); if (j < 0) { out.push(`принятый блок исчез или изменился: ${id(x)}`); continue; } if (j < at) out.push(`принятый блок сменил место: ${id(x)}`); at = Math.max(at, j);
    if (now[j].n < x.n) out.push(`в принятом блоке стало меньше: ${id(x)}: ${x.n} → ${now[j].n}`); if (now[j].proofs < x.proofs) out.push(`у принятого блока пропали стихи: ${id(x)}: ${x.proofs} → ${now[j].proofs}`);
  }
  for (const [p, q] of was.near) { const j = now.findIndex((x) => `${x.t}${x.fx ? ":" + x.fx : ""}` === p); if (j < 0 || now[j + 1]?.t !== q) out.push(`сразу за «${p}» должен стоять «${q}»`); }
  const used = new Set(scenes.map((s) => s.fx).filter(Boolean)), keys = (/export const SCENES = \{([^}]*)\}/.exec(fs.readFileSync(D + "visions.tsx", "utf8"))?.[1] ?? "").split(",").map((x) => x.split(":")[0].trim()).filter(Boolean);
  for (const k of keys) if (!used.has(k)) out.push(`сцена «${k}» нарисована, но на странице её нет`);
  // ряда знаков нет: «Мне не нравится, как ты сделал меню с этими иконками. У Apple такого нету» (владелец, 29.12.2026; прежнее «Да, ставь» от 28.12 этим снято)
  const show = fs.readFileSync(D + "MahabhavaShow.tsx", "utf8"), nav = fs.readFileSync(D + "course.tsx", "utf8"), parts = PG.DHAMA_PARTS.map((x) => x.id);
  if (/<Lineup|mds-lineup"|\/signs\//.test(show + nav + fs.readFileSync(D + "beyond.tsx", "utf8") + fs.readFileSync(D + "menu/menu.ts", "utf8"))) out.push("знаки вернулись на страницу или в меню, владелец от них отказался");
  if (parts.length !== 7) out.push(`частей должно быть семь, а не ${parts.length}`);
  if (!out.length) console.log(`ПРИНЯТОЕ: все ${was.blocks.length} блоков на месте`); return out;
}
/** Главная о самой Махабхава Дхаме. Слово владельца 02.01.2027: «это должна быть страница о Самом алтаре Махабхава Дхамы, а оттуда уже связи со всем остальным
 *  и с ИСККОН и с Прабхупадой и с Гауранга Лидой»; «Махабхава Дхама — это один храм. Главная страница посвящена полностью МД». Этим снят прежний закон от 28.12.2026
 *  «главная начинается с определения с лианами»: лианы и лиана бхакти остаются на главной рядом, но стоят в главе «Что такое махабхава», после самой Дхамы.
 *  Главы главной идут по src/dhama/home.ts; каждый блок главной целиком стоит на странице части; на каждую часть с главной ведёт ссылка или карточка раздела;
 *  ссылку называет страница, а не «Подробнее о…» («мы ни к кому не обращаемся», 01.01.2027); сцены о Гауранга Лиле вообще, Голоке и одном древе на главной не стоят;
 *  то, что владелец хвалил, на виду. */
function short(a) {
  const out = [], key = (s) => `${s.t}|${s.fx ?? ""}|${s.images?.[0] ?? s.src ?? s.title ?? s.text ?? s.parts?.[0]?.text ?? ""}`, whole = new Set(a.scenes.slice(0, a.book.reduce((x, y) => x + y, 0)).map(key)), own = new Set(["enter", "chronicle", "instagram", "beyond", "bridge", "sections", "persons", "miles"]);   // persons — ряд ссылок на страницы личностей, как sections; miles сверяется ниже по вехам
  const doors = new Set(a.home.flatMap((s) => (s.t === "sections" ? s.cards.map((c) => c.to) : [])));
  for (const x of PG.DHAMA_PARTS) if (!a.home.some((s) => s.t === "enter" && s.slug === x.slug) && !doors.has(x.id)) out.push(`с главной нет пути в /${x.slug}: ни ссылки, ни карточки раздела`);
  for (const id of doors) if (!PG.SECTIONS.some((x) => x.id === id)) out.push(`карточка главной ведёт в раздел «${id}», а такого в pages.ts нет`);
  if (!a.home.some((s) => s.t === "beyond")) out.push("на главной нет карточек о Шриле Прабхупаде и ИСККОН");
  for (const s of a.home) if (!own.has(s.t) && !whole.has(key(s))) out.push(`блок стоит только на главной: ${key(s).slice(0, 120)}`);
  for (const s of a.home) if (s.t === "miles") for (const m of s.items) if (!whole.has(`mile||${m.text}`)) out.push(`год ${m.year} стоит только на главной: его вехи нет на странице части`);   // линия лет: каждая веха целиком стоит на «Истории»
  const ids = HM.HOME_CHAPTERS.map((x) => x.id), got = a.home.filter((s) => s.t === "bridge" && s.id).map((s) => s.id), free = new Set(["feed", "instagram"]);   // ленты и Instagram нет, пока в базе нет их блоков
  if (got.join() !== ids.filter((x) => got.includes(x)).join()) out.push(`главы главной стоят не по порядку home.ts: ${got.join(", ")}`);
  for (const id of ids) if (!got.includes(id) && !free.has(id)) out.push(`на главной нет главы «${id}» из home.ts`);
  if (a.home[0]?.id !== "dhama" || a.home[1]?.t !== "figure") out.push("главная начинается с самой Махабхава Дхамы: первой стоит глава «dhama» и снимок всей Дхамы");
  const k = a.home.findIndex((s) => s.fx === "vines"); if (k < 0 || a.home[k + 1]?.t !== "path") out.push("на главной нет определения с лианами или сразу за ним не стоит лиана бхакти");
  for (const s of a.home) { if (s.t === "enter" && /^Подробнее/.test(s.text)) out.push(`ссылка главной обращается к читателю: ${s.text}`); if (s.t === "wave" || ["wait", "union", "goloka", "one"].includes(s.fx)) out.push(`на главной стоит сцена не о самой Махабхава Дхаме: ${s.fx ?? s.t}`); }
  const way = a.home.find((s) => s.t === "path")?.only; if (way) for (let j = 0; j < 9; j++) if (!way.includes(j)) out.push(`в лиане бхакти на главной нет ступени ${j + 1} из девяти, от шраддхи до премы`);   // слово владельца 29.12.2026
  const names = [...fs.readFileSync(D + "path.tsx", "utf8").matchAll(/^  \{ name: "([^"]+)"/gm)].map((m) => m[1]).join(", ");   // «Бхава пропущена в лиане», 29.12.2026: Мадхья 23.9–13 и 23.42, все по порядку
  if (names !== "śraddhā, sādhu-saṅga, bhajana-kriyā, anartha-nivṛtti, niṣṭhā, ruci, āsakti, bhāva, prema, sneha, māna, praṇaya, rāga, anurāga, bhāva, mahābhāva, mahābhāva") out.push("в лиане бхакти пропущена или сместилась ступень: " + names);
  for (const [t, fx] of [["prophecy"], ["vision", "hill"], ["path"]]) if (!a.home.some((s) => s.t === t && (!fx || s.fx === fx))) out.push(`на главной нет сцены, которую владелец хвалил: ${fx ?? t}`);
  return out;
}
/** Хинди и бенгали. Словари hi.json и bn.json держат те же русские строки, что en.json. Чего в них нет, то на открытой странице останавливает выкладку, на ещё закрытой
 *  только считается. Полный список недостающего с английскими словами: node tools/dhama/two_langs.cjs файл --tongues папка */
async function tongues(live) {
  const out = [], to = process.argv.indexOf("--tongues"), en = set("en"); await new Promise((r) => setTimeout(r, 20)); const skip = new Set(["src", "poster", "id", "img", "images", "link", "t", "fx", "look", "kind", "mark", "key", "ar", "slug", "href", "url", "by", "as"]);
  const blocks = (live.page ?? live.item ?? live).blocks ?? live.blocks, pages = ["", ...PG.DHAMA_SLUGS], all = (x) => pages.map((p) => [p, x.lang.inRussian(() => x.show.build(structuredClone(blocks), p))]);
  const words = (v, k, f) => { if (typeof v === "string") { if (!skip.has(k) && v.trim()) f(v); } else if (Array.isArray(v)) v.forEach((y) => words(y, k, f)); else if (v && typeof v === "object") for (const q in v) words(v[q], q, f); };
  for (const l of ["hi", "bn"]) {
    const x = set(l), lack = new Map(); await new Promise((r) => setTimeout(r, 20));
    for (const [p, { scenes, lead, extras }] of all(x)) words([scenes, lead, ["eyebrow", "slogan", "visitors", "icons"].map((k) => extras[k])], "", (s) => { const y = x.canon.typo(x.canon.own(s)); if (RU.test(y) || (/[āīūṛṝṅñṭḍṇśṣḥṁ]/i.test(y.replace(/dāsa/g, "")) && !/[\u0900-\u09ff]/.test(y))) (lack.get(s) ?? lack.set(s, new Set()).get(s)).add(p); });
    const shown = [...lack].filter(([, ps]) => [...ps].some((p) => LS.isOpen(l, p)));
    out.push(...shown.map(([s, ps]) => `нет слов на языке ${l} (${[...ps].map((p) => "/" + p).join(", ")}): ${s.slice(0, 100)}`)); console.log(`${l}: не переведено ${lack.size}, из них на открытых страницах ${shown.length}`);
    if (to > 0) { const e = set("en"); await new Promise((r) => setTimeout(r, 20)); fs.writeFileSync(path.join(process.argv[to + 1], `lack.${l}.json`), JSON.stringify([...lack].map(([ru, ps]) => ({ ru, en: e.canon.own(ru), pages: [...ps] })), null, 1)); }
  }
  /* имена страниц, меню и строки phrase(): без перевода они молча встают по-английски, поэтому каждая пара «английское, русское» в коде сверяется со словарями */
  const W = { hi: json("menu/words.hi.json"), bn: json("menu/words.bn.json") }, files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? files(d + x.name + "/") : [d + x.name]));
  for (const f of files(D).filter((x) => /\.tsx?$/.test(x) && !/\.test\./.test(x))) {
    const s = ts.createSourceFile(f, fs.readFileSync(f, "utf8"), 9, true), pair = (a, b, nd) => { if (!a || !b || !ts.isStringLiteralLike(a) || !ts.isStringLiteralLike(b) || a.text.length < 2 || RU.test(a.text) || !RU.test(b.text)) return; const no = ["hi", "bn"].filter((l) => !W[l][a.text]); if (no.length) out.push(`нет слов на языке ${no.join(" и ")} (${path.relative(D, f)}:${s.getLineAndCharacterOfPosition(nd.getStart()).line + 1}): ${a.text.slice(0, 100)}`); };
    (function look(nd) { if (ts.isArrayLiteralExpression(nd) && nd.elements.length === 2) pair(nd.elements[0], nd.elements[1], nd); if (ts.isCallExpression(nd) && /\bphrase$/.test(nd.expression.getText())) pair(nd.arguments[0], nd.arguments[1], nd); ts.forEachChild(nd, look); })(s);
  }
  if (out.length) out.push("каждой строке выше нужен перевод в src/dhama/hi.json и bn.json (слова меню и phrase() в menu/words.*.json): CLAUDE.md, «Четыре языка»; имена по docs/dhama/names.md");
  void en; return out;
}
const ODD = [];
/** Русские слова, которых читатель не видит: по ним код узнаёт место в тексте базы. */
const KNOWN = [/: vec|: float|: uniform/, /MahabhavaShow\.tsx:\d+: (С 2017 года проявлено более 150 Личностей|стихи?|песнь|глава)$/, /path\.tsx:\d+: (Мадхья [\d.]+|\d+, стихи? .*|Шри Чайтанья Чаритамрита, Мадхья-лила, глава|· комментарий Шрилы Прабхупады)$/];   // ссылки собираются из частей и переводятся целиком
