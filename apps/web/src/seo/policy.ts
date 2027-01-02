/**
 * Что видит поисковик. Слово владельца 30.12.2026: «сразу сейчас открой сайт к поисковикам и настрой каждую страницу профессионально по seo».
 *
 * Открыто только то, что названо здесь; всё остальное закрыто само: кабинет, API, печать, прежнее приложение, пробные адреса, служебные хосты.
 * Своего списка страниц здесь нет: адрес узнают те же функции, что его открывают (pages.ts, persons/address.ts, book/address.ts и дальше),
 * поэтому новая страница сайта открывается поисковику вместе с выходом, а новый язык вместе со своим адресом.
 * Заголовок X-Robots-Tag и мета robots ставит один вызов robots() в конце worker.ts. В шаблонах страниц их не ставить.
 */
import { SITE_HOST } from "../routes";
import { ALL_LANGS, at, isOpen as openIn, tongueOf } from "../dhama/langs";
import { dhamaPage } from "../dhama/pages";
import { personaAt } from "../dhama/persons/address";
import { sClassAt, bookAt } from "../dhama/book/address";
import { disciplesAt } from "../dhama/disciples/address";
import { photosAt } from "../dhama/archive/photos/address";
import { audioAt } from "../dhama/audio/address";
import { chronoAt } from "../dhama/chrono/address";
import { libraryAt, placeAt, shelfAt } from "../library/server";
import { pendingPart } from "./library-availability";
import { worksAt } from "../library/acharya/works";
import { split } from "./langs";
import { dress } from "./dress";

export const CLOSED = "noindex, nofollow, noarchive, nosnippet, noimageindex";
/** Записка от страницы библиотеки к этой шапке: такого места в книге нет, на каких языках оно есть, дорога к нему. Наружу не уходит. */
export interface Hint { none?: true; twins?: Record<string, string>; way?: [name: string, bare: string][] }
export const HINT = "X-Seo", pack = (x: Hint) => encodeURIComponent(JSON.stringify(x));
const unpack = (s: string | null): Hint => { try { return s ? JSON.parse(decodeURIComponent(s)) as Hint : {}; } catch { return {}; } };
/** Снимки и видео показывать крупно, строку под заголовком не укорачивать. */
export const OPEN = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

/** Страница открыта поисковику? Адрес должен быть главным адресом страницы: переадресации и чужие написания сюда не доходят. */
export function isOpen(path: string): boolean {
  const { l, slug } = split(path); if (!openIn(l, slug)) return false;   // страницы на этом языке ещё нет: src/dhama/langs.ts
  if (!slug || path === "/mahabhava") return true;   // /mahabhava показывает главную, её главный адрес «/»
  if (dhamaPage(path) || personaAt(path)?.kind === "page" || sClassAt(path)?.page || bookAt(path)?.page || disciplesAt(path)?.page || photosAt(path)?.page || chronoAt(path)?.page) return true;
  const sound = audioAt(path); if (sound) return !!sound.page && !sound.own;   // избранное у каждого своё
  const work = worksAt(path); if (work) return !!work.page?.open;
  if (shelfAt(path)?.page) return true;
  const lib = libraryAt(path)?.page;
  if (!lib?.open) return false;
  const place = placeAt(path);
  return !place?.book || !pendingPart(place.book.id, place.tail[0], place.side.ready[place.lang][place.book.id]);
}
/** Та же страница на всех языках, где она есть: тег языка → адрес. */
export function twinsOf(path: string): Record<string, string> {
  const { slug } = split(path); return Object.fromEntries(ALL_LANGS.map((l) => [tongueOf(l).tag, at(l, slug)]).filter(([, p]) => isOpen(p)));
}
/** Снимки, шрифты, стили и код открытых страниц. Без них поисковик видит страницу пустой, а снимков нет в поиске по картинкам. */
const isFile = (path: string, type: string) => /^(image|video|font|text\/css|text\/javascript|application\/javascript)/.test(type) && !/^\/(api|audio|video|pdf)\b/.test(path);

/** Последнее слово о поиске для каждого ответа сайта. */
export function robots(request: Request, res: Response): Response {
  const url = new URL(request.url), type = res.headers.get("content-type") ?? "", html = type.includes("text/html");
  if (res.status === 101 || (res.status >= 300 && res.status < 400 && res.status !== 304)) return res;
  const own = url.hostname === SITE_HOST && (res.status === 200 || res.status === 206 || res.status === 304);
  const hint = unpack(res.headers.get(HINT)), open = own && !hint.none && (html || res.status === 304 ? isOpen(url.pathname) : isFile(url.pathname, type));
  const out = new Response(res.body, res); out.headers.delete(HINT);
  /* Книга временно не прочиталась (503 с Retry-After): поиск придёт ещё раз. «Не показывать» здесь говорить нельзя: открытая страница выпала бы из указателя. */
  if (res.status === 503 && res.headers.has("Retry-After") && url.hostname === SITE_HOST && !hint.none && isOpen(url.pathname)) {
    out.headers.delete("X-Robots-Tag");
    return html && res.body ? new HTMLRewriter().on('meta[name="robots"], meta[name="googlebot"]', { element(el) { el.remove(); } }).transform(out) : out;
  }
  if (open || (own && /^\/(robots\.txt|sitemap[\w-]*\.xml)$/.test(url.pathname))) out.headers.delete("X-Robots-Tag"); else out.headers.set("X-Robots-Tag", CLOSED);
  if (!html || !res.body) return out;
  const look = new HTMLRewriter()
    .on('meta[name="robots"]', { element(el) { el.setAttribute("content", open ? OPEN : CLOSED); } })
    .on('meta[name="googlebot"]', { element(el) { el.remove(); } });
  if (open) dress(look, url.pathname === "/mahabhava" ? "/" : url.pathname, hint);
  return look.transform(out);
}
