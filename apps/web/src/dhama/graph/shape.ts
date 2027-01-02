/** Устройство файлов указателя: общее для сборки (pack.ts) и поиска (find.ts). */
export const CHUNK = 512, TEXTS = 128, SHARDS = 64;
export interface Head { n: number; e: number; avg: number; kinds: string[]; rels: string[]; notes: Record<number, string>; /** Сущности, у которых имя есть только по-русски: английский поиск их не показывает. Хранится разница с прежним номером. */ ru: number[] }
/** День, который источник называет не точно (промежуток, «около», спорная дата), стоит в указателе после всех дней своего месяца: 17 → 57. В события дня он не попадает. */
export const VAGUE = 40;
export const exactDay = (date: number): boolean => date % 100 > 0 && date % 100 < VAGUE;
export const bucket = (k: string): number => { let h = 2166136261; for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619); return (h >>> 0) % SHARDS; };
