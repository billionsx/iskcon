// Offline pilot. Never import this module into the archive or publish its pending data.
"use strict";
const candidate=require("./people-pilot.json");
const required=["frame","person","relation","status","source","sourceKind","sourceAuthor","sourceTitle","sourceImageCode","year","month","place","placeRu","description","descriptionRu","name","nameRu","identitySource"];
const source="https://devoteesvaishnava.blogspot.com/2010_03_08_archive.html?m=0", identity="https://sp.krishna.com/disciples_b";
function validated(data,photos,people){
 if(data.schema!==1||!Array.isArray(data.relations))throw Error("pilot schema");
 const seen=new Set(),out=[];
 for(const r of data.relations){
  if(!r||Object.keys(r).length!==required.length||!required.every(k=>typeof r[k]==="string"&&r[k])||r.relation!=="pictured"||!["pending-source-acceptance","accepted"].includes(r.status)||!/^ct\d{2}-\d{3}$/.test(r.frame)||!/^sp-[a-f0-9]{24}$/.test(r.person)||r.source!==source||r.identitySource!==identity||r.sourceKind!=="saved-republication"||r.sourceAuthor!=="Hari Sauri dasa"||r.sourceTitle!=="Australia 1974 — Jet-age parivrajakacarya"||r.sourceImageCode!==r.frame.toUpperCase()||!/^\d{4}$/.test(r.year)||!/^(0[1-9]|1[0-2])$/.test(r.month))throw Error("pilot evidence");
  const p=photos.get(r.frame),person=people.get(r.person),key=r.frame+"|"+r.person+"|"+r.relation;
  if(seen.has(key)||!p||!person||p.year!==r.year||p.place!==r.place||p.placeRu!==r.placeRu||person.name!==r.name||person.nameRu!==r.nameRu)throw Error("pilot identity");
  seen.add(key);
  if(r.status==="accepted")out.push(r);
 }
 return out;
}
function linkFor(lang,r,direction){
 if(!["en","ru"].includes(lang)||!["photo","person"].includes(direction)||!/^ct\d{2}-\d{3}$/.test(r.frame)||!/^sp-[a-f0-9]{24}$/.test(r.person))throw Error("pilot link");
 return (lang==="ru"?"/ru":"")+(direction==="photo"?"/srila-prabhupada/photos#"+r.frame:"/disciples#"+r.person);
}
module.exports={candidate,validated,linkFor};
