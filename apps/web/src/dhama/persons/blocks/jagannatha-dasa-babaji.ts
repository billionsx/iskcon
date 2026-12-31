import { personTitle } from "../person-title";
/**
 * Блоки страницы Шрилы Джаганнатхи даса Бабаджи Махараджа. Вид: jagannatha-dasa-babaji.css.
 * Снимки подлинные: лица не раскрашены, не дорисованы и не оживлены, движется только рамка.
 */
import type { Words } from "../heads";
import { by, date, picture, quoted, set, sung, verse, w, type Block } from "../kit";
import { closed, opening } from "../../langs";
import { door, free, loose, note, rows, sentences } from "./babajis";

interface Item { id: string; label: Words; text: Words; to?: string; cite?: string }
const PLUS = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const UP = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16V5M5 9.5L10 4.5l5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export const blocks: Record<string, Block> = {
  /** Снимок тёмный сам по себе: он выходит из черноты страницы, имя стоит рядом. */
  "jd-hero": (c, s) => `<figure class="jd-face">${picture(c, s.media!, "(max-width: 734px) 100vw, 46vw", { eager: true })}</figure><div class="jd-name"><h1>${personTitle(s.title![c.lang], c.lang)}</h1><p class="intro">${w(c, s.text)}</p></div>`,
  /** Врадж его лет: старый отпечаток на своём листе. */
  "jd-vraja": (c, s) => `<div class="jd-album"><figure><div class="jd-print">${picture(c, s.media!, "(max-width: 734px) 80vw, 560px")}</div>${note(c, s.note)}</figure><div><h2 class="head">${w(c, s.title)}</h2><div class="rise">${verse(c, s.cite!)}</div></div></div>`,
  /** Встречи: год загорается, когда доходит до середины экрана. */
  "jd-road": (c, s) => `<div class="wrap jd-road"><h2 class="head">${loose(w(c, s.title))}</h2><ol>${rows(s.own).map((r) => `<li><b>${w(c, r.label)}</b><div><h3>${w(c, r.head)}</h3><p>${w(c, r.text)}</p></div></li>`).join("")}</ol></div>`,
  /** Киртан: строки качаются навстречу друг другу, как в танце. */
  "jd-dance": (c, s) => {
    const [lion, ...rest] = s.cites!, tears = rest.pop()!, bn = (s.own?.bn ?? []) as string[];
    return `<div class="wrap narrow">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><div class="rise jd-gap">${verse(c, lion)}</div></div><div class="jd-sway">${rest.map((k, i) => `<div>${sung(c, bn[i])}<p class="big">${quoted(c, k)}</p></div>`).join("")}<div class="jd-sung">${by(c, rest[0])}</div></div><div class="wrap narrow rise">${verse(c, tears)}</div>`;
  },
  /** Переправа: лодка идёт по реке вслед за прокруткой. */
  "jd-boats": (c, s) => `<figure class="jd-water"><div>${picture(c, s.media!, "(max-width: 734px) 230vw, 125vw")}</div></figure><div class="jd-bank"><div>${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p>${s.note ? `<p class="jd-note">${w(c, s.note)}</p>` : ""}</div><div class="rise">${verse(c, s.cite!)}</div></div>`,
  /** Место явления: храм светлеет, пока о нём читают. */
  "jd-lustre": (c, s) => `<div class="jd-light"><figure>${picture(c, s.media!, "(max-width: 734px) 100vw, max(50vw, 100vh)")}${note(c, s.note)}</figure><div><h2 class="head">${w(c, s.title)}</h2>${s.cites!.map((k) => `<div class="rise">${verse(c, k)}</div>`).join("")}</div></div>`,
  /** Пранама: четыре строки санскрита и их смысл. */
  "jd-pranama": (c, s) => `<div class="wrap jd-bow">${sung(c, ((s.own?.sa ?? []) as string[]).join("\n"), "p", "", "sa", ((s.own?.script ?? {}) as Record<string, string>)[c.lang])}<div class="rise">${verse(c, s.cite!)}</div></div>`,
  /** Огород: руки и уста, две строки одной фразы сходятся. */
  "jd-garden": (c, s) => {
    const [hands, garden] = s.cites!, h = (s.own?.halves ?? []) as Words[], l = c.lang;
    if (h.map((x) => x[l]).join(" ") !== c.p.sources[hands].text[l]) throw new Error("jd-garden: половины не складываются в цитату");
    return `<div class="wrap narrow"><h2 class="head">${w(c, s.title)}</h2><p class="lead">${loose(w(c, s.text))}</p></div><blockquote class="jd-both"><p><span>${set(opening(l) + h[0][l], l)}</span> <span>${set(closed(h[1][l], l), l)}</span></p>${by(c, hands)}</blockquote><div class="wrap narrow rise jd-far">${verse(c, garden)}</div>`;
  },
  /** Ачарьи после него: три портрета, каждый ведёт на свою страницу. */
  "jd-line": (c, s) => `<div class="wrap"><div class="jd-top"><h2 class="head">${w(c, s.title)}</h2></div><ul class="jd-three">${rows(s.own).map((r, i) => `<li><a href="${door(r.slug!, c.lang)}">${picture(c, s.pics![i], "(max-width: 734px) 110vw, 36vw")}<h3>${loose(w(c, r.label))}</h3><p>${w(c, r.text)}</p></a></li>`).join("")}</ul><div class="rise jd-top">${verse(c, s.cite!)}</div></div>`,
  /** Всё, что за ним записали: у каждого слова свой адрес и сказано, кто записал. */
  "jd-words": (c, s) => `<div class="wrap jd-list"><h2 class="head">${w(c, s.title)}</h2><ul>${((s.own?.items ?? []) as Item[]).map((x) => { const t = `<span><b>${w(c, x.label)}</b><i>${w(c, x.text)}</i></span>`; return `<li id="word-${x.id}">${x.to ? `<a href="#${x.to}">${t}${UP}</a>` : `<details><summary>${t}${PLUS}</summary>${verse(c, x.cite!)}</details>`}</li>`; }).join("")}</ul></div>`,
  /** Уход: строка о танце гаснет, строка о благословении остаётся. */
  "jd-close": (c, s) => { const [who, last] = s.cites!, [a, b] = sentences(c, last); return `<div class="wrap narrow">${date(c, s)}<div class="rise">${verse(c, who)}</div></div><blockquote class="jd-last"><p><span>${free(a)}</span> <span>${free(b)}</span></p>${by(c, last)}</blockquote><div class="wrap narrow"><p class="lead">${w(c, s.text)}</p></div>`; },
};
