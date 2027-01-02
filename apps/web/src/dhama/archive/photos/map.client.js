/* Photo map. All geographic facts are built from the canonical places.json.
   The vector is local Natural Earth data; no map service, tracking or geolocation. */
function wirePhotoMap({cities,mapUrl,placeCssUrl,u,l,photoURL,facts,localFetch,openCity,showLocation}){
 const $=s=>document.querySelector(s),wrap=$(".ph-map-wrap"),world=$(".ph-world"),markers=$(".ph-markers"),list=$(".ph-city-list"),details=$(".ph-map-list"),state=$(".ph-map-state"),retry=$(".ph-map-retry");
 const mini=$(".ph-photo-place"),miniSVG=mini.querySelector("svg"),miniBtn=$(".ph-photo-place-open");
 const byId=new Map(cities.map(c=>[c.id,c])),aliases=new Map();
 for(const city of cities){city.excluded=new Set(city.exclude);for(const alias of city.aliases)aliases.set(alias,city);}
 const cityFor=p=>{const c=aliases.get(facts(p).place);return c&&!c.excluded.has(p.id)?c:null;};
 const num=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,"\u00a0"),count=n=>num(n)+" "+(n===1?u.one:u.result),cityCount=n=>num(n)+" "+(l==="en"?(n===1?"city":"cities"):n%10===1&&n%100!==11?"город":n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?"города":"городов");
 const project=c=>[(c.lng+180)*1000/360,(90-c.lat)*1000/360],clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 let geometry=null,loading=null,active=false,mapRows=[],miniCity=null,zoom=1,cx=500,cy=250,raf=0,cssPromise=null,miniWanted=false,drag=null,skipClickUntil=0;
 const pointers=new Map(),elements=new Map();
 function geometryReady(){
  if(geometry)return Promise.resolve(geometry);if(loading)return loading;
  if(!/^\/assets\/photos-map-[a-f0-9]{10}\.json$/.test(mapUrl))return Promise.reject(Error("map address"));
  loading=localFetch(mapUrl).then(g=>{
   if(g.w!==1000||g.h!==500||g.k!==1||JSON.stringify(g.box)!=="[-180,-90,180,90]"||typeof g.land!=="string"||g.land.length>300000||!/^[MLZ0-9 .-]+$/.test(g.land))throw Error("map geometry");
   geometry=g;world.querySelector("path").setAttribute("d",g.land);miniSVG.querySelector("path").setAttribute("d",g.land);return g;
  }).finally(()=>{loading=null});
  return loading;
 }
 async function showGeometry(){
  state.textContent=u.mapLoading;state.hidden=false;retry.hidden=true;
  try{await geometryReady();state.hidden=true;schedule();}
  catch{state.textContent=u.mapUnavailable;state.hidden=false;retry.hidden=false;}
 }
 retry.addEventListener("click",showGeometry);
 function viewport(){
  const w=wrap.clientWidth,h=wrap.clientHeight;if(w<=0||h<=0)return null;
  const s=Math.min(w/1000,h/500)*zoom,vw=w/s,vh=h/s;
  cx=vw>=1000?500:clamp(cx,vw/2,1000-vw/2);cy=vh>=500?250:clamp(cy,vh/2,500-vh/2);
  return {w,h,s,left:cx-vw/2,top:cy-vh/2,vw,vh};
 }
 function cluster(rows,v){
  const groups=[];
  for(const row of [...rows].sort((a,b)=>b.count-a.count||a.city.id.localeCompare(b.city.id))){
   const [px,py]=project(row.city),x=(px-v.left)*v.s,y=(py-v.top)*v.s;
   if(x<0||x>v.w||y<0||y>v.h)continue;
   let group=groups.find(g=>Math.hypot(g.x-x,g.y-y)<67);
   if(!group){group={rows:[],x:0,y:0,n:0};groups.push(group);}
   const n=group.rows.length;group.x=(group.x*n+x)/(n+1);group.y=(group.y*n+y)/(n+1);group.rows.push(row);group.n+=row.count;
  }
  // A group centroid can move toward another group as members join. Merge again
  // until visible stacks have room; no overlapping badges on narrow screens.
  for(let changed=true;changed;){changed=false;outer:for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++)if(Math.hypot(groups[i].x-groups[j].x,groups[i].y-groups[j].y)<67){const a=groups[i],b=groups[j],n=a.rows.length,k=b.rows.length;a.x=(a.x*n+b.x*k)/(n+k);a.y=(a.y*n+b.y*k)/(n+k);a.rows.push(...b.rows);a.n+=b.n;groups.splice(j,1);changed=true;break outer;}}
  return groups;
 }
 function marker(group){
  const key=group.rows.map(r=>r.city.id).sort().join("|"),old=elements.get(key);
  let el=old?.el;
  if(!el){el=document.createElement("button");el.className="ph-map-marker";el.type="button";
   const img=document.createElement("img");img.alt="";img.decoding="async";img.draggable=false;
   const badge=document.createElement("span");badge.className="ph-map-badge";badge.setAttribute("aria-hidden","true");
   el.append(img,badge);markers.append(el);
   el.addEventListener("click",()=>{const item=elements.get(key)?.group;if(!item||performance.now()<skipClickUntil)return;if(item.rows.length===1){openCity(item.rows[0].city.id);return;}if(zoom>=128){details.open=true;list.querySelector('[data-city="'+item.rows[0].city.id+'"]')?.focus();return;}
    const v=viewport();if(!v)return;cx=v.left+item.x/v.s;cy=v.top+item.y/v.s;zoom=Math.min(128,zoom*2.8);render();const first=[...elements.values()].find(x=>x.group.rows.some(r=>r.city.id===item.rows[0].city.id));first?.el.focus({preventScroll:true});
   });
  }
  const img=el.querySelector("img"),badge=el.querySelector("span"),src=photoURL(group.rows[0].first,"small");
  if(img.getAttribute("src")!==src)img.src=src;
  const label=group.rows.length===1?group.rows[0].city.name[l]+", "+count(group.n):cityCount(group.rows.length)+", "+count(group.n);
  if(el.getAttribute("aria-label")!==label)el.setAttribute("aria-label",label);
  if(el.dataset.count!==String(group.n)){el.dataset.count=String(group.n);badge.textContent=num(group.n);}
  el.dataset.cities=String(group.rows.length);el.style.transform="translate("+group.x.toFixed(1)+"px,"+group.y.toFixed(1)+"px) translate(-50%,-50%)";
  elements.set(key,{el,group});return key;
 }
 function render(){
  if(!active||!geometry)return;const v=viewport();if(!v)return;
  world.setAttribute("viewBox",[v.left,v.top,v.vw,v.vh].join(" "));
  const keys=new Set(cluster(mapRows,v).map(marker));
  let lostFocus=false;for(const [key,item] of elements){if(!keys.has(key)){lostFocus||=item.el===document.activeElement;item.el.remove();elements.delete(key);}}
  if(lostFocus)wrap.focus({preventScroll:true});
  wrap.querySelector('[data-map-zoom="out"]').disabled=zoom<=1;wrap.querySelector('[data-map-zoom="in"]').disabled=zoom>=128;
 }
 function schedule(){if(!raf&&active)raf=requestAnimationFrame(()=>{raf=0;render();});}
 function summaryRows(photos){
  const found=new Map();let missing=0,unmapped=0;
  for(const p of photos){const c=cityFor(p);if(!c){if(!facts(p).place)missing++;else unmapped++;continue;}let g=found.get(c.id);if(!g)found.set(c.id,g={city:c,count:0,first:p});g.count++;}
  mapRows=[...found.values()];let mapped=mapRows.reduce((n,x)=>n+x.count,0);
  $("#ph-count").textContent=count(mapped);details.querySelector("summary").textContent=cityCount(mapRows.length);
  const m=$('[data-missing="unknown"]'),other=$('[data-missing="unmapped"]');m.textContent=u.noPlace+" · "+count(missing);other.textContent=u.noCity+" · "+count(unmapped);m.disabled=missing===0;other.disabled=unmapped===0;
  list.replaceChildren(...[...mapRows].sort((a,b)=>a.city.name[l].localeCompare(b.city.name[l],l)).map(row=>{const b=document.createElement("button");b.type="button";b.dataset.city=row.city.id;const label=document.createElement("span"),n=document.createElement("b");label.textContent=row.city.name[l];n.textContent=num(row.count);b.append(label,n);b.addEventListener("click",()=>openCity(row.city.id));return b;}));
  schedule();
 }
 function activate(on,photos,focusId){
  active=on;if(!on){pointers.clear();drag=null;return;}
  summaryRows(photos);
  if(focusId&&byId.has(focusId)){[cx,cy]=project(byId.get(focusId));zoom=32;}
  if(geometry)schedule();else showGeometry();
 }
 function update(photos){if(active)summaryRows(photos);}
 function focusCity(id){if(!byId.has(id))return;[cx,cy]=project(byId.get(id));zoom=32;schedule();}
 function point(x,y){const v=viewport(),r=wrap.getBoundingClientRect();return v?[v.left+(x-r.left)/v.s,v.top+(y-r.top)/v.s]:[cx,cy];}
 function resizeAt(to,x,y,oldX=x,oldY=y){const v=viewport();if(!v)return;const [wx,wy]=point(oldX,oldY),next=clamp(to,1,128),s=v.s*next/zoom,r=wrap.getBoundingClientRect();zoom=next;cx=wx-(x-r.left-v.w/2)/s;cy=wy-(y-r.top-v.h/2)/s;schedule();}
 function zoomCenter(mult){const b=wrap.getBoundingClientRect();resizeAt(zoom*mult,b.left+b.width/2,b.top+b.height/2);}
 wrap.addEventListener("click",e=>{const b=e.target.closest("[data-map-zoom],[data-map-reset]");if(!b)return;if(b.hasAttribute("data-map-reset")){zoom=1;cx=500;cy=250;schedule();}else zoomCenter(b.dataset.mapZoom==="in"?2:.5);});
 $(".ph-map-missing").addEventListener("click",e=>{const b=e.target.closest("[data-missing]");if(b&&!b.disabled)openCity(b.dataset.missing);});
 wrap.addEventListener("wheel",e=>{if(!active||!e.ctrlKey&&!e.metaKey)return;e.preventDefault();resizeAt(zoom*Math.exp(-e.deltaY*.01),e.clientX,e.clientY);},{passive:false});
 function pair(){const [a,b]=pointers.values();return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,d:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};}
 wrap.addEventListener("pointerdown",e=>{
  if(!active||e.button!==0||e.target.closest(".ph-map-controls,.ph-map-retry")||pointers.size>=2)return;
  pointers.set(e.pointerId,e);
  if(pointers.size===2){drag={pair:pair()};return;}
  drag={x:e.clientX,y:e.clientY,started:false};
  if(!e.target.closest("button")){if(e.isTrusted)wrap.setPointerCapture(e.pointerId);drag.started=true;}
 });
 wrap.addEventListener("pointermove",e=>{
  if(!drag||!pointers.has(e.pointerId))return;pointers.set(e.pointerId,e);
  if(drag.pair){const a=drag.pair,b=pair();resizeAt(zoom*b.d/a.d,b.x,b.y,a.x,a.y);drag.pair=b;skipClickUntil=performance.now()+300;return;}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.started&&Math.hypot(dx,dy)<8)return;
  const v=viewport();if(!v)return;drag.started=true;cx-=dx/v.s;cy-=dy/v.s;drag.x=e.clientX;drag.y=e.clientY;skipClickUntil=performance.now()+300;schedule();
 });
 function pointerEnd(e){if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(pointers.size===1){const last=pointers.values().next().value;drag={x:last.clientX,y:last.clientY,started:true};}else drag=null;}
 wrap.addEventListener("pointerup",pointerEnd);wrap.addEventListener("pointercancel",pointerEnd);wrap.addEventListener("lostpointercapture",pointerEnd);
 wrap.addEventListener("keydown",e=>{
  if(e.target!==wrap)return;
  if(e.key==="+"||e.key==="="||e.key==="-"){e.preventDefault();zoomCenter(e.key==="-"?.5:2);}
  else if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)){const v=viewport();if(!v)return;e.preventDefault();cx+=(e.key==="ArrowRight"?60:e.key==="ArrowLeft"?-60:0)/v.s;cy+=(e.key==="ArrowDown"?60:e.key==="ArrowUp"?-60:0)/v.s;schedule();}
 });
 let gestureStart;
 wrap.addEventListener("gesturestart",e=>{e.preventDefault();if(!pointers.size)gestureStart=zoom;},{passive:false});
 wrap.addEventListener("gesturechange",e=>{e.preventDefault();if(gestureStart&&!pointers.size)resizeAt(gestureStart*e.scale,e.clientX,e.clientY);},{passive:false});
 wrap.addEventListener("gestureend",()=>{gestureStart=null;});
 window.addEventListener("resize",schedule,{passive:true});
 async function placeCss(){
  if(cssPromise)return cssPromise;
  if(!/^\/assets\/photos-places-[a-f0-9]{10}\.css$/.test(placeCssUrl))throw Error("place stylesheet");
  cssPromise=new Promise((resolve,reject)=>{const link=document.createElement("link");link.rel="stylesheet";link.href=placeCssUrl;link.onload=resolve;link.onerror=()=>{link.remove();cssPromise=null;reject(Error("place stylesheet"));};document.head.append(link);});
  return cssPromise;
 }
 let activeSheet=null;
 async function openPlace(id,from){const d=document.getElementById(id);if(!d?.matches("dialog.pl-sheet"))return;$(".ph-place-error").hidden=true;try{await placeCss();}catch{$(".ph-place-error").hidden=false;return;}if(!document.querySelector(".ph-dialog").open&&id===miniCity?.id)return;if(d.open)return;activeSheet=d;d.showModal();d.addEventListener("close",()=>{if(activeSheet===d)activeSheet=null;if(from?.isConnected&&from.getClientRects().length)from.focus({preventScroll:true});},{once:true});}
 function closeSheets(){for(const d of document.querySelectorAll("dialog.pl-sheet[open]"))d.close();}
 document.addEventListener("click",e=>{if(e.target.matches("dialog.pl-sheet")){e.target.close();return;}const a=e.target.closest("dialog.pl-sheet .pl-place[data-place]");if(!a)return;const d=document.getElementById(a.dataset.place);if(!d?.matches("dialog.pl-sheet"))return;e.preventDefault();openPlace(a.dataset.place,a);});
 function renderMini(){
  if(!miniCity||!miniWanted)return;
  const id=miniCity.id;geometryReady().then(()=>{if(miniCity?.id!==id||!miniWanted)return;
   const [x,y]=project(miniCity),w=150,h=74;
   miniSVG.setAttribute("viewBox",[x-w/2,y-h/2,w,h].join(" "));
   const point=miniSVG.querySelector("circle");point.setAttribute("cx",x);point.setAttribute("cy",y);point.setAttribute("r",3);miniSVG.hidden=false;
  },()=>{miniSVG.hidden=true;});
 }
 function photo(p,shown){
  miniCity=p?cityFor(p):null;miniWanted=shown;mini.hidden=!miniCity;miniSVG.hidden=true;$(".ph-place-error").hidden=true;
  if(!miniCity)return;$(".ph-photo-place-name").textContent=miniCity.name[l];miniBtn.setAttribute("aria-label",miniCity.name[l]+", "+u.knownCity);if(shown)renderMini();
 }
 function info(shown){miniWanted=shown;if(shown)renderMini();}
 miniBtn.addEventListener("click",()=>{if(miniCity)openPlace(miniCity.id,miniBtn);});
 $(".ph-show-map").addEventListener("click",()=>{if(miniCity)showLocation(miniCity.id);});
 return {cityFor,byId,activate,update,focusCity,photo,info,closeSheets};
}
