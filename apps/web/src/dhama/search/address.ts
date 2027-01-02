/** Public search is a service page, not an additional section. */
import { LANG_LIST } from "../langs";
import type { SearchLang } from "./index";
const PAGE = new RegExp(`^/(?:(${LANG_LIST.join("|")})/)?search(/)?$`, "i");
export const searchHref=(l:SearchLang)=>l==="ru"?"/ru/search":"/search";
export function searchAt(path:string):{page?:string;lang?:SearchLang;move?:string;temp?:boolean}|null{
 const m=PAGE.exec(path);if(!m)return null;
 const want=(m[1]??"en").toLowerCase(),lang=want==="ru"?"ru":"en";
 const to=searchHref(lang);
 return path===to?{page:`/search-pages/${lang}`,lang}:{move:to,temp:want!=="en"&&want!=="ru"};
}
