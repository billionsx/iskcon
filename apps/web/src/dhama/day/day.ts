import type { Event, Words } from "../events/compile";

export type DayLang = "ru" | "en";
export type DayInput = { iso: string; calendar: "gregorian" | "julian" | null; precision: "day" | "month" | "year"; place: string | null; tithi?: null; source: Event["source"]; dayEligible?: boolean };
export const dayUI = {
  en:{ title:"Vaiṣṇava calendar", description:"Explore documented dates and events from the history of Mahābhāva Dhāma.", date:"Date", open:"Open day", solar:"On this day in history", lunar:"On this lunar day", selected:"Events on the selected date", otherYears:"Other years", lunarUnavailable:"Verified lunar information for this date and place is not available yet.", calendarPlace:"Calculation place", dateDefault:"Today in Mayapur", contextPlace:"Place in the chronology (context only)", unsurePlace:"Place not confirmed", noPlace:"Place not established", noEvents:"No documented events in this date index.", invalid:"Choose a valid date.", loading:"Loading events…", error:"Events could not be loaded.", retry:"Try again", close:"Close", source:"Source", sources:"Sources", entry:"Chronology entry", members:"Disciples listed in the register", conflict:"Date or lunar information under review", hold:"The source and calculation disagree. No calculated lunar date is shown.", unavailable:"No independent lunar calculation was established.", partial:"Date precision is insufficient for a day.", details:"Event details", datePage:"Open this day in the calendar", summary:"Register entries", recording:"Recording", chronology:"Chronology", letters:"Letters", initiation:"Initiation records", year:"Year"},
  ru:{title:"Вайшнавский календарь",description:"Даты и события, сохранившиеся в летописи Махабхава Дхамы.",date:"Дата",open:"Открыть день",solar:"В этот день по солнечному календарю",lunar:"В этот лунный день",selected:"События выбранной даты",otherYears:"Другие годы",lunarUnavailable:"Проверенные лунные сведения для этой даты и места пока недоступны.",calendarPlace:"Место расчёта",dateDefault:"Сегодня в Маяпуре",contextPlace:"Место в летописи (только контекст)",unsurePlace:"Место не подтверждено",noPlace:"Место не установлено",noEvents:"В указателе нет документированных событий этой даты.",invalid:"Выберите действительную дату.",loading:"Загрузка событий…",error:"Не удалось загрузить события.",retry:"Повторить",close:"Закрыть",source:"Источник",sources:"Источники",entry:"Запись летописи",members:"Ученики по реестру",conflict:"Дата или лунные сведения требуют сверки",hold:"Источник и расчёт расходятся. Расчётная титхи не показана.",unavailable:"Независимый расчёт лунного дня не подтверждён.",partial:"Точности даты недостаточно для определения дня.",details:"Подробности события",datePage:"Открыть этот день в календаре",summary:"Записи реестра",recording:"Запись",chronology:"Летопись",letters:"Письма",initiation:"Записи посвящений",year:"Год"}
} as const;
export const escapeHtml = (s:string) => s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
/** Civil-date formatting does not use a user's timezone or convert Julian dates. */
export function isDay(value:string):boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const [y,m,d]=value.split("-").map(Number);
  if(y<1)return false;
  const t=new Date(0);t.setUTCFullYear(y,m-1,d);
  return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d;
}
export const dayPath = (lang:DayLang,iso:string) => (lang==="ru"?"/ru":"")+"/calendar/"+encodeURIComponent(iso);
/** Partial, disputed, unknown-calendar and Julian dates remain plain text until supported. */
export function dayLink(input:DayInput,lang:DayLang,label:string,eventId?:string):string {
  const safe=escapeHtml(label);
  if(input.precision!=="day"||input.calendar!=="gregorian"||input.dayEligible===false||!isDay(input.iso))return safe;
  const id=eventId&&/^ev-(?:life|init)-[a-f0-9]{24}$/.test(eventId)?` data-day-event="${eventId}"`:"";
  return `<a class="day-link" href="${dayPath(lang,input.iso)}"${id} data-day-iso="${input.iso}">${safe}</a>`;
}
type Control = {date:string;place:string;source:string;corroboration?:string|null;calendar:string;description:string};
export type Dispute = {iso:string;place:Words;urls:string[]};
const holdPlaceRu:Record<string,string>={Puri:"Пури",Calcutta:"Калькутта","New York City":"Нью-Йорк","Los Angeles":"Лос-Анджелес",London:"Лондон","New Vrindavan":"Новый Вриндаван",Atlanta:"Атланта",Mayapur:"Маяпур"};
const holdDates=new Set(["1874-02-06","1937-01-01","1966-09-23","1970-02-18","1971-09-01","1972-09-02","1975-03-02","1976-02-21"]);
export function disputedControls(rows:Control[]):Dispute[]{
  const holds=rows.filter(r=>holdDates.has(r.date));
  if(holds.length!==holdDates.size||new Set(holds.map(r=>r.date)).size!==holdDates.size)throw Error("Historical hold controls changed; review required");
  return holds.map(r=>({iso:r.date,place:{en:r.place,ru:holdPlaceRu[r.place]||r.place},urls:[r.source,r.corroboration].filter((x):x is string=>!!x)}));
}
export type DisplayEvent=Pick<Event,"id"|"ru"|"en"|"iso"|"calendar"|"dayEligible"|"rawPlace"|"place"|"uncertainPlace"|"placeContextOnly"|"count"|"context"|"page"> & {source:{page:string;urls?:string[]}[];members?:Pick<NonNullable<Event["members"]>[number],"name"|"page">[]};
export type DayBucket={md:string;events:DisplayEvent[];disputes:Dispute[]};
/** One small date-bucket read; no lunar equivalence or inferred place. The event source array
 * already contains each member's provenance, so avoid serializing it a second time. */
export function dayBuckets(events:Event[],controls:Control[]):Map<string,DayBucket>{
  const buckets=new Map<string,DayBucket>();
  for(let m=1;m<=12;m++)for(let d=1;d<=31;d++){
    const md=[m,d].map(n=>String(n).padStart(2,"0")).join("-");
    if(isDay("2000-"+md))buckets.set(md,{md,events:[],disputes:[]});
  }
  for(const e of events){
    if(!e.dayEligible||e.calendar!=="gregorian"||e.precision!=="day")continue;
    const {id,ru,en,iso,calendar,dayEligible,rawPlace,place,uncertainPlace,placeContextOnly,count,context,page,members,source}=e;
    buckets.get(iso.slice(5))!.events.push({id,ru,en,iso,calendar,dayEligible,rawPlace,place,uncertainPlace,placeContextOnly,count,context,page,source:source.map(({page,urls})=>({page,urls})),...(members?{members:members.map(({name,page})=>({name,page}))}:{})});
  }
  for(const hold of disputedControls(controls))buckets.get(hold.iso.slice(5))!.disputes.push(hold);
  for(const bucket of buckets.values())bucket.events.sort((a,b)=>a.iso.localeCompare(b.iso)||a.id.localeCompare(b.id));
  return buckets;
}

