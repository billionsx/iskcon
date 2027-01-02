/**
 * Блоки страницы Шрилы Джаганнатхи даса Бабаджи Махараджа. Все собраны из общих частей (parts.ts), своей вёрстки нет.
 * Снимки подлинные: лица не раскрашены, не дорисованы и не оживлены.
 */
import type { Words } from "../heads";
import { by, picture, quoted, sung, verse, w, type Block } from "../kit";
import { door, rows } from "./babajis";
import { lines, loud, part, pics, said, small } from "./parts";

interface Item { id: string; label: Words; text: Words; to?: string; cite?: string }

export const blocks: Record<string, Block> = {
  "jd-vraja": (c, s) => part(c, s, { body: said(c, s.cite!) }),
  "jd-road": (c, s) => part(c, s, { body: lines(rows(s.own).map((r) => ({ label: w(c, r.label), text: `<p><b>${w(c, r.head)}</b></p><p>${w(c, r.text)}</p>` }))) }),
  /** Киртан: слова того, кто видел, и строки песни. */
  "jd-dance": (c, s) => { const [lion, ...rest] = s.cites!, tears = rest.pop()!, bn = (s.own?.bn ?? []) as string[]; return part(c, s, { body: `${said(c, lion)}${rest.map((k, i) => `${sung(c, bn[i])}${loud(c, k)}`).join("")}${said(c, tears)}` }); },
  "jd-boats": (c, s) => part(c, s, { shots: [{ id: s.media! }], body: `${s.note ? small(w(c, s.note)) : ""}${said(c, s.cite!)}` }),
  "jd-lustre": (c, s) => part(c, s, { body: s.cites!.map((k) => said(c, k)).join("") }),
  "jd-garden": (c, s) => part(c, s, { body: `${loud(c, s.cites![0])}${said(c, s.cites![1])}` }),
  /** Ачарьи после него: три портрета, каждый ведёт на свою страницу. */
  "jd-line": (c, s) => part(c, s, { body: `${pics(rows(s.own).map((r, i) => ({ img: picture(c, s.pics![i], "(max-width: 734px) 110vw, 320px"), title: w(c, r.label), text: w(c, r.text), href: door(r.slug!, c.lang) })))}${said(c, s.cite!)}` }),
  /** Всё, что за ним записали: у каждого слова свой адрес и сказано, кто записал. */
  "jd-words": (c, s) => part(c, s, { body: lines(((s.own?.items ?? []) as Item[]).map((x) => ({ id: `word-${x.id}`, label: w(c, x.label), text: `<p>${x.to ? `<a href="#${x.to}">${w(c, x.text)}</a>` : w(c, x.text)}</p>${x.cite ? verse(c, x.cite) : ""}` }))) }),
  /** Уход: оба отрывка одной статьи стоят одним блоком с одной строкой источника (В54, В66). */
  "jd-close": (c, s) => { const [who, last] = s.cites!; return part(c, s, { title: s.title ? undefined : "", body: s.two ? `<blockquote class="verse pl-io"><p>${quoted(c, who)}</p><p>${quoted(c, last)}</p>${by(c, who)}</blockquote>` : `${said(c, who)}${said(c, last)}` }); },
};
