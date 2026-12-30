/** dāsa — так на всей странице, и это слово ведёт в его канал (слово владельца 28.12.2026). */
import type { ReactNode } from "react";
import { thought, typo } from "./canon";

export const CHANNEL = "https://t.me/anudasa";
/** Текст, в котором каждое «dāsa» — ссылка на канал. */
export function say(text: string): ReactNode {
  // в английских именах есть своё «dāsa» (Raghunātha dāsa Gosvāmī): ссылка — только там, где слово стоит само
  const parts: string[] = [""]; let from = 0;
  for (const m of text.matchAll(/dāsa/g)) { const at = m.index ?? 0, before = text.slice(0, at), after = text.slice(at + 4); if (/[A-Za-zÀ-ỹ]$/.test(before) || /[A-ZĀĪŚṚṬ][A-Za-zÀ-ỹ]*[ \u00a0]$/.test(before) || /^[ \u00a0][A-ZĀĪŚṬ]/.test(after)) continue; parts[parts.length - 1] += text.slice(from, at); parts.push(""); from = at + 4; }
  parts[parts.length - 1] += text.slice(from); if (parts.length === 1) return text;
  return parts.map((x, i) => <span key={i}>{i > 0 && <a className="mds-dasa" href={CHANNEL} target="_blank" rel="noopener noreferrer" lang="sa-Latn">dāsa</a>}{x}</span>);
}
/** Своё слово по ролям: короткая мысль заголовком, продолжение спокойным текстом под ней. Стили в roles.css. */
const loose = (x: string) => x.replace(/([\p{L}\p{M}]{7,})\u00a0(?=[\p{L}\p{M}]{7,})/gu, "$1 ");   // в узкой карточке крупные строки: «Гауранге Махапрабху» одной строкой не помещается
export function mind(text: string, narrow = false): ReactNode {
  const [head, rest] = thought(text);
  return <>{head && <span className="mds-head">{say(narrow ? loose(typo(head)) : typo(head))}</span>}{rest && <span className="mds-rest">{say(typo(rest))}</span>}</>;
}
