import type { Event, Words } from "../events/compile";

export type DayLang = "ru" | "en";
export type DayInput = { iso: string; calendar: "gregorian" | "julian" | null; precision: "day" | "month" | "year"; place: string | null; tithi?: null; source: Event["source"]; dayEligible?: boolean };
export const dayUI = {
  en:{ title:"Vaiṣṇava calendar", description:"Explore dates and events in the shared chronology of Mahābhāva Dhāma.", date:"Date", open:"Open day", solar:"On this day in history", lunar:"On this lunar day", selected:"Events on the selected date", otherYears:"Other years", lunarUnavailable:"Verified lunar information for this date and place is not available yet.", calendarPlace:"Calculation place", dateDefault:"Today in Mayapur", contextPlace:"Place in the chronology (context only)", unsurePlace:"Place not confirmed", noPlace:"Place not established", noEvents:"There are no events in the shared index for this date.", invalid:"Choose a valid date.", loading:"Loading events…", error:"Events could not be loaded.", retry:"Try again", close:"Close", source:"Source", sources:"Sources", entry:"Chronology entry", members:"Disciples listed in the register", moreInGraph:"See all connections", partialIndex:"The shared index may omit some records. A date in the index is not independent confirmation.", truncated:"More entries may exist in the shared index.", conflict:"Date or lunar information under review", hold:"The source and calculation disagree. No calculated lunar date is shown.",recordHold:"The sources disagree about the event date. It is under review.", unavailable:"No independent lunar calculation was established.", partial:"Date precision is insufficient for a day.", details:"Event details", datePage:"Open this day in the calendar", summary:"Register entries", recording:"Recording", chronology:"Chronology", letters:"Letters", initiation:"Initiation records", year:"Year"},
  ru:{title:"Вайшнавский календарь",description:"Даты и события, сохранившиеся в летописи Махабхава Дхамы.",date:"Дата",open:"Открыть день",solar:"В этот день по солнечному календарю",lunar:"В этот лунный день",selected:"События выбранной даты",otherYears:"Другие годы",lunarUnavailable:"Проверенные лунные сведения для этой даты и места пока недоступны.",calendarPlace:"Место расчёта",dateDefault:"Сегодня в Маяпуре",contextPlace:"Место в летописи (только контекст)",unsurePlace:"Место не подтверждено",noPlace:"Место не установлено",noEvents:"В общей сводке нет событий этой даты.",invalid:"Выберите действительную дату.",loading:"Загрузка событий…",error:"Не удалось загрузить события.",retry:"Повторить",close:"Закрыть",source:"Источник",sources:"Источники",entry:"Запись летописи",members:"Ученики по реестру",moreInGraph:"Все связи",partialIndex:"В общей сводке могут отсутствовать записи. Дата в сводке не является независимым подтверждением.",truncated:"В общей сводке могут быть другие записи.",conflict:"Дата или лунные сведения требуют сверки",hold:"Источник и расчёт расходятся. Расчётная титхи не показана.",recordHold:"Источники расходятся в дате события. Она требует сверки.",unavailable:"Независимый расчёт лунного дня не подтверждён.",partial:"Точности даты недостаточно для определения дня.",details:"Подробности события",datePage:"Открыть этот день в календаре",summary:"Записи реестра",recording:"Запись",chronology:"Летопись",letters:"Письма",initiation:"Записи посвящений",year:"Год"}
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
export function dayLink(input:DayInput,lang:DayLang,label:string):string {
  const safe=escapeHtml(label);
  if(input.precision!=="day"||input.calendar!=="gregorian"||input.dayEligible===false||!isDay(input.iso))return safe;
  return `<a class="day-link" href="${dayPath(lang,input.iso)}" data-day-iso="${input.iso}">${safe}</a>`;
}
type Control = {date:string;place:string;source:string;corroboration?:string|null;calendar:string;description:string};
export type Dispute = {iso:string;place:Words|null;urls:string[];kind?:"event-date"};
const holdPlaceRu:Record<string,string>={Puri:"Пури",Calcutta:"Калькутта","New York City":"Нью-Йорк","Los Angeles":"Лос-Анджелес",London:"Лондон","New Vrindavan":"Новый Вриндаван",Atlanta:"Атланта",Mayapur:"Маяпур"};
const holdDates=new Set(["1874-02-06","1937-01-01","1966-09-23","1970-02-18","1971-09-01","1972-09-02","1975-03-02","1976-02-21"]);
export function disputedControls(rows:Control[]):Dispute[]{
  const holds=rows.filter(r=>holdDates.has(r.date));
  if(holds.length!==holdDates.size||new Set(holds.map(r=>r.date)).size!==holdDates.size)throw Error("Historical hold controls changed; review required");
  return holds.map(r=>({iso:r.date,place:{en:r.place,ru:holdPlaceRu[r.place]||r.place},urls:[r.source,r.corroboration].filter((x):x is string=>!!x)}));
}
/** Shared graph API contract. Source and certainty remain in the central index.
 * No local event copy; the independent compiler remains a check only. */
export type GraphHit={k:string;kind:string;type?:string;t:string;s?:string;href?:string;d?:string};
export type GraphDay={d:string;hits:GraphHit[]};
export type GraphCard=GraphHit & {text?:string;groups?:{rel:string;kind:string;t:string;n:number;hits:GraphHit[]}[]};
export const graphDayPath=(lang:DayLang,md:string)=>"/api/find/day?"+new URLSearchParams({l:lang,d:md});
export const graphCardPath=(lang:DayLang,key:string)=>"/api/find/card?"+new URLSearchParams({l:lang,k:key});
export const graphKey=(k:string)=>/^[a-z]+:[A-Za-z0-9._-]{1,110}$/.test(k);

/** Only the accepted explicit conflicts, never a parallel event index. */
export function eventDateDisputes(events:Event[],controls:Dispute[]):Dispute[]{
 const seen=new Set(controls.map(x=>x.iso)),by=new Map<string,Dispute>();
 for(const e of events)if(e.conflict&&!seen.has(e.iso)){
   const x=by.get(e.iso)??{iso:e.iso,place:e.rawPlace,urls:[],kind:"event-date" as const};
   for(const s of e.source)for(const url of s.urls??[])if(!x.urls.includes(url))x.urls.push(url);
   by.set(e.iso,x);
 }
 return [...by.values()];
}
