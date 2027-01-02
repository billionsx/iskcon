import { BASE, LANG, LIB, SHELF, baseOf, offBase } from "../i18n";
import { parseBookPath, verseSeg } from "../bookPath";
import { ready } from "./shell";
const KEY = "mdb:iol:chapter-language:v1";
type Handoff = { shelf: string; lang: string; work: string; path: string; rev: string; ref: string; at: number };

/** Only an explicit same-chapter language link carries one visible confirmed row. */
export function rememberChapterLanguage(e: MouseEvent): false {
  if (!LIB || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return false;
  const a = (e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[hreflang]") : null);
  const to = LANG === "en" ? "ru" : "en";
  if (!a || a.hreflang !== to || (a.target && a.target !== "_self")) return false;
  try {
    sessionStorage.removeItem(KEY);
    const path = location.pathname, target = parseBookPath(path), url = new URL(a.href);
    if (!target?.target.chapter || target.target.verse || url.origin !== location.origin ||
        url.pathname !== baseOf(to) + offBase(path) || url.hash || url.search) return false;
    const edition = ready(target.work, to);
    if (!edition || (edition.in && edition.in !== to)) return false;
    const main = document.querySelector("main.lib-main [data-reader-layer=chapter]");
    const box = main?.querySelector<HTMLElement>(".rd-chapter [data-verse-chapter]");
    const chapter = target.target.div ? [target.work,target.target.div,target.target.chapter].join(".") : target.target.chapter;
    if (!box || box.dataset.verseChapter !== chapter || !box.clientHeight || !box.clientWidth) return false;
    const rect = box.getBoundingClientRect(), at = rect.top + 24;
    const row = Array.from(box.querySelectorAll<HTMLElement>("[data-vref]")).find(r => {
      const b = r.getBoundingClientRect();
      return b.height > 0 && b.top <= at && b.bottom > at;
    });
    const ref = row?.dataset.vref;
    if (!ref || !verseSeg(ref)) return false;
    const record: Handoff = { shelf: SHELF, lang: to, work: target.work, path: url.pathname, rev: edition.rev, ref, at: Date.now() };
    sessionStorage.setItem(KEY, JSON.stringify(record));
  } catch { /* unavailable storage: the link remains native */ }
  return false;
}

/** One-shot, exact target; no old-language offsets, no profile or text. */
export function takeChapterLanguage(work: string, href: string): string | null {
  if (!LIB || !href.startsWith(BASE + "/") || location.pathname !== href) return null;
  try {
    const raw = sessionStorage.getItem(KEY); if (!raw) return null;
    sessionStorage.removeItem(KEY);
    const r = JSON.parse(raw) as Handoff, edition = ready(work);
    return r && r.shelf === SHELF && r.lang === LANG && r.work === work && r.path === href &&
      edition && (!edition.in || edition.in === LANG) && r.rev === edition.rev &&
      Number.isFinite(r.at) && Date.now() >= r.at && Date.now() - r.at < 60_000 &&
      typeof r.ref === "string" && r.ref.length <= 200 ? r.ref : null;
  } catch { return null; }
}
