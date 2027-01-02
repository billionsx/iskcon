// Опись фотоархива на живом сайте: какие файлы каждого снимка отвечают. Только HEAD, без скачивания.
import fs from "node:fs";
const keys = JSON.parse(fs.readFileSync(new URL("./foto-keys.json", import.meta.url), "utf8")), L = "https://mahabhava.com/media/sp-archive/";
const kinds = [["small", "webp"], ["full", "webp"], ["o", "jpg"], ["f", "jpg"], ["t", "jpg"], ["f", "webp"], ["t", "webp"], ["o", ""], ["f", ""], ["t", ""]], res = {};
const head = async (u) => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { method: "HEAD" }); if (r.status < 500) return [r.status, r.headers.get("content-type") || "", +(r.headers.get("content-length") || 0)]; } catch {} await new Promise((k) => setTimeout(k, 800)); } return [0, "", 0]; };
// сначала на двадцати снимках узнаём, какие виды файлов вообще есть
const sample = keys.filter((_, i) => i % Math.floor(keys.length / 20) === 0), live = [];
for (const [k, e] of kinds) { let ok = 0; for (const id of sample) if ((await head(L + k + "/" + id + (e ? "." + e : "")))[0] === 200) ok++; console.log("вид", k, e, ok + "/" + sample.length); if (ok) live.push([k, e]); }
const per = {}; let n = 0;
const one = async (id) => { const g = id.split("-")[0]; per[g] ??= { n: 0 }; per[g].n++; for (const [k, e] of live) { const [s, t, b] = await head(L + k + "/" + id + (e ? "." + e : "")), name = k + (e ? "." + e : ""); if (s === 200 && /^image/.test(t) && b > 1500) per[g][name] = (per[g][name] || 0) + 1; else (per[g].bad ??= []).push(name + ":" + id + ":" + s); } if (++n % 1000 === 0) console.log(n); };
const q = [...keys]; await Promise.all(Array.from({ length: 32 }, async () => { while (q.length) await one(q.shift()); }));
fs.mkdirSync("out", { recursive: true }); fs.writeFileSync("out/foto.json", JSON.stringify({ live, per }, null, 1));
const tot = {}; for (const g of Object.values(per)) for (const [k, v] of Object.entries(g)) if (typeof v === "number") tot[k] = (tot[k] || 0) + v; console.log("итог", JSON.stringify(tot));
fs.writeFileSync("out/itog.txt", "итог " + JSON.stringify(tot) + "\n" + Object.entries(per).map(([g, v]) => g + " " + JSON.stringify({ ...v, bad: v.bad?.length || 0, first: v.bad?.slice(0, 3) })).join("\n") + "\n");
