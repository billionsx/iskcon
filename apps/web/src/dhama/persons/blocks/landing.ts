/**
 * Блоки лендинга личности по логике страницы продукта apple.com 2027 (docs/dhama/apple-com.md, «Лендинг личности»):
 * первый экран, «Главное», глава. Вид: ../landing.css, движение ряда: ../landing.client.js. Своя сцена личности лежит в её файле рядом.
 * Лендинги идут на английском и русском; слова блоков стоят здесь на этих двух языках.
 */
import type { Words } from "../heads";
import { esc, picture, quoted, set, verse, w, type Block, type Ctx } from "../kit";
import { cited } from "../../langs";

type Two = { en: string; ru: string };
const say = (c: Ctx, v: Two) => set(v[c.lang === "ru" ? "ru" : "en"], c.lang);
const UI = { glance: { en: "Highlights", ru: "Главное" }, prev: { en: "Previous", ru: "Назад" }, next: { en: "Next", ru: "Дальше" } };
/** Источник одной строкой, целиком: писание, часть, глава, текст. */
export const ref = (c: Ctx, k: string) => `<p class="pl-ref">${c.p.sources[k].ref[c.lang].split(/\n| · /).map((x) => `<span>${set(x, c.lang)}</span>`).join("")}</p>`;
/** Слова, ради которых стих стоит на странице, в кавычках. Сам стих целиком стоит в своей главе. */
export const keyOf = (c: Ctx, k: string) => { const s = c.p.sources[k]; if (!s?.key) throw new Error(`нет главных слов у источника «${k}»`); return set(cited(s.key[c.lang], c.lang).replace(/[.।](?=[”»]?$)/, "").replace(/»\.$/, "»"), c.lang); };
const ARROW = (d: string) => `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
interface Card { label: Words; cite: string; to: string }

export const blocks: Record<string, Block> = {
  /** Первый экран: полное имя, строка из писания, под ними подлинный снимок целиком. */
  "pl-hero": (c, s) => `<div class="pl-top"><h1>${s.title![c.lang].split("\n").map((x) => `<span>${set(x, c.lang)}</span>`).join(" ")}</h1><blockquote class="pl-line"><p>${keyOf(c, s.cite!)}</p>${ref(c, s.cite!)}</blockquote></div><figure class="pl-photo">${picture(c, s.media!, "(max-width: 734px) 100vw, (max-width: 1440px) 92vw, 1260px", { eager: true })}<figcaption>${w(c, s.note)}</figcaption></figure>`,
  /** «Главное»: ряд карточек, каждая ведёт к своей главе. На карточке слова писания и полный источник. */
  "pl-glance": (c, s) => { const cards = (s.own?.cards ?? []) as Card[]; return `<div class="wrap pl-bar"><h2 class="head">${say(c, UI.glance)}</h2><div class="pl-pad"><button type="button" aria-label="${esc(UI.prev[c.lang === "ru" ? "ru" : "en"])}" disabled>${ARROW("M20.5 11.5L14 18l6.5 6.5")}</button><button type="button" aria-label="${esc(UI.next[c.lang === "ru" ? "ru" : "en"])}">${ARROW("M15.5 11.5L22 18l-6.5 6.5")}</button></div></div><div class="pl-row" tabindex="0" role="region" aria-label="${say(c, UI.glance)}"><ol>${cards.map((x) => `<li><a href="#${x.to}"><span class="pl-eye">${w(c, x.label)}</span><p class="pl-say">${keyOf(c, x.cite)}</p>${ref(c, x.cite)}</a></li>`).join("")}</ol></div>`; },
  /** Глава: название, вывод, рассказ; под ними стих целиком, ниже могут стоять два стиха рядом. */
  "pl-chapter": (c, s) => `<div class="wrap"><div class="pl-mid rise"><p class="date">${w(c, s.chapter)}</p><h2 class="head">${w(c, s.title)}</h2>${s.text ? `<p class="lead">${w(c, s.text)}</p>` : ""}</div>${s.cite ? `<div class="pl-mid pl-gap rise">${verse(c, s.cite)}</div>` : ""}${s.cites?.length && !s.cite ? `<div class="twin quotes pl-gap">${s.cites.map((k) => `<div class="rise">${verse(c, k)}</div>`).join("")}</div>` : ""}</div>`,
};
export { quoted };
