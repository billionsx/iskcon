import { set, esc } from "./kit";
import type { Lang } from "./heads";

/** Один H1 и одно доступное имя. Титул отделён только типографически. */
export function personTitle(full: string, l: Lang, lines = true) {
  const match = /^(Шрила|Śrīla|श्रील|শ্রীল|施瑞拉|シュリーラ|스릴라|شريلا)[\s·・]+/u.exec(full);
  const name = match ? full.slice(match[0].length) : full;
  const before = match ? `<small class="honorific">${esc(match[1])}</small> ` : "";
  const body = lines ? name.split("\n").map(x => `<span>${set(x,l)}</span>`).join(" ") : set(name, l).replace(" дас Кавирадж", " дас Кавирадж");
  return before + body;
}
