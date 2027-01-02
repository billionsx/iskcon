/** Run from root: node tools/seo/shelf-works-link.browser.cjs. Actual lightweight LibraryApp, neutral resources, no external network. */
const {execFileSync}=require("child_process"),fs=require("fs"),os=require("os"),path=require("path"),http=require("http"),assert=require("assert/strict"),{webkit}=require("playwright"),esbuild=require("esbuild");
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"shelf-works-link-")),fixtureFile=path.join(tmp,"fixture.json"),dist=path.join(tmp,"dist");
(async()=>{execFileSync(process.env.BUN??"bun",["tools/seo/shelf-works-link.test.ts"],{env:{...process.env,SHELF_WORKS_FIXTURE:fixtureFile},stdio:"inherit"});
const fixtures=JSON.parse(fs.readFileSync(fixtureFile,"utf8"));
const build=await esbuild.build({stdin:{contents:'import "./apps/web/src/library/main.tsx";',resolveDir:process.cwd(),sourcefile:"shelf-works-fixture.tsx",loader:"tsx"},bundle:true,platform:"browser",format:"esm",splitting:true,jsx:"automatic",define:{"import.meta.env.VITE_API_BASE":'"/api"',"import.meta.env.DEV":"false"},loader:{".svg":"empty",".css":"empty",".webp":"empty",".jpg":"empty",".jpeg":"empty",".png":"empty",".mp4":"empty",".woff2":"empty",".woff":"empty"},outdir:dist,metafile:true,logLevel:"warning"});
const entry=path.basename(Object.entries(build.metafile.outputs).find(([,v])=>v.entryPoint?.endsWith("shelf-works-fixture.tsx"))[0]);
const css=["ui/globals.css","styles.css","dhama/standard.css","dhama/menu/menu.css","library/library.css","library/shelf.css"].map(p=>fs.readFileSync("apps/web/src/"+p,"utf8")).join("\n");
const placeholder='<svg xmlns="http://www.w3.org/2000/svg" width="96" height="128"><rect width="96" height="128" fill="#555"/></svg>';
const srv=http.createServer((req,res)=>{const u=new URL(req.url,"http://local"),p=u.pathname,m=/^\/(?:(ru|hi|bn)\/)?acharya-books$/.exec(p);
if(m){const l=m[1]||"en",mode=u.searchParams.get("mode"),body=fixtures[l];res.writeHead(200,{"Content-Type":"text/html;charset=utf-8","Cache-Control":"no-store","Content-Security-Policy":"default-src 'self';script-src 'self';style-src 'self' 'unsafe-inline';img-src 'self' data:;font-src 'self' data:;media-src 'none'"});
if(l==="hi"||l==="bn")return res.end(body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,"").replace(/<link rel="stylesheet"[^>]*>/g,'<link rel="stylesheet" href="/style.css">'));
return res.end('<!doctype html><html lang="'+l+'"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body><div id="root">'+body+'</div><script type="module" src="/'+entry+'"></script></body></html>');}
if(/^\/(?:ru\/|hi\/|bn\/)?acharya-books\/works$/.test(p)){res.writeHead(200,{"Content-Type":"text/html;charset=utf-8"});return res.end('<!doctype html><html><body><h1 id="fixture-target">Neutral destination</h1></body></html>');}
if(p==="/style.css"){res.writeHead(200,{"Content-Type":"text/css"});return res.end(css);}
if(/^\/[\w.-]+\.js$/.test(p)&&fs.existsSync(dist+p)){res.writeHead(200,{"Content-Type":"application/javascript"});return res.end(fs.readFileSync(dist+p));}
if(p.startsWith("/api/")){res.writeHead(200,{"Content-Type":"application/json"});return res.end(JSON.stringify({items:[],user:null}));}
if(/\.(png|jpg|webp|jpeg|svg)$/.test(p)){res.writeHead(200,{"Content-Type":"image/svg+xml"});return res.end(placeholder);}
res.writeHead(404);res.end("");});await new Promise(r=>srv.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+srv.address().port,b=await webkit.launch();let before=0,hydrated=0,indic=0,external=0,errors=0;
try{for(const width of [390,820,1440])for(const lang of ["en","ru","hi","bn"]){let root=(lang==="en"?"":"/"+lang)+"/acharya-books",target=root+"/works",viewport={width,height:width===390?844:width===820?1180:900};
const watch=p=>{p.on("pageerror",()=>errors++);p.on("request",r=>{if(!r.url().startsWith(origin+"/"))external++;});};
const c=await b.newContext({viewport,javaScriptEnabled:false}),p=await c.newPage();watch(p);await p.goto(origin+root);
const scope=lang==="hi"||lang==="bn"?"main":"#pre",link=p.locator(scope+' a[href="'+target+'"]');assert.equal(await link.count(),1,root);await link.click();await p.waitForURL(origin+target);await p.locator("#fixture-target").waitFor();await c.close();
if(lang==="hi"||lang==="bn"){indic++;continue;}before++;
const h=await b.newContext({viewport}),q=await h.newPage();watch(q);await q.goto(origin+root);await q.locator(".lib-grid").waitFor({timeout:15000});assert.equal(await q.locator("#pre").count(),0);const foot=q.locator('.gf-map a[href="'+target+'"]');assert.equal(await foot.count(),1,root+" footer link");const sec=foot.locator("xpath=ancestor::section"),toggle=sec.locator("h3 button");
if(width<1069&&await toggle.count()&&await toggle.getAttribute("aria-expanded")==="false")await toggle.click();
await foot.click();await q.waitForURL(origin+target);await q.locator("#fixture-target").waitFor();hydrated++;await h.close();}
assert.equal(before,6);assert.equal(hydrated,6);assert.equal(indic,6);assert.equal(external+errors,0);console.log({before,hydrated,indic,external,errors});
}finally{await b.close();await new Promise(r=>srv.close(r));}})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>fs.rmSync(tmp,{recursive:true,force:true}));
