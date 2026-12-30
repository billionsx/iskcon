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
/* языки сайта названы в одном месте: dhama/persons/address.ts */
const LANGS = load(js("persons/address.ts"), () => ({ HEADS: [], ROUTES: {} })).LANGS;
const PG = load(js("pages.ts"), () => ({})), MENU = load(js("menu/menu.ts"), () => PG), dict = {};
/** Презентация на языке адреса, как её собирает браузер. */
async function open(prefix) {
  global.location = { pathname: prefix || "/", search: "", hash: "" }; global.history = { state: null, replaceState() {} }; global.localStorage = undefined; global.document = {};
  const lang = load(js("lang.ts"), (n) => (/\.json$/.test(n) ? { __esModule: true, default: (dict[n] ??= JSON.parse(fs.readFileSync(D + n.replace("./", ""), "utf8"))) } : n.includes("pages") ? PG : { useSyncExternalStore: () => "ru" }));
  const canon = load(js("canon.ts"), (n) => (n.includes("lang") ? lang : {})), any = new Proxy({}, { get: () => () => 1 });
  const show = load(js("MahabhavaShow.tsx") + "\nexports.build=build;", (n) => (n.includes("canon") ? canon : n.includes("/lang") ? lang : n.includes("/pages") ? PG : n.includes("menu/menu") && !n.includes("client") ? MENU : any));
  lang.readLang(); await new Promise((r) => setTimeout(r, 50)); return { lang, canon, show };
}
/* ── сцена → разметка ── */
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const SKIP = new Set(["t", "fx", "look", "as", "kind", "mark", "src", "poster", "id", "img", "images", "link", "ar", "key", "dur", "photo", "photos", "pics", "covers", "cam", "at", "slug", "has", "of", "world", "tone", "side", "only", "n", "big", "own", "path", "files", "route", "map", "video", "audio", "tall", "wide", "href", "url", "color", "hue", "icon", "from", "to", "lat", "lon", "xy", "turn"]);
const HEAD = new Set(["title", "chapter", "ch", "eyebrow", "place", "year", "name", "group", "date", "when"]);
const SIGN = ["sign", "source", "by", "who"], WORDS = ["text", "quote", "verse", "say"];
function html(canon) {
  const w = (s) => esc(canon.typo(canon.own(String(s))).replace(/\u2060/g, "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim()), ok = (s) => typeof s === "string" && /\p{L}/u.test(s) && !/^(\/|https?:|#)/.test(s) && !/\.(webp|jpe?g|png|mp4|svg|m4a)$/i.test(s);
  const seen = new Set(), p = (s) => { const x = w(s); if (!x || seen.has(x)) return ""; if (x.length > 60) seen.add(x); return `<p>${x}</p>`; };
  const go = (v, k, deep) => {
    if (typeof v === "string") return ok(v) && !SKIP.has(k) ? (HEAD.has(k) && v.length < 90 ? `<h${deep > 1 ? 3 : 2}>${w(v)}</h${deep > 1 ? 3 : 2}>` : p(v)) : "";
    if (Array.isArray(v)) { if (SKIP.has(k)) return ""; const names = v.filter((x) => ok(x)); if (names.length === v.length && v.length > 2 && v.every((x) => x.length < 90)) return `<ul>${names.map((x) => `<li>${w(x)}</li>`).join("")}</ul>`; const named = v.filter((x) => x && typeof x === "object" && ok(x.name) && !WORDS.some((q) => ok(x[q]))); if (named.length === v.length && v.length > 2) return `<ul>${v.map((x) => `<li>${w(x.name)}</li>`).join("")}</ul>`; return v.map((x) => go(x, k, deep)).join(""); }
    if (!v || typeof v !== "object" || (SKIP.has(k) && k !== "photo")) return "";
    const q = WORDS.find((x) => ok(v[x])), s = SIGN.find((x) => ok(v[x])); let out = "", rest = Object.entries(v);
    if (q && s && !v.own) { const text = w(v[q]); out = ["title", "chapter", "eyebrow"].filter((x) => ok(v[x])).map((x) => go(v[x], x, deep)).join(""); if (!seen.has(text)) { seen.add(text); out += `<blockquote><p>${text}</p><footer>${w(v[s])}${ok(v.about) ? `, ${w(v.about)}` : ""}</footer></blockquote>`; } rest = rest.filter(([x]) => ![q, s, "about", "title", "chapter", "eyebrow", "date"].includes(x)); }
    return out + rest.map(([x, y]) => go(y, x, deep + 1)).join("");
  };
  return { w, go };
}
const HERO_TALL = /HERO_TALL = "([^"]+)"/.exec(fs.readFileSync(D + "MahabhavaShow.tsx", "utf8"))[1];
/** Одна страница: заголовок, вступление, сцены по порядку. */
function page(o, blocks, slug, prefix) {
  const { lang, canon, show } = o, en = lang.english(), made = lang.tr(lang.inRussian(() => show.build(structuredClone(blocks), slug))), { w, go } = html(canon), x = made.extras ?? {};
  const part = PG.DHAMA_PARTS.findIndex((y) => y.slug === slug), k = prefix ? 1 : 0, beside = slug === "movement" ? x.plot?.beside : null, plot = part >= 0 ? x.plot?.parts?.[part] : null;
  const h1 = slug ? beside?.title ?? plot?.ch ?? PG.DHAMA_PARTS[part]?.title[k] : `ISKCON ${PG.DHAMA_NAME}`, say = slug ? beside?.say ?? plot?.say : [x.eyebrow, x.slogan, made.lead].filter(Boolean).join("\n");
  const body = made.scenes.filter((s) => s.t !== "enter" && s.t !== "instagram").map((s) => (s.t === "chronicle" ? "" : go(s, "", 0)));
  if (slug === "companions" && x.visitors) body.push(go(x.visitors, "visitors", 0));
  /* первый снимок главной: браузер берёт его сразу (src/seo/pre.ts → early) */
  const LITE = load(js("lite.ts"), () => ({})), tall = x.hero_tall ?? HERO_TALL, hero = !slug && made.hero ? `<!--hero ${x.hero_tall ? tall : LITE.sharp(made.hero)} ${LITE.sharp(tall)}-->` : "";
  void en; return `${hero}<h1>${w(h1)}</h1>${String(say ?? "").split("\n").filter(Boolean).map((s) => `<p>${w(s)}</p>`).join("")}${body.join("")}`;
}
(async () => {
  const out = process.argv[2]; if (!out) throw new Error("нужна папка"); let live;
  if (process.argv[3]) live = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
  else for (let i = 0; i < 2 && !live; i++) try { const r = await fetch("https://mahabhava.com/api/content/detail?slug=-mahabhava", { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) }), j = await r.json(); if (j.blocks?.length) live = j; } catch { /* запасной снимок */ }
  if (!live) { console.log("::warning::живые блоки не ответили, слова взяты из запасного снимка"); live = JSON.parse(fs.readFileSync(ROOT + "/apps/web/src/seo/blocks.json", "utf8")); }
  const blocks = live.blocks.filter((b) => b.kind !== "extras"), was = live.blocks.find((b) => b.kind === "extras");
  blocks.push({ kind: "extras", image: null, text: JSON.stringify({ ...(was ? JSON.parse(was.text) : {}), ...JSON.parse(fs.readFileSync(ROOT + "/docs/data/dhama/original-extras.json", "utf8")) }) });
  const list = []; for (const { tag, prefix } of Object.values(LANGS)) {
    for (const slug of ["", ...PG.DHAMA_SLUGS]) {
      const o = await open(prefix + (slug ? "/" + slug : "") || "/"), s = page(o, blocks, slug, prefix), f = path.join(out, "seo", tag, (slug || "home") + ".html");
      const n = s.replace(/<[^>]+>/g, " ").split(/\s+/).length; if (n < 60) throw new Error(`${prefix}/${slug}: слов всего ${n}`); if (tag === "en" && /[А-Яа-яЁё]/.test(s)) list.push(`::warning::/${slug}: в английских словах русские: ${/.{0,60}[А-Яа-яЁё].{0,60}/.exec(s)[0]}`);
      fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); list.push(`${tag}/${slug || "home"}: слов ${n}, КБ ${Math.round(s.length / 1024)}`);
    }
  }
  console.log(list.join("\n"));
})().catch((e) => { console.error("::error::слова страниц не собраны: " + e.stack); process.exit(1); });
