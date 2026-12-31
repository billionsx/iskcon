/**
 * Блоки страницы Вринды Деви. Вид: vrinda-devi.css.
 * Снимка с ясными правами пока нет, поэтому первый экран стоит без него: только имя и одна строка.
 */
import { near } from "../../langs";
import { set, w, type Block } from "../kit";
import { door, lines, rows } from "./babajis";

export const blocks: Record<string, Block> = {
  /** Первый экран без снимка. */
  "vd-hero": (c, s) => `<div class="hero-words"><h1>${lines(c, s.title)}</h1><p class="intro">${w(c, s.text)}</p></div>`,
  /** Список мест или книг: имя, под ним сведения с точным местом. Есть страница на сайте: имя ведёт на неё. */
  "vd-list": (c, s) => `<div class="wrap"><div class="words center rise"><h2>${w(c, s.title)}</h2></div><div class="twin">${rows(s.own).map((r) => { const to = r.slug ? door(r.slug, c.lang) : (r as { href?: string }).href ? near(c.lang, (r as { href?: string }).href!) : "", name = set(r.label[c.lang], c.lang); return `<div class="rise"><h3>${to ? `<a class="dasa" href="${to}">${name}</a>` : name}</h3><p>${w(c, r.text)}</p></div>`; }).join("")}</div></div>`,
};
