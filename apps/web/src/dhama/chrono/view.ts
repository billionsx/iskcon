/**
 * Разметка хронологии: одна строка HTML на язык, одинаковая для страницы «Парампара» (Chrono.tsx) и для отдельной страницы (build.ts).
 * Без скриптов график стоит целиком, во всю ширину времени, и читается; client.js приближает время и ведёт его за прокруткой.
 *
 * Строки одной высоты (--row, --head), поэтому полосы и линии стоят на своих местах прямо из стилей, без измерений в браузере.
 */
import { near, type AnyLang, type Lang } from "../langs";
import { typeset } from "../type";
import { ETERNAL, FROM, REFS, SOUL, SOULS, TO, WAVES, beside, type Kind, type Soul, type When } from "./data";

export interface Words { ui: Record<string, string>; notes: Record<string, string>; names: Record<string, string> }
/** Слова языка; имена, которых в нём нет, стоят латиницей с диакритикой, как в английских книгах. */
export interface Voice { l: AnyLang; w: Words; en: Words }

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const CORE = ["en", "ru", "hi", "bn"];
/** Склейки слов есть у четырёх языков сайта; у французского перед двоеточием и точкой с запятой неразрывный пробел. */
/** По-арабски строка идёт справа налево, а годы читаются слева направо: «1324–1333» стоит отдельным куском. */
const set = (v: Voice, s: string) => esc(v.l === "ar" ? s.replace(/~?\d{4}(?:–\d{4})?/g, "\u2066$&\u2069") : CORE.includes(v.l) ? typeset(s, v.l as Lang) : s.replace(/ (?=[:;?!»])/g, "\u00a0"));
export const nameOf = (v: Voice, id: string) => v.w.names[id] ?? v.en.names[id];
const put = (s: string, x: string | number) => s.replace("{0}", String(x));
/** Письмо не латинское: рядом с именем в окне стоит и латинское, по нему имя находят в книгах. */
const native = (v: Voice) => ["zh-hans", "zh-hant", "ja", "ko", "ar"].includes(v.l);

/** Годы словами языка. */
export function years(v: { w: Words }, w: When): string {
  const u = v.w.ui, a = w.ca ? "~" : ""; if (w.lila) return put(u.lila, `${w.lila[0]}–${w.lila[1]}`); if (w.b && w.d) return `${a}${w.b}–${w.d}`;
  if (w.b) return put(u.born, a + w.b); if (w.d) return put(u.died, a + w.d); if (w.seat) return put(u.seat, `${w.seat[0]}–${w.seat[1]}`); return w.c ? u["c" + w.c.replace("-", "_")] : u.none;
}
const when = (v: Voice, s: Soul) => (s.id === "disciples" ? v.w.ui.now : years(v, s.when));
/** Источник словами языка: книга целиком, лила, глава и стих. */
export function refOf(v: Voice, k: string): string {
  const r = REFS[k], u = v.w.ui; if ("title" in r) return `<cite dir="ltr" lang="en">${esc(r.title)}</cite>`;
  if ("bg" in r) return `<cite>${set(v, u.bg)}</cite>, ${set(v, u.intro)}`;
  const [lila, at] = r.cc; return `<cite>${set(v, u.cc)}</cite>, ${set(v, u[lila])}${/\./.test(at) ? ` <bdi>${at}</bdi>` : `, ${set(v, put(u.chapter, at))}`}${r.purport ? `, ${set(v, u.purport)}` : ""}`;
}

const pc = (y: number) => (((y - FROM) / (TO - FROM)) * 100).toFixed(3) + "%", wide = (n: number) => ((n / (TO - FROM)) * 100).toFixed(3) + "%";
/** Место строки: сколько заголовков и сколько строк над ней. */
const SPOT = new Map(WAVES.flatMap((w, h) => w.souls.map((id) => [id, [h + 1, SOULS.findIndex((s) => s.id === id)] as const])));
const spot = (id: string) => { const [h, r] = SPOT.get(id)!; return `--h:${h};--r:${r}`; };

const bar = (s: Soul) => {
  const [a, b, c, d] = s.span, n = d - a, p = (x: number) => (((x - a) / n) * 100).toFixed(1) + "%";
  return `<i class="chr-bar${s.dot ? " dot" : ""}${s.id === "gauranga" ? " lord" : ""}" data-id="${s.id}" style="${spot(s.id)};left:${pc(a)};width:${wide(n)};--b:${p(b)};--c:${p(c)}"></i>`;
};
/** Линия от полосы учителя к полосе ученика у года, когда они встретились; у преемства через время она пунктирная. */
const ties = (s: Soul) => s.ties.filter((t) => t.at && SOUL.has(t.to)).map((t) => { const [h0, r0] = SPOT.get(t.to)!, [h1, r1] = SPOT.get(s.id)!; return `<i class="chr-tie${t.kind === "n" ? " far" : ""}" data-a="${t.to}" data-b="${s.id}" style="--h:${h0};--r:${r0};--dh:${h1 - h0};--dr:${r1 - r0};left:${pc(t.at!)}"></i>`; }).join("");

const CROSS = `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;
/** Подробности: кто учил, кого застал, что сказано о годах и где. Стоят на странице сразу, показывает их окно. */
function card(v: Voice, s: Soul): string {
  const u = v.w.ui, pick = (id: string) => (SOUL.has(id) ? `<button type="button" data-open="${id}">${set(v, nameOf(v, id))}</button>` : `<span>${set(v, nameOf(v, id))}</span>`), row = (h: string, body: string, unseen = false) => `<div><dt${unseen ? ` class="unseen"` : ""}>${set(v, h)}</dt><dd>${body}</dd></div>`;
  const by = (k: Kind) => [...s.ties.filter((t) => t.kind === k).map((t) => pick(t.to)), ...(s.also ?? []).filter(([q]) => q === k).map(([, id]) => pick(id))], via = s.ties.find((t) => t.via)?.via ?? [], peers = beside(s), src = [...new Set([...s.src, ...s.ties.flatMap((t) => t.src)])];
  return `<article id="chr-${s.id}" hidden><h3 tabindex="-1">${set(v, nameOf(v, s.id))}</h3>${native(v) ? `<p class="chr-iast" lang="sa-Latn" dir="ltr">${esc(v.en.names[s.id])}</p>` : ""}<p class="chr-when">${set(v, when(v, s))}</p>${s.note ? `<p class="chr-note">${set(v, v.w.notes[s.note])}</p>` : ""}<dl>`
    + (["d", "s", "m", "n"] as Kind[]).map((k) => { const x = by(k); return x.length ? row(u[k], x.join("")) : ""; }).join("") + (via.length ? row(u.through, via.map(pick).join("")) : "") + (peers.length ? row(u.beside, peers.map(pick).join("")) : "")
    + (src.length ? row(src.length > 1 ? u.sources : u.source, src.map((k) => `<span>${refOf(v, k)}</span>`).join(""), true) : "") + `</dl>${s.page ? `<a class="chr-page" href="${near(v.l, "/" + s.page)}">${set(v, u.open)}</a>` : ""}</article>`;
}

/** График. tag — h1 на своей странице, h2 внутри «Парампары». full — ссылка на отдельную страницу с источниками. */
export function chart(v: Voice, o: { tag: "h1" | "h2"; full?: string }): string {
  const u = v.w.ui, ticks: number[] = []; for (let y = 1250; y <= 2025; y += 25) ticks.push(y);
  const eternal = ETERNAL.map((id) => `<li>${set(v, nameOf(v, id))}</li>`).join("");
  const rows = WAVES.map((w) => `<li class="chr-wave"><h3>${set(v, u[w.id])}</h3><ol>${w.souls.map((id) => { const s = SOUL.get(id)!; return `<li class="chr-row${id === "gauranga" ? " lord" : ""}" data-id="${id}" data-at="${((s.span[0] + s.span[3]) / 2).toFixed(0)}" data-with="${beside(s).join(" ")}"><button type="button" data-open="${id}" aria-haspopup="dialog"><b><span>${set(v, nameOf(v, id))}</span></b><small><span>${set(v, when(v, s))}</span></small>${id === "gauranga" ? `<small class="chr-crown"><span>${set(v, u.crown)}</span></small>` : ""}</button></li>`; }).join("")}</ol></li>`).join("");
  return `<header class="chr-head"><${o.tag}>${set(v, u.title)}</${o.tag}><p>${set(v, u.lead)}</p></header>`
    + `<div class="chr-ever"><h3>${set(v, u.eternal)}</h3><ol>${eternal}</ol></div>`
    + `<div class="chr-body" data-from="${FROM}" data-to="${TO}" style="--heads:${WAVES.length};--rows:${SOULS.length}"><div class="chr-axis" aria-hidden="true"><div class="chr-view"><div class="chr-track">${ticks.map((y) => `<i class="${y % 100 ? (y % 50 ? "q" : "h") : "c"}" style="left:${pc(y)}">${y}</i>`).join("")}</div></div></div>`
    + `<div class="chr-field" aria-hidden="true"><div class="chr-view"><div class="chr-track">${ticks.filter((y) => y % 50 === 0).map((y) => `<i class="chr-line${y % 100 ? "" : " c"}" style="left:${pc(y)}"></i>`).join("")}${SOULS.map(ties).join("")}${SOULS.map(bar).join("")}</div></div></div>`
    + `<ol class="chr-rows">${rows}</ol></div>`
    + `<footer class="chr-foot"><p>${set(v, u.legendBar)}</p><p>${set(v, u.legendTie)}</p>${o.full ? `<a class="chr-more" href="${o.full}">${set(v, u.more)}</a>` : ""}</footer>`
    + `<div class="chr-cards">${SOULS.filter((s) => s.id !== "disciples" || s.page).map((s) => card(v, s)).join("")}</div><dialog class="chr-card" aria-label="${esc(u.title)}"><button type="button" class="chr-x" aria-label="${esc(u.close)}">${CROSS}</button><div></div></dialog>`;
}
/** Где источники расходятся: на отдельной странице всё сразу видно словами. */
export const differs = (v: Voice): string => `<section class="chr-notes"><h2>${set(v, v.w.ui.notes)}</h2><dl>${SOULS.filter((s) => s.note).map((s) => `<div><dt>${set(v, nameOf(v, s.id))}<small>${set(v, when(v, s))}</small></dt><dd>${set(v, v.w.notes[s.note!])}<small>${[...new Set([...s.src, ...(s.note === "link" ? ["bg"] : s.note === "vyasatirtha" ? ["m9.245"] : [])])].map((k) => refOf(v, k)).join("<br>")}</small></dd></div>`).join("")}</dl></section>`;
