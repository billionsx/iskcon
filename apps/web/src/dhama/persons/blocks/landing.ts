/**
 * Блоки лендинга личности по стандарту docs/dhama/landing-lichnosti.md: первый экран, «Главное», паспорт, глава, путь на карте,
 * главная сцена о беспрецедентной волне, связи, две лилы, святой день, в Махабхава Дхаме. Вид: ../landing.css, движение ряда: ../landing.client.js.
 * Своя сцена личности лежит в её файле рядом. Лендинги идут на английском и русском; слова блоков стоят здесь на этих двух языках.
 */
import type { Words } from "../heads";
import { esc, picture, set, verse, w, type Block, type Ctx, type Scene } from "../kit";
import { cited, near } from "../../langs";

type Two = { en: string; ru: string };
const two = (c: Ctx) => (c.lang === "ru" ? "ru" : "en");
const say = (c: Ctx, v: Two) => set(v[two(c)], c.lang);
const UI = { glance: { en: "Highlights", ru: "Главное" }, prev: { en: "Previous", ru: "Назад" }, next: { en: "Next", ru: "Дальше" }, pass: { en: "Who this is", ru: "Кто это" } };
/** Источник одной строкой, целиком: писание, часть, глава, текст. */
export const ref = (c: Ctx, k: string) => `<p class="pl-ref">${c.p.sources[k].ref[c.lang].split(/\n| · /).map((x) => `<span>${set(x, c.lang)}</span>`).join("")}</p>`;
/** Слова, ради которых стих стоит на странице, в кавычках: цельная фраза, слово в слово. Сам стих целиком стоит в своей главе. */
export const keyOf = (c: Ctx, k: string) => { const s = c.p.sources[k]; if (!s?.key) throw new Error(`нет главных слов у источника «${k}»`); const t = s.key[c.lang].replace(/[.।]$/, ""), up = t.charAt(0).toUpperCase() === t.charAt(0); return set(c.lang === "ru" ? `«${t}»` : `“${t.replace(/“/g, "‘").replace(/”/g, "’")}”`, c.lang) + (up ? "" : ""); };
const head = (c: Ctx, s: Scene) => `<div class="pl-mid rise"><p class="date">${w(c, s.chapter)}</p><h2 class="head">${w(c, s.title)}</h2>${s.text ? `<p class="lead">${w(c, s.text)}</p>` : ""}</div>`;
const go = (c: Ctx, href: string) => (href.startsWith("#") ? href : near(c.lang, href));
const ARROW = (d: string) => `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
interface Card { label: Words; cite: string; to: string }
interface Row { label: Words; value: Words; cite?: string; note?: Words; href?: string; go?: Words }
interface Stop { name: Words; at: [number, number]; text: Words; cite: string }
export interface MapData { w: number; h: number; box: number[]; k: number; land: string; rivers: string }

/** Путь на настоящей карте: суша и река из открытых данных, остановки по порядку. Линия стоит только там, где порядок известен. */
export const pathBlock = (m: MapData): Block => (c, s) => {
  const stops = (s.own?.stops ?? []) as Stop[], [W, , , N] = m.box, sc = m.w / ((m.box[2] - W) * m.k), at = (p: [number, number]) => [(p[0] - W) * m.k * sc, (N - p[1]) * sc];
  const pts = stops.map((x) => at(x.at)), line = pts.slice(1).map((p, i) => { const a = pts[i], mx = (a[0] + p[0]) / 2, my = (a[1] + p[1]) / 2 - Math.hypot(p[0] - a[0], p[1] - a[1]) * .18; return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`; }).join("");
  return `<div class="wrap">${head(c, s)}<figure class="pl-map rise" style="--ar:${(m.w / m.h).toFixed(4)}"><svg viewBox="0 0 ${m.w} ${m.h}" role="img" aria-label="${esc(s.title![c.lang])}"><path class="pl-land" d="${m.land}"/><path class="pl-river" d="${m.rivers}"/>${line ? `<path class="pl-route" d="${line}" pathLength="1"/>` : ""}${pts.map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="7"/>`).join("")}</svg>${pts.map((p, i) => `<b class="pl-pin${p[0] > m.w * .62 ? " left" : ""}" style="left:${(p[0] / m.w * 100).toFixed(2)}%;top:${(p[1] / m.h * 100).toFixed(2)}%">${w(c, stops[i].name)}</b>`).join("")}</figure><ol class="pl-stops">${stops.map((x, i) => `<li class="rise"><span class="pl-n">${i + 1}</span><h3>${w(c, x.name)}</h3><p>${w(c, x.text)}</p>${ref(c, x.cite)}</li>`).join("")}</ol></div>`;
};

export const blocks: Record<string, Block> = {
  /** Первый экран: полное имя, строка из писания, под ними подлинный снимок целиком. */
  "pl-hero": (c, s) => `<div class="pl-top"><h1>${s.title![c.lang].split("\n").map((x) => `<span>${set(x, c.lang)}</span>`).join(" ")}</h1><blockquote class="pl-line"><p>${keyOf(c, s.cite!)}</p>${ref(c, s.cite!)}</blockquote></div><figure class="pl-photo">${picture(c, s.media!, "(max-width: 734px) 100vw, (max-width: 1440px) 92vw, 1260px", { eager: true })}<figcaption>${w(c, s.note)}</figcaption></figure>`,
  /** «Главное»: ряд карточек, каждая ведёт к своей главе. На карточке цельная фраза писания и полный источник. */
  "pl-glance": (c, s) => { const cards = (s.own?.cards ?? []) as Card[]; return `<div class="wrap pl-bar"><h2 class="head">${say(c, UI.glance)}</h2><div class="pl-pad"><button type="button" aria-label="${esc(UI.prev[two(c)])}" disabled>${ARROW("M20.5 11.5L14 18l6.5 6.5")}</button><button type="button" aria-label="${esc(UI.next[two(c)])}">${ARROW("M15.5 11.5L22 18l-6.5 6.5")}</button></div></div><div class="pl-row" tabindex="0" role="region" aria-label="${say(c, UI.glance)}"><ol>${cards.map((x) => `<li><a href="#${x.to}"><span class="pl-eye">${w(c, x.label)}</span><p class="pl-say">${keyOf(c, x.cite)}</p>${ref(c, x.cite)}</a></li>`).join("")}</ol></div>`; },
  /** Паспорт: пять ответов одной строкой. Волна Гауранга Лилы стоит первой и ведёт на страницу волн. */
  "pl-pass": (c, s) => `<div class="wrap"><h2 class="pl-hide">${say(c, UI.pass)}</h2><dl class="pl-pass">${((s.own?.rows ?? []) as Row[]).map((r) => { const v = `<dt>${w(c, r.label)}</dt><dd>${w(c, r.value)}</dd>${r.cite ? ref(c, r.cite) : ""}${r.note ? `<p class="pl-note">${w(c, r.note)}</p>` : ""}${r.go ? `<p class="pl-go">${w(c, r.go)}</p>` : ""}`; return `<div class="rise">${r.href ? `<a href="${esc(go(c, r.href))}">${v}</a>` : v}</div>`; }).join("")}</dl></div>`,
  /** Глава: название, вывод, рассказ; под ними стих целиком, или два стиха рядом. */
  "pl-chapter": (c, s) => `<div class="wrap">${head(c, s)}${s.cite ? `<div class="pl-mid pl-gap rise">${verse(c, s.cite)}</div>` : ""}${s.cites?.length && !s.cite ? `<div class="twin quotes pl-gap">${s.cites.map((k) => `<div class="rise">${verse(c, k)}</div>`).join("")}</div>` : ""}</div>`,
  /** Главная сцена: что от личности живёт в беспрецедентной волне. Линия идёт от её времени к нашему, у каждого шага свой источник. */
  "pl-wave": (c, s) => `<div class="wrap">${head(c, s)}<ol class="pl-wave">${((s.own?.steps ?? []) as { label: Words; text: Words; cite?: string }[]).map((x) => `<li><p class="pl-when">${w(c, x.label)}</p><p class="tale">${w(c, x.text)}</p>${x.cite ? `<blockquote class="verse"><p>${keyOf(c, x.cite)}</p>${ref(c, x.cite)}</blockquote>` : ""}</li>`).join("")}</ol></div>`,
  /** Связи: кто рядом с личностью и чем связан, у каждой связи источник. */
  "pl-ties": (c, s) => `<div class="wrap">${head(c, s)}<ul class="pl-ties">${((s.own?.items ?? []) as { kind: Words; name: Words; cite: string }[]).map((x) => `<li class="rise"><span class="pl-eye">${w(c, x.kind)}</span><b>${w(c, x.name)}</b><p>${keyOf(c, x.cite)}</p>${ref(c, x.cite)}</li>`).join("")}</ul>${s.own?.note ? `<p class="pl-note pl-mid">${w(c, s.own.note as Words)}</p>` : ""}</div>`,
  /** В двух лилах: имя в Гауранга Лиле и имя в Радха Кришна Лиле сходятся; ниже слова тех, кто говорит иначе. */
  "pl-two": (c, s) => { const o = s.own as Record<string, Words>; return `<div class="wrap"><div class="pl-mid"><p class="date">${w(c, s.chapter)}</p><h2 class="pl-hide">${w(c, s.title)}</h2></div><div class="pl-pair"><p class="pl-a"><span>${w(c, o.hereIn)}</span><b>${w(c, o.here)}</b></p><p class="pl-b"><span>${w(c, o.thereIn)}</span><b>${w(c, o.there)}</b></p></div><div class="pl-mid pl-gap rise">${verse(c, s.cite!)}</div><div class="pl-mid pl-gap rise"><p class="pl-eye">${w(c, o.other)}</p>${(s.cites ?? []).map((k) => verse(c, k)).join("")}</div></div>`; },
  /** Святой день: дата этого года крупно, под ней титхи. */
  "pl-day": (c, s) => { const o = s.own as Record<string, Words> & { days?: { date: Words; name: Words }[] }; const days = o.days ?? [{ date: o.date, name: s.title! }];
    return `<div class="wrap"><div class="pl-mid rise"><p class="date">${w(c, s.chapter)}</p><h2 class="pl-hide">${w(c, s.title)}</h2><div class="pl-days${days.length > 1 ? " pl-days2" : ""}">${days.map((d) => `<p><b class="pl-date">${w(c, d.date)}</b><span class="tale">${w(c, d.name)}</span></p>`).join("")}</div>${o.tithi ? `<p class="lead">${w(c, o.tithi)}</p>` : ""}<p class="pl-note">${w(c, o.note)}</p></div></div>`; },
  /** В Махабхава Дхаме: образ и место личности среди других. */
  "pl-dhama": (c, s) => `<div class="pl-in"><figure class="rise">${picture(c, s.media!, "(max-width: 734px) 248px, 372px")}</figure><div class="rise"><p class="date">${w(c, s.chapter)}</p><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p><p class="pl-door"><a class="pill quiet" href="${esc(go(c, String(s.own?.href)))}">${w(c, s.own?.go as Words)}</a></p></div></div>`,
};
