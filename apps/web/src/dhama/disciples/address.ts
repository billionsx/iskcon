/** Один главный адрес списка и исторических страниц на каждом открытом языке. */
import { LANG_LIST, langsOf, type Lang } from "../langs";
import profiles from "./profiles.json";
const PAGE = new RegExp("^/(?:(" + LANG_LIST.join("|") + ")/)?disciples(?:/([a-z0-9-]+))?(/)?$", "i");
export function disciplesAt(path: string): { page?: string; lang?: Lang; move?: string; temp?: boolean } | null {
  const m = PAGE.exec(path); if (!m) return null;
  const profile=m[2] ? profiles.find(p=>p.slug === "disciples/"+m[2].toLowerCase()) : undefined;
  if(m[2]&&!profile)return null;
  const slug=profile?profile.slug:"disciples";
  const want = (m[1]?.toLowerCase() ?? "en") as Lang, open = langsOf(slug).includes(want), lang = open ? want : "en", to = (lang === "en" ? "" : "/" + lang)+"/"+slug;
  const page=profile?"/disciples-pages/"+profile.id+"/"+lang:"/disciples-pages/"+lang;
  return path === to ? { page, lang } : { move: to, temp: !open };
}
