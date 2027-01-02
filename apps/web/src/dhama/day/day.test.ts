import {test} from "bun:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {loadPublicSource} from "../events/compile";
import {dayLink,isDay,disputedControls,eventDateDisputes,graphDayPath,graphCardPath,graphKey} from "./day";
const root=join(import.meta.dir,".."),controls=JSON.parse(readFileSync(join(root,"../../../../scripts/gcal/historical-controls.json"),"utf8")).rows;
const data=loadPublicSource(root);
test("single shared API address, no parallel per-day files",()=>{
 assert.equal(graphDayPath("ru","09-17"),"/api/find/day?l=ru&d=09-17");
 assert.equal(graphDayPath("en","02-29"),"/api/find/day?l=en&d=02-29");
 assert.equal(graphCardPath("ru","event:initiation-1966-09-09-new-york"),"/api/find/card?l=ru&k=event%3Ainitiation-1966-09-09-new-york");
 assert.ok(graphKey("event:initiation-1966-09-09-new-york"));assert.ok(!graphKey("https://example.com"));
});
test("eight historical controls plus the existing event-date conflict, no computed tithi",()=>{
 const h=disputedControls(controls);assert.equal(h.length,8);
 for(const x of h){assert.ok(x.urls[0].startsWith("https://"));assert.equal("expectedEngine" in x,false);}
 const other=eventDateDisputes(data.events,h);assert.equal(other.length,1);assert.equal(other[0].iso,"1975-12-03");assert.equal(other[0].kind,"event-date");
});
test("date links do not create exact URLs from partial or unknown calendars",()=>{
 const base={iso:"1966-09-09",calendar:"gregorian" as const,precision:"day" as const,place:"place-new-york",source:[]};
 assert.match(dayLink(base,"ru","9 сентября"),/href="\/ru\/calendar\/1966-09-09"/);
 for(const x of [{...base,precision:"month" as const},{...base,precision:"year" as const},{...base,calendar:null},{...base,calendar:"julian" as const},{...base,dayEligible:false},{...base,iso:"2027-02-29"}])assert.equal(dayLink(x,"en","Date"),"Date");
 assert.ok(isDay("2000-02-29"));assert.ok(!isDay("1900-02-29"));assert.ok(!isDay("2027-13-01"));
});
