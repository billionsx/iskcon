/** Открытые труды двух ачарьев на полке: та же карточка, что у книг, обложка с подлинным названием. Ведёт на страницу труда. */
import shelf from "./shelf.json";
import { tie, LANG, baseOf } from "../../i18n";

interface Open { id: string; by: string; kind: string; title: Record<"en" | "ru", string>; own: string; year: string; n: number; lang: string[] }
export const OPEN = shelf as Open[];
export const workHref = (id: string): string => `${baseOf(LANG)}/works/${id}`;
/** Цвет переплёта говорит о роде труда: песни, поэмы, книги, толкования. */
const CLOTH: Record<string, string> = { songs: "#9a6b24", poem: "#6f2b30", book: "#2f5444", commentary: "#34457a" };
const BANGLA = "\"Bangla Sangam MN\", \"Kohinoor Bangla\", \"Noto Serif Bengali\", \"Noto Sans Bengali\", \"Nirmala UI\", serif";
const TONGUE: Record<string, Record<"en" | "ru", string>> = { bn: { en: "in Bengali", ru: "на бенгали" }, sa: { en: "in Sanskrit", ru: "на санскрите" }, en: { en: "in English", ru: "на английском языке" }, "sa,bn": { en: "in Sanskrit and Bengali", ru: "на санскрите и бенгали" } };
const many = (n: number, e: [string, string], r: [string, string, string]) => `${n} ${LANG === "en" ? (n === 1 ? e[0] : e[1]) : n % 10 === 1 && n % 100 !== 11 ? r[0] : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? r[1] : r[2]}`;
const chips = (w: Open): string[] => [w.n ? (w.kind === "songs" ? many(w.n, ["bhajan", "bhajans"], ["бхаджан", "бхаджана", "бхаджанов"]) : many(w.n, ["chapter", "chapters"], ["глава", "главы", "глав"])) : "", w.year, TONGUE[w.lang.join(",")]![LANG]].filter(Boolean);

export function WorkCard({ w }: { w: Open }) {
  const bangla = /[\u0980-\u09ff]/.test(w.own);
  return (
    <article style={{ position: "relative", width: "100%", aspectRatio: "4 / 5", overflow: "hidden", borderRadius: 20, border: "0.5px solid var(--color-hairline, rgba(0,0,0,.08))", background: `radial-gradient(130% 90% at 30% 0%, rgba(255,255,255,.16), transparent 60%), ${CLOTH[w.kind]}`, boxShadow: "var(--shadow-card, 0 8px 30px rgba(0,0,0,.12))", display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div aria-hidden style={{ position: "absolute", insetInline: 0, bottom: 0, height: "70%", background: "linear-gradient(to top, rgba(0,0,0,.92) 0%, rgba(0,0,0,.6) 42%, rgba(0,0,0,0) 100%)" }} />
      {(bangla || LANG !== "en") && <div lang={bangla ? "bn" : "en"} aria-hidden style={{ position: "absolute", insetInline: 20, top: 28, fontFamily: bangla ? BANGLA : "var(--font-text)", fontSize: "var(--text-title1)", lineHeight: 1.3, fontWeight: 600, color: "rgba(255,255,255,.88)", textWrap: "balance", overflowWrap: "break-word" }}>{bangla ? <span style={{ display: "block", fontSize: "1.18em", lineHeight: 1.3 }}>{w.own}</span> : w.own}</div>}
      <a href={workHref(w.id)} aria-label={w.title[LANG]} style={{ position: "absolute", inset: 0, zIndex: 10 }} />
      <div style={{ position: "relative", padding: 20, fontFamily: "var(--font-text)" }}>
        <h3 style={{ margin: 0, fontSize: /\S{17,}/.test(w.title[LANG]) ? "var(--text-title2)" : "var(--text-display)", lineHeight: 1.1, fontWeight: 800, letterSpacing: "-0.03em", color: "#fff", textWrap: "balance" }}>{tie(w.title[LANG])}</h3>
        <div style={{ marginTop: 20, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
          {chips(w).map((c) => <span key={c} style={{ display: "inline-flex", alignItems: "center", borderRadius: 999, background: "rgba(255,255,255,.16)", height: 26, padding: "0 12px", fontSize: "var(--text-footnote)", lineHeight: 1, fontWeight: 500, letterSpacing: "-0.01em", color: "#fff" }}>{c}</span>)}
        </div>
      </div>
    </article>
  );
}
