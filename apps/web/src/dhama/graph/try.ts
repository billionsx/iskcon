/** Поиск без сайта: bun apps/web/src/dhama/graph/try.ts <папка из pack.ts> "?l=ru&q=Кришна" "card?l=ru&k=place:mayapur". */
import { existsSync, readFileSync } from "node:fs";
import { findApi, Index } from "./find";
const dir = process.argv[2], x = new Index(async (f) => { const p = `${dir}/find/${f}`; if (!existsSync(p)) return null; const b = readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer; });
const show = (h: any) => `   ${h.kind}  ${h.t}${h.s ? "  ·  " + h.s.slice(0, 70) : ""}${h.x ? "\n        «" + h.x + "»" : ""}${h.href ? "  → " + h.href : ""}`;
for (const q of process.argv.slice(3)) {
  const t = performance.now(), r: any = await findApi(new URL("http://x/api/find" + (q.startsWith("?") ? q : "/" + q)), x); console.log(`\n== ${q}  ${Math.round(performance.now() - t)} мс  всего ${r.total ?? ""} ${JSON.stringify(r.tabs ?? {})}${r.close ? " близкое" : ""}${r.any ? " не все слова" : ""}`);
  if (r.t) { console.log(r.kindName, r.t, "·", r.s, r.href ?? "", "\n", (r.text ?? "").slice(0, 200)); for (const g of r.groups) console.log(` [${g.t}] ${g.n}: ${g.hits.slice(0, 6).map((h: any) => h.t.slice(0, 50) + (h.note ? ` (${h.note})` : "")).join("; ")}`); continue; }
  for (const g of r.groups ?? []) { console.log(` -- ${g.tab} ${g.n}`); for (const h of g.hits.slice(0, 5)) console.log(show(h)); } for (const h of (r.hits ?? []).slice(0, 8)) console.log(show(h));
  if (r.places) console.log("   места:", r.places.slice(0, 6).map((v: any) => `${v[1]} ${v[2]}`).join(", "), "| люди:", r.people.slice(0, 6).map((v: any) => `${v[1]} ${v[2]}`).join(", "), "| годы:", r.years.length);
}
