/** Shared reading layout for an individual song. Only the supplied edition is displayed. */
import type { Text } from "./works";

type Locale = "ru" | "en";
type Layer = "original" | "pronunciation" | "latin" | "translation";
type Line = { layer: Layer; lang: string; text: string };
const words = {
  ru: { settings: "Настройки чтения", original: "Подлинник", pronunciation: "Произношение", latin: "Латиница", translation: "Перевод", refrain: "Припев" },
  en: { settings: "Reading options", original: "Original text", pronunciation: "Pronunciation", latin: "Latin transliteration", translation: "Translation", refrain: "Refrain" },
};
const present = (s: unknown): s is string => typeof s === "string" && s.trim().length > 0;
const has = (a?: string[]) => a?.some(present) ?? false;
const strip = (s: string) => s.startsWith("## ") ? s.slice(3) : s;
const same = (a?: string[], b?: string[]) => !!a && !!b && a.length === b.length && a.every((s,i) => s === b[i]);

/** Arrays are aligned only when their lengths agree. Distinct, unmatched layers stay
 * in their own section, never associated with a guessed stanza. */
export function songReading(t: Text, l: Locale, local: string[] | undefined, format: (s: string, lang: string, layer: Layer) => string): { html: string; usedEnglish: boolean; usedOwn: boolean } | null {
  const original = has(t.bn) ? t.bn! : has(t.iast) ? t.iast! : has(t.own) ? t.own! : has(t.en) ? t.en! : undefined;
  if (!original) return null;
  const labels = words[l], owns = original === t.own, translationOnly = original === t.en;
  const originalLang = original === t.bn ? "bn" : original === t.iast ? "bn-Latn" : "en";
  const english = l === "en" && !has(local) && has(t.en) && !translationOnly ? t.en : undefined;
  const translation = owns && l === "ru" && has(t.ownRu) ? t.ownRu : has(local) ? local : english;
  const layers: { layer: Layer; lang: string; data: string[] }[] = [{ layer: translationOnly ? "translation" : "original", lang: originalLang, data: original }];
  const add = (layer: Layer, lang: string, data?: string[]) => { if (data && has(data)) layers.push({ layer, lang, data }); };
  if (!owns && !translationOnly && l === "ru" && has(t.cyr)) {
    add("pronunciation", "ru", t.cyr);
    if (original !== t.iast) add("latin", "bn-Latn", t.iast);
  } else if (!owns && !translationOnly && original !== t.iast) add("pronunciation", "bn-Latn", t.iast);
  if (!translationOnly && !same(translation, original)) add("translation", l, translation);
  const aligned = layers.filter(x => x.data.length === original.length), separate = layers.filter(x => x.data.length !== original.length);
  const printable = ({layer,lang,text}: Line) => `<p class="song-line" data-song-layer="${layer}" lang="${lang}">${format(strip(text),lang,layer)}</p>`;
  let number = 0;
  const rows = original.map((s,i) => {
    const lines = aligned.filter(x => present(x.data[i])).map(x => printable({layer:x.layer,lang:x.lang,text:x.data[i]})).join("");
    if (!lines) return "";
    if (s.startsWith("## ")) return `<div class="song-heading" role="heading" aria-level="2" data-song-row>${lines}</div>`;
    const supplied = t.num?.[i]; number = typeof supplied === "number" && Number.isSafeInteger(supplied) && supplied > 0 ? supplied : number + 1;
    const refrain = Array.isArray(t.refrain) && t.refrain.includes(i);
    return `<div class="song-stanza" data-song-row><span class="song-stanza-no">${number}</span><div class="song-lines">${refrain ? `<p class="song-refrain">${labels.refrain}</p>` : ""}${lines}</div></div>`;
  }).join("");
  const independent = separate.map(x => `<section class="song-unmatched" data-song-row><h2>${labels[x.layer]}</h2>${x.data.filter(present).map(text => printable({layer:x.layer,lang:x.lang,text})).join("")}</section>`).join("");
  const controls = layers.map(({layer}) => `<label><input type="checkbox" data-song-choice="${layer}" checked><span>${labels[layer]}</span></label>`).join("");
  // Without JavaScript every supplied layer remains visible. Preferences are applied by works.client.
  return { html: `<section class="song-reading" data-song-reading data-song-lang="${l}"><details class="orig song-settings" hidden><summary>${labels.settings}</summary><div class="song-choices">${controls}</div></details><div class="song-stanzas">${rows}${independent}</div></section>`, usedEnglish: translationOnly || same(original, t.en) || l === "en" && (translation === t.en || same(translation, t.en)), usedOwn: owns };
}
