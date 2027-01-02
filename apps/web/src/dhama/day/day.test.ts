import {test} from "bun:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {gzipSync} from "node:zlib";
import {loadPublicSource} from "../events/compile";
import {dayBuckets,dayLink,isDay,disputedControls} from "./day";

const root=join(import.meta.dir,".."), controls=JSON.parse(readFileSync(join(root,"../../../../scripts/gcal/historical-controls.json"),"utf8")).rows;
const data=loadPublicSource(root), buckets=dayBuckets(data.events,controls);
test("one small file per solar day, full exact-event coverage, no duplicate events",()=>{
 assert.equal(buckets.size,366);
 const seen=new Set<string>();let max=0,gz=0;
 for(const [md,b] of buckets){assert.equal(b.md,md);const json=JSON.stringify(b);max=Math.max(max,Buffer.byteLength(json));gz=Math.max(gz,gzipSync(json).length);
 for(const e of b.events){assert.ok(e.dayEligible);assert.equal(e.iso.slice(5),md);assert.ok(!seen.has(e.id));seen.add(e.id);assert.equal("tithi" in e,false);}
 }
 assert.equal(seen.size,data.stats.dayEventCount);assert.ok(max<=30000);console.log({max,gz,events:seen.size});
});
test("the eight accepted controls expose their evidence, not computed tithi",()=>{
 const h=disputedControls(controls);assert.equal(h.length,8);
 for(const x of h){const b=buckets.get(x.iso.slice(5))!;assert.ok(b.disputes.some(y=>y.iso===x.iso));assert.ok(x.urls[0].startsWith("https://"));assert.equal("expectedEngine" in x,false);}
 assert.equal(buckets.get("09-23")!.events.some(e=>e.iso==="1966-09-23"&&e.members?.length===4),false);
});
test("date links do not create exact URLs from partial or unknown calendars",()=>{
 const base={iso:"1966-09-09",calendar:"gregorian" as const,precision:"day" as const,place:"place-new-york",source:[]};
 assert.match(dayLink(base,"ru","9 сентября"),/href="\/ru\/calendar\/1966-09-09"/);
 for(const x of [{...base,precision:"month" as const},{...base,precision:"year" as const},{...base,calendar:null},{...base,calendar:"julian" as const},{...base,dayEligible:false},{...base,iso:"2027-02-29"}])assert.equal(dayLink(x,"en","Date"),"Date");
 assert.ok(isDay("2000-02-29"));assert.ok(!isDay("1900-02-29"));assert.ok(!isDay("2027-13-01"));
});

