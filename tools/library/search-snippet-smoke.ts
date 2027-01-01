/** Без текстов книг: проверка точного результата поиска и локальный микробенчмарк. bun tools/library/search-snippet-smoke.ts [--bench] */
import assert from "node:assert/strict";
import { cut, find, open, plain, words } from "../../apps/web/src/library/search";
function oldCut(text: string, q: string[]): string | null {
  const m = (text.match(/[\p{L}\p{N}\p{M}]+|[^\p{L}\p{N}\p{M}]+/gu) ?? []).map((t) => { const p = plain(t); return { t, on: q.some((w) => p === w || (w.length > 2 && p.startsWith(w))) }; });
  const i = m.findIndex((x) => x.on); if (i < 0) return null;
  let a = i, n = 0; while (a > 0 && n < 70) n += m[--a].t.length;
  let b = i; n = 0; while (b < m.length - 1 && n < 170) n += m[++b].t.length;
  return (a ? "… " : "") + m.slice(a, b + 1).map((x) => x.t).join("").trim() + (b < m.length - 1 ? " …" : "");
}
let seed=123456; const random = (n: number) => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n;
const tokens=[" "," ",", ","—","😀","𐐀","\n","abc","книг","книгах","Кришна","Kṛṣṇa","КНИГИ","ёж","йога","a".repeat(240)," ".repeat(80),"x","12","e\u0301","भक्ति"];
const qs=[["kniga"],["книг"],["кришна"],["krsna"],["еж"],["йога"],["ab"],["a".repeat(240)],[""],["12"],[],["भक"],["e"],["𐐨"],["—"]];
for (let i=0; i<10000; i++) {
  const t=Array.from({length:random(150)},()=>tokens[random(tokens.length)]).join(""), q=qs[random(qs.length)];
  assert.equal(cut(t,q),oldCut(t,q), "case "+i);
}
for (const t of ["", "x", "x ".repeat(5000)+"Kṛṣṇa", "x ".repeat(200)+" Kṛṣṇa "+" ".repeat(180)+"x", "😀".repeat(70)+" Kṛṣṇa", "Kṛṣṇa "+"a".repeat(240)]) assert.equal(cut(t,["krsna"]),oldCut(t,["krsna"]));

const paragraph="Синтетический абзац. ".repeat(120)+" Kṛṣṇa "+"Тестовое продолжение. ".repeat(150);
const fixture: Record<string,unknown> = {
  "x.json":{ starts:["krsna"],units:["2.13","@1"] },
  "x/0.json":{ krsna:[0,1] },
  "v/2.13.json":{ ref:"2.13", label:"Test verse", division:"bg.2", translation:"Fixture text.", blocks:[["p",paragraph]] },
  "l/1.json":{ title:"Test chapter", blocks:[["p","No result here."],["p",paragraph]] },
};
const realFetch=globalThis.fetch;
try {
  globalThis.fetch=(async (url) => { const entry=Object.entries(fixture).find(([key])=>String(url).endsWith("/"+key)); return entry ? new Response(JSON.stringify(entry[1])) : new Response("",{status:404}); }) as typeof fetch;
  const q=words("Kṛṣṇa");
  const hits=await find("bg",q);
  assert.equal(hits.length,2);
  assert.deepEqual((await open(hits[0],q)),{path:["2","13"],label:"Test verse",title:"",text:oldCut(paragraph.replace(/\s+/g," ").trim(),q),block:null});
  assert.deepEqual((await open(hits[1],q)),{path:["1"],label:"Test chapter",title:"",text:oldCut(paragraph.replace(/\s+/g," ").trim(),q),block:1});
} finally { globalThis.fetch=realFetch; }
console.log("10 006 случаев без отличий; find → open: стих и проза, путь и отрывок совпали.");
if (process.argv.includes("--bench")) {
  const long="A generated sentence about reading, libraries, and books. ".repeat(170);
  const cases:[string,string,string[]][] = [
    ["early EN","tongue "+long,["tongue"]],
    ["mid RU","Это пример текста о чтении, библиотеке и слове. ".repeat(80)+" язык "+long,["язык"]],
    ["late IAST",long+" Kṛṣṇa",["krsna"]],
    ["miss",long,["absent"]],
  ];
  for (const [name,text,q] of cases) {
    assert.equal(cut(text,q),oldCut(text,q));
    for(const f of [oldCut,cut]) for(let i=0;i<80;i++) f(text,q);
    const times=[oldCut,cut].map(f=>{const t=performance.now();for(let i=0;i<500;i++)f(text,q);return +(performance.now()-t).toFixed(2);});
    console.log(name,text.length,"old/new ms",times.join("/"));
  }
}
