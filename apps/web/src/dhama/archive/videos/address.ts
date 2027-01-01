import { at, langAt, tongueOf } from "../../langs";
export const VIDEOS = "srila-prabhupada/videos";
export function videosAt(path: string): { page?: string; lang?: string; move?: string; temp?: boolean } | null {
  const [l, slug] = langAt(path.toLowerCase());
  if (slug !== VIDEOS) return null;
  if (l !== "en" && l !== "ru") return { move: at("en",VIDEOS),temp:true };
  const to=at(l,VIDEOS);
  return path === to ? {page: `/video-pages/${l}`,lang:tongueOf(l).tag} : {move:to};
}
