/** Поиск по текстам всех открытых книг: слово → книги → места с отрывком. */
import { useEffect, useRef, useState } from "react";
import { BOOKS, bookFullTitle } from "../books";
import { bookPath } from "../bookPath";
import { tx, txPlural, LANG } from "../i18n";
import { plural } from "../ui/primitives";
import { HubEmpty, HubHeader, HubSearch } from "../ui/HubHeader";
import { shelf } from "./shell";
import { find, marks, open, words, type Found, type Hit } from "./search";

const STEP = 5;
const KEEP = "mdb:search";
const places = (n: number) => `${n} ${LANG === "en" ? txPlural(n, "место") : plural(n, "место", "места", "мест")}`;

function Place({ hit, q, onOpen }: { hit: Hit; q: string[]; onOpen: (p: string, block: number | null) => void }) {
  const [f, setF] = useState<Found | null>(null);
  const key = q.join(" ");
  useEffect(() => { let on = true; open(hit, q).then((x) => { if (on) setF(x); }).catch(() => undefined); return () => { on = false; }; }, [hit.unit, key]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <button type="button" className="lib-hit" onClick={() => f && onOpen([bookPath(hit.work), ...f.path].join("/"), f.block)}>
      <b>{f?.label ?? "\u00a0"}</b>
      <span>{f ? marks(f.text, q).map((m, i) => (m.on ? <mark key={i}>{m.t}</mark> : m.t)) : "\u00a0"}</span>
    </button>
  );
}

function Book({ work, hits, q, onOpen }: { work: string; hits: Hit[]; q: string[]; onOpen: (p: string, block: number | null) => void }) {
  const [n, setN] = useState(STEP);
  return (
    <section className="lib-hits">
      <h2>{bookFullTitle(BOOKS[work])}<small>{places(hits.length)}</small></h2>
      <div className="lib-card">
        {hits.slice(0, n).map((h) => <Place key={h.unit} hit={h} q={q} onOpen={onOpen} />)}
        {hits.length > n && <button type="button" className="lib-hit lib-hit-more" onClick={() => setN((x) => x + 20)}>{tx("Показать ещё")}</button>}
      </div>
    </section>
  );
}

export default function LibSearch({ onOpen }: { onOpen: (p: string, block: number | null) => void }) {
  const [q, setQ] = useState(() => { try { return sessionStorage.getItem(KEEP) ?? ""; } catch { return ""; } });
  const [got, setGot] = useState<{ q: string[]; books: { work: string; hits: Hit[] }[]; busy: boolean; failed: boolean } | null>(null);
  const run = useRef(0);
  useEffect(() => {
    try { sessionStorage.setItem(KEEP, q); } catch { /* нет хранилища */ }
    const ws = words(q), id = ++run.current;
    if (!ws.length) { setGot(null); return; }
    setGot({ q: ws, books: [], busy: true, failed: false });
    const t = window.setTimeout(async () => {
      const books = shelf().flatMap((g) => g.works); let failed = false;
      const all = await Promise.all(books.map(async (work) => ({ work, hits: await find(work, ws).catch(() => { failed = true; return []; }) })));
      if (run.current === id) setGot({ q: ws, books: all.filter((b) => b.hits.length), busy: false, failed });
    }, 260);
    return () => window.clearTimeout(t);
  }, [q]);
  return (
    <div className="lib-shelf">
      <HubHeader eyebrow={tx("Библиотека")} title={tx("Поиск")} />
      <HubSearch value={q} onChange={setQ} placeholder={tx("Слово или стих в книгах")} ariaLabel={tx("Поиск по текстам книг")} />
      <div aria-live="polite">
        {!got && <section className="lib-hits">
          <h2>{tx("Примеры запросов")}</h2>
          <div className="lib-card">
            {[tx("Святое имя"), tx("Преданное служение"), tx("Духовный учитель")].map(term =>
              <button key={term} type="button" className="lib-hit lib-suggestion" onClick={e => {
                e.currentTarget.closest(".lib-shelf")?.querySelector("input")?.focus({ preventScroll: true });
                setQ(term);
              }}>{term}</button>)}
          </div>
        </section>}
        {!got && q.trim() && <p className="lib-none">{tx("Введите хотя бы два символа в одном слове.")}</p>}
        {got?.busy && <p className="lib-none">{tx("Ищем в книгах…")}</p>}
        {got && !got.busy && !got.books.length && (got.failed ? <p className="lib-none">{tx("Не удалось загрузить. Проверьте соединение.")}</p> : <HubEmpty query={q.trim()} />)}
        {got?.books.map((b) => <Book key={b.work + got.q.join(" ")} work={b.work} hits={b.hits} q={got.q} onOpen={onOpen} />)}
      </div>
    </div>
  );
}
