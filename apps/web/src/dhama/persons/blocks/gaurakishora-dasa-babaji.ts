import { personTitle } from "../person-title";
/**
 * Блоки страницы Шрилы Гаура Кишоры даса Бабаджи Махараджа. Вид: gaurakishora-dasa-babaji.css.
 * Снимки подлинные: лица не раскрашены, не дорисованы и не оживлены, движется только рамка.
 */
import type { Words } from "../heads";
import { by, date, picture, quoted, set, sung, verse, w, type Block } from "../kit";
import { near } from "../../langs";
import { door, loose, note, rows, sentences } from "./babajis";

interface Song { id: string; label: Words; text: Words; work?: string; bn?: string; cite?: string }
const list = (o: Record<string, unknown> | undefined, k: string) => (o?.[k] ?? []) as Words[];
/** Песня целиком стоит на своей странице в библиотеке трудов ачарьев. */
const WHOLE: Words = { en: "Read the whole song", ru: "Читать песню целиком", hi: "पूरा भजन पढ़ें", bn: "সম্পূর্ণ গানটি পড়ুন" };
const page = (c: Parameters<Block>[0], id: string) => near(c.lang, `/acharya-books/works/${id}`);
const small = (c: Parameters<Block>[0], k: string) => `<blockquote class="verse"><p>${quoted(c, k)}</p></blockquote>`;

export const blocks: Record<string, Block> = {
  /** Имя, под ним снимок во весь рост кадра. */
  "gk-hero": (c, s) => `<div class="gk-name"><h1>${personTitle(s.title![c.lang], c.lang)}</h1><p class="intro">${loose(w(c, s.text))}</p></div><figure class="gk-face">${picture(c, s.media!, "(max-width: 734px) 100vw, 640px", { eager: true })}</figure>`,
  /** Путь: вода Радха-кунды во всю ширину, под ней три берега его жизни. */
  "gk-way": (c, s) => `<figure class="gk-kunda"><div>${picture(c, s.media!, "(max-width: 734px) 190vw, (max-width: 1068px) 262vw, 100vw")}</div></figure><div class="wrap gk-banks"><p class="gk-note">${w(c, s.note)}</p><h2 class="head">${w(c, s.title)}</h2><ol>${rows(s.own).map((r) => `<li><h3>${w(c, r.label)}</h3><p>${w(c, r.text)}</p></li>`).join("")}</ol></div>`,
  /** Песня: зов идёт от места к месту, имя каждого загорается по очереди. */
  "gk-song": (c, s) => { const [first, last] = s.cites!; return `<div class="wrap narrow">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><div class="gk-call"><div class="gk-first">${sung(c, (s.own?.bn as string[])[0])}<p class="big">${quoted(c, first)}</p>${by(c, first)}<p class="gk-door"><a class="pill quiet" href="${page(c, String(s.own?.work))}">${w(c, WHOLE)}</a></p></div><ul>${list(s.own, "places").map((x) => `<li>${w(c, x)}</li>`).join("")}</ul></div><div class="wrap narrow rise">${verse(c, last)}</div>`; },
  /** Два часа: стрелка проходит от трёх до пяти. */
  "gk-hours": (c, s) => `<div class="gk-visit"><figure>${picture(c, s.media!, "(max-width: 734px) 100vw, 56vw")}${note(c, s.note)}</figure><div><p class="gk-clock"><b>${w(c, s.own?.from as Words)}</b><i aria-hidden="true"><u></u></i><b>${w(c, s.own?.to as Words)}</b></p><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div></div>`,
  /** Три дня: три ответа гуру. */
  "gk-days": (c, s) => { const ds = list(s.own, "days"), humble = s.cites![3]; return `<div class="wrap"><div class="gk-mid">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2></div><ol class="gk-three">${ds.map((d, i) => `<li><h3>${w(c, d)}</h3>${small(c, s.cites![i])}</li>`).join("")}</ol><div class="gk-mid"><p class="tale">${w(c, s.text)}</p><p class="gk-door"><a class="pill quiet" href="${door(String(s.own?.slug), c.lang)}">${set((s.own?.link as Words)[c.lang], c.lang)}</a></p>${by(c, s.cites![0])}<div class="rise gk-gap">${verse(c, humble)}</div></div></div>`; },
  /** Ночная переправа: река темна, к последнему слову над ней светает. */
  "gk-river": (c, s) => `<div class="stage gk-dark">${picture(c, s.media!, "(max-width: 734px) max(190vw, 132vh), max(100vw, 258vh)")}<p class="gk-two" aria-label="${s.clock}">${s.clock}</p></div><div class="steps"><div class="step"></div><div class="step"><div class="step-words"><p class="tale">${w(c, s.text)}</p></div></div>${s.cites!.map((k) => `<div class="step"><div class="step-words">${verse(c, k)}</div></div>`).join("")}</div>`,
  /** Что дарили и куда уходило: дар уезжает из левого столбца в правый. */
  "gk-gave": (c, s) => `<div class="wrap"><div class="gk-mid"><h2 class="head">${w(c, s.title)}</h2></div><ul class="gk-gifts">${rows(s.own).map((r) => `<li><p>${w(c, r.label)}</p><i aria-hidden="true"></i><b>${w(c, r.text)}</b></li>`).join("")}</ul><div class="rise gk-mid gk-gap">${verse(c, s.cite!)}</div></div>`,
  /** Дворец и берег. */
  "gk-palace": (c, s) => `<div class="wrap gk-hut"><h2 class="tale">${w(c, s.title)}</h2><div class="rise">${verse(c, s.cite!)}</div></div>`,
  /** Праздник без угощения: три фразы, каждая крупнее прежней. */
  "gk-feast": (c, s) => `<div class="wrap gk-grand">${date(c, s)}<blockquote>${sentences(c, s.cite!).map((x) => `<p>${x}</p>`).join("")}${by(c, s.cite!)}</blockquote></div>`,
  /** Дхама: деревья и жители. */
  "gk-trees": (c, s) => `<div class="wrap gk-dhama">${s.cites!.map((k) => `<div class="rise">${verse(c, k)}</div>`).join("")}</div>`,
  /** Благословение и день, когда оно исполнилось. */
  "gk-melon": (c, s) => `<div class="wrap gk-guest"><div><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><div class="rise">${verse(c, s.cite!)}</div><div class="gk-came">${date(c, s)}<p class="tale">${w(c, s.note)}</p></div></div>`,
  /** Одно наставление: во весь экран. */
  "gk-one": (c, s) => { const [a, b] = s.cites!; return `<div class="wrap gk-only"><blockquote><p class="big">${quoted(c, a)}</p>${by(c, a)}</blockquote><div class="rise gk-gap">${verse(c, b)}</div></div>`; },
  /** Всё, что от него дошло: песни и слова, у каждого свой адрес и сказано, откуда оно. */
  "gk-words": (c, s) => `<div class="wrap"><div class="gk-mid"><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><ul class="gk-songs">${((s.own?.songs ?? []) as Song[]).map((x) => { const t = `<h3>${w(c, x.label)}</h3><p>${w(c, x.text)}</p>`; return `<li id="${x.id}">${x.work ? `<a href="${page(c, x.work)}">${t}<p class="gk-whole">${w(c, WHOLE)}</p></a>` : `<div>${t}${x.bn ? sung(c, x.bn, "p", "gk-bn") : ""}${x.cite ? verse(c, x.cite) : ""}</div>`}</li>`; }).join("")}</ul><ul class="gk-cards">${s.cites!.map((k) => `<li id="word-${k}">${verse(c, k)}</li>`).join("")}</ul></div>`,
  /** Уход и самадхи. */
  "gk-close": (c, s) => { const [heads, life] = s.cites!; return `<div class="wrap narrow">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><div class="rise gk-gap">${verse(c, heads)}</div></div><figure class="gk-samadhi">${picture(c, s.media!, "(max-width: 734px) 100vw, 1185px")}${note(c, s.note)}</figure><div class="wrap narrow"><p class="lead">${w(c, s.text)}</p><div class="rise gk-gap">${verse(c, life)}</div></div>`; },
};
