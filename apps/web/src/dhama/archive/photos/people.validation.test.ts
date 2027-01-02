import { strict as assert } from "node:assert";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readRolls, readPeople, type PhotoPerson } from "./catalogue";
const root=import.meta.dirname,rolls=readRolls(root),rows=JSON.parse(readFileSync(join(root,"people.json"),"utf8")) as PhotoPerson[],temp=mkdtempSync(join(tmpdir(),"photo-people-check-"));
try {
 const check=(data:unknown)=>{writeFileSync(join(temp,"people.json"),JSON.stringify(data));return readPeople(temp,rolls);};
 assert.equal(check(rows).length,1);assert.equal(rows[0].frame,"ct14-094");assert.equal(rows[0].person,"sp-f77f6b2cdd2e0c51cf598819");
 for(const invalid of [{frame:"ct14-095"},{person:"sp-000000000000000000000000"},{relation:"photographer"},{status:"pending-source-acceptance"},{source:"https://example.com"},{sourceAuthor:"BBT"},{month:"08"},{year:"1975"},{place:"Paris"},{day:"18"},{date:"1976-07-18"}])assert.throws(()=>check([{...rows[0],...invalid}]),/photo person|Photo person/);
 assert.throws(()=>check([...rows,rows[0]]),/photo person|Photo person/);console.log("Photo people: 12 fail-closed cases; one accepted relation.");
} finally {rmSync(temp,{recursive:true,force:true});}
