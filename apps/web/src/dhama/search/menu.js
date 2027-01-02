// The shared menu remains usable before the larger search component arrives.
const searchInput=()=>document.querySelector("#site-search-content input");
const earlyInput=searchInput();
if(earlyInput)earlyInput.value=new URLSearchParams(location.search).get("q")??"";
const onSearchLang=(e,tag)=>{
 if(tag!=="ru"&&tag!=="en"||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0)return false;
 const href=tag==="ru"?"/ru/search":"/search",url=new URL(href,location.origin);
 const q=(searchInput()?.value??new URLSearchParams(location.search).get("q")??"").slice(0,120);
 if(q.trim())url.searchParams.set("q",q);
 location.assign(url.href);return true;
};
wireMenu(document.body,{onLang:onSearchLang});wireFoot(document.body,{onLang:onSearchLang});
