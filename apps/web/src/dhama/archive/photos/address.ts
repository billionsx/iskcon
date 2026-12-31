import { at, isOpen, langAt, tongueOf } from "../../langs";
export const PHOTOS = "srila-prabhupada/photos";
export function photosAt(path: string): { page?: string; lang?: string; move?: string; temp?: boolean } | null {
  const [l, slug] = langAt(path.toLowerCase()); if (slug !== PHOTOS) return null;
  if (!isOpen(l, slug)) return { move: at("en", slug), temp: true };
  const to = at(l, slug); return path === to ? { page: `/photo-pages/${l}`, lang: tongueOf(l).tag } : { move: to };
}
