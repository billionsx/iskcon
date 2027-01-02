/** Граница временно закрытой части книги по счёту готовности, без чтения хранилища.
 * Не утверждает наличие конкретной главы или стиха; это отдельно проверяется по toc/l/v.
 */
export function pendingPart(id: string, section: string | undefined, edition: unknown): boolean {
  const { parts, soon } = (edition ?? {}) as { parts?: number; soon?: number };
  if (!section || !parts || !soon) return false;
  const index = id === "cc" ? ["adi", "madhya", "antya"].indexOf(section) + 1 : Number(section);
  return Number.isInteger(index) && index > parts && index <= parts + soon;
}
