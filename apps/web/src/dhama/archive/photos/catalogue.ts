import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import ct14 from "./ct14.json";
import anchors from "../../../../../../docs/dhama/disciples-history/anchors.json";
export type Fact = {year:string;place:string;placeRu:string;author:string;authorRu:string;journalRow:number|null};
type Row = [number,number,number,number,number,string,number];
export type Roll = {film:string;groups:Fact[];rows:Row[]};
export type Caption = {id:string;source:string;year:string;place:string;placeRu:string;author:string;authorRu:string;activity:string;activityRu:string;event:string;eventRu:string;date?:string;dateSource?:string;sourceKind?:"portfolio-title";sourceFilename?:string;eventSource?:string};
export type JournalEvent = {film:string;first:number;last:number;journalRow:number;year:string;place:string;placeRu:string;event:string;eventRu:string;scope:"journal-range";source:string;corroboration:string};
export type PhotoPerson = {frame:string;person:string;relation:"pictured";status:"accepted";source:string;sourceKind:string;sourceAuthor:string;sourceAuthorRu:string;sourceTitle:string;sourceImageCode:string;year:string;month:string;place:string;placeRu:string;description:string;descriptionRu:string;name:string;nameRu:string;identitySource:string};
export type Photo = {id:string;film:string;width:number;height:number;sourceWidth:number;sourceHeight:number;source:string;fact:Fact};
const counts:Record<string,number> = {"ct01":100,"ct02":102,"ct03":99,"ct04":189,"ct05":197,"ct06":217,"ct07":170,"ct08":222,"ct09":216,"ct10":210,"ct11":216,"ct12":225,"ct13":211,"ct14":216,"ct15":215,"ct16":202,"ct17":201,"ct18":200,"ct19":216,"ct20":219,"ct21":213,"ct22":212,"ct23":216,"ct24":218,"ct25":219,"ct26":203,"ct27":201,"ct28":218,"ct29":216,"ct30":216,"ct31":193,"ct32":213,"ct33":219,"ct34":216,"ct35":222,"ct36":200,"ct37":220,"ct38":213,"ct39":213,"ct40":63,"ct41":216,"ct42":212,"ct43":205,"ct44":191,"ct45":195,"ct46":209,"ct47":205,"ct48":216,"ct49":216,"ct50":207,"ct51":157,"ct52":191,"ct53":202,"ct54":147,"ct55":213,"ct60":209};
/** ct42-213, ct42-214: в журнале BBT, строка 192, «all rights reserved, Jehangir Gazdar». Не показываем, пока право на них не подтверждено. */
const exclude = new Set(["ct42-213","ct42-214","ct03-044","ct04-036","ct04-037","ct04-038","ct04-039","ct04-147"]);
export const code=(film:string,n:number)=>film+"-"+String(n).padStart(3,"0");
export function photoOf(roll:Roll,row:Row):Photo{
 const [n,width,height,sourceWidth,sourceHeight,source,gid]=row;
 return {id:code(roll.film,n),film:roll.film,width,height,sourceWidth,sourceHeight,source,fact:roll.groups[gid]};
}
export function readRolls(root:string):Roll[]{
 const dir=join(root,"rolls"), names=readdirSync(dir).filter(n=>/^ct\d{2}\.json$/.test(n)).sort();
 if(names.length!==56)throw Error("Incomplete archive rolls");
 const rolls:Roll[]=[],ids=new Set<string>();
 for(const name of names){
  const roll=JSON.parse(readFileSync(join(dir,name),"utf8")) as Roll;
  if(name!==roll.film+".json"||!counts[roll.film]||roll.rows.length!==counts[roll.film]||!roll.groups.length)throw Error("Invalid roll "+name);
  for(const g of roll.groups){
   if(![g.year,g.place,g.placeRu,g.author,g.authorRu].every(x=>typeof x==="string")||g.year&&!/^\d{4}$/.test(g.year)||!!g.place!==!!g.placeRu||!!g.author!==!!g.authorRu||g.journalRow!==null&&(!Number.isInteger(g.journalRow)||g.journalRow<1)||g.journalRow===null&&(g.year||g.place||g.author))throw Error("Invalid journal group "+name);
  }
  let last=0;
  for(const row of roll.rows){
   if(row.length!==7)throw Error("Invalid roll row");
   const p=photoOf(roll,row),[n,w,h,sw,sh,source,gid]=row;
   if(![n,w,h,sw,sh,gid].every(Number.isInteger)||n<=last||n>999||w<=0||h<=0||sw<w||sh<h||gid<0||gid>=roll.groups.length||exclude.has(p.id)||ids.has(p.id)||!/^https:\/\/vanimedia\.org\/w\/images\//.test(source)||!source.endsWith("/"+p.id.toUpperCase()+".JPG"))throw Error("Invalid photo "+p.id);
   ids.add(p.id);last=n;
  }
  rolls.push(roll);
 }
 if(ids.size!==11138||!ids.has("ct33-015"))throw Error("Wrong archive total");
 const first=rolls.find(r=>r.film==="ct14")!;
 for(let i=0;i<ct14.length;i++){
  const p=photoOf(first,first.rows[i]),old=ct14[i];
  if(p.id!==old.id||p.width!==old.width||p.height!==old.height||p.source!==old.source||p.fact.year!==old.year||p.fact.place!==old.place||p.fact.author!==old.author||p.fact.journalRow!==old.indexLine)throw Error("CT14 regression "+old.id);
 }
 return [first,...rolls.filter(r=>r!==first)];
}
export function captionFact(g:Fact,c?:Caption):Fact {
 return c?{...g,year:c.year||g.year,place:c.place||g.place,placeRu:c.placeRu||g.placeRu,author:c.author||g.author,authorRu:c.authorRu||g.authorRu}:g;
}
export function readCaptions(root:string,rolls:Roll[]):Record<string,Caption>{
 const rows=JSON.parse(readFileSync(join(root,"captions.json"),"utf8")) as Caption[];
 if(!Array.isArray(rows))throw Error("Invalid caption catalogue");
 const facts=new Map(rolls.flatMap(r=>r.rows.map(row=>[code(r.film,row[0]),r.groups[row[6]]] as const)));
 const out:Record<string,Caption>={};
 for(const c of rows){
  if(!c||typeof c.id!=="string"||!facts.has(c.id)||Object.prototype.hasOwnProperty.call(out,c.id)||![c.source,c.year,c.place,c.placeRu,c.author,c.authorRu,c.activity,c.activityRu,c.event,c.eventRu].every(v=>typeof v==="string")||c.year&&!/^\d{4}$/.test(c.year)||!!c.place!==!!c.placeRu||!!c.author!==!!c.authorRu||!!c.activity!==!!c.activityRu||!!c.event!==!!c.eventRu||!c.year&&!c.place&&!c.author&&!c.activity&&!c.event)throw Error("Invalid caption "+c?.id);
  const url=new URL(c.source);
  // Карточка фотоархива BBT: имя файла на ней обязано назвать тот же кадр. На страницу имя файла не уходит.
  if(c.sourceKind!==undefined||c.sourceFilename!==undefined){const m=/^(?:[a-z]?\d+\/)?SP-CT(\d{3})\/(\d{2,3})$/.exec(c.sourceFilename??"");if(c.sourceKind!=="portfolio-title"||!m||code("ct"+m[1].replace(/^0/,""),+m[2])!==c.id||!/^https:\/\/images\.bbtmedia\.com\/node\/\d+$/.test(c.source))throw Error("Caption source mismatch "+c.id);}
  else if(url.origin!=="https://yoga.krishna.com"||url.pathname!=="/cgi-bin/ImageFolio42/imageFolio.cgi"||url.searchParams.get("action")!=="view"||url.searchParams.get("image")!==c.id.toUpperCase()+".jpg"||url.searchParams.get("link")!=="Prabhupada_Photos"||[...url.searchParams.keys()].join(",")!=="action,image,img,link,tt"||!/^\d+$/.test(url.searchParams.get("img")||"")||url.searchParams.get("tt")!==""||url.hash||url.username||url.password)throw Error("Caption source mismatch "+c.id);
  if(c.eventSource!==undefined&&(!c.event||typeof c.eventSource!=="string"||!/^https:\/\/vedabase\.io\/en\/library\/(?:letters|transcripts|spl)\/[a-z0-9/-]+\/$/.test(c.eventSource)))throw Error("Invalid caption event source "+c.id);
  if(c.date!==undefined||c.dateSource!==undefined){if(typeof c.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(c.date)||c.date.slice(0,4)!==c.year||!c.event||typeof c.dateSource!=="string"||!/^https:\/\/(?:vedabase\.io\/en\/library\/(?:letters|transcripts|spl)\/[a-z0-9/-]+|prabhupadavani\.org\/bio\/transcendental-diary\/volume-\d+\/chapter-\d+)\/$/.test(c.dateSource))throw Error("Invalid caption day "+c.id);const day=new Date(c.date+"T00:00:00Z");if(!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==c.date)throw Error("Invalid caption day "+c.id);}
  const g=facts.get(c.id)!;
  for(const field of ["year","place","placeRu","author","authorRu"] as const)if(c[field]&&g[field]&&c[field]!==g[field])throw Error("Caption conflicts with journal "+c.id+" "+field);
  const {sourceFilename:_file,sourceKind:_kind,...shown}=c;out[c.id]=shown;
 }
 return out;
}
export function readJournalEvents(root:string,rolls:Roll[]):JournalEvent[]{
 const ranges=JSON.parse(readFileSync(join(root,"journal-events.json"),"utf8")) as JournalEvent[];
 if(!Array.isArray(ranges))throw Error("Invalid journal events");
 const seen=new Set<string>(),byFilm=new Map(rolls.map(r=>[r.film,r]));
 for(const e of ranges){
  if(!e||!byFilm.has(e.film)||!Number.isInteger(e.first)||!Number.isInteger(e.last)||e.first<1||e.last<e.first||e.last>999||!Number.isInteger(e.journalRow)||e.journalRow<1||!/^\d{4}$/.test(e.year)||![e.place,e.placeRu,e.event,e.eventRu].every(v=>typeof v==="string"&&v.trim())||e.scope!=="journal-range"||e.source!=="https://yoga.krishna.com/sp/_index.pdf#page=1"||!/^https:\/\/vedabase\.io\/en\/library\/(?:letters|transcripts|spl)\/[a-z0-9/-]+\/$/.test(e.corroboration))throw Error("Invalid journal event");
  const roll=byFilm.get(e.film)!,byNumber=new Map(roll.rows.map(row=>[row[0],roll.groups[row[6]]]));
  for(let n=e.first;n<=e.last;n++){
   const id=code(e.film,n),g=byNumber.get(n);
   if(!g||seen.has(id)||g.journalRow!==e.journalRow||g.year!==e.year||g.place!==e.place||g.placeRu!==e.placeRu)throw Error("Journal event conflicts "+id);
   seen.add(id);
  }
 }
 return ranges;
}
export function readPeople(root:string,rolls:Roll[]):PhotoPerson[]{
 const records=JSON.parse(readFileSync(join(root,"people.json"),"utf8")) as PhotoPerson[];
 if(!Array.isArray(records))throw Error("Invalid photo people");
 const ids=new Set(Object.values(anchors.sp)),facts=new Map(rolls.flatMap(r=>r.rows.map(row=>[code(r.film,row[0]),r.groups[row[6]]] as const))),seen=new Set<string>();
 for(const r of records){
  if(!r||r.relation!=="pictured"||r.status!=="accepted"||!ids.has(r.person)||!facts.has(r.frame)||r.sourceImageCode!==r.frame.toUpperCase()||r.sourceKind!=="saved-republication"||r.source!=="https://devoteesvaishnava.blogspot.com/2010_03_08_archive.html?m=0"||r.identitySource!=="https://sp.krishna.com/disciples_b"||r.sourceAuthor!=="Hari Sauri dāsa"||r.sourceAuthorRu!=="Хари Шаури дас"||r.sourceTitle!=="Australia 1974 — Jet-age parivrajakacarya"||r.frame!=="ct14-094"||r.person!=="sp-f77f6b2cdd2e0c51cf598819"||r.name!=="Buddhimanta"||r.nameRu!=="Буддхиманта"||r.month!=="07"||![r.description,r.descriptionRu].every(v=>typeof v==="string"&&v.trim()))throw Error("Invalid photo person");
  const f=facts.get(r.frame)!,key=r.frame+"|"+r.person;if(seen.has(key)||f.year!==r.year||f.place!==r.place||f.placeRu!==r.placeRu||Object.prototype.hasOwnProperty.call(r,"day")||Object.prototype.hasOwnProperty.call(r,"date"))throw Error("Photo person conflicts "+r.frame);
  seen.add(key);
 }
 return records;
}
export function compileCatalogue(root:string){
 const rolls=readRolls(root),captions=readCaptions(root,rolls);
 return {rolls,captions,people:readPeople(root,rolls),journalEvents:readJournalEvents(root,rolls),total:rolls.reduce((n,r)=>n+r.rows.length,0),first:rolls[0].rows.slice(0,12).map(row=>photoOf(rolls[0],row))};
}
