/** bun tools/seo/works-description.test.ts — проверка по собственным текстам, без сети. */
import assert from "node:assert/strict";
import { WORKS, worksAt, workDescription, type Text } from "../../apps/web/src/library/acharya/works";
import data from "../../apps/web/src/library/acharya/texts.json";

const texts = data as unknown as Record<string, Text>;
const seen = new Map<string, string>();
for (const lang of ["en", "ru", "hi", "bn"] as const) {
  let count = 0;
  const root = (lang === "en" ? "" : "/" + lang) + "/acharya-books/works";
  for (const w of [undefined, ...WORKS]) {
    const path = w ? root + "/" + w.id : root;
    const p = worksAt(path)?.page;
    if (!p?.open) continue;
    if (p.text) assert(Object.hasOwn(texts, p.id), path);
    const raw = workDescription(p, p.text ? texts[p.id] : null);
    const desc = raw.normalize("NFC").replace(/\s+/g, " ").trim();
    assert(raw.length >= 120 && raw.length <= 160, path + ": " + raw.length);
    assert(!/<[^>]+>|undefined|\uFFFD/.test(desc), path);
    for (const [open, close] of ["«»", "“”", "()", "[]"]) {
      assert.equal(desc.split(open).length, desc.split(close).length, path);
    }
    assert.equal(desc.split('"').length % 2, 1, path);
    assert(!seen.has(desc), path + " = " + seen.get(desc));
    seen.set(desc, path);
    count++;
  }
  assert(count >= 470, lang + ": потеряны страницы");
  console.log(lang, count);
}
