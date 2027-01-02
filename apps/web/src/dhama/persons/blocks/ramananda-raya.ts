/**
 * Свои сцены страницы Шрилы Рамананды Рая. Вид: ramananda-raya.css.
 * «Беседа»: ответ и слово Господа, ступень за ступенью вверх. «Истинный образ»: два слова сходятся в одну строку. «Путь»: карта от Годавари до Джаганнатха Пури.
 */
import type { Words } from "../heads";
import { by, quoted, set, sung, verse, w, type Block, type Ctx } from "../kit";
import { glanceBlock, keyOf, pathBlock, type MapData } from "./landing";
import map from "../content/ramananda-raya/map.json";

export const blocks: Record<string, Block> = {
  "rr-path": pathBlock(map as MapData),
  "rr-glance": glanceBlock(map as MapData),
  /** Истинный образ: два слова сходятся в одну строку; стих стоит целиком один раз, следующие стихи по нажатию. */
  "rr-form": (c, s) => { const o = s.own as Record<string, Words>; return `<div class="wrap"><div class="pl-head"><p class="pl-kick">${w(c, s.chapter)}</p><h2 class="rr-one" data-sp><span class="rr-a">${set(o.a[c.lang], c.lang)}</span> <span class="rr-b">${set(o.b[c.lang], c.lang)}</span> <span class="rr-c">${set(o.c[c.lang], c.lang)}</span></h2>${sung(c, o.line[c.lang], "p", "rr-orig")}</div><blockquote class="pl-pull rise"><p>${keyOf(c, s.cite!)}</p>${by(c, s.cite!)}</blockquote><details class="pl-more"><summary><span>${w(c, o.more)}</span><i aria-hidden="true"></i></summary><div>${s.cites!.map((k) => verse(c, k)).join("")}</div></details></div>`; },
};
