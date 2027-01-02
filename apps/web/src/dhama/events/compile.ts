/**
 * Public events, derived at build time. No runtime DB, no generated copy committed.
 * Keep provenance and civil-date precision; this adapter never calculates tithi.
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export type Words = { ru: string; en: string };
type Precision = "day" | "month" | "year";
type Evidence = "published-life" | "registry" | "individual" | "letter-bound" | "conflict";
type Source = { evidence: Evidence; reference: string; page: string; urls?: string[] };
type Member = { id: string; name: Words; page: string; source: Source; dhama?: string };
export type Event = {
  id: string; ru: string; en: string; kind: "life" | "recording" | "letter-summary" | "initiation-summary" | "initiation";
  who: string[]; place: string | null; rawPlace: Words | null; placeContextOnly?: true; uncertainPlace?: true; sameDaySummary?: true;
  iso: string; calendar: "gregorian" | "julian" | null; precision: Precision; to?: string; approximate?: true;
  tithi: null; source: Source[]; page: string; dayEligible: boolean;
  step?: 1 | 2 | 3; count?: number; members?: Member[]; sourceEntries?: number; conflict?: string; context?: Words[]; absorbed?: string[];
};
/** A reviewed pair: a bare chronology entry that is the very ceremony already held by the register. */
export type Rite = { factId: string; eventId: string; iso: string; sourceUrls: string[]; basis: Words };
type Fact = [number, string, string, (string | null)?, (string | null)?, string?];
type LifeDay = { d: string; to?: string; a?: 1; e?: Fact[]; r?: Fact[]; l?: number; i?: number; w?: [string, string]; ids?: {l?:string; i?:string} };
type More = { id: string; dhama?: string; day?: 1; q?: 1; l?: string; s2?: [string, string]; s3?: [string, string, string, string]; e?: Record<string, {u: string[]; p?: number}> };
type Disciple = [string, string, string, string, number, More];
type Disciples = { places: [string, string, string, string][]; people: Disciple[] };
type Places = Record<string, { name: Words; where: Words }>;
const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 24);
const read = <T,>(file: string): T => JSON.parse(readFileSync(file, "utf8"));
const pair = (ru?: string | null, en?: string | null): Words | null => ru && en ? { ru, en } : null;
const pairKey = (p: Words) => JSON.stringify([p.ru.trim().normalize("NFC"), p.en.trim().normalize("NFC")]);
const datePrecision = (s: string): Precision | null => {
  if (!/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(s)) return null;
  const [y,m,d] = s.split("-").map(Number);
  if (y < 1 || (m !== undefined && (m < 1 || m > 12))) return null;
  if (d !== undefined) {
    const t = new Date(0); t.setUTCFullYear(y, m-1, d);
    if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m-1 || t.getUTCDate() !== d) return null;
  }
  return d !== undefined ? "day" : m !== undefined ? "month" : "year";
};
function civil(iso: string, to?: string, approximate?: true) {
  const precision = datePrecision(iso);
  if (!precision || (to && (!datePrecision(to) || to < iso))) throw new Error("Invalid published date: " + iso + " " + (to || ""));
  // Both inputs concern 1896–1977 and 1953–1977; future earlier input has no inferred calendar.
  const calendar = Number(iso.slice(0,4)) >= 1752 ? "gregorian" as const : null;
  return { iso, calendar, precision, ...(to ? { to } : {}), ...(approximate ? { approximate } : {}),
    tithi: null, dayEligible: calendar !== null && precision === "day" && !to && !approximate };
}
function placeResolver(places: Places) {
  const by = new Map<string, string | null>();
  for (const [id,p] of Object.entries(places)) {
    if (!/^place-[a-z0-9-]+$/.test(id) || !p.name?.ru || !p.name?.en) continue;
    const key = pairKey(p.name); by.set(key, by.has(key) ? null : id);
  }
  // Explicit public chronology alias. Not a substring-based place guess; city precision only.
  const square = places["place-new-york"];
  if (square?.name.ru === "Нью-Йорк" && square.name.en === "New York")
    by.set(pairKey({ru:"Нью-Йорк, Вторая авеню, 26", en:"26 Second Avenue, New York"}), "place-new-york");
  return (p: Words | null): string | null => p ? by.get(pairKey(p)) ?? null : null;
}
const LIFE = "persons/content/prabhupada/life";
const lifePage = (year:string) => "/srila-prabhupada#" + year;
const disciplePage = (id:string, step:number) => "/disciples?step=" + step + "#" + id;
const stageLabel = (step:number):Words => step === 1 ? {ru:"Первое посвящение",en:"First initiation"} :
  step === 2 ? {ru:"Второе посвящение",en:"Second initiation"} : {ru:"Санньяса",en:"Sannyāsa"};
const prefix = {m:{ru:" дас",en:" dāsa"},f:{ru:" деви даси",en:" devī dāsī"},d:{ru:" даси",en:" dāsī"}};
function memberName(p: Disciple): Words {
  const s = prefix[p[2] as keyof typeof prefix];
  return {ru:p[1]+(s?.ru||""),en:p[0]+(s?.en||"")};
}
/** Known unresolved second initiation: public diary 22 Sept and participant 23 Sept.
 *  This is a date conflict, not an edited date. Do not index it as certain in day files.
 */
const disputed1966 = (iso:string,step:number,place:Words|null) => step===1 && ["1966-09-22","1966-09-23"].includes(iso) && place?.en==="New York";
// Editorial hold from docs/dhama/disciples-steps.md; stable public IDs, not a second date register.
const disputedSannyasa = new Set(["sp-66669b320f433fb912496a8f","sp-1d2577d22abfadda2de4b39e","sp-3fc9fd5e79b207e71558d29a"]);
const conflictLinks = {
  ny:["https://prabhupadabooks.com/diaries/beginning/3/3/thursday_22_september","https://satsvarupadasagoswami.com/sdgbook/free-write-journal-57/"],
  sannyasa:["https://www.lokanathswamiofferings.com/129th-offering-of-lokanath-swami-to-srila-prabhupada/","https://vedabase.io/en/library/transcripts/751206levrn/","https://iskconsannyasa.com/departed-sannyasis"]
};
const validSp = /^sp-[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function compile(life: Readonly<Record<string,LifeDay[]>>, disciples: Disciples, places: Places, rites: Rite[] = []) {
  const resolve = placeResolver(places), events: Event[] = [], groups = new Map<string,Event>();
  const stats = { lifeRows:0, lifeExactRows:0, lifeDayStrings:0, lifeNarratives:0, lifeRecordings:0,
    lifeLetterSummaries:0, lifeLetterEntries:0, lifeInitiationSummaries:0, lifeInitiationEntries:0,
    discipleRecords:disciples.people.length, stages:0, exactStages:0, partialStages:0, letterOnlyExcluded:0,
    undatedExcluded:0, boundExcluded:0, uncertainPlaceStages:0, conflicts:0, mergedLifeRows:0, mergedLifeSummaries:0,
    duplicateLifeInputs:0, dayEventCount:0, chronicleEventCount:0, dayFiles:0, years:0, individualSourceStages:0, registryOnlyEntries:0 };
  const seen = new Set<string>(), stageSeen = new Set<string>();
  const put = (event:Event) => { if (seen.has(event.id)) { stats.duplicateLifeInputs++; return; } seen.add(event.id); events.push(event); };
  const publicIds = new Set<string>();
  for (const p of disciples.people) {
    const x=p[5]; if(!validSp.test(x.id)||publicIds.has(x.id)) throw Error("Invalid or duplicate public disciple ID");
    publicIds.add(x.id);
    for (const step of [1,2,3] as const) {
      const raw = step===1 ? [p[3], x.day ? "c" : ""] : step===2 ? x.s2 : x.s3;
      if (!raw) continue;
      stats.stages++;
      const [iso,kind] = raw, key = x.id + ":" + step;
      if(!["","c","l","b"].includes(kind))throw Error("Unknown published stage kind: "+key);
      if(stageSeen.has(key)) throw Error("Repeated disciple stage");
      stageSeen.add(key);
      if (kind==="l") { stats.letterOnlyExcluded++; continue; }
      if (kind==="b") { stats.boundExcluded++; continue; }
      if (!iso) { stats.undatedExcluded++; continue; }
      const d = civil(iso);
      if ((d.precision==="day") !== (kind==="c")) throw Error("Exact stage requires explicit ceremony: "+key);
      if (d.precision==="day") stats.exactStages++; else stats.partialStages++;
      const individual=x.e?.[String(step)], index=step===1 ? p[4] : individual?.p ?? -1;
      const rawPlace=index>=0 ? pair(disciples.places[index]?.[1],disciples.places[index]?.[0]) : null;
      if(index>=0 && !rawPlace) throw Error("Invalid published place index: "+key);
      const uncertain=step===1 && x.q===1, nyHold=disputed1966(iso,step,rawPlace), sannyasaHold=step===3&&iso==="1975-12-03"&&disputedSannyasa.has(x.id), conflict=nyHold||sannyasaHold;
      if(uncertain)stats.uncertainPlaceStages++;
      if(conflict)stats.conflicts++;
      const place=uncertain ? null : resolve(rawPlace);
      // Public registry indicates exact day/partial date; individual URL is evidence, not automatic confirmation.
      const ownUrls=(individual?.u||[]).filter(u=>/^https:\/\//.test(u));
      const urls=[...new Set([...ownUrls,...(nyHold?conflictLinks.ny:sannyasaHold?conflictLinks.sannyasa:[])])];
      const evidence:Evidence=conflict?"conflict":urls.length?"individual":step===1&&x.l?"letter-bound":"registry";
      if(ownUrls.length)stats.individualSourceStages++; else stats.registryOnlyEntries++;
      const source:Source={evidence,reference:"disciples.json:"+x.id+":stage-"+step,page:disciplePage(x.id,step),...(urls.length?{urls}: {})};
      // Unknown or ambiguous places are summary groups on the same date, never a claim of one common ceremony.
      const groupKey=JSON.stringify([iso,step,rawPlace?pairKey(rawPlace):null,!!uncertain,!!conflict]);
      let event=groups.get(groupKey);
      if(!event){
        const title=stageLabel(step);
        event={id:"ev-init-"+hash(groupKey),ru:"Реестр учеников · "+title.ru,en:"Disciples register · "+title.en,kind:"initiation",sameDaySummary:true,
          who:["prabhupada"],place,rawPlace,...(uncertain?{uncertainPlace:true}:{}),...d,dayEligible:d.dayEligible&&!conflict,
          ...(conflict?{conflict:nyHold?"NY 1966-09-22/23: diary versus recollection; no exact lunar assertion":"Sannyāsa 1975-12-03 versus 1975-12-06; no exact lunar assertion"}:{}),
          step,count:0,members:[],source:[],page:"/disciples?step="+step+"#"+iso.slice(0,4)};
        groups.set(groupKey,event);
      }
      event.members!.push({id:x.id,name:memberName(p),page:source.page,source,...(x.dhama?{dhama:x.dhama}:{})});
      event.source.push(source); event.who.push(x.id); if(x.dhama)event.who.push(x.dhama);
    }
  }
  for(const event of groups.values()){
    event.members!.sort((a,b)=>a.id.localeCompare(b.id));event.count=event.members!.length;
    event.who=[...new Set(event.who)].sort();event.source.sort((a,b)=>a.reference.localeCompare(b.reference));put(event);
  }
  // The persistent source number stays unchanged on text/date/place edits.
  // Legacy hash is only a migration-compatible fallback for older input fixtures.
  const sourceIds=new Set<string>();
  const lifeId=(id:string|undefined,legacy:unknown)=>{
    if(id!==undefined&&!/^lf-[a-f0-9]{24}$/.test(id))throw Error("Invalid permanent life fact ID");
    const value="ev-life-"+(id?id.slice(3):hash(legacy));
    if(sourceIds.has(value))throw Error("Duplicate permanent life fact ID: "+value);
    sourceIds.add(value);return value;
  };
  const riteBy=new Map<string,Rite>();
  for(const x of rites){
    if(!/^lf-[a-f0-9]{24}$/.test(x.factId)||riteBy.has(x.factId))throw Error("Invalid or repeated rite fact: "+x.factId);
    if(!x.sourceUrls?.length||x.sourceUrls.some(u=>!/^https:\/\/\S+$/.test(u))||!x.basis?.ru||!x.basis?.en)throw Error("Rite without a source or basis: "+x.factId);
    riteBy.set(x.factId,x);
  }
  const firstReviewedGroup=events.find(e=>e.kind==="initiation" && e.iso==="1966-09-09" && e.step===1 && e.place==="place-new-york" && e.count===11 && !e.conflict && !e.uncertainPlace);
  for (const [year,rows] of Object.entries(life).sort()) {
    for (const row of rows) {
      if(row.d.slice(0,4)!==year)throw Error("Life row outside its source year: "+row.d);
      stats.lifeRows++; if(row.d.length===10)stats.lifeDayStrings++;
      if(row.ids && (Object.keys(row.ids).some(k=>k!=="l"&&k!=="i") || (row.ids.l!==undefined&&!row.l) || (row.ids.i!==undefined&&!row.i)))throw Error("Invalid aggregate IDs");
      const d=civil(row.d,row.to,row.a===1?true:undefined);
      if(d.dayEligible)stats.lifeExactRows++;
      const page=lifePage(year);
      const group=firstReviewedGroup;
      const fact=(f:Fact,kind:"life"|"recording")=>{
        const rawPlace=pair(f[3],f[4]),place=resolve(rawPlace);
        const id=lifeId(f[5],[row.d,row.to??null,!!row.a,kind,f[1],f[2],rawPlace]);
        const source:Source={evidence:"published-life",reference:LIFE+"/"+year+".json:"+id,page};
        // Exact reviewed same event: life narrative says 11 people and registry has 11 at same city/day/step.
        if(group && row.d==="1966-09-09" && d.dayEligible && kind==="life" && place==="place-new-york" &&
          f[1]==="Первое посвящение на Второй авеню: у жертвенного огня одиннадцать человек получают от Шрилы Прабхупады имена и чётки." &&
          f[2]==="At the first initiation on Second Avenue, eleven people received names and beads from Śrīla Prabhupāda beside the sacred fire.") {
          group.source.push(source,{evidence:"individual",reference:"Hayagrīva, Back to Godhead 1973; dated red address-book record",page:"/disciples?step=1#1966",urls:["https://www.backtogodhead.in/the-first-initiation-srila-prabhupada-opens-the-door-by-hayagriva-dasa-adhikari/","https://prabhupadabooks.com/y/srila-prabhupada-s/srila-prabhupada-s-little-red-address-book"]});
          group.ru="Шрила Прабхупада дал первое посвящение";group.en="Śrīla Prabhupāda gave first initiation";delete group.sameDaySummary;
          (group.context??=[]).push({ru:f[1],en:f[2]}); stats.mergedLifeRows++; return;
        }
        const rite=f[5]?riteBy.get(f[5]):undefined;
        if(rite){
          const target=events.find(e=>e.id===rite.eventId);
          if(!target||target.kind!=="initiation"||target.conflict||target.iso!==row.d||rite.iso!==row.d||!d.dayEligible)throw Error("Rite does not match its ceremony: "+rite.factId);
          target.source.push(source,{evidence:"individual",reference:rite.basis.en,page,urls:[...rite.sourceUrls]});
          (target.context??=[]).push({ru:f[1],en:f[2]});(target.absorbed??=[]).push(id);
          riteBy.delete(rite.factId);stats.mergedLifeRows++;return;
        }
        const nyHold=row.d==="1966-09-23" && kind==="life" && place==="place-new-york" && f[2]==="On Rādhāṣṭamī the second initiation was held: four disciples received names from Śrīla Prabhupāda, followed by the sacred fire and a feast.";
        const sannyasaHold=row.d==="1975-12-03" && kind==="life" && ["Śrīla Prabhupāda performed a fire sacrifice in the temple courtyard and gave sannyāsa to Lokanātha, Śrīdhara and Pṛthuputra.","Śrīla Prabhupāda gave each of the three new sannyāsīs a garland and told them to go out and preach at once."].includes(f[2]);
        const conflict=nyHold||sannyasaHold;
        if(conflict){stats.conflicts++; source.evidence="conflict";source.urls=nyHold?conflictLinks.ny:conflictLinks.sannyasa;}
        put({id,ru:f[1],en:f[2],kind,who:["prabhupada"],place,rawPlace,...d,...(conflict?{dayEligible:false,conflict:nyHold?"NY 1966-09-22/23: diary versus recollection":"Sannyāsa 1975-12-03 versus 1975-12-06"}:{}),source:[source],page});
      };
      for(const f of row.e??[]){stats.lifeNarratives++;fact(f,"life");}
      for(const f of row.r??[]){stats.lifeRecordings++;fact(f,"recording");}
      for(const k of ["l","i"] as const){
        const count=row[k]; if(!count)continue;
        if(!Number.isInteger(count)||count<1)throw Error("Invalid public aggregate count");
        const rawPlace=pair(row.w?.[0],row.w?.[1]); // day context, not evidence for each letter/ceremony
        const kind=k==="l"?"letter-summary":"initiation-summary";
        const id=lifeId(row.ids?.[k],[row.d,row.to??null,!!row.a,kind,rawPlace]);
        const source:Source={evidence:"published-life",reference:LIFE+"/"+year+".json:"+id,page};
        if(k==="l"){stats.lifeLetterSummaries++;stats.lifeLetterEntries+=count;}
        else {stats.lifeInitiationSummaries++;stats.lifeInitiationEntries+=count;}
        if(k==="i"&&group&&row.d==="1966-09-09"&&d.dayEligible&&count===1&&resolve(rawPlace)==="place-new-york"&&stats.mergedLifeRows===1){
          group.source.push(source); group.sourceEntries=count; stats.mergedLifeSummaries++; continue;
        }
        const hold=k==="i"&&((row.d==="1966-09-23"&&resolve(rawPlace)==="place-new-york")||row.d==="1975-12-03");
        if(hold){stats.conflicts++;source.evidence="conflict";source.urls=row.d==="1966-09-23"?conflictLinks.ny:conflictLinks.sannyasa;}
        put({id,ru:k==="l"?"Письма · запись хронологии":"Посвящения · записи хронологии, не число учеников",
          en:k==="l"?"Letters · chronology entry":"Initiations · chronology entries, not disciple count",
          kind,who:["prabhupada"],place:null,rawPlace,...(rawPlace?{placeContextOnly:true}:{}),...d,...(hold?{dayEligible:false,conflict:row.d==="1966-09-23"?"NY 1966-09-22/23: diary versus recollection":"Sannyāsa 1975-12-03 versus 1975-12-06"}:{}),sourceEntries:count,source:[source],page});
      }
    }
  }
  if(riteBy.size)throw Error("Rite fact is not in the chronology: "+[...riteBy.keys()].join(", "));
  events.sort((a,b)=>a.iso.localeCompare(b.iso)||a.id.localeCompare(b.id));
  const days:Record<string,Event[]>={},years:Record<string,{days:Record<string,string[]>;partial:Event[]}>={};
  for(const e of events){
    const y=years[e.iso.slice(0,4)]??={days:{},partial:[]};
    if(e.dayEligible){(days[e.iso]??=[]).push(e);(y.days[e.iso]??=[]).push(e.id);stats.dayEventCount++;}
    else{y.partial.push(e);stats.chronicleEventCount++;}
  }
  stats.dayFiles=Object.keys(days).length;stats.years=Object.keys(years).length;
  return {events,days,years,stats};
}
export function loadPublicSource(root:string) {
  const folder=join(root,"persons/content/prabhupada/life"),life:Record<string,LifeDay[]>={};
  for(const file of readdirSync(folder).sort()) if(/^\d{4}\.json$/.test(file)){
    const rows=read<LifeDay[]>(join(folder,file));
    for(const row of rows){
      if([...(row.e??[]),...(row.r??[])].some(f=>f.length!==6||!f[5])||(row.l&&!row.ids?.l)||(row.i&&!row.ids?.i))throw Error("Public chronology missing permanent IDs: "+file);
    }
    life[file.slice(0,4)]=rows;
  }
  return compile(life,read<Disciples>(join(root,"disciples/disciples.json")),read<Places>(join(root,"persons/places.json")),read<Rite[]>(join(root,"events/rite-context.json")));
}
export function eventFiles(root:string): [string,string][] {
  const data=loadPublicSource(root);
  const out:[string,string][] = Object.entries(data.days).map(([date,events])=>[`events-days/${date}.json`,JSON.stringify({date,events})]);
  for(const [year,value] of Object.entries(data.years)){
    const byMonth:Record<string,Event[]>={};
    for(const e of value.partial)(byMonth[e.iso.slice(0,e.precision==="year"?4:7)]??=[]).push(e);
    const partial=Object.entries(byMonth).sort().map(([period,events])=>{
      const file=`events-partial/${period}.json`;out.push([file,JSON.stringify({period,events})]);
      return {file,count:events.length};
    });
    out.push([`events-years/${year}.json`,JSON.stringify({year,days:value.days,partial})]);
  }
  return out;
}
