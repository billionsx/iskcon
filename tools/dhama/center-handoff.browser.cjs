/* Run from repo root: node tools/dhama/center-handoff.browser.cjs
 * Real App entry in a temporary esbuild bundle, synthetic places only.
 * No live network, geolocation, media, or account actions. */
const fs=require("fs"),path=require("path"),os=require("os"),assert=require("assert/strict"),esbuild=require("esbuild"),{webkit}=require("playwright");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"center-handoff-"));
const place={kind:"centre",id:"fixture-beta",name:"Beta Centre",nameRu:"Центр Бета",category:"Храм",address:"20 Fixture Street",addressRu:"Весенняя улица 20",city:"Exampleton",cityRu:"Примерск",state:"",stateRu:"",country:"United Kingdom",countryRu:"Великобритания",continent:"Европа",lat:null,lng:null,phone:"",email:"",website:"",source:"fixture"};
const center={id:"plc_fixture-beta",type:"temple",name:"Managed Beta",slug:"fixture-beta",city:"Exampleton",country:"United Kingdom",region:null,lat:null,lng:null,address:"20 Fixture Street",timezone:null,languages:[],phone:null,whatsapp:null,email:null,website:null,photos:[],socials:{},status:"live",claimed_by:null,established_on:null,created_at:"",updated_at:"",parent_id:null,gbc_zone:null};
const cal={key:"Fixture [Public]",ru:"Test",tz:"UTC"};
const mime={".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".woff2":"font/woff2"};
const entryCode="import React from 'react';import {createRoot} from 'react-dom/client';import App from './apps/web/src/App';import {initTheme} from './apps/web/src/theme';initTheme();createRoot(document.getElementById('root')).render(<App/>);";
let browser;
(async()=>{const build=await esbuild.build({stdin:{contents:entryCode,resolveDir:process.cwd(),sourcefile:"center-handoff.tsx",loader:"tsx"},bundle:true,platform:"browser",format:"esm",splitting:true,jsx:"automatic",define:{"import.meta.env.VITE_API_BASE":'"/api"',"import.meta.env.DEV":"false"},loader:{".svg":"empty",".css":"empty",".webp":"empty",".jpg":"empty",".jpeg":"empty",".png":"empty",".mp4":"empty",".woff2":"empty",".woff":"empty"},outdir:dir,metafile:true,logLevel:"warning"});
 const entry=path.basename(Object.entries(build.metafile.outputs).find(([,v])=>v.entryPoint?.endsWith("center-handoff.tsx"))[0]);
 const styles=fs.readFileSync("apps/web/src/styles.css"),globals=fs.readFileSync("apps/web/src/ui/globals.css");
 browser=await webkit.launch({headless:true});
 for(const width of [390,820,1440]){
  const c=await browser.newContext({viewport:{width,height:width===390?844:width===820?1180:900},permissions:[]}),p=await c.newPage();
  const errors=[],requests=[];p.on("pageerror",e=>errors.push(e.message));
  await p.addInitScript(cal=>{localStorage.setItem("cal-loc",JSON.stringify(cal));navigator.geolocation.getCurrentPosition=()=>{throw Error("GPS forbidden")};navigator.geolocation.watchPosition=()=>{throw Error("GPS forbidden")};window.open=()=>{throw Error("external forbidden")};},cal);
  await p.route("**/*",async r=>{const u=new URL(r.request().url());if(u.origin!=="https://qa.invalid"){errors.push("external");return r.abort()}const at=u.pathname;requests.push(at);
   if(at==="/api/geocode"){errors.push("geocode");return r.abort()}
   if(at==="/api/places/fixture-beta")return r.fulfill({json:{place}});
   if(at==="/api/places/facets")return r.fulfill({json:{total:1,continents:[]}});
   if(at==="/api/places")return r.fulfill({json:{items:[place],total:1}});
   if(at==="/api/centers/fixture-beta")return r.fulfill({json:{center,programs:[],deities:[],events:[],can_manage:false,can_publish:false}});
   if(at==="/data/vaisnava-locations.json")return r.fulfill({json:{countries:[]}});
   if(at.startsWith("/api/"))return r.fulfill({json:at.includes("auth/me")?{user:null}:{items:[]}});
   if(at==="/styles.css"||at==="/globals.css")return r.fulfill({contentType:"text/css",body:at==="/styles.css"?styles:globals});
   const f=path.join(dir,at);if(fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({contentType:mime[path.extname(f)]||"application/octet-stream",body:fs.readFileSync(f)});
   if(/^\/(media|assets|fonts|data)\//.test(at))return r.fulfill({status:404,body:""});
   return r.fulfill({contentType:"text/html",body:'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/globals.css"><link rel="stylesheet" href="/styles.css"></head><body style="margin:0"><div id="root"></div><script type="module" src="/'+entry+'"></script></body></html>'});
  });
  const sheet=p.getByRole("dialog").last();
  const waitSheet=()=>sheet.getByRole("heading",{name:"Центр Бета",exact:true}).waitFor({timeout:15000});
  const openManaged=async()=>{await p.getByRole("button",{name:"Открыть страницу центра"}).click();await p.waitForURL("https://qa.invalid/iskcon/centers/fixture-beta",{timeout:15000});await p.getByText("Managed Beta",{exact:true}).first().waitFor({timeout:15000});};
  await p.goto("https://qa.invalid/place/fixture-beta");await waitSheet();
  const n=await p.evaluate(()=>history.length);await openManaged();assert.equal(await p.evaluate(()=>history.length),n+1);assert(requests.includes("/api/centers/fixture-beta"));
  await p.goBack();await p.waitForURL("https://qa.invalid/place/fixture-beta");await waitSheet();assert((await sheet.innerText()).includes("Весенняя улица 20"));
  await p.getByRole("button",{name:"Закрыть",exact:true}).last().click();await p.waitForURL(u=>u.pathname==="/iskcon/centers");
  const card=p.getByRole("button").filter({hasText:"Центр Бета"}).first();await card.waitFor({timeout:15000});await card.click();await waitSheet();await openManaged();
  await p.goBack();await p.waitForURL(u=>u.pathname==="/iskcon/centers");assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem("cal-loc")).key),cal.key);
  assert.deepEqual(errors,[]);await c.close();console.log("center handoff",width,"PASS");
 }
 await browser.close();fs.rmSync(dir,{recursive:true,force:true});
})().catch(async e=>{console.error(e);await browser?.close();fs.rmSync(dir,{recursive:true,force:true});process.exit(1)});

