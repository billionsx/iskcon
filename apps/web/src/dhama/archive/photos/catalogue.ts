import ct14 from "./ct14.json";
import ct08 from "./ct08-catalogue.json";

export type ArchivePhoto = { id:string; width:number; height:number; year:string; place:string; author:string; source:string; indexLine:number; };
// The archive is open in EN/RU; keep the other approved local translations ready without opening those routes.
export type Localized = Readonly<Record<"en"|"ru"|"hi"|"bn",string>>;
export type ArchiveGroup = { id:string; first:number; last:number; place:Localized; author:Localized; year:string; datePrecision:"year"; sourceScope:"series-range"; indexLine:number; showExistingRightsCredit:boolean; photos:readonly ArchivePhoto[] };
export type Photo = ArchivePhoto & { group:string };
export const CT14:ArchiveGroup = { id:"ct14",first:1,last:216,place:{en:"New York",ru:"Нью‑Йорк",hi:"न्यूयॉर्क",bn:"নিউ ইয়র্ক"},author:{en:"Visakha",ru:"Вишакха",hi:"विशाखा",bn:"বিশাখা"},year:"1976",datePrecision:"year",sourceScope:"series-range",indexLine:48,showExistingRightsCredit:true,photos:ct14 };
// CT08 contains catalogue claims and two derivative metadata generations, NOT a confirmed inventory.
// This PR proposes cut2 geometry. Claude checks all 606 objects and generation before integration/release.
export const CT08_CATALOGUE = ct08;
export function validatePendingCT08(){
 if(ct08.availability!=="unverified"||ct08.rights!=="unverified"||ct08.journal.row!==21||ct08.series!=="CT08"||ct08.date.precision!=="year"||ct08.date.scope!=="series-range"||ct08.place.scope!=="series-range"||ct08.photographer.scope!=="series-range"||ct08.date.value!=="1976"||ct08.place.value!=="Paris"||ct08.photographer.value!=="Murali Vadana"||ct08.records.length!==202||ct08.count!==202) throw Error("Invalid CT08 pending catalogue");
 ct08.records.forEach((p,i)=>{
  if(p.id!=="ct08-"+String(i+7).padStart(3,"0")||!p.source.endsWith("/"+p.id.toUpperCase()+".JPG")||!/^https:\/\/vanimedia\.org\/w\/images\//.test(p.source)||!(/^[a-f0-9]{40}$/.test(p.sourceSha1))||![p.sourceWidth,p.sourceHeight,p.sourceBytes,...Object.values(p.have),...Object.values(p.cut2)].every(n=>Number.isInteger(n)&&n>0))throw Error("Invalid CT08 pending record");
 });
}
export function compileCatalogue(groups:readonly ArchiveGroup[]){
 const photos:Photo[]=[],ids=new Set<string>(),groupIds=new Set<string>();
 if(!groups.length)throw Error("Empty photo archive");
 for(const group of groups){
  const {id,first,last,place,author,year,indexLine}=group;
  if(!/^ct\d{2,3}$/.test(id)||groupIds.has(id)||!Number.isInteger(first)||!Number.isInteger(last)||first<1||last>999||first>last||group.photos.length!==last-first+1||group.datePrecision!=="year"||group.sourceScope!=="series-range"||!/^\d{4}$/.test(year)||!["en","ru","hi","bn"].every(l=>place[l as keyof Localized]&&author[l as keyof Localized])||!Number.isInteger(indexLine)||indexLine<1)throw Error("Invalid archive group");
  groupIds.add(id);
  group.photos.forEach((p,i)=>{
   if(p.id!==id+"-"+String(first+i).padStart(3,"0")||ids.has(p.id)||!Number.isInteger(p.width)||p.width<=0||!Number.isInteger(p.height)||p.height<=0||p.year!==year||p.place!==place.en||p.indexLine!==indexLine||p.author!==author.en||!p.source.startsWith("https://vanimedia.org/w/images/")||!p.source.endsWith("/"+p.id.toUpperCase()+".JPG"))throw Error("Invalid archive photograph");
   ids.add(p.id);photos.push({...p,group:id});
  });
 }
 return {groups,photos};
}
export const CT08:ArchiveGroup = {id:"ct08",first:7,last:208,place:{en:"Paris",ru:"Париж",hi:"पेरिस",bn:"প্যারিস"},author:{en:"Murali Vadana",ru:"Мурали Вадана",hi:"मुरली वदन",bn:"মুরলী বদন"},year:"1976",datePrecision:"year",sourceScope:"series-range",indexLine:21,showExistingRightsCredit:false,photos:ct08.records.map(p=>({id:p.id,width:p.cut2.width,height:p.cut2.height,year:"1976",place:"Paris",author:"Murali Vadana",source:p.source,indexLine:21}))};
// Both groups are candidates on this branch. No runtime admission or external loading.
export const publishedCatalogue=()=>compileCatalogue([CT14,CT08]);
