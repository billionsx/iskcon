/** Search identities: never infer a centre match from a city or a name.
 * The search API currently exposes a managed href, not a shared directory ID.
 * The directory result exposes its stable, namespaced ID and its own href.
 */
import { canonicalPath } from "./routes";
type Hit={id:string;href:string};
/** Exact canonical address, including a query or anchor if one is provided. */
function key(href:string):string|null{
  if(!href.startsWith("/")||href.startsWith("//"))return null;
  try {const u=new URL(href,"https://mahabhava.com");if(u.origin!=="https://mahabhava.com")return null;return (canonicalPath(u.pathname)??u.pathname)+u.search+u.hash;} catch{return null;}
}
export function uniqueCentreHits<T extends Hit>(hits: readonly T[]):T[]{
  const ids=new Set<string>(),addresses=new Set<string>();
  return hits.filter(h=>{
    const canonical=key(h.href);
    if(ids.has(h.id)||canonical!==null&&addresses.has(canonical))return false;
    ids.add(h.id);if(canonical!==null)addresses.add(canonical);return true;
  });
}
