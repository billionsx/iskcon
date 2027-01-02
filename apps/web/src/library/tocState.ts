/** Веб-библиотека: одна подтверждённая форма оглавления для читателя и строки сайта. */
export function validLibraryToc(value: unknown, work: string, hierarchical: boolean): boolean {
  const d = value as { chapters?: unknown; divisions?: unknown } | null;
  if (!d || typeof d !== "object") return false;
  const ids = new Set<string>();
  const rows = (raw: unknown, prefix: string): boolean => Array.isArray(raw) && raw.every(c => {
    if (!c || typeof c.id !== "string" || !c.id.startsWith(prefix + ".") || ids.has(c.id) || typeof c.number !== "string" || typeof c.title_ru !== "string" || !Number.isSafeInteger(c.verses) || c.verses < 0) return false;
    ids.add(c.id); return true;
  });
  if (!hierarchical) return rows(d.chapters, work) && ids.size > 0;
  const divisions = new Set<string>();
  if (!Array.isArray(d.divisions) || !d.divisions.length) return false;
  return d.divisions.every(v => {
    if (!v || typeof v.slug !== "string" || v.id !== `${work}.${v.slug}` || divisions.has(v.id) || typeof v.number !== "string" || typeof v.title_ru !== "string") return false;
    divisions.add(v.id); return rows(v.chapters, v.id);
  }) && ids.size > 0;
}
// Только подтверждённый ответ текущего чтения; без долговременного кеша и DOM-событий.
const listeners = new Map<string, Set<(toc: unknown) => void>>();
export function publishLibraryToc(work: string, toc: unknown): void { for (const f of listeners.get(work) ?? []) f(toc); }
export function subscribeLibraryToc(work: string, f: (toc: unknown) => void): () => void {
  const set = listeners.get(work) ?? new Set(); set.add(f); listeners.set(work, set);
  return () => { set.delete(f); if (!set.size && listeners.get(work) === set) listeners.delete(work); };
}
