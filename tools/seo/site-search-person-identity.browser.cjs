/* Registered person identity in actual site-search, all API responses synthetic and local. */
const fs=require("node:fs"),path=require("node:path"),http=require("node:http"),os=require("node:os"),assert=require("node:assert/strict"),{execFileSync}=require("node:child_process"),{webkit}=require("playwright"),esbuild=require("esbuild");
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),"site-search-"));
 try{
 const bundle=await esbuild.build({entryPoints:["apps/web/src/dhama/search/client.tsx"],bundle:true,platform:"browser",format:"esm",jsx:"automatic",define:{"import.meta.env.VITE_API_BASE":'"/api"',"import.meta.env.DEV":"false"},loader:{".svg":"empty",".css":"empty",".webp":"empty",".jpg":"empty",".jpeg":"empty",".png":"empty",".mp4":"empty",".woff2":"empty",".woff":"empty"},write:false,logLevel:"error"});
 fs.mkdirSync(path.join(dir,"assets"),{recursive:true});fs.writeFileSync(path.join(dir,"assets/client.js"),bundle.outputFiles[0].contents);
 execFileSync(process.env.BUN??"bun",["-e",`import {buildSearch} from "./apps/web/src/dhama/search/build";buildSearch(${JSON.stringify(dir)},"/assets/client.js")`],{stdio:"pipe"});
 const counts=[];
 const cases=[
  {queries:["Праудхамайя","Праудха-Мая"],id:"praudha-maya",slug:"praudha-maya",extra:true},
  {queries:["Śrīla Rāmānanda Rāya","Srila Ramananda Raya","Рамананда-Рай"],id:"ramananda-raya",slug:"ramananda-ray"},
  {queries:["ac-bhaktivedanta-swami","Бхактиведанта-Свами"],id:"prabhupada",slug:"srila-prabhupada"}
 ];
 const result=q=>{const c=cases.find(x=>x.queries.includes(q));return {exact:null,personalities:c?[{id:c.id,type:"person",name_ru:"Fixture person",name_iast:"Fixture person"},...(c.extra?[{id:"shiva",type:"person",name_ru:"Fixture independent",name_iast:"Fixture independent"}]:[])]:[],places:[],scriptures:[],tirthas:[],verses:[],chapters:[],prayers:[],pages:[],centers:[]};};
 const server=http.createServer((req,res)=>{const u=new URL(req.url,"http://localhost"),p=u.pathname;counts.push(p);res.setHeader("Content-Security-Policy","default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; connect-src 'self'");
 const json=x=>{res.setHeader("Content-Type","application/json");res.end(JSON.stringify(x));};
 if(p==="/api/search")return json(result(u.searchParams.get("q")));if(p==="/api/places")return json({items:[]});if(p==="/api/books/catalog")return json([]);if(p==="/data/vaisnava-locations.json")return json([]);
 if(p==="/search"||p==="/ru/search"){res.setHeader("Content-Type","text/html; charset=utf-8");return res.end(fs.readFileSync(path.join(dir,"search-pages",p.startsWith("/ru/")?"ru.html":"en.html")));}
 if(p.startsWith("/assets/")&&fs.existsSync(path.join(dir,p))){res.setHeader("Content-Type",p.endsWith(".js")?"text/javascript":p.endsWith(".css")?"text/css":"application/json");return res.end(fs.readFileSync(path.join(dir,p)));}
 if(cases.some(c=>p==="/"+c.slug||p==="/ru/"+c.slug)){res.setHeader("Content-Type","text/html; charset=utf-8");return res.end("<!doctype html><title>Fixture</title><h1>Fixture target</h1>");}
 res.writeHead(404).end();});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const host="http://127.0.0.1:"+server.address().port,browser=await webkit.launch({headless:true});let success=0;
 try{for(const lang of ["en","ru"])for(const [i,[width,height]] of [[390,844],[820,1180],[1440,900]].entries()){
 const context=await browser.newContext({viewport:{width,height}}),page=await context.newPage(),errors=[],ext=[];page.on("pageerror",e=>errors.push(e.message));await context.route("**/*",r=>{if(!r.request().url().startsWith(host)){ext.push(r.request().url());return r.abort()}return r.continue()});
 const origin=host+(lang==="ru"?"/ru/search":"/search"),c=cases[i],target=(lang==="ru"?"/ru":"")+"/"+c.slug;
 await page.goto(origin);const input=page.locator("#site-search-content input");await input.waitFor();
 for(const q of c.queries){const response=page.waitForResponse(r=>{const u=new URL(r.url());return u.pathname==="/api/search"&&u.searchParams.get("q")===q});await input.fill(q);await response;await page.waitForTimeout(100);
 const rows=page.locator(".site-search-results a");await rows.first().waitFor();assert.equal(await rows.first().getAttribute("href"),target,q);assert.equal(await rows.locator("xpath=self::a[@href='"+target+"']").count(),1);
 if(c.id!==c.slug)assert.equal(await rows.locator("xpath=self::a[@href='/"+c.id+"']").count(),0);
 if(c.extra)assert.equal(await rows.locator("xpath=self::a[@href='/shiva']").count(),1);
 }
 const final=c.queries.at(-1);await input.focus();await input.press("ArrowDown");assert.equal(await page.locator(".site-search-results a").first().getAttribute("data-active"),"true");await input.press("Enter");await page.waitForURL(host+target);await page.getByText("Fixture target",{exact:true}).waitFor();await page.goBack();await page.waitForURL(origin+"?q="+encodeURIComponent(final).replace(/%20/g,"+"));
 const row=page.locator(".site-search-results a[href='"+target+"']");await row.waitFor();assert.equal(await page.locator("#site-search-content input").inputValue(),final);await page.waitForFunction(href=>document.activeElement?.getAttribute("href")===href,target);assert.equal(errors.length,0);assert.equal(ext.length,0);console.log(lang,width,c.slug,"PASS",c.queries.length);success++;await context.close();
 }}finally{await browser.close();await new Promise(r=>server.close(r));}
 console.log("PASS",success,"profiles");
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e.stack);process.exit(1)});
