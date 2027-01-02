/** Только неизменяемые JSON читалки из собственного хранилища.
 * Раздел, стихи и меню обращаются к одному URL; независимые читатели
 * получают независимые Response, а их отмена не отменяет соседний вызов. */
import { elki } from "../dhama/elki";
type Saved = { text: string; status: number; statusText: string; headers: Headers };
const prefix = /^\/media\/library\/app\/[^/]+\/[^/]+\/[^/]+\/(?:toc\.json|[lv]\/[^/?#]+\.json)$/;
const prefixRu = /^\/media\/library\/app\/(?:[^/]+\/)+ru\//;
let scope = "", cache = new Map<string, Promise<Saved>>();
export function clearReadingCache(): void { scope = ""; cache = new Map(); }
/** Invalid verified identity must not make a retry read the same bad record. */
export function discardReadingUrl(url: string): void { cache.delete(url); }

export function readingFetch(url: string, init?: RequestInit): Promise<Response> {
  const reload = init?.cache === "reload";
  if (!prefix.test(url) || init && Object.keys(init).some(k => k !== "signal" && !(reload && k === "cache"))) return fetch(url, init);
  const signal = init?.signal;
  if (signal?.aborted) return Promise.reject(signal.reason);
  const current = url.split("/").slice(0, 7).join("/");
  if (scope !== current) { scope = current; cache = new Map(); }
  const own = cache;
  if (reload) own.delete(url);
  let promise = own.get(url);
  if (!promise) {
    promise = Promise.resolve().then(() => fetch(url, reload ? { cache: "reload" } : undefined)).then(async res => {
      const text = prefixRu.test(url) ? elki(await res.text()) : await res.text(), saved = { text, status: res.status, statusText: res.statusText, headers: new Headers(res.headers) };
      if (res.ok) JSON.parse(text);  // ошибочный JSON не закрепляем в кеше
      else if (own.get(url) === promise) own.delete(url);
      return saved;
    });
    own.set(url, promise);
    const started = promise;
    promise.catch(() => { if (own.get(url) === started) own.delete(url); });
    if (own.size > 16) own.delete(own.keys().next().value!);
  }
  return new Promise((resolve, reject) => {
    const abort = () => { signal?.removeEventListener("abort", abort); reject(signal?.reason); };
    signal?.addEventListener("abort", abort, { once: true });
    promise!.then(saved => {
      signal?.removeEventListener("abort", abort);
      if (signal?.aborted) { reject(signal.reason); return; }
      try { resolve(new Response([204, 205, 304].includes(saved.status) ? null : saved.text, { status: saved.status, statusText: saved.statusText, headers: saved.headers })); } catch (e) { reject(e); }
    }, err => { signal?.removeEventListener("abort", abort); reject(err); });
  });
}
