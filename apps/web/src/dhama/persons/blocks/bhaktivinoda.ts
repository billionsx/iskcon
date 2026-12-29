/**
 * Блоки страницы Шрилы Саччидананды Бхактивиноды Тхакура. Вид: bhaktivinoda.css.
 * Лицо на снимках не дорисовано и не раскрашено: подлинные отпечатки, рукопись и титульный лист, движется только рамка.
 */
import type { Words } from "../heads";
import { by, date, esc, filled, picture, quoted, set, verse, w, widthsOf, type Block, type Ctx } from "../kit";
import works from "../content/bhaktivinoda/works.json";

interface Row { label: Words; text?: Words; cite?: string }
const rows = (o: Record<string, unknown> | undefined, k = "rows") => (o?.[k] ?? []) as Row[];
const title = (c: Ctx, t?: Words) => (t ? t[c.lang].split("\n").map((x) => `<span>${set(x, c.lang)}</span>`).join(" ") : "");
const note = (c: Ctx, t?: Words) => (t ? `<figcaption>${w(c, t)}</figcaption>` : "");
const biggest = (c: Ctx, id: string) => `${c.base}/${id}-${widthsOf(c.p.media[id]).pop()}.webp`;

export const blocks: Record<string, Block> = {
  /** Имя, портрет и его собственная подпись: она проступает слева направо, как была написана. */
  "bv-hero": (c, s) => {
    const m = c.p.media[s.pics![0]];
    return `<div class="bv-name"><h1>${title(c, s.title)}</h1><p class="intro">${w(c, s.text)}</p></div><figure class="bv-face">${picture(c, s.media!, "(max-width: 734px) 88vw, 620px", { eager: true })}</figure><figure class="bv-sign"><i role="img" aria-label="${esc(m.alt![c.lang])}" style="aspect-ratio:${m.w}/${m.h};--ink-of:url(${biggest(c, s.pics![0])})"></i>${note(c, s.note)}</figure>`;
  },
  /** Место явления: снимок раскрывается от карточки до всей ширины. */
  "bv-birth": (c, s) => `<figure class="bv-open">${picture(c, s.media!, `(max-width: 734px) ${filled(c.p.media[s.media!], 100, .8)}, 100vw`)}</figure><div class="bv-day"><p class="bv-when">${title(c, s.date)}</p><div><h2 class="tale">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p><p class="bv-note">${w(c, s.note)}</p></div></div>`,
  /** Три возраста: каждый следующий снимок ложится на прежний, как карточки в руках. */
  "bv-ages": (c, s) => `<ol class="bv-pile">${(s.items ?? []).map((x, i) => `<li style="--i:${i}"><figure>${picture(c, x.media!, "(max-width: 734px) 88vw, 560px")}</figure><div><h2>${w(c, x.title)}</h2><p>${w(c, x.text)}</p></div></li>`).join("")}</ol>`,
  /** Поворот: одна речь, свет идёт по словам от ненависти к любви. */
  "bv-turn": (c, s) => `<div class="bv-hold"><div class="bv-speech">${date(c, s)}${(s.cites ?? []).map((k, i) => `<p class="${i ? "bv-loud" : "bv-soft"}"><em style="--a:${12 + i * 24}%;--b:${36 + i * 24}%">${c.lang === "ru" ? (i ? "" : "«") : i ? "" : "“"}${set(c.p.sources[k].text[c.lang], c.lang)}${i === s.cites!.length - 1 ? (c.lang === "ru" ? "»" : "”") : ""}</em></p>`).join("")}${by(c, s.cites![0])}</div></div>`,
  /** Пури: лист фактов, строка за строкой. */
  "bv-facts": (c, s) => `<div class="bv-sheet"><div class="bv-lead"><h2 class="head">${w(c, s.title)}</h2><figure>${picture(c, s.media!, "(max-width: 734px) 88vw, 560px")}${note(c, s.note)}</figure></div><dl>${rows(s.own).map((r) => `<div><dt>${w(c, r.label)}</dt><dd>${r.cite ? `<q>${quoted(c, r.cite)}</q>` : w(c, r.text)}</dd></div>`).join("")}</dl></div>`,
  /** Семейный снимок: взгляд подходит к сыну. */
  "bv-family": (c, s) => `<div class="wrap narrow rise">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><div class="bv-walk"><figure class="bv-near"><div class="bv-frame">${picture(c, s.media!, "(max-width: 734px) 240vw, 150vw")}</div>${note(c, s.note)}</figure></div>`,
  /** Встречи: снимок святого и годы. */
  "bv-meet": (c, s) => `<div class="bv-saint"><figure>${picture(c, s.media!, "(max-width: 734px) 88vw, 480px")}${note(c, s.note)}</figure><div><h2 class="head bv-rows">${title(c, s.title)}</h2><ol>${rows(s.own).map((r) => `<li class="rise"><b>${w(c, r.label)}</b><p>${w(c, r.text)}</p></li>`).join("")}</ol></div></div>`,
  /** Ночь в Навадвипе: сначала слова в темноте, потом проступает место, как оно стоит сегодня. */
  "bv-light": (c, s) => `<div class="bv-hold"><div class="bv-dark">${rows(s.own).map((r, i) => `<div class="bv-line" style="--a:${i * 24}%;--b:${26 + i * 24}%"><p class="date">${w(c, r.label)}</p><p class="tale">${w(c, r.text)}</p></div>`).join("")}</div><figure class="bv-dawn">${picture(c, s.media!, "(max-width: 1068px) 100vw, 50vw")}${note(c, s.note)}</figure></div>`,
  /** Одна рупия от дома: самое маленькое число, набранное крупнее всего. */
  "bv-rupee": (c, s) => `<div class="wrap narrow"><p class="bv-one">${w(c, s.who)}</p><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><div class="wrap narrow rise">${verse(c, s.cite!)}</div>`,
  /** Дом и кабинет в Годруме, ступенью. */
  "bv-home": (c, s) => `<div class="wrap"><div class="bv-steps">${(s.items ?? []).map((x) => `<figure>${picture(c, x.media!, "(max-width: 734px) 88vw, 60vw")}${note(c, x.text)}</figure>`).join("")}<div class="bv-tell">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div></div></div>`,
  /** Рукопись: лист идёт в рамке вслед за чтением. */
  "bv-hand": (c, s) => `<div class="bv-page"><figure><div class="bv-frame">${picture(c, s.media!, "(max-width: 734px) 120vw, 640px")}</div></figure><div class="rise">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div></div>`,
  /** Книги: главные крупно, весь список по годам открывается под ними. */
  "bv-shelf": (c, s) => {
    const l = c.lang;
    return `<div class="wrap"><div class="narrow bv-books-head rise"><h2 class="head">${w(c, s.title)}</h2>${verse(c, s.cite!)}</div><ol class="bv-main">${works.main.map((x) => `<li><i>${x.year}</i><b>${set(x.name[l], l)}</b></li>`).join("")}</ol><details><summary><span class="pill quiet">${w(c, s.play)}</span></summary><ol class="bv-all">${works.all.map((x) => `<li><i>${x.year}</i><ul>${x.names.map((n) => `<li>${set(n[l], l)}</li>`).join("")}</ul></li>`).join("")}</ol></details></div>`;
  },
  /** Книга 1896 года поворачивается к читателю титульным листом. */
  "bv-tome": (c, s) => `<div class="bv-west"><div class="bv-tome"><div class="bv-block">${picture(c, s.media!, "(max-width: 734px) 64vw, 420px")}<i aria-hidden="true"></i></div></div><div class="bv-said">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p>${(s.cites ?? []).map((k) => `<div class="rise">${verse(c, k)}</div>`).join("")}</div></div>`,
  /** Страны из его слов загораются по одной. */
  "bv-lands": (c, s) => `<div class="wrap narrow rise">${verse(c, s.cites![0])}</div><ul class="bv-lands">${(s.labels ?? []).map((x) => `<li>${w(c, x)}</li>`).join("")}</ul><div class="wrap narrow rise">${verse(c, s.cites![1])}</div>`,
  /** Уход: снимок церемонии и его собственные строки. */
  "bv-close": (c, s) => `<div class="wrap narrow rise">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><figure class="bv-rite">${picture(c, s.media!, `(max-width: 734px) ${filled(c.p.media[s.media!], 100, .9)}, 100vw`)}${note(c, s.note)}</figure><div class="wrap narrow bv-poem">${verse(c, s.cite!)}</div>`,
};
