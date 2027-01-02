/** bun tools/library/reading-seed.test.ts: прежнее место чтения этого устройства не пропадает после разделения по языкам. */
import assert from "node:assert/strict";
const mem = new Map<string, string>(), g = globalThis as any;
g.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
g.location = { pathname: "/ru/prabhupada-books/bhagavad-gita", search: "" }; g.window = { location: g.location, localStorage: g.localStorage, dispatchEvent() {}, addEventListener() {} };
g.__LIBAPI = (p: string) => (p === "/books/bg/toc" ? "/media/library/app/bg/ru/1111111111/toc.json" : null);
const rec = (ref: string, href: string, posFrac: number) => ({ work: "bg", ref, label: ref, href, kind: "chapter", chapters: { 1: { frac: .5, w: 46 } }, total: 18, totalWeight: 700, posFrac, at: 1 });
const old = JSON.stringify({ bg: rec("bg.2", "/ru/prabhupada-books/bhagavad-gita/2", .4), x: rec("bg.3", "/prabhupada-books/bhagavad-gita/3", .9), bad: null });
mem.set("mdb:iol:reading:v2", old);
const r = await import("../../apps/web/src/reading");
assert.equal(r.getReading("bg")?.ref, "bg.2"); assert.equal(r.getReadingPosition("bg", "bg.2"), .4); assert.equal(r.getReadingPosition("bg", "bg.3"), null);
r.noteOpen({ work: "bg", ref: "bg.4", label: "4", href: "/ru/prabhupada-books/bhagavad-gita/4", kind: "chapter", idx: 4, total: 18, weight: 42, totalWeight: 700 } as any);
assert.equal(r.getReading("bg")?.ref, "bg.4"); assert.equal(r.getReadingPosition("bg", "bg.2"), .4); assert.equal(mem.get("mdb:iol:reading:v2"), old, "прежняя запись не тронута");
console.log("место чтения: прежнее устройство сохранено, чужой язык не взят, старая запись цела");
