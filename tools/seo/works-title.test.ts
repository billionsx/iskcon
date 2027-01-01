/** bun tools/seo/works-title.test.ts — все открытые адреса, без сети. */
import assert from "node:assert/strict";
import { WORKS, worksAt, worksHtml } from "../../apps/web/src/library/acharya/works";
import { titleOf } from "../../apps/web/src/library/acharya/native";

const seen = new Map<string, string>();
for (const lang of ["en", "ru", "hi", "bn"] as const) {
  let count = 0;
  const root = (lang === "en" ? "" : "/" + lang) + "/acharya-books/works";
  for (const w of [undefined, ...WORKS]) {
    const path = w ? root + "/" + w.id : root;
    const p = worksAt(path)?.page;
    if (!p?.open) continue;
    const title = p.title.normalize("NFC").replace(/\s+/g, " ").trim();
    assert(title && p.title.length <= 60, path + ": " + p.title);
    assert(!seen.has(title), path + " = " + seen.get(title));
    seen.set(title, path);
    assert.equal(p.at[lang], path);
    if (w) {
      const h1 = worksHtml(p).match(/<h1>(.*?)<\/h1>/s)?.[1] ?? "";
      const plain = (s: string) => s.replace(/‑/g, "-").replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;|\s/g, "");
      assert.equal(plain(h1), plain(titleOf(w, lang)), path);
    }
    count++;
  }
  assert(count >= 470, lang + ": потеряны страницы");
  console.log(lang, count);
}
