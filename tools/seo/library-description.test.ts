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

/** Одинаковый заголовок и рубрика у глав со стихами; номер в рубрике
 * не является номером главы, но уже явно видимый номер не повторяем. */
const numberedStore = {
  async get(key: string) {
    const match = key.match(/bvlife\/(en|ru)\/[^/]+\/(toc|l|v)\/?([^/]*)\.json$/);
    assert(match, key);
    const [, lang, kind, ref] = match, n = Number(ref.split(".")[0]), ru = lang === "ru";
    const common = ru ? "Повторяющийся заголовок" : "Repeated heading", part = ru ? "Часть 12" : "Part 12", chapter = ru ? "Глава" : "Chapter";
    const title = n === 3 ? chapter + " 3: " + common : n === 5 ? "5. " + common : common;
    const kick = n === 4 ? chapter + " 4" : part;
    const text = (ru ? "Искусственный текст " : "Synthetic text ").repeat(25);
    const row = { ref: n + ".1", label: "1", translation: text };
    const data = kind === "toc" ? { chapters: Array.from({ length: 5 }, (_, i) => ({ id: "bvlife." + (i+1), number: String(i+1), title_ru: common })) }
      : kind === "v" ? row : { title, kick, verses: [row], intro: [["p", text]] };
    return { async json<T>() { return data as T; } };
  },
};
for (const root of ["/acharya-books", "/ru/acharya-books"]) {
  const seen = new Set<string>();
  for (let n = 1; n <= 5; n++) {
    const path = root + "/chaitanya-mahaprabhu-his-life-and-precepts/" + n;
    const page = await fillLibrary(path, "https://example.org", numberedStore);
    assert(page && "html" in page, path);
    const verse = await fillLibrary(path + "/1", "https://example.org", numberedStore);
    assert(verse && "html" in verse, path);
    const d = page.description;
    assert(!seen.has(d) && !seen.has(verse.description) && d !== verse.description, path);
    seen.add(d); seen.add(verse.description);
    assert(d.length >= 120 && d.length <= 160 && verse.description.length <= 160, path);
    // Слово Part 12 не должно подменять 1 или 2; отдельно стоящий номер главы один.
    assert.equal((d.match(new RegExp(`(?:^|\\D)${n}(?=\\D|$)`, "g")) ?? []).length, 1, path);
    assert(verse.description.includes(n + ".1"), path);
  }
  console.log(root, seen.size);
}
