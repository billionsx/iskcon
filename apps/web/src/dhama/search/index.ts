/** Global search metadata from registered pages and catalogues; never consumes source text. */
import { SECTIONS, SITE_PAGES, sitePage, type Kind } from "../pages";
import { at, isOpen, say } from "../langs";
import { HEADS } from "../persons/heads";
import { libSides, libBase, libraryAt } from "../../library/server";
import { ACHARYAS, KINDS, WORKS, worksAt } from "../../library/acharya/works";
import { type SearchLang, type CatalogHit, foldSearch } from "./query";
export * from "./query";

type Pair = readonly [string,string];
const KIND: Record<Kind | "section",Pair> = {
  story: ["Story","История"], acharya: ["Ācārya","Ачарья"], person: ["Person","Личность"],
  book: ["Book","Книга"], reader: ["Reading","Чтение"], catalogue: ["Catalogue","Каталог"],
  archive: ["Archive","Архив"], note: ["Note","Заметка"], service: ["Service","Служба"], section: ["Section","Раздел"],
};
const flip = (l: SearchLang): SearchLang => l === "ru" ? "en" : "ru";
const choose = (l: SearchLang, test: (l: SearchLang)=>boolean): SearchLang | null => test(l)?l:test(flip(l))?flip(l):null;
const sectionFor = (id: string,l: SearchLang) => { const s = SECTIONS.find(x=>x.id===id); return s ? say(l,s.name):null; };
const unique = (xs: (string | undefined | null)[]): string[] => [...new Set(xs.filter((x):x is string=>!!x?.trim()))];

const titlePair = (p:Pair) => [p[0],p[1]];
const pairValues=(p?:{en:string;ru:string})=>p?[p.en,p.ru]:[];
/** Registered names/aliases are metadata for an existing page, not new spellings.
 * Only singleton library linkage is an unambiguous person ID; grouped pages keep their separate cards. */
function identity(slug:string){
  const h=HEADS.find(x=>x.slug===slug&&x.status==="live");
  if(!h)return {};
  const identityIds=unique([h.id,h.slug,...h.aliases,...h.aliasesRu,...(h.library.length===1?h.library:[])]);
  const identityTerms=unique([...identityIds,...pairValues(h.name),...pairValues(h.short)]);
  return {identityIds,identityTerms};
}
/** Only classify an address if the already-registered identity says what it is. */
export function siteSearchIndex(l:SearchLang): CatalogHit[] {
  const byHref=new Map<string,CatalogHit>(), put=(hit:CatalogHit)=>{if(!byHref.has(hit.href))byHref.set(hit.href,hit);};
  for(const s of SECTIONS){
    const record=sitePage(s.slug);
    const kind=record?.kind??(libSides.some(x=>x.root==="/"+s.slug)?"catalogue":"section"), language=choose(l,x=>isOpen(x,s.slug));
    if(!language)continue;
    const title=say(language,record?.name??s.title), titles=titlePair(record?.name??s.title), person=identity(s.slug);
    put({id:"section:"+s.id,href:at(language,s.slug),language,title,section:say(l,s.name),sectionId:s.id,kind:say(l,KIND[kind]),kindId:kind,source:"section",...person,titleTerms:unique([title,...titles]),terms:unique([s.slug,...titles,...titlePair(s.name),...(person.identityTerms??[])])});
  }
  for(const p of SITE_PAGES){
    if(!p.kind)continue;
    const language=choose(l,x=>isOpen(x,p.slug)), section=sectionFor(p.under,l);
    if(!language||!section)continue;
    const title=say(language,p.name),person=identity(p.slug), titles=titlePair(p.name);
    put({id:"page:"+p.slug,href:at(language,p.slug),language,title,section,sectionId:p.under,kind:say(l,KIND[p.kind]),kindId:p.kind,source:"page",...person,titleTerms:unique([title,...titles,...(p.short?titlePair(p.short):[])]),terms:unique([p.slug,...titles,...(person.identityTerms??[])])});
  }
  const books=sectionFor("books",l)!;
  for(const side of libSides)for(const book of side.books){
    const language=choose(l,x=>!!side.ready[x][book.id]&&!!libraryAt(libBase(side,x)+"/"+book.slug)?.page?.open);if(!language)continue;
    const title=book.title[language],author=book.by?ACHARYAS[book.by]?.name:undefined,authorNames=author?pairValues(author):(side.root==="/prabhupada-books"?titlePair(sitePage("srila-prabhupada")?.name??["",""]):[]);
    put({id:"book:"+side.root+":"+book.id,href:libBase(side,language)+"/"+book.slug,language,title,section:books,sectionId:"books",kind:say(l,KIND.book),kindId:"book",source:"book",context:author?.[language]??authorNames[language==="en"?0:1],availability:"text",textLanguage:side.ready[language][book.id].in??language,titleTerms:unique(pairValues(book.title)),terms:unique([book.slug,book.id,...pairValues(book.title),...authorNames])});
  }
  const workById=new Map(WORKS.map(w=>[w.id,w]));
  for(const w of WORKS){
    const slug="acharya-books/works/"+w.id, language=choose(l,x=>isOpen(x,slug)&&!!worksAt(at(x,slug))?.page), kind=KINDS.find(k=>k[0]===w.kind);
    if(!language||!kind)continue;
    const p=worksAt(at(language,slug))?.page;if(!p)continue;
    const parent=w.in?workById.get(w.in):undefined, author=ACHARYAS[w.by]?.name;
    const title=w.title[language],context=unique([parent?.title[language],parent&&w.ord?String(w.ord):undefined,author?.[language]]).join(" · ");
    put({id:"work:"+w.id,href:at(language,slug),language,title,section:books,sectionId:"books",kind:kind[1][l],kindId:w.kind,source:"work",context,availability:p.text?"text":p.open?"catalogue":"card",titleTerms:unique(pairValues(w.title)),terms:unique([w.id,...pairValues(w.title),...pairValues(parent?.title),...pairValues(author)])});
  }
  return [...byHref.values()];
}
