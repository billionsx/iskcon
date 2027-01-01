/** bun tools/seo/library-context.test.ts — без сети и текстов книг. */
import assert from "node:assert/strict";
import { fillLibrary } from "../../apps/web/src/library/seo";

const chapters = ["1", "2", "3"].map(number => ({ number, id: "bg." + number, title_ru: "Chapter " + number }));
const refs = ["1.1", "1.2–3", "2.1", "2.2", "2.3"];
const verses = refs.map((ref, i) => ({
  ref, label: "V" + ref, translation: "T" + ref + " <i>&amp;</i> test",
  prev: refs[i - 1], next: refs[i + 1] ?? "3.1",
  blocks: i === 3 ? [["p", "Commentary"]] : [],
}));
const store = {
  async get(key: string) {
    const k = key.split("/").at(-1)!.slice(0, -5);
    if (k === "3") throw Error("unavailable");
    const data = k === "toc" ? { chapters } : key.includes("/l/")
      ? { title: "Chapter " + k, verses: verses.filter(v => v.ref.startsWith(k + ".")) }
      : verses.find(v => v.ref === k);
    return data ? { async json<T>() { return data as T; } } : null;
  },
};
for (const root of ["/prabhupada-books", "/ru/prabhupada-books"]) {
  const home = root + "/bhagavad-gita";
  async function page(path: string) {
    const result = await fillLibrary(path, "https://example.org", store);
    assert(result && "html" in result, path);
    assert.equal(result.html.match(/<h1>/g)?.length, 1);
    return result.html;
  }
  for (const path of [root, home]) {
    const html = await page(path);
    for (const tail of ["1", "1/1", "1/2-3"]) assert(html.includes('href="' + home + "/" + tail + '"'), path);
    assert(html.includes("T1.1 &amp; test"));
    assert(!html.includes("T2.1"));
  }
  const first = await page(home + "/1/1");
  assert(first.includes("T1.2–3") && !first.includes("T2.1"));
  const end = await page(home + "/1/2-3");
  assert(end.includes("T1.1") && end.includes("T2.1") && end.includes(home + "/2/1"));
  const start = await page(home + "/2/1");
  assert(start.includes("T1.2–3") && start.includes(home + "/1/2-3") && start.includes("T2.2"));
  assert(start.includes(root.startsWith("/ru/") ? "Предыдущий стих" : "Previous verse"));
  const full = await page(home + "/2/2");
  assert(full.includes("Commentary") && !full.includes("T2.1") && !full.includes("T2.3"));
  const partial = await page(home + "/2/3");
  assert(partial.includes("T2.2") && !partial.includes(home + "/3/1"));
}
console.log("OK: 14 pages, RU/EN");
