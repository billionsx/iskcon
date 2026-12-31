/**
 * Свои сцены страницы Шрилы Рамананды Рая. Вид: ramananda-raya.css.
 * «Беседа»: ответ и слово Господа стоят рядом, ступень за ступенью. «Истинный образ»: два слова сходятся в одну строку.
 */
import { by, quoted, verse, w, type Block, type Ctx } from "../kit";
import { ref } from "./landing";

const said = (c: Ctx, k: string) => `<blockquote class="verse rise"><p>${quoted(c, k)}</p>${ref(c, k)}</blockquote>`;
const reply = (c: Ctx, k: string) => `<div class="rr-reply rise"><p class="tale">${quoted(c, k)}</p>${ref(c, k)}</div>`;

export const blocks: Record<string, Block> = {
  "rr-talk": (c, s) => { const [a1, l1, a2, l2, a3, l3, top] = s.cites!; return `<div class="wrap"><div class="pl-mid rise"><p class="date">${w(c, s.chapter)}</p><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><div class="pl-mid pl-gap rise">${verse(c, s.cite!)}</div><ol class="rr-ladder">${[[a1, l1], [a2, l2], [a3, l3]].map(([a, l], i) => `<li><span class="rr-n">${i + 1}</span>${said(c, a)}${reply(c, l)}</li>`).join("")}</ol><div class="pl-mid rr-top rise"><p class="big">${quoted(c, top)}</p>${by(c, top)}</div></div>`; },
  "rr-form": (c, s) => { const [a, b, d] = s.own!.line as string[]; return `<div class="wrap"><div class="pl-mid"><p class="date">${w(c, s.chapter)}</p><h2 class="rr-one" lang="bn-Latn"><span class="rr-a">${a}</span> <span class="rr-b">${b}</span> <span class="rr-c">${d}</span></h2></div><div class="pl-mid pl-gap rise">${verse(c, s.cite!)}</div><div class="twin quotes pl-gap">${s.cites!.map((k) => `<div class="rise">${verse(c, k)}</div>`).join("")}</div><div class="pl-mid pl-gap rise"><p class="tale">${w(c, s.note)}</p></div></div>`; },
};
