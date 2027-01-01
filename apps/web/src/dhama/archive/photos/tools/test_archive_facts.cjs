const {webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert'),crypto=require('crypto');
const fixtures=process.argv.slice(2);if(!fixtures.length)throw Error('Usage: test_archive_facts.cjs <projection-have> <projection-cut2> <synthetic>');
const html=fs.readFileSync(path.join(__dirname,'virtual-compact-prototype.html'),'utf8');
function setup(dir,mode='normal'){
 const info=JSON.parse(fs.readFileSync(path.join(dir,'fixture-info.json')));assert(info.metadata_projection&&info.synthetic_images);
 const I=JSON.parse(fs.readFileSync(path.join(dir,'index.json'))),F=I.archiveFacts;assert.equal(F.availability,'unverified');assert.equal(F.permission,'unverified');
 const all=new Array(I.count);for(let [p,l,last,g,o] of I.spans)for(let i=l;i<=last;i++)all[o+i-l]=p+'-'+String(i).padStart(3,'0');for(let [c,g,o] of I.opaque)all[o]=c;
 const map=new Map(all.map((c,i)=>[c,i])),shards=new Map(),requests=[],badImage={value:mode==='wrong_geometry'};
 for(let i=0;i<I.shardDigests.length;i++)shards.set(i,JSON.parse(fs.readFileSync(path.join(dir,'shard-'+String(i).padStart(5,'0')+'.json'))));
 if(['wrong_group','wrong_profile','wrong_scope'].includes(mode)){
  const code='CT08-017',ordinal=map.get(code),n=Math.floor(ordinal/I.shardSize),offset=ordinal%I.shardSize,r=shards.get(n).archiveFacts[offset];
  if(mode==='wrong_group')r.group=0;
  if(mode==='wrong_profile')r.geometry=(r.geometry+1)%F.geometryProfiles.length;
  if(mode==='wrong_scope'){F.groups[r.group].group_photographer.source='journal-48';r.source_refs.push('journal-48')}
  I.shardDigests[n]=crypto.createHash('sha256').update(JSON.stringify(shards.get(n))).digest('hex')
 }
 const srv=http.createServer((req,res)=>{let p=new URL(req.url,'http://localhost').pathname;requests.push(p);res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"default-src 'self';script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';img-src 'self';connect-src 'self'");
 if(p==='/index.json'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(I))}
 let m=p.match(/^\/shard\/(\d+)$/);if(m){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(shards.get(Number(m[1]))))}
 m=p.match(/^\/(small|full)\/([A-Z0-9-]+)$/);if(m){let pr=F.geometryProfiles[F.geometryByOrdinal[map.get(m[2])]],w=m[1]==='small'?pr[0]:pr[2],h=m[1]==='small'?pr[1]:pr[3];if(badImage.value&&m[1]==='full'&&m[2]==='CT08-017')w+=1;res.setHeader('Content-Type','image/svg+xml');return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><rect width="'+w+'" height="'+h+'" fill="#555"/></svg>')}
 res.setHeader('Content-Type','text/html');return res.end(html)
 });
 return {srv,I,F,map,requests,badImage,profile:code=>F.geometryProfiles[F.geometryByOrdinal[map.get(code)]],fact:code=>shards.get(Math.floor(map.get(code)/I.shardSize)).archiveFacts[map.get(code)%I.shardSize]}
}
const stable=p=>p.waitForFunction(()=>window.ready&&window.audit().stats.netActive===0&&window.audit().tiles.every(t=>t[1]!=='pending')&&(!window.audit().open||['ready','error'].includes(window.audit().mediaState)),null,{timeout:12000});
async function openPage(b,w,h,x){await new Promise(r=>x.srv.listen(0,'127.0.0.1',r));let origin='http://127.0.0.1:'+x.srv.address().port,c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage(),errs=[],external=[];p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>{if(!r.request().url().startsWith(origin)){external.push(r.request().url());return r.abort()}return r.continue()});return{c,p,origin,errs,external}}
async function close(x,env){assert.equal(env.errs.length,0);assert.equal(env.external.length,0);await env.c.close();await new Promise(r=>x.srv.close(r))}
async function search(p,q,n){await p.locator('#q').fill(q);await stable(p);assert.equal((await p.evaluate(()=>audit())).count,n,q)}
async function grid(p,x,code){await search(p,code,1);let tile=p.locator('[data-code="'+code+'"]');await tile.locator('img').waitFor({state:'visible'});await p.waitForFunction(code=>document.querySelector('[data-code="'+code+'"] img').naturalWidth>0,code);
 let a=await tile.evaluate(t=>{let st=t.querySelector('.stage'),img=st.querySelector('img'),c=t.querySelector('span');return {w:st.clientWidth,h:st.clientHeight,nw:img.naturalWidth,nh:img.naturalHeight,caption:c.clientHeight,scroll:c.scrollHeight,desc:t.dataset.geometry}});let pr=x.profile(code);assert.deepEqual([a.nw,a.nh],pr.slice(0,2));assert(Math.abs(a.h-Math.round(a.w*pr[1]/pr[0]))<=1);assert(a.scroll<=a.caption+1,'caption clipped '+JSON.stringify(a));assert.equal(a.desc,pr.join('x'));return a}
async function detail(p,x,code,claims){await stable(p);let a=await p.evaluate(()=>audit()),pr=x.profile(code);assert.equal(a.openCode,code);assert.equal(a.factCode,code);assert.equal(a.mediaState,'ready');assert.deepEqual([a.fullNaturalWidth,a.fullNaturalHeight],pr.slice(2));assert(a.factText.includes('unverified')||a.factText.includes('не подтверждены')||a.factText.includes('not verified'));
 let f=await p.locator('#factDetail [data-field]').evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[n.dataset.field,{scope:n.dataset.scope||null,precision:n.dataset.precision||null,text:n.textContent}])));
 for(let k of ['place','date','group_photographer','individual_photographer']){let c=claims[k];assert.equal(f[k].scope,c?.scope||null);assert.equal(f[k].precision,c?.precision||null);if(c)assert(f[k].text.includes(c.value)||f[k].text.includes(c.value==='New York'?'Нью-Йорк':c.value==='Paris'?'Париж':c.value));else assert(/not established|не установлено/.test(f[k].text))}
 let refs=await p.locator('#factDetail [data-source-ref]').evaluateAll(a=>a.map(n=>n.dataset.sourceRef));assert.deepEqual(refs,x.fact(code).source_refs);
 assert.equal(await p.locator('#factDetail [data-hold]').count(),x.fact(code).identity_hold?1:0);
 assert.equal(await p.locator('#factDetail [data-master]').count(),x.fact(code).master_card?1:0);
 assert(await p.locator('#viewer').evaluate(el=>el.scrollWidth<=el.clientWidth+1));return a
}
async function real(b,w,h,dir){let x=setup(dir),e=await openPage(b,w,h,x),p=e.p;await p.goto(e.origin+'/archive?lang=ru');await stable(p);
 await search(p,'1976 New York Visakha',216);await search(p,'1976 Париж Мурали Вадана',202);await search(p,'New York Murali Vadana',0);
 let g=await grid(p,x,'CT08-017');await p.locator('#scale').click();await stable(p);let big=await grid(p,x,'CT08-017');await p.locator('[data-code="CT08-017"]').click();let claims=x.F.groups[x.fact('CT08-017').group];await detail(p,x,'CT08-017',claims);await p.keyboard.press('Escape');await p.waitForFunction(()=>!audit().open);assert.equal(await p.locator('#q').inputValue(),'CT08-017');assert.equal(await p.evaluate(()=>audit().active),'CT08-017');
 await p.evaluate(()=>location.hash='CT14-050');await p.waitForFunction(()=>audit().open);let a=await detail(p,x,'CT14-050',x.F.groups[x.fact('CT14-050').group]);assert.equal(a.q,'CT08-017');assert(a.factText.includes('1976')&&a.factText.includes('Visakha'));await p.keyboard.press('Escape');await p.waitForFunction(()=>!audit().open);assert.equal(await p.locator('#q').inputValue(),'CT08-017');
 await p.locator('#scale').click();await stable(p);let c=await grid(p,x,'CT14-070');
 let nw=w===390?820:390;await p.setViewportSize({width:nw,height:844});await p.waitForFunction(v=>audit().w===v,nw);await stable(p);let rotated=await grid(p,x,'CT14-070');
 await close(x,e);return {kind:'projection',generation:x.F.generation,w,small17:[g.nw,g.nh],height17:g.h,bigHeight:big.h,small70:[c.nw,c.nh],rotatedHeight:rotated.h}
}
async function synth(b,w,h,dir){let x=setup(dir),e=await openPage(b,w,h,x),p=e.p;await p.goto(e.origin+'/archive');await stable(p);await search(p,'Fixture group',1);await search(p,'Fixture individual',1);await search(p,'2000-04-02',1);await search(p,'2000-05',1);
 for(let code of ['CT99-001','CT99-002','CT99-003','CT99-004']){await grid(p,x,code);await p.locator('[data-code="'+code+'"]').click();await detail(p,x,code,x.F.groups[x.fact(code).group]);await p.keyboard.press('Escape');await p.waitForFunction(()=>!audit().open)}
 await close(x,e);return {kind:'synthetic_claims',w}
}
async function fault(b,dir,mode){let x=setup(dir,mode),e=await openPage(b,390,844,x),p=e.p;await p.goto(e.origin+'/archive?q=CT08-017#CT08-017');await stable(p);let a=await p.evaluate(()=>audit());assert.equal(a.mediaState,'error');assert.equal(a.fullHidden,true);assert(a.mediaRetryVisible);
 if(mode==='wrong_geometry'){assert.equal(a.captionState,'ready');assert.equal(a.factCode,'CT08-017');assert(a.mediaMessage.includes('dimensions'));x.badImage.value=false;await p.locator('#mediaRetry').click();await detail(p,x,'CT08-017',x.F.groups[x.fact('CT08-017').group])}
 else{assert.equal(a.captionState,'error');assert.equal(a.factCode,null);assert.equal(x.requests.filter(s=>s==='/full/CT08-017').length,0)}
 await close(x,e);return {kind:mode}
}
(async()=>{let b=await webkit.launch(),out=[];for(let dir of fixtures){let info=JSON.parse(fs.readFileSync(path.join(dir,'fixture-info.json')));for(let [w,h] of [[390,844],[820,1180],[1440,900]])out.push(info.generation==='synthetic'?await synth(b,w,h,dir):await real(b,w,h,dir));if(info.generation==='cut2')for(let m of ['wrong_group','wrong_profile','wrong_scope','wrong_geometry'])out.push(await fault(b,dir,m))}await b.close();console.log(JSON.stringify(out))})().catch(e=>{console.error(e);process.exit(1)});

