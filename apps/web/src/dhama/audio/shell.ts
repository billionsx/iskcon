/** Страница аудиотеки складывается из двух частей: обвязки языка (верх, подвал, боковой список) и начинки записи.
 *  Поэтому правка общего меню не переписывает 2 700 файлов. Складывает воркер (worker.ts) и проверка (build.ts --whole). */
export interface Part { t: string; d: string; i: string; j: string; b: string }
export const unpackPart = (s: string): Part => { const k = s.indexOf("\n"); return { ...(JSON.parse(s.slice(0, k)) as Omit<Part, "b">), b: s.slice(k + 1) }; };
export function compose(shell: string, part: string, leaf: string): string {
  const p = unpackPart(part), at = leaf ? `/${leaf}` : "", put: Record<string, string> = { t: p.t, d: p.d, i: p.i, j: p.j ? `<script type="application/ld+json">${p.j}</script>` : "", b: p.b, leaf: at, id: leaf };
  return shell.replace(/\{\{(t|d|i|j|b|leaf|id)\}\}/g, (_, k: string) => put[k]).replace(`data-side="${leaf}"`, `data-side="${leaf}" aria-current="page"`);
}
