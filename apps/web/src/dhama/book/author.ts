import { url } from "../../routes";
import { at, twins, type Lang } from "../langs";
import { globalBar, localBar, nextBar, footBar, type Menu } from "../menu/menu";
import { articles } from "../editorial/notes";
import { sClassLabel } from "./s-class";
import data from "./author.json";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
/** Только набор видимого текста страницы автора: пробелы и дефисы остаются в
 * исходном виде. Объединяем короткое слово со следующим; длинные слова не
 * склеиваем в одну строку. Метаданные и доступные имена по-прежнему из esc(). */
function authorWords(text: string, l: Lang): string {
  if (l !== "ru" && l !== "en") return esc(text);
  const tokens = text.match(/\S+|\s+/gu) ?? [];
  const small = (s: string) => l === "ru" && /^[«“(\[]*(?:[А-Яа-яЁё]|на|по|из|от|до|за|не|для|при|над|под|без|Е\.[СМ]\.)$/iu.test(s);
  const hyphenated = (s: string) => /[\p{L}\p{M}\d][-\u2011][\p{L}\p{M}\d]/u.test(s) && s.length <= 24;
  const keep = (s: string) => `<span class="dasa-word-unit">${esc(s)}</span>`;
  let out = "";
  for (let i = 0; i < tokens.length; i++) {
    const first = tokens[i];
    if (small(first) && i + 2 < tokens.length && /^ +$/.test(tokens[i + 1])) {
      let j = i + 2, group = first + tokens[i + 1] + tokens[j];
      while (small(tokens[j]) && j + 2 < tokens.length && /^ +$/.test(tokens[j + 1]) && group.length + tokens[j + 2].length + 1 <= 16) {
        group += tokens[j + 1] + tokens[j + 2]; j += 2;
      }
      if (group.length <= 16 || (j === i + 2 && group.length <= 26)) { out += keep(group); i = j; continue; }   // одно короткое слово со следующим держится всегда
    }
    out += hyphenated(first) ? keep(first) : esc(first);
  }
  return out;
}
const channel = "https://t.me/anudasa";
/** Ссылка у вайшнава названа тем, что откроется, а не одним годом (закон 16.4). */
const MET: Record<Lang, string> = { en: "First meeting", ru: "Первая встреча", hi: "प्रथम भेंट", bn: "প্রথম সাক্ষাৎ" };
const WHAT: Record<string, Record<Lang, string>> = {
  guru: MET, ananda: { en: "Meeting at Rādhā Kuṇḍa", ru: "Встреча у Радха Кунды", hi: "राधा कुण्ड पर भेंट", bn: "রাধাকুণ্ডে সাক্ষাৎ" },
  audarya: { en: "Lectures", ru: "Лекции", hi: "प्रवचन", bn: "প্রবচন" }, vraja: { en: "The course in Kyiv", ru: "Курс в Киеве", hi: "कीव में पाठ्यक्रम", bn: "কিয়েভে পাঠক্রম" },
  jisnu: { en: "The instruction to write", ru: "Наставление писать", hi: "लिखने का निर्देश", bn: "লেখার নির্দেশ" }, pavana: { en: "The āśrama", ru: "Ашрам", hi: "आश्रम", bn: "আশ্রম" },
  vamana: { en: "The Deity of Kṛṣṇa", ru: "Божество Кришны", hi: "कृष्ण का श्रीविग्रह", bn: "কৃষ্ণের শ্রীবিগ্রহ" }, sulocana: { en: "Years in Vṛndāvana", ru: "Годы Вриндавана", hi: "वृन्दावन के वर्ष", bn: "বৃন্দাবনের বছরগুলি" },
  dhanurdhara: { en: "The account of Mahābhāva Dhāma", ru: "Рассказ о Махабхава Дхаме", hi: "महाभाव धाम का वृत्तान्त", bn: "মহাভাব ধামের বিবরণ" },
};
const visit = "https://wavesofdevotion.com/2025/03/31/monday-morning-greetings-2025-14-mahabhava-dhama/";
export function authorPage(l: Lang, css: string, js: string) {
  const txt = (a: Record<Lang, string>) => esc(a[l]);
  const words = (a: Record<Lang, string>) => authorWords(a[l], l);
  const places = data.nav.map(x => ({ label: x.text[l], href: "#" + x.id }));
  const menu: Menu = { l, here: "dasa", name: "dāsa", places };
  const meta: Partial<Record<Lang, string>> = {"en": "Gaurāṅga Nāma dāsa: a timeline of his life and service, books and notes, encounters with Vaiṣṇavas, and a glimpse of Gaurāṅga Līlā in Mahābhāva Dhāma.", "ru": "Хронология Гауранга Нама дасы, его книги и заметки, встречи с вайшнавами и путь служения в Махабхава Дхаме. Попытка взглянуть на Гауранга Лилу."};
  const name = txt(data.name), desc = esc(meta[l] ?? data.lead[l]), canonical = url(at(l, "dasa"));
  const heading = (i: number) => `<h2 class="t-title" id="${data.nav[i].id}">${words(data.nav[i].text)}</h2>`;
  const link = (href: string, label: string) => `<a class="out" href="${esc(href)}">${label}<span aria-hidden="true">↗</span></a>`;
  const history = at(l, "history");
  const people = data.people.map(x => {
    const story = data.company.find(c => c.id === x.id)!;
    const year = ({ guru: 2008, audarya: 2007, vraja: 2008, jisnu: 2008, pavana: 2010, vamana: 2014, sulocana: 2014, ananda: 2014, dhanurdhara: 2025 } as Record<string, number>)[x.id];
    return `<li id="person-${x.id}"><h3 class="t-sub">${words(x.text)}</h3><p>${words(story.text)}</p>${link(x.id === "dhanurdhara" ? visit : "#y" + year, esc(WHAT[x.id][l] + ", " + year))}</li>`;
  }).join("");
  const years = (data.years as { id: number | string; to?: number; label?: Record<Lang, string>; text: Record<Lang, string>; also?: Record<Lang, string>[] }[]).map(x => {
    const refs: Record<string, string> = { 2007: "#person-audarya", 2008: channel + "/678", 2009: "#person-guru", 2010: "#person-pavana", 2011: "#book-2011", 2014: "#book-2014", 2016: "#notes", 2017: channel + "/646", 2019: "#person-ananda", 2025: visit, 2026: channel + "/1027" };
    const ref = x.to ? "" : refs[x.id];
    const when = x.label ? txt(x.label) : x.to ? `${x.id}–${x.to}` : String(x.id);
    // Без источника на странице год стоит словом, не ссылкой.
    const head = ref ? `<a class="t-sub" href="${ref}">${when}<span aria-hidden="true"> ›</span></a>` : `<strong class="t-sub">${when}</strong>`;
    return `<li id="y${x.id}${x.to ? "-" + x.to : ""}">${head}<div>${[x.text, ...(x.also ?? [])].map(e => `<p>${words(e)}</p>`).join("")}</div></li>`;
  }).join("");
  const notes = l === "ru" ? articles.map(x => {
    const day = new Date(x.date+"T00:00:00Z").toLocaleDateString("ru",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
    return `<li><a href="${at(l, "dasa/" + x.slug)}"><time class="t-card" datetime="${x.date}">${day}</time><strong class="t-sub">${authorWords(x.translations.ru.title, l)}</strong><span aria-hidden="true">›</span></a></li>`;
  }).join("") : data.notes.map(x => {
    const [day,post]=x.id.split("/");
    const when = new Date(day+"T00:00:00Z").toLocaleDateString(l,{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
    return `<li><a href="${channel}/${post}"><time class="t-card" datetime="${day}">${when}</time><strong class="t-sub">${words(x.text)}</strong><span aria-hidden="true">↗</span></a></li>`;
  }).join("");
  const books = data.books.map(x => `<li id="book-${x.id}"><time class="t-card">${x.id}</time><h3 class="t-title2">${link(x.id === 2011 ? at(l,"gauranga-book") : channel + "/759", l === "ru" ? `<span>${words(x.text)}</span>` : txt(x.text))}</h3>${x.id===2014 ? "<p>"+words(data.heart)+"</p>" : ""}</li>`).join("");
  return `<!doctype html><html lang="${l}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${name} · Mahābhāva Dhāma</title><meta name="description" content="${desc}"><meta name="robots" content="noindex, nofollow, noarchive">
<link rel="canonical" href="${canonical}">${twins("dasa").map(([tag,path])=>`<link rel="alternate" hreflang="${tag}" href="${url(path)}">`).join("")}
<meta property="og:type" content="profile"><meta property="og:url" content="${canonical}"><meta property="og:title" content="${name}"><meta property="og:description" content="${desc}"><meta property="og:image" content="${url("/share/dasa.jpg")}">
<link rel="stylesheet" href="${css}"><link rel="icon" href="/favicon.svg"></head>
<body class="dhs">${globalBar(menu)}${localBar(menu)}
<main class="journal dasa-author">
<header><h1 class="t-hero">${words(data.name)}</h1><p class="t-sub2">${words(data.lead)}</p>
<nav aria-label="${name}">${places.map(p=>`<a class="t-card" href="${p.href}">${esc(p.label)}</a>`).join("")}</nav></header>
<section>${heading(0)}<ol class="years">${years}</ol>${link(history, txt(data.more))}</section>
<section>${heading(1)}<ul class="notes">${notes}</ul>${link(channel,txt(data.channel))}</section>
<section>${heading(2)}<ul class="shelf">${books}<li id="book-2016"><time class="t-card">2016</time><h3 class="t-title2">${link(at(l,"s-class"),l === "ru" ? `<span>${authorWords(sClassLabel(l), l)}</span>` : sClassLabel(l))}</h3></li></ul></section>
<section>${heading(3)}<ul class="company">${people}</ul></section>
</main>${nextBar(menu)}${footBar(menu)}<script src="${js}" defer></script></body></html>`;
}
