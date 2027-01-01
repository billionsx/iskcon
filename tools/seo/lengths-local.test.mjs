import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";

const SITE = "https://mahabhava.com";
let mode = "clean";
const srv = http.createServer((req,res) => {
 const p = req.url, loc = x => `<loc>${SITE}${x}</loc>`;
 if(p === "/sitemap.xml"){res.end("<sitemapindex>"+loc("/sitemap-pages.xml")+(mode==="incomplete"?loc("/sitemap-text-bg.xml"):"")+"</sitemapindex>");return;}
 if(p === "/sitemap-pages.xml"){res.end("<urlset>"+[...["/en-example","/hi-example","/bn-example"],...(mode==="incomplete"?["/missing","/prabhupada-books/test"]:[])].map(x=>"<url>"+loc(x)+"</url>").join("")+"</urlset>");return;}
 if(p === "/missing"){res.statusCode=404;res.end();return;}
 if(p === "/prabhupada-books/test"){res.end("<html><head></head></html>");return;}
 const title=p==="/en-example"?"A &amp; B &#x1F600; &eacute;":p==="/hi-example"?"नमस्ते":"নমস্কার";
 const desc=(mode==="bad"?"CANARY":"CANARY ").repeat(mode==="bad"?2:18);
 res.end(`<html><head><title>${title}</title><meta name="description" content="${desc}"></head><body><h1>Test</h1></body></html>`);
});
srv.listen(0,"127.0.0.1");await once(srv,"listening");
async function run(want){
 const child=spawn(process.execPath,[new URL("./lengths-local.mjs",import.meta.url).pathname,`http://127.0.0.1:${srv.address().port}`]);
 let out="",err="";child.stdout.on("data",x=>out+=x);child.stderr.on("data",x=>err+=x);
 const [status]=await once(child,"close");
 assert.equal(status,want,err+out);assert(!out.includes("CANARY"));
 const lines=out.trim().split("\n").filter(s=>s.startsWith("{")).map(JSON.parse);
 return {rows:lines.slice(0,-1),summary:lines.at(-1)};
}
try{
 const a=await run(0), r=Object.fromEntries(a.rows.map(x=>[x.path,x]));
 assert.deepEqual(r["/en-example"].title,[10,9,9]);
 assert.deepEqual(r["/hi-example"].title,[6,6,3]);
 assert.deepEqual(r["/bn-example"].title,[7,7,4]);
 assert.equal(a.summary.visited,3);
 mode="bad";assert.equal((await run(1)).summary.short,3);
 mode="incomplete";const b=(await run(2)).summary;assert.equal(b.visited,3);assert.equal(b.missing,1);assert.equal(b.needsR2,1);assert.equal(b.omitted.length,1);
 console.log("Г7: Unicode, HTML-сущности, неполное покрытие, без вывода текста — OK.");
}finally{srv.close()}
