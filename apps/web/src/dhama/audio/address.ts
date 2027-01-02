/** Адреса аудиотеки Шрилы Прабхупады: /srila-prabhupada/audio, её собрания, годы, места и каждая запись. Открыта на английском и русском. */
import { at, isOpen, langAt, tongueOf } from "../langs";
import slugs from "./slugs.json";
export const AUDIO = "srila-prabhupada/audio", FAVORITES = "favorites";
const LISTS = new Set<string>(slugs.lists), IDS = new Set<string>(slugs.ids), MOVED = slugs.moved as Record<string, string>, OLD = slugs.old as Record<string, string>;
/** Страницы, которые видит поисковик: избранное у каждого своё, его в поиске нет. */
export const AUDIO_SLUGS: readonly string[] = [AUDIO, ...slugs.lists.map((x) => `${AUDIO}/${x}`), ...slugs.ids.map((x) => `${AUDIO}/${x}`)];
export function audioAt(path: string): { page?: string; shell?: string; leaf?: string; lang?: string; move?: string; temp?: boolean; own?: true } | null {
  const [l, slug] = langAt(path.toLowerCase()); if (slug !== AUDIO && !slug.startsWith(AUDIO + "/")) return null;
  const leaf = slug.slice(AUDIO.length + 1), to = MOVED[leaf];
  if (!isOpen(l, AUDIO)) return { move: at("en", slug), temp: true };
  if (to) return { move: at(l, `${AUDIO}/${to}`) };
  if (leaf && leaf !== FAVORITES && !LISTS.has(leaf) && !IDS.has(leaf)) return { move: at(l, AUDIO), temp: true };
  const here = at(l, slug); if (path !== here) return { move: here };
  return { page: `/audio-pages/${l}/${leaf || "index"}.txt`, shell: `/audio-pages/${l}/shell.txt`, leaf, lang: tongueOf(l).tag, ...(leaf === FAVORITES ? { own: true as const } : {}) };
}
/** Прежние адреса того же звука: альбомы /katha/<альбом> и исполнитель /kirtans/srila-prabhupada. Остальные голоса остаются на своих местах. */
export function oldAudioAt(path: string, track: string | null): string | null {
  const [l, slug] = langAt(path), lang = l === "en" ? "en" : l === "ru" ? "ru" : null; if (!lang) return null;
  const to = OLD[slug.replace(/\/+$/, "")]; if (!to) return null;
  const name = track && decodeURIComponent(track).replace(/^.*\//, "").replace(/\.mp3.*$/, ""), one = name && (MOVED[name] ?? (IDS.has(name) ? name : null));
  return at(lang, `${AUDIO}${one ? "/" + one : to === "/" ? "" : "/" + to}`);
}
