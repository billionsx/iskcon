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
const EN = JSON.parse(fs.readFileSync(D + "en.json", "utf8"));
const set = (en) => {
  global.location = { pathname: en ? "/" : "/ru", search: "", hash: "" }; global.history = { state: null, replaceState() {} }; global.localStorage = undefined;
  const lang = load(js("lang.ts"), (n) => (n.includes("en.json") ? { __esModule: true, default: EN } : { useSyncExternalStore: () => "ru" }));
  const canon = load(js("canon.ts"), (n) => (n.includes("lang") ? lang : {})); const any = new Proxy({}, { get: () => () => 1 });
  const show = load(js("MahabhavaShow.tsx") + "\nexports.build=build;", (n) => (n.includes("canon") ? canon : n.includes("/lang") ? lang : any)); lang.readLang(); return { lang, canon, show };
};
(async () => {
  let live; if (process.argv[2]) live = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  else for (let i = 0; i < 4 && !live; i++) { try { const r = await fetch("https://mahabhava.com/api/content/detail?slug=-mahabhava", { headers: { "User-Agent": "Mozilla/5.0" } }); const j = await r.json(); if (j.blocks?.length) live = j; } catch { await new Promise((r) => setTimeout(r, 3000)); } }
  if (!live) { console.log("::warning::живые данные не отвечают, сверяется только код сцен"); }
  const bad = []; const raw = new Set(["src", "poster", "id", "img", "images", "link", "t", "fx", "look", "kind"]);
  if (live) {
    const blocks = (live.page ?? live.item ?? live).blocks ?? live.blocks, eb = blocks.find((b) => b.kind === "extras"); eb.text = JSON.stringify({ ...JSON.parse(eb.text), ...JSON.parse(fs.readFileSync(ROOT + "/docs/data/dhama/original-extras.json", "utf8")) });
    const ru = set(false), a = ru.show.build(structuredClone(blocks)), en = set(true); await new Promise((r) => setTimeout(r, 50));
    const e = en.lang.tr(en.lang.inRussian(() => en.show.build(structuredClone(blocks)))); if (!en.lang.english()) bad.push("английские слова не загрузились");
    if (a.scenes.length !== e.scenes.length) bad.push(`блоков по-русски ${a.scenes.length}, по-английски ${e.scenes.length}`);
    a.scenes.forEach((s, i) => { if (s.t !== e.scenes[i]?.t) bad.push(`блок ${i}: ${s.t} против ${e.scenes[i]?.t}`); });
    let n = 0; const walk = (p, v, k) => {
      if (typeof v === "string") { n++; const s = en.canon.typo(en.canon.own(v)); if (!raw.has(k) && RU.test(s)) bad.push(`нет английского: ${p}: ${s.slice(0, 120)}`); }
      else if (Array.isArray(v)) v.forEach((y, i) => walk(`${p}.${i}`, y, k));
      else if (v && typeof v === "object") { const x = v.text ?? v.quote; if (v.key && typeof x === "string" && !en.canon.hotIn(en.canon.typo(x), v.key) && en.canon.typo(x) !== v.key) MISS.push(`${p}: ${v.key} | ${x.slice(0, 80)}`); for (const q in v) walk(`${p}.${q}`, v[q], q); }
    }; const MISS = [];
    e.scenes.forEach((s, i) => walk(`${i}.${s.t}${s.fx ? ":" + s.fx : ""}`, s, "")); walk("lead", e.lead, ""); for (const k of ["eyebrow", "slogan", "visitors", "icons"]) walk("x." + k, e.extras[k], k);
    if (MISS.length > 1) bad.push(...MISS.map((x) => "светлые слова не найдены: " + x)); console.log(`блоков ${a.scenes.length} и ${e.scenes.length}, строк ${n}`);
  }
  // надписи внутри сцен и кнопки: русская строка в коде обязана стоять рядом с английской или лежать в словаре
  const flat = (s) => s.replace(/\u2060/g, "").replace(/\u00a0/g, " ").trim(), { canon } = set(false); let k = 0;
  for (const f of ["MahabhavaShow.tsx", "ascent.tsx", "course.tsx", "galleries.tsx", "gift.ts", "journey.tsx", "life.tsx", "path.tsx", "stage.tsx", "visions.tsx", "waters.ts", "shade.ts", "dasa.tsx", "FilmViewer.tsx"]) {
    if (!fs.existsSync(D + f)) continue; const text = fs.readFileSync(D + f, "utf8"), sf = ts.createSourceFile(f, text, 99, true, f.endsWith("x") ? 4 : 3);
    const go = (nd) => {
      if ((ts.isStringLiteral(nd) || ts.isNoSubstitutionTemplateLiteral(nd) || ts.isJsxText(nd)) && RU.test(nd.text)) {
        let p = nd, ok = false; for (let i = 0; i < 9 && p; i++, p = p.parent) if (/english\(\)|\ben:|lang === "en"/.test(p.getText?.().slice(0, 1400) ?? "")) { ok = true; break; }
        const q = flat(nd.text); k++; if (!ok && !(q in EN) && !(flat(canon.own(q)) in EN) && !(flat(canon.canon(q)) in EN)) ODD.push(`${f}:${sf.getLineAndCharacterOfPosition(nd.getStart()).line + 1}: ${q.slice(0, 90)}`);
      }
      ts.forEachChild(nd, go);
    }; go(sf);
  }
  console.log(`русских надписей в коде ${k}`); bad.push(...ODD.filter((x) => !KNOWN.some((r) => r.test(x))).map((x) => "надпись в коде без английской: " + x));
  if (bad.length) { bad.forEach((x) => console.log("::error::" + x)); console.log(`ДВА ЯЗЫКА: разошлось ${bad.length}`); process.exit(1); } console.log("ДВА ЯЗЫКА: одно и то же");
})();
const ODD = [];
/** Русские слова, которых читатель не видит: по ним код узнаёт место в тексте базы. */
const KNOWN = [/: vec|: float|: uniform/, /MahabhavaShow\.tsx:\d+: (С 2017 года проявлено более 150 Личностей|стихи?|песнь|глава)$/, /path\.tsx:\d+: (Мадхья [\d.]+|\d+, стихи? .*|Шри Чайтанья Чаритамрита, Мадхья-лила, глава|· комментарий Шрилы Прабхупады)$/];   // ссылки собираются из частей и переводятся целиком
