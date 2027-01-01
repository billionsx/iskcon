/** bun tools/seo/library-description.test.ts — только тестовые данные без сети. */
import assert from "node:assert/strict";
import { fillLibrary } from "../../apps/web/src/library/seo";

const chapters = Array.from({ length: 6 }, (_, i) => ({
  id: "bg." + (i + 1), number: String(i + 1), title_ru: "Test " + (i + 1), prose: i < 3 ? 1 : undefined,
}));
const store = {
  async get(key: string) {
    const match = key.match(/bg\/(en|ru)\/[^/]+\/(toc|l|v)\/?([^/]*)\.json$/);
    assert(match, key);
    const [, lang, kind, ref] = match, j = Number(ref.split(".")[0]);
    const ru = lang === "ru", word = ru ? "слово " : "word ", title = ru ? "Заголовок" : "Heading";
    const row = { ref: j + ".1", label: "1", translation: word.repeat(9).trim() + ". " + word.repeat(70) };
    const quote = ru ? "«" + word.repeat(60) + "»" : "“" + word.repeat(60) + "”";
    if (j === 5) row.translation = quote;
    if (j === 6) row.translation = ru ? "Коротко." : "Short.";
    const data = kind === "toc" ? { chapters } : kind === "v" ? row : {
      title, ...(j < 4 ? { kick: ru ? "Часть" : "Part", blocks: [["p", j === 3 ? quote : word.repeat(60)]] } : { verses: [row] }),
    };
    return { async json<T>() { return data as T; } };
  },
};
for (const root of ["/prabhupada-books", "/ru/prabhupada-books"]) {
  const seen = new Set<string>();
  for (const tail of ["1", "2", "3", "4", "4/1", "5", "5/1", "6", "6/1"]) {
    const path = root + "/bhagavad-gita/" + tail;
    const page = await fillLibrary(path, "https://example.org", store);
    assert(page && "html" in page, path);
    const d = page.description;
    if (tail === "1" || tail === "2") assert(d.includes(tail + ": "), path);
    assert(!seen.has(d), path);
    seen.add(d);
    assert(d.length <= 160 && (tail.startsWith("6") || d.length >= 120), path);
    if (tail.startsWith("6")) assert(d.endsWith(root.startsWith("/ru") ? "Коротко." : "Short."), path);
    if (tail === "3" || tail.startsWith("5")) {
      assert(root.startsWith("/ru") ? /«[^»]+…»$/.test(d) : /“[^”]+…”$/.test(d), path);
    }
  }
  console.log(root, seen.size);
}
