/**
 * Блоки страницы Рангадеви. Вид: rangadevi.css.
 * Изображения с ясными правами пока нет, поэтому первый экран состоит из имени и слова о странице: лик не рисуем и чужой не подставляем.
 */
import { set, w, type Block } from "../kit";

export const blocks: Record<string, Block> = {
  /** Первый экран без снимка: имя и одна мысль. */
  "rd-name": (c, s) => `<div class="rd-name"><h1>${s.title![c.lang].split("\n").map((x) => `<span>${set(x, c.lang)}</span>`).join(" ")}</h1><p class="intro">${w(c, s.text)}</p></div>`,
};
