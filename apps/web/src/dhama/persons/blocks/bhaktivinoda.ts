/**
 * Блоки страницы Шрилы Саччидананды Бхактивиноды Тхакура. Собраны из общих частей (parts.ts); своя вёрстка осталась у карты дороги: bhaktivinoda.css.
 * Лицо на снимках не дорисовано и не раскрашено: подлинные отпечатки, рукопись и титульный лист, движется только рамка.
 */
import type { Words } from "../heads";
import { datesShort, esc, picture, PLAY, quoted, set, sung, verse, w, type Block, type Ctx } from "../kit";
import { cards, lines, loud, part, pics, pill, said, small } from "./parts";
import { closed, near, opening } from "../../langs";
import placesData from "../places.json";

/** place: запись места в ../places.json; имя в списке открывает её окно (В76), на английском и русском. */
interface Stop { at: [number, number]; year: Words; name: Words; text: Words; place?: string }
interface Hour { label: Words; translit: string; deva?: string; text: Words; ref: Words }
/** old: строка только для хинди и бенгали; на русском и английском эти слова стоят в другом блоке страницы (В5). */
interface Row { label: Words; text?: Words; cite?: string; old?: boolean }
const rows = (o: Record<string, unknown> | undefined, k = "rows") => (o?.[k] ?? []) as Row[];

/** Ссылка на страницу чтения в библиотеке сайта: own.read = { href, label }. */
const read = (c: Ctx, o?: Record<string, unknown>) => { const r = o?.read as { href: string; label: Words } | undefined; return r ? pill(esc(near(c.lang, r.href)), w(c, r.label)) : ""; };

const list = (c: Ctx, rs: Row[]) => lines(rs.map((r) => ({ label: w(c, r.label), text: r.cite ? quoted(c, r.cite) : w(c, r.text) })));
const both = (c: Ctx, ks?: string[]) => (ks ?? []).map((k) => said(c, k)).join("");

export const blocks: Record<string, Block> = {
  "bv-birth": (c, s) => part(c, s, { shots: [{ id: s.media! }], body: small(w(c, s.note)) }),
  /** Три возраста: снимок, имя и главное о нём. */
  "bv-ages": (c, s) => `<div class="wrap pl-part">${pics((s.items ?? []).map((x) => ({ img: picture(c, x.media!, "(max-width: 734px) 76vw, 320px"), title: w(c, x.title), text: w(c, x.text) })))}</div>`,
  /** Поворот: одна речь целиком. */
  "bv-turn": (c, s) => part(c, s, { title: "", body: loud(c, s.cites![0], (s.cites ?? []).map((k, i) => set(`${i ? "" : opening(c.lang)}${i === s.cites!.length - 1 ? closed(c.p.sources[k].text[c.lang], c.lang) : c.p.sources[k].text[c.lang]}`, c.lang)).join(" ")) }),
  "bv-facts": (c, s) => part(c, s, { body: list(c, rows(s.own).filter((r) => !r.old || (c.lang !== "ru" && c.lang !== "en"))) }),
  "bv-family": (c, s) => part(c, s),
  "bv-meet": (c, s) => part(c, s, { body: list(c, rows(s.own)) }),
  "bv-light": (c, s) => part(c, s, { title: "", body: list(c, rows(s.own)) }),
  "bv-rupee": (c, s) => part(c, s, { body: `${lines([{ label: w(c, s.who), text: w(c, s.note) }])}${said(c, s.cite!)}` }),
  "bv-home": (c, s) => part(c, s, { shots: (s.items ?? []).map((x) => ({ id: x.media!, cap: w(c, x.text) })) }),
  "bv-hand": (c, s) => part(c, s),
  "bv-tome": (c, s) => part(c, s, { body: `${read(c, s.own)}${both(c, s.cites)}` }),
  "bv-lands": (c, s) => part(c, s, { body: `${said(c, s.cites![0])}${list(c, rows(s.own))}${said(c, s.cites![1])}` }),
  /** Дорога служения: одна карта, путь ведёт прокрутка, подписано только то место, где он сейчас. */
  "bv-road": (c, s) => {
    const st = s.own!.stops as Stop[], n = st.length, X = 1000, Y = 1026, P = st.map((q) => [q.at[0] * X, q.at[1] * Y]), pc = (x: number) => `${(x * 100 / n).toFixed(2)}%`;
    /* отрезок дороги слегка выгнут; чем он длиннее, тем заметнее дуга */
    const arc = (i: number) => { const [a, b] = [P[i - 1], P[i]], k = .13; return `M${a.map((v) => v.toFixed(1)).join(" ")}Q${((a[0] + b[0]) / 2 - (b[1] - a[1]) * k).toFixed(1)} ${((a[1] + b[1]) / 2 + (b[0] - a[0]) * k).toFixed(1)} ${b.map((v) => v.toFixed(1)).join(" ")}`; };
    const when = (i: number) => `--a:${pc(i)};--b:${pc(i + 1)}`;
    const spot = (q: Stop) => (q.place && q.place in placesData && (c.lang === "ru" || c.lang === "en") ? `<a class="pl-nm pl-place" href="#${q.place}" data-place="${q.place}" aria-haspopup="dialog">${w(c, q.name)}</a>` : w(c, q.name));
    return `<div class="pl-road"><div class="pl-road-in"><div class="pl-road-map"><figure>${picture(c, s.media!, "(max-width: 1068px) 100vw, 760px")}<svg viewBox="0 0 ${X} ${Y}" aria-hidden="true">${st.slice(1).map((_, i) => `<path d="${arc(i + 1)}" pathLength="1" style="--a:${pc(i + .62)};--b:${pc(i + 2)}"/>`).join("")}</svg>${st.map((q, i) => `<i style="left:${(q.at[0] * 100).toFixed(2)}%;top:${(q.at[1] * 100).toFixed(2)}%;${when(i)}"><b>${w(c, q.name)}</b></i>`).join("")}</figure></div><div class="pl-road-list"><h2 class="head">${w(c, s.title)}</h2><ol>${st.map((q, i) => `<li style="${when(i)}"><b>${w(c, q.year)}</b><h3>${spot(q)}</h3><p>${w(c, q.text)}</p></li>`).join("")}</ol></div></div></div>`;
  },
  "bv-maha": (c, s) => part(c, s, { body: said(c, s.cite!) }),
  "bv-deck": (c, s) => part(c, s, { body: `${cards((s.cites ?? []).map((k) => ({ text: `<p>${quoted(c, k)}</p>` })))}${read(c, s.own)}` }),
  /** Его супруга и слова Шрилы Прабхупады о доме, в котором он жил. */
  "bv-wife": (c, s) => part(c, s, { body: both(c, s.cites) }),
  "bv-temple": (c, s) => part(c, s, { title: "", body: said(c, s.cite!) }),
  /** День в его песнях: час, строка песни и её смысл. */
  "bv-day": (c, s) => part(c, s, { body: lines((s.own!.hours as Hour[]).map((h) => ({ label: w(c, h.label), text: `<p>${set(h.text[c.lang], c.lang)}</p>${c.lang === "bn" ? "" : sung(c, h.translit, "p", "", "bn", h.deva)}<p class="pl-ref">${w(c, h.ref)}</p>` }))) }),
  /** Отзывы по годам. */
  "bv-letters": (c, s) => part(c, s, { body: lines(rows(s.own).map((r) => ({ label: w(c, r.label), text: verse(c, r.cite!) }))) }),
  /** Подлинная запись лекции: слушать здесь же, полоса ведётся пальцем. */
  "bv-voice": (c, s) => part(c, s, { body: `<div class="voice" data-audio="${esc(String(s.own!.audio))}" data-seconds="${Number(s.own!.seconds)}"><button type="button" class="voice-play" aria-label="${w(c, s.play)}">${PLAY}</button><div class="voice-line"><i class="over"></i><input type="range" min="0" max="${Number(s.own!.seconds)}" step="1" value="0" aria-label="${w(c, s.title)}"></div><span class="voice-time"><time class="voice-now">0:00</time><time>1:00:22</time></span></div>` }),
  /** Жизнь по годам: строки одна под другой, первые видны сразу. */
  "bv-years": (c, s) => part(c, s, { body: datesShort(rows(s.own).map((r) => ({ when: w(c, r.label), text: w(c, r.text) })), 6, w(c, s.play)) }),
  "bv-close": (c, s) => part(c, s, { body: loud(c, s.cite!) }),
};
