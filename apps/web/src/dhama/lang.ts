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
import { pushUrl, replaceUrl, rememberNavState } from "../nav";
import { dhamaPage, pageTitle } from "./pages";
import { ALL_LANGS, at as addressOf, indic, isOpen, langAt, rtl, say, tongueOf, tonguesOf, type AnyLang } from "./langs";

/** Язык презентации: любой из открытых на сайте. */
export type Lang = AnyLang;
const KEEP = "mds-lang", OLD_EN = "/en";
/** Слова презентации на языке: русская строка → её перевод. Каждый словарь приходит только своему читателю. */
const DICTS: Record<Exclude<Lang, "ru">, () => Promise<{ default: unknown }>> = { en: () => import("./en.json"), hi: () => import("./hi.json"), bn: () => import("./bn.json"),
  es: () => import("./tongues/es.json"), "pt-br": () => import("./tongues/pt-br.json"), fr: () => import("./tongues/fr.json"), "zh-hans": () => import("./tongues/zh-hans.json"), "zh-hant": () => import("./tongues/zh-hant.json"), ja: () => import("./tongues/ja.json"), vi: () => import("./tongues/vi.json"), ko: () => import("./tongues/ko.json"), id: () => import("./tongues/id.json"), ar: () => import("./tongues/ar.json") };
let dict: Record<string, string> | null = null, lang: Lang = "ru", asked: { l: Lang; done: Promise<void> } | null = null;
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
const load = (l: Lang): Promise<void> => {
  if (l === "ru") return Promise.resolve(); if (asked?.l === l) return asked.done;
  const done: Promise<void> = DICTS[l]().then((m) => { if (asked?.done === done) { dict = m.default as Record<string, string>; tell(); } }, () => { if (asked?.done === done) { asked = null; lang = "ru"; tell(); } });
  asked = { l, done }; return done;
};

/** Язык по адресу; на главной — по прошлому выбору. Зовётся до первой отрисовки. */
export function readLang() {
  const at = here(), mine = dhamaPage(at), was = page; page = mine?.slug ?? "";
  const [own, rest] = langAt(at), mark = kept(), chosen = (mark && ALL_LANGS.includes(mark as Lang) && isOpen(mark as Lang, "") ? mark : "en") as Lang;
  const want: Lang = mine ? mine.lang : at === OLD_EN ? "en" : at === "/" || at === "/mahabhava" ? chosen : own !== "en" && !rest && isOpen(own, "") ? own : "ru";
  const home = addressOf(want); if ((at === "/" || at === OLD_EN) && at !== home) replaceUrl(home + location.search + location.hash, true);
  if (want !== lang) dict = null;
  void load(want);
  if (want !== lang || page !== was) { lang = want; if (page !== was) document.title = titleOf(page, lang); tell(); }
}
/** Перейти на другую страницу презентации, не перезагружая сайт. Место, с которого ушли, остаётся в истории: «назад» вернёт туда же. */
export function openPage(to: Page, hash = "", from?: unknown) {
  if (from !== undefined) rememberNavState({ dhama: from });
  pushUrl(homePath(to) + (hash ? "#" + hash : "")); page = to; const [there] = homeRouteArgs(to);
  if (there !== lang) { lang = there; dict = null; void load(there); }   // этой страницы на языке читателя ещё нет: открывается английская, вместе с английскими словами
  document.title = titleOf(page, lang); tell();
}
export function setLang(to: Lang) {
  try { localStorage.setItem(KEEP, to); } catch { /* память браузера закрыта — язык живёт в адресе */ }
  const go = () => { lang = to; if (page || !langAt(here())[1]) replaceUrl(homePath() + location.search + location.hash, true); document.title = titleOf(page, to); tell(); };
  if (to === "ru") { asked = null; dict = null; go(); return; }   // слова нового языка сначала приходят, потом страница меняется
  const was = dict; dict = null; void DICTS[to]().then((m) => { dict = m.default as Record<string, string>; asked = { l: to, done: Promise.resolve() }; go(); }, () => { dict = was; });
}
const titleOf = (at: Page, l: Lang) => pageTitle(l, at);
let source = false;
/** Страница показывается не по-русски: слова берутся из словаря, а то, что код складывает сам, пишется по-английски и проходит через phrase(). */
export const english = () => lang !== "ru" && dict !== null && !source;
/** Язык слов на странице прямо сейчас. */
export const tongue = (): Lang => (english() ? lang : "ru");
/** Индийское письмо: свой набор строки. */
export const inIndic = () => english() && indic(lang);
/** Слово, которое складывает сам код: английское и русское; на хинди и бенгали — из словаря меню. {0}, {1} — места чисел и имён. */
export const phrase = (en: string, ru: string, ...xs: (string | number)[]): string => say(tongue(), [en, ru]).replace(/\{(\d)\}/g, (_, k: string) => String(xs[Number(k)] ?? ""));
/** Код языка для дат и чисел. */
export const locale = () => ({ en: "en-US", ru: "ru-RU", hi: "hi-IN-u-nu-latn", bn: "bn-IN-u-nu-latn", es: "es-419", "pt-br": "pt-BR", fr: "fr-FR", "zh-hans": "zh-Hans-CN", "zh-hant": "zh-Hant-TW", ja: "ja-JP", vi: "vi-VN", ko: "ko-KR", id: "id-ID", ar: "ar-u-nu-latn-ca-gregory" })[tongue()];
/** Страница собирается по-русски и только потом переводится: порядок частей держится на русских словах, и на английской странице история
 *  уезжала в другую часть (нашлось 28.12.2026). */
export function inRussian<T>(f: () => T): T { source = true; try { return f(); } finally { source = false; } }
/** Адрес страницы на языке читателя: открытой сейчас или названной. */
export const homeRouteArgs = (to: Page = page): [Lang, Page] => [isOpen(lang, to) ? lang : "en", to];
export const homePath = (to: Page = page) => addressOf(...homeRouteArgs(to));
/** Языки открытой страницы. */
export const tonguesNow = () => tonguesOf(page);
/** Направление письма открытой страницы. */
export const dirOf = (l: Lang | "wait"): "rtl" | "ltr" => (l !== "wait" && rtl(l) ? "rtl" : "ltr");
/** Язык для атрибута lang. */
export const tagOf = (l: Lang): string => tongueOf(l).tag;
/** Язык страницы; wait — слова этого языка ещё в пути. */
export const useLang = (): Lang | "wait" => useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => (lang !== "ru" && !dict ? "wait" : lang), () => "ru");

const MONTHS: Record<string, string> = { январ: "January", феврал: "February", март: "March", апрел: "April", ма: "May", июн: "June", июл: "July", август: "August", сентябр: "September", октябр: "October", ноябр: "November", декабр: "December" };
const day = (s: string) => { if (lang !== "en") return dayIn(s); const m = s.match(/^(?:(\d{1,2}) )?([А-Яа-я]+?)(?:ь|я|а|й)?(?: ((?:19|20)\d\d))?$/); const w = m && MONTHS[m[2].toLowerCase()]; return w ? `${w}${m[1] ? ` ${m[1]}` : ""}${m[3] ? `${m[1] ? "," : ""} ${m[3]}` : ""}` : null; };
/** Как на языке пишется дата: день с месяцем и годом, месяц с годом, день с месяцем, один месяц. */
const DATES: Partial<Record<Lang, readonly [string, string, string, string]>> = { es: ["D de M de Y", "M de Y", "D de M", "M"], "pt-br": ["D de M de Y", "M de Y", "D de M", "M"], fr: ["D M Y", "M Y", "D M", "M"], id: ["D M Y", "M Y", "D M", "M"], vi: ["ngày D M năm Y", "M năm Y", "ngày D M", "M"],
  "zh-hans": ["Y年MD日", "Y年M", "MD日", "M"], "zh-hant": ["Y年MD日", "Y年M", "MD日", "M"], ja: ["Y年MD日", "Y年M", "MD日", "M"], ko: ["Y년 M D일", "Y년 M", "M D일", "M"], ar: ["D M Y", "M Y", "D M", "M"] };
/** Дата на хинди и бенгали: «28 марта 2025» → «28 मार्च 2025». Месяц по-русски узнаётся по английскому имени. */
const dayIn = (s: string) => { const m = s.match(/^(?:(\d{1,2}) )?([А-Яа-я]+?)(?:ь|я|а|й)?(?: ((?:19|20)\d\d))?$/), en = m && MONTHS[m[2].toLowerCase()]; if (!m || !en) return null; const w = say(lang, [en, en]), [, d, , y] = m;
  if (lang in DATES) { const f = DATES[lang]!, x = f[d ? (y ? 0 : 2) : y ? 1 : 3].replace("D", d ?? "").replace("M", w).replace("Y", y ?? ""); return d ? x : x[0].toLocaleUpperCase() + x.slice(1); }
  return [d, w, y].filter(Boolean).join(" "); };
const RU = /[А-Яа-яЁё]/;
const flat = (s: string) => s.replace(/\u2060/g, "").replace(/\u00a0/g, " ").trim();
/** Словарь хранит строки в каноне имён, а база — как их записали: canon.ts даёт сюда своё правило. */
let canon: (s: string) => string = (s) => s;
export const setCanon = (f: (s: string) => string) => { canon = f; };
/** Строка на языке страницы. Чего в словаре нет, то остаётся как есть. */
export function t(s: string): string {
  if (!english() || !dict) return s; if (!RU.test(s)) return lang !== "en" ? dict[flat(s)] ?? s : s;   // имена латиницей на хинди и бенгали пишутся своими буквами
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
