/**
 * Блоки страницы Шрилы Саччидананды Бхактивиноды Тхакура. Вид: bhaktivinoda.css.
 * Лицо на снимках не дорисовано и не раскрашено: подлинные отпечатки, рукопись и титульный лист, движется только рамка.
 */
import type { Words } from "../heads";
import { by, date, esc, filled, picture, PLAY, quoted, set, verse, w, widthsOf, type Block, type Ctx } from "../kit";
import works from "../content/bhaktivinoda/works.json";

interface Stop { at: [number, number]; year: Words; name: Words; text: Words }
interface Hour { label: Words; translit: string; text: Words; ref: Words }
interface Row { label: Words; text?: Words; cite?: string }
const rows = (o: Record<string, unknown> | undefined, k = "rows") => (o?.[k] ?? []) as Row[];
const title = (c: Ctx, t?: Words) => (t ? t[c.lang].split("\n").map((x) => `<span>${set(x, c.lang)}</span>`).join(" ") : "");
const note = (c: Ctx, t?: Words) => (t ? `<figcaption>${w(c, t)}</figcaption>` : "");
const biggest = (c: Ctx, id: string) => `${c.base}/${id}-${widthsOf(c.p.media[id]).pop()}.webp`;

/** Ссылка на страницу чтения в библиотеке сайта: own.read = { href, label }. */
const read = (c: Ctx, o?: Record<string, unknown>) => { const r = o?.read as { href: string; label: Words } | undefined; return r ? `<p class="bv-read"><a class="pill" href="${c.lang === "en" ? "" : `/${c.lang}`}${esc(r.href)}">${w(c, r.label)}</a></p>` : ""; };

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
  /** Поворот: одна речь, свет идёт по словам вслед за чтением. */
  "bv-turn": (c, s) => `<div class="bv-hold"><div class="bv-speech">${date(c, s)}${(s.cites ?? []).map((k, i) => `<p class="bv-loud"><em style="--a:${8 + i * 36}%;--b:${44 + i * 40}%">${c.lang === "ru" ? (i ? "" : "«") : i ? "" : "“"}${set(c.p.sources[k].text[c.lang], c.lang)}${i === s.cites!.length - 1 ? (c.lang === "ru" ? "»" : "”") : ""}</em></p>`).join("")}${by(c, s.cites![0])}</div></div>`,
  /** Пури: лист фактов, строка за строкой. */
  "bv-facts": (c, s) => `<div class="bv-sheet"><div class="bv-lead"><h2 class="head">${w(c, s.title)}</h2><figure>${picture(c, s.media!, "(max-width: 734px) 88vw, 560px")}${note(c, s.note)}</figure></div><dl>${rows(s.own).map((r) => `<div><dt>${w(c, r.label)}</dt><dd>${r.cite ? `<q>${quoted(c, r.cite)}</q>` : w(c, r.text)}</dd></div>`).join("")}</dl></div>`,
  /** Семейный снимок: взгляд подходит к сыну. */
  "bv-family": (c, s) => `<div class="wrap narrow rise">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><div class="bv-walk"><figure class="bv-near"><div class="bv-frame">${picture(c, s.media!, "(max-width: 734px) 240vw, 150vw")}</div>${note(c, s.note)}</figure></div>`,
  /** Встречи: снимок святого и годы. */
  "bv-meet": (c, s) => `<div class="bv-saint"><figure>${picture(c, s.media!, "(max-width: 734px) 88vw, 480px")}${note(c, s.note)}</figure><div><h2 class="head bv-rows">${title(c, s.title)}</h2><ol>${rows(s.own).map((r) => `<li class="rise"><b>${w(c, r.label)}</b><p>${w(c, r.text)}</p></li>`).join("")}</ol></div></div>`,
  /** Ночь в Навадвипе: сначала слова в темноте, потом проступает место, как оно стоит сегодня. */
  "bv-light": (c, s) => `<div class="bv-hold"><div class="bv-dark">${rows(s.own).map((r, i) => `<div class="bv-line" style="--a:${i * 24}%;--b:${26 + i * 24}%"><p class="date">${w(c, r.label)}</p><p class="tale">${w(c, r.text)}</p></div>`).join("")}</div><figure class="bv-dawn">${picture(c, s.media!, "(max-width: 1068px) 100vw, 50vw")}${note(c, s.note)}</figure></div>`,
  /** Одна рупия: крупная строка и рядом, у кого он её просил. */
  "bv-rupee": (c, s) => `<div class="wrap narrow"><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p><p class="bv-one"><b>${w(c, s.who)}</b> <span>${w(c, s.note)}</span></p></div><div class="wrap narrow rise">${verse(c, s.cite!)}</div>`,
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
  "bv-tome": (c, s) => `<div class="bv-west"><div class="bv-tome"><div class="bv-block">${picture(c, s.media!, "(max-width: 734px) 64vw, 420px")}<i aria-hidden="true"></i></div></div><div class="bv-said">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p>${read(c, s.own)}${(s.cites ?? []).map((k) => `<div class="rise">${verse(c, k)}</div>`).join("")}</div></div>`,
  /** Страны из его слов загораются по одной, под каждой город и день, когда туда пришёл Шрила Прабхупада. */
  "bv-lands": (c, s) => `<div class="wrap narrow rise">${verse(c, s.cites![0])}</div><p class="bv-came">${w(c, s.title)}</p><ul class="bv-lands">${rows(s.own).map((x) => `<li>${w(c, x.label)}<small>${w(c, x.text)}</small></li>`).join("")}</ul><div class="wrap narrow rise">${verse(c, s.cites![1])}</div>`,
  /** Дорога служения: одна карта, путь ведёт прокрутка, подписано только то место, где он сейчас. */
  "bv-road": (c, s) => {
    const st = s.own!.stops as Stop[], n = st.length, X = 1000, Y = 1026, P = st.map((q) => [q.at[0] * X, q.at[1] * Y]), pc = (x: number) => `${(x * 100 / n).toFixed(2)}%`;
    /* отрезок дороги слегка выгнут; чем он длиннее, тем заметнее дуга */
    const arc = (i: number) => { const [a, b] = [P[i - 1], P[i]], k = .13; return `M${a.map((v) => v.toFixed(1)).join(" ")}Q${((a[0] + b[0]) / 2 - (b[1] - a[1]) * k).toFixed(1)} ${((a[1] + b[1]) / 2 + (b[0] - a[0]) * k).toFixed(1)} ${b.map((v) => v.toFixed(1)).join(" ")}`; };
    const when = (i: number) => `--a:${pc(i)};--b:${pc(i + 1)}`;
    return `<div class="bv-hold"><div class="bv-land"><figure>${picture(c, s.media!, "(max-width: 1068px) 100vw, 760px")}<svg viewBox="0 0 ${X} ${Y}" aria-hidden="true">${st.slice(1).map((_, i) => `<path d="${arc(i + 1)}" pathLength="1" style="--a:${pc(i + .62)};--b:${pc(i + 2)}"/>`).join("")}</svg>${st.map((q, i) => `<i style="left:${(q.at[0] * 100).toFixed(2)}%;top:${(q.at[1] * 100).toFixed(2)}%;${when(i)}"><b>${w(c, q.name)}</b></i>`).join("")}</figure></div><div class="bv-way"><h2 class="head">${w(c, s.title)}</h2><ol>${st.map((q, i) => `<li style="${when(i)}"><b>${w(c, q.year)}</b><h3>${w(c, q.name)}</h3><p>${w(c, q.text)}</p></li>`).join("")}</ol></div></div>`;
  },
  /** Слово из его речи 1869 года: во всю ширину, под ним сама строка. */
  "bv-maha": (c, s) => `<div class="bv-hold"><p class="bv-vast" lang="${c.lang === "ru" ? "ru" : "sa-Latn"}">${w(c, s.title)}</p><div class="wrap narrow">${verse(c, s.cite!)}</div></div>`,
  /** Пять мест той же речи: на iPhone листаются в сторону, на MacBook лежат рядом. */
  "bv-deck": (c, s) => `<div class="wrap bv-deck-head"><h2 class="head">${w(c, s.title)}</h2></div><ul class="bv-deck" tabindex="0" aria-label="${w(c, s.title)}">${(s.cites ?? []).map((k) => `<li><p>${quoted(c, k)}</p></li>`).join("")}</ul><div class="wrap bv-deck-foot">${read(c, s.own)}</div>`,
  /** Его супруга и слова Шрилы Прабхупады о доме, в котором он жил. */
  "bv-wife": (c, s) => `<div class="bv-pairing"><figure>${picture(c, s.media!, "(max-width: 734px) 60vw, 320px")}${note(c, s.note)}</figure><div><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div></div><div class="wrap"><div class="twin quotes">${(s.cites ?? []).map((k) => `<div class="rise">${verse(c, k)}</div>`).join("")}</div></div>`,
  /** Храм из его книги 1890 года. */
  "bv-temple": (c, s) => `<div class="wrap narrow rise">${verse(c, s.cite!)}</div><figure class="bv-tower"><div>${picture(c, s.media!, "(max-width: 734px) 160vw, 1100px")}</div>${note(c, s.note)}</figure>`,
  /** День в его песнях: небо идёт от ночи к вечеру, пока страницу листают. */
  "bv-day": (c, s) => `<h2 class="head bv-sky-head">${w(c, s.title)}</h2>${(s.own!.hours as Hour[]).map((h, i) => `<div class="bv-hour" data-hour="${i}"><div class="rise"><p class="date">${w(c, h.label)}</p><p class="bv-sung" lang="bn-Latn">${esc(h.translit)}</p><p class="bv-sense">${c.lang === "ru" ? set(h.text.ru, "ru") : set(h.text.en, "en")}</p><p class="bv-from">${w(c, h.ref)}</p></div></div>`).join("")}`,
  /** Отзывы: год крупно, рядом слова. */
  "bv-letters": (c, s) => `<div class="wrap"><h2 class="head">${w(c, s.title)}</h2><ol class="bv-letters">${rows(s.own).map((r) => `<li><b>${w(c, r.label)}</b><div class="rise">${verse(c, r.cite!)}</div></li>`).join("")}</ol></div>`,
  /** Подлинная запись лекции: слушать здесь же, полоса ведётся пальцем. */
  "bv-voice": (c, s) => `<div class="wrap narrow"><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p><div class="voice bv-voice" data-audio="${esc(String(s.own!.audio))}" data-seconds="${Number(s.own!.seconds)}"><button type="button" class="voice-play" aria-label="${w(c, s.play)}">${PLAY}</button><div class="voice-line"><i class="over"></i><input type="range" min="0" max="${Number(s.own!.seconds)}" step="1" value="0" aria-label="${w(c, s.title)}"></div><span class="voice-time"><time class="voice-now">0:00</time><time>1:00:22</time></span></div></div>`,
  /** Жизнь по годам: строки одна под другой, первые видны сразу. */
  "bv-years": (c, s) => { const all = rows(s.own), row = (r: Row) => `<div><dt>${w(c, r.label)}</dt><dd>${w(c, r.text)}</dd></div>`; return `<div class="wrap"><h2 class="head">${w(c, s.title)}</h2><dl class="bv-years">${all.slice(0, 6).map(row).join("")}</dl><details><summary><span class="pill quiet">${w(c, s.play)}</span></summary><dl class="bv-years">${all.slice(6).map(row).join("")}</dl></details></div>`; },
  /** Уход: снимок церемонии и его собственные строки. */
  "bv-close": (c, s) => `<div class="wrap narrow rise">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><figure class="bv-rite">${picture(c, s.media!, `(max-width: 734px) ${filled(c.p.media[s.media!], 100, .9)}, 100vw`)}${note(c, s.note)}</figure><div class="wrap narrow bv-poem">${verse(c, s.cite!)}</div>`,
};
