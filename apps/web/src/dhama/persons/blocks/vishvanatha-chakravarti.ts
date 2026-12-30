import { w, type Block } from "../kit";

/** Слева и справа — название комментария и писание, к которому он относится. */
export const blocks: Record<string, Block> = {
  "vc-commentaries": (c, s) => `<div class="wrap"><div class="words center rise"><h2>${w(c, s.title)}</h2></div><div class="twin">${(s.items ?? []).map((item) => `<div class="rise"><h3>${w(c, item.title)}</h3><p>${w(c, item.text)}</p></div>`).join("")}</div></div>`,
};
