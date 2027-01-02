/**
 * Каталог книг — источник истины в D1 (таблица book_catalog, связь автор→личность
 * через author_entity_id). Здесь — тонкая гидрация: мгновенно отдаём встроенный
 * LIBRARY (фолбэк, экран никогда не пустой и не ждёт сети), а в фоне подтягиваем
 * каталог из /api/books/catalog и подменяем. Любое изменение в БД появляется после
 * перезагрузки без редеплоя. Если API недоступен — тихо остаёмся на бандле.
 *
 * Форма строки совпадает с CatalogBook, поэтому потребители (BooksHub, SearchScreen,
 * HomeScreen) меняются минимально: было `LIBRARY` → стало `useCatalog()`.
 */
import { useEffect } from "react";
import { useSyncExternalStore } from "react";
import { LIBRARY, canonicalCatalogWork, type CatalogBook } from "./books";
import { api } from "./api";

/** Скрываем вторую карточку, только когда в каталоге есть её читаемый вход.
 * Сырой каталог/ID/ссылки и хранилища изданий не переписываем. */
export function presentationCatalog(rows: CatalogBook[]): CatalogBook[] {
  const byId = new Map(rows.map(b => [b.id, b]));
  const hidden = new Map<string, CatalogBook>();
  for (const b of rows) {
    const work = canonicalCatalogWork(b.id);
    if (work !== b.id && !b.readable && byId.get(work)?.readable) hidden.set(work, b);
  }
  if (!hidden.size) return rows;
  return rows.filter(b => hidden.get(canonicalCatalogWork(b.id)) !== b).map(b => {
    const old = hidden.get(b.id);
    return old ? { ...b, authorId: b.authorId ?? old.authorId, authorName: b.authorName ?? old.authorName,
      also: [b.also, old.id, old.title, old.iast, old.authorName, old.also].filter(Boolean).join(" ") } : b;
  });
}

/** Поиск D1 может дать только старый ID. Результат не теряем: ведём к тому же
 * читаемому входу, а при наличии его собственного результата оставляем его. */
export function canonicalCatalogScriptures<T extends { id: string; name_ru?: string | null }>(rows: T[], visible: CatalogBook[]): T[] {
  const catalog = new Map(visible.map(b => [b.id, b]));
  const ids = new Set(rows.map(r => r.id)), mapped = new Set<string>();
  return rows.flatMap(r => {
    const work = canonicalCatalogWork(r.id), target = catalog.get(work);
    if (work === r.id || catalog.has(r.id) || !target?.readable) return [r];
    if (ids.has(work) || mapped.has(work)) return [];
    mapped.add(work);
    return [{ ...r, id: work, name_ru: target.title }];
  });
}

let current: CatalogBook[] = LIBRARY;     // фолбэк = бандл (мгновенно, никогда не пусто)
let visible = presentationCatalog(current);
let started = false;
const subs = new Set<() => void>();

async function load(): Promise<void> {
  if (started) return;
  started = true;
  try {
    const r = await fetch(api("/books/catalog"), { credentials: "same-origin" });
    if (!r.ok) return;
    const data = (await r.json()) as CatalogBook[];
    if (Array.isArray(data) && data.length) {
      current = data;
      visible = presentationCatalog(current);
      subs.forEach((f) => f());
    }
  } catch {
    /* сеть недоступна — остаёмся на встроенном LIBRARY */
  }
}

/** Реактивный каталог: бандл сразу, БД — как только подтянется. */
export function useCatalog(): CatalogBook[] {
  useEffect(() => { void load(); }, []);
  return useSyncExternalStore(
    (cb) => { subs.add(cb); return () => { subs.delete(cb); }; },
    () => visible,
    () => visible,
  );
}

/** Императивный доступ (вне React) — запускает загрузку и возвращает текущее. */
export function catalogNow(): CatalogBook[] {
  void load();
  return current;
}
