/** Поиск по текстам всех открытых книг: слово → книги → места с отрывком. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BOOKS, bookFullTitle } from "../books";
import { bookPath } from "../bookPath";
import { tx, txPlural, LANG } from "../i18n";
import { plural } from "../ui/primitives";
import { HubEmpty, HubHeader } from "../ui/HubHeader";
import { LibraryHubSearch } from "./LibrarySearchField";
import { shelf } from "./shell";
import { beginExactPhrase, beginSearch, marks, open, phraseAvailable, quoted, words, type Found, type Hit, type SearchCursor } from "./search";
import { useSearchReturn } from "./searchReturn";
import { parseBgReference, resolveLibraryBgReference, type ReferenceResult } from "./referenceSearch";

const KEEP = "mdb:search";
const places = (n: number) => `${n} ${LANG === "en" ? txPlural(n, "место") : plural(n, "место", "места", "мест")}`;

type OpenHit = (p: string, block: number | null, hit: Hit) => void;
function Place({ hit, q, phrase, onOpen }: { hit: Hit; q: string[]; phrase: boolean; onOpen: OpenHit }) {
  const [f, setF] = useState<Found | null>(null);
  const [settled, setSettled] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const key = String(phrase) + ":" + q.join(" ");
  useEffect(() => { const ac = new AbortController(); setF(null); setSettled(false); open(hit, q, ac.signal, phrase, attempt > 0).then((x) => { if (!ac.signal.aborted) setF(x); }).catch(() => undefined).finally(() => { if (!ac.signal.aborted) setSettled(true); }); return () => ac.abort(); }, [hit.unit, key, attempt]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button type="button" className="lib-hit" data-search-work={hit.work} data-search-unit={hit.unit} data-search-settled={settled} aria-busy={!settled} onClick={() => { if (f) onOpen([bookPath(hit.work), ...f.path].join("/"), f.block, hit); else if (settled) setAttempt(n => n + 1); }}>
      <b>{f?.label ?? (settled ? tx("Не удалось загрузить отрывок.") : "\u00a0")}</b>
      <span>{f ? marks(f.text, q, phrase).map((m, i) => (m.on ? <mark key={i}>{m.t}</mark> : m.t)) : settled ? tx("Повторить загрузку отрывка") : "\u00a0"}</span>
    </button>
  );
}

function Book({ work, hits, complete, q, phrase, n, more, onOpen }: { work: string; hits: Hit[]; complete: boolean; q: string[]; phrase: boolean; n: number; more: () => void; onOpen: OpenHit }) {
  return (
    <section className="lib-hits">
      <h2>{bookFullTitle(BOOKS[work])}<small>{complete ? "" : "≥ "}{places(hits.length)}</small></h2>
      <div className="lib-card">
        {hits.slice(0, n).map((h) => <Place key={h.unit} hit={h} q={q} phrase={phrase} onOpen={onOpen} />)}
        {hits.length > n && <button type="button" className="lib-hit lib-hit-more" onClick={more}>{tx("Показать ещё")}</button>}
      </div>
    </section>
  );
}

type BookResult = { work: string; hits: Hit[]; complete: boolean };
type Results = { q: string[]; books: BookResult[]; busy: boolean; failed: boolean; reference?: ReferenceResult; phrase?: boolean; coverage?: { eligible: number; total: number } };
type Task = { work: string; cursor?: SearchCursor; result: BookResult; failed: boolean };

export default function LibSearch({ onOpen }: { onOpen: (p: string, block: number | null) => void }) {
  const memory = useSearchReturn();
  const [q, setQ] = useState(() => { if (memory.query !== undefined) return memory.query; try { return sessionStorage.getItem(KEEP) ?? ""; } catch { return ""; } });
  const [got, setGot] = useState<Results | null>(null);
  const controller = useRef<AbortController | null>(null);
  const retry = useRef<(() => void) | null>(null);
  const results = memory.root;
  const anchor = useRef<{ el: HTMLElement; top: number; scroll: HTMLElement; y: number } | null>(null);
  const live = useRef<HTMLParagraphElement | null>(null);
  useLayoutEffect(() => {
    const a = anchor.current; anchor.current = null;
    if (a && a.el.isConnected && Math.abs(a.scroll.scrollTop - a.y) < 2) a.scroll.scrollTop += a.el.getBoundingClientRect().top - a.top;
  }, [got]);
  const change = (value: string) => {
    if (value !== q) { memory.clear(); controller.current?.abort(); setGot(null); setQ(value); }
  };
  const openHit: OpenHit = (p, block, hit) => { memory.remember(q, hit); onOpen(p, block); };
  useEffect(() => {
    try { sessionStorage.setItem(KEEP, q); } catch { /* нет хранилища */ }
    const mode = quoted(q), phrase = mode.kind === "phrase";
    const ws = mode.kind === "phrase" ? mode.terms : words(q), ac = new AbortController();
    controller.current = ac;
    retry.current = null;
    if (mode.kind === "waiting") { setGot(null); return () => ac.abort(); }
    const citation = phrase ? null : parseBgReference(q);
    if (citation) {
      let running = false;
      const run = async () => {
        if (running || ac.signal.aborted) return;
        running = true;
        setGot({ q: ws, books: [], busy: true, failed: false });
        try {
          const reference = await resolveLibraryBgReference(citation, ac.signal);
          if (!ac.signal.aborted) setGot({ q: ws, books: [], busy: false, failed: false, reference });
        } catch {
          if (!ac.signal.aborted) setGot({ q: ws, books: [], busy: false, failed: true });
        } finally { running = false; }
      };
      retry.current = () => { live.current?.focus({ preventScroll: true }); void run(); };
      setGot({ q: ws, books: [], busy: true, failed: false });
      const timer = window.setTimeout(() => void run(), 260);
      return () => { ac.abort(); window.clearTimeout(timer); };
    }
    if (!ws.length) { setGot(null); return () => ac.abort(); }
    const works = shelf().flatMap(g => g.works);
    const eligible = phrase ? works.filter(phraseAvailable) : works;
    const coverage = phrase ? { eligible: eligible.length, total: works.length } : undefined;
    if (phrase && !eligible.length) { setGot({ q: ws, books: [], busy: false, failed: false, phrase, coverage }); return () => ac.abort(); }
    const tasks: Task[] = eligible.map(work => ({ work, result: { work, hits: [], complete: false }, failed: false }));
    const shown: string[] = [];
    const publish = (busy: boolean) => {
      if (!ac.signal.aborted) {
        const scroll = results.current?.closest<HTMLElement>(".lib-main");
        const el = scroll && [...(results.current?.querySelectorAll<HTMLElement>("[data-search-unit]") ?? [])].find(e => e.getBoundingClientRect().bottom > scroll.getBoundingClientRect().top);
        if (scroll && el && !anchor.current) anchor.current = { el, top: el.getBoundingClientRect().top, scroll, y: scroll.scrollTop };
        setGot({ q: ws, books: shown.map(w => tasks.find(t => t.work === w)!.result), busy, failed: tasks.some(t => t.failed), phrase, coverage });
      }
    };
    let running = false;
    const run = async () => {
      if (running || ac.signal.aborted) return;
      running = true;
      try {
        for (const t of tasks) t.failed = false;
        publish(true);
        while (!ac.signal.aborted && tasks.some(t => !t.result.complete && !t.failed)) {
          await Promise.all(tasks.filter(t => !t.result.complete && !t.failed).map(async t => {
            try {
              t.cursor ??= await (phrase ? beginExactPhrase : beginSearch)(t.work, ws, ac.signal);
              const batch = await t.cursor.next();
              // Уже видимые места остаются на своих позициях; новые идут после них.
              const map = new Map(batch.hits.map(h => [h.unit, h]));
              const known = new Set(t.result.hits.map(h => h.unit));
              const hits = [...t.result.hits.map(h => map.get(h.unit) ?? h), ...batch.hits.filter(h => !known.has(h.unit))];
              t.result = { work: t.work, hits, complete: batch.complete };
              if (hits.length && !shown.includes(t.work)) shown.push(t.work);
            } catch { if (!ac.signal.aborted) t.failed = true; }
          }));
          publish(tasks.some(t => !t.result.complete && !t.failed));
        }
      } finally { running = false; publish(false); }
    };
    retry.current = () => { live.current?.focus({ preventScroll: true }); void run(); };
    setGot({ q: ws, books: [], busy: true, failed: false, phrase, coverage });
    const timer = window.setTimeout(() => void run(), 260);
    return () => { ac.abort(); window.clearTimeout(timer); };
  }, [q]);
  const composingPhrase = quoted(q).kind === "waiting";
  return (
    <div className="lib-shelf">
      <HubHeader eyebrow={tx("Библиотека")} title={tx("Поиск")} />
      <LibraryHubSearch value={q} onChange={change} placeholder={tx("Слово или стих в книгах")} ariaLabel={tx("Поиск по текстам книг")} />
        {!got && !composingPhrase && <section className="lib-hits">
          <h2>{tx("Примеры запросов")}</h2>
          <div className="lib-card">
            {[tx("Святое имя"), tx("Преданное служение"), tx("Духовный учитель")].map(term =>
              <button key={term} type="button" className="lib-hit lib-suggestion" onClick={e => {
                e.currentTarget.closest(".lib-shelf")?.querySelector("input")?.focus({ preventScroll: true });
                change(term);
              }}>{term}</button>)}
          </div>
        </section>}
        {!got && composingPhrase && <p role="status" className="lib-none">{tx("Введите одну фразу целиком в кавычках.")}</p>}
        {!got && !composingPhrase && q.trim() && <p className="lib-none">{tx("Введите хотя бы два символа в одном слове.")}</p>}

      {got?.coverage && (!got.coverage.eligible || got.coverage.eligible < got.coverage.total) && <p className="lib-none" role="status">{tx(got.coverage.eligible ? "Точный поиск подготовлен не для всех книг этой полки." : "Точный поиск пока не подготовлен для этой полки.")}</p>}
      {got && (!!got.coverage?.eligible || !got.phrase) && <p ref={live} tabIndex={-1} role="status" className="lib-none">{got?.busy ? tx("Поиск продолжается…") : got?.failed ? tx("Не все результаты загружены.") : got ? tx("Поиск завершён") : ""}</p>}
      {got?.failed && !got.busy && <button type="button" className="lib-hit lib-hit-more" onClick={() => retry.current?.()}>{tx("Повторить поиск")}</button>}
      {got && !got.busy && !got.failed && !got.books.length && got.reference?.kind !== "found" && (!got.phrase || !!got.coverage?.eligible) && (got.reference?.kind === "unavailable" ? <p className="lib-none">{tx("Текст на этой полке или на выбранном языке недоступен.")}</p> : got.phrase && got.coverage && got.coverage.eligible < got.coverage.total ? <p className="lib-none">{tx("В подготовленных книгах точных совпадений нет.")}</p> : <HubEmpty query={q.trim()} />)}
      <div ref={results}>{got?.reference?.kind === "found" && (() => {
        const match = got.reference;
        return <section className="lib-hits">
          <h2>{bookFullTitle(BOOKS[match.hit.work])}<small>{places(1)}</small></h2>
          <div className="lib-card"><button type="button" className="lib-hit" data-search-work={match.hit.work} data-search-unit={match.hit.unit} data-search-settled="true" onClick={() => openHit(match.href, null, match.hit)}>
            <b>{match.label}</b><span>{match.text}</span>
          </button></div>
        </section>;
      })()}{got?.books.map(b => <Book key={b.work + String(got.phrase) + got.q.join(" ")} work={b.work} hits={b.hits} complete={b.complete} q={got.q} phrase={!!got.phrase} n={memory.count(b.work)} more={() => memory.more(b.work)} onOpen={openHit} />)}</div>
    </div>
  );
}
