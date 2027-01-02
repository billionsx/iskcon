import { createRoot } from "react-dom/client";
import SearchScreen from "../../SearchScreen";
import { BOOKS, canonicalCatalogWork } from "../../books";
import { bookPath } from "../../bookPath";
import type { SearchLang,CatalogHit } from "./query";
const root=document.body, lang:SearchLang=document.documentElement.lang==="ru"?"ru":"en";
const mount=document.getElementById("site-search-content");
const initialUrl=new URL(location.href);
const field=()=>mount?.querySelector<HTMLInputElement>("input");
const query=()=>field()?.value??new URLSearchParams(location.search).get("q")??"";
const go=(href:string)=>{if(!href.startsWith("/")||href.startsWith("//"))return;const u=new URL(href,location.origin);if(u.origin===location.origin)location.assign(u.href);};
const openEntity=(id:string,type:string|null)=>{const work=canonicalCatalogWork(id);go((type==="scripture"||work!==id)&&BOOKS[work]?bookPath(work):"/"+id);};
if(mount && root.dataset.searchIndex){
 const input=field();if(input)input.value=initialUrl.searchParams.get("q")??"";
 fetch(root.dataset.searchIndex).then(r=>{if(!r.ok)throw Error("search index");return r.json();}).then((index:CatalogHit[])=>{
  if(!Array.isArray(index))throw Error("search index");
  const initialQuery=query().slice(0,120);
  createRoot(mount).render(<SearchScreen lang={lang} site={{index,initialQuery}} onOpenBook={w=>go(bookPath(w))} onOpenEntity={openEntity} onNavigate={go} onBack={()=>history.back()}/>);
 }).catch(()=>{const initialQuery=query().slice(0,120);createRoot(mount).render(<><p role="status">{lang==="ru"?"Каталог страниц временно недоступен; остальные источники поиска работают отдельно.":"The page catalogue is temporarily unavailable; other search sources remain available."}</p><SearchScreen lang={lang} site={{index:[],initialQuery}} onOpenBook={w=>go(bookPath(w))} onOpenEntity={openEntity} onNavigate={go} onBack={()=>history.back()}/></>);});
}
