/** Упоминание автора открывает его страницу на языке читателя. */
import { at as address } from "./langs";
import { tongue } from "./lang";
import type { ReactNode } from "react";
import { thought, typo } from "./canon";

/** Текст, в котором каждое «dāsa» — ссылка на автора. */
export function say(text: string): ReactNode {
  // в английских именах есть своё «dāsa» (Raghunātha dāsa Gosvāmī): ссылка — только там, где слово стоит само
  const parts: string[] = [""]; let from = 0;
  for (const m of text.matchAll(/dāsa/g)) {
    const at = m.index ?? 0, before = text.slice(0, at), after = text.slice(at + 4);
    const word = before.match(/([\p{L}\p{M}]+)[\s\u00a0]+$/u)?.[1];
    const name = word && /^\p{Script=Latin}/u.test(word) && /^\p{Lu}/u.test(word) && !/^(As|But|Somehow|When|For|Then|If|With|To|And|How|Why|So|From|After|Before|Yet|Once)$/.test(word);
    const other = !["en", "ru", "hi", "bn"].includes(tongue());   // на остальных языках имя узнаётся по диакритике или по списку: «Cuando dāsa conoció» не имя
    if (/[\p{Script=Latin}\p{M}]$/u.test(before) || /^[\p{Script=Latin}\p{M}]/u.test(after) || (name && (!other || /[āīūṛṣṇṅñṭḍśḥṁ]/.test(word) || /^(Narottama|Mukunda|Locana|Ananta|Vinoda)$/.test(word))) || /^\s+(Bābājī|Gosvāmī|Ṭhākura|Kavirāja|Prabhu|Mahārāja)/u.test(after)) continue;
    parts[parts.length - 1] += text.slice(from, at); parts.push(""); from = at + 4;
  }
  parts[parts.length - 1] += text.slice(from); if (parts.length === 1) return text;
  return parts.map((x, i) => <span key={i}>{i > 0 && <a className="mds-dasa" href={address(tongue(), "dasa")} lang="sa-Latn">dāsa</a>}{x}</span>);
}
/** Своё слово по ролям: короткая мысль заголовком, продолжение спокойным текстом под ней. Стили в roles.css. */
const loose = (x: string) => x.replace(/([\p{L}\p{M}]{7,})\u00a0(?=[\p{L}\p{M}]{7,})/gu, "$1 ");   // в узкой карточке крупные строки: «Гауранге Махапрабху» одной строкой не помещается
export function mind(text: string, narrow = false): ReactNode {
  const [head, rest] = thought(text);
  return <>{head && <span className="mds-head">{say(narrow ? loose(typo(head)) : typo(head))}</span>}{rest && <span className="mds-rest">{say(typo(rest))}</span>}</>;
}
