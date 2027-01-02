/** Only verified author identity from the same library catalog and an open profile. */
import {libSides, type LibBook, type Side} from "./server";
import {at} from "../dhama/langs";
import {personaAt} from "../dhama/persons/address";

export function libraryAuthorPath(side: Side, book: LibBook, l: "en" | "ru"): string | null {
  if (!libSides.includes(side) || !side.books.some(b => b.id === book.id && b.slug === book.slug && b.by === book.by)) return null;
  const slug = side.root === "/prabhupada-books" && book.by === undefined ? "srila-prabhupada"
    : side.root === "/acharya-books" && book.by === "bvt" ? "bhaktivinoda"
    : side.root === "/acharya-books" && book.by === "bst" ? "bhaktisiddhanta" : null;
  if (!slug) return null;
  const path = at(l, slug), hit = personaAt(path);
  return hit?.kind === "page" && hit.lang === l && hit.head.slug === slug ? path : null;
}
