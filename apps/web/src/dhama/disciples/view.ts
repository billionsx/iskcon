// @ts-nocheck
/* Список учеников: одна разметка для сборки (build.ts, первый год сразу в странице) и для браузера (client.js, остальные годы и поиск).
   Файл без типов нарочно: сборка кладёт его текст в страницу, сняв слово export. */

/** D.p — ученики по порядку: [имя, окончание 0…3, дата, место, подробности]; D.at — места; D.l — язык; D.w — слова страницы. */
export function makeView(D) {
  const W = D.w, L = D.l, ru = L === "ru", indic = L === "hi" || L === "bn", esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"), nb = "\u00a0";
  const MON = L === "hi" ? ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"] : L === "bn" ? ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"] : ru ? ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"] : ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const OF = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  const SHORT = L === "hi" ? ["जन", "फ़र", "मार्च", "अप्रै", "मई", "जून", "जुल", "अग", "सितं", "अक्टू", "नवं", "दिसं"] : L === "bn" ? ["জানু", "ফেব্রু", "মার্চ", "এপ্রি", "মে", "জুন", "জুলা", "আগ", "সেপ্টে", "অক্টো", "নভে", "ডিসে"] : MON.map((x) => x.slice(0, 3));
  const END = L === "hi" ? ["", "दास", "देवी दासी", "दासी"] : L === "bn" ? ["", "দাস", "দেবী দাসী", "দাসী"] : ru ? ["", "дас", "деви даси", "даси"] : ["", "dāsa", "devī dāsī", "dāsī"];
  const low = (s) => s[0].toLowerCase() + s.slice(1);
  const num = (n) => (ru ? String(n).replace(/\B(?=(\d{3})+$)/g, nb) : n.toLocaleString("en-US") + (L === "bn" ? "টি" : ""));
  const many = (n) => (ru ? (n % 10 === 1 && n % 100 !== 11 ? "имя" : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? "имени" : "имён") : L === "hi" ? "नाम" : L === "bn" ? "নাম" : n === 1 ? "name" : "names");
  /** Дата словами ровно той точности, какая известна: день, месяц или год. */
  const say = (d) => { const [y, m, k] = d.split("-"); if (!m) return ru ? y + nb + "год" : y; if (!k) return MON[m - 1] + (ru ? " " + y + nb + "года" : " " + y); return ru ? +k + nb + OF[m - 1] + " " + y + nb + "года" : indic ? +k + nb + MON[m - 1] + " " + y : MON[m - 1] + nb + +k + ", " + y; };
  const dayOf = (d) => { const [, m, k] = d.split("-"); return ru ? +k + nb + OF[m - 1] : indic ? +k + nb + MON[m - 1] : MON[m - 1] + nb + +k; };
  const full = (p) => p[0] + (p[1] ? " " + END[p[1]] : ""), where = (p) => (p[3] < 0 ? "" : D.at[p[3]]);
  const name = (i) => { const p = D.p[i]; return `<li><button type="button" data-i="${i}">${esc(p[0])}${p[1] ? ` <i>${END[p[1]].replace(" ", nb)}</i>` : ""}</button></li>`; };
  const cmp = new Intl.Collator(L, { sensitivity: "base" }).compare;
  const block = (head, side, ids, h) => `<div class="g"><div class="w">${head ? `<${h}>${esc(head)}</${h}>` : ""}${side ? `<span>${esc(side)}</span>` : ""}</div><ul>${ids.map(name).join("")}</ul></div>`;
  /** Месяцы внутри выбранных имён; внутри месяца сначала обряды по дням, за ними места по алфавиту. */
  const months = (ids, one, level) => {
    const by = new Map(); for (const i of ids) { const k = D.p[i][2].slice(0, 7); (by.get(k) || by.set(k, []).get(k)).push(i); }
    return [...by].map(([k, list]) => {
      const sets = new Map(); for (const i of list) { const p = D.p[i], x = p[4], key = (x.day ? p[2] : "9") + "|" + p[3] + "|" + (x.q ? 1 : 0); (sets.get(key) || sets.set(key, []).get(key)).push(i); }
      const rows = [...sets].map(([key, xs]) => { const p = D.p[xs[0]]; return { day: p[4].day ? p[2] : "", at: where(p) || W.noPlace, last: p[3] < 0, q: p[4].q, xs }; });
      rows.sort((a, b) => (a.day && b.day ? (a.day < b.day ? -1 : a.day > b.day ? 1 : cmp(a.at, b.at)) : a.day ? -1 : b.day ? 1 : a.last - b.last || cmp(a.at, b.at) || (a.q ? 1 : -1)));
      const title = k.length === 7 ? (one ? MON[k.slice(5) - 1] : say(k)) : k ? (one ? W.noMonth : say(k)) : W.undated;
      const lines = level === "place" ? rows.map((r) => block(r.day ? dayOf(r.day) : k ? title : "", r.q ? W.unsure : "", r.xs, "h3")) : rows.map((r) => block(r.at, r.day ? dayOf(r.day) : r.q ? W.unsure : "", r.xs, "h4"));
      return level === "place" ? lines.join("") : `<section class="m" id="m${k}" style="--h:${Math.round(rows.reduce((n, r) => n + 60 + r.xs.length * 16, 90))}px"><h3>${esc(title)}</h3>${lines.join("")}</section>`;
    }).join("");
  };
  const head = (title, n, extra) => `<header><h2 tabindex="-1">${esc(title)}</h2><p>${num(n)} ${many(n)}</p>${extra || ""}</header>`;
  const YEARS = [...new Set(D.p.map((p) => p[2].slice(0, 4)))].filter((y) => y > "1965").sort();
  /** Год целиком. С 1966 годом стоит и 1953: первый ученик Шрилы Прабхупады в Индии. */
  const year = (y) => {
    const pick = (v) => D.p.map((p, i) => i).filter((i) => D.p[i][2].slice(0, 4) === v); const ids = pick(y);
    if (!y) return head(W.undated, ids.length) + months(ids, true).replace(/<h3>.*?<\/h3>/, "");
    const nx = YEARS[YEARS.indexOf(y) + 1], go = `<p class="go-on"><button type="button" class="pill" data-y="${nx || ""}">${W.next} ${nx || low(W.undated)}</button></p>`;
    if (y === "1966") { const a = pick("1953"); return `<div class="first">${a.length ? head("1953", a.length) + months(a, true).replace(/<h3>.*?<\/h3>/, "") : ""}${head(y, ids.length)}${months(ids, true)}</div>${go}`; }
    const ms = [...new Set(ids.map((i) => D.p[i][2].slice(5, 7)))].filter(Boolean);
    const jump = ms.length > 3 ? `<nav aria-label="${esc(y)}">${ms.map((m) => `<a href="#m${y}-${m}">${SHORT[m - 1]}</a>`).join("")}</nav>` : "";
    return head(y, ids.length, jump) + months(ids, true) + go;
  };
  /** Место целиком: годы по порядку. */
  const place = (k) => {
    const ids = D.p.map((p, i) => i).filter((i) => D.p[i][3] === k), ys = [...new Set(ids.map((i) => D.p[i][2].slice(0, 4)))].sort((a, b) => (a || "9999") - (b || "9999"));
    return head(D.at[k], ids.length) + ys.map((y) => `<section class="m" style="--h:300px"><h3>${y || esc(W.undated)}</h3>${months(ids.filter((i) => D.p[i][2].slice(0, 4) === y), true, "place")}</section>`).join("");
  };
  /** Когда и где, одной строкой: для найденных имён. */
  const line = (p) => [p[2] ? say(p[2]) : W.noDate, where(p) + (p[4].q ? `, ${W.unsure}` : "")].filter((x) => x && !x.startsWith(",")).join(" · ");
  const hit = (i) => `<li><button type="button" data-i="${i}"><b>${esc(full(D.p[i]))}</b><span>${esc(line(D.p[i]))}</span></button></li>`;
  /** Карточка одного ученика: сведения с одним источником сгруппированы под общей ссылкой. */
  const card = (i) => {
    const p = D.p[i], x = p[4], letter = (d) => `${W.letter} ${say(d)}`, rows = [];
    const how = (k, d) => (k === "c" ? W.dayKnown : k === "l" ? letter(d) : "");
    rows.push([W.first, p[2] ? say(p[2]) : W.noDate, x.day ? W.dayKnown : x.l ? letter(x.l) : p[2].length === 7 ? W.monthKnown : p[2] ? W.yearKnown : ""]);
    rows.push([W.place, where(p) || W.noPlace, x.q ? W.unsure : ""]);
    if (x.s2) rows.push([W.second, x.s2[1] === "l" ? say(x.s2[0].slice(0, 7)) : say(x.s2[0]), how(x.s2[1], x.s2[0])]);
    if (x.s3) rows.push([W.sannyasa, x.s3[2], x.s3[0] ? (x.s3[1] === "b" ? `${W.before} ${ru ? x.s3[0] + nb + "год" : x.s3[0]}` : x.s3[1] === "l" ? letter(x.s3[0]) : ru ? low(say(x.s3[0])) : say(x.s3[0])) : ""]);
    const sources = new Map();
    for (const fact of D.profiles?.[i] || []) {
      rows.push([fact.label, fact.date ? say(fact.date) + " · " + fact.value : fact.value, ""]);
      sources.set(fact.url, fact.source);
    }
    const refs = [...sources].map(([url, title]) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`).join("");
    return `<h2 id="who-name">${esc(p[0])}${p[1] ? ` <i>${END[p[1]].replace(" ", nb)}</i>` : ""}</h2><dl>${rows.map(([a, b, c]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}${c ? `<small>${esc(c)}</small>` : ""}</dd></div>`).join("")}</dl>${refs}`;
  };
  return { year, place, hit, card, num, many, full, line, YEARS };
}

/**
 * Имя без различий, которые человек не замечает: Krishna, Kṛṣṇa, Krsna и Кришна сходятся в одно написание. Кириллица переводится в латиницу.
 */
export function fold(s) {
  const C = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "j", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "ph", х: "h", ц: "ts", ч: "c", ш: "s", щ: "s", ъ: "", ы: "i", ь: "", э: "e", ю: "yu", я: "ya" };
  return s.toLowerCase().normalize("NFC").replace(/[а-яё]/g, (c) => C[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’'`-]/g, "")
    .replace(/dj/g, "j").replace(/sh/g, "s").replace(/ch/g, "c").replace(/w/g, "v").replace(/x/g, "ks").replace(/ee/g, "i").replace(/oo/g, "u").replace(/jn|gy|gj/g, "gi").replace(/f/g, "p").replace(/([bcdgjkpt])h/g, "$1").replace(/ri/g, "r").replace(/y/g, "i").replace(/ii+/g, "i").replace(/([a-z])\1+/g, "$1").replace(/m(?=[kgcjtdsh])/g, "n");
}
