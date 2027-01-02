/** Открытые труды двух ачарьев на полке: та же карточка, что у книг, обложка с подлинным названием. Ведёт на страницу труда. */
import shelf from "./shelf.json";
import { tie, LANG, baseOf } from "../../i18n";

interface Open { id: string; by: string; kind: string; title: Record<"en" | "ru", string>; own: string; year: string; n: number; lang: string[] }
export const OPEN = shelf as Open[];
export const workHref = (id: string): string => `${baseOf(LANG)}/works/${id}`;
const BANGLA = "\"Bangla Sangam MN\", \"Kohinoor Bangla\", \"Noto Serif Bengali\", \"Noto Sans Bengali\", \"Nirmala UI\", serif";
const TONGUE: Record<string, Record<"en" | "ru", string>> = { bn: { en: "in Bengali", ru: "на бенгали" }, sa: { en: "in Sanskrit", ru: "на санскрите" }, en: { en: "in English", ru: "на английском языке" }, "sa,bn": { en: "in Sanskrit and Bengali", ru: "на санскрите и бенгали" } };
const many = (n: number, e: [string, string], r: [string, string, string]) => `${n} ${LANG === "en" ? (n === 1 ? e[0] : e[1]) : n % 10 === 1 && n % 100 !== 11 ? r[0] : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? r[1] : r[2]}`;
const chips = (w: Open): string[] => [w.n ? (w.kind === "songs" ? many(w.n, ["bhajan", "bhajans"], ["бхаджан", "бхаджана", "бхаджанов"]) : many(w.n, ["chapter", "chapters"], ["глава", "главы", "глав"])) : "", w.year, TONGUE[w.lang.join(",")]![LANG]].filter(Boolean);

export function WorkCard({ w }: { w: Open }) {
  const bangla = /[\u0980-\u09ff]/.test(w.own);
  return (
    <article className="wk-card">
      {(bangla || LANG !== "en") && <div lang={bangla ? "bn" : "en"} aria-hidden className="wk-own" style={bangla ? { fontFamily: BANGLA } : undefined}>{w.own}</div>}
      <a href={workHref(w.id)} aria-label={w.title[LANG]} style={{ position: "absolute", inset: 0, zIndex: 10 }} />
      <h3>{tie(w.title[LANG])}</h3>
      <div className="wk-chips">{chips(w).map((c) => <span key={c}>{c}</span>)}</div>
    </article>
  );
}
