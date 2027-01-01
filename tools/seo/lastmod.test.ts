/** bun tools/seo/lastmod.test.ts — реальные реестры, без базы и загрузки текстов. */
import assert from "node:assert/strict";
import { MAPS, modified, sitemapAt } from "../../apps/web/src/seo/sitemap";
import { textBooks } from "../../apps/web/src/library/seo";
import { libBase } from "../../apps/web/src/library/server";

let total = 0;
function check(xml: string) {
  const entries = xml.match(/<url>.*?<\/url>/gs) ?? [];
  assert(entries.length);
  for (const entry of entries) {
    const parts = entry.match(/^<url><loc>([^<]+)<\/loc><lastmod>(\d{4}-\d\d-\d\d)<\/lastmod>/);
    assert(parts, entry.slice(0, 130));
    assert.equal(entry.match(/<lastmod>/g)?.length, 1);
    assert.equal(modified(new URL(parts[1]).pathname), parts[2]);
    assert.equal(new Date(parts[2]).toISOString().slice(0, 10), parts[2]);
    assert(parts[2] <= new Date().toISOString().slice(0, 10));
  }
  total += entries.length;
}
for (const name of Object.keys(MAPS)) {
  const res = await sitemapAt("/sitemap-" + name + ".xml");
  assert(res);
  check(await res.text());
}
let editions = 0;
for (const [side, book] of textBooks()) {
  for (const lang of ["en", "ru"] as const) {
    const rev = side.ready[lang][book.id];
    if (!rev || rev.in) continue;
    const base = libBase(side, lang) + "/" + book.slug;
    assert(modified(base));
    assert.equal(modified(base + "/1/1/1"), modified(base));
    const old = rev.rev;
    try {
      rev.rev = "unknown-revision";
      assert.equal(modified(base + "/1/1/1"), undefined);
    } finally {
      rev.rev = old;
    }
    editions++;
  }
}
const response = await sitemapAt("/sitemap-text-bg.xml", {
  async get(key) {
    return { async json<T>() {
      return (key.endsWith("/toc.json") ? { chapters: [{ id: "bg.2", number: "2" }] }
        : { verses: [{ ref: "2.13" }] }) as T;
    }};
  },
});
assert(response);
const sample = await response.text();
assert.equal(sample.match(/<url>/g)?.length, 4);
assert(sample.includes("/2/13</loc>"));
check(sample);
assert.equal(modified("/unknown"), undefined);
console.log("Проверены адреса:", total, "издания:", editions);
