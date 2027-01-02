/* One view model for the directory and detail. Plain-JS syntax also permits concatenation into the local client asset. */
export function makeCentresView(l, W, countries, relations={}) {
  const esc = s => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  const txt = v => typeof v === "string" ? v.trim() : "", ru = l === "ru";
  const label = key => W[key]?.[ru ? 1 : 0] || "";
  const validSlug = slug => typeof slug === "string" && /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(slug);
  const publicSlug = slug => validSlug(slug) && slug !== "review";
  const path = slug => (ru ? "/ru" : "") + "/iskcon/centers" + (validSlug(slug) ? "/" + slug : "");
  const countryName = value => {
    const c = txt(value);
    if (/^[A-Za-z]{2}$/.test(c)) {
      try { return new Intl["DisplayNames"]([l], {type:"region",fallback:"none"}).of(c.toUpperCase()) || c; } catch { return c; }
    }
    return ru ? countries[c.toLowerCase()] || c : c;
  };
  const fold = s => txt(s).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase(l).replace(/ё/g,"е");
  const localImages = value => Array.isArray(value) ? value.filter(x => typeof x === "string" && /^\/(media|assets)\/[A-Za-z0-9_.%/-]+$/.test(x) && !x.includes("..") && !x.includes("//")) : [];
  const normalise = r => {
    if (!r || typeof r !== "object" || !txt(r.id) || !validSlug(r.slug) || !txt(r.name)) return null;
    return {id:txt(r.id),slug:r.slug,name:txt(r.name),country:txt(r.country),city:txt(r.city),region:txt(r.region),address:txt(r.address),type:txt(r.type),lat:typeof r.lat==="number"&&Number.isFinite(r.lat)&&Math.abs(r.lat)<=90?r.lat:null,lng:typeof r.lng==="number"&&Number.isFinite(r.lng)&&Math.abs(r.lng)<=180?r.lng:null,photos:localImages(r.photos)};
  };
  const place = row => [row.city,row.region,countryName(row.country)].filter((v,i,a)=>v&&a.indexOf(v)===i).join(" · ");
  const matches = (row,f) => {
    if ((f.country && f.country!==row.country)||(f.city&&f.city!==row.city)||(f.type&&f.type!==row.type)) return false;
    const hay = fold([row.name,row.city,row.region,row.country,countryName(row.country),row.address,label(row.type)].join(" "));
    return fold(f.q).split(/\s+/).filter(Boolean).every(t=>hay.includes(t));
  };
  const options = (rows,field) => {
    const raw = [...new Set(rows.map(r=>r[field]).filter(Boolean))];
    const get = v => field==="country"?countryName(v):field==="type"?label(v)||v:v;
    const out = raw.map(value=>({value,label:get(value)}));
    for (const o of out) if (out.some(other=>other.value!==o.value&&other.label===o.label)) o.label += " ("+o.value+")";
    return out.sort((a,b)=>a.label.localeCompare(b.label,l));
  };
  const project = row => typeof row.lat==="number" && Number.isFinite(row.lat) && Math.abs(row.lat)<=90 && typeof row.lng==="number" && Number.isFinite(row.lng) && Math.abs(row.lng)<=180 ? [4*(row.lng+180),4*(90-row.lat)] : null;
  const img = (src,alt) => `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
  const card = row => `<article class="ce-card">${publicSlug(row.slug)?`<a class="ce-card-link" href="${esc(path(row.slug))}" data-centre="${esc(row.slug)}">`:`<div class="ce-card-link" data-centre="${esc(row.slug)}">`}${row.photos.length?img(row.photos[0],row.name):""}<div class="ce-card-copy">${row.type?'<span class="ce-kind t-note">'+esc(label(row.type)||row.type)+'</span>':""}<h3 class="t-title2">${esc(row.name)}</h3>${place(row)?'<p class="t-body ce-muted">'+esc(place(row))+'</p>':""}${row.address?'<p class="t-card ce-muted">'+esc(row.address)+'</p>':""}${publicSlug(row.slug)?"":'<p class="t-card ce-muted">'+esc(label("recordUnavailable"))+'</p>'}</div>${publicSlug(row.slug)?"</a>":"</div>"}</article>`;
  const langText = value => {
    if (!value || typeof value!=="object") return "";
    return txt(value[l]) || txt(value.en) || txt(value.ru);
  };
  const languageName = tag => { const v=txt(tag);if(!v)return "";try{return new Intl["DisplayNames"]([l],{type:"language",fallback:"none"}).of(v)||v}catch{return v;} };
  const relatedName=(name,id)=>{const href=typeof id==="string"&&Object.prototype.hasOwnProperty.call(relations,id)?relations[id]:"";return href?`<a href="${esc(href)}">${esc(name)}</a>`:esc(name);};
  const info = (key,value) => txt(value)?`<div><dt>${esc(label(key))}</dt><dd>${esc(value)}</dd></div>`:"";
  const section = (id,key,body) => body?`<section class="ce-detail-section" id="${id}"><h2 class="t-title">${esc(label(key))}</h2>${body}</section>`:"";
  const safeSite = value => {
    try { const u = new URL(txt(value)); return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password?u.href:""; } catch { return ""; }
  };
  const contact = (key,value,href) => txt(value)&&href?`<div><dt>${esc(label(key))}</dt><dd><a href="${esc(href)}" rel="noopener noreferrer">${esc(value)}</a></dd></div>`:"";
  const detail = data => {
    const c = data?.center, row = normalise(c);
    if (!row || c.status!=="live") return "";
    const about = info("address",row.address)+info("city",row.city)+info("country",countryName(row.country))+info("timezone",c.timezone)+info("languages",Array.isArray(c.languages)?[...new Set(c.languages.map(languageName).filter(Boolean))].join(", "):"");
    const phone = txt(c.phone), number = phone.replace(/[^\d+]/g,""), email = txt(c.email), site = safeSite(c.website);
    const whatsapp=txt(c.whatsapp),wa=whatsapp.replace(/[^0-9]/g,"");
    const contacts = contact("telephone",phone,/^\+?\d+$/.test(number)?"tel:"+number:"")+contact("email",email,/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?"mailto:"+email:"")+contact("WhatsApp",whatsapp,/^\d{7,15}$/.test(wa)?"https://wa.me/"+wa:"")+contact("website",site,site);
    const days = value => Array.isArray(value)?(new Set(value.filter(v=>Number.isInteger(v)&&v>=0&&v<=6)).size===7?label("everyday"):[1,2,3,4,5,6,0].filter(v=>value.includes(v)).map(v=>label("days").split("|")[v]).join(", ")):"";
    const programs = Array.isArray(data.programs)?data.programs.filter(x=>x&&typeof x==="object").map(x=>{
      const t = [txt(x.start_time).slice(0,5),txt(x.end_time).slice(0,5)].filter(Boolean).join("–"), day = days(x.days_of_week), name = label(txt(x.type))||txt(x.type).replace(/_/g," "), note=langText(x.notes_i18n);
      return name?`<li><h3 class="t-sub">${esc(name)}</h3><p class="t-card ce-muted">${esc([day,t].filter(Boolean).join(" · "))}</p>${note?'<p>'+esc(note)+'</p>':""}</li>`:"";
    }).join(""):"";
    const deities = Array.isArray(data.deities)?data.deities.filter(x=>x&&typeof x==="object").map(x=>{
      const name=langText(x.local_name_i18n)||txt(x.canonical_name), photos=localImages(x.photos), times=langText(x.darshan_times)||Object.values(x.darshan_times||{}).map(txt).filter(Boolean).join(" · ");
      return name?`<li><h3 class="t-sub">${relatedName(name,x.deity_entity_id)}</h3>${times?'<p class="t-card ce-muted">'+esc(label("darshan"))+": "+esc(times)+'</p>':""}${photos.length?img(photos[0],name):""}</li>`:"";
    }).join(""):"";
    const events = Array.isArray(data.events)?data.events.filter(x=>x&&typeof x==="object").map(x=>{
      const name=langText(x.title_i18n), desc=langText(x.description_i18n), when=txt(x.starts_at), stream=safeSite(x.livestream_url), photos=localImages(x.images);
      return name?`<li><h3 class="t-sub">${relatedName(name,x.festival_entity_id)}</h3>${when?'<p class="t-card ce-muted">'+esc(when)+'</p>':""}${desc?'<p>'+esc(desc)+'</p>':""}${stream?'<a href="'+esc(stream)+'" rel="noopener noreferrer">'+esc(label("stream"))+'</a>':""}${photos.map(src=>img(src,name)).join("")}</li>`:"";
    }).join(""):"";
    const images = row.photos.map(src=>img(src,row.name)).join("");
    return section("about","about",about?`<dl class="ce-facts">${about}</dl>`:"")+
      section("contacts","contacts",contacts?`<dl class="ce-facts">${contacts}</dl>`:"")+
      section("schedule","schedule",programs?`<ul class="ce-records">${programs}</ul>`:"")+
      section("deities","deities",deities?`<ul class="ce-records">${deities}</ul>`:"")+
      section("events","events",events?`<ul class="ce-records">${events}</ul>`:"")+
      section("photos","photos",images?`<div class="ce-photos">${images}</div>`:"");
  };
  return {esc,label,validSlug,publicSlug,path,countryName,normalise,place,matches,options,project,card,detail};
}

