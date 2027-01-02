/**
 * Общие части страниц личностей: глава со снимком, строки «метка и значение», ряд снимков с подписями, карточки со словами.
 * Один набор на все страницы: своих глав у страниц нет. Образцы на apple.com и правила: docs/dhama/bloki.md. Вид: ../landing.css.
 */
import type { Words } from "../heads";
import { by, picture, quoted, verse, w, type Ctx, type Scene } from "../kit";

export interface Shot { id: string; /** готовая подпись */ cap?: string; /** рамка снимка, когда он выше её, и место кадра в ней */ crop?: string; at?: string }
export interface Line { label: string; text: string; id?: string }
/** Титул отпускает имя на новую строку: длинная цепочка имени не шире экрана iPhone. */
const free = (t: string) => t.replace(/([\p{L}\p{M}]{5,})\u00a0/gu, "$1 ");
export const top = (kick: string, title: string, lead = "") => !(kick + title + lead).trim() ? "" : `<div class="pl-head rise">${kick.trim() ? `<p class="pl-kick">${kick}</p>` : ""}${title ? `<h2>${free(title)}</h2>` : ""}${lead ? `<p class="pl-lead">${lead}</p>` : ""}</div>`;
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
export const shot = (c: Ctx, x: Shot, side: boolean, n: number) => { const m = c.p.media[x.id]; return `<figure class="pl-io" style="--w:${Math.floor((m.real ?? m.w ?? 980) / 1.04)}px${x.crop ? `;--crop:${x.crop};--at:${x.at ?? "50% 50%"}` : ""}">${picture(c, x.id, side ? "(max-width: 734px) 100vw, 46vw" : n > 1 ? "(max-width: 734px) 100vw, 480px" : "(max-width: 1068px) 100vw, 980px")}${x.cap ? `<figcaption>${x.cap}</figcaption>` : ""}</figure>`; };
/** Глава: надзаголовок, заголовок, вывод, снимок, под ним остальное. Высокий снимок с iPad стоит рядом со словами.
    Образец: /iphone-18-pro/, #battery и #cameras. kick: дата, если она есть, иначе имя главы. */
export const part = (c: Ctx, s: Scene, o: { kick?: Words; title?: string; lead?: string; shots?: Shot[]; /** готовый снимок с другой страницы: стоит рядом со словами */ art?: string; body?: string } = {}) => {
  const list = o.art ? [] : o.shots ?? (s.media ? [{ id: s.media, cap: s.note ? w(c, s.note) : "" }] : []), m = list.length === 1 ? c.p.media[list[0].id] : undefined, side = !!o.art || (!!m && (m.w ?? 1) < (m.h ?? 1)), t = o.title ?? w(c, s.title);
  /* дата, уже названная в заголовке, над ним не повторяется: там стоит имя главы */
  const l = c.lang, name = s.title?.[l] ?? "", day = s.date?.[l], tail = day?.split(/, | · /).pop() ?? "", k = o.kick ?? (day && !(name.includes(tail) && s.chapter) ? s.date : s.chapter);
  const art = o.art ? `<div class="pl-shot">${o.art}</div>` : list.length ? `<div class="pl-shot${list.length > 1 ? " two" : ""}">${list.map((x) => shot(c, x, side, list.length)).join("")}</div>` : "", body = o.body ?? "";
  return `<div class="wrap pl-part${side ? " side" : ""}${/<dl|pl-dates|pl-life|pl-bento/.test(body) ? " left" : ""}">${top(k && !name.startsWith(k[l]) ? w(c, k).replace(/\n/g, " ") : "", t, o.lead ?? w(c, s.text))}${art}${body ? `<div class="pl-rest-of">${body}</div>` : ""}</div>`;
};
/** Фильм: кадр с движущимся началом, нажатие открывает проигрыватель. Образец: /newsroom/, ролик в статье. */
export const film = (o: { href: string; best?: string; label: string; img: string; loop?: string; play: string; long: string }) => `<a class="pl-film pl-io" href="${o.href}" data-film="${o.href}"${o.best ? ` data-best="${o.best}"` : ""} aria-label="${o.label}">${o.img}${o.loop ?? ""}<span class="pill">${o.play}<i>${o.long}</i></span></a>`;
/** Рассмотреть вблизи: предмет во всю сцену, его части выбираются капсулами (на iPhone карточками под пальцем), кадр подходит к выбранной.
    Сцена ждёт и объёмную модель: она встаёт в .pl-look-model и берёт те же части (data-part). Образец: «Take a closer look», /iphone-18-pro/ и /apple-watch-series-12/. */
export const look = (whole: string, items: { id: string; img: string; name: string; text: string }[], label: string) => `<div class="pl-look"><div class="pl-look-stage"><div class="pl-look-model" hidden></div><div class="pl-look-shot all on">${whole}</div>${items.map((x) => `<div class="pl-look-shot" data-part="${x.id}">${x.img}</div>`).join("")}</div><div class="pl-look-row" tabindex="0" role="region" aria-label="${label}"><ul>${items.map((x) => `<li data-part="${x.id}"><button type="button" aria-expanded="false"><i class="pl-plus" aria-hidden="true"></i><b>${x.name}</b></button><div>${x.text}</div></li>`).join("")}</ul></div></div>`;
/** Величины полосами в одном масштабе. share: доля от большей. Образец: /mac-studio/, сравнение скорости. */
export const bars = (items: { name: string; n: string; share: number; own?: boolean }[]) => `<ol class="pl-bars pl-io">${items.map((x) => `<li${x.own ? ' class="own"' : ""} style="--h:${x.share.toFixed(4)}"><i aria-hidden="true"></i><span>${x.name}</span><b>${x.n}</b></li>`).join("")}</ol>`;
/** Кадры по порядку: один в ряду, под ним слова, точки снизу. Образец: /iphone-18-pro/, #highlights. */
export const reel = (items: { img: string; title: string; text: string; note?: string }[], label: string) => `<div class="pl-row pl-reel" tabindex="0" role="region" aria-label="${label}"><ol>${items.map((x) => `<li><div>${x.img}</div><p><b>${x.title}</b> ${x.text}</p>${x.note ? `<small>${x.note}</small>` : ""}</li>`).join("")}</ol></div><div class="pl-dots"><ol>${items.map((x, i) => `<li><button type="button" aria-label="${x.title}"${i ? "" : ' aria-current="true"'}></button></li>`).join("")}</ol></div>`;
/** Слова карточками в ряд, когда их больше шести. Образец: /iphone/, ряд карточек. */
export const words = (items: { label?: string; text: string }[], label: string) => `<div class="pl-row pl-words" tabindex="0" role="region" aria-label="${label}"><ol>${items.map((x) => `<li>${x.label ? `<span class="pl-eye">${x.label}</span>` : ""}${x.text}</li>`).join("")}</ol></div>`;
