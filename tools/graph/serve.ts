/** Страница поиска на своём компьютере, без сайта: bun tools/graph/serve.ts [порт] → http://localhost:8799/ru/search. Снимки заменены серыми полями, тексты книг молчат; с LIVE=1 то и другое берётся с сайта. */
import { existsSync, readFileSync, rmSync } from "node:fs";
import { build } from "../../apps/web/src/dhama/search/build";
import { pack } from "../../apps/web/src/dhama/graph/pack";
import { collect } from "../../apps/web/src/dhama/graph/sources";
import { findBooks } from "../../apps/web/src/dhama/graph/books";
import { findApi, Index } from "../../apps/web/src/dhama/graph/find";
const LIVE = process.env.LIVE ? "https://mahabhava.com" : ""; const web = new URL("../../apps/web", import.meta.url).pathname, out = "/tmp/search-site"; rmSync(out, { recursive: true, force: true }); const g = collect(web); console.log(pack(g, out).join("\n")); build(web + "/src/dhama/search", out, g);
const x = new Index(async (f) => { const p = `${out}/find/${f}`; if (!existsSync(p)) return null; const b = readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; }), file = (p: string, type: string) => new Response(readFileSync(p), { headers: { "content-type": type } });
Bun.serve({ port: +(process.argv[2] ?? 8799), async fetch(r) {
  const u = new URL(r.url), p = u.pathname; if (p === "/api/find/books") { const a = (k: string) => u.searchParams.get(k) ?? ""; return Response.json(LIVE ? await findBooks(async (k) => { const r = await fetch(`${LIVE}/media/${k.split("/").map(encodeURIComponent).join("/")}`); return r.ok && /json/.test(r.headers.get("content-type") ?? "") ? r.json() : null; }, a("q"), a("l") === "ru" ? "ru" : "en", a("work"), +a("skip") || 0) : { q: "", total: 0, books: [], hits: [] }); } if (p.startsWith("/api/find")) return Response.json(await findApi(u, x));
  if (/^\/(ru\/)?search$/.test(p)) return file(`${out}/search-pages/${p.startsWith("/ru") ? "ru" : "en"}.html`, "text/html; charset=utf-8"); if (existsSync(out + p) && p.startsWith("/assets/")) return file(out + p, p.endsWith("css") ? "text/css" : "text/javascript");
  if (LIVE && /\.(webp|jpe?g|png|svg)$/.test(p)) { const r = await fetch(LIVE + p); return new Response(r.body, { status: r.status, headers: { "content-type": r.headers.get("content-type") ?? "image/webp" } }); }
  if (/\.(webp|jpe?g|png|svg)$/.test(p)) { const h = [...p].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7); return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" width="600" height="420"><rect width="600" height="420" fill="hsl(${h} 12% 28%)"/><circle cx="300" cy="170" r="80" fill="hsl(${h} 12% 42%)"/></svg>`, { headers: { "content-type": "image/svg+xml" } }); }
  return new Response("нет", { status: 404 });
} });
