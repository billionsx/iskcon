/**
 * Базовый адрес API. В проде фронт ходит на том же домене под /api:
 * worker.ts отдаёт оглавление и стихи главы прямо из D1, а остальные пути
 * (например, полный стих) прозрачно проксирует в api.gaurangers.com/v1.
 * Для локальной разработки переопределяется через VITE_API_BASE.
 */
export const API_BASE: string =
  (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api';

/** Библиотека Махабхава Дхамы читает книги из своего хранилища: её точка входа кладёт сюда, где лежит ответ на такой же запрос. */
const shelf = (): ((path: string) => string | null) | undefined => (globalThis as { __LIBAPI?: (path: string) => string | null }).__LIBAPI;

export const api = (path: string): string => shelf()?.(path) ?? `${API_BASE}${path}`;
/** Глава целиком, с комментариями: для печати. Приложению хватает обычного ответа, у библиотеки это другой файл. */
export const apiFull = (path: string): string => shelf()?.(path + "#full") ?? api(path);
