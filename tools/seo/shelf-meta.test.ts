/** bun tools/seo/shelf-meta.test.ts — без сети и текстов книг. */
import assert from "node:assert/strict";
import { fillLibrary } from "../../apps/web/src/library/seo";
import { libBase, libSides } from "../../apps/web/src/library/server";

const store = { get: async () => null };
const titles = new Set(), descriptions = new Set();
for (const side of libSides) {
  for (const lang of ["ru", "en"] as const) {
    const path = libBase(side, lang);
    const page = await fillLibrary(path, "https://example.org", store);
    assert(page && "html" in page, path);
    assert(page.html.includes(`<h1>${side.name[lang]}</h1>`), path);
    const { title, description } = page;
    assert(title.length > 0 && title.length <= 60, path);
    assert(description.length >= 120 && description.length <= 160, path);
    assert(!titles.has(title) && !descriptions.has(description), path);
    titles.add(title);
    descriptions.add(description);
    const books = side.books.filter(b => side.ready[lang][b.id]);
    const list = description.slice(description.indexOf(": ") + 2).replace(/…$/, "").split("; ");
    assert.deepEqual(list, books.slice(0, list.length).map(b => b.title[lang].replace(/^«|»$/g, "")), path);
    console.log(path, title.length, description.length);
  }
}
