/**
 * MahabhavaShow — презентация Mahābhāva Dhāma.
 *
 * Та же страница, те же блоки из базы — но собранные как фильм: герой во весь экран,
 * путь бхакти, который загорается ступень за ступенью, главы с одной мыслью на экран,
 * ленты снимков, вехи истории, слово писаний, эссе гостя, гости Дхамы.
 * Правки текста в базе приходят сюда сами: сцены строятся из блоков, а не вписаны руками.
 *
 * Движение привязано к прокрутке одним слушателем: он пишет в элементы CSS-переменную
 * --p (0…1), всё остальное считает CSS (show.css). Перерисовок React на прокрутке нет.
 */
import { HERO_SIZES, clock, guardShots, heroSet, liteFallback, ratioOf, setDims, sharp } from "./lite";
import { mind, say } from "./dasa";
import { canon as clean, hotIn, own, paras, thought, typo } from "./canon";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./standard.css";
import "./menu/menu.css";
import "./show.css";
import "./roles.css";
import { PlayGlyph, type Guest } from "./DhamaGuests";
import { FilmViewer, type Frame } from "./FilmViewer";
import { SCRIPTURE_VOICE } from "../ui/voice";
import { meter } from "./meter"; import { turns, type Turns } from "./turns"; import { Wave, type Turn } from "./turn"; import { Ocean, type Tide } from "./ocean"; import { Chrono } from "./chrono/Chrono"; import { TravelsScene, type Travels } from "./trip"; import { PASSAGE, PassageScene, type Passage } from "./passage"; import { Canvas, GlobeCanvas, Loop, Pin, River, calm, entry, progress, step as at } from "./stage";
import { FeedGrid, Stream, Gallery, GuestCards, LOOK_ORDER, Pic, type LookName, useColumns } from "./galleries";
import { Course, Foot } from "./course";
import { CHAPTERS } from "./menu/menu";
import { DHAMA_PARTS, LEVELS, LEVELS_SAY, SECTIONS, sitePage } from "./pages";
import { HOME_CHAPTERS } from "./home";
import { Numbers } from "./numbers";
import { Vision, flatDraws, rehearseScenes, type VisionFx, type VisionPart } from "./visions";
import { english, pageNow, phrase, setLang, t, tongue, tr, useLang, usePage, inRussian, type Lang, type Page } from "./lang";
import { LANGS, say as word } from "./langs";
import { elki } from "./elki";
/** Каким письмом стоит подлинник на странице каждого языка. */
const LETTERS = { en: "bn-Latn", ru: "bn-Cyrl", hi: "bn-Deva", bn: "bn" } as const;
import { Aside as Beside, BeyondCards, Enter, Opening, type Beyond, type Card, type Door } from "./beyond";
import { unveil } from "./first"; import { warmFlora } from "./flora"; import { studio, warmShades } from "./shade"; import { PLATES } from "./plates"; import { warmBrushes } from "./brushes";
import { drawPath, BhaktiPath } from "./path"; import { Levels } from "./levels";
import { LIFE, LifeScene, type Life } from "./life";
import { Banner, Drifts, Highlights, HomeTiles, Intro, Persons, Phrase, QuoteCards, Shelf, Strip, Trio, Years, type As, type Head } from "./blocks/blocks";

// Выбор стабилен на протяжении жизни модуля: desktop сохраняет прежний useEffect.
const useSceneMountEffect = typeof window !== "undefined" && (window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 735) ? useLayoutEffect : useEffect;

interface Block { kind: string; text: string | null; image: string | null }

/** Опора в писаниях: цитата дословно и точная ссылка. Встаёт под словами даса. */
interface Proof { text: string; sign: string; key?: string; gloss?: { term: string; mean: string } }   // key — слова цитаты, ради которых она стоит: они светлее; gloss — слово оригинала и его значение
type Scene = { proofs?: Proof[]; mark?: string; as?: As } & (   // as — вид блока Apple на главной (blocks/blocks.tsx)
  | Life   // рассказ о Шриле Прабхупаде и его плодах (life.tsx)
  | { t: "path"; steps: string[] }
  | { t: "chapter"; title: string; lead: string | null }
  | { t: "statement"; text: string }
  | { t: "rail"; images: string[]; caps: (string | null)[]; eyebrow: string | null; look?: LookName }
  | { t: "youtube"; id: string }
  | { t: "roster"; groups: RosterGroup[] }
  | { t: "figure"; src: string; cap: string | null }
  | { t: "text"; paras: string[] }
  | { t: "mile"; year: string; text: string }
  | { t: "quote"; text: string; sign: string | null; own?: boolean; big?: boolean; fx?: "union" | "names" }   // own — слово самого даса, а не писаний
  | Turn
  | { t: "vision"; fx: VisionFx; parts: VisionPart[]; legend?: string; chapter?: string; of?: number }
  | Tide
  | Passage   // путь из Ади Матха в Америку (passage.tsx)
  | Travels   // настоящий путь Шрилы Прабхупады по Земле (trip.tsx)
  | { t: "prophecy"; say: string; more: string; crown: string; means: string; translit: string; verse: string; source: string; close: string; sign: string }
  | { t: "clip"; src: string; poster: string; dur?: number; eyebrow?: string; title: string; paras: string[]; sign: string }
  | { t: "road"; title: string; stops: Stop[] }
  | { t: "essay"; title: string | null; byline: string | null; paras: string[]; link: string | null }
  | { t: "guests"; guests: Guest[] }
  | { t: "bridge"; n: number; title: string; say: string; fx?: VisionFx; more?: VisionPart[]; id?: string }   // связка: чем часть вытекает из прежней; id — глава главной (home.ts)
  | { t: "nums" }
  | { t: "verses"; items: Proof[] }   // несколько цитат об одном — одним блоком
  | { t: "chronicle"; months: Guest[] }
  | { t: "instagram"; feed: Guest[] }
  | ({ t: "beyond" } & Beyond)   // карточки внизу главной: каждая ведёт на свою главу /movement
  | { t: "enter"; slug: string; text: string; hash?: string }   // вход в страницу части; без своих слов ссылку называет сама страница
  | { t: "sections"; cards: Door[] }   // выход к остальным разделам сайта: карточка называет раздел его именем и строкой из pages.ts
  | { t: "persons" }   // личности со своей страницей: ряд собирается из pages.ts и persons/cards.json (blocks.tsx → Persons)
  | { t: "miles"; items: { year: string; text: string }[] }   // годы истории одной линией: каждая веха целиком стоит на странице «История»
  | { t: "chrono" }   // хронология Парампары (chrono/Chrono.tsx)
  | { t: "more"; text: string });

interface Icon { has: string; src: string; alt: string; ar: [number, number] }
const iconOf = (text: string, icons?: Icon[]) => { const x = icons?.find((y) => text.includes(y.has)); return x ? <img className="mds-icon" src={sharp(x.src)} alt={x.alt} width={x.ar[0]} height={x.ar[1]} loading="lazy" decoding="async" onError={liteFallback(x.src)} /> : null; };

interface Stop { place: string; when: string; text: string; kind: "video" | "image"; src: string; poster?: string; dur?: number }
/** Где встаёт сцена из постов: рядом со сценой этого вида, в которой есть эти слова. */
interface Anchor { t: Scene["t"] | "end"; has?: string }

/** Путь читателя — слово владельца 28.12.2026: «единой красной нитью, путем, который знакомит читателя с Махабхава Дхамой».
 *  Часть: имя для меню, связка и блоки по порядку. Имя блока — вид и слова или снимок, по которым он узнаётся. */
interface Pick { t: Scene["t"]; has?: string; look?: LookName; as?: As }
/** Блок короткой главной: first — сколько первых мыслей сцены, bare — без цитат под блоком. Целиком он стоит на странице части. */
interface Brief extends Pick { first?: number; bare?: boolean; as?: As }
/** Блок главной: part — часть, из которой он взят (id из pages.ts; after — лента и Instagram), id — с него начинается глава главной (home.ts).
 *  link — ссылка на страницу: её называет сама страница, text — слова владельца, at — вид главы этой страницы, к которой ссылка ведёт. */
type HomeItem = (Brief & { part?: string; id?: string; cards?: Door[]; say?: string; more?: VisionPart[] }) | { link: string; text?: string; at?: Scene["t"]; id?: string };
interface Plot { home?: HomeItem[]; parts: { ch: string; say: string; as?: As; brief: Brief[]; enter: string; fx?: VisionFx; more?: VisionPart[]; of: (Pick | { look: LookName; as?: As; of: Pick[] } | { verses: Pick[] } | "*")[] }[]; after?: Scene["t"][]; drop?: Pick[];
  /** Рассказ о Шриле Прабхупаде и ИСККОН: главы страницы /movement. link — тихая ссылка и блок, после которого она стоит на главной. */
  beside?: Omit<Beyond, "cards"> & { link: { after: Pick; text: string }; parts: { id?: string; card?: Card; ch: string; of: Pick[] }[] } }

interface RosterGroup { title: string; items: { name: string; id?: string }[] }
interface Extras {
  eyebrow?: string;
  visitors?: { intro: string[]; groups: { title: string; names: string[] }[] };
  roster?: RosterGroup[];
  youtube?: { id: string; after: string }[];
  /** заголовки, у которых при переносе потерялось начало: как в базе → как на исходной странице */
  titles?: Record<string, string>;
  /** текст, стоявший между двумя лентами алтаря: после какого снимка, сам текст, обращение под ним */
  statement?: { after: string; text: string; quote?: string };
  /** с какого снимка в ленте гостей начинаются фигуры алтаря */
  altar?: { from: string; eyebrow: string };
  essay_link?: string;
  /** главный слоган Дхамы — слово основателя 27.12.2026 */
  slogan?: string;
  /** сцены из канала даса и @mahabhava: слова дословно, источник каждой — в original-extras.json */
  scenes?: { before?: Anchor; after?: Anchor; scene: Scene }[];
  /** слово основателя 27.12.2026: каждое утверждение подкреплено стихом или словом ачарьев */
  proofs?: { at: Anchor; items: Proof[] }[];
  /** прежние цитаты базы, приведённые дословно к изданию библиотеки: примета → текст */
  scripture?: Record<string, string>;
  /** слова владельца из базы, отредактированные по его просьбе 28.12.2026: начало абзаца → новый текст */
  words?: Record<string, string>;
  /** старые снимки — ниже, новые впереди: какая по счёту сцена этого вида куда встаёт */
  moves?: { t: Scene["t"]; n: number; before: Anchor }[];
  /** образ над цитатой: слова, по которым она узнаётся, и сам снимок */
  icons?: Icon[];
  plot?: Plot;
  /** цитаты базы, которые уступили место другой сцене: слова, по которым они узнаются */
  skip?: string[];
  /** снимок базы, который встал на главное место; в прежней галерее вместо него другой: повторов на странице нет */
  trade?: Record<string, string>;
  /** снимок первого экрана на телефоне */
  hero_tall?: string;
  /** ширина и высота каждого снимка страницы */
  dims?: Record<string, number[]>;
}

const isPath = (s: string | null) => !!s && (s.match(/→/g) || []).length >= 4 && s.length < 160;
/** Слова писаний и ачарьев — всегда в кавычках: часть цитат пришла без них. */
const quoted = (s: string) => (/[\u0900-\u09FF]/.test(s) ? `“${s.replace(/[“”]|\s*[.।]$/g, "")}${/[॥?!…]$/.test(s) ? "" : "।"}”` : !/[А-Яа-яЁё]/.test(s) ? `“${s.replace(/[“”]|\.$/g, "")}.”` : /^[«„]/.test(s) ? s : `«${s.replace(/\.$/, "")}».`);

/** Блоки страницы → сцены. Первый кадр и вводка уходят в героя. */
function build(blocks: Block[], page: Page = "") {
  blocks = blocks.map((b) => (b.text ? { ...b, text: elki(b.text) } : b));   // тексты базы: русские кавычки всегда «ёлочки», ключи перевода такие же
  const scenes: Scene[] = [];
  let hero: string | null = null; let lead: string | null = null; let stat = 0;
  let figCap: string | null = null;   // подпись, стоявшая абзацем перед снимком
  // то, что было на исходной странице и не легло в обычные блоки (подписи лежат прямо в фото-блоках)
  let extras: Extras = {};
  const xb = blocks.find((b) => b.kind === "extras");
  if (xb?.text) { try { extras = JSON.parse(xb.text) as Extras; } catch { extras = {}; } }
  setDims(extras.dims);
  const words = Object.entries(extras.words ?? {});
  // Уточнение владельца от 31.12.2026 для прежней версии рассказа в кеше и API.
  const earlier = "Имя Гауранги Махапрабху привело dāsa к Е.М. Паване Прабху, наставнику в брахмачари-ашраме. По его милости в 2010 году dāsa впервые увидел Кришну, и жизнь его изменилась. В сердце появилась привязанность к Кришне, ещё совсем маленькая. dāsa изучал, как Кришна связан с Гаурангой Махапрабху, и понемногу открывалась наука о Боге.";
  const history = words.find(([, text]) => text.split("\n", 1)[0] === earlier);
  if (history) {
    const [, community, ...rest] = history[1].split("\n");
    history[1] = [
      "Имя Гауранга привело dāsa к Е.М. Паване Прабху, наставнику в брахмачари-ашраме и духовному брату dāsa. В 2010 году по милости духовного учителя и Е.М. Паваны Прабху dāsa впервые встретился с Кришной.",
      "С этой встречи dāsa начал понемногу отличать себя от ролей, которые играл всю жизнь и принимал за самого себя. В сердце зародилась привязанность к Кришне. Изучая, как Кришна связан с Гаурангой Махапрабху, dāsa постепенно открывал для себя науку о Боге.",
      community,
      "В 2014 году из исследования таттвы, Абсолютной Истины, родилась книга «Внутренний маркетинг». В ней dāsa утверждает: Шри Кришна, Верховная Личность Бога, — единственный, кто пребывает в сердце души и никогда её не оставляет.",
      ...rest,
    ].filter(Boolean).join("\n");
  }
  if (words.length) blocks = blocks.map((b) => { if (!b.text || b.kind === "extras" || b.text.length > 6000) return b; const t = clean(b.text); const w = words.find(([k]) => t.startsWith(k)); return w ? { ...b, text: w[1] } : b; });
  const yt = [...(extras.youtube ?? [])];
  const filmAfter = (text: string) => {
    for (let k = yt.length - 1; k >= 0; k--) if (yt[k].after !== "__roster__" && text.includes(yt[k].after)) { scenes.push({ t: "youtube", id: yt[k].id }); yt.splice(k, 1); }
  };
  const used = new Set<number>();   // снимок, который уже встал перед своим описанием
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i]; const next = blocks[i + 1]; const txt = clean(b.text); const mine = own(b.text);
    if ((b.kind === "heading" || b.kind === "para") && isPath(txt)) {
      const steps = txt.split("→").map((x) => x.trim()).filter(Boolean);
      const head = steps[0].split(/\s+/); steps[0] = head[head.length - 1];
      scenes.push({ t: "path", steps }); continue;
    }
    if (used.has(i)) continue;
    if (b.kind === "heading") {
      let l: string | null = null;
      if (next && ((next.kind === "heading" && clean(next.text).length > 90) || next.kind === "accent")) { l = own(next.text); i++; }
      scenes.push({ t: "chapter", title: extras.titles?.[txt] ?? mine, lead: l });
      if (/150\s+Личност/i.test(txt) && extras.roster?.length) {
        scenes.push({ t: "roster", groups: extras.roster });
        yt.filter((y) => y.after === "__roster__").forEach((y) => scenes.push({ t: "youtube", id: y.id }));
      }
      continue;
    }
    if (b.kind === "accent") { if (lead === null) lead = mine; else scenes.push({ t: "statement", text: mine }); continue; }
    if (b.kind === "image") {
      const imgs: string[] = []; const caps: (string | null)[] = []; let j = i;
      while (j < blocks.length && blocks[j].kind === "image") { if (blocks[j].image && blocks[j].image !== TWIN) { imgs.push(blocks[j].image as string); caps.push(own(blocks[j].text) || null); } j++; }
      i = j - 1;
      if (!hero && imgs.length) { hero = imgs.shift() as string; caps.shift(); const k = imgs.indexOf(HERO_TALL); if (k >= 0) { imgs.splice(k, 1); caps.splice(k, 1); } }
      // одна серия в базе — это бывшие две-три ленты исходной страницы: режем там, где они стояли
      let part: { images: string[]; caps: (string | null)[]; eyebrow: string | null } = { images: [], caps: [], eyebrow: null };
      const flush = (eyebrow: string | null) => {
        if (part.images.length > 1) scenes.push({ t: "rail", ...part });
        else if (part.images.length === 1) scenes.push({ t: "figure", src: part.images[0], cap: part.caps[0] ?? figCap });
        figCap = null; part = { images: [], caps: [], eyebrow };
      };
      imgs.forEach((src, k) => {
        if (src === extras.altar?.from) flush(extras.altar.eyebrow);
        part.images.push(src); part.caps.push(caps[k]);
        if (src === extras.statement?.after) {
          flush(null); scenes.push({ t: "statement", text: extras.statement.text });
          if (extras.statement.quote) scenes.push({ t: "quote", text: extras.statement.quote, sign: "dāsa", own: true });
        }
      });
      flush(null);
      continue;
    }
    if (b.kind === "para") {
      let j = i; const ps: string[] = [];
      while (j < blocks.length && blocks[j].kind === "para" && !isPath(clean(blocks[j].text))) { const c = clean(blocks[j].text); if (c) ps.push(...paras(c)); j++; }
      i = j - 1;
      // «На фотографии…» — сначала сама фотография, потом рассказ о ней
      if (/^На фотографии/.test(ps[0] ?? "")) {
        let k = j; while (k < blocks.length && isPath(clean(blocks[k].text))) k++;
        if (blocks[k]?.kind === "image" && blocks[k].image && blocks[k + 1]?.kind !== "image") {
          scenes.push({ t: "figure", src: blocks[k].image as string, cap: own(blocks[k].text) || null }); used.add(k);
        }
      }
      if (ps.length >= 8) {
        const title = ps[0].length <= 48 ? (ps.shift() as string) : null;
        const byline = ps[0] && ps[0].length <= 60 ? (ps.shift() as string) : null;
        if (blocks[j]?.kind === "image" && ps[ps.length - 1].length <= 120 && !/[.!?»]$/.test(ps[ps.length - 1])) figCap = own(ps.pop() as string);
        const src = ps.findIndex((x) => /^Оригинал статьи$/i.test(x));
        if (src >= 0) ps.splice(src, 1);
        scenes.push({ t: "essay", title, byline, paras: ps, link: src >= 0 ? extras.essay_link ?? null : null });
      } else if (ps.length) scenes.push({ t: "text", paras: ps.map(own) });
      continue;
    }
    if (b.kind === "quote") {
      const signed = next && next.kind === "sign";
      const ym = !signed ? txt.match(/^В (?:том же )?((?:19|20)\d\d) году,?\s+([\s\S]+)$/) : null;
      if (ym) scenes.push({ t: "mile", year: ym[1], text: own(ym[2].slice(0, 1).toLocaleUpperCase("ru") + ym[2].slice(1)) });
      else if (!signed && txt.length > 280) scenes.push({ t: "text", paras: paras(mine) });
      else {
        const exact = signed ? Object.entries(extras.scripture ?? {}).find(([k]) => txt.includes(k))?.[1] : undefined;
        scenes.push({ t: "quote", text: exact ?? (signed ? quoted(txt) : mine), sign: signed ? own(next.text) : null });
      }
      filmAfter(txt);
      if (signed) i++;
      continue;
    }
    if (b.kind === "chronicle") {
      try { const c = JSON.parse(b.text || "[]") as Guest[]; if (c.length) scenes.push({ t: "chronicle", months: c }); } catch { /* блок не разобран — сцены нет */ }
      continue;
    }
    if (b.kind === "instagram") {
      try { const f = JSON.parse(b.text || "[]") as Guest[]; if (f.length) scenes.push({ t: "instagram", feed: f.map((x) => ({ ...x, who: "" })) }); } catch { /* блок не разобран — сцены нет */ }
      continue;
    }
    if (b.kind === "guests") {
      try { const g = JSON.parse(b.text || "[]") as Guest[]; if (g.length) { scenes.push({ t: "guests", guests: g }); stat = g.length; } } catch { /* блок не разобран — сцены нет */ }
    }
  }
  if (extras.trade) for (const x of scenes) if (x.t === "rail") x.images = x.images.map((y) => extras.trade![y] ?? y);
  const old = scenes.slice();   // сцены базы по порядку — по нему старые снимки находят новое место
  for (const x of extras.scenes ?? []) {
    // Уточнённая владельцем русская редакция для прежнего снимка API.
    if (x.scene.t === "saying" && x.scene.text === "В истории было много великих учителей, и каждый дал нам своё наставление. А тому, что делают Шрила Прабхупада и его последователи, учится весь мир.") {
      x.scene = { ...x.scene, text: "В истории было много великих учителей, и каждый из них нас чему-то учил. Но тому, что делают Шрила Прабхупада и его последователи, учится весь мир." };
    }
    const a = x.before ?? x.after; if (!a) continue;
    const at = scenes.findIndex((s) => s.t === a.t && (!a.has || JSON.stringify(s).includes(a.has)));
    // места не нашлось (текст в базе поправили) — сцена встаёт перед гостями, а не пропадает
    const g = scenes.findIndex((s) => s.t === "guests");
    scenes.splice(a.t === "end" ? scenes.length : at >= 0 ? at + (x.before ? 0 : 1) : g >= 0 ? g : scenes.length, 0, x.scene);
  }
  for (const x of extras.proofs ?? []) {
    const s = scenes.find((y) => y.t === x.at.t && !y.proofs && (!x.at.has || JSON.stringify(y).includes(x.at.has)));
    if (s) s.proofs = x.items;
  }
  // у каждой ленты своя раскладка: по порядку на странице, без повторов подряд
  let g = 0; for (const s of scenes) if (s.t === "rail" && !s.look) s.look = LOOK_ORDER[g++ % LOOK_ORDER.length];
  const find = (a: Anchor) => scenes.findIndex((s) => s.t === a.t && (!a.has || JSON.stringify(s).includes(a.has)));
  for (const m of extras.moves ?? []) {
    const s = old.filter((y) => y.t === m.t)[m.n]; const from = s ? scenes.indexOf(s) : -1; if (from < 0 || find(m.before) < 0) continue;
    scenes.splice(from, 1); scenes.splice(find(m.before), 0, s);
  }
  for (const x of extras.skip ?? []) { const k = scenes.findIndex((s) => s.t === "quote" && s.text.includes(x)); if (k >= 0) scenes.splice(k, 1); }
  // снимок, который стоит в галерее, в хронике не повторяется
  const shown = new Set((extras.scenes ?? []).flatMap((x) => (x.scene.t === "rail" ? x.scene.images : []))); if (extras.hero_tall) shown.add(extras.hero_tall);
  const told = new Set((extras.scenes ?? []).flatMap((x) => (x.scene.t === "aside" ? x.scene.photos.map((q) => q.src) : x.scene.t === "heard" ? [x.scene, ...x.scene.rows].flatMap((q) => q.photo?.src ?? []) : [])));   // снимок, который стоит рядом со словами, в лентах не повторяется
  for (const s of scenes) if (s.t === "rail" && s.images.length > 3) { const keep = s.images.map((x) => !told.has(x)); s.images = s.images.filter((_, i) => keep[i]); s.caps = s.caps.filter((_, i) => keep[i]); } else if (s.t === "chronicle") s.months = s.months.map((m) => ({ ...m, items: m.items.filter((x) => !shown.has(x.src)) })).filter((m) => m.items.length);
  if (hero && extras.hero_tall) scenes.push({ t: "figure", src: hero, cap: "Махабхава Дхама" });   // широкий снимок всей Дхамы стоит дальше, в свою величину: на весь экран Мака его точек не хватает
  const laid = extras.plot ? follow(scenes, extras.plot, page) : { scenes, book: [] as number[][] };
  return { ...laid, hero, lead, guests: stat, visits: scenes.flatMap((s) => (s.t === "guests" ? s.guests : [])), extras };
}

/** Главы частей стоят списком в menu/menu.ts. Здесь каждая находит на странице свой блок: сцена несёт имя главы сама, перед остальными встаёт пустая
 *  метка. Возвращает номера найденных глав по порядку страницы: пропуск или перестановку ловит tools/dhama/two_langs.cjs. */
function chapterize(made: Scene[], k: number): number[] {
  const found: number[] = [];
  made.forEach((s) => CHAPTERS[k].forEach((c, i) => {
    if (found.includes(i) || s.t !== c.t || (c.fx && (s as { fx?: string }).fx !== c.fx) || (c.has && !JSON.stringify(s).includes(c.has))) return; found.push(i);
    if (s.t === "vision" || s.t === "tide" || s.t === "tale" || s.t === "travels") s.chapter = c.name[1]; else if (!OWN_NAME.has(s.t)) s.mark = c.name[1];
  }));
  return found;
}
/** Сцены, которые на страницах частей стоят на светлом; остальные держат свет сами и остаются на чёрном. */
const LIGHT = new Set<Scene["t"]>(["chapter", "statement", "quote", "text", "mile", "figure", "tale", "aside", "heard", "forms", "aims", "reason", "verses", "nums", "roster", "guests", "road", "essay", "twoways", "dates", "books", "dance", "world", "voices", "signs", "full", "rail", "saying"]);
const DARK_LOOKS = new Set<LookName>(["cinema", "showcase", "depth", "rivers", "walk"]);
/** Краска, на которой кончается блок: следующий светлый раздел берёт другую. */
const SHADE: Partial<Record<As, string>> = { bento: "ab-grey", trio: "ab-grey", shelf: "ab-grey", lineup: "ab-grey", tile: "ab-grey", tiles: "ab-white", intro: "ab-white", banner: "ab-white" };
/** Блоки, которые называют свою главу сами. */
const OWN_NAME = new Set(["chrono", "chapter", "path", "wave", "road", "guests"]);
/** Блоки — по пути читателя. Каждый берётся один раз; блок, которому место не назначено, не пропадает: он встаёт на «*».
 *  Семь частей целиком стоят на своих страницах, главная берёт из каждой самое сильное (brief) и входит в неё (enter): слово владельца 29.12.2026 «Да, сделай так». */
function follow(scenes: Scene[], plot: Plot, page: Page): { scenes: Scene[]; book: number[][] } {
  const left = new Set(scenes), made: Scene[][] = []; let rest: [number, number] | null = null;
  const fits = (x: Scene, q: Pick) => x.t === q.t && (!q.has || q.has.split("|").some((h) => JSON.stringify(x).includes(h)));
  const take = (q: Pick) => { const s = [...left].find((x) => fits(x, q)); if (s) left.delete(s); return s; };
  for (const q of plot.drop ?? []) take(q);
  const near = plot.beside; const aside = (near?.parts ?? []).flatMap((p, k): Scene[] => [{ t: "bridge", n: k + 1, title: p.ch, say: "" }, ...p.of.map(take).filter((x): x is Scene => !!x)]);
  const tail = (plot.after ?? []).map((t) => take({ t })).filter((x): x is Scene => !!x);
  plot.parts.forEach((p, k) => {
    const out: Scene[] = []; made.push(out);
    for (const q of p.of) {
      if (q === "*") { rest = [k, out.length]; continue; }
      if ("verses" in q) {
        const items = q.verses.map(take).flatMap((s) => (s?.t === "quote" ? [{ text: s.text, sign: s.sign ?? "" }] : [])); if (items.length) out.push({ t: "verses", items }); continue;
      }
      if ("of" in q) {   // соседние ленты об одном — одна галерея
        const all = q.of.map(take).filter((s): s is Extract<Scene, { t: "rail" }> => s?.t === "rail");
        if (all.length) out.push({ t: "rail", as: q.as, look: q.look, eyebrow: all[0].eyebrow, images: all.flatMap((s) => s.images), caps: all.flatMap((s) => s.caps), proofs: all.flatMap((s) => s.proofs ?? []).slice(0) }); continue;
      }
      if (q.t === "nums") { out.push({ t: "nums", as: q.as }); continue; }
      const s = take(q); if (s) out.push({ ...s, ...(s.t === "rail" && q.look ? { look: q.look } : {}), ...(q.as ? { as: q.as } : {}) } as Scene);
    }
  });
  const [rk, ri] = rest ?? [made.length - 1, made[made.length - 1].length]; made[rk].splice(ri, 0, ...left);
  if (near) { const q = near.link.after; for (const out of made) { const k = out.findIndex((x) => fits(x, q)); if (k >= 0) { out.splice(k + 1, 0, { t: "more", text: near.link.text }); break; } } }
  for (const out of made) { const k = out.findIndex((x) => x.t === "tide"); if (k >= 0) out.splice(k + 1, 0, { t: "chrono" }); }   // под океаном — хронология: кто когда жил и у кого учился (chrono/)
  const book = made.map(chapterize);
  if (page === "movement") return { scenes: aside, book }; if (page === LEVELS) return { scenes: made.flat().filter((x) => x.t === "path"), book };
  const own1 = DHAMA_PARTS.findIndex((x) => x.slug === page); const bridge = (k: number, say: string): Scene => { const p = plot.parts[k]; return { t: "bridge", n: k + 1, title: p.ch, say, fx: p.fx, more: p.more }; };
  if (own1 >= 0) return { scenes: [bridge(own1, ""), ...made[own1]], book };   // строка о части стоит вверху её страницы
  /* блок главной: сцена части, какой она стоит на её странице, в виде и в мере, записанных рядом с ней */
  const pick = (from: Scene[], q: Brief): Scene[] => {
    const s = from.find((x) => fits(x, q)); if (!s) return []; const { proofs, ...bare } = s; const x = { ...(q.bare || !proofs ? bare : s), as: q.as } as Scene;
    if (x.t === "vision" && q.first) return [{ ...x, parts: x.parts.slice(0, q.first), of: x.parts.length }]; return [x];
  };
  const beyond = (): Scene[] => (near ? [{ t: "beyond", title: near.title, say: near.say, cards: near.parts.flatMap((p) => p.card ?? []) }] : []);
  /* Главная о самой Махабхава Дхаме (слово владельца 02.01.2027): блоки идут своим порядком, каждый берётся из любой части. Пока в базе прежние
     данные без plot.home, главная собирается по-старому, ниже. Блок, которого этот код не знает или не нашёл, пропускается. */
  if (Array.isArray(plot.home)) {
    const out: Scene[] = [];
    for (const q of plot.home) {
      if (!q || typeof q !== "object") continue;
      const ch = q.id ? HOME_CHAPTERS.findIndex((x) => x.id === q.id) : -1, was = out.length;
      if ("link" in q) {
        const k = DHAMA_PARTS.findIndex((x) => x.slug === q.link), n = k >= 0 && q.at ? CHAPTERS[k].findIndex((c) => c.t === q.at) : -1;
        if (k >= 0 || sitePage(q.link)) out.push({ t: "enter", slug: q.link, text: q.text ?? "", ...(n >= 0 ? { hash: String(n + 1) } : {}) });
      } else if (q.t === "sections") { if (Array.isArray(q.cards)) out.push({ t: "sections", cards: q.cards.filter((c) => c && SECTIONS.some((x) => x.id === c.to)) }); }
      else if (q.t === "beyond") out.push(...beyond());
      else if (q.t === "persons") out.push({ t: "persons" });
      else if (q.t === "mile" && q.as === "years") { const k = DHAMA_PARTS.findIndex((x) => x.id === q.part), items = (made[k] ?? []).flatMap((x) => (x.t === "mile" ? [{ year: x.year, text: x.text }] : [])); if (items.length) out.push({ t: "miles", items }); }   // все вехи части одним блоком
      else if (q.part === "after") out.push(...pick(tail, q));
      else { const k = DHAMA_PARTS.findIndex((x) => x.id === q.part); if (k >= 0) out.push(...(q.t === "bridge" ? [{ ...bridge(k, q.say ?? plot.parts[k].say), ...(q.more ? { more: [...q.more, ...(plot.parts[k].more ?? [])] } : {}), n: 0, as: q.as } as Scene] : pick(made[k], q))); }
      if (ch >= 0 && out.length > was) out.splice(was, 0, { t: "bridge", n: ch + 1, title: "", say: "", id: HOME_CHAPTERS[ch].id });
    }
    return { scenes: out, book };
  }
  const out = plot.parts.flatMap((p, k): Scene[] => [{ ...bridge(k, p.say), as: p.as }, ...p.brief.flatMap((q) => pick(made[k], q)), { t: "enter", slug: DHAMA_PARTS[k].slug, text: p.enter }]);
  return { scenes: [...out, ...tail, ...beyond()], book };
}

function Chevron({ dir }: { dir: "left" | "right" | "down" }) {
  const d = dir === "left" ? "M14.5 5.5L8 12l6.5 6.5" : dir === "right" ? "M9.5 5.5L16 12l-6.5 6.5" : "M5.5 9.5L12 16l6.5-6.5";
  return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

/** Голос писаний без переносов внутри слова: на узком экране «возлюблен-ными» рвало строку. */
const VERSE = { ...SCRIPTURE_VOICE, hyphens: "manual" as const, WebkitHyphens: "manual" as const };
const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;

/** Текст, проявляющийся слово за словом вслед за прокруткой. */
function Words({ text }: { text: string }) {
  const parts = paras(text).flatMap((p) => { const [head, rest] = thought(p); return [head && ["mds-head", head], rest && ["mds-rest", rest]].filter(Boolean) as string[][]; }), blocks = parts.map((p) => typo(p[1]).split(/ +/));   // только обычный пробел: неразрывный держит предлог при слове
  const n = blocks.reduce((a, w) => a + w.length, 0); let i = 0;
  return <div className="mds-words" data-p style={vars({ "--n": n })}>{blocks.map((w, b) => <p key={b} className={parts[b][0]}>{w.map((x) => { const k = i++; return <span key={k} style={vars({ "--i": k })}>{say(x)}{" "}</span>; })}</p>)}</div>;
}

const INSTAGRAM = "https://www.instagram.com/";

/** Короткая мысль проявляется по словам, длинная — спокойными абзацами. */
function Lead({ text }: { text: string }) {
  if (text.length <= 420) return <Words text={text} />;
  return <>{paras(text).map((p, i) => <p key={i} className="mds-lead mds-reveal">{say(typo(p))}</p>)}</>;
}

/** Фильм: обложка и кнопка; плеер подгружается только по нажатию. */
const COVERS = ["maxresdefault", "hq720", "sddefault", "hqdefault"] as const;
function Film({ id }: { id: string }) {
  const [on, setOn] = useState(false);
  const [step, setStep] = useState(0);   // не у каждого видео есть обложка 1280 точек: берётся следующая по величине
  const next = () => setStep((k) => Math.min(k + 1, COVERS.length - 1));
  return (
    <div className="mds-film mds-reveal">
      {on
        ? <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&modestbranding=1`} title={t("Видео")} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        : <button type="button" aria-label={t("Смотреть видео")} onClick={() => setOn(true)}>
            <img src={`https://i.ytimg.com/vi/${id}/${COVERS[step]}.jpg`} alt="" loading="lazy" decoding="async"
              onLoad={(e) => { if (e.currentTarget.naturalWidth <= 120) next(); }} onError={next} />
            <PlayMark />
          </button>}
    </div>
  );
}

const PlayMark = () => <span className="mds-film-play"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden><path d="M8 5v14l11-7z" fill="currentColor" /></svg></span>;

/** Предсказание в три ступени: стих, пока огни загораются; когда они обошли всю Землю, его исполнение (слово владельца 28.12.2026);
 *  за ним титул и его значение (слово владельца 29.12.2026: «Ачарья Широмани»). */
function Prophecy({ s }: { s: Extract<Scene, { t: "prophecy" }> }) {
  return (
    <>
      <Pin len={4.2} steps={3} className="mds-earth">
        <GlobeCanvas />
        <small>{typo("Огни: города с храмами и центрами ИСККОН")}</small>
        <figure className="mds-steps">
          <div {...at(0)}>
            <p lang={LETTERS[tongue()]} style={VERSE}>{s.translit.split("\n").map((x, k) => <span key={k}>{x}</span>)}</p>
            <blockquote style={VERSE}>{typo(quoted(s.verse))}</blockquote>
            <Sign text={s.source} />
          </div>
          <div {...at(1)}><h2>{typo(own(s.say))}</h2><p>{typo(own(s.more))}</p></div>
          <div {...at(2)}><h2>{typo(own(s.crown))}</h2><p>{typo(own(s.means))}</p></div>
        </figure>
      </Pin>
      <section className="mds-scene"><div className="mds-col" style={{ maxWidth: "var(--column)" }}>
        <Words text={own(s.close)} />
        <div className="mds-by mds-reveal">{say(s.sign)}</div>
      </div></section>
    </>
  );
}

/** Ролик с рассказом: на телефоне друг под другом, на широком экране рядом. */
function Clip({ s }: { s: Extract<Scene, { t: "clip" }> }) {
  const [open, setOpen] = useState(false);
  const title = typo(own(s.title));
  return (
    <div className="mds-clip">
      <button type="button" className="mds-clip-pic mds-reveal" aria-label={`${t("Смотреть видео")}: ${title}`} onClick={() => setOpen(true)} style={vars({ "--ar": ratioOf(s.poster, 9 / 16) })}>
        <Pic src={s.poster} sizes="(min-width: 760px) 420px, 100vw" /><Loop src={s.src} /><PlayMark />
      </button>
      <div className="mds-clip-say mds-reveal" style={vars({ "--d": "120ms" })}>
        {s.eyebrow && <div className="mds-eyebrow">{s.eyebrow}</div>}
        <h3>{title}</h3>
        {s.paras.map((p, k) => <p key={k} className="mds-text">{say(typo(own(p)))}</p>)}
        <div className="mds-by">{say(s.sign)}</div>
      </div>
      {open && <FilmViewer frames={[{ kind: "video", src: s.src, poster: s.poster, title, sub: s.eyebrow }]} start={0} onClose={() => setOpen(false)} />}
    </div>
  );
}

/** Даршаны Дхамы по местам: место, время и строка из поста того дня. */
function Road({ s }: { s: Extract<Scene, { t: "road" }> }) {
  const [open, setOpen] = useState<number | null>(null);
  const frames: Frame[] = s.stops.map((x) => ({ kind: x.kind, src: x.src, poster: x.poster, title: `${x.place}, ${english() ? x.when : x.when.toLocaleLowerCase("ru")}`, sub: typo(own(x.text)) }));
  return (
    <div className="mds-guests">
      <h2 className="mds-headline mds-reveal">{say(typo(s.title))}</h2>
      <ul className="mds-road">{s.stops.map((x, k) => (
        <li key={k} className="mds-reveal" style={vars({ "--d": `${k * 120}ms`, "--ar": ratioOf(x.poster ?? x.src, 9 / 16) })}>
          <button type="button" aria-label={`${x.kind === "video" ? phrase("Watch", "Смотреть") : phrase("Open photo", "Открыть фото")}: ${x.place}, ${x.when}`} onClick={() => setOpen(k)} style={vars({ "--ar": ratioOf(x.poster ?? x.src, 9 / 16) })}>
            <Pic src={x.poster ?? x.src} sizes="(min-width: 760px) 33vw, 100vw" />
            {x.kind === "video" && <Loop src={x.src} />}
            {x.kind === "video" && <span className="mds-tile-time"><PlayGlyph />{clock(x.dur)}</span>}
          </button>
          <h3>{x.place}</h3>
          <div className="mds-road-when">{x.when}</div>
          <p>{typo(own(x.text))}</p>
        </li>
      ))}</ul>
      {open !== null && <FilmViewer frames={frames} start={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** Начало части: одни слова, у всех частей одинаково. Без номера, имени части и нити (слово владельца 29.12.2026: «Почему это стало вдруг
 *  5 пунктом? Проследи логику нумерации»). Порядок держат семь знаков и меню. */
const Bridge = ({ n, title, say: text }: { n: number; title: string; say: string }) => { const at = text.search(/[.!?] /) + 1, head = at ? text.slice(0, at) : text, rest = at ? text.slice(at + 1) : ""; return (
  <section className="mds-scene mds-bare" data-ch={typo(title)} data-part={n} aria-label={typo(title)}><div className="mds-col" style={{ maxWidth: "var(--column)" }}><div className="mds-reveal"><h2 className="mds-head">{say(typo(own(head)))}</h2>{rest && <p className="mds-rest">{say(typo(own(rest)))}</p>}</div></div></section>
); };

/** Состав алтаря: личности по группам; у кого есть карточка — открывается по нажатию.
 *  Полторы сотни имён подряд — это семь экранов телефона: группа раскрывается по желанию. */
const ROSTER_HEAD = 12;
/** Имена на этой странице пока стоят простым текстом: «Пока не делай ссылки» (владелец, 28.12.2026). Код и данные карточек целы;
 *  true вернёт и ссылки, и стрелки. */
const NAMES_OPEN: boolean = false;
/** «Блок про приложение пока убери» (владелец, 28.12.2026): блок цел и вернётся с true. */
const APP_BLOCK: boolean = false;
function RosterList({ g, onOpen }: { g: RosterGroup; onOpen?: (id: string) => void }) {
  const [all, setAll] = useState(g.items.length <= ROSTER_HEAD + 3);
  const list = all ? g.items : g.items.slice(0, ROSTER_HEAD);
  return (
    <div className="mds-roster-group mds-reveal">
      <div className="mds-roster-head"><h3 className="mds-eyebrow">{typo(clean(g.title))}</h3><span className="mds-roster-n">{g.items.length}</span></div>
      <ul>
        {list.map((it, k) => (
          <li key={k}>{NAMES_OPEN && it.id && onOpen
            ? <button type="button" onClick={() => onOpen(it.id as string)}>{typo(it.name)}<Chevron dir="right" /></button>
            : <span>{typo(it.name)}</span>}</li>
        ))}
      </ul>
      {!all && <button type="button" className="mds-more mds-more-quiet" onClick={() => setAll(true)}>{phrase("Show all {0}", "Показать все {0}", g.items.length)}</button>}
    </div>
  );
}
/** Главы в меню: те же заголовки, только длинные укорочены до сути. */
const CHAPTER: Record<string, string> = { "Спутники Гауранги Махапрабху вновь проявляются в этом мире": "Спутники Гауранги Махапрабху", "История проявления Махабхава Дхамы": "История проявления", "С 2017 года проявлено более 150 Личностей": "Личности Махабхава Дхамы" };
const chapterOf = (title: string): string => { if (!english()) return CHAPTER[title] ?? title; const x = Object.keys(CHAPTER).find((k) => t(k) === title); return x ? t(CHAPTER[x]) : title; };
/** Только те, кто уже в Махабхава Дхаме: остальные отметки владельца — его личная часть и на сайт не попадают (28.12.2026). */
function Roster({ groups, onOpen }: { groups: RosterGroup[]; onOpen?: (id: string) => void }) {
  return <div className="mds-roster"><section className="mds-roster-part" aria-label={t("В Махабхава Дхаме")}>
    <div className="mds-roster-status mds-reveal"><h3>{typo("В Махабхава Дхаме")}</h3><b className="mds-gold">{groups.reduce((n, g) => n + g.items.length, 0)}</b></div>
    {groups.map((g, gi) => <RosterList key={gi} g={g} onOpen={onOpen} />)}
  </section></div>;
}

/** Источник: книга — крупно, место в ней — золотом, чей перевод или комментарий — тихой строкой.
 *  Слово оригинала и его значение — не источник: у них своя плашка между цитатой и ссылкой. */
function Sign({ text, gloss }: { text: string; gloss?: Proof["gloss"] }) {
  /* английская ссылка в словаре уже разобрана: «кто или книга|место|~примечание», источники разделены двойной чертой */
  if (english()) return <figcaption className="mds-src">{t(text).split("||").map((x, i) => { const q = x.split("|"), by = q.filter((y) => y[0] === "~"), [first, ...rest] = q.filter((y) => y[0] !== "~"); return <span key={i}><cite>{say(typo(first))}</cite>{rest.length > 0 && <i>{typo(rest.reduce((a, y) => a + (/^\d+(?!\d| ?\p{L})/u.test(y) ? "\u00a0" : ", ") + y))}</i>}{by.map((y, k) => <small key={k}>{typo(y.slice(1))}</small>)}</span>; })}</figcaption>;
  return (
    <>
      {gloss && <dl className="mds-gloss"><dt lang={LETTERS[tongue()]}>{typo(gloss.term)}</dt><dd>{typo(gloss.mean)}</dd></dl>}
      <figcaption className="mds-src">{text.replace(/ · (?=«)/g, ", ").split(/\s+·\s+/).map((x, i) => {
        if (/^(?:перевод|наш перевод|комментарий|объяснение)/i.test(x)) return <small key={i}>{typo(x.slice(0, 1).toLocaleUpperCase("ru") + x.slice(1))}</small>;
        const [y, by] = x.split(/,? (?=(?:комментарий|объяснение) )/); const m = y.match(/^(«[^»]+»|[^,«]+?)(?:,? (?=«)|, )([\s\S]+)$/);
        const place = m && m[2].split(", ").map((q) => (/^(?:1[4-9]|20)\d\d$/.test(q) ? [`${q} год`] : /^\d+$/.test(q) ? [`стих ${q}`] : /^\d+\.\d+\.\d+/.test(q) ? q.split(".").map((n, k) => (k === 2 ? (/[–,-]/.test(n) ? "стихи " : "стих ") : ["песнь ", "глава "][k]) + n) : [q])).flat();
        const book = place && place.length > 1 && (/^«/.test(place[0]) || place.join("").length > 40) ? place.shift() : null;   // книга — своей строкой, место в ней — следующей
        return <span key={i}><cite>{say(typo(m ? m[1] : y))}</cite>{book && <i>{typo(book)}</i>}{place && <i>{place.map((q, k) => <span key={k}>{typo(q)}</span>)}</i>}{by && <small>{typo(by.slice(0, 1).toLocaleUpperCase("ru") + by.slice(1))}</small>}</span>;
      })}</figcaption>
    </>
  );
}

/** Цитата целиком, а слова, ради которых она стоит, — светлее остальных. */
function Lit({ text, hot }: { text: string; hot?: string }) {
  const i = hot ? text.indexOf(hot) : -1;
  if (!hot || i < 0) return <>{text}</>;
  return <span className="mds-dim">{text.slice(0, i)}<em>{hot}</em>{text.slice(i + hot.length)}</span>;
}

/** Длинная цитата в ряду карточек телефона: предложения вокруг главных слов, а целиком — по нажатию. Иначе одна карточка в три экрана
 *  держит пустоту под соседними: «Конченные пустые места» (владелец, 28.12.2026). */
const LONG = 190;
function brief(text: string, hot?: string): string {
  if (text.length <= LONG + 50) return text; const bits = text.match(/[^.!?…]+(?:[.!?…]+[»“”’)\]⁠]*\s*|$)/g) ?? [text]; if (bits.join("") !== text || bits.length < 2) return text;
  let a = 0, z = 0; if (hot) { const at = text.indexOf(hot); let sum = 0; for (let i = 0; i < bits.length; i++) { if (sum <= at) a = i; if (sum < at + hot.length) z = i; sum += bits[i].length; } }
  const size = () => bits.slice(a, z + 1).join("").length; for (let go = true; go;) { go = false; if (z < bits.length - 1 && size() + bits[z + 1].length <= LONG) { z++; go = true; } else if (a > 0 && size() + bits[a - 1].length <= LONG) { a--; go = true; } }
  if (size() > text.length - 50) return text; const open = /^[«“]/.test(text) ? text[0] : "", shut = /[»”]\.?$/.exec(text)?.[0] ?? "";
  return (a ? open + "…" : "") + bits.slice(a, z + 1).join("").trim() + (z < bits.length - 1 ? " …" + shut : "");
}
function CardQuote({ x, row }: { x: Proof; row: boolean }) {
  const small = useColumns() < 3, [open, setOpen] = useState(false); const all = typo(x.text), hot = hotIn(all, x.key), short = row && small && !open ? brief(all, hot) : all;
  return <><blockquote className={short.length < 90 ? "short" : short.length > 230 ? "long" : undefined} style={VERSE}><Lit text={short} hot={hot} /></blockquote>{short !== all && <button type="button" className="mds-card-more" onClick={() => setOpen(true)}>{t("Читать полностью")}</button>}</>;
}

/** Опора под словами даса: одна цитата или несколько рядом, каждая со своей ссылкой. */
function Proofs({ items, center, narrow, free, icons }: { items: Proof[]; center: boolean; narrow: boolean; free?: boolean; icons?: Icon[] }) {
  // рядом — только короткие; длинный стих, или короткий без пары, занимает всю ширину
  const cap = narrow ? 120 : 150, few = items.filter((x) => x.text.length <= cap); const cols = few.length < 2 ? 1 : few.length === 3 && few.every((x) => x.text.length <= 95) ? 3 : 2;
  /* ряд телефона высотой с карточки, которые сейчас видны: длинная соседка за краем не держит под короткой пустоту */
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current; if (!el || items.length < 2 || typeof ResizeObserver === "undefined") return; const cards = [...el.children] as HTMLElement[];
    const fit = () => { if (getComputedStyle(el).display !== "flex") { el.style.height = ""; return; } const b = el.getBoundingClientRect(); const high = Math.max(...cards.filter((c) => { const r = c.getBoundingClientRect(); return r.left < b.right - 6 && r.right > b.left + 6; }).map((c) => c.offsetHeight), 0); if (high) el.style.height = `${high}px`; };
    const ro = new ResizeObserver(fit); ro.observe(el); cards.forEach((c) => ro.observe(c)); el.addEventListener("scroll", fit, { passive: true }); fit(); return () => { ro.disconnect(); el.removeEventListener("scroll", fit); };
  }, [items]);
  const row = cols === 1 ? [] : cols === 2 && few.length % 2 ? few.slice(0, -1) : few; const list = [...row, ...items.filter((x) => !row.includes(x))];
  return (
    <section className="mds-scene mds-proofs">
      <div className={"mds-col" + (narrow ? " near" : "")} style={{ maxWidth: "var(--column)" }}>
        <div ref={box} className={`mds-proof-grid${items.length > 1 ? " many" : center ? " one" : ""}${free ? " free" : ""}`} style={vars({ "--cols": cols })}>{list.map((x, k) => (
          <figure key={k} className={"mds-reveal" + (items.length > 1 && !row.includes(x) ? " full" : "") + (icons?.some((y) => x.text.includes(y.has)) ? " with" : "")} style={vars({ "--d": `${(k % 2) * 120}ms` })}>
            {iconOf(x.text, icons)}
            <CardQuote x={x} row={items.length > 1} />
            <Sign text={x.sign} gloss={x.gloss} />
          </figure>
        ))}</div>
      </div>
    </section>
  );
}

function Essay({ title, byline, text, link }: { title: string | null; byline: string | null; text: string[]; link: string | null }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="mds-essay mds-reveal">
      {byline && <div className="mds-eyebrow">{byline}</div>}
      {title && <h3>{title}</h3>}
      <div style={{ marginTop: "1.4em" }}>{(open ? text : text.slice(0, 2)).map((p, i) => <p key={i} className="mds-text">{typo(p)}</p>)}</div>
      <div className="mds-essay-foot">
        {text.length > 2 && <button type="button" className="mds-more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? t("Свернуть") : t("Читать полностью")}</button>}
        {link && <a className="mds-link" href={link} target="_blank" rel="noopener noreferrer">{t("Оригинал статьи")}<Chevron dir="right" /></a>}
      </div>
    </article>
  );
}

/** Первый кадр: телефону — вертикальный снимок алтаря целиком, широкому экрану — широкий. */
/** Карточки разделов: имя и строка раздела стоят в pages.ts, здесь к ним только снимок или обложки книг. Раздел без снимка несёт свою строку крупно, как карточка со словом. */
const doors = (cards: Door[]): Card[] => cards.flatMap((c): Card[] => {
  const x = SECTIONS.find((y) => y.id === c.to), p = DHAMA_PARTS.find((y) => y.id === c.to); if (!x) return [];
  const l = tongue(), name = word(l, x.name), line = word(l, p ? p.say : x.title); return [{ id: x.id, name, to: x.slug, away: !x.spa, ...(c.photo ? { text: line, photo: c.photo } : Array.isArray(c.books) && c.books.length ? { text: line, books: c.books } : { quote: line }) }];
});
const HERO_TALL = "/media/site/725dd5451b3c0f1d2cda.jpeg";
/** Один и тот же снимок лежит в базе дважды под разными именами файлов: на странице он стоит один раз. */
const TWIN = "/media/site/1db683a9399f618d6622.jpg";
const Hero = ({ wide, tall, side }: { wide: string; tall: string; side: boolean }) => (
  <picture className={side ? "mds-hero-side" : undefined}>
    <source media="(max-aspect-ratio: 4/5)" srcSet={sharp(tall)} />
    <img className="mds-hero-img" sizes={side && heroSet(wide) ? HERO_SIZES : undefined} srcSet={side ? heroSet(wide) : undefined} src={side ? wide : sharp(wide)} alt="" fetchPriority="high" decoding="async" onError={liteFallback(wide)} />
  </picture>
);

/** У каждой страницы презентации свой ход, свои сцены и своя прокрутка: сменилась страница — собирается новая. */
export const MahabhavaShow = (x: Parameters<typeof Show>[0]) => <Show key={usePage()} {...x} />;
function Show({ name, blocks, onBack, cover, onOpen }: { name: string; blocks: Block[]; onBack: () => void; cover?: boolean; onOpen?: (id: string) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const lang = useLang(), page = pageNow(); const { scenes, hero, lead, visits, extras } = useMemo(() => tr(inRussian(() => build(blocks, page))), [blocks, lang, page]); const near = page === "movement" ? extras.plot?.beside : undefined, part = DHAMA_PARTS.findIndex((x) => x.slug === page) + 1, levels = page === LEVELS, sub = !!near || levels || part > 0;
  /* язык меняется на том же месте страницы: запоминаем сцену под глазами и долю её высоты, после смены слов возвращаемся туда же */
  const seat = useRef<{ i: number; f: number; by: string; d: number } | null>(null); const mark = (n: Element) => n.getAttribute("data-part") ?? n.querySelector("img")?.getAttribute("src") ?? "";   // на двух языках блоков бывает поровну не всегда: место узнаём по снимку или по номеру части
  const swap = (to: Lang) => {
    const el = root.current, all = [...(el?.querySelector(".mds-main")?.children ?? [])]; const i = all.findIndex((n) => n.getBoundingClientRect().bottom > 80);
    if (el && el.scrollTop > el.clientHeight * 0.6 && i >= 0) { const r = all[i].getBoundingClientRect(); let d = 0; while (d < i && !mark(all[i - d])) d++; seat.current = { i, f: (80 - r.top) / Math.max(1, r.height), by: mark(all[i - d]), d }; } else seat.current = null;
    setLang(to);
  };
  useLayoutEffect(() => {
    document.documentElement.lang = lang === "wait" ? "" : LANGS[lang].tag; const el = root.current, at = seat.current; if (!el || !at || lang === "wait") return; seat.current = null;
    const land = () => { const all = [...(el.querySelector(".mds-main")?.children ?? [])], k = at.by ? all.findIndex((x) => mark(x) === at.by) : -1; const n = k < 0 ? all[at.i] : all[k + at.d]; if (!n) return; const r = n.getBoundingClientRect(); el.scrollTop += r.top + r.height * at.f - 80; };
    let free = false; const stop = () => { free = true; }; el.addEventListener("wheel", stop, { once: true, passive: true }); el.addEventListener("touchstart", stop, { once: true, passive: true });
    land(); requestAnimationFrame(land); const late = [120, 300, 600, 1000, 1600].map((ms) => setTimeout(() => { if (!free) land(); }, ms)); return () => { late.forEach(clearTimeout); el.removeEventListener("wheel", stop); el.removeEventListener("touchstart", stop); };
  }, [lang]);
  useEffect(() => () => { document.documentElement.lang = "ru"; }, []);
  useLayoutEffect(() => (lang === "wait" || !root.current ? undefined : unveil(root.current)), [lang === "wait"]);   // первый экран из самой страницы уходит, когда живой готов

  // На touch — до первого видимого кадра: первый свайп не теряется.
  useSceneMountEffect(() => {
    const flora = window.setTimeout(warmFlora, 900);   // листва приходит заранее, но не раньше первого экрана
    const el = root.current; if (!el) return;
    // На телефоне видимый контент не зависит от очереди декодирования и виртуализации.
    // Нативная прокрутка должна вести рисунок и слова непосредственно за пальцем.
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const touch = coarse || el.clientWidth < 735;
    const mayFreeze = () => !coarse && el.clientWidth >= 735 && "contentVisibility" in document.documentElement.style;
    let hush = 0; const still = (ms = 420) => performance.now() - hush > ms; const stir = () => { hush = performance.now(); }; el.addEventListener("scroll", stir, { passive: true }); let undo: (() => void) | null = null, cool = () => { /* ещё не начинали */ }; let wash = () => { /* ещё не начинали */ }; const paints = calm() || touch ? 0 : window.setTimeout(() => { wash = warmBrushes(el); }, 700); const glass = window.setTimeout(() => { cool = warmShades(el.clientWidth > 1100); }, 500);
    const plate = !calm() ? window.setTimeout(() => { const others = [...new Set(scenes.map((s) => ("fx" in s ? String(s.fx) : "")))].filter((x) => PLATES[x]); if (others.length && el.clientWidth > 1100) studio()?.want(PLATES[others.shift()!]);   // на телефоне заранее собираются только программы сцен, картины приходят у самой сцены
      const later = () => { if (!others.length || !el.isConnected) return; if (still(140)) studio()?.want(PLATES[others.shift()!], true); window.setTimeout(later, 260); }; window.setTimeout(later, 300); }, 900) : 0;   // остальные собираются следом, одна за другой, пока открыт первый экран: сцена, до которой дочитали раньше сборки, держала страницу до 0,4 с (замер 31.12.2026)   // первая большая картина страницы ложится в видеопамять, пока открыт первый экран
    const drill = calm() || touch ? 0 : window.setTimeout(() => { undo = rehearseScenes([drawPath, ...flatDraws(scenes.map((s) => ("fx" in s ? String(s.fx) : "")))], el.clientWidth, el.clientHeight, still); }, 1500);
    const unguard = guardShots(el); el.classList.toggle("mds-calm", calm());   // «уменьшение движения»: сцены не закрепляются, шаги стоят подряд
    // появления
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { root: el, threshold: 0, rootMargin: "0px 0px 30% 0px" }   /* порог 0: высокая сцена (гости) никогда не наберёт долю видимости */);
    el.querySelectorAll(".mds-reveal").forEach((n) => io.observe(n));
    // узлы, появившиеся позже (поворот экрана пересобирает столбцы гостей), иначе остались бы невидимыми
    const late = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (!(n instanceof Element)) return; if (n.matches(".mds-reveal:not(.in)")) io.observe(n); n.querySelectorAll(".mds-reveal:not(.in)").forEach((x) => io.observe(x)); })));
    late.observe(el, { childList: true, subtree: true });
    // снимки просятся целым блоком и задолго: ряд, который листается вбок, сам свои дальние снимки не попросит, и вместо фото стояли пустые рамки
    // снимки закреплённых сцен раскрываются заранее и по одному: смена снимка под пальцем не ждёт, пока браузер его разберёт
    // На первом длинном участке малая галерея успевает взять базовые портреты низким
    // приоритетом, ещё до первого быстрого перехода вниз. Герой остаётся приоритетным.
    if (touch) el.querySelectorAll<HTMLImageElement>(".mds-num li:not(.next) img").forEach((x) => { x.fetchPriority = "low"; x.loading = "eager"; });
    const able0 = mayFreeze(); const warm: HTMLImageElement[] = []; let busy = false; const ready = async () => { if (busy) return; busy = true; for (let x = warm.shift(); x; x = warm.shift()) { await Promise.race([x.decode().catch(() => { /* снимок придёт сам */ }), new Promise((ok) => setTimeout(ok, 1500))]); await new Promise((ok) => setTimeout(ok, warm.length > 5 ? 50 : 120)); } busy = false; };
    const early = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; early.unobserve(e.target); e.target.querySelectorAll<HTMLImageElement>("img[loading=lazy]").forEach((x) => { x.loading = "eager"; if (!touch && e.target.classList.contains("mds-pin")) warm.push(x); }); void ready(); }), { root: el, rootMargin: touch ? `${Math.round(el.clientHeight * 2)}px 0px` : "700% 0px" });
    /* Снимки обычных блоков выходят на лист по одному. Без этого блок, проснувшись за два экрана, рисовал весь свой ряд фотографий в один кадр, и прокрутка на Маке
       вставала до пятой доли секунды. Пока снимок не раскрыт, он придержан (.mds-hold); у самого экрана придержанных не остаётся. */
    const queue: HTMLImageElement[] = []; let turnOut = 0; const free = (x: HTMLImageElement) => x.classList.remove("mds-hold");
    const usher = async () => { if (turnOut) return; turnOut = 1; for (let x = queue.shift(); x; x = queue.shift()) { if (!x.classList.contains("mds-hold")) continue; const y = x; await Promise.race([y.decode().catch(() => { /* снимок придёт сам */ }), new Promise((ok) => setTimeout(ok, 700))]); free(y); await new Promise((ok) => setTimeout(ok, 34)); } turnOut = 0; };
    const lead = (n: HTMLElement) => { const list = [...n.querySelectorAll<HTMLImageElement>("img.mds-hold")]; if (list.length) { queue.push(...list); void usher(); } };
    const hold = calm() || !able0 ? null : new IntersectionObserver((es) => es.forEach((e) => { const n = e.target as HTMLElement; if (e.isIntersecting) { n.querySelectorAll<HTMLImageElement>("img.mds-hold").forEach(free); hold?.unobserve(n); } }), { root: el, rootMargin: "45% 0px" });
    const holdTimer = hold ? window.setTimeout(() => [...(el.querySelector(".mds-main")?.children ?? [])].forEach((n) => { if (!(n instanceof HTMLElement) || n.matches(".mds-pin") || n.querySelector(".mds-pin") || n.getBoundingClientRect().top < el.clientHeight * 1.5) return; const list = n.querySelectorAll("img"); if (!list.length) return; list.forEach((x) => { if (!x.closest(".next")) x.classList.add("mds-hold"); }); hold.observe(n); }), 700) : 0;
    [...(el.querySelector(".mds-main")?.children ?? [])].forEach((n) => early.observe(n));
    // в работе только то, что рядом с экраном. Страница длинная, под две сотни экранов; браузер держал её всю и на каждом кадре
    // заново перебирал слои. Блок, ушедший дальше двух экранов, сохраняет свою высоту, а его содержимое браузер не трогает.
    const kids = [...(el.querySelector(".mds-main")?.children ?? [])].filter((n): n is HTMLElement => n instanceof HTMLElement); let wide = el.clientWidth, again = 0;
    const show = (n: HTMLElement) => { n.style.removeProperty("content-visibility"); n.style.removeProperty("height"); };
    // Поля и рамка блока, у которого высота меряется по содержимому: без этого отдыхающий блок становился выше на свои поля и сдвигал всё под собой.
    // У самой черты он то отдыхал, то просыпался каждый кадр, и карточки «Садху» и «Святая Дхама» виделись дважды: «Косяк при прокрутке» (владелец, 29.12.2026).
    const frame = (n: HTMLElement) => { const c = getComputedStyle(n); return c.boxSizing === "border-box" ? 0 : [c.paddingTop, c.paddingBottom, c.borderTopWidth, c.borderBottomWidth].reduce((x, y) => x + (parseFloat(y) || 0), 0); };
    const calmly = new IntersectionObserver((es) => { const off = es.filter((e) => !e.isIntersecting && (e.target as HTMLElement).style.contentVisibility !== "auto").map((e) => [e.target as HTMLElement, e.target.getBoundingClientRect().height] as const).filter((x) => x[1] > 0); es.forEach((e) => { if (e.isIntersecting) { show(e.target as HTMLElement); lead(e.target as HTMLElement); } }); off.forEach(([n, h]) => { n.style.height = `${h - frame(n)}px`; n.style.setProperty("content-visibility", "auto"); }); }, { root: el, rootMargin: "230% 0px" });
    const settle = window.setTimeout(() => { if (mayFreeze()) kids.forEach((n) => calmly.observe(n)); }, 700);
    const turned = () => { if (el.clientWidth === wide) return; wide = el.clientWidth; calmly.disconnect(); kids.forEach(show); clearTimeout(again); if (!mayFreeze()) { clearTimeout(holdTimer); hold?.disconnect(); queue.length = 0; el.querySelectorAll<HTMLImageElement>("img.mds-hold").forEach(free); } again = window.setTimeout(() => { if (mayFreeze()) kids.forEach((n) => calmly.observe(n)); }, 600); }; window.addEventListener("resize", turned);
    // прокрутка → --p. Ход пишется только сценам у экрана и никогда — корню страницы: свойство на корне заставляло
    // телефон пересчитывать стили всех узлов на каждом кадре, отсюда и рывки. Сначала все замеры, потом все записи.
    let raf = 0, quick = false; let lastTop = el.scrollTop, lastAt = performance.now();
    const near = new Set<HTMLElement>(); const parts = new Map<HTMLElement, HTMLElement[]>();
    // --p нужен только тем, кого двигают стили; сцене на холсте он ни к чему, а каждая его запись — пересчёт стилей всего блока
    const MOVED = ".mds-words, .mds-path, .mds-figure.wide, .mds-way-line, .mds-river, .mds-drift, .mds-two, .mds-now-pic", mine = new Map<HTMLElement, boolean>();
    const moved = (n: HTMLElement) => { let k = mine.get(n); if (k === undefined) mine.set(n, (k = n.matches(MOVED) || !!n.querySelector(MOVED))); return k; };
    const paint = () => {
      raf = 0; const vh = el.clientHeight; const top = el.scrollTop;
      const now = performance.now(); quick = Math.abs(top - lastTop) / Math.max(1, now - lastAt) > vh * 0.0026; lastTop = top; lastAt = now;   // быстрый свайп: слова сцены ждут, пока ход успокоится
      // После быстрого свайпа наблюдатель может ещё помнить предыдущую сцену. На touch
      // считываем геометрию отмеченных сцен одним пакетным замером, не ожидая его callback.
      const seen = [...(touch ? marked : near)].map((n) => [n, n.getBoundingClientRect()] as const)
        .filter(([, r]) => !touch || (r.bottom > -vh && r.top < vh * 2));
      for (const [n, r] of seen) {
        const kind = n.dataset.p; let e = 1; if (kind === "pin") { e = Math.max(0, Math.min(1, 1 - r.top / Math.max(1, vh))); n.classList.toggle("soon", !touch && e < 0.86); }
        const raw = kind === "hero" ? Math.min(1, top / Math.max(1, vh)) : kind === "pin" ? -r.top / Math.max(1, r.height - vh) : (vh * 0.9 - r.top) / (r.height + vh * 0.42);
        const to0 = Math.max(0, Math.min(1, raw)); let m = ways.get(n); if (!m) { ways.set(n, (m = { p: to0, v: 0, to: to0, e, ev: 0, et: e, w: -1 })); progress.set(n, to0); entry.set(n, e); } m.to = to0; m.et = e; if (directScroll || Math.abs(to0 - m.p) > 0.5) { m.p = to0; m.v = 0; m.e = e; m.ev = 0; }
        if (touch) {
          progress.set(n, to0); entry.set(n, e);
          if (m.w !== to0) { m.w = to0; if (moved(n)) n.style.setProperty("--p", to0.toFixed(5)); }
          if (direct) steps(n, to0, 0); else live.add(n);   // рисунок идёт прямо за пальцем, а слова гаснут и загораются, как у Apple: мгновенная смена виделась морганием
        } else live.add(n);
      }
      if (live.size && !run) { run = requestAnimationFrame(glide); clock = 0; }
    };
    /* Ход сцен. Прокрутка остаётся родной, а рисунок, слова и свет мягко догоняют её по времени, а не по числу кадров: колесо мыши идёт
       ступенями, и всё, что привязано к прокрутке прямо, дёргается вместе с ним. Слово владельца 28.12.2026: «На маке анимация дерганная не
       плавная и не как apple». Это пружина без отскока: скорость тоже меняется плавно, без толчка на каждой ступени. Один ход на всех. */
    type Way = { p: number; v: number; to: number; e: number; ev: number; et: number; w: number }; const ways = new Map<HTMLElement, Way>(), live = new Set<HTMLElement>(); let run = 0, clock = 0; const direct = calm(), directScroll = direct || touch, W0 = 13;
    const pull = (x: number, v: number, to: number, dt: number): [number, number] => { const k = Math.exp(-W0 * dt), d = x - to, q = (v + W0 * d) * dt; return [to + (d + q) * k, (v - W0 * q) * k]; };
    const glide = (t: number) => {
      run = 0; const dt = Math.min(0.05, clock ? (t - clock) / 1000 : 1 / 60); clock = t; const top = 0.7 * dt;
      for (const n of live) {
        const m = ways.get(n)!; if (!directScroll) { let [p, v] = pull(m.p, m.v, m.to, dt); if (Math.abs(p - m.p) > top) { p = m.p + Math.sign(p - m.p) * top; v = Math.sign(v) * 0.7; } m.p = Math.abs(m.to - p) < 0.00004 && Math.abs(v) < 0.0006 ? m.to : p; m.v = m.p === m.to ? 0 : v; [m.e, m.ev] = pull(m.e, m.ev, m.et, dt); if (Math.abs(m.et - m.e) < 0.0004) { m.e = m.et; m.ev = 0; } }
        const p = Math.max(0, Math.min(1, m.p)); progress.set(n, p); entry.set(n, m.e); if (Math.abs(p - m.w) > 0.0002 || (p === m.to && p !== m.w)) { m.w = p; if (moved(n)) n.style.setProperty("--p", p.toFixed(5)); }
        if (steps(n, p, dt) && m.p === m.to && m.e === m.et) live.delete(n);
      }
      if (live.size) run = requestAnimationFrame(glide);
    };
    /* Какой шаг стоит, решает положение прокрутки на каждом кадре; слова сменяет turns: прежние гаснут совсем, и только тогда встают новые. true — сцена стоит. */
    const swaps = new Map<HTMLElement, Turns>();
    const steps = (n: HTMLElement, p: number, dt: number): boolean => {
        const kind = n.dataset.p;
        const all = kind === "pin" ? Number(n.dataset.steps ?? 0) : 0; if (!all) return true;
        const tail = /mds-(story|turn|deeds)|is-plain/.test(n.className) ? 0.15 : 0.8;   // снимок не стоит после последних слов
        const x = p * (all + tail); const cur = Number(n.dataset.k ?? -1); let to = Math.min(all - 1, Math.floor(x)), held = false;   // последний шаг стоит дольше
        if (Math.abs(to - cur) === 1 && (to > cur ? x - to : cur - x) < 0.07) to = cur;   // у самой границы шаг не мечется туда и обратно
        if (to !== cur && cur >= 0 && !touch && quick && performance.now() - lastAt < 110 && p > 0 && p < 1 && !n.matches(".mds-way")) { to = cur; held = true; }   // быстрый свайп: слова ждут, пока ход успокоится
        if (to !== cur) n.dataset.k = String(to);
        let list = parts.get(n); if (!list) parts.set(n, (list = [...n.querySelectorAll<HTMLElement>("[data-step]")])); const row = list, words = row.filter((y) => y.classList.contains("mds-step"));
        let go = swaps.get(n); if (!go) { words.forEach((y) => { y.style.opacity = ""; });
          swaps.set(n, (go = turns((k) => (words.length > 1 ? words.filter((y) => Number(y.dataset.step) === k) : []), (k) => row.forEach((y) => { const a = Number(y.dataset.step), z = Number(y.dataset.until ?? a); y.classList.toggle("on", k >= a && k <= z); y.classList.toggle("past", k > z); })))); }
        return go(to, dt, direct || (wide >= 1069 && n.classList.contains("mds-turn"))) && !held;   // на Маке портреты стоят рядом и друг друга не сменяют
    };
    const watch = new IntersectionObserver((es) => { es.forEach((e) => { const n = e.target as HTMLElement; n.classList.toggle("mds-live", e.isIntersecting); if (e.isIntersecting) near.add(n); else near.delete(n); }); onScroll(); }, { root: el, rootMargin: "80% 0px" });
    const marked = el.querySelectorAll<HTMLElement>("[data-p]"); marked.forEach((n) => { near.add(n); watch.observe(n); });
    function onScroll() { if (!raf) raf = requestAnimationFrame(paint); }
    el.addEventListener("scroll", onScroll, { passive: true }); window.addEventListener("resize", onScroll);
    paint(); const unmeter = meter(el);
    return () => { unguard(); clearTimeout(drill); undo?.(); el.removeEventListener("scroll", stir); clearTimeout(flora); clearTimeout(glass); clearTimeout(plate); cool(); clearTimeout(paints); wash(); clearTimeout(settle); clearTimeout(again); clearTimeout(holdTimer); calmly.disconnect(); kids.forEach(show); window.removeEventListener("resize", turned); swaps.forEach((x) => x.clear()); io.disconnect(); late.disconnect(); early.disconnect(); hold?.disconnect(); queue.length = 0; el.querySelectorAll<HTMLImageElement>("img.mds-hold").forEach(free); watch.disconnect(); el.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); cancelAnimationFrame(run); unmeter?.(); };
  }, [scenes]);

  let afterChapter = false; let numsShown = sub || scenes.some((s) => s.t === "nums");
  const nums = (key: string, light = false) => <Numbers key={key} guests={visits} light={light} />;
  const out: ReactNode[] = []; const home = page === "", kit = { brief, source: (x: string) => <Sign text={x} />, lit: (x: string, key?: string) => <Lit text={x} hot={key} /> };
  let shade = "", led = false;   // shade — краска прошлого светлого раздела страницы части: белый и серый идут по очереди, после тёмной сцены снова белый
  const lit = (i: number, from: number, s: Scene) => {   // страница части: слова, стихи и ряды стоят на светлом, сцены со светом на чёрном, как чередует Apple
    if (home || out.length === from) return; const dark = !LIGHT.has(s.t) || (s.t === "rail" && DARK_LOOKS.has(s.look ?? "ribbon")) || (s.t === "bridge" && !!s.fx) || (s.t === "quote" && !!s.fx);
    if (dark) { if (s.t !== "bridge" && s.t !== "more") { shade = ""; led = false; } return; }
    if (!led) shade = shade === "ab-white" ? "ab-grey" : "ab-white"; led = s.t === "chapter";
    out.push(<div key={`${i}t`} className={`ab ab-tone ${shade}` + (led ? " led" : "")} data-tone="">{out.splice(from)}</div>);
  };
  let head: Head | null = null, tone = "";   // head — заголовок, который берёт следующий блок; tone — краска светлого раздела, на котором стоит вход в часть
  scenes.forEach((s, i) => {
    const was = tone, from = out.length; tone = "";
    if (s.as && ((): boolean => { switch (s.as) {   // виды блоков apple.com: каждой теме свой
      case "tile": case "tiles": if (s.t === "rail") { out.push(<HomeTiles key={i} images={s.images} caps={s.caps} />); return true; } break;
      case "bento": out.push(nums(`${i}n`, true)); tone = "ab-grey"; return true;
      case "trio": if (s.t === "wave") { out.push(<Wave key={i} s={s} rest={<Trio s={s} />} />); if (s.proofs?.length) out.push(<QuoteCards key={`${i}p`} items={s.proofs} k={kit} />); return true; } break;
      case "head": if (s.t === "chapter") { head = { title: s.title, lead: s.lead, ch: typo(chapterOf(s.title)) }; return true; } break;
      case "shelf": if (s.t === "aside") { out.push(<Shelf key={i} s={s} head={head} k={kit} />); head = null; return true; } break;
      case "highlights": if (s.t === "rail") { out.push(<Highlights key={i} images={s.images} caps={s.caps} head={head} />); head = null; return true; } break;
      case "intro": if (s.t === "chapter") { out.push(<Intro key={i} title={s.title} lead={s.lead} ch={typo(chapterOf(s.title))} />); return true; } break;
      case "lineup": if (s.t === "rail") { out.push(<section key={i} className="mds-look ab ab-grey" data-tone="" data-ch={s.eyebrow ? typo(s.eyebrow) : undefined}><Gallery look="cast" images={s.images} caps={s.caps} eyebrow={s.eyebrow} /></section>); return true; } break;
      case "banner": if (s.t === "saying") { out.push(<Banner key={i} s={s} />); tone = "ab-white"; return true; } break;
      case "statement": case "split": case "wipe": case "call": if (s.t === "bridge") { out.push(<Phrase key={i} text={s.say} as={s.as} ch={s.title} part={s.n} />); return true; } break;
    } return false; })()) {
      if (!home && s.proofs?.length && s.as !== "trio") out.push(<QuoteCards key={`${i}q`} items={s.proofs} k={kit} />);   // на странице части стихи под блоком остаются все
      if (!home) { shade = SHADE[s.as] ?? ""; led = false; } return;
    }
    if (s.mark && part) out.push(<div key={`${i}m`} className="mds-mark" data-ch={s.mark} />);
    const tight = afterChapter && (s.t === "rail" || s.t === "figure" || s.t === "text" || s.t === "mile" || s.t === "statement" || s.t === "roster");
    const cls = "mds-scene" + (tight ? " mds-tight" : "");
    afterChapter = s.t !== "essay" && s.t !== "guests" && s.t !== "chronicle" && s.t !== "instagram" && s.t !== "path" && s.t !== "youtube" && s.t !== "roster" && s.t !== "wave" && s.t !== "prophecy" && s.t !== "clip" && s.t !== "road" && s.t !== "vision" && s.t !== "travels" && s.t !== "tide" && s.t !== "chrono" && s.t !== "bridge" && s.t !== "nums" && s.t !== "verses" && s.t !== "beyond" && s.t !== "sections" && s.t !== "persons" && s.t !== "miles" && s.t !== "more" && s.t !== "enter" && !LIFE.has(s.t) && !PASSAGE.has(s.t);
    if (s.proofs) afterChapter = false;
    const proofs = s.proofs?.length ? <Proofs key={`${i}p`} items={s.proofs} center={s.t === "quote"} narrow={s.t === "text"} icons={extras.icons} /> : null;
    switch (s.t) {
      case "path":
        if (levels) { out.push(<Levels key={i} proofs={s.proofs ?? []} k={kit} />); return; }
        if (s.steps.length > 9) out.push(<BhaktiPath key={i} source={(x) => <Sign text={x} />} lit={(x, key) => <Lit text={x} hot={key} />} />, <Beside key={`${i}w`} to={LEVELS} text={word(tongue(), sitePage(LEVELS)!.name)} />);
        else out.push(
          <section key={i} className="mds-scene"><div className="mds-col" style={{ maxWidth: "var(--column)" }}>
            <div className="mds-eyebrow mds-reveal">{t("Путь")}</div>
            <ol className="mds-path" data-p style={vars({ "--n": s.steps.length })}>
              {s.steps.map((x, k) => <li key={k} className={k === s.steps.length - 1 ? "fin mds-gold" : undefined} style={vars({ "--i": k })}>{x}</li>)}
            </ol>
          </div></section>,
        );
        if (proofs) out.push(proofs);
        if (!numsShown) { numsShown = true; out.push(nums(`${i}n`)); }
        break;
      case "bridge": if (s.id) { const c = HOME_CHAPTERS.find((x) => x.id === s.id); if (c) out.push(<section key={i} className="mds-mark" id={c.id} data-ch={word(tongue(), c.name)} data-part={s.n} />); break; }   /* глава главной: имя и адрес из home.ts */
        if (s.fx) { out.push(<Vision key={i} fx={s.fx} chapter={s.title} part={s.n || undefined} parts={[...(s.say ? [{ text: s.say, own: true }] : []), ...(s.more ?? [])]} source={(x) => <Sign text={x} />} lit={(x, key) => <Lit text={x} hot={key} />} />); break; } if (!s.say) { out.push(<div key={i} className="mds-mark" data-ch={typo(s.title)} data-part={s.n} />); break; }   /* вступление части снято словом владельца 28.12.2026: в меню часть остаётся и ведёт к первому блоку */ out.push(<Bridge key={i} n={s.n} title={s.title} say={s.say} />); break;
      case "nums": out.push(nums(`${i}n`)); break;
      case "verses": out.push(<Proofs key={i} items={s.items} center={false} narrow={false} free icons={extras.icons} />); break;
      case "chapter":
        out.push(<section key={i} className="mds-scene" data-ch={typo(chapterOf(s.title))}><div className="mds-col" style={{ maxWidth: "var(--column)" }}>
          <h2 className={"mds-headline mds-reveal" + (s.title.length > 60 ? " long" : "")}>{say(typo(s.title))}</h2>
          {s.lead && <Lead text={s.lead} />}
        </div></section>);
        break;
      case "statement":
        out.push(<section key={i} className={cls}><div className="mds-col" style={{ maxWidth: "var(--column)" }}><Lead text={s.text} /></div></section>);
        break;
      case "rail": {
        const look = s.look ?? "ribbon"; const g = <Gallery key={i} look={look} images={s.images} caps={s.caps} eyebrow={s.eyebrow} />;
        out.push(<section key={i} className={"mds-look" + (tight ? " mds-tight" : "")}>{g}</section>); break;
      }
      case "vision": out.push(<Vision key={i} fx={s.fx} parts={s.parts.map((x) => (x.own ? { ...x, text: own(x.text) } : x))} legend={s.legend} chapter={s.chapter} of={s.of} source={(x) => <Sign text={x} />} lit={(x, key) => <Lit text={x} hot={key} />} />); break;
      case "youtube": out.push(<section key={i} className="mds-scene"><Film id={s.id} /></section>); break;
      case "roster": out.push(<section key={i} className={"mds-scene" + (scenes[i - 1]?.t === "quote" ? "" : " mds-tight")}><Roster groups={s.groups} onOpen={onOpen} /></section>); break;
      case "figure": out.push(<section key={i} className={cls} ><figure className={"mds-figure" + (ratioOf(s.src) > 1.2 ? " wide" : "")} data-p style={vars({ "--ar": ratioOf(s.src) })}><Pic src={s.src} alt={s.cap ?? ""} sizes="(min-width: 760px) 90vw, 100vw" whole />{s.cap && <figcaption>{typo(s.cap)}</figcaption>}</figure></section>); break;
      case "text": out.push(<section key={i} className={cls}><div className="mds-col mds-reveal">{s.paras.map((p, k) => <p key={k} className="mds-text">{say(typo(p))}</p>)}</div></section>); break;
      case "mile": out.push(<section key={i} className={cls}><div className="mds-col mds-mile mds-reveal" style={{ maxWidth: "var(--column)" }}><b className="mds-gold">{s.year}</b>{(() => {
        const m = s.text.match(/^([\s\S]{20,220}?[а-яёa-zāīūṛṣṇṅñṭḍśṁ0-9»”)][.!?])\s+([\s\S]+)$/)   /* точка после «Е.С.» фразу не заканчивает */;
        return m ? <div><p className="mds-head">{say(typo(m[1]))}</p><p className="mds-rest">{say(typo(m[2]))}</p></div> : <p className="mds-head">{say(typo(s.text))}</p>;
      })()}</div></section>); break;
      case "quote":
        if (s.fx === "union") { out.push(<Vision key={i} fx="union" parts={[{ text: s.text, sign: s.sign ?? undefined }]} source={(x) => <Sign text={x} />} lit={(x, key) => <Lit text={x} hot={key} />} />); break; }
        if (s.fx === "names" && extras.roster) out.push(<section key={`${i}r`} className="mds-scene mds-tight"><River names={extras.roster.flatMap((g) => g.items.map((x) => x.name))} /></section>);
        out.push(<section key={i} className="mds-scene"><figure className={"mds-quote mds-reveal" + (s.own ? " mds-own" : "") + (s.big ? " mds-big" : "")}>
          {iconOf(s.text, extras.icons)}
          <blockquote className={s.text.length > 260 ? "long" : s.text.length > 130 ? "mid" : undefined}>{s.own ? mind(s.text) : say(typo(s.text))}</blockquote>
          {s.sign && <Sign text={s.sign} />}
        </figure></section>);
        break;
      case "beyond": out.push(<BeyondCards key={i} s={s} />); break;
      case "enter": { const to = DHAMA_PARTS.find((x) => x.slug === s.slug)?.title ?? sitePage(s.slug)?.name; out.push(<Enter key={i} slug={s.slug} hash={s.hash} text={s.text || (to ? word(tongue(), to) : "")} tone={was} />); break; }   /* ссылку называет страница, на которую она ведёт: «мы ни к кому не обращаемся» (владелец, 01.01.2027) */
      case "persons": out.push(<Persons key={i} />); break;
      case "miles": out.push(<Years key={i} items={s.items} />); break;
      case "sections": out.push(<BeyondCards key={i} s={{ title: word(tongue(), HOME_CHAPTERS.find((x) => x.id === "sections")!.name), say: "", cards: doors(s.cards) }} />); break;
      case "more": out.push(<Beside key={i} text={s.text} />); break;
      case "wave": out.push(<Wave key={i} s={s} />); break;
      case "travels": out.push(<TravelsScene key={i} s={s} source={(x) => <Sign text={x} />} lit={(x, key) => <Lit text={x} hot={key} />} />); break;
      case "tide": out.push(<Ocean key={i} s={s} source={(x) => <Sign text={x} />} lit={(x, key) => <Lit text={x} hot={key} />} />); break;
      case "chrono": out.push(<Chrono key={i} />); break;
      case "prophecy": out.push(<Prophecy key={i} s={s} />); break;
      case "clip": out.push(<section key={i} className="mds-scene"><Clip s={s} /></section>); break;
      case "road": out.push(<section key={i} className="mds-scene" data-ch={typo("Врадж и Маяпур")}><Road s={s} /></section>); break;
      case "essay": out.push(<section key={i} className="mds-scene"><Essay title={s.title} byline={s.byline} text={s.paras} link={s.link} /></section>); break;
      case "guests": out.push(<section key={i} className="mds-scene" data-ch={typo("Гости Махабхава Дхамы")}><div className="mds-guests">
        <h2 className="mds-headline mds-reveal">{typo("Гости Махабхава Дхамы")}</h2>
        {extras.visitors && (
          <div className="mds-visitors">
            {extras.visitors.intro.length > 0 && <p className="mds-lead mds-reveal">{typo(extras.visitors.intro.join(" "))}</p>}
            <div className="mds-visitors-grid">
              {extras.visitors.groups.map((g, k) => (
                <div key={k} className="mds-reveal">
                  <h3 className="mds-eyebrow">{typo(g.title)}</h3>
                  <ul className={g.names.length > 12 ? "many" : undefined}>{g.names.map((n, q) => <li key={q}>{typo(n)}</li>)}</ul>
                </div>
              ))}
            </div>
          </div>
        )}
        <GuestCards guests={s.guests} />
      </div></section>); break;
      case "instagram": if (home) { out.push(<Drifts key={i} items={s.feed.flatMap((x) => x.items)} name="@mahabhava" href={INSTAGRAM + "mahabhava"} />); break; } out.push(<section key={i} className="mds-scene mds-after" data-ch="Instagram" data-at="instagram"><div className="mds-guests">
        <div className="mds-eyebrow mds-reveal">Instagram</div>
        <h2 className="mds-headline mds-reveal"><a href={INSTAGRAM + "mahabhava"} target="_blank" rel="noopener noreferrer">@mahabhava</a></h2>
        <FeedGrid items={s.feed.flatMap((x) => x.items)} />
      </div></section>); break;
      case "chronicle": if (home) { out.push(<Strip key={i} title="Лента Махабхава Дхамы" items={s.months.flatMap((m) => m.items)} />); break; } out.push(<section key={i} className="mds-scene mds-after" data-ch={typo("Лента Махабхава Дхамы")} data-at="feed"><div className="mds-guests">
        <h2 className="mds-headline mds-reveal">{typo("Лента Махабхава Дхамы")}</h2>
        <Stream items={s.months.flatMap((m) => m.items)} />
      </div></section>); break;
    }
    if (PASSAGE.has(s.t)) out.push(<PassageScene key={i} s={s as Passage} k={{ source: (x) => <Sign text={x} />, lit: (x, key) => <Lit text={x} hot={key} /> }} />);
    if (LIFE.has(s.t)) out.push(<LifeScene key={i} s={s as Life} k={{ source: (x) => <Sign text={x} />, lit: (x, key) => <Lit text={x} hot={key} />, words: (x) => <Words text={x} /> }} />);
    if (proofs && s.t !== "path") out.push(proofs);
    lit(i, from, s);
  });

  return (
    <div ref={root} className="mds" lang={lang === "en" ? "en" : "ru"} aria-busy={lang === "wait" || undefined}>
      <Course root={root} page={lang} onBack={cover ? undefined : onBack} onLang={swap} part={part} parts={near?.parts.map((x) => [x.card?.id ?? x.id ?? "", x.ch] as const)} chapters={!sub && scenes.some((s) => s.t === "bridge" && !!s.id)} />
      {levels ? <Opening title={lang === "wait" ? "" : word(tongue(), sitePage(LEVELS)!.name)} say={lang === "wait" ? "" : word(tongue(), LEVELS_SAY)} /> : sub ? <Opening n={part || undefined} title={lang === "wait" ? "" : near?.title ?? extras.plot?.parts[part - 1]?.ch ?? ""} say={lang === "wait" ? "" : near?.say ?? extras.plot?.parts[part - 1]?.say ?? ""} /> : <section className="mds-hero" data-p="hero">
        <div className="mds-hero-pin">
          {hero && <Hero wide={extras.hero_tall ?? hero} tall={extras.hero_tall ?? HERO_TALL} side={!!extras.hero_tall} />}
          <div className="mds-hero-veil" aria-hidden />
          <div className="mds-hero-copy" style={lang === "wait" ? { visibility: "hidden" } : undefined}>
            {extras.slogan ? <h1 className="mds-hero-logo"><img src="/mahabhava-dhama-logo-2009-white.svg" width={1091} height={1204} alt={`ISKCON ${name}. ${extras.eyebrow ?? ""}`} /></h1> : <h1>{name}</h1>}
            {extras.eyebrow && !extras.slogan && <div className="mds-eyebrow">{extras.eyebrow}</div>}
            {extras.slogan && <p className="mds-hero-slogan">{extras.slogan}</p>}
            {lead && <p className="mds-hero-lead">{typo(lead)}</p>}
          </div>
        </div>
      </section>}
      <main className="mds-main" key={lang}>
        {lang === "wait" ? null : out}
        {APP_BLOCK && cover && (
          <section className="mds-scene mds-outro">
            <h2 className="mds-headline mds-reveal">Даршаны, книги, катха, киртаны и личности — в одном приложении.</h2>
            <button type="button" className="mds-cta mds-reveal" onClick={onBack}>Открыть приложение</button>
          </section>
        )}
      </main>
      <Foot page={lang} own={sub} />
    </div>
  );
}
