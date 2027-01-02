/**
 * Свои сцены страницы Шрилы Рамананды Рая. Вид общий: ../landing.css.
 * «Беседа»: ответ и слово Господа, ступень за ступенью вверх. Путь на карте от Годавари до Джаганнатха Пури собирает общий блок pl-path (landing.ts).
 */
import type { Words } from "../heads";
import { by, set, sung, verse, w, type Block, type Ctx } from "../kit";
import { glanceBlock, keyOf, type MapData } from "./landing";
import { part, small } from "./parts";
import map from "../content/ramananda-raya/map.json";

export const blocks: Record<string, Block> = {
  "rr-glance": glanceBlock(map as MapData),
  /** Истинный образ: заголовок из трёх слов стиха, под ним строка подлинника; следующие стихи по нажатию. */
  "rr-form": (c, s) => { const o = s.own as Record<string, Words>; return part(c, s, { title: ["a", "b", "c"].map((k) => set(o[k][c.lang], c.lang)).join(" "), body: `${small(sung(c, o.line[c.lang], "span"))}<blockquote class="pl-pull pl-io"><p>${keyOf(c, s.cite!)}</p>${by(c, s.cite!)}</blockquote><details class="pl-more"><summary><span>${w(c, o.more)}</span><i aria-hidden="true"></i></summary><div>${s.cites!.map((k) => verse(c, k)).join("")}</div></details>` }); },
};
