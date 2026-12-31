const fs=require("fs"),path=require("path");module.paths.unshift("/home/claude/iskcon/node_modules");
let src=fs.readFileSync("/home/claude/iskcon/tools/dhama/two_langs.cjs","utf8").replace(/^#!.*/,"").replace(/__dirname/g,'"/home/claude/iskcon/tools/dhama"');
src=src.slice(0,src.indexOf("(async () => {"))+`
(async()=>{const live=JSON.parse(fs.readFileSync("/tmp/y/live.json","utf8"));const HI=DICT.hi;
const blocks=live.blocks,eb=blocks.find(b=>b.kind==="extras");eb.text=JSON.stringify({...JSON.parse(eb.text),...JSON.parse(fs.readFileSync(ROOT+"/docs/data/dhama/original-extras.json","utf8"))});
const x=set("hi");await new Promise(r=>setTimeout(r,30));const flat=s=>s.replace(/\\u2060/g,"").replace(/\\u00a0/g," ").trim();
const used={};const done=new Set();
for(const p of ["","what-is-mahabhava",...PG.DHAMA_SLUGS.filter(s=>s!=="what-is-mahabhava")]){const L=[];const m=x.lang.inRussian(()=>x.show.build(structuredClone(blocks),p));
const hit=(s,k,ctx)=>{for(const c of [flat(s),flat(x.canon.canon(s)),flat(s)+"#"])if(c in HI&&!done.has(c)){done.add(c);L.push([c,ctx+"."+k]);}};
const go=(v,k,ctx)=>{if(typeof v==="string")hit(v,k,ctx);else if(Array.isArray(v))v.forEach(y=>go(y,k,ctx));else if(v&&typeof v==="object")for(const q in v)go(v[q],q,v.t?v.t+(v.fx?":"+v.fx:""):ctx);};
go(m.lead,"lead","");for(const k of ["eyebrow","slogan","icons",...(p===""||p==="companions"?["visitors"]:[])])go(m.extras[k],k,k);go(m.scenes,"","");used[p]=L;}
used.code=Object.keys(HI).filter(k=>!done.has(k)).map(k=>[k,"code"]);
fs.writeFileSync("/tmp/y/used.json",JSON.stringify(used));let n=0;for(const p in used){const w=used[p].reduce((a,[k])=>a+(EN[k]??k).split(/\\s+/).length,0);console.log(p||"home",used[p].length,w);n+=used[p].length;}console.log("hi",Object.keys(HI).length,"en",Object.keys(EN).length,"сумма",n,"en вне hi",Object.keys(EN).filter(k=>!(k in HI)).length);
})();`;
new Function("require","module","process",src)(require,module,process);
