#!/usr/bin/env node
// node tools/seo/work-author-search.browser.cjs
// Local Playwright WebKit; metadata only, no real works text, media or network.
const assert=require("node:assert/strict"),fs=require("node:fs"),http=require("node:http"),{execFileSync}=require("node:child_process"),{resolve}=require("node:path"),{createRequire}=require("node:module");
const root=resolve(__dirname,"../.."), req=createRequire(resolve(root,"package.json")), {webkit}=req("playwright");
const generator=`import {ACHARYAS,worksAt,worksHtml} from "./apps/web/src/library/acharya/works";import {HEADS} from "./apps/web/src/dhama/persons/heads";
const out={};for(const l of ["ru","en"]){const path=(l==="ru"?"/ru":"")+"/acharya-books/works",html=worksHtml(worksAt(path).page);out[l]={path,html,authors:Object.entries(ACHARYAS).map(([by,a])=>{const h=HEADS.find(x=>x.slug===a.slug);return {by,name:a.name[l],aliases:[h.slug,...h.aliases]}})};}await Bun.write(Bun.stdout,JSON.stringify(out));`;
const fixtures=JSON.parse(execFileSync(process.env.BUN_BIN||"bun",["-e",generator],{cwd:root,encoding:"utf8",maxBuffer:2*1024*1024}));
const css=fs.readFileSync(resolve(root,"apps/web/src/dhama/standard.css"),"utf8")+fs.readFileSync(resolve(root,"apps/web/src/library/acharya/works.css"),"utf8");
const script=fs.readFileSync(resolve(root,"apps/web/src/library/acharya/works.client.js"),"utf8");
async function run(){
  const server=http.createServer((request,response)=>{
    const path=new URL(request.url,"http://localhost").pathname;
    if(path==="/works-client.js"){response.writeHead(200,{"Content-Type":"application/javascript"});return response.end(script);}
    const page=Object.values(fixtures).find(f=>f.path===path),l=path.startsWith("/ru/")?"ru":"en";
    response.writeHead(200,{"Content-Type":"text/html;charset=utf-8","Cache-Control":"no-store","Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'"});
    response.end('<!doctype html><html lang="'+l+'"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style></head><body class="dhs"><main>'+(page?.html??"<h1>Neutral target</h1>")+'</main><script src="/works-client.js"></script></body></html>');
  });
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const origin="http://127.0.0.1:"+server.address().port,b=await webkit.launch({headless:true});
  const stats={profiles:0,aliasQueries:0,nameQueries:0,compoundQueries:0,back:0,clear:0,errors:0,external:0};
  try{
    for(const [lang,f] of Object.entries(fixtures))for(const width of [390,820,1440]){
      const context=await b.newContext({viewport:{width,height:width===390?844:width===820?1180:900}}),page=await context.newPage();
      page.on("pageerror",()=>stats.errors++);page.on("request",r=>{if(!r.url().startsWith(origin+"/"))stats.external++});
      await page.goto(origin+f.path);
      const field=page.locator(".works input[type=search]"),clear=page.locator(".find-clear");
      await clear.waitFor({state:"attached"});
      const search=async(q)=>{
        await field.fill(q);assert.equal(await field.inputValue(),q);
        // Wait for the actual input handler + polite status (debounced 200ms).
        await page.waitForTimeout(250);
      };
      for(const a of f.authors){
        const section=page.locator("#"+a.by),count=await section.locator("li").count(),first=section.locator("li a").first(),href=await first.getAttribute("href"),title=await first.locator("b").textContent();
        for(const alias of a.aliases){
          await search(alias);assert.equal(await section.locator("li:not([hidden])").count(),count,lang+" "+alias);
          stats.aliasQueries++;
        }
        for(const name of [a.name,a.name.normalize("NFD").toUpperCase()]){
          await search(name);assert.equal(await section.locator("li:not([hidden])").count(),count,lang+" author name");
          stats.nameQueries++;
        }
        await search(a.aliases[0]+" "+title);
        const hits=await section.locator("li:not([hidden]) a").evaluateAll(links=>links.map(a=>a.getAttribute("href")));
        assert(hits.includes(href),lang+" author + title");stats.compoundQueries++;
      }
      const a=f.authors.find(x=>x.by==="gkdb"),query=a.aliases.at(-1),section=page.locator("#"+a.by);
      await search(query);
      const target=section.locator("li:not([hidden]) a").first(),href=await target.getAttribute("href");
      await target.focus();assert.equal(await page.evaluate(()=>document.activeElement.getAttribute("href")),href);
      await Promise.all([page.waitForURL(origin+href),target.press("Enter")]);
      await page.goBack();
      await page.waitForFunction(({q,href})=>document.querySelector(".works input")?.value===q&&document.activeElement?.getAttribute("href")===href,{q:query,href});
      assert.equal(await section.locator("li:not([hidden])").count(),1);
      assert(await section.locator("details[open]").count()>0);
      stats.back++;
      await clear.focus();await clear.press("Space");
      await page.waitForFunction(()=>document.querySelectorAll(".works li:not([hidden])").length===837&&document.querySelector(".works input")?.value==="");
      assert.equal(await page.evaluate(()=>document.activeElement.matches(".works input")),true);
      await page.waitForFunction(({lang})=>document.querySelector(".works-status")?.textContent===(lang==="ru"?"Все труды: 837":"All works: 837"),{lang});
      assert.equal(await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-innerWidth)),0);
      stats.clear++;stats.profiles++;await context.close();
    }
    assert.equal(stats.aliasQueries,120);assert.equal(stats.compoundQueries,24);assert.equal(stats.nameQueries,48);assert.equal(stats.back,6);assert.equal(stats.clear,6);
    assert.equal(stats.external,0);assert.equal(stats.errors,0);console.log(stats);
  } finally{await b.close();await new Promise(r=>server.close(r));}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
