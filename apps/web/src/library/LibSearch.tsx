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
  const [got, setGot] = useState<{ q: string[]; books: { work: string; hits: Hit[] }[]; busy: boolean; failed: number; attempted: number } | null>(null);
  const run = useRef(0);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    try { sessionStorage.setItem(KEEP, q); } catch { /* нет хранилища */ }
    const ws = words(q), id = ++run.current;
    if (!ws.length) { setGot(null); return; }
    const t = window.setTimeout(async () => {
      const books = shelf().flatMap((g) => g.works); let failed = 0;
      const all = await Promise.all(books.map(async (work) => ({ work, hits: await find(work, ws).catch(() => { failed++; return []; }) })));
      if (run.current === id) setGot({ q: ws, books: all.filter((b) => b.hits.length), busy: false, failed, attempted: books.length });
    }, 260);
    return () => window.clearTimeout(t);
  }, [q, retry]);
  const current = got && got.q.join(" ") === words(q).join(" ") ? got : null;
  return (
    <div className="lib-shelf">
      <HubHeader eyebrow={tx("Библиотека")} title={tx("Поиск")} />
      <HubSearch value={q} onChange={setQ} placeholder={tx("Слово или стих в книгах")} ariaLabel={tx("Поиск по текстам книг")} onSubmit={() => setRetry((n) => n + 1)} />
      <div aria-live="polite">
        {current && current.failed > 0 && <div>
          <p className="lib-none">{current.failed === current.attempted ? tx("Не удалось загрузить. Проверьте соединение.") : tx("Поиск выполнен не по всем книгам. Результаты могут быть неполными.")}</p>
          <button type="button" className="lib-hit lib-hit-more" style={{ width: "auto", marginInline: "auto", textAlign: "center" }} onClick={() => setRetry((n) => n + 1)}>{tx("Повторить поиск")}</button>
        </div>}
        {current && !current.books.length && !current.failed && <HubEmpty query={q.trim()} />}
        {current?.books.map((b) => <Book key={b.work + current.q.join(" ")} work={b.work} hits={b.hits} q={current.q} onOpen={onOpen} />)}
      </div>
    </div>
  );
}
