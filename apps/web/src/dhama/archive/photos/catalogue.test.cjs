const {webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert');
const dir=process.argv[2];if(!dir)throw Error('fixture directory required');
const pro=JSON.parse(fs.readFileSync(path.join(__dirname,'ct14.json'))),pending=JSON.parse(fs.readFileSync(path.join(__dirname,'ct08-catalogue.json'))).records;
const all=new Map([...pro,...pending.map(p=>({...p,width:p.cut2.width,height:p.cut2.height}))].map(r=>[r.id,r]));
const srv=http.createServer((req,res)=>{
 let p=new URL(req.url,'http://localhost').pathname;res.setHeader('Cache-Control','no-store');
 let m=p.match(/^\/media\/sp-archive\/(small|full|o)\/(ct\d+-\d+)\.(webp|jpg)$/);
 if(m){let v=all.get(m[2]);if(!v){res.statusCode=404;return res.end()}res.setHeader('Content-Type','image/svg+xml');return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="'+v.width+'" height="'+v.height+'"><rect width="'+v.width+'" height="'+v.height+'" fill="gray"/></svg>')}
 if(p.startsWith('/assets/photos-')){let f=path.join(dir,p);if(!fs.existsSync(f)){res.statusCode=404;return res.end()}res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':'text/css');return res.end(fs.readFileSync(f))}
 if(p.startsWith('/assets')||p.startsWith('/fonts')){res.statusCode=404;return res.end()}
 let fixture=p.startsWith('/fixture'),ru=p.includes('/ru/');res.setHeader('Content-Type','text/html');return res.end(fs.readFileSync(path.join(dir,fixture?'fixture-pages':'photo-pages',ru?'ru.html':'en.html')));
});
async function detail(p,id,place,author,rights){
 await p.waitForFunction(id=>document.querySelector('.ph-dialog').open&&document.querySelector('.ph-original').textContent===id.toUpperCase()&&!document.querySelector('.ph-large').hidden,id); 
 assert((await p.locator('#ph-caption').textContent()).includes(place));assert((await p.locator('.ph-source').textContent()).includes(author));
 assert((await p.locator('.ph-journal').textContent()).includes(rights));assert((await p.locator('.ph-large').getAttribute('alt')).includes(place));
 const href=await p.locator('.ph-source').getAttribute('href');assert(href.endsWith('/'+id.toUpperCase()+'.JPG'));
 assert.equal(await p.locator('.ph-original').getAttribute('href'),'/media/sp-archive/o/'+id+'.jpg');
 assert.equal(new URL(p.url()).hash,'#'+id);
}
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));let origin='http://127.0.0.1:'+srv.address().port,b=await webkit.launch(),out=[];
 try{for(let w of [390,820,1440])for(let lang of ['ru','en']){
  let c=await b.newContext({viewport:{width:w,height:844},reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage(),errs=[],external=[],requests=[],release,gate;
  p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',async r=>{let u=r.request().url();if(!u.startsWith(origin)){external.push(u);return r.abort()}requests.push(u);if(gate&&/\/assets\/photos-.*\.js$/.test(u))await gate;return r.continue()});
  const route=(lang==='ru'?'/ru':'')+'/srila-prabhupada/photos';
  const ny=lang==='ru'?'Нью‑Йорк':'New York',vis=lang==='ru'?'Вишакха':'Visakha',par=lang==='ru'?'Париж':'Paris',mur=lang==='ru'?'Мурали Вадана':'Murali Vadana',journal=lang==='ru'?'Журнал архива · 21':'Scanning journal · 21';
  await p.goto(origin+'/fixture'+route+'#ct08-007');
  await p.waitForFunction(()=>document.querySelector('#ph-address-status').textContent.includes('CT08-007'));assert(!(await p.locator('.ph-dialog').evaluate(x=>x.open)));assert(!requests.some(u=>u.includes('/media/sp-archive/')&&u.includes('ct08-')));
  const input=p.locator('.ph-filter input'),count=p.locator('#ph-count');
  async function q(value,n){await input.fill(value);if(n)await p.waitForFunction(n=>document.querySelector('#ph-count').textContent.startsWith(n+' '),n);else await p.waitForFunction(()=>document.querySelector('.ph-grid').children.length===0);assert.equal(await p.locator('.ph-grid article').count()>0,n>0)}
  await q('Paris',0);
  await p.goto(origin+'/fixture'+route+'#ct14-216');await detail(p,'ct14-216',ny,vis,'BBT');await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.ph-dialog').open);
  requests=[];gate=new Promise(r=>release=r);await p.goto(origin+route+'?q=CT14-001&ref=x',{waitUntil:'commit'});await input.waitFor({state:'visible'});await input.fill('CT08-208');release();gate=null;await p.waitForFunction(()=>document.querySelector('#ph-count').textContent.startsWith('1 '));assert.equal(await input.inputValue(),'CT08-208');assert.equal(new URL(p.url()).searchParams.get('ref'),'x');
  await p.locator('[data-photo="ct08-208"]').click();await detail(p,'ct08-208',par,mur,journal);await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.ph-dialog').open);assert.equal(await input.inputValue(),'CT08-208');
  for(let [value,n] of [['Paris',202],['Париж',202],['Murali Vadana',202],['Мурали Вадана',202],['New York',216],['Нью-Йорк',216],['Visakha',216],['1976',418],['Paris Visakha',0],['New York Murali Vadana',0],['CT08-007',1],['CT14-007',1],['CT08-2',9],['CT08-001',0]])await q(value,n);
  await q('',418);
  assert((await p.locator('[data-total-group="ct14"] span').textContent()).startsWith('216 '));assert((await p.locator('[data-total-group="ct08"] span').textContent()).startsWith('202 '));
  await q('Paris',202);assert(await p.locator('[data-total-group="ct14"]').isHidden());assert((await p.locator('.ph-series[data-group="ct08"] p').textContent()).startsWith('202 '));
  await q('CT08-007',1);assert((await p.locator('.ph-series[data-group="ct08"] p').textContent()).startsWith('1 '));assert((await p.locator('[data-total-group="ct08"] span').textContent()).startsWith('1 '));
  await q('',418);await p.evaluate(()=>location.hash='ct14-216');await detail(p,'ct14-216',ny,vis,'BBT');await p.keyboard.press('ArrowRight');await detail(p,'ct08-007',par,mur,journal);await p.keyboard.press('ArrowLeft');await detail(p,'ct14-216',ny,vis,'BBT');
  await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('.ph-dialog').open);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.deepEqual(errs,[]);assert.deepEqual(external,[]);out.push({w,lang,legacy:216,candidate:418,queries:18,groupCounts:true});await c.close();
 }}finally{await b.close();await new Promise(r=>srv.close(r))}console.log(JSON.stringify(out));
})().catch(e=>{console.error(e);process.exit(1)});
