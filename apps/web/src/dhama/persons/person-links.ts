/** ЗКН-Р017. Полные имена, явные формы и ID. Не определяем личность по одному титулу. */
import { HEADS } from "./heads";
import { at, isOpen, type AnyLang } from "../langs";
const forms: Record<string,string[]> = {
  "bhakti-vijnana-goswami": [
    "Бхакти Вигьяна Госвами Махарадж", "Бхакти Вигьяны Госвами Махараджа",
    "Бхакти Вигьяна Госвами Махараджа", "Бхакти Вигьяна Госвами Махараджу",
    "Бхакти Вигьяной Госвами Махараджем", "Бхакти Вигьяне Госвами Махараджу",
    "Bhakti Vijñāna Gosvāmī Mahārāja", "Bhakti Vijnana Goswami Maharaj",
    "भक्ति विज्ञान गोस्वामी महाराज", "ভক্তিবিজ্ঞান গোস্বামী মহারাজ", "ভক্তি বিজ্ঞান গোস্বামী মহারাজ"
  ]
};
export function personHref(id: string | undefined, l: AnyLang, preview=false) {
  if (!id) return;
  const h = HEADS.find(a=>a.id===id || a.library.includes(id));
  if (!h || (!preview && h.status!=="live") || !isOpen(l,h.slug)) return;
  return at(l,h.slug)+(h.status==="live"?"":"?preview");
}
const canonical = (s:string)=>s.normalize("NFC").replace(/\s+/gu," ");
const ids = new Map<string,string>();
for (const h of HEADS) for (const name of [...Object.values(h.name),...(forms[h.id]||[])]) {
  const k = canonical(name);
  ids.set(k,ids.has(k) && ids.get(k)!==h.id ? "" : h.id);
}
const names = [...ids.keys()].filter(Boolean).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/ /g,"\\s+"));
const pattern = new RegExp("(?<![\\p{L}\\p{M}])(?:"+names.join("|")+")(?![\\p{L}\\p{M}])","gu");
export function personParts(s:string,l:AnyLang,self="",preview=false) {
  const out:{text:string;href?:string}[]=[];
  let offset=0;
  for (const m of s.matchAll(pattern)) {
    const start=m.index!,id=ids.get(canonical(m[0])),href=personHref(id,l,preview);
    if (!href || id===self) continue;
    if(start>offset)out.push({text:s.slice(offset,start)});
    out.push({text:m[0],href});offset=start+m[0].length;
  }
  if(offset<s.length||!out.length)out.push({text:s.slice(offset)});
  return out;
}
/** Только простой экранированный текст, не разметка и не содержимое существующей ссылки. */
export const personText = (s:string,l:AnyLang,self="",preview=false) =>
  personParts(s,l,self,preview).map(x=>x.href?`<a class="person-ref" href="${x.href}">${x.text}</a>`:x.text).join("");
