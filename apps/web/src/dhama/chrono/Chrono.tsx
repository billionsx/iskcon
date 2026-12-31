/** Хронология Парампары под океаном на странице «Парампара»: тот же график, что на отдельной странице (build.ts), словами языка страницы. */
import { useEffect, useMemo, useRef, useState } from "react";
import { at, type Lang } from "../langs";
import { t, useLang } from "../lang";
import { CHRONO } from "../pages";
import { typo } from "../canon";
import { chart, type Words } from "./view";
import { wireChrono } from "./client.js";
import "./chrono.css";

const WORDS: Record<Lang, () => Promise<{ default: Words }>> = { en: () => import("./words/en.json"), ru: () => import("./words/ru.json"), hi: () => import("./words/hi.json"), bn: () => import("./words/bn.json") };

export function Chrono() {
  const lang = useLang(), box = useRef<HTMLElement>(null), [w, setW] = useState<{ l: Lang; w: Words; en: Words } | null>(null);
  useEffect(() => { if (lang === "wait") return; let on = true; void Promise.all([WORDS[lang](), WORDS.en()]).then(([a, b]) => { if (on) setW({ l: lang, w: a.default, en: b.default }); }, () => { /* связь оборвалась: остальная страница читается */ }); return () => { on = false; }; }, [lang]);
  const html = useMemo(() => (w ? { __html: chart(w, { tag: "h2", full: at(w.l, CHRONO) }) } : null), [w]);
  useEffect(() => { const el = box.current; if (el && html) return wireChrono(el, el.closest<HTMLElement>(".mds")); }, [html]);
  return html ? <section ref={box} className="chr" data-ch={typo(t("Хронология Парампары"))} dangerouslySetInnerHTML={html} /> : <section className="chr chr-wait" data-ch={typo(t("Хронология Парампары"))} />;
}
