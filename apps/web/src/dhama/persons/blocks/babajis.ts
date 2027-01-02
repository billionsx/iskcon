/** Общее для страниц двух Бабаджи Махараджей: строки сцены и ссылка на соседнюю страницу. */
import type { Lang, Words } from "../heads";
import { HEADS } from "../heads";
import { pathOf } from "../address";

export interface Row { label: Words; head?: Words; text: Words; slug?: string }
export const rows = (o?: Record<string, unknown>, k = "rows") => (o?.[k] ?? []) as Row[];
/** Адрес страницы личности на том же языке. */
export const door = (slug: string, lang: Lang) => { const h = HEADS.find((x) => x.slug === slug); if (!h) throw new Error(`нет страницы «${slug}»`); return pathOf(h, lang); };
