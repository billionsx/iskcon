const assert=require("node:assert/strict"), fs=require("node:fs"), http=require("node:http"), path=require("node:path");
const {webkit}=require("playwright");
const dir=process.argv[2];if(!dir)throw Error("Pass isolated calendar build directory");
const base=path.resolve(dir), types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8"};
(async()=>{
 let fail=false,delay=false, requests=[];
 const server=http.createServer((q,r)=>{const u=new URL(q.url,"http://localhost"),p=u.pathname;
  if(p.includes("/calendar-day-data/")){requests.push(p);if(fail&&p.endsWith("/09-23.json")){fail=false;r.writeHead(503);r.end();return;} }
  let f=/^\/(?:ru\/)?calendar(?:\/\d{4}-\d{2}-\d{2})?\/?$/.test(p)?path.join(base,"calendar-day-pages",p.startsWith("/ru/")?"ru.html":"en.html"):path.join(base,p);
  if(!f.startsWith(base+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);r.end();return;}
  const send=()=>{if(r.destroyed)return;r.writeHead(200,{"Content-Type":types[path.extname(f)]||"application/octet-stream"});r.end(fs.readFileSync(f));};
  if(delay&&p.endsWith("/09-23.json"))setTimeout(send,900);else send();
 });
 await new Promise(ok=>server.listen(0,"127.0.0.1",ok));const origin="http://127.0.0.1:"+server.address().port,browser=await webkit.launch({headless:true});
 let pass=0;
 try{for(const [width,height] of [[390,844],[820,1180],[1440,900]])for(const l of ["ru","en"]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width===390,reducedMotion:"reduce"}); let external=[],errors=[];
  await context.route("**/*",route=>{if(route.request().url().startsWith(origin+"/"))return route.continue();external.push(route.request().url());return route.abort();});
  const p=await context.newPage();p.on("pageerror",e=>errors.push(e.message));
  const root=origin+(l==="ru"?"/ru":"")+"/calendar";
  requests=[];await p.goto(root+"?date=1966-09-09");await p.locator("#day-results").waitFor({state:"visible"});
  assert.equal(requests.length,1);assert.ok((await p.locator("#day-selected .dd-row").count())>0);
  const b=p.locator("#day-selected .dd-event").filter({hasText:l==="ru"?"дал первое посвящение":"gave first initiation"});
  await b.scrollIntoViewIfNeeded();await b.focus();await p.keyboard.press("Enter");
  await p.locator("#day-dialog").waitFor({state:"visible"});assert.equal(await p.locator("#day-dialog .dd-members a").count(),11);
  assert.ok((await p.locator("#day-dialog .dd-members a").first().getAttribute("href")).startsWith((l==="ru"?"/ru":"")+"/disciples?step=1#sp-"));
  await p.keyboard.press("Escape");await p.locator("#day-dialog").waitFor({state:"hidden"});assert.equal(await b.evaluate(e=>document.activeElement===e),true);
  await b.click();await p.locator("#day-close").click();await p.locator("#day-dialog").waitFor({state:"hidden"});
  if(width===390){await b.tap();await p.locator("#day-dialog").waitFor({state:"visible"});await p.locator("#day-close").tap();}
  assert.equal(await p.locator("#day-dialog").evaluate(e=>e.open),false);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await p.locator("#day-input").fill("1966-09-23");await p.locator("#day-form button").click();
  await p.locator("#day-hold").waitFor({state:"visible"});assert.equal(await p.locator("#day-disputes li").count(),1);
  assert.ok((await p.locator("#day-lunar-text").textContent()).includes(l==="ru"?"не показана":"No calculated lunar date is shown"));
  await p.goBack();await p.locator("#day-results").waitFor({state:"visible"});assert.equal(await p.locator("#day-input").inputValue(),"1966-09-09");
  await p.goForward();await p.locator("#day-hold").waitFor({state:"visible"});assert.equal(await p.locator("#day-input").inputValue(),"1966-09-23");
  await p.reload();await p.locator("#day-hold").waitFor({state:"visible"});
  fail=true;await p.reload();await p.locator("#day-retry").waitFor({state:"visible"});await p.locator("#day-retry").click();await p.locator("#day-hold").waitFor({state:"visible"});
  await p.goto(root+"?date=2027-02-29");await p.waitForFunction(()=>document.querySelector("#day-status").textContent.length>0);assert.equal(await p.locator("#day-results").isVisible(),false);
  await p.goto(root+"?date=1966-09-09");await p.locator("#day-results").waitFor({state:"visible"});await p.locator("#day-input").fill("2000-02-29");await p.locator("#day-form button").click();await p.locator("#day-results").waitFor({state:"visible"});assert.equal(await p.locator("#day-input").inputValue(),"2000-02-29");
  await p.goto(root+"?date=1966-09-09");await p.locator("#day-results").waitFor({state:"visible"});delay=true;await p.locator("#day-input").fill("1966-09-23");await p.locator("#day-form button").click();await p.locator("#day-input").fill("2000-02-29");await p.locator("#day-form button").click();await p.locator("#day-results").waitFor({state:"visible"});await p.waitForTimeout(1000);delay=false;assert.equal(await p.locator("#day-input").inputValue(),"2000-02-29");assert.equal(await p.locator("#day-hold").isVisible(),false);
  await p.goto(root+"?date=1966-09-09");await p.locator("#day-results").waitFor({state:"visible"}); const other=l==="ru"?"en":"ru"; await p.locator(".gf-tongue[hreflang="+other+"]").click();await p.waitForFunction(x=>document.documentElement.lang===x,other);await p.locator("#day-results").waitFor({state:"visible"});assert.equal(await p.locator("#day-input").inputValue(),"1966-09-09");
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log("PASS",l,width,height);pass++;await context.close();
 }}finally{await browser.close();server.close();}
 console.log("profiles",pass);
})().catch(e=>{console.error(e);process.exit(1);});

