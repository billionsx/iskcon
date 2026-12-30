/**
 * Блоки страницы Шрилы Бхактисиддханты Сарасвати Тхакура Прабхупады. Вид: bhaktisiddhanta.css.
 * Снимки подлинные: не раскрашены, не дорисованы и не оживлены, движется только рамка.
 * Ученики, матхи и ветви лежат в content/bhaktisiddhanta: disciples.json, maths.json, branches.json. Поправить имя или дату можно там, код не трогая.
 */
import type { Words } from "../heads";
import { by, date, esc, picture, quoted, set, verse, w, widthsOf, type Block, type Ctx, type Scene } from "../kit";
import { closed, near, opening } from "../../langs";
import people from "../content/bhaktisiddhanta/disciples.json";
import maths from "../content/bhaktisiddhanta/maths.json";
import branches from "../content/bhaktisiddhanta/branches.json";
import life from "../content/bhaktisiddhanta/years.json";
import { bstHistory, historyLabels } from "../../disciples/history";
import { renderHistory } from "../../disciples/history-view";

interface Row { label: Words; text: Words }
interface Photo { name: string; type: string; href: string }
interface Person { id: string; year?: number; name: Words; was?: Words | null; when?: Words; where?: Words | null; path?: Words | null; src: string[] }
const rows = (o?: Record<string, unknown>) => (o?.rows ?? []) as Row[];
const lines = (c: Ctx, t?: Words) => (t ? t[c.lang].split("\n").map((x) => `<span>${set(x, c.lang)}</span>`).join(" ") : "");
const note = (c: Ctx, t?: Words) => (t ? `<figcaption>${w(c, t)}</figcaption>` : "");
const biggest = (c: Ctx, id: string) => `${c.base}/${id}-${widthsOf(c.p.media[id]).pop()}.webp`;
const SAY = { was: { en: "Name before", ru: "Прежнее имя", hi: "पहले का नाम", bn: "আগের নাম" }, src: { en: "Source", ru: "Источник", hi: "स्रोत", bn: "সূত্র" }, founder: { en: "Founder", ru: "Основатель", hi: "संस्थापक", bn: "প্রতিষ্ঠাতা" }, founders: { en: "Founders", ru: "Основатели", hi: "संस्थापक", bn: "প্রতিষ্ঠাতা" }, after: { en: "After him", ru: "После него", hi: "उनके बाद", bn: "তাঁর পরে" }, line: { en: "Ācāryas", ru: "Ачарьи", hi: "आचार्य", bn: "আচার্য" }, photo: { en: "Photo", ru: "Фото", hi: "फ़ोटो", bn: "ছবি" }, cut: { en: "cropped", ru: "кадрировано", hi: "काटी हुई", bn: "ছাঁটা" } } satisfies Record<string, Words>;
/** Подпись под сегодняшним снимком: что на нём, чей он и по какой лицензии открыт. */
const credit = (c: Ctx, s: Scene) => { const p = s.own!.photo as Photo; return `<figcaption>${w(c, s.note)} <span class="bs-credit">${w(c, SAY.photo)}: <a href="${p.href}" target="_blank" rel="license noopener noreferrer">${esc(p.name)}, ${esc(p.type).replace(/ /g, "\u00a0")}</a>, ${w(c, SAY.cut)}</span></figcaption>`; };
/** Письмо по словам: каждое загорается в свой черёд. Главные слова остаются золотыми. */
const letter = (c: Ctx, k: string) => {
  const q = c.p.sources[k], t = q.text[c.lang], hot = q.key![c.lang], i = t.indexOf(hot), cut = (x: string, on = false) => set(x, c.lang).split(" ").filter(Boolean).map((v) => ({ v, on }));
  const all = [...cut(opening(c.lang) + t.slice(0, i).trim()), ...cut(hot, true), ...cut(closed(t.slice(i + hot.length).trim(), c.lang))], n = all.length;
  return all.map((x, j) => `<span${x.on ? ' class="hot"' : ""} style="--a:${(18 + (j / n) * 42).toFixed(1)}%;--b:${(24 + (j / n) * 42).toFixed(1)}%">${x.v}</span>`).join(" ").replace(/<\/span> <span[^>]*>,/g, ",</span>");
};
const books = people.sources as Record<string, Words>;
const PLUS = `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
/** Строка ученика: имя, когда и где; по нажатию прежнее имя, путь и источник. */
const person = (c: Ctx, p: Person) => `<li><details id="d-${p.id}"><summary><span><b>${w(c, p.name)}</b>${p.when ? `<i>${w(c, p.when)}${p.where ? `. ${w(c, p.where)}` : ""}</i>` : ""}</span>${PLUS}</summary><div>${p.was ? `<p><small>${w(c, SAY.was)}</small>${w(c, p.was)}</p>` : ""}${p.path ? `<p>${w(c, p.path)}</p>` : ""}<p class="bs-src"><small>${w(c, SAY.src)}</small>${p.src.map((k) => w(c, books[k])).join("; ")}</p>${renderHistory(bstHistory(p.id,c.lang),historyLabels(c.lang))}</div></details></li>`;

export const blocks: Record<string, Block> = {
  /** Имя и портрет рядом, под именем его подпись. */
  "bs-hero": (c, s) => {
    const m = c.p.media[s.pics![0]];
    return `<div class="bs-name"><h1>${lines(c, s.title)}</h1><p class="intro">${w(c, s.text)}</p><figure class="bs-sign"><i role="img" aria-label="${esc(m.alt![c.lang])}" style="aspect-ratio:${m.w}/${m.h};--ink-of:url(${biggest(c, s.pics![0])})"></i></figure></div><figure class="bs-face">${picture(c, s.media!, "(max-width: 734px) 100vw, 50vw", { eager: true })}</figure>`;
  },
  /** Колесница: снимок едет вслед за прокруткой и останавливается; тогда проступают три дня. */
  "bs-cart": (c, s) => `<div class="bs-hold"><figure class="bs-ride">${picture(c, s.media!, "(max-width: 734px) 62vw, 420px")}</figure><div class="bs-stop">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><div class="bs-stay"><p class="bs-days">${w(c, s.who)}</p><p class="lead">${w(c, s.text)}</p><p class="bs-note">${w(c, s.note)}</p></div></div></div>`,
  /** Юность: снимок уходит за край экрана, годы стоят рядом. */
  "bs-learned": (c, s) => `<div class="bs-edge"><div class="bs-years"><h2 class="head">${w(c, s.title)}</h2><dl>${rows(s.own).map((r) => `<div><dt>${w(c, r.label)}</dt><dd>${w(c, r.text)}</dd></div>`).join("")}</dl></div><figure>${picture(c, s.media!, "(max-width: 734px) 100vw, 46vw")}</figure></div>`,
  /** Его гуру: снимок и его собственное слово о нём. */
  "bs-guru": (c, s) => `<div class="bs-saint"><figure class="card">${picture(c, s.media!, "(max-width: 734px) 88vw, 620px")}</figure><div class="bs-given">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><div class="rise">${verse(c, s.cite!)}</div></div></div>`,
  /** Обет: миллиард загорается разряд за разрядом. */
  "bs-vow": (c, s) => `<div class="bs-hold"><p class="bs-sum" aria-label="1 000 000 000">${["1", "000", "000", "000"].map((x, i) => `<span style="--a:${10 + i * 7}%;--b:${20 + i * 7}%">${x}</span>`).join(" ")}</p><div class="bs-hut"><figure>${picture(c, s.media!, "(max-width: 734px) 60vw, 420px")}</figure><div>${date(c, s)}<h2 class="tale">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div></div></div>`,
  /** Наставление отца: четыре его слова, напротив каждого то, что по нему сделано. */
  "bs-will": (c, s) => `<figure class="bs-kin">${picture(c, s.media!, "(max-width: 734px) 100vw, 900px")}${note(c, s.note)}</figure><div class="wrap narrow"><h2 class="head">${w(c, s.title)}</h2></div><ol class="bs-words">${(s.own!.done as Row[]).map((r, i) => `<li><p class="bs-ask">${quoted(c, s.cites![i])}</p><div class="bs-done"><b>${w(c, r.label)}</b><p>${w(c, r.text)}</p></div></li>`).join("")}</ol><div class="bs-from-whom">${by(c, s.cites![0])}</div>`,
  /** Посох: он стоит во весь рост, шаги 1918 и 1920 годов проходят рядом. */
  "bs-staff": (c, s) => `<div class="bs-stand"><figure>${picture(c, s.media!, "(max-width: 734px) 88vw, 40vw")}</figure><div><div class="bs-first">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2></div><ol>${rows(s.own).map((r) => `<li class="rise"><b>${w(c, r.label)}</b><p>${w(c, r.text)}</p></li>`).join("")}</ol></div></div>`,
  /** Санкиртана: взгляд идёт вдоль ряда лиц. */
  "bs-crowd": (c, s) => `<div class="wrap narrow"><h2 class="head">${w(c, s.title)}</h2></div><div class="bs-walk"><figure><div class="bs-pan">${picture(c, s.media!, "(max-width: 734px) 165vw, 1000px")}</div>${note(c, s.note)}</figure></div>`,
  /** Печать: первый лист выходит из станка. */
  "bs-press": (c, s) => `<div class="bs-shop"><div class="bs-out"><div class="bs-slot">${picture(c, s.media!, "(max-width: 734px) 80vw, 520px")}</div><p class="bs-note">${w(c, s.note)}</p></div><div><h2 class="head">${w(c, s.title)}</h2><ol class="bs-papers">${rows(s.own).map((r) => `<li><i>${w(c, r.label)}</i><b>${w(c, r.text)}</b></li>`).join("")}</ol></div></div><div class="bs-write"><figure class="card">${picture(c, s.pics![0], "(max-width: 734px) 88vw, 620px")}</figure><div class="rise">${verse(c, s.cite!)}</div></div>`,
  /** Храм поднимается снизу вверх, как его строили. */
  "bs-temple": (c, s) => `<div class="bs-raise"><figure>${picture(c, s.media!, "(max-width: 734px) 100vw, 50vw")}</figure><div>${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div></div>`,
  /** Следы: восемь камней идут как шаги, слева и справа. */
  "bs-feet": (c, s) => `<div class="bs-stone"><figure>${picture(c, s.media!, "(max-width: 734px) max(118vw, 128vh), 1100px")}${credit(c, s)}</figure><div class="wrap narrow"><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div></div><ol class="bs-steps">${(s.own!.steps as { name: Words; when: Words; where?: Words }[]).map((x) => `<li><h3>${w(c, x.name)}</h3><p class="bs-when">${w(c, x.when)}</p>${x.where ? `<p>${w(c, x.where)}</p>` : ""}</li>`).join("")}</ol>`,
  /** Йогапитха: взгляд поднимается от входа к вершине. */
  "bs-yoga": (c, s) => `<div class="bs-birth"><figure><div class="bs-up">${picture(c, s.media!, "(max-width: 734px) max(200vw, 130vh), 1200px")}</div>${credit(c, s)}</figure><div class="bs-spire">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><dl class="bs-built">${rows(s.own).map((r) => `<div><dt>${w(c, r.label)}</dt><dd>${w(c, r.text)}</dd></div>`).join("")}</dl><p class="bs-note bs-origin">${w(c, s.own!.from as Words)}</p></div>`,
  /** Письмо: слова загораются одно за другим. */
  "bs-letter": (c, s) => `<div class="bs-mail">${date(c, s)}<h2 class="tale">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p><blockquote><p>${letter(c, s.cite!)}</p>${by(c, s.cite!)}</blockquote><p class="lead bs-since">${w(c, s.note)}</p><p><a class="pill quiet" href="${near(c.lang, "/movement")}">${w(c, s.play)}</a></p></div>`,
  /** Шестьдесят четыре: число и края, под ними весь список. */
  "bs-places": (c, s) => `<div class="wrap"><div class="bs-count"><h2><b>${w(c, s.title)}</b> <span>${w(c, s.text)}</span></h2></div><details class="bs-all"><summary><span class="pill quiet">${w(c, s.play)}</span></summary><div class="bs-lands">${maths.map((x) => `<section><h3>${w(c, x.land)}</h3><ul>${x.list.map((m) => `<li><span>${w(c, m.name)}${m.where ? `<small>${w(c, m.where)}</small>` : ""}</span>${m.year ? `<i>${m.year}</i>` : ""}</li>`).join("")}</ul></section>`).join("")}</div></details></div>`,
  /** Автомобиль: взгляд подходит к нему. */
  "bs-car": (c, s) => `<div class="bs-ride-on"><figure><div class="bs-window">${picture(c, s.media!, "(max-width: 734px) 150vw, 1300px")}</div></figure><div class="bs-side"><h2 class="tale">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div></div>`,
  /** Европа: два снимка уступом и его слово уезжающим. */
  "bs-west": (c, s) => {
    const n = (s.own?.pics ?? []) as Words[];
    return `<div class="bs-sea"><div class="bs-west-a"><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><figure class="bs-west-b">${picture(c, s.media!, "(max-width: 734px) 100vw, 62vw")}${note(c, n[0])}</figure><figure class="bs-west-c">${picture(c, s.pics![0], "(max-width: 734px) 70vw, 34vw")}${note(c, n[1])}</figure><div class="bs-west-d rise">${verse(c, s.cite!)}</div></div>`;
  },
  /** Последние наставления: строки сходятся с двух сторон в одну. */
  "bs-last": (c, s) => {
    const q = c.p.sources[s.cite!], t = q.text[c.lang], k = q.key![c.lang], i = t.indexOf(k), j = t.indexOf(":");
    const parts = [opening(c.lang) + t.slice(0, i).trim(), k, t.slice(i + k.length, j + 1).trim(), closed(t.slice(j + 1).trim(), c.lang)];
    return `<div class="bs-hold"><blockquote><p>${parts.map((x, n) => `<span${n === 1 ? ' class="hot"' : ""}>${set(x, c.lang)}</span>`).join(" ")}</p>${by(c, s.cite!)}</blockquote></div>`;
  },
  /** Ученики по годам. */
  "bs-roll": (c, s) => {
    const years = [...new Set(people.dated.map((x) => x.year))];
    return `<div class="wrap narrow"><h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p></div><div class="bs-book">${years.map((y) => `<section><h3>${y}</h3><ul>${people.dated.filter((x) => x.year === y).map((x) => person(c, x)).join("")}</ul></section>`).join("")}<details class="bs-rest"><summary><span class="pill quiet">${w(c, s.play)}: ${people.rest.length}</span></summary><ul>${people.rest.map((x) => person(c, x)).join("")}</ul></details></div>`;
  },
  /** «Твой» и «мой» учитель: одна мысль перед ветвями. */
  "bs-one": (c, s) => `<div class="rise">${verse(c, s.cite!)}</div>`,
  /** Ветви: один поток идёт сверху вниз, от него отходят матхи учеников и их преемники до наших дней. */
  "bs-stream": (c, s) => `<div class="wrap narrow"><h2 class="head">${w(c, s.title)}</h2><div class="rise">${verse(c, s.cites![0])}</div></div><figure class="bs-matha">${picture(c, s.media!, "(max-width: 734px) 100vw, 1080px")}${credit(c, s)}</figure><ol class="bs-river">${branches.map((b) => `<li><p class="date">${[b.year, b.where && w(c, b.where)].filter(Boolean).join(". ")}</p><h3>${w(c, b.name)}</h3><p class="bs-from">${b.id === "caitanya" || b.id === "mission" || b.id === "iskcon" ? "" : `<small>${w(c, / and /.test(b.founder.en) ? SAY.founders : SAY.founder)}</small>`}${w(c, b.founder)}</p>${b.line.length ? `<div class="bs-line"><small>${w(c, b.id === "caitanya" || b.id === "mission" ? SAY.line : SAY.after)}</small><ul>${b.line.map((x) => `<li>${w(c, x.name)}${x.years ? ` <i>${w(c, x.years)}</i>` : ""}</li>`).join("")}</ul></div>` : ""}<p class="bs-now">${w(c, b.now)}</p></li>`).join("")}</ol><div class="wrap narrow rise">${verse(c, s.cites![1])}</div>`,
  /** Год за годом: четыре поры его жизни, каждая раскрывается. */
  "bs-life": (c, s) => `<div class="wrap narrow"><h2 class="head">${w(c, s.title)}</h2></div><div class="bs-ages">${life.map((a, i) => `<details${i ? "" : " open"}><summary><span><b>${a.years}</b><i>${w(c, a.name)}</i></span>${PLUS}</summary><dl>${a.list.map((x) => `<div><dt>${w(c, x.when)}</dt><dd>${w(c, x.text)}</dd></div>`).join("")}</dl></details>`).join("")}</div>`,
  /** Уход: последние часы, слово и его самадхи. */
  "bs-close": (c, s) => `<div class="wrap narrow">${date(c, s)}<h2 class="head">${w(c, s.title)}</h2><p class="lead">${w(c, s.text)}</p><ol class="bs-hours">${rows(s.own).map((r) => `<li><b>${w(c, r.label)}</b><p>${w(c, r.text)}</p></li>`).join("")}</ol><div class="bs-flame rise">${verse(c, s.cite!)}</div></div><figure class="bs-samadhi">${picture(c, s.media!, "(max-width: 734px) 206vw, 100vw")}${credit(c, s)}</figure>`,
};
