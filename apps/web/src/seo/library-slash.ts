/** Canonicalize only public library roots and registered open work cards.
 * Keep every existing redirect (including 302) and do not infer deep passage existence.
 */
import {libraryAt, placeAt, shelfAt} from "../library/server";
import {worksAt} from "../library/acharya/works";
import {isOpen} from "./policy";

export function librarySlash(url: URL): string | null {
  const path = url.pathname;
  // Exactly the known alternate spelling, not arbitrary malformed paths.
  if (!/^(?:\/(?:ru|hi|bn))?\/(?:prabhupada-books|acharya-books)(?:\/[a-z0-9-]+){0,2}\/$/.test(path)) return null;
  const canonical = path.slice(0, -1);
  if (!canonical || !isOpen(canonical)) return null;
  const rawWork = worksAt(path);
  if (rawWork) {
    const page = rawWork.page, target = worksAt(canonical)?.page;
    if (!page?.open || !target?.open || page.id !== target.id || page.lang !== target.lang ||
        target.at[target.lang] !== canonical) return null;
  } else {
    // Dispatch order: native shelves retain their current 302.
    if (shelfAt(path)) return null;
    const raw = libraryAt(path)?.page, target = libraryAt(canonical)?.page;
    const place = placeAt(canonical);
    if (!raw?.open || !target?.open || !place || place.tail.length ||
        raw.url !== canonical || target.url !== canonical) return null;
  }
  const next = new URL(url);
  next.pathname = canonical; // URL retains the exact query including repeats/encoding.
  return next.href;
}
