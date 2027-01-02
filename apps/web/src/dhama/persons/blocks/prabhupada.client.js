/* Фильм: полное качество тем, чей экран и браузер его берут; на iPhone сразу во весь экран. Окно открывает persona.client.js. */
(() => {
  const go = [...document.querySelectorAll("a[data-best]")], v = document.querySelector("dialog video"); if (!go.length || !v) return;
  const plain = new Map(go.map((a) => [a.dataset.best, a.dataset.film])), lean = navigator.connection && navigator.connection.saveData, times = new Map(); let now = "";
  if (!lean && Math.max(screen.width, screen.height) * devicePixelRatio > 1400 && v.canPlayType('video/mp4; codecs="hvc1.2.4.L120.90, mp4a.40.2"')) go.forEach((a) => { a.dataset.film = a.dataset.best; });
  if (matchMedia("(max-width: 734px)").matches) { v.removeAttribute("playsinline"); v.addEventListener("webkitendfullscreen", () => v.closest("dialog").close()); }
  /* закрыли на середине: в следующий раз фильм продолжится с того же места */
  v.addEventListener("loadedmetadata", () => { now = new URL(v.src).pathname; const t = times.get(now) || 0; if (t > 5 && t < v.duration - 20) v.currentTime = t; });
  v.addEventListener("timeupdate", () => { if (v.currentTime > 0) times.set(now, v.currentTime); });
  v.addEventListener("error", () => { const f = v.src && plain.get(new URL(v.src).pathname); if (f) { go.forEach((a) => { a.dataset.film = f; }); v.src = f; v.play().catch(() => {}); } });
})();
/* Вся жизнь Шрилы Прабхупады по дням: год, месяц, день и поиск. Данные приходят одним файлом, когда человек подошёл к хронологии. */
(() => {
  const box = document.querySelector(".lf"); if (!box) return;
  const $ = (s) => box.querySelector(s), L = document.documentElement.lang.slice(0, 2), ru = L === "ru", bn = L === "bn", own = L === "hi" || bn, say = JSON.parse(box.dataset.say), loc = ru ? "ru" : own ? "en-IN" : "en-US", calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pick = $(".lf-year"), range = $(".lf-wave input"), hits = $(".lf-hits"), field = $(".lf-ask input"), clear = $(".lf-ask button"), bars = [...box.querySelectorAll(".lf-wave rect")];
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;"), glue = (s) => esc(s).replace(/(^|[\s«(])(?!(?:же|ли|бы) )([А-Яа-яёЁ]{1,2}|для|при|под|the|a|of|to|in|at)(?= )/g, "$1$2\u2063").replace(/\u2063 /g, "\u00a0").replace(/[\p{L}\d]+(?:-[\p{L}\d]+)+/gu, (w) => (w.length <= 18 ? w.replace(/-/g, "\u2011") : w)), num = (n) => n.toLocaleString(loc);
  const fmt = (o) => { const f = new Intl.DateTimeFormat(loc, { timeZone: "UTC", ...o }); return (d) => { const [y, m, n] = d.split("-").map(Number); return f.format(Date.UTC(y, (m || 1) - 1, n || 1)); }; };
  const monthOf = own ? (d) => say.months[d.slice(5, 7) - 1] : fmt({ month: "long" }), dayOf = own ? (d) => `${+d.slice(8)} ${monthOf(d)}` : fmt({ day: "numeric", month: "long" }), cap = (s) => s[0].toUpperCase() + s.slice(1);
  const part = (d) => (d.length > 7 ? dayOf(d) : d.length > 4 ? monthOf(d) : d);
  /* «13 августа», «13–19 августа», «около мая», «октябрь 1965 – январь 1966»: год пишется, только когда он другой */
  const when = (x, y) => { const [d, to, about] = x; let s = part(d);
    if (to) { const ty = to.slice(0, 4); if (d.length > 7 && to.length > 7 && d.slice(0, 7) === to.slice(0, 7)) s = ru || own ? `${+d.slice(8)}–${part(to)}` : `${part(d)}–${+to.slice(8)}`; else s = `${s} – ${part(to)}${ty !== d.slice(0, 4) && to.length > 4 ? ` ${ty}` : ""}`; }
    if (d.length === 4) s = s.replace(" – ", "–");
    if (about && ru && d.length === 7) s = [d, to].filter((x) => x && x.length === 7).map((x) => dayOf(x + "-01").replace(/^\d+\s/, "")).join(" – ");   // «около января», «около июля – августа»
    return cap(about ? `${say.about} ${s}` : s); };
  const word = (n, a) => { const t = n % 100, o = n % 10; return ru ? a[o === 1 && t !== 11 ? 0 : o > 1 && o < 5 && (t < 12 || t > 14) ? 1 : 2] : a[n === 1 ? 0 : 1]; };
  const NAMES = L === "hi" ? { e: ["घटना", "घटनाएँ"], r: ["रिकॉर्ड", "रिकॉर्ड"], l: ["पत्र", "पत्र"], i: ["दीक्षा", "दीक्षाएँ"] } : bn ? { e: ["ঘটনা", "ঘটনা"], r: ["রেকর্ড", "রেকর্ড"], l: ["চিঠি", "চিঠি"], i: ["দীক্ষা", "দীক্ষা"] } : ru ? { e: ["событие", "события", "событий"], r: ["запись", "записи", "записей"], l: ["письмо", "письма", "писем"], i: ["посвящение", "посвящения", "посвящений"] } : { e: ["event", "events"], r: ["recording", "recordings"], l: ["letter", "letters"], i: ["initiation", "initiations"] };
  const stop = own ? "।" : ".", some = bn ? "টি" : "";
  let D = null, years = [], year = 0, month = null;
  const load = () => (load.p ??= fetch(box.dataset.life).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { D = d; years = Object.keys(d.y).map(Number); return d; }).catch((e) => { load.p = null; pick.innerHTML = `<p class="lf-sum">${esc(say.fail)}</p>`; throw e; }));
  const place = (i) => (i < 0 ? "" : D.places[i].replace(/, (?=\d+$)/, ",\u00a0"));

  const row = (x) => { const [d, , , at, e, r, l, n] = x, spots = [...e.map((f) => f[2]), ...r.map((f) => f[1])].filter((i) => i >= 0), here = spots.sort((a, b) => spots.filter((i) => i === b).length - spots.filter((i) => i === a).length)[0] ?? at, main = place(here), one = (i) => i < 0 || i === here;
    const extra = []; if (r.length) extra.push(`${say.rec}: ${r.map((f) => glue(f[0]) + (one(f[1]) ? "" : ` (${esc(place(f[1]))})`)).join("; ")}${stop}`); if (l) extra.push(`${say.lets}: ${l}${stop}`); if (n) extra.push(`${say.ini}: ${n}${stop}`);
    return `<li data-d="${d}${x[1] ? "/" + x[1] : ""}"><time datetime="${d}">${esc(when(x))}${main ? `<small>${esc(main)}</small>` : ""}</time><div>${e.map((f) => `<p${f[0] === 1 ? ' class="big1"' : ""}>${glue(f[1])}${one(f[2]) ? "" : `<small>${esc(place(f[2]))}</small>`}</p>`).join("")}${extra.map((t) => `<p class="lf-rec">${t}</p>`).join("")}</div></li>`; };
  const ARROW = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const monthsOf = (y) => [...new Set(D.y[y].map((x) => x[0].slice(5, 7)))].sort();   // «» — записи, у которых известен только год
  const days = () => { const list = D.y[year], ms = monthsOf(year), big = list.length > 45, show = big ? list.filter((x) => x[0].slice(5, 7) === month) : list, after = big ? ms[ms.indexOf(month) + 1] : undefined;
    return `<ol class="lf-days">${show.map(row).join("")}</ol>${after ? `<p class="lf-next"><button type="button" class="pill quiet" data-m="${after}" data-go>${say.on}: ${monthOf(`${year}-${after}`)}</button></p>` : years.indexOf(year) < years.length - 1 ? `<p class="lf-next"><button type="button" class="pill quiet" data-y="${years[years.indexOf(year) + 1]}" data-go>${say.on}: ${years[years.indexOf(year) + 1]}</button></p>` : ""}`; };
  const draw = () => { const list = D.y[year], sum = { e: 0, r: 0, l: 0, i: 0 }; list.forEach((x) => { sum.e += x[4].length; sum.r += x[5].length; sum.l += x[6]; sum.i += x[7]; });
    const i = years.indexOf(year), main = list.flatMap((x) => x[4].filter((f) => f[0] === 1).map((f) => `<li><i>${esc(x[0].length > 4 || x[1] ? when(x) : year + "")}</i><span>${glue(f[1])}</span></li>`)), ms = monthsOf(year), big = list.length > 45;
    pick.innerHTML = `<div class="lf-head"><button type="button" data-y="${years[i - 1] ?? ""}" aria-label="${esc(say.prev)}"${i ? "" : " disabled"}>${ARROW("M12.5 4.5L7 10l5.5 5.5")}</button><h3>${year}</h3><button type="button" data-y="${years[i + 1] ?? ""}" aria-label="${esc(say.next)}"${i < years.length - 1 ? "" : " disabled"}>${ARROW("M7.5 4.5L13 10l-5.5 5.5")}</button></div><p class="lf-sum">${Object.entries(sum).filter((x) => x[1]).map(([k, n]) => `${num(n)}${some}\u00a0${word(n, NAMES[k])}`).join(" · ")}</p>${main.length && big ? `<ul class="lf-main">${main.join("")}</ul>` : ""}${big ? `<div class="lf-months">${ms.map((m) => `<button type="button" data-m="${m}"${m === month ? ' aria-current="true"' : ""}>${m ? cap(monthOf(`${year}-${m}`)) : esc(say.whole)}</button>`).join("")}</div>` : ""}<div class="lf-list">${days()}</div>`;
    bars.forEach((b) => b.classList.toggle("on", +b.dataset.y === year)); range.value = year; range.setAttribute("aria-valuetext", year); const strip = $(".lf-months"), on = strip?.querySelector("[aria-current]"); if (on) strip.scrollLeft = on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2; };
  const near = (y) => years.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));
  const first = (y) => { const m = monthsOf(y); return m[0] === "" && m.length > 1 ? m[1] : m[0]; };
  const open = async (y, m) => { await load(); year = near(+y); month = m ?? first(year); draw(); };
  const to = (el, gap = 96) => el && scrollTo({ top: el.getBoundingClientRect().top + scrollY - gap, behavior: calm ? "auto" : "smooth" });

  range.addEventListener("input", () => { if (D && near(+range.value) !== year) open(range.value); });
  box.addEventListener("click", async (e) => { const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.y) { await open(b.dataset.y); if ("go" in b.dataset) to(pick, 70); }
    else if (b.dataset.m !== undefined) { month = b.dataset.m; $(".lf-list").innerHTML = days(); box.querySelectorAll(".lf-months button").forEach((x) => x.toggleAttribute("aria-current", x.dataset.m === month)); const strip = $(".lf-months"), on = strip.querySelector("[aria-current]"); strip.scrollTo({ left: on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2, behavior: calm ? "auto" : "smooth" }); if ("go" in b.dataset || strip.getBoundingClientRect().top < 4) to($(".lf-list"), strip.offsetHeight); }
    else if (b.dataset.hit) { const [y, i] = b.dataset.hit.split(":"), x = D.y[y][i]; field.value = ""; ask(); await open(y, x[0].slice(5, 7)); const li = [...box.querySelectorAll(".lf-days > li")].find((n) => n.dataset.d === x[0] + (x[1] ? "/" + x[1] : "")); if (li) { li.classList.add("hit"); scrollTo({ top: li.getBoundingClientRect().top + scrollY - 190, behavior: "instant" }); } } });

  /* ── поиск: русское и латинское написание, с диакритикой и без ── */
  const flat = (s) => s.normalize("NFD").replace(/[\u0300-\u036f\u093c\u09bc]/g, "").toLowerCase().replace(/ё/g, "е").replace(/[’'“”«»()]/g, "").replace(/-/g, " ");
  let index = null, found = [], shown = 40;
  const prepare = () => { index ??= years.flatMap((y) => D.y[y].flatMap((x, i) => { const t = flat(`${when(x)} ${y}`); return [...x[4].map((f) => [f[1], place(f[2]), f[0]]), ...x[5].map((f) => [f[0], place(f[1]), 3])].map(([s, p, k]) => [y, i, s, p, k, ` ${flat(s)} ${flat(p)} ${t}`]); })); };
  const list = () => { hits.innerHTML = `<p role="status">${found.length ? `${say.found}: ${num(found.length)}${some}` : esc(say.none)}</p><ul>${found.slice(0, shown).map(([y, i, s, p]) => `<li><button type="button" data-hit="${y}:${i}"><i>${esc(when(D.y[y][i]))}${D.y[y][i][0].length > 4 ? `${!ru && !own && D.y[y][i][0].length > 7 ? "," : ""} ${y}` : ""}${p ? ` · ${esc(p)}` : ""}</i><span>${glue(s)}</span></button></li>`).join("")}</ul>${found.length > shown ? `<button type="button" class="pill quiet more">${esc(say.more)}</button>` : ""}`; const m = hits.querySelector(".more"); if (m) m.addEventListener("click", (e) => { e.stopPropagation(); shown += 80; list(); }); };
  const ask = async () => { const v = field.value.trim(); clear.hidden = !v; box.classList.toggle("asking", v.length > 1); hits.hidden = v.length < 2; if (v.length < 2) { hits.innerHTML = ""; return; } await load(); if (v !== field.value.trim()) return; prepare(); shown = 40;
    /* русские окончания не мешают: у длинного слова сверяется начало */
    const ws = flat(v).split(/[\s,.]+/).filter(Boolean).map((x) => (/[а-я]{6,}/.test(x) ? x.slice(0, -2) : /[а-я]{5}/.test(x) ? x.slice(0, -1) : x)); found = index.filter((r) => ws.every((x) => r[5].includes(" " + x))).sort((a, b) => (a[4] === 1 ? 0 : 1) - (b[4] === 1 ? 0 : 1) || a[0] - b[0] || a[1] - b[1]); list(); };
  let wait = 0; field.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(ask, 120); }); clear.addEventListener("click", (e) => { e.stopPropagation(); field.value = ""; ask(); field.focus(); });
  $(".lf-ask").addEventListener("submit", (e) => { e.preventDefault(); field.blur(); ask(); });

  /* адрес может вести прямо в год: #1966 */
  const from = () => { const h = location.hash.slice(1); if (/^(18|19)\d\d$/.test(h)) open(h).then(() => scrollTo({ top: box.getBoundingClientRect().top + scrollY - 70, behavior: "instant" })).catch(() => {}); };
  pick.innerHTML = `<p class="lf-sum">${esc(say.wait)}</p>`; bars.forEach((b) => b.classList.toggle("on", b.dataset.y === "1965"));
  /* Дни приходят после открытия страницы и удлиняют её. Читатель, который перешёл к главе ниже (лента глав, ссылка с #photos), остаётся на своей главе: в Safari страница сама место не держит. */
  const home = box.closest("section"), below = home?.nextElementSibling; let moved = false;
  for (const t of ["wheel", "touchmove", "keydown"]) addEventListener(t, () => { moved = true; }, { passive: true });
  for (const t of ["hashchange", "click"]) addEventListener(t, () => { moved = false; }, true);
  const steady = (fill) => { const goal = !moved && location.hash ? document.getElementById(location.hash.slice(1)) : null, was = below?.getBoundingClientRect().top ?? innerHeight, root = document.documentElement;
    root.style.overflowAnchor = "none"; fill();
    if (goal && home.compareDocumentPosition(goal) & Node.DOCUMENT_POSITION_FOLLOWING && !home.contains(goal)) goal.scrollIntoView({ behavior: "instant", block: "start" });
    else if (was < innerHeight / 2) scrollBy({ top: below.getBoundingClientRect().top - was, behavior: "instant" });
    requestAnimationFrame(() => { root.style.overflowAnchor = ""; }); };
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); if (!year) load().then(() => { if (!year) steady(() => { year = 1965; month = "08"; draw(); }); }).catch(() => {}); } }, { rootMargin: "120% 0px" }).observe(box);
  from(); addEventListener("hashchange", from);
})();

/* Фотоархив. Загружаем указатель по запросу, изображения — только в видимой части.
   Номер каталога без доступной фотографии не выдаём за снимок. */
(() => {
 const host=document.querySelector(".sp-photos");
 if (!host) return;
 const enter=host.querySelector(".sp-enter"), box=host.querySelector("#sp-results"), u=JSON.parse(host.dataset.labels);
 const el=(tag,label,cls)=>{const e=document.createElement(tag);if(label)e.textContent=label;if(cls)e.className=cls;return e};
 const link=(href,title)=>{const a=el("a",title);a.href=href;a.target="_blank";a.rel="noreferrer";return a};
 const btn=(title,label)=>{const b=el("button",title);b.type="button";b.setAttribute("aria-label",label);return b};
 const formatter=new Intl.NumberFormat(document.documentElement.lang);
 /* Дата снимка словами на языке страницы: «февраль 1967», «12 мая 1969». Иная запись остаётся как есть. */
 const lang=document.documentElement.lang,fmtM=new Intl.DateTimeFormat(lang,{month:"long",year:"numeric",timeZone:"UTC"}),fmtD=new Intl.DateTimeFormat(lang,{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
 const day=d=>{const m=/^(\d{4})-(\d\d)(?:-(\d\d))?$/.exec(d||"");if(!m)return d;return (m[3]?fmtD:fmtM).format(new Date(Date.UTC(+m[1],m[2]-1,+(m[3]||1)))).replace(/\s*г\.$/,"")};
 function show({places,dates,own,rows}){
  const photos=rows.map(r=>{
   const [code,l,d,h,bb]=r.split(" "), loc=places[l], date=dates[d], year=/^19\d\d($|-\d\d(-\d\d)?)?$/.test(date)?date.slice(0,4):"";
   const meta=own[code],vm=h&&h!=="-",file=code+".JPG";
   const source=meta?meta[0]:vm?"https://vanimedia.org/wiki/File:"+file:bb?"https://www.images.bbtmedia.com/node/"+bb:"https://krishna.com/srila-prabhupada/photo-archive/sp-"+code.slice(0,2).toLowerCase()+code.slice(2,4).padStart(3,"0")+"/";
   const preview=meta?"/images/sp-archive/"+code+".webp":"";
   const full=preview;
   const where=[loc,day(date)].filter(Boolean).join(" · "), name=[where,code].filter(Boolean).join(" · ");
   return {code,loc,date,year,source,preview,full,name,where,meta};
  });
  photos.sort((a,b)=>(a.year?a.date:"9999").localeCompare(b.year?b.date:"9999")||a.code.localeCompare(b.code));
  function picker(field,label){
   const s=el("select");s.setAttribute("aria-label",label);s.add(new Option(label,""));
   for(const val of [...new Set(photos.map(x=>x[field]).filter(Boolean))].sort())s.add(new Option(val,val));
   return s;
  }
  const form=el("div","","sp-controls"),year=picker("year",u[2]),place=picker("loc",u[3]),query=el("input"),label=el("label"),all=el("input"),status=el("p"),grid=el("ul","","sp-grid"),more=btn(u[5],u[5]);
  query.type="search";query.placeholder=u[4];query.setAttribute("aria-label",u[4]);all.type="checkbox";label.append(all,u[11]);form.append(year,place,query);
  status.setAttribute("aria-live","polite");more.className="pill quiet";box.replaceChildren(form,label,status,grid,more);
  const sign=d=>'<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const round=(d,label,cls)=>{const b=btn("",label);b.className=cls;b.innerHTML=sign(d);return b};
  const view=el("dialog","","sp-view"),close=round("M5 5l10 10M15 5L5 15",u[8],"sp-x"),prev=round("M12 4l-6 6 6 6",u[6],"sp-pad sp-prev"),next=round("M8 4l6 6-6 6",u[7],"sp-pad sp-next"),frame=el("div","","sp-stage"),cap=el("div","","sp-cap"),note=el("p","","sp-where"),credits=el("p","","sp-credit"),count=el("p","","sp-count");
  cap.append(note,credits,count);view.append(frame,cap,prev,next,close);view.setAttribute("aria-label",u[0]);document.body.append(view);
  let selected=[],pos=0,cursor=0,origin;
  function image(x,big){
   const img=el("img","",big?"sp-large":"");img.alt=x.name;img.referrerPolicy="no-referrer";
   img.loading=big?"eager":"lazy";img.decoding="async";
   img.onerror=()=>{if(img.getAttribute("src")!==x.preview){img.src=x.preview;return}
    img.replaceWith(el("span",u[14],"sp-note"))};
   /* Собственные копии пока малы: в просмотре снимок растягивается не больше чем в полтора раза, чтобы не расплываться. */
   if(big)img.onload=()=>{img.style.width=img.naturalWidth*1.5+"px"};
   img.src=big?x.full:x.preview;return img;
  }
  function step(dir){
   let j=pos+dir;while(selected[j]&&!selected[j].preview)j+=dir;
   return selected[j]?j:-1;
  }
  function zoom(i){
   pos=i;const x=selected[i];
   frame.replaceChildren(image(x,true));note.textContent=x.where;note.hidden=!x.where;
   const shown=selected.filter(y=>y.preview);count.textContent=formatter.format(shown.indexOf(x)+1)+" / "+formatter.format(shown.length)+" · "+x.code;
   credits.replaceChildren(link(x.source,(x.meta?x.meta[2]:"Vanimedia / BBT")+" ↗︎"));
   if(x.meta)credits.append(" · ",x.meta[3].startsWith("CC BY")?link("https://creativecommons.org/licenses/"+x.meta[3].slice(3).toLowerCase().replace(" ","/")+"/",x.meta[3]):x.meta[3]);
   for(const d of [-1,1]){const j=step(d);if(j>=0)new Image().src=selected[j].full}
   if(x.code==="W014")credits.append(" · ",link("https://vanisource.org/wiki/690512_-_Lecture_with_Allen_Ginsberg_at_Ohio_State_University_-_Columbus",u[13]+" · Allen Ginsberg ↗︎"));
   prev.disabled=step(-1)<0;next.disabled=step(1)<0;
   if(!view.open){view.showModal();close.focus()}
  }
  const move=d=>{const i=step(d);if(i>=0)zoom(i)};
  prev.onclick=()=>move(-1);next.onclick=()=>move(1);close.onclick=()=>view.close();
  view.onclose=()=>{frame.replaceChildren();origin?.focus({preventScroll:true})};
  view.onclick=e=>{if(e.target===view||e.target===frame)view.close()};
  view.onkeydown=e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1)}};
  let start;frame.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null};
  frame.ontouchend=e=>{if(!start)return;const t=e.changedTouches[0],dx=t.clientX-start.clientX;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(t.clientY-start.clientY)*2)move(dx<0?1:-1);start=null};
  function page(){
   const end=Math.min(cursor+18,selected.length);
   for(;cursor<end;cursor++){
    const x=selected[cursor],i=cursor,li=el("li");
    if(x.preview){
     const button=btn("",x.name),span=el("span","","sp-frame");
     span.append(image(x,false));button.append(span,el("span",x.name,"sp-note"));button.onclick=()=>{origin=button;zoom(i)};li.append(button);
    }else{li.className="sp-catalog";li.append(link(x.source,x.name+" · "+u[9]+" ↗︎"))}
    grid.append(li);
   }
   more.hidden=cursor>=selected.length;status.textContent=formatter.format(cursor)+" / "+formatter.format(selected.length);
  }
  function filter(){
   const words=query.value.toLowerCase().trim().split(/\s+/);
   selected=photos.filter(x=>(all.checked||x.preview)&&(!year.value||x.year===year.value)&&(!place.value||x.loc===place.value)&&words.every(w=>x.name.toLowerCase().includes(w)));
   cursor=0;grid.replaceChildren();page();
  }
  year.onchange=place.onchange=all.onchange=query.oninput=filter;more.onclick=page;filter();
 }
 let loaded=false;
 enter.onclick=async()=>{
  if(!loaded){
   enter.disabled=true;enter.setAttribute("aria-busy","true");
   try{const r=await fetch(host.dataset.index);if(!r.ok)throw Error();show(await r.json());loaded=true}
   catch{enter.textContent=u[12];return}
   finally{enter.disabled=false;enter.removeAttribute("aria-busy")}
  }
  box.hidden=!box.hidden;enter.setAttribute("aria-expanded",String(!box.hidden));enter.textContent=box.hidden?u[1]:u[8];
 };
 const onHash=()=>{if(location.hash==="#photos"&&box.hidden&&!enter.disabled)enter.click()};
 addEventListener("hashchange",onHash);onHash();
})();
