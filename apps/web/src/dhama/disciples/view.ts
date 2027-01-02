// @ts-nocheck
/* Список учеников: одна разметка для сборки (build.ts, первый год сразу в странице) и для браузера (client.js, остальные годы и поиск).
   Файл без типов нарочно: сборка кладёт его текст в страницу, сняв слово export. */

/** D.p — ученики по порядку: [имя, окончание 0…3, дата, место, подробности]; D.at — места; D.l — язык; D.w — слова страницы. */
export function makeView(D, selected = 0) {
  const manifested = selected === 4; if (manifested) selected = 0;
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
  const full = (p) => p[0] + (p[1] ? " " + END[p[1]] : "");
  // A letter is a documentary date, not the date of a performed ceremony.
  // A terminus ante quem and an undated record remain in the undated bucket.
  const initiation = (p, n) => {
    const x = p[4], e = x.e?.[n], raw = n === 1 ? [p[2], x.day ? "c" : ""] : x["s" + n];
    if (!raw) return null;
    const [date, kind, title] = raw, at = n === 1 ? p[3] : e?.p ?? -1;
    return { date, kind, title, at, q: n === 1 && x.q, urls: e?.u || [], letter: n === 1 ? x.l : kind === "l" ? date : "", order: kind === "b" ? "" : date };
  };
  const data = D.p.map(p => manifested && !p[4].dhama ? null : initiation(p, selected || 1));
  const ids = data.map((v,i) => v ? i : -1).filter(i => i >= 0);
  const where = (a) => a.at < 0 ? "" : D.at[a.at];
  const label = (a) => a.kind === "b" ? W.before + " " + say(a.date) : a.letter ? W.letter + " " + say(a.letter) : a.kind === "c" ? W.dayKnown : a.date.length === 7 ? W.monthKnown : a.date ? W.yearKnown : "";
  const summary = (a) => a.kind === "b" ? W.before + " " + (ru ? a.date + nb + "года" : say(a.date)) : a.date ? say(a.date) : W.noDate;
  const byYear = new Map(), byPlace = new Map();
  for (const i of ids) {
    const a = data[i], y = a.order.slice(0, 4);
    byYear.set(y, (byYear.get(y) || 0) + 1);
    if (a.at >= 0 || selected > 1) byPlace.set(a.at, (byPlace.get(a.at) || 0) + 1);
  }
  const years = [...byYear.keys()].filter(Boolean).sort(), places = [...byPlace].sort((a,b) => (a[0] < 0) - (b[0] < 0) || b[1] - a[1] || a[0] - b[0]);
  const placeName = k => k < 0 ? W.noPlace : D.at[k];
  const DEFAULT = manifested ? (years.includes("1966") ? "1966" : years[0] || "") : selected < 2 ? "1966" : years[0] || "";
  const yearCaption = y => y || (selected === 3 ? W.noEventYear : W.undated);
  const railYears = [...years, ...(byYear.has("") ? [""] : [])];
  const controls = (now = DEFAULT, mode = "y") => {
    const on = (m,k) => m === mode && String(k) === String(now) ? ' aria-current="true"' : "";
    const top = Math.max(1,...years.map(y => byYear.get(y)));
    const bars = years.map(y => `<li><button type="button" data-y="${y}"${on("y",y)} aria-label="${y}: ${num(byYear.get(y))} ${many(byYear.get(y))}"><b>${y}</b><span style="--v:${(byYear.get(y)/top).toFixed(4)}">${byYear.get(y)}</span></button></li>`).join("") + (byYear.has("") ? `<li class="last"><button type="button" class="none" data-y=""${on("y","")}><b>${esc(yearCaption(""))}</b><span>${byYear.get("")}</span></button></li>` : "");
    const at = places.map(([k,c]) => `<li><button type="button" data-p="${k}"${on("p",k)}>${esc(placeName(k))}<span>${c}</span></button></li>`).join("");
    const ry = railYears.map(y => `<button type="button" data-y="${y}"${on("y",y)}>${esc(yearCaption(y))}</button>`).join("");
    const rp = places.slice(0,24).map(([k]) => `<button type="button" data-p="${k}"${on("p",k)}>${esc(placeName(k))}</button>`).join("");
    return {bars, at, ry, rp};
  };
  const dhamaMark = p => { const id=p[4].dhama; if(!id)return ""; const href=D.dhamaPages?.[id], text=esc(p[1]>1?W.manifestedF:W.manifested); return href?`<a class="dhama-mark" href="${esc(href)}">${text}</a>`:`<span class="dhama-mark">${text}</span>`; };
  const name = (i) => { const p = D.p[i]; return `<li><button type="button" data-i="${i}" data-sp="${esc(D.p[i][4].id || "")}">${esc(p[0])}${p[1] ? ` <i>${END[p[1]].replace(" ", nb)}</i>` : ""}</button>${dhamaMark(p)}</li>`; };
  const cmp = new Intl.Collator(L, { sensitivity: "base" }).compare;
  const block = (head, side, ids, h) => `<div class="g"><div class="w">${head ? `<${h}>${esc(head)}</${h}>` : ""}${side ? `<span>${esc(side)}</span>` : ""}</div><ul>${ids.map(name).join("")}</ul></div>`;
  /** Месяцы внутри выбранных имён; внутри месяца сначала обряды по дням, за ними места по алфавиту. */
  const months = (listIds, one, level) => {
    const by = new Map(); for (const i of listIds) { const k = data[i].order.slice(0,7); (by.get(k) || by.set(k, []).get(k)).push(i); }
    return [...by].sort(([a],[b]) => (a||"9999").localeCompare(b||"9999")).map(([k,list]) => {
      // Day of a letter never appears as the day of a ceremony.
      const sets = new Map(); for (const i of list) { const a = data[i], key = (a.kind === "c" || selected>1 && a.kind==="l" && a.date.length===10 ? a.date : "9") + "|" + a.at + "|" + (a.q ? 1 : 0) + "|" + (selected > 1 && a.kind === "l" ? "l" : selected === 3 && a.kind === "b" ? "b" : ""); (sets.get(key) || sets.set(key, []).get(key)).push(i); }
      const rows = [...sets].map(([key,xs]) => { const a=data[xs[0]]; return { day: a.kind === "c" || selected>1 && a.kind==="l" && a.date.length===10 ? a.date : "", at: where(a) || W.noPlace, last: a.at < 0, q: a.q, note: selected > 1 && a.kind === "l" ? W.byLetter : "", xs }; });
      rows.sort((a,b) => a.day && b.day ? a.day.localeCompare(b.day) || cmp(a.at,b.at) : a.day ? -1 : b.day ? 1 : a.last-b.last || cmp(a.at,b.at) || Number(!!a.q)-Number(!!b.q));
      const title = k.length === 7 ? (one ? MON[k.slice(5)-1] : say(k)) : k ? (one ? W.noMonth : say(k)) : yearCaption("");
      const lines = level === "place" ? rows.map(r => block(r.day ? dayOf(r.day) : k ? title : "", r.note || (r.q ? W.unsure : ""), r.xs, "h3")) : rows.map(r => block(r.at, r.day ? [r.note,dayOf(r.day)].filter(Boolean).join(" · ") : r.note || (r.q ? W.unsure : ""), r.xs, "h4"));
      return level === "place" ? lines.join("") : `<section class="m" id="m${k}" style="--h:${Math.round(rows.reduce((n,r)=>n+60+r.xs.length*16,90))}px"><h3>${esc(title)}</h3>${lines.join("")}</section>`;
    }).join("");
  };
  const head = (title,n,extra,y) => `<header${y ? ' data-year-head="' + y + '"' : ""}><h2 tabindex="-1">${esc(title)}</h2><p>${num(n)} ${many(n)}</p>${extra||""}</header>`;
  const YEARS = years;
  const year = y => {
    const pick = v => ids.filter(i => data[i].order.slice(0,4) === v), chosen = pick(y);
    if (!y) return head(yearCaption(""),chosen.length) + months(chosen,true).replace(/<h3>.*?<\/h3>/,"");
    const nx = YEARS[YEARS.indexOf(y)+1], hasNext = nx || byYear.has("");
    const go = hasNext ? `<p class="go-on"><button type="button" class="pill" data-y="${nx || ""}">${W.next} ${esc(nx || low(yearCaption("")))}</button></p>` : "";
    // Preserve the original first screen with 1953 and 1966, but give each header its own address/focus.
    if (selected < 2 && (y === "1966" || y === "1953")) {
      const a=pick("1953"), b=pick("1966"), next=YEARS[YEARS.indexOf("1966")+1];
      return `<div class="first">${a.length?head("1953",a.length,"","1953")+months(a,true).replace(/<h3>.*?<\/h3>/,""):""}${head("1966",b.length,"","1966")}${months(b,true)}</div>${next?`<p class="go-on"><button type="button" class="pill" data-y="${next}">${W.next} ${next}</button></p>`:""}`;
    }
    const ms=[...new Set(chosen.map(i=>data[i].order.slice(5,7)))].filter(Boolean).sort();
    const jump=ms.length>3?`<nav aria-label="${esc(y)}">${ms.map(m=>`<a href="#m${y}-${m}">${SHORT[m-1]}</a>`).join("")}</nav>`:"";
    return head(y,chosen.length,jump,y)+months(chosen,true)+go;
  };
  const place = k => {
    const chosen=ids.filter(i=>data[i].at===k), ys=[...new Set(chosen.map(i=>data[i].order.slice(0,4)))].sort((a,b)=>(a||"9999").localeCompare(b||"9999"));
    return head(placeName(k),chosen.length)+ys.map(y=>`<section class="m" style="--h:300px"><h3>${esc(yearCaption(y))}</h3>${months(chosen.filter(i=>data[i].order.slice(0,4)===y),true,"place")}</section>`).join("");
  };
  const line = (p, i) => { const a=data[i] || initiation(p,selected||1); return a ? [summary(a),where(a)+(a.q?", "+W.unsure:""),selected>1 && a.kind==="l"?W.byLetter:""].filter(x=>x&&!x.startsWith(",")).join(" · ") : ""; };
  const hit = i => `<li><button type="button" data-i="${i}" data-sp="${esc(D.p[i][4].id || "")}"><b>${esc(full(D.p[i]))}</b><span>${esc(line(D.p[i],i))}</span></button>${dhamaMark(D.p[i])}</li>`;
  const contextPerson = (s) => { const pattern = L==="ru"? /Шрил(?:а|ы|е|у|ой) Прабхупад(?:а|ы|е|у|ой)(?![-‑])/u : L==="hi"? /श्रील प्रभुपाद(?![-‑])/u : L==="bn"? /শ্রীল প্রভুপাদ(?![-‑])/u : /Śrīla Prabhupāda(?![-‑])/u; const title = {en:"Śrīla Prabhupāda",ru:"Шрила Прабхупада",hi:"श्रील प्रभुपाद",bn:"শ্রীল প্রভুপাদ"}[L];return pattern.test(s)? '<a class="context-person" href="'+(L==="en"?"":"/"+L)+'/srila-prabhupada">'+title+'</a>':"";};
  // Photo relations are supplied only by an approved shared index. No candidate is imported here.
  // Attribution/portrait/mentioned are not the physical presence relation; do not turn them into photo links.
  const photoLinks = p => {
    if (L !== "en" && L !== "ru" || !Array.isArray(D.photoLinks)) return "";
    const found = new Map(D.photoLinks.filter(x => x && x.person === p[4].id && x.relation === "pictured" && x.status === "accepted" && typeof x.frame === "string" && /^ct\d{2}-\d{3}$/.test(x.frame) && typeof x.source === "string" && /^https:\/\//.test(x.source)).map(x => [x.frame, x]));
    return [...found].sort(([a], [b]) => a < b ? -1 : 1).map(([id, x]) => '<a class="context-photo" href="'+(ru?"/ru":"")+'/srila-prabhupada/photos#'+id+'">'+esc([ru?"Фотография":"Photograph",ru?x.placeRu:x.place,x.year].filter(Boolean).join(", "))+'</a>').join("");
  };
  const card = (i, outside = false) => {
    const p=D.p[i], rows=[], sources=new Map();
    const steps=[1,2,3].map(n=>{ const a=initiation(p,n); if(!a)return "";
      const title=[W.first,W.second,W.sannyasa][n-1], date=a.kind==="l"?W.byLetterOn+" "+say(a.date):summary(a), quality=a.kind==="b"||a.kind==="l"?"":label(a);
      const place=where(a), sourceName=url=>{const u=new URL(url), h=u.hostname.replace(/^www\./,""), journal=/free-write-journal-(\d+)/.exec(u.pathname);if(h==="satsvarupadasagoswami.com"&&journal)return "Free Write Journal #"+journal[1];if(u.pathname==="/en/library/transcripts/720527inla/")return "Sannyāsa Initiation Lecture";return ({"vedabase.io":"VedaBase","prabhupadabooks.com":"Prabhupada Books","iskconnews.org":"ISKCON News","bhakticharuswami.com":"Bhakti Charu Swami","bhakticharuswamiarchives.com":"Bhakti Charu Swami Archives","vanisource.org":"Vanisource","prabhupadavani.org":"Transcendental Diary","srilaprabhupadalila.org":"Śrīla Prabhupāda-līlā","gbc.iskcon.org":"GBC · Brahma-gāyatrī SAC"})[h]||h;};
      const letterTitle=url=>{const names={"letter-to-bahudak-2":"Bahudak","letter-to-jagadisa-48":"Jagadisa","letter-to-hasyakari":"Hasyakari","letter-to-hrdayananda-24":"Hrdayananda","letter-to-jaggadeva":"Jaggadeva","letter-to-tusta-krsna-10":"Tusta Krsna","letter-to-cyavana-16":"Cyavana"}, key=new URL(url).pathname.split("/").filter(Boolean).pop(), name=names[key];return name?W.letterTo+" "+name:sourceName(url);};
      const moreUrls=a.urls;
      const refs=moreUrls.length ? moreUrls.map((url,j)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(a.kind==="l"?letterTitle(url):sourceName(url))}${a.urls.filter(u=>sourceName(u)===sourceName(url)).length>1?" · "+(j+1):""}</a>`).join("") : "";
      return `<div data-initiation="${n}"><dt><span class="step-number">${n}.</span> ${esc(title)}</dt><dd>${esc(date)}${place?`<span class="step-place">${esc(place)}${a.q?", "+esc(W.unsure):""}</span>`:""}${quality?`<small>${esc(quality)}</small>`:""}${refs}${a.title?`<span class="step-name">${esc(a.title)}</span>`:""}</dd></div>`;
    }).join("");
    for(const fact of D.profiles?.[i]||[]){rows.push([fact.label, fact.date?say(fact.date)+" · "+fact.value:fact.value]);sources.set(fact.url,fact.source);}
    const refs=[...sources].map(([url,title])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>`).join("");
    return `<h2 id="who-name">${esc(p[0])}${p[1]?` <i>${END[p[1]].replace(" ",nb)}</i>`:""}</h2>${dhamaMark(p)}${outside ? `<p class="card-context-note">${esc(W.cardOutside)}</p>` : ""}<section aria-labelledby="init-title"><h3 id="init-title">${esc(W.initiations)}</h3><dl class="steps">${steps}</dl></section>${rows.length?`<dl>${rows.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}${contextPerson(b)}</dd></div>`).join("")}</dl>`:""}${refs}${photoLinks(p)}`;
  };
  return {year,place,hit,card,num,many,full,line,YEARS,DEFAULT,ids,data,byYear,byPlace,controls,placeName};
}

/**
 * Имя без различий, которые человек не замечает: Krishna, Kṛṣṇa, Krsna и Кришна сходятся в одно написание. Кириллица переводится в латиницу.
 */
export function fold(s) {
  const C = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "j", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "ph", х: "h", ц: "ts", ч: "c", ш: "s", щ: "s", ъ: "", ы: "i", ь: "", э: "e", ю: "yu", я: "ya" };
  return s.toLowerCase().normalize("NFC").replace(/[а-яё]/g, (c) => C[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’'`-]/g, "")
    .replace(/dj/g, "j").replace(/sh/g, "s").replace(/ch/g, "c").replace(/w/g, "v").replace(/x/g, "ks").replace(/ee/g, "i").replace(/oo/g, "u").replace(/jn|gy|gj/g, "gi").replace(/f/g, "p").replace(/([bcdgjkpt])h/g, "$1").replace(/ri/g, "r").replace(/y/g, "i").replace(/ii+/g, "i").replace(/([a-z])\1+/g, "$1").replace(/m(?=[kgcjtdsh])/g, "n");
}


/** Поиск по отдельным известным именам. p[5] остаётся прежней строкой для старого JS,
 * p[6] — граница второго варианта (0: только один). Старый JSON без границы
 * принимается: не склеиваем два неизвестных варианта в одно новое имя.
 * Точные совпадения идут раньше прежнего частичного поиска; разные ID не объединяем.
 */
export function makeSearch(D, V) {
  const EMPTY = new Set(["das", "dasa", "dasi", "devi", "dasidevi", "prabu", "prabhu", "mataji", "maharaj", "maharaja", "दास", "दासी", "देवी", "प्रभु", "महाराज", "দাস", "দাসী", "দেবী", "প্রভু", "মহারাজ"].map(fold));
  const dash = text => text.replace(/[\p{Pd}\u2212]/gu, "-");
  const compact = text => fold(dash(text).replace(/[\s,.-]+/g, ""));
  const tokens = text => { let t = text.trim().split(/[\s,.]+/).map(fold).filter(Boolean), m = t.filter(x => !EMPTY.has(x)); return m.length ? m : t; };
  const exact = new Map(), keys = D.p.map((p, i) => {
    const x = p[4], a = V.data[i], legacy = typeof p[5] === "string" ? p[5] : "", boundary = p[6];
    if (a) {
      const variants = [p[0], x.s3?.[2], x.s3?.[3]];
      if (boundary === 0 || boundary === undefined && !/\s/.test(legacy)) variants.push(legacy);
      else if (Number.isInteger(boundary) && boundary > 0 && boundary < legacy.length && legacy[boundary] === " ")
        variants.push(legacy.slice(0, boundary), legacy.slice(boundary + 1));
      for (const k of new Set(variants.filter(Boolean).map(compact).filter(Boolean)))
        (exact.get(k) || exact.set(k, []).get(k)).push(i);
    }
    return [fold(p[0]), fold([p[0], legacy, x.s3 ? x.s3[2] + " " + x.s3[3] : ""].join(" ")), a ? fold((a.at < 0 ? "" : D.at[a.at] + " " + D.at2[a.at])) + " " + a.order.slice(0, 4) : ""];
  });
  const partial = text => {
    const t = tokens(text); if (!t.length) return [];
    const out = [];
    for (const i of V.ids) {
      const [a, b, c] = keys[i]; let s = 0, match = true;
      for (const x of t) {
        const k = a.startsWith(x) ? 0 : (" " + b).includes(" " + x) ? 1 : b.includes(x) ? 3 : (" " + c).includes(" " + x) ? 2 : -1;
        if (k < 0) { match = false; break; } s += k;
      }
      if (match) out.push([s - (a === t.join(" ") ? 1 : 0), i]);
    }
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[1]);
  };
  return text => {
    const parts = text.trim().split(/[\s,.]+/), years = parts.filter(x => /^19\d{2}$/.test(x)), name = compact(parts.filter(x => !/^19\d{2}$/.test(x)).join(" "));
    const hits = years.length <= 1 && name ? (exact.get(name) || []).filter(i => !years.length || V.data[i].order.slice(0, 4) === years[0]) : [];
    const normalized = dash(text);
    return [...new Set([...hits, ...partial(normalized), ...(normalized === text ? [] : partial(text))])];
  };
}
