/** dāsa — так на всей странице, и это слово ведёт в его канал (слово владельца 28.12.2026). */
import type { ReactNode } from "react";

export const CHANNEL = "https://t.me/anudasa";
/** Текст, в котором каждое «dāsa» — ссылка на канал. */
export function say(text: string): ReactNode {
  const parts = text.split("dāsa"); if (parts.length === 1) return text;
  return parts.map((x, i) => <span key={i}>{i > 0 && <a className="mds-dasa" href={CHANNEL} target="_blank" rel="noopener noreferrer" lang="sa-Latn">dāsa</a>}{x}</span>);
}
