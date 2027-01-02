/** Offline loopback server for the calendar review. Uses the existing graph index
 * from a full build; never calls live services or writes to the shared dist. */
import {existsSync,readFileSync,statSync} from "node:fs";
import {join,resolve,extname} from "node:path";
import {pathToFileURL} from "node:url";
const [sample,full,repo]=process.argv.slice(2,5).map(x=>resolve(x));
const {Index,findApi}=await import(pathToFileURL(join(repo,"apps/web/src/dhama/graph/find.ts")).href);
const i=new Index(async f=>{const p=join(full,"find",f);if(!existsSync(p))return null;const b=readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);});
const types:Record<string,string>={".html":"text/html; charset=utf-8",".css":"text/css",".js":"application/javascript",".svg":"image/svg+xml",".woff2":"font/woff2"};
const server=Bun.serve({hostname:"127.0.0.1",port:+(process.argv[5]||0),async fetch(r){
 const u=new URL(r.url),p=u.pathname;
 if(p==="/api/find/day"||p==="/api/find/card")return Response.json(await findApi(u,i));
 let file=/^\/(?:ru\/)?calendar(?:\/\d{4}-\d{2}-\d{2})?\/?$/.test(p)?join(sample,"calendar-day-pages",p.startsWith("/ru/")?"ru.html":"en.html"):join(sample,p);
 if(!existsSync(file)||!statSync(file).isFile())file=join(full,p);
 if(![sample,full].some(root=>file.startsWith(root+"/"))||!existsSync(file)||!statSync(file).isFile())return new Response("",{status:404});
 return new Response(readFileSync(file),{headers:{"content-type":types[extname(file)]||"application/octet-stream"}});
}});console.log("http://127.0.0.1:"+server.port);
