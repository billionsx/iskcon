/**
 * Свои сцены страницы Шрилы Рамананды Рая. Вид: ramananda-raya.css.
 * «Беседа»: ответ и слово Господа, ступень за ступенью вверх. «Истинный образ»: два слова сходятся в одну строку. «Путь»: карта от Годавари до Джаганнатха Пури.
 */
import type { Words } from "../heads";
import { by, quoted, set, sung, verse, w, type Block, type Ctx } from "../kit";
import { pathBlock, ref, type MapData } from "./landing";
import map from "../content/ramananda-raya/map.json";

const said = (c: Ctx, k: string) => `<blockquote class="verse rise"><p>${quoted(c, k)}</p>${ref(c, k)}</blockquote>`;
const reply = (c: Ctx, k: string) => `<div class="rr-reply rise"><p class="tale">${quoted(c, k)}</p>${ref(c, k)}</div>`;

export const blocks: Record<string, Block> = {
  "rr-path": pathBlock(map as MapData),
  "rr-talk": (c, s) => { const [a1, l1, a2, l2, a3, l3, top] = s.cites!; return `<div class="wrap"><div class="pl-mid rise"><p class="date">${w(c, s.chapter)}</p><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><div class="pl-mid pl-gap rise">${verse(c, s.cite!)}</div><ol class="rr-ladder">${[[a1, l1], [a2, l2], [a3, l3]].map(([a, l], i) => `<li><span class="rr-n">${i + 1}</span>${said(c, a)}${reply(c, l)}</li>`).join("")}</ol><div class="pl-mid rr-top rise"><p class="big">${quoted(c, top)}</p>${by(c, top)}</div></div>`; },
  "rr-form": (c, s) => { const o = s.own as Record<string, Words>; return `<div class="wrap"><div class="pl-mid"><p class="date">${w(c, s.chapter)}</p><h2 class="rr-one"><span class="rr-a">${set(o.a[c.lang], c.lang)}</span> <span class="rr-b">${set(o.b[c.lang], c.lang)}</span> <span class="rr-c">${set(o.c[c.lang], c.lang)}</span></h2>${sung(c, o.line[c.lang], "p", "rr-orig")}</div><div class="pl-mid pl-gap rise">${verse(c, s.cite!)}</div><div class="twin quotes pl-gap">${s.cites!.map((k) => `<div class="rise">${verse(c, k)}</div>`).join("")}</div></div>`; },
};
