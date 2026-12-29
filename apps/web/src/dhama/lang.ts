/**
 * Язык презентации. Слово владельца 28.12.2026: «всю презентацию переводи на нейтив английский и кнопочку в шапке с
 * переключением языка».
 *
 * Русский текст остаётся источником: он живёт в базе и в коде. en.json — словарь «русская строка → английская», он приходит
 * только тому, кто читает по-английски. Цитаты в нём — изданные английские тексты, а не обратный перевод.
 * Слово владельца 28.12.2026: «В главной странице делаем английскую версию, а русскую уже переходить». Главная — английская,
 * русская живёт по адресу /ru: его можно послать. Кто выбрал русский, получит его и в следующий раз; язык браузера ничего не решает.
 * Прежний адрес английской страницы /en ведёт на главную.
 */
import { useSyncExternalStore } from "react";
import { DHAMA_NAME, DHAMA_PARTS, dhamaPage } from "./pages";

export type Lang = "ru" | "en";
const KEEP = "mds-lang", RU_AT = "/ru", OLD_EN = "/en";
let dict: Record<string, string> | null = null, lang: Lang = "ru", asked: Promise<void> | null = null;
const ears = new Set<() => void>();
const tell = () => ears.forEach((f) => f());
const kept = (): string | null => { try { return localStorage.getItem(KEEP); } catch { return null; } };
const here = () => (typeof location === "undefined" ? "/" : location.pathname.replace(/\/+$/, "") || "/");
/** Открытая страница презентации: "" — главная, иначе слаг из pages.ts. Главная ведёт к Дхаме коротким рассказом, семь частей и рассказ о Шриле
 *  Прабхупаде и ИСККОН целиком стоят на своих страницах (слово владельца 29.12.2026). */
export type Page = string;
let page: Page = "";
export const pageNow = (): Page => page;
export const usePage = (): Page => useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => page, () => "");
const load = () => (asked ??= import("./en.json").then((m) => { dict = m.default as Record<string, string>; tell(); }, () => { asked = null; lang = "ru"; tell(); }));

/** Язык по адресу; на главной — по прошлому выбору. Зовётся до первой отрисовки. */
export function readLang() {
  const at = here(), mine = dhamaPage(at), was = page; page = mine?.slug ?? "";
  const want: Lang = mine ? (mine.ru ? "ru" : "en") : at === OLD_EN || ((at === "/" || at === "/mahabhava") && kept() !== "ru") ? "en" : "ru";
  const home = want === "en" ? "/" : RU_AT; if ((at === "/" || at === OLD_EN) && at !== home) history.replaceState(history.state, "", home + location.search + location.hash);
  if (want === "en") void load();
  if (want !== lang || page !== was) { lang = want; if (page !== was) document.title = titleOf(page, lang); tell(); }
}
/** Перейти на другую страницу презентации, не перезагружая сайт. Место, с которого ушли, остаётся в истории: «назад» вернёт туда же. */
export function openPage(to: Page, hash = "", from?: unknown) {
  if (from !== undefined) history.replaceState({ ...(history.state as object | null), dhama: from }, "", window.location.href);
  history.pushState(null, "", homePath(to) + (hash ? "#" + hash : "")); page = to; document.title = titleOf(page, lang); tell();
}
export function setLang(to: Lang) {
  try { localStorage.setItem(KEEP, to); } catch { /* память браузера закрыта — язык живёт в адресе */ }
  const go = () => { lang = to; const at = here(); if (at === "/" || at === RU_AT || page) history.replaceState(history.state, "", homePath() + location.hash); document.title = titleOf(page, to); tell(); };
  if (to === "en" && !dict) void load().then(() => { if (dict) go(); }); else go();   // английские слова сначала приходят, потом страница меняется
}
const titleOf = (at: Page, l: Lang) => { const k = l === "en" ? 0 : 1, x = DHAMA_PARTS.find((y) => y.slug === at)?.title[k] ?? (at ? ["Śrīla Prabhupāda and ISKCON", "Шрила Прабхупада и ИСККОН"][k] : ""); return x ? `${x}. ${DHAMA_NAME}` : ["Mahābhāva Dhāma", "Mahābhāva Dhāma: Махабхава Дхама"][k]; };
let source = false;
export const english = () => lang === "en" && dict !== null && !source;
/** Страница собирается по-русски и только потом переводится: порядок частей держится на русских словах, и на английской странице история
 *  уезжала в другую часть (нашлось 28.12.2026). */
export function inRussian<T>(f: () => T): T { source = true; try { return f(); } finally { source = false; } }
/** Адрес страницы на языке читателя: открытой сейчас или названной. */
export const homePath = (to: Page = page) => (lang === "en" ? "" : RU_AT) + (to ? "/" + to : "") || "/";
/** ru · en · wait — английские слова ещё в пути. */
export const useLang = (): Lang | "wait" => useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => (lang === "en" && !dict ? "wait" : lang), () => "ru");

const MONTHS: Record<string, string> = { январ: "January", феврал: "February", март: "March", апрел: "April", ма: "May", июн: "June", июл: "July", август: "August", сентябр: "September", октябр: "October", ноябр: "November", декабр: "December" };
const day = (s: string) => { const m = s.match(/^(?:(\d{1,2}) )?([А-Яа-я]+?)(?:ь|я|а|й)?(?: ((?:19|20)\d\d))?$/); const w = m && MONTHS[m[2].toLowerCase()]; return w ? `${w}${m[1] ? ` ${m[1]}` : ""}${m[3] ? `${m[1] ? "," : ""} ${m[3]}` : ""}` : null; };
const RU = /[А-Яа-яЁё]/;
const flat = (s: string) => s.replace(/\u2060/g, "").replace(/\u00a0/g, " ").trim();
/** Словарь хранит строки в каноне имён, а база — как их записали: canon.ts даёт сюда своё правило. */
let canon: (s: string) => string = (s) => s;
export const setCanon = (f: (s: string) => string) => { canon = f; };
/** Строка на языке страницы. Чего в словаре нет, то остаётся как есть. */
export function t(s: string): string {
  if (!english() || !dict || !RU.test(s)) return s;
  const k = flat(s); return dict[k] ?? dict[flat(canon(k))] ?? day(k) ?? s;
}
const RAW = new Set(["src", "poster", "id", "t", "fx", "look", "img", "images", "link", "kind", "ar", "mark"]);
/** Тот же набор данных на языке страницы: переводятся только слова. */
export function tr<T>(v: T, key = ""): T {
  if (!english()) return v;
  if (typeof v === "string") return (RAW.has(key) ? v : t(v)) as T;
  if (Array.isArray(v)) return (RAW.has(key) ? v : v.map((x) => tr(x))) as T;
  if (v && typeof v === "object") {
    const it = v as Record<string, unknown>, lit = typeof it.key === "string" && typeof it.text === "string" ? dict?.[`${flat(it.text)}#`] : undefined;   // «цитата#» — её светлые слова, когда те же русские слова в другой цитате переведены иначе
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, RAW.has(k) ? x : k === "key" && lit ? lit : tr(x, k)])) as T;
  }
  return v;
}
