/** Сводка в местной базе: посмотреть поиск, не трогая сайт. bun tools/graph/local.ts <папка сборки> "запрос" [ru|en] [вкладка]; без запроса только собирает. */
import { Database } from "bun:sqlite";
import { existsSync, readFileSync, statSync } from "node:fs";
import { findApi, type Db } from "../../apps/web/src/dhama/graph/find";
const dir = process.argv[2], file = `${dir}/g.db`, lines = (f: string) => readFileSync(`${dir}/${f}`, "utf8").trim().split("\n").map((x) => JSON.parse(x));
export function open(): Db & { raw: Database } {
  const old = !existsSync(file) || statSync(file).mtimeMs < statSync(`${dir}/nodes.jsonl`).mtimeMs, db = new Database(file, { create: true });
  if (old) {
    db.exec("DROP TABLE IF EXISTS g_node; DROP TABLE IF EXISTS g_text; DROP TABLE IF EXISTS g_edge; DROP TABLE IF EXISTS g_alias; DROP TABLE IF EXISTS g_typo; DROP TABLE IF EXISTS g_meta; DROP TABLE IF EXISTS g_fts;");
    const sql = /SCHEMA = f"""\n([\s\S]*?)\n"""/.exec(readFileSync(`${import.meta.dirname}/load.py`, "utf8"))![1]; for (const s of sql.split("\n")) db.exec(s);
    const ids = new Map<string, number>(), N = lines("nodes.jsonl"); let i = 0; for (const n of N) ids.set(n[1], ++i);
    const a = db.prepare(`INSERT INTO g_node (id,key,kind,type,ru,en,line_ru,line_en,href,ru_only,img,date,date_to,year,place,lat,lng,rank,dhama,sure,src) VALUES (${Array(21).fill("?").join(",")})`), t = db.prepare("INSERT INTO g_text VALUES (?,?,?)"), f = db.prepare("INSERT INTO g_fts (rowid,name,about,body) VALUES (?,?,?,?)"), e = db.prepare("INSERT OR REPLACE INTO g_edge VALUES (?,?,?,?,?,?)");
    db.transaction(() => { for (const n of N) { const id = ids.get(n[1])!; a.run(id, ...n.slice(1, 21)); if (n[21] || n[22]) t.run(id, n[21], n[22]); f.run(id, n[23], n[24], n[25]); } for (const x of lines("edges.jsonl")) e.run(ids.get(x[0])!, x[1], ids.get(x[2])!, x[3], x[4], x[5]); for (const [k, v] of JSON.parse(readFileSync(`${dir}/alias.json`, "utf8"))) db.run("INSERT OR IGNORE INTO g_alias VALUES (?,?)", [k, ids.get(v)!]); const ty = db.prepare("INSERT OR IGNORE INTO g_typo VALUES (?,?)"); for (const [d, w] of JSON.parse(readFileSync(`${dir}/typo.json`, "utf8"))) ty.run(d, w); })();
  }
  const wrap = (sql: string, v: any[] = []): any => ({ bind: (...x: any[]) => wrap(sql, x), all: async () => ({ results: db.query(sql).all(...v) }), first: async () => db.query(sql).get(...v) ?? null });
  return { prepare: (sql: string) => wrap(sql), raw: db } as any;
}
if ((import.meta as any).main) {
  const db = open(), show = (h: any) => `   ${h.kind}  ${h.t}${h.s ? "  ·  " + h.s.slice(0, 70) : ""}${h.x ? "\n        «" + h.x + "»" : ""}${h.href ? "  → " + h.href : ""}`;
  for (const q of process.argv.slice(3).filter((x) => x.startsWith("?") || x.includes("="))) {
    const t = performance.now(), r: any = await findApi(new URL("http://x/api/find" + q), db); console.log(`\n== ${q}  ${Math.round(performance.now() - t)} мс  всего ${r.total ?? ""} ${JSON.stringify(r.tabs ?? {})}${r.close ? " близкое" : ""}${r.any ? " не все слова" : ""}`);
    if (r.groups && r.t) { console.log(r.kindName, r.t, "·", r.s, r.href ?? "", "\n", (r.text ?? "").slice(0, 200)); for (const g of r.groups) console.log(` [${g.t}] ${g.n}: ${g.hits.slice(0, 6).map((h: any) => h.t + (h.note ? ` (${h.note})` : "")).join("; ")}`); continue; }
    for (const g of r.groups ?? []) { console.log(` -- ${g.tab} ${g.n}`); for (const h of g.hits.slice(0, 5)) console.log(show(h)); } for (const h of (r.hits ?? []).slice(0, 8)) console.log(show(h));
    if (r.places) console.log("   места:", r.places.slice(0, 6).map((x: any) => `${x[1]} ${x[2]}`).join(", "), "| люди:", r.people.slice(0, 6).map((x: any) => `${x[1]} ${x[2]}`).join(", "), "| годы:", r.years.length);
  }
}
