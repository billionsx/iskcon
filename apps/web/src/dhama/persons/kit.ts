/**
 * Набор блоков, из которого собираются страницы личностей. Блок получает данные и язык и отдаёт готовую разметку:
 * страница приходит человеку уже со словами и снимками, без пустого экрана и без ожидания программы.
 * Слова живут в content/, вид — в persona.css, движение — в persona.client.js.
 */
import type { Head, Lang, Words } from "./heads";

export interface Media { kind: "image" | "video" | "audio"; w?: number; h?: number; focus?: string; whole?: boolean; small?: boolean; drawn?: boolean; sound?: boolean; seconds?: number; peaks?: number[]; alt?: Words; from?: { episode?: number; at?: string; telegram?: number } }
export interface Cite { ref: Words; who: Words; text: Words; translated?: Lang; edition: string }
export interface Step { cite?: string; text?: Words; source?: string }
export interface Scene {
  id: string; block: string; chapter?: Words; title?: Words; text?: Words; date?: Words; quote?: Words; note?: Words; who?: Words; play?: Words;
  media?: string; side?: "left" | "right"; flip?: boolean; whole?: boolean; plain?: boolean; tall?: boolean; quiet?: boolean; sound?: boolean | string; dasa?: boolean;
  cite?: string; source?: string; episode?: number; clip?: string; clock?: string; film?: string[]; steps?: Step[]; before?: string; after?: string; labels?: Words[];
  lines?: (Partial<Words> & { bn?: string })[];
}
export interface Episode { n: number; code: string; title: Words; media: string }
export interface Persona { head: Head; story: Scene[]; sources: Record<string, Cite>; notes: Record<string, Words>; media: Record<string, Media>; series: Episode[]; editions: Record<string, Words> }
export interface Ctx { p: Persona; lang: Lang; base: string; ui: (k: string) => string }

const NB = "\u00a0", WJ = "\u2060";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Набор: предлог не висит в конце строки, тире не начинает новую, имя с титулом и число со словом не рвутся. */
export const set = (s: string, lang: Lang): string => {
  let x = s;
  if (lang === "ru") {
    for (let i = 0; i < 2; i++) x = x.replace(/(^|[\s\u00a0(«„])([А-Яа-яЁё]{1,2}|для|при|над|под|без|про|или|что|как|где|это|его|её) (?=\S)/g, `$1$2${NB}`);
    x = x.replace(/(Е\.[СМ]\.|Шрил[аыеу]|Шри) (?=[А-ЯЁ])/g, `$1${NB}`).replace(/ (?=(?:Прабху|Деви|Махарадж[а-я]*|Дхам[а-я]*)(?![а-яё]))/g, NB).replace(/ (–|—)/g, `${NB}$1`).replace(/(\d) (?=[а-я])/g, `$1${NB}`).replace(/([а-яё])-([а-яё])/gi, `$1-${WJ}$2`);
  } else x = x.replace(/(H\.[HG]\.|Śrīla|Lord) (?=[A-ZĀĪŚṚṬ])/g, `$1${NB}`).replace(/ (?=(?:Devī|Prabhu|Dhāma|Śiva)(?![a-z]))/g, NB).replace(/([A-Z][a-z]+) (\d{1,2}), (\d{4})/g, `$1${NB}$2,${NB}$3`);
  return esc(x);
};
const w = (c: Ctx, v?: Words) => (v ? set(v[c.lang], c.lang) : "");
const quoted = (c: Ctx, k: string) => { const t = c.p.sources[k].text[c.lang].replace(/\.$/, ""); return c.lang === "ru" ? `«${set(t, "ru")}».` : `“${set(t, "en")}.”`; };
const by = (c: Ctx, k: string) => { const s = c.p.sources[k]; return `<footer class="by"><b>${w(c, s.who)}</b><cite>${w(c, s.ref)}</cite></footer>`; };
const date = (c: Ctx, s: Scene) => (s.date ? `<p class="date">${w(c, s.date)}</p>` : "");
const src = (c: Ctx, id: string, size: number | string, ext: string) => `${c.base}/${id}-${size}.${ext}`;

const WIDTHS = [640, 960, 1440, 1920];
export const widthsOf = (m: Media): number[] => { const all = WIDTHS.filter((x) => x < (m.w ?? 0)); return [...all, m.w ?? 0]; };
/** Снимок: размеры известны заранее, поэтому страница не прыгает; браузер сам берёт нужную ширину. */
export function picture(c: Ctx, id: string, sizes: string, o: { eager?: boolean; cls?: string; tall?: string } = {}): string {
  const m = c.p.media[id], ws = widthsOf(m), set_ = ws.map((x) => `${src(c, id, x, "webp")} ${x}w`).join(", ");
  const t = o.tall ? c.p.media[o.tall] : null, tall = t && o.tall ? `<source media="(max-aspect-ratio: 4/5)" srcset="${widthsOf(t).map((x) => `${src(c, o.tall!, x, "webp")} ${x}w`).join(", ")}" sizes="100vw" width="${t.w}" height="${t.h}">` : "";
  return `<picture${o.cls ? ` class="${o.cls}"` : ""}>${tall}<img src="${src(c, id, ws[Math.min(1, ws.length - 1)], "webp")}" srcset="${set_}" sizes="${sizes}" width="${m.w}" height="${m.h}" alt="${m.alt ? esc(m.alt[c.lang]) : ""}"${m.focus ? ` style="object-position:${m.focus}"` : ""} ${o.eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}></picture>`;
}
const film = (c: Ctx, id: string, o: { sound?: boolean } = {}) => { const m = c.p.media[id]; return `<video data-src="${c.base}/${id}.mp4" poster="${c.base}/${id}.webp" width="${m.w}" height="${m.h}" muted loop playsinline preload="none"${o.sound ? " data-sound" : ""}></video>`; };

const dasa = `<a class="dasa" href="https://t.me/anudasa" target="_blank" rel="noopener noreferrer" lang="sa-Latn">dāsa</a>`;
const SPEAKER = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5H4z" fill="currentColor"/><path class="wave" d="M15.2 9a4.2 4.2 0 0 1 0 6M17.8 6.6a7.6 7.6 0 0 1 0 10.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path class="cross" d="M15.4 9.6l5 5M20.4 9.6l-5 5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;
const PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="go" d="M8 5.6v12.8c0 .7.8 1.1 1.4.7l9.6-6.4c.5-.3.5-1.1 0-1.4L9.4 4.9C8.8 4.5 8 4.9 8 5.6z" fill="currentColor"/><path class="hold" d="M8 5h2.8v14H8zM13.2 5H16v14h-2.8z" fill="currentColor"/></svg>`;

type Block = (c: Ctx, s: Scene) => string;
export const BLOCKS: Record<string, Block> = {
  /** Первый экран: Личность во весь рост кадра, имя рядом, никогда не поверх. */
  hero: (c, s) => `<div class="hero-art">${picture(c, s.media!, "(max-width: 734px) 100vw, 62vw", { eager: true })}</div><div class="hero-words"><h1>${s.title![c.lang].split("\n").map((x) => `<span>${set(x, c.lang)}</span>`).join(" ")}</h1><p class="intro">${w(c, s.text)}</p></div>`,
  /** Стих. Рядом может стоять снимок. */
  verse: (c, s) => {
    const q = `<blockquote class="verse"><p>${quoted(c, s.cite!)}</p>${by(c, s.cite!)}</blockquote>`;
    if (!s.media) return `<div class="wrap narrow rise">${q}</div>`;
    const whole = c.p.media[s.media].whole;
    return `<div class="duo${s.side === "left" ? " flip" : ""}${whole ? " whole" : ""}"><div class="duo-art">${picture(c, s.media, "(max-width: 734px) 100vw, 50vw")}</div><div class="duo-words rise">${q}</div></div>`;
  },
  say: (c, s) => `<div class="wrap narrow rise">${date(c, s)}<h2 class="big">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div>`,
  /** Фильм: сцена стоит на месте, кадры сменяют друг друга, слова проходят поверх нижнего края. */
  film: (c, s) => {
    const names = s.film ?? [], uniq = [...new Set(names)];
    return `<div class="stage" data-shot="0">${uniq.map((f, i) => picture(c, `${f}-wide`, "100vw", { cls: `shot${i ? "" : " on"}`, tall: `${f}-tall` })).join("")}</div><div class="steps"><div class="step" data-to="0"></div>${(s.steps ?? []).map((x, i) => `<div class="step" data-to="${uniq.indexOf(names[i + 1] ?? names[names.length - 1])}"><div class="step-words">${x.cite ? `<blockquote class="verse"><p>${quoted(c, x.cite)}</p>${by(c, x.cite)}</blockquote>` : `<p class="tale">${w(c, x.text)}</p>`}</div></div>`).join("")}</div>`;
  },
  photo: (c, s) => {
    const m = c.p.media[s.media!];
    return `<div class="pair-row${s.flip ? " flip" : ""}${m.small ? " small" : ""}${m.whole ? " whole" : ""}"><figure class="card">${picture(c, s.media!, m.small ? "(max-width: 734px) 80vw, 380px" : "(max-width: 734px) 88vw, 46vw")}</figure><div class="words rise">${date(c, s)}<h2>${w(c, s.title)}</h2><p>${w(c, s.text)}</p></div></div>`;
  },
  /** Ночь: время во весь экран, подлинная запись голоса, строки одна за другой. */
  night: (c, s) => {
    const a = c.p.media[s.sound as string], peaks = a.peaks ?? [], lo = Math.min(...peaks), n = peaks.length;
    const bars = peaks.map((v, i) => { const h = 6 + 44 * ((v - lo) / (1 - lo)) ** 2.2; return `<rect x="${(i * 5).toFixed(0)}" y="${(28 - h / 2).toFixed(1)}" width="2.6" height="${h.toFixed(1)}" rx="1.3"/>`; }).join("");
    const wave = (cls: string) => `<svg class="${cls}" viewBox="0 0 ${n * 5 - 2} 56" preserveAspectRatio="none" aria-hidden="true">${bars}</svg>`;
    return `<div class="wrap night"><p class="date rise">${w(c, s.date)}</p><p class="clock" aria-label="${s.clock}">${s.clock}</p><p class="lead rise">${w(c, s.text)}</p><div class="voice" data-audio="${c.base}/${s.sound}.m4a"><button type="button" class="voice-play" aria-label="${w(c, s.play)}">${PLAY}</button><div class="voice-wave">${wave("under")}${wave("over")}</div><span class="voice-name">${w(c, s.play)}</span></div><div class="lines">${(s.lines ?? []).map((l) => `<p class="line rise">${l.bn ? `<i lang="bn-Latn">${esc(l.bn)}</i>` : ""}${set(l[c.lang] ?? "", c.lang)}</p>`).join("")}</div></div>`;
  },
  vision: (c, s) => `<div class="vision-art${c.p.media[s.media!].small ? " soft" : ""}">${picture(c, s.media!, "100vw")}</div><div class="wrap narrow vision-words rise">${date(c, s)}<p class="tale">${w(c, s.text)}</p>${s.quote ? `<p class="cry">${c.lang === "ru" ? `«${set(s.quote.ru.replace(/\.$/, ""), "ru")}».` : `“${set(s.quote.en, "en")}”`}</p>` : ""}</div>`,
  clip: (c, s) => `<div class="wrap clip${s.tall ? " tall" : ""}${s.sound ? " heard" : ""}"><div class="words rise"><h2>${w(c, s.title)}</h2><p>${w(c, s.text)}</p></div><figure class="card reel">${film(c, s.clip!, { sound: !!s.sound })}${s.sound ? `<button type="button" class="hear" aria-pressed="false">${SPEAKER}<span>${c.ui("sound")}</span></button>` : ""}<figcaption>${w(c, s.note)}</figcaption></figure></div>`,
  /** Тогда и сегодня: край ведут пальцем в сторону, вниз страница листается как обычно. */
  pair: (c, s) => `<div class="wrap"><div class="words center rise"><h2>${w(c, s.title)}</h2><p>${w(c, s.text)}</p></div><div class="then"><div class="then-frame" style="--x:50%">${picture(c, s.after!, "(max-width: 734px) 92vw, 980px", { cls: "after" })}${picture(c, s.before!, "(max-width: 734px) 92vw, 980px", { cls: "before" })}<i class="edge" aria-hidden="true"></i><input type="range" min="0" max="100" value="50" aria-label="${w(c, s.labels?.[0])} / ${w(c, s.labels?.[1])}"></div><div class="then-names"><span>${w(c, s.labels?.[0])}</span><span>${w(c, s.labels?.[1])}</span></div></div></div>`,
  word: (c, s) => `<div class="wrap narrow rise"><p class="${s.quiet ? "tale" : "big"}">${s.block === "word" && s.who && !s.quiet ? (c.lang === "ru" ? `«${set(s.text!.ru.replace(/\.$/, ""), "ru")}».` : `“${set(s.text!.en, "en")}”`) : w(c, s.text)}</p>${s.who ? `<p class="who">${w(c, s.who)}</p>` : ""}${s.dasa ? `<p class="who">${dasa}</p>` : ""}</div>`,
  close: (c, s) => `<div class="vision-art close-art">${picture(c, s.media!, "100vw")}</div><div class="wrap narrow rise"><blockquote class="verse"><p>${quoted(c, s.cite!)}</p>${by(c, s.cite!)}</blockquote></div>`,
  episodes: (c, s) => `<div class="wrap"><h2 class="rise">${w(c, s.title)}</h2></div><div class="row" tabindex="0" role="region" aria-label="${w(c, s.title)}"><ol>${c.p.series.map((e) => `<li><a href="https://www.instagram.com/reel/${e.code}/" target="_blank" rel="noopener noreferrer" data-film="/media/chronicle/ig-${e.code}.mp4">${picture(c, e.media, "260px")}<span class="n">${e.n}</span><span class="t">${w(c, e.title)}</span></a></li>`).join("")}</ol></div>`,
};
