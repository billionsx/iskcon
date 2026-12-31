/**
 * Адреса страниц личностей. Английская стоит в корне, у остальных языков впереди код языка: /praudha-maya, /ru/praudha-maya, /hi/praudha-maya.
 * Любое другое написание, кириллица в том числе, ведёт на главный адрес, чтобы у страницы был один.
 */
import { HEADS, type Head, type Lang } from "./heads";
import { ROUTES } from "../../routes";
import { isOpen, LANGS, ALL_LANGS, tongueOf } from "../langs";

export { LANGS };
/** Коды языков, занятые заранее: личность не может получить такой адрес. */
export const LANG_CODES = ["en", "ru", "hi", "bn", "es", "pt", "zh", "de", "fr", "it", "uk"] as const;

export const pathOf = (h: Head, lang: Lang): string => ROUTES.persona(h.slug, tongueOf(lang).prefix);
/** Папка снимков и видео личности в хранилище. */
export const mediaBase = (h: Head): string => `/media/persona/${h.id}`;

/** Написание без различий, которые человек не замечает: регистр, дефисы, диакритика. */
export const plain = (s: string): string => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/й/g, "и").replace(/ё/g, "е").replace(/[^a-zа-я0-9]+/g, "");

export type Hit = { kind: "page"; head: Head; lang: Lang } | { kind: "move"; to: string; code: 301 | 302 } | null;

export function personaAt(pathname: string, showHidden = false): Hit {
  let p: string; try { p = decodeURIComponent(pathname); } catch { return null; }
  const seg = p.split("/").filter(Boolean); if (!seg.length || seg.length > 2) return null;
  const first = seg[0].toLowerCase(), coded = seg.length === 2 ? (ALL_LANGS.some(k => k === first) ? (first as Lang) : null) : null;
  if (seg.length === 2 && !coded) return null;
  const word = plain(seg[seg.length - 1]); if (word.length < 4) return null;
  for (const h of HEADS) {
    if (h.status !== "live" && !showHidden) continue;
    const has = (xs: string[] | undefined) => !!xs?.some((x) => plain(x) === word);
    const latin = plain(h.slug) === word || has(h.aliases), cyr = has(h.aliasesRu);
    const guest = Object.values(h.guests ?? {}).some(has), guestRu = Object.values(h.guestsRu ?? {}).some(has);
    if (!latin && !cyr && !guest && !guestRu) continue;
    if (coded && !(coded in LANGS) && !h.localImage) continue;
    const lang: Lang = coded ?? (cyr || guestRu ? "ru" : "en"), to = pathOf(h, lang);
    if (!isOpen(lang, h.slug)) return { kind: "move", to: pathOf(h, "en"), code: 302 };   // перевода этой страницы ещё нет
    if (p === to) return { kind: "page", head: h, lang };
    return { kind: "move", to, code: guest || guestRu ? 302 : 301 };
  }
  return null;
}
