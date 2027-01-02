/** Только П7, запуск через Bun. Без --library читаем выпущенные стихи с mahabhava.com,
 * с --library DIR — ту же структуру DIR/library/app/... без сети.
 * Результат — sources.json в отдельной временной папке (или --out DIR в копии сборки).
 * Не заменяет рабочую опись источников и не добавляет текст книги в Git.
 */
import { readFile, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { introSources } from "../../apps/web/src/dhama/persons/blocks/gauranga.ts";
import { libraryReader, resolveCitation } from "../../apps/web/src/library/citation.ts";

const { values } = parseArgs({ options: { library: { type: "string" }, out: { type: "string" } } });
const root = resolve(import.meta.dirname, "../../apps/web/src/dhama/persons/content/gauranga");
const json = async (f) => JSON.parse(await readFile(f, "utf8"));
const keys = await json(join(root, "keys.json"));
const scenes = await json(join(root, "story.json"));
const needed = new Set(scenes.flatMap(s => [...(s.cite ? [s.cite] : []), ...(s.cites ?? [])]));
if (!needed.size || Object.keys(keys).length !== needed.size) throw Error("П7: проверьте список цитат");
for (const id of needed) {
  const k = keys[id];
  if (!/^a\d+\.\d+$/.test(id) || k?.ref !== "adi." + id.slice(1) ||
      k.work !== "cc" || k.part !== "translation" || !k.ru || !k.en) {
    throw Error("П7: недопустимый ключ " + id);
  }
}
const cache = new Map();
async function load(path) {
  if (!/^library\/app\/cc\/(ru|en)\/[a-z0-9_-]+\/[vl]\/adi\.\d+(?:\.\d+(?:-\d+)?)?\.json$/.test(path))
    throw Error("П7: неверный путь стиха");
  if (values.library) {
    try { return await json(join(values.library, path)); }
    catch (error) { if (error.code === "ENOENT") return null; throw error; }
  }
  const response = await fetch("https://mahabhava.com/media/" + path,
    { redirect: "error", signal: AbortSignal.timeout(20000) });
  if (response.status === 404) return null;
  if (!response.ok) throw Error(path + ": HTTP " + response.status);
  return response.json();
}
const read = libraryReader(path => {
  if (!cache.has(path)) cache.set(path, load(path));
  return cache.get(path);
});
const sources = await introSources(scenes, keys, read);
for (const [id, cite] of Object.entries(sources)) {
  const { work, ref, part } = keys[id];
  const locator = { work, ref, part };
  cite.locator = locator;
  for (const lang of ["ru", "en"]) {
    const canonical = await resolveCitation(locator, lang, read);
    if (!canonical || canonical.text !== cite.text[lang] || !canonical.text.includes(cite.key[lang]) ||
        canonical.rev !== cite.rev[lang] || canonical.href !== cite.href[lang]) {
      throw Error("П7: расхождение с книгой " + id + " " + lang);
    }
  }
}
const out = values.out ? resolve(values.out) : await mkdtemp(join(tmpdir(), "gauranga-"));
if (out === root) throw Error("П7: выберите копию, а не рабочий каталог");
const target = join(out, "sources.json");
await writeFile(target, JSON.stringify(sources, null, 1) + "\n", { flag: "wx" });
console.log("П7: " + needed.size + " × RU/EN · " + target);
