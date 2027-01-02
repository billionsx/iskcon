/**
 * Общие части страниц личностей: глава со снимком, строки «метка и значение», ряд снимков с подписями, карточки со словами.
 * Один набор на все страницы: своих глав у страниц нет. Образцы на apple.com и правила: docs/dhama/bloki.md. Вид: ../landing.css.
 */
import type { Words } from "../heads";
import { by, picture, quoted, verse, w, type Ctx, type Scene } from "../kit";

export interface Shot { id: string; /** готовая подпись */ cap?: string }
export interface Line { label: string; text: string; id?: string }
/** Титул отпускает имя на новую строку: длинная цепочка имени не шире экрана iPhone. */
const free = (t: string) => t.replace(/([\p{L}\p{M}]{5,})\u00a0/gu, "$1 ");
export const top = (kick: string, title: string, lead = "") => `<div class="pl-head rise">${kick ? `<p class="pl-kick">${kick}</p>` : ""}${title ? `<h2>${free(title)}</h2>` : ""}${lead ? `<p class="pl-lead">${lead}</p>` : ""}</div>`;
/** Строки «метка и значение». Образец: /iphone-18-pro/specs/. */
export const lines = (rows: Line[]) => `<dl class="pl-facts pl-io">${rows.map((r) => `<div${r.id ? ` id="${r.id}"` : ""}><dt>${r.label}</dt><dd>${/^<(p|blockquote)/.test(r.text) ? r.text : `<p>${r.text}</p>`}</dd></div>`).join("")}</dl>`;
/** Крупные слова главы. Образец: /careers/us/life-at-apple.html, слова сотрудников. */
export const loud = (c: Ctx, k: string, html = quoted(c, k)) => `<blockquote class="pl-pull pl-io"><p>${html}</p>${by(c, k)}</blockquote>`;
export const said = (c: Ctx, k: string) => `<div class="pl-io">${verse(c, k)}</div>`;
export const small = (html: string) => `<p class="pl-small">${html}</p>`;
export const pill = (href: string, html: string) => `<p class="pl-on"><a class="pill quiet" href="${href}">${html}</a></p>`;
/** Карточки со словами: одна в ряд на iPhone, две на iPad, три на MacBook. Образец: /iphone/, .section-incentive. */
export const cards = (items: { label?: string; text: string; id?: string }[]) => `<ul class="pl-bento plain">${items.map((x) => `<li class="pl-io"${x.id ? ` id="${x.id}"` : ""}><div>${x.label ? `<span class="pl-eye">${x.label}</span>` : ""}${x.text}</div></li>`).join("")}</ul>`;
/** Ряд снимков с подписями: на iPhone листается в сторону, с iPad стоит в ряд. Образец: /iphone-18-pro/, #cameras. */
export const pics = (items: { img: string; title?: string; text?: string; href?: string }[], ratio = "4 / 5", cols = items.length) => `<div class="pl-pics" tabindex="0"><ul style="--ar:${ratio};--n:${cols}">${items.map((x) => { const t = `<div>${x.img}</div><p>${x.title ? `<b>${x.title}</b> ` : ""}${x.text ?? ""}</p>`; return `<li class="pl-io">${x.href ? `<a href="${x.href}">${t}</a>` : t}</li>`; }).join("")}</ul></div>`;
export const shot = (c: Ctx, x: Shot, side: boolean, n: number) => { const m = c.p.media[x.id]; return `<figure class="pl-io" style="--w:${Math.floor((m.real ?? m.w ?? 980) / 1.04)}px">${picture(c, x.id, side ? "(max-width: 734px) 100vw, 46vw" : n > 1 ? "(max-width: 734px) 100vw, 480px" : "(max-width: 1068px) 100vw, 980px")}${x.cap ? `<figcaption>${x.cap}</figcaption>` : ""}</figure>`; };
/** Глава: надзаголовок, заголовок, вывод, снимок, под ним остальное. Высокий снимок с iPad стоит рядом со словами.
    Образец: /iphone-18-pro/, #battery и #cameras. kick: дата, если она есть, иначе имя главы. */
export const part = (c: Ctx, s: Scene, o: { kick?: Words; title?: string; lead?: string; shots?: Shot[]; body?: string } = {}) => {
  const list = o.shots ?? (s.media ? [{ id: s.media, cap: s.note ? w(c, s.note) : "" }] : []), m = list.length === 1 ? c.p.media[list[0].id] : undefined, side = !!m && (m.w ?? 1) < (m.h ?? 1), t = o.title ?? w(c, s.title);
  /* дата, уже названная в заголовке, над ним не повторяется: там стоит имя главы */
  const l = c.lang, name = s.title?.[l] ?? "", day = s.date?.[l], tail = day?.split(/, | · /).pop() ?? "", k = o.kick ?? (day && !(name.includes(tail) && s.chapter) ? s.date : s.chapter);
  const art = list.length ? `<div class="pl-shot${list.length > 1 ? " two" : ""}">${list.map((x) => shot(c, x, side, list.length)).join("")}</div>` : "", body = o.body ?? "";
  return `<div class="wrap pl-part${side ? " side" : ""}${/<dl|pl-dates|pl-life|pl-bento/.test(body) ? " left" : ""}">${top(k && !name.startsWith(k[l]) ? w(c, k).replace(/\n/g, " ") : "", t, o.lead ?? w(c, s.text))}${art}${body ? `<div class="pl-rest-of">${body}</div>` : ""}</div>`;
};
/** Фильм: кадр с движущимся началом, нажатие открывает проигрыватель. Образец: /newsroom/, ролик в статье. */
export const film = (o: { href: string; best?: string; label: string; img: string; loop?: string; play: string; long: string }) => `<a class="pl-film pl-io" href="${o.href}" data-film="${o.href}"${o.best ? ` data-best="${o.best}"` : ""} aria-label="${o.label}">${o.img}${o.loop ?? ""}<span class="pill">${o.play}<i>${o.long}</i></span></a>`;
