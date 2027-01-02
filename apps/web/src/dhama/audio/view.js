/* Слова и строки записей: одна разметка для сборки (build.ts) и для браузера (client.js). Запись:
   [0 адрес, 1 файл, 2 собрание, 3 дата, 4 место, 5 стих или песня, 6 тема по-русски, 7 секунды, 8 байты]. */
export function makeView(l, P, S, C, base) {
  const ru = l === "ru", i = ru ? 1 : 0, nb = "\u00a0", esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const OF = ru ? "января февраля марта апреля мая июня июля августа сентября октября ноября декабря".split(" ") : "January February March April May June July August September October November December".split(" ");
  const MON = ru ? "Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь".split(" ") : OF;
  const many = (n) => n + nb + (ru ? (n % 10 === 1 && n % 100 !== 11 ? "запись" : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? "записи" : "записей") : n === 1 ? "recording" : "recordings");
  const date = (d) => { const [y, m, k] = d.split("-"); return !y ? "" : !m ? y : !k ? MON[m - 1] + " " + y : ru ? +k + nb + OF[m - 1] + " " + y : OF[m - 1] + nb + +k + ", " + y; };
  const place = (r) => (P[r[4]] ? P[r[4]][1 - i] : "");
  const long = (s) => { const h = Math.floor(s / 3600), m = Math.max(1, Math.round((s % 3600) / 60)); return h ? h + nb + (ru ? "ч" : "h") + (m ? nb + m + nb + (ru ? "мин" : "min") : "") : m + nb + (ru ? "мин" : "min"); };
  const clock = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), t = String(s % 60).padStart(2, "0"); return h ? h + ":" + String(m).padStart(2, "0") + ":" + t : m + ":" + t; };
  const size = (b) => (b ? (b / 1048576).toFixed(b < 10485760 ? 1 : 0).replace(".", ru ? "," : ".") + nb + (ru ? "МБ" : "MB") : "");
  const LILA = ru ? { adi: "Ади-лила", madhya: "Мадхья-лила", antya: "Антья-лила" } : { adi: "Ādi-līlā", madhya: "Madhya-līlā", antya: "Antya-līlā" };
  const texts = (v) => (ru ? (/[–]/.test(v) ? "тексты " : "текст ") : /[–]/.test(v) ? "Texts " : "Text ") + v;
  const chapter = (n) => (ru ? "глава " : "Chapter ") + n, up = (s) => s[0].toUpperCase() + s.slice(1);
  /** Место стиха словами: «Глава 16, текст 3», «Мадхья-лила, глава 20, тексты 137–138». */
  const verse = (r) => { const v = r[5], c = r[2]; if (!v) return ""; const p = v.split(".");
    if (c === "sri-isopanisad") return (ru ? "Мантра " : "Mantra ") + v;
    if (c === "nectar-of-devotion") return v === "preface" ? (ru ? "Предисловие" : "Preface") : v === "intro" ? (ru ? "Введение" : "Introduction") : up(chapter(v));
    if (c === "caitanya-caritamrta") return LILA[p[0]] + ", " + chapter(p[1]) + ", " + texts(p.slice(2).join("."));
    if (c.startsWith("srimad")) return p[2] ? up(chapter(p[1])) + ", " + texts(p[2]) : up(chapter(p[1]));
    return up(chapter(p[0])) + ", " + texts(p.slice(1).join(".")); };
  /** Короткая запись стиха рядом с именем книги: «1.16.3», «Мадхья-лила 20.137–138». */
  const ref = (r) => { const v = r[5]; if (!v || S[v]) return ""; if (r[2] === "caitanya-caritamrta") { const p = v.split("."); return LILA[p[0]] + " " + p.slice(1).join("."); } return /^\d/.test(v) && r[2] !== "nectar-of-devotion" && r[2] !== "sri-isopanisad" ? v : verse(r).replace(/^./, (x) => (ru ? x.toLowerCase() : x)); };
  const one = { "morning-walks": ["Morning Walk", "Утренняя прогулка"], conversations: ["Conversation", "Беседа"], lectures: ["Lecture", "Лекция"], festivals: ["Festival Lecture", "Лекция на празднике"], interviews: ["Interview", "Интервью"], "sri-isopanisad": ["Invocation", "Обращение"] };
  const nth = (r) => (/-(\d+)$/.exec(r[0]) || [])[1];
  const title = (r) => { const s = S[r[5]]; if (s) return s[1 - i]; if (ru && r[6]) return r[6]; return verse(r) || (one[r[2]] ? one[r[2]][i] : C[r[2]][i]); };
  const coll = (r) => C[r[2]][i] + (C[r[2]][2] ? ", " + (ru ? C[r[2]][3].toLowerCase() : C[r[2]][2]) : "");
  /** Имя книги со стихом целиком: «Шримад-Бхагаватам 1.16.3»; у остальных записей имя собрания. */
  const work = (r) => C[r[2]][i] + (ref(r) ? (r[2] === "sri-isopanisad" || r[2] === "nectar-of-devotion" ? ", " : " ") + ref(r) : "");
  const sub = (r, where) => { if (S[r[5]]) return (ru ? "Запись " : "Recording ") + nth(r); const a = [];
    if (where === "coll") { if (C[r[2]][4] === "book" && r[6] && ru) a.push(ref(r)); a.push(date(r[3]), place(r)); } else if (where === "year") a.push(work(r), place(r)); else if (where === "place") a.push(work(r), date(r[3])); else a.push(work(r), date(r[3]), place(r));
    return a.filter(Boolean).join(" · "); };
  const href = (r) => base + "/" + r[0], url = (r) => "/audio/" + r[1].split("/").map(encodeURIComponent).join("/") + "?v=2";
  const cover = (id, full) => "/media/sp-archive/" + (full ? "full" : "small") + "/" + id + ".webp";
  const art = (r) => cover(C[r[2]][5]), focus = (r) => C[r[2]][6] || "50% 50%";
  const W = ru ? { play: "Слушать", more: "Ещё" } : { play: "Play", more: "More" };
  const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 2.3v11.4c0 .6.6.9 1.1.6l9-5.7c.5-.3.5-.9 0-1.2l-9-5.7c-.5-.3-1.1 0-1.1.6z"/></svg>', DOTS = '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="8.5" cy="14" r="1.7"/><circle cx="14" cy="14" r="1.7"/><circle cx="19.5" cy="14" r="1.7"/></svg>';
  const attr = (r) => ' data-id="' + esc(r[0]) + '" data-f="' + esc(r[1]) + '"';
  /** Строка списка, как в альбоме Apple Music: номер, имя, вторая строка, длительность, «Ещё». */
  const row = (r, n, where) => '<li class="au-row"' + attr(r) + '><button type="button" class="au-n" aria-label="' + esc(W.play + ": " + title(r)) + '"><span>' + n + "</span>" + PLAY + '<i aria-hidden="true"><b></b><b></b><b></b></i></button><a class="au-t" href="' + href(r) + '"><b>' + esc(title(r)) + "</b><span>" + esc(sub(r, where)) + '</span></a><em class="au-heart" aria-hidden="true"></em><time>' + clock(r[7]) + '</time><button type="button" class="au-more" aria-haspopup="menu" aria-label="' + esc(W.more + ": " + title(r)) + '">' + DOTS + "</button></li>";
  /** Карточка в ряд, как выпуски на странице передачи Apple Music: снимок, дата, имя, две строки. */
  const lock = (r, note) => '<li class="au-lock"' + attr(r) + '><button type="button" class="au-pic" aria-label="' + esc(W.play + ": " + title(r)) + '"><img src="' + art(r) + '" alt="" loading="lazy" decoding="async" style="object-position:' + focus(r) + '"><i>' + PLAY + '</i></button><a class="au-t" href="' + href(r) + '"><small>' + esc(note || date(r[3]) || (S[r[5]] ? sub(r) : "")) + "</small><b>" + esc(title(r)) + "</b><span>" + esc([S[r[5]] ? "" : work(r), place(r), long(r[7])].filter(Boolean).join(" · ")) + '</span></a><button type="button" class="au-more" aria-haspopup="menu" aria-label="' + esc(W.more + ": " + title(r)) + '">' + DOTS + "</button></li>";
  return { ru, i, esc, many, date, place, long, clock, size, verse, ref, title, coll, work, sub, href, url, cover, art, focus, row, lock, chapter, up, nth, MON, OF, LILA, PLAY, DOTS };
}
