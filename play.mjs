import pw from "playwright"; import fs from "node:fs";
const [d]=process.argv.slice(2), DEV={iphone:[402,874,3],ipad:[834,1194,2],mac:[1440,900,2]}[d], b=await pw.webkit.launch(); fs.mkdirSync("out",{recursive:true});
await Promise.all(["nectar-of-instruction","nectar-of-devotion","sri-isopanisad"].map(async (s)=>{
 const c=await b.newContext({viewport:{width:DEV[0],height:DEV[1]},deviceScaleFactor:DEV[2],hasTouch:d!=="mac"}), g=await c.newPage();
 await g.addInitScript(()=>{const A=window.Audio;window.__a=[];window.Audio=function(...x){const a=new A(...x);window.__a.push(a);return a}});
 const bad=[]; g.on("pageerror",e=>bad.push(e.message)); g.on("response",r=>{if(r.status()>=400&&!/\/api\//.test(r.url()))bad.push(r.status()+" "+new URL(r.url()).pathname)});
 await g.goto(`https://mahabhava.com/ru/prabhupada-books/${s}/1`,{waitUntil:"load"}); await g.waitForTimeout(2500);
 await g.locator('.rd-page [aria-label="Слушать"]').last().click({timeout:8000}).catch(e=>bad.push("нажатие: "+String(e).slice(0,200))); await g.waitForTimeout(15000);
 const st=await g.evaluate(()=>window.__a.map(a=>({t:+a.currentTime.toFixed(1),dur:Math.round(a.duration||0),paused:a.paused,err:a.error&&a.error.code})));
 console.log("ИТОГ",d,s,Math.max(0,...st.map(x=>x.t))>1?"звучит":"НЕ звучит",JSON.stringify(st),bad.join(" | ")); await g.screenshot({path:`out/${d}-play-${s}.png`});
})); await b.close();
