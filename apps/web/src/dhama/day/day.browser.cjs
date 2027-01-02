const assert=require("node:assert/strict"), {webkit}=require("playwright");
const origin=process.argv[2];if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin||""))throw Error("Pass local day.fixture.ts URL");
(async()=>{const browser=await webkit.launch({headless:true});let pass=0;
 try{for(const [width,height] of [[390,844],[820,1180],[1440,900]])for(const l of ["ru","en"]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width===390,reducedMotion:"reduce"});let external=[],errors=[],requests=[],failDay=false,failCard=false,delayDay=false,delayCard=false;
  await ctx.route("**/*",async route=>{const u=new URL(route.request().url());if(u.origin!==origin){external.push(u.href);return route.abort();}
   if(u.pathname.startsWith("/api/find/")){requests.push(u.pathname+"?"+u.searchParams);if(u.pathname.endsWith("/day")&&u.searchParams.get("d")==="09-23"){if(failDay){failDay=false;return route.fulfill({status:503,body:""});}if(delayDay)await new Promise(r=>setTimeout(r,900));}
    if(u.pathname.endsWith("/card")){if(failCard){failCard=false;return route.fulfill({status:503,body:""});}if(delayCard)await new Promise(r=>setTimeout(r,900));}}
   try{return await route.continue();}catch{/* browser may cancel a superseded request */}
  });
  const p=await ctx.newPage();p.on("pageerror",e=>errors.push(e.message));const root=origin+(l==="ru"?"/ru":"")+"/calendar";
  requests=[];await p.goto(root+"?date=1966-09-09");await p.locator("#day-results").waitFor({state:"visible"});
  assert.equal(requests.length,1);assert.match(requests[0],/\/api\/find\/day\?l=(ru|en)&d=09-09/);
  const b=p.locator("#day-selected .dd-event").filter({hasText:l==="ru"?"Посвящение учеников Шрилы Прабхупады, Нью-Йорк":"Initiation of Śrīla Prabhupāda’s disciples, New York"});
  await b.scrollIntoViewIfNeeded();await b.focus();await p.keyboard.press("Enter");
  await p.locator("#day-dialog .dd-members a[href*='#sp-']").last().waitFor({state:"attached"});assert.equal(await p.locator("#day-dialog .dd-members a[href*='#sp-']").count(),11);
  assert.equal(requests.filter(x=>x.startsWith("/api/find/card")).length,1);
  assert.ok((await p.locator("#day-dialog .dd-members a[href*='#sp-']").first().getAttribute("href")).startsWith((l==="ru"?"/ru":"")+"/disciples#sp-"));
  await p.keyboard.press("Escape");await p.locator("#day-dialog").waitFor({state:"hidden"});assert.equal(await b.evaluate(e=>document.activeElement===e),true);
  failCard=true;await b.click();const again=p.locator("#day-dialog-content .dd-button");await again.waitFor({state:"visible"});await again.click();await p.locator("#day-dialog .dd-members a[href*='#sp-']").last().waitFor({state:"attached"});await p.locator("#day-close").click();
  delayCard=true;await b.click();await p.locator("#day-close").click();await p.waitForTimeout(1000);delayCard=false;assert.equal(await p.locator("#day-dialog").evaluate(e=>e.open),false);
  if(width===390){await b.tap();await p.locator("#day-dialog").waitFor({state:"visible"});await p.locator("#day-close").tap();}
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await p.locator("#day-input").fill("1966-09-23");await p.locator("#day-form button").click();await p.locator("#day-hold").waitFor({state:"visible"});assert.equal(await p.locator("#day-disputes li").count(),1);assert.ok((await p.locator("#day-lunar-text").textContent()).includes(l==="ru"?"не показана":"No calculated lunar date is shown"));
  await p.goBack();await p.locator("#day-results").waitFor({state:"visible"});assert.equal(await p.locator("#day-input").inputValue(),"1966-09-09");
  await p.goForward();await p.locator("#day-hold").waitFor({state:"visible"});assert.equal(await p.locator("#day-input").inputValue(),"1966-09-23");
  await p.reload();await p.locator("#day-hold").waitFor({state:"visible"});
  failDay=true;await p.reload();await p.locator("#day-retry").waitFor({state:"visible"});await p.locator("#day-retry").click();await p.locator("#day-hold").waitFor({state:"visible"});
  await p.goto(root+"?date=1975-12-03");await p.locator("#day-hold").waitFor({state:"visible"});assert.ok((await p.locator("#day-disputes").textContent()).includes(l==="ru"?"Источники расходятся в дате события":"sources disagree about the event date"));
  await p.goto(root+"?date=2027-02-29");await p.waitForFunction(()=>document.querySelector("#day-status").textContent.length>0);assert.equal(await p.locator("#day-results").isVisible(),false);
  await p.goto(root+"?date=1966-09-09");await p.locator("#day-results").waitFor({state:"visible"});delayDay=true;await p.locator("#day-input").fill("1966-09-23");await p.locator("#day-form button").click();await p.locator("#day-input").fill("2000-02-29");await p.locator("#day-form button").click();await p.locator("#day-results").waitFor({state:"visible"});await p.waitForTimeout(1000);delayDay=false;assert.equal(await p.locator("#day-input").inputValue(),"2000-02-29");assert.equal(await p.locator("#day-hold").isVisible(),false);
  await p.goto(root+"?date=1966-09-09");await p.locator("#day-results").waitFor({state:"visible"});const other=l==="ru"?"en":"ru";await p.locator(".gf-tongue[hreflang="+other+"]").click();await p.waitForFunction(x=>document.documentElement.lang===x,other);await p.locator("#day-results").waitFor({state:"visible"});assert.equal(await p.locator("#day-input").inputValue(),"1966-09-09");assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  assert.ok(requests.every(x=>/^\/api\/find\/(day|card)\?/.test(x)));console.log("PASS",l,width,height);pass++;await ctx.close();
 }}finally{await browser.close();}console.log("profiles",pass);
})().catch(e=>{console.error(e);process.exit(1)});
