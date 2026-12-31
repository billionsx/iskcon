/** Только локальные синтетические числа, никакого текста книги. bun tools/library/about-smoke.ts */
import assert from "node:assert/strict";
import { ABOUT_OPEN, completePairs } from "../../apps/web/src/library/about/availability";
import { libSides, libraryAt, libraryBooks } from "../../apps/web/src/library/server";
import { langsOf } from "../../apps/web/src/dhama/langs";
import { sitePage } from "../../apps/web/src/dhama/pages";
const good = { rev: "1234567890", words: 1, chapters: 65, verses: 0, parts: 2, prose: 1 };
const empty = { en: {}, ru: {} };
assert.deepEqual(completePairs(empty), empty);
assert.deepEqual(completePairs({ en: { spl: good }, ru: {} }), empty);
assert.deepEqual(completePairs({ en: { spl: good }, ru: { spl: {...good, chapters: 49} } }), empty);
assert.deepEqual(completePairs({ en: { spl: good }, ru: { spl: {...good, soon: 1} } }), empty);
const pair = { en: { spl: good }, ru: { spl: {...good, rev: "abcdef0123"} } };
assert.deepEqual(completePairs(pair), pair);
assert.deepEqual(langsOf("books-about-prabhupada"), ["en", "ru"]);
if (!ABOUT_OPEN) {
  assert.equal(libSides.length, 2);
  assert(!sitePage("books-about-prabhupada"));
  assert.deepEqual(libraryAt("/books-about-prabhupada"), {move: "/prabhupada-books"});
  assert.deepEqual(libraryAt("/ru/books-about-prabhupada/prabhupada-lilamrita"), {move: "/ru/prabhupada-books"});
  assert(!JSON.stringify(libraryBooks()).includes("books-about-prabhupada"));
}
console.log("Третья полка: неполная пара закрыта, обе полные версии проходят, старые полки не меняются.");
