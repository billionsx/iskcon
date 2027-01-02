/* Synthetic site-standard centres catalogue: local build output only.
 * Run from repo root with CENTRES_DIST set to the private test build. */
const {webkit}=require("playwright"),fs=require("fs"),path=require("path"),assert=require("assert/strict");
const dist=path.resolve(process.env.CENTRES_DIST||"centres-test"),origin="https://qa.invalid";
const base={id:"fixture-alpha",slug:"fixture-alpha",name:"Alpha Centre",type:"temple",country:"United Kingdom",city:"Twin",region:"Fixture County",address:"10 Example Street",lat:51.5,lng:-0.1,photos:[]};
const beta={...base,lat:51.5,lng:-0.1,id:"fixture-beta",slug:"fixture-beta",name:"Beta Centre",address:"20 Example Street",photos:["https://external.invalid/photo.jpg"]};
const rows=[base,beta,...Array.from({length:105},(_,i)=>({...base,id:"fixture-"+i,slug:"fixture-"+i,name:"Center "+i,lat:i===0?90:i===1?-90:i===2?0:i===3?5:null,lng:i===0?-180:i===1?180:i===2?0:i===3?180.1:null,country:"India",city:i%2?"City A":"City B",region:"",address:""}))];
const card={center:{...beta,status:"live",timezone:"UTC",phone:"",email:"",website:""},programs:[{type:"mangala_arati",days_of_week:[1,2,3,4,5,6,0],start_time:"05:00",end_time:"06:00",notes_i18n:{en:"Morning",ru:"Утро"}}],deities:[{canonical_name:"Fixture Deity",local_name_i18n:{en:"Fixture Deity",ru:"Тестовое Божество"},photos:[]}],events:[{title_i18n:{en:"Fixture Event",ru:"Тестовое событие"},description_i18n:{en:"Description",ru:"Описание"},starts_at:"2027-01-02T10:00:00"}]};
const mime={".html":"text/html",".css":"text/css",".js":"text/javascript",".svg":"image/svg+xml",".woff2":"font/woff2"};
let browser;
(async()=>{browser=await webkit.launch({headless:true});for(const l of ["ru","en"])for(const width of [390,820,1440]){
 const c=await browser.newContext({viewport:{width,height:width===390?844:width===820?1180:900},permissions:[]}),p=await c.newPage(),errors=[],calls=[];let pageFailed=false,detailFailed=false;
 p.on("pageerror",e=>errors.push(e.message));await p.addInitScript(()=>{navigator.geolocation.getCurrentPosition=()=>{throw Error("GPS forbidden")};navigator.geolocation.watchPosition=()=>{throw Error("GPS forbidden")};});
 const root=(l==="ru"?"/ru":"")+"/iskcon/centers";
 await p.route("**/*",async r=>{const u=new URL(r.request().url());if(u.origin!==origin){errors.push("external:"+u.origin);return r.abort();}
 const at=u.pathname;calls.push({at,query:u.search});
 if(at==="/api/centers"){const offset=Number(u.searchParams.get("offset")),limit=Number(u.searchParams.get("limit"));assert(limit<=100&&limit>0);if(offset===100&&!pageFailed){pageFailed=true;return r.fulfill({status:503,json:{error:"offline"}})}const items=rows.slice(offset,offset+limit);return r.fulfill({json:{items,count:items.length}})}
 if(at==="/api/centers/fixture-beta"){if(!detailFailed){detailFailed=true;return r.fulfill({status:503,json:{error:"offline"}})}return r.fulfill({json:card});}
 if(at.startsWith("/api/centers/"))return r.fulfill({status:404,json:{error:"not found"}});
 if(at.startsWith("/api/")){errors.push("unexpected API:"+at);return r.abort();}
 if(at===root||at.startsWith(root+"/")){const f=path.join(dist,"centres-pages",l+(at===root?"":"-detail")+".html");return r.fulfill({contentType:"text/html",body:fs.readFileSync(f)})}
 const f=path.join(dist,at);if(fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({contentType:mime[path.extname(f)]||"application/octet-stream",body:fs.readFileSync(f)});
 return r.fulfill({status:404,body:""});});
 await p.goto(origin+root);
 const status=p.locator("#ce-status"),count=p.locator("#ce-count"),q=p.locator("#ce-q"),retry=p.locator("#ce-retry");
 await retry.waitFor({timeout:15000});assert((await status.textContent()).includes(l==="ru"?"следующую часть":"next part"));
 assert.equal(await p.locator(".ce-card").count(),30);assert((await count.textContent()).includes("100"));
 await retry.focus();await retry.press("Enter");await p.waitForFunction(()=>document.querySelector("#ce-count").textContent.includes("107"));
 assert.equal(await p.locator("#ce-pins circle").count(),5);const pts=await p.locator("#ce-pins circle").evaluateAll(a=>a.map(e=>[Number(e.getAttribute("cx")),Number(e.getAttribute("cy"))]));assert(await p.locator(".ce-map-frame").evaluate(frame=>{const f=frame.getBoundingClientRect();return [...frame.querySelectorAll("circle")].every(c=>{const r=c.getBoundingClientRect();return r.left>=f.left&&r.right<=f.right&&r.top>=f.top&&r.bottom<=f.bottom;});}));assert.deepEqual(pts,[[719.6,154],[719.6,154],[0,0],[1440,720],[720,360]]);assert((await p.locator("#ce-map-count").textContent()).includes("102"));await p.locator("#centres-map").scrollIntoViewIfNeeded();if(process.env.CENTRES_SCREENSHOTS)await p.screenshot({path:path.join(process.env.CENTRES_SCREENSHOTS,`${l}-${width}-map.png`)});assert.equal(await p.locator(".gn").count(),1);assert.equal(await p.locator(".ln").count(),1);assert.equal(await p.locator(".gf").count(),1);assert.equal(await p.locator(".nx").count(),0);assert.equal(await p.locator("h1").count(),1);
 await p.locator("#ce-country").selectOption("United Kingdom");await p.locator("#ce-city").selectOption("Twin");await q.fill("Twin");
 assert.equal(await p.locator(".ce-card").count(),2);assert.equal(await p.locator("#ce-pins circle").count(),2);assert((await p.locator(".ce-card").last().innerText()).includes(l==="ru"?"Великобритания":"United Kingdom"));
 const b=p.locator('[data-centre="fixture-beta"]');assert.equal(await b.getAttribute("href"),root+"/fixture-beta");await b.focus();await b.press("Enter");await p.waitForURL(origin+root+"/fixture-beta");
 await retry.waitFor({timeout:15000});assert((await status.textContent()).includes(l==="ru"?"Не удалось":"could not"));
 await retry.click();await p.getByRole("heading",{name:"Beta Centre",exact:true}).waitFor({timeout:15000});assert((await p.locator("#ce-detail").innerText()).includes(l==="ru"?"Утро":"Morning"));assert((await p.locator("#ce-detail").innerText()).includes("20 Example Street"));
 assert((await p.locator("#ce-detail").innerText()).includes(l==="ru"?"Тестовое Божество":"Fixture Deity"));assert((await p.locator("#ce-detail").innerText()).includes(l==="ru"?"Тестовое событие":"Fixture Event"));
 assert.equal(await p.locator('img[src^="https://external"]').count(),0);
 await p.goBack();await p.waitForURL(origin+root);await b.waitFor({timeout:15000});await p.waitForFunction(()=>document.activeElement?.dataset?.centre==="fixture-beta");
 assert.equal(await q.inputValue(),"Twin");assert.equal(await p.locator("#ce-country").inputValue(),"United Kingdom");assert.equal(await p.locator("#ce-city").inputValue(),"Twin");
 await q.fill("no match");assert.equal(await p.locator(".ce-card").count(),0);assert.equal(await p.locator("#ce-pins circle").count(),0);assert((await status.textContent()).includes(l==="ru"?"не найдены":"No centers"));
 const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert(overflow<=1);assert.deepEqual(errors,[]);
 await p.goto(origin+root+"/fixture-missing");await p.waitForFunction(()=>document.querySelector("#ce-status").textContent.length>0&&!document.querySelector("#ce-status").textContent.includes("Loading")&&!document.querySelector("#ce-status").textContent.includes("Загрузка"));assert((await p.locator("#ce-status").textContent()).includes(l==="ru"?"недоступен":"not available"));assert.equal(await p.locator("#ce-detail").textContent(),"");assert(!errors.length);console.log("centres",l,width,"PASS");await c.close();
 }await browser.close()})().catch(async e=>{console.error(e);await browser?.close();process.exit(1)});

