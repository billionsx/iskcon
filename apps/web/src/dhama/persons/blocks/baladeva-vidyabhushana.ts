import { picture, w, type Block } from "../kit";

export const blocks: Record<string, Block> = {
  "bv-dedication": (c, s) => `<div class="wrap bv-dedication">
    ${picture(c, s.media!, "(min-width: 1069px) 42vw, (min-width: 735px) 56vw, 88vw", { eager: true })}
    <div><h1>${w(c, s.title)}</h1><p class="intro">${w(c, s.text)}</p></div>
  </div>`,
  "bv-readings": (c, s) => `<div class="wrap narrow bv-readings">
    <h2>${w(c, s.title)}</h2>
    ${(s.items ?? []).map((x, i) => `<details${i === 0 ? " open" : ""}><summary>${w(c, x.title)}</summary><p>${w(c, x.text)}</p></details>`).join("")}
  </div>`,
};
