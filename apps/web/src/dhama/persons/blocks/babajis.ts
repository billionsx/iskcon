/** Общее для страниц двух Бабаджи Махараджей: разбор строк и ссылка на соседнюю страницу. Сами блоки у каждого свои. */
import type { Lang, Words } from "../heads";
import { HEADS } from "../heads";
import { pathOf } from "../address";
import { set, w, type Ctx } from "../kit";
import { closed, opening } from "../../langs";

export interface Row { label: Words; head?: Words; text: Words; slug?: string }
export const rows = (o?: Record<string, unknown>, k = "rows") => (o?.[k] ?? []) as Row[];
export const lines = (c: Ctx, t?: Words) => (t ? t[c.lang].split("\n").map((x) => `<span>${set(x, c.lang)}</span>`).join(" ") : "");
export const note = (c: Ctx, t?: Words) => (t ? `<figcaption>${w(c, t)}</figcaption>` : "");
/** Адрес страницы личности на том же языке. */
export const door = (slug: string, lang: Lang) => { const h = HEADS.find((x) => x.slug === slug); if (!h) throw new Error(`нет страницы «${slug}»`); return pathOf(h, lang); };
/** Цитата по предложениям, каждое своей строкой; кавычки остаются на краях. */
export const sentences = (c: Ctx, k: string) => { const xs = c.p.sources[k].text[c.lang].split(/(?<=[।॥]) |(?<=[.!?]) (?=[A-ZА-ЯЁŚ])/); return xs.map((x, i) => set(`${i ? "" : opening(c.lang)}${i === xs.length - 1 ? closed(x, c.lang) : x}`, c.lang)); };
/** Полное имя в узкой колонке: после «Шрила» строка может перейти, иначе длинное имя выходит за край. */
export const loose = (html: string) => html.replace(/(Шрил[а-яё]+|Śrīla)(?:\u00a0|&nbsp;)/g, "$1 ").replace(/(со|у|к|о|при)(?:\u00a0|&nbsp;)(Шрил)/g, "$1\u00a0$2");
/** Крупная фраза в узкой колонке: длинные слова не склеены парами, неразрывными остаются только короткие предлоги. */
export const free = (html: string) => html.replace(/([A-Za-zА-Яа-яЁёĀ-ỹ]{3,})\u00a0/g, "$1 ");
