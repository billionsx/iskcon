/**
 * Свой блок страницы Кундалаты Деви: первый экран без снимка.
 * Изображения с ясными правами у этой личности пока нет, поэтому имя и первая мысль стоят одни. Появится снимок — первый экран переходит на общий блок hero.
 */
import { set, w, type Block } from "../kit";

export const blocks: Record<string, Block> = {
  "kl-name": (c, s) => `<div class="kl-name"><h1>${s.title![c.lang].split("\n").map((x) => `<span>${set(x, c.lang)}</span>`).join(" ")}</h1><p class="intro">${w(c, s.text)}</p></div>`,
};
