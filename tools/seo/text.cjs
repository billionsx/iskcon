#!/usr/bin/env node
/**
 * Слова презентации без запуска скриптов. Главную и части собирает в браузере React; поисковик, мессенджер и помощник, которые скриптов не
 * запускают, видели пустую страницу. Здесь те же сцены, из тех же блоков базы и тем же build(), становятся простой разметкой: заголовки, абзацы,
 * цитаты с источниками, списки имён. Слова не сочиняются и не сокращаются: на странице и здесь один и тот же текст.
 * Зовётся из vite.config.ts после сборки: пишет dist/seo/<язык>/<страница>.html, ставит их в страницу воркер (src/seo/pre.ts).
 *   node tools/seo/text.cjs <папка> [файл с блоками]
 */
const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, "../.."), D = ROOT + "/apps/web/src/dhama/";
const ts = ((c) => { for (const p of c) { try { return require(p); } catch { /* следующий */ } } throw new Error("нет typescript"); })([ROOT + "/apps/web/node_modules/typescript", ROOT + "/node_modules/typescript", "typescript", "/opt/node22/lib/node_modules/typescript"]);
const js = (f) => ts.transpileModule(fs.readFileSync(D + f, "utf8"), { compilerOptions: { jsx: 2, module: 1, target: 9 } }).outputText;
const load = (code, req) => { const m = { exports: {} }; new Function("module", "exports", "require", code)(m, m.exports, req); return m.exports; };
const json = (f) => JSON.parse(fs.readFileSync(D + f, "utf8"));
const LS = load(js("langs.ts"), (n) => json(n.replace("./", ""))), PG = load(js("pages.ts"), () => LS), HM = load(js("home.ts"), () => LS), MENU = load(js("menu/menu.ts"), (n) => (n.includes("langs") ? LS : /\/home$/.test(n) ? HM : PG)), TYPE = load(js("type.ts"), () => ({})), NAV = load(js("../nav.ts"), () => ({}));
/** Презентация на языке адреса, как её собирает браузер. */
async function open(at) {
  global.location = { pathname: at, search: "", hash: "" }; global.history = { state: null, replaceState() {} }; global.localStorage = undefined; global.document = { documentElement: {} };
  const lang = load(js("lang.ts"), (n) => { const w = /(en|hi|bn)\.json/.exec(n); return w ? { __esModule: true, default: json(w[0]) } : n.includes("langs") ? LS : n.includes("pages") ? PG : n === "../nav" ? NAV : { useSyncExternalStore: () => "ru" }; });
  const canon = load(js("canon.ts"), (n) => (n.includes("lang") ? lang : n.includes("type") ? TYPE : {})), any = new Proxy({}, { get: () => () => 1 });
  const show = load(js("MahabhavaShow.tsx") + "\nexports.build=build;", (n) => (n.includes("elki") ? load(js("elki.ts"), () => ({})) : n.includes("canon") ? canon : n.includes("/langs") ? LS : n.includes("/lang") ? lang : n.includes("/pages") ? PG : /\/home$/.test(n) ? HM : n.includes("menu/menu") && !n.includes("client") ? MENU : any));
  lang.readLang(); await new Promise((r) => setTimeout(r, 50)); return { lang, canon, show };
}
/* ── сцена → разметка ── */
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const SKIP = new Set(["t", "fx", "look", "as", "kind", "mark", "src", "poster", "id", "img", "images", "link", "ar", "key", "dur", "photo", "photos", "pics", "covers", "cam", "at", "slug", "has", "of", "world", "tone", "side", "only", "n", "big", "own", "path", "files", "route", "map", "video", "audio", "tall", "wide", "href", "url", "color", "hue", "icon", "from", "to", "lat", "lon", "xy", "turn"]);
const HEAD = new Set(["title", "chapter", "ch", "eyebrow", "place", "year", "name", "group", "date", "when"]);
const SIGN = ["sign", "source", "by", "who"], WORDS = ["text", "quote", "verse", "say"];
function html(canon, l) {
  const w = (s) => esc(canon.typo(canon.own(String(s))).replace(/\u2060/g, "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim()), ok = (s) => typeof s === "string" && /\p{L}/u.test(s) && !/^(\/|https?:|#)/.test(s) && !/\.(webp|jpe?g|png|mp4|svg|m4a)$/i.test(s);
  const seen = new Set(), p = (s) => { const x = w(s); if (!x || seen.has(x)) return ""; if (x.length > 60) seen.add(x); return `<p>${x}</p>`; };
  const go = (v, k, deep) => {
    if (typeof v === "string") return ok(v) && !SKIP.has(k) ? (HEAD.has(k) && v.length < 90 ? `<h${deep > 1 ? 3 : 2}>${w(v)}</h${deep > 1 ? 3 : 2}>` : p(v)) : "";
    if (Array.isArray(v)) { if (SKIP.has(k)) return ""; const names = v.filter((x) => ok(x)); if (names.length === v.length && v.length > 2 && v.every((x) => x.length < 90)) return `<ul>${names.map((x) => `<li>${w(x)}</li>`).join("")}</ul>`; const named = v.filter((x) => x && typeof x === "object" && ok(x.name) && !WORDS.some((q) => ok(x[q]))); if (named.length === v.length && v.length > 2) return `<ul>${v.map((x) => `<li>${w(x.name)}</li>`).join("")}</ul>`; return v.map((x) => go(x, k, deep)).join(""); }
    if (!v || typeof v !== "object" || (SKIP.has(k) && k !== "photo")) return "";
    const q = WORDS.find((x) => ok(v[x])), s = SIGN.find((x) => ok(v[x])); let out = "", rest = Object.entries(v);
    if (q && s && !v.own) { const text = w(v[q]); out = ["title", "chapter", "eyebrow"].filter((x) => ok(v[x])).map((x) => go(v[x], x, deep)).join(""); if (!seen.has(text)) { seen.add(text); out += `<blockquote><p>${text}</p><footer>${w(v[s])}${ok(v.about) ? `, ${w(v.about)}` : ""}</footer></blockquote>`; } rest = rest.filter(([x]) => ![q, s, "about", "title", "chapter", "eyebrow", "date"].includes(x)); }
    // Подпись относится к своему тексту, а не к соседней цитате ачарьи.
    if (v.sign === "dāsa" && rest.some(([x]) => x === "sign")) {
      const link = `<a href="${esc(LS.at(l, "dasa"))}" rel="author">dāsa</a>`;
      const render = ([x, y]) => go(y, x, deep + 1);
      const fields = rest.filter(([x]) => x !== "sign");
      if (v.own && q) return out + fields.map(([x, y]) => {
        const part = render([x, y]);
        return x === q ? part.replace(/<\/p>$/, ` <span>· ${link}</span></p>`) : part;
      }).join("");
      const label = { ru: "Подпись", en: "Signed", hi: "हस्ताक्षर", bn: "স্বাক্ষর" }[l];
      return `<section>${out}${fields.map(render).join("")}<footer>${label}: ${link}</footer></section>`;
    }
    return out + rest.map(([x, y]) => go(y, x, deep + 1)).join("");
  };
  return { w, go };
}
/** Страница ступеней: слова лежат в коде сцены пути (path.tsx), порядок тот же, что у читателя (levels.tsx): махабхава, стихи о пути, ступени. */
function levels(o, made) {
  const { lang, canon } = o, any = new Proxy({}, { get: () => () => 1 }), P = load(js("path.tsx"), (n) => (n.includes("canon") ? canon : n.includes("/lang") ? lang : any)), { w } = html(canon), all = lang.tr(P.STAGES);
  const cite = (text, sign) => `<blockquote><p>${w(text)}</p><footer>${w(sign)}</footer></blockquote>`, one = (x) => `<h2>${w(x.name)}</h2><p>${w(x.ru)}</p>${cite(x.text + (x.signs ? " " + x.signs.join(", ") : ""), x.sign)}`;
  return all.slice(P.HIGH).map(one).join("") + (made.scenes[0].proofs ?? []).map((x) => cite(x.text, x.sign)).join("") + all.slice(0, P.HIGH).map((x) => one(x) + cite(x.vine, `${lang.phrase("Śrī Caitanya-caritāmṛta", "Шри Чайтанья Чаритамрита")}, ${P.where(x.at)}`)).join("");
}
/** Генератор выше выдаёт заголовки только из экранированного текста.
 * Соседние повторы убираем. Повтор места или даты в другой сцене сохраняем как подпись. */
function headings(body) {
  const seen = new Set();
  let previous = "", end = -1;
  return body.replace(/<h([123])>([^<]*)<\/h\1>/g, (tag, level, text, offset) => {
    const key = text.normalize().replace(/\s+/g, " ").trim();
    if (!key) return "";
    const adjacent = previous === key && !body.slice(end, offset).trim();
    previous = key;
    end = offset + tag.length;
    if (adjacent) return "";
    if (seen.has(key)) return `<p><strong>${text}</strong></p>`;
    seen.add(key);
    return tag;
  });
}
/** Одна страница: заголовок, вступление, сцены по порядку. */
function page(o, blocks, slug, l) {
  const { lang, canon, show } = o, made = lang.tr(lang.inRussian(() => show.build(structuredClone(blocks), slug))), { w, go } = html(canon, l), x = made.extras ?? {};
  if (slug === PG.LEVELS) return `<header><h1>${w(LS.say(l, PG.sitePage(slug).name))}</h1><p>${w(LS.say(l, PG.LEVELS_SAY))}</p></header>${levels(o, made)}`;
  const part = PG.DHAMA_PARTS.findIndex((y) => y.slug === slug), beside = slug === "movement" ? x.plot?.beside : null, plot = part >= 0 ? x.plot?.parts?.[part] : null;
  const h1 = slug ? beside?.title ?? plot?.ch ?? (part >= 0 ? LS.say(l, PG.DHAMA_PARTS[part].title) : "") : `ISKCON ${PG.DHAMA_NAME}`, say = slug ? beside?.say ?? plot?.say : [x.eyebrow, x.slogan, made.lead].filter(Boolean).join("\n");
  /* главная по главам (src/dhama/home.ts): имя главы стоит заголовком, кроме ленты и Instagram, чьих снимков здесь нет; карточки разделов называют страницы их именами и ведут на них */
  const silent = new Set(["feed", "instagram"]), chapter = (s) => { const c = HM.HOME_CHAPTERS.find((y) => y.id === s.id); return c && !silent.has(c.id) ? `<h2>${w(LS.say(l, c.name))}</h2>` : ""; };
  const doors = (s) => `<ul>${s.cards.map((c) => { const sec = PG.SECTIONS.find((y) => y.id === c.to), part = PG.DHAMA_PARTS.find((y) => y.id === c.to); return sec ? `<li><a href="${esc(lang.homePath(sec.slug))}">${w(LS.say(l, sec.name))}</a>. ${w(LS.say(l, part ? part.say : sec.title))}</li>` : ""; }).join("")}</ul>`;
  /* личности со своей страницей: те же имена и строки, что в ряду на главной (blocks.tsx → Persons; список пишет сборка страниц личностей) */
  const persons = () => { const cards = json("persons/cards.json"), rows = PG.SITE_PAGES.flatMap((p) => { const c = p.kind === "acharya" || p.kind === "person" ? cards.find((y) => y.slug === p.slug) : null; return c && LS.isOpen(l, p.slug) ? [`<li><a href="${esc(lang.homePath(p.slug))}">${w(LS.say(l, p.name))}</a>${c.line?.[l] ? `. ${w(c.line[l])}` : ""}</li>`] : []; }); return rows.length ? `<ul>${rows.join("")}</ul>` : ""; };
  /* линия лет: год и первая фраза вехи, как на главной (blocks.tsx → firstOf); целиком вехи стоят на странице «История» */
  const firstOf = (s) => /^([\s\S]{20,220}?[а-яёa-zāīūṛṣṇṅñṭḍśṁ0-9»”)\u0900-\u09ff][.!?।])\s+[\s\S]+$/.exec(s)?.[1] ?? s, miles = (s) => `<ul>${s.items.map((m) => `<li>${w(m.year)}. ${w(firstOf(m.text))}</li>`).join("")}</ul>`;
  const body = made.scenes.filter((s) => s.t !== "enter" && s.t !== "instagram").map((s) => (s.t === "chronicle" ? "" : s.t === "bridge" && s.id ? chapter(s) : s.t === "sections" ? doors(s) : s.t === "persons" ? persons() : s.t === "miles" ? miles(s) : go(s, "", 0)));
  if (slug === "companions" && x.visitors) body.push(go(x.visitors, "visitors", 0));
  /* вступление стоит в <header>: на первом экране эти же слова уже видны, и под ним они второй раз не показываются (show.css → .mds-pre) */
  return `<header><h1>${w(h1)}</h1>${String(say ?? "").split("\n").filter(Boolean).map((s) => `<p>${w(s)}</p>`).join("")}</header>${body.join("")}`;
}
/** Страница до скриптов, какой её рисует сама страница (MahabhavaShow.tsx → mds-hero, beyond.tsx → Opening, course.tsx → меню и подвал): та же разметка и
 *  те же слова. Меню стоит в первом кадре и работает сразу (menu.client.js приходит отдельно от остального кода), страница листается: под первым
 *  экраном стоят её слова (место SLOT заполняет воркер, src/seo/pre.ts) и подвал. h1 на странице один, поэтому в первом экране класс. */
const SLOT = "<!--words-->";
function first(o, blocks, slug, l) {
  const { lang, canon, show } = o, made = lang.tr(lang.inRussian(() => show.build(structuredClone(blocks), slug))), x = made.extras ?? {}, q = (s) => esc(canon.typo(String(s))), dims = JSON.parse(blocks.find((b) => b.kind === "extras").text).dims ?? {};
  const LITE = load(js("lite.ts"), () => ({})); LITE.setDims(dims);
  /* то же, что знает о странице course.tsx → menuOf; свои места страницы о Шриле Прабхупаде приходят с данными, в карточке до скриптов их нет */
  const up = slug === PG.LEVELS, m = { l, here: slug, ...(up ? { name: LS.say(l, PG.sitePage(slug).name) } : slug === "movement" ? { name: LS.say(l, ["Śrīla Prabhupāda", "Шрила Прабхупада"]), title: LS.say(l, PG.sitePage(slug).name), places: [] } : {}) };
  /* Код меню едет в самой странице до скриптов (3 КБ): меню отвечает на нажатие, как только его видно, в любом браузере и без отдельного запроса. */
  const wire = (() => { try { const dir = path.join(process.argv[2], "assets"), f = fs.readdirSync(dir).find((x) => /^menu\.client-[\w-]+\.js$/.test(x)); if (!f) return ""; const code = fs.readFileSync(path.join(dir, f), "utf8"), ex = /export\{(\w+) as wireFoot,(\w+) as wireMenu\};?\s*$/.exec(code); if (!ex || /\bimport\b/.test(code.slice(0, 200))) return ""; return `<script>(function(){${code.slice(0, ex.index)};window.__mw={wireFoot:${ex[1]},wireMenu:${ex[2]}}})()</script>`.replace(/<\/script>(?!$)/g, "<\\/script>"); } catch { return ""; } })();
  const whole = (top) => `<div>${MENU.globalBar(m)}${MENU.localBar(m)}</div>${top}<div class="mds-pre"><div>${SLOT}</div></div><div>${MENU.footBar(m)}</div>${wire}`;
  if (slug) {
    const part = PG.DHAMA_PARTS.findIndex((y) => y.slug === slug), near = slug === "movement" ? x.plot?.beside : null, plot = part >= 0 ? x.plot?.parts?.[part] : null;
    const title = up ? LS.say(l, PG.sitePage(slug).name) : near?.title ?? plot?.ch, say = up ? LS.say(l, PG.LEVELS_SAY) : near?.say ?? plot?.say; if (!title) return "";
    return whole(`<section class="mds-open${part === 2 ? " air" : ""}" data-tone=""><div style="max-width:var(--column)"><div class="h1">${q(title).replace(/\u00a0/g, " ")}</div>${say ? `<p>${q(say)}</p>` : ""}</div></section>`);
  }
  const tall = x.hero_tall, wide = tall ?? made.hero; if (!wide || !tall || !x.slogan) return ""; const set = LITE.heroSet(wide);
  return whole(`<section class="mds-hero"><div class="mds-hero-pin"><picture class="mds-hero-side"><source media="(max-aspect-ratio: 4/5)" srcset="${LITE.sharp(tall)}"><img class="mds-hero-img"${set ? ` sizes="${LITE.HERO_SIZES}" srcset="${set}"` : ""} src="${wide}" alt="" fetchpriority="high"></picture><div class="mds-hero-veil"></div><div class="mds-hero-copy"><div class="h1 mds-hero-logo"><img src="/mahabhava-dhama-logo-2009-white.svg" width="1091" height="1204" alt=""></div><p class="mds-hero-slogan">${esc(x.slogan)}</p>${made.lead ? `<p class="mds-hero-lead">${q(made.lead)}</p>` : ""}</div></div></section>`);
}
(async () => {
  const out = process.argv[2]; if (!out) throw new Error("нужна папка"); let live;
  if (process.argv[3]) live = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
  else for (let i = 0; i < 2 && !live; i++) try { const r = await fetch("https://mahabhava.com/api/content/detail?slug=-mahabhava", { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) }), j = await r.json(); if (j.blocks?.length) live = j; } catch { /* запасной снимок */ }
  if (!live) { console.log("::warning::живые блоки не ответили, слова взяты из запасного снимка"); live = JSON.parse(fs.readFileSync(ROOT + "/apps/web/src/seo/blocks.json", "utf8")); }
  const blocks = live.blocks.filter((b) => b.kind !== "extras"), was = live.blocks.find((b) => b.kind === "extras");
  blocks.push({ kind: "extras", image: null, text: JSON.stringify({ ...(was ? JSON.parse(was.text) : {}), ...JSON.parse(fs.readFileSync(ROOT + "/docs/data/dhama/original-extras.json", "utf8")) }) });
  const list = []; for (const l of LS.LANG_LIST) for (const slug of ["", ...PG.DHAMA_SLUGS]) {
    if (!LS.isOpen(l, slug)) continue; const at = LS.at(l, slug), tag = LS.LANGS[l].tag;   // страницы, которой на языке ещё нет, нет и здесь
    const o = await open(at), s = headings(page(o, blocks, slug, l)), f = path.join(out, "seo", tag, (slug || "home") + ".html"), n = s.replace(/<[^>]+>/g, " ").split(/\s+/).length;
    if (n < 60) throw new Error(`${at}: слов всего ${n}`); if (l !== "ru" && /[А-Яа-яЁё]/.test(s)) list.push(`::warning::${at}: русские слова не на своём языке: ${/.{0,60}[А-Яа-яЁё].{0,60}/.exec(s)[0]}`);
    const top = first(o, blocks, slug, l); if (!top) list.push(`::warning::${at}: первого экрана нет, до скриптов страница чёрная`); else if (l !== "ru" && /[А-Яа-яЁё]/.test(top.replace(/<a [^>]*\blang="[^"]+"[^>]*>[^<]*<\/a>/g, ""))) throw new Error(`${at}: русские слова в первом экране`);
    fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); fs.writeFileSync(f.replace(/\.html$/, ".first.html"), top); list.push(`${at}: слов ${n}, КБ ${Math.round(s.length / 1024)}`);
  }
  console.log(list.join("\n"));
})().catch((e) => { console.error("::error::слова страниц не собраны: " + e.stack); process.exit(1); });
