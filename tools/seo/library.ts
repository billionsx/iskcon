/**
 * Главы и стихи библиотеки глазами поисковика, на живых файлах хранилища и до выкладки: bun tools/seo/library.ts [книга …]
 * Каждому адресу карты нужны заголовок, описание и слова; заголовки не повторяются; языки ссылаются друг на друга.
 */
import { fillLibrary, textBooks, textMap } from "../../apps/web/src/library/seo";
import { isOpen } from "../../apps/web/src/seo/policy";
const LIVE = "https://mahabhava.com", only = process.argv.slice(2), bad: string[] = [], titles = new Map<string, string>(), cache = new Map<string, Promise<unknown>>();
const store = { get: async (key: string) => { let p = cache.get(key); if (!p) { p = (async () => { for (let i = 0; i < 3; i++) try { const r = await fetch(`${LIVE}/media/${key.split("/").map(encodeURIComponent).join("/")}`, { headers: { "User-Agent": "Mozilla/5.0 (compatible; mahabhava-seo-check)" } }); if (r.ok) return await r.json(); if (r.status === 404) return null; } catch { await new Promise((f) => setTimeout(f, 1000)); } return null; })(); cache.set(key, p); } const v = await p; return v ? { json: async <T,>() => v as T } : null; } };
let n = 0;
for (const [side, b] of textBooks()) {
  if (only.length && !only.includes(b.id)) continue;
  const map = (await textMap(b.id, store))!, urls = [`${side.root}/${b.slug}`, ...map.flatMap((x) => Object.values(x) as string[])], look = urls.filter((u, i) => i < 3 || urls.length < 80 || i % Math.ceil(urls.length / 60) === 0); let words = 0;
  for (let i = 0; i < look.length; i += 12) await Promise.all(look.slice(i, i + 12).map(async (u) => {
    if (!isOpen(u)) bad.push(`${u}: в карте, но закрыт`);
    const r = await fillLibrary(u, LIVE, store); if (!r || "none" in r) return bad.push(`${u}: страницы нет`);
    n++; words += r.html.replace(/<[^>]+>/g, " ").split(/\s+/).length; const was = titles.get(r.title); if (was) bad.push(`${u}: заголовок как у ${was}: ${r.title}`); titles.set(r.title, u);
    if (!r.description) bad.push(`${u}: нет описания`); if (r.description.length > 190) bad.push(`${u}: описание ${r.description.length} знаков`); if (r.hint.twins && !Object.values(r.hint.twins).includes(u)) bad.push(`${u}: сам себя не называет ${JSON.stringify(r.hint.twins)}`);
    for (const t of Object.values(r.hint.twins ?? {})) if (!urls.includes(t) && !/^(\/ru)?\/[a-z-]+\/[a-z-]+$/.test(t)) bad.push(`${u}: языка ${t} нет в карте`);
    if (look.indexOf(u) % 20 === 1) console.log(`${u}\n   ${r.title}\n   ${r.description}\n   ${Object.keys(r.hint.twins ?? {})}`);
  }));
  console.log(`${b.id}: мест ${map.length}, адресов ${urls.length}, просмотрено ${look.length}, слов в среднем ${Math.round(words / look.length)}`);
}
console.log(`просмотрено ${n}, нарушений ${bad.length}`); for (const x of bad.slice(0, 80)) console.log("::error::" + x); process.exitCode = bad.length ? 1 : 0;
