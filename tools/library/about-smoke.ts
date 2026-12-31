/** Только локальные синтетические числа, никакого текста книги. bun tools/library/about-smoke.ts */
import assert from "node:assert/strict";
import { ABOUT_OPEN, completePairs, SPL_ADDITIONAL, SPL_CHAPTERS, SPL_SOURCE, type Proof } from "../../apps/web/src/library/about/availability";
import { libSides, libraryAt, libraryBooks } from "../../apps/web/src/library/server";
import { langsOf } from "../../apps/web/src/dhama/langs";
import { sitePage } from "../../apps/web/src/dhama/pages";
const good = { rev: "1234567890", words: 1, chapters: 65, verses: 0, parts: 2, prose: 1 };
const pair = { en: { spl: good }, ru: { spl: {...good, rev: "abcdef0123"} } };
const proof: Proof = { rev: good.rev, chapters: SPL_CHAPTERS, additional: SPL_ADDITIONAL, sourcePaths: SPL_SOURCE, sourceManifestSha256:"a".repeat(64), compiledTocSha256:"b".repeat(64) };
const proofs = { en: {spl: proof}, ru: {spl: {...proof, rev:"abcdef0123"} } };
const empty = { en: {}, ru: {} };
assert.deepEqual(completePairs(empty, empty), empty);
assert.deepEqual(completePairs(pair, empty), empty);
assert.deepEqual(completePairs({ en: { spl: good }, ru: {} }, proofs), empty);
assert.deepEqual(completePairs({ en: { spl: good }, ru: { spl: {...good, chapters: 49} } }, proofs), empty);
assert.deepEqual(completePairs({ en: { spl: good }, ru: { spl: {...good, soon: 1} } }, proofs), empty);
const bad = (p: Partial<Proof>) => assert.deepEqual(completePairs(pair, {...proofs, en: {spl:{...proof,...p}}}), empty);
bad({chapters:[...SPL_CHAPTERS.slice(0,-1), SPL_CHAPTERS[0]]}); // 65 записей, одна глава повторяется
bad({chapters:SPL_CHAPTERS.map((x) => x === "2.37" ? "1.37" : x)}); // подменён том
bad({additional:SPL_ADDITIONAL.slice(0,-1)}); // отсутствует дополнительный материал
bad({additional:[...SPL_ADDITIONAL.slice(0,-1), SPL_ADDITIONAL[0]]}); // повтор при том же счёте
bad({sourcePaths:SPL_SOURCE.slice(0,-1)}); // 86 из 87 адресов
bad({sourcePaths:[...SPL_SOURCE.slice(0,-1), SPL_SOURCE[0]]}); // повтор источника
bad({rev:"abcdef0123"}); // ведомость другой сборки
assert.equal(SPL_CHAPTERS.length,65);
assert.equal(SPL_ADDITIONAL.length,19);
assert.equal(SPL_SOURCE.length,87);
assert.deepEqual(completePairs(pair, proofs), pair);
assert.deepEqual(langsOf("books-about-prabhupada"), ["en", "ru"]);
if (!ABOUT_OPEN) {
  assert.equal(libSides.length, 2);
  assert(!sitePage("books-about-prabhupada"));
  assert.deepEqual(libraryAt("/books-about-prabhupada"), {move: "/prabhupada-books"});
  assert.deepEqual(libraryAt("/ru/books-about-prabhupada/prabhupada-lilamrita"), {move: "/ru/prabhupada-books"});
  assert(!JSON.stringify(libraryBooks()).includes("books-about-prabhupada"));
}
console.log("Третья полка: неполная пара закрыта, обе полные версии проходят, старые полки не меняются.");
