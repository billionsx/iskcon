/** Только локальные синтетические числа, никакого текста книги. bun tools/library/about-smoke.ts */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { ABOUT_OPEN, completePairs, SPL_ADDITIONAL, SPL_CHAPTERS, SPL_SOURCE, type Proof, type Approval, type ApprovedPair } from "../../apps/web/src/library/about/availability";
import { libSides, libraryAt, libraryBooks } from "../../apps/web/src/library/server";
import { langsOf } from "../../apps/web/src/dhama/langs";
import { sitePage } from "../../apps/web/src/dhama/pages";
import { aboutCards, aboutCard, aboutCounts, aboutRoot } from "../../apps/web/src/library/about/cards";
import { fillLibrary } from "../../apps/web/src/library/seo";
const good = { rev: "1234567890", words: 1, chapters: 65, verses: 0, parts: 2, prose: 1 };
const pair = { en: { spl: good }, ru: { spl: {...good, rev: "abcdef0123"} } };
const hash = (x: unknown) => createHash("sha256").update(JSON.stringify(x)).digest("hex");
const makeProof = (language: "en"|"ru", rev: string): Proof => {
  // Синтетические разные байты: никаких текстов или настоящих хэшей книги.
  const sourceFiles = SPL_SOURCE.map(path => ({path, sha256: hash({sample: true, language, path})}));
  return { language, rev, chapters: [...SPL_CHAPTERS], additional: [...SPL_ADDITIONAL], sourcePaths: [...SPL_SOURCE], sourceFiles, sourceManifestSha256: hash(sourceFiles), compiledTocSha256: hash({sample: true, language, chapters: SPL_CHAPTERS, additional: SPL_ADDITIONAL}) };
};
const proofs = { en: {spl: makeProof("en",good.rev)}, ru: {spl: makeProof("ru","abcdef0123")} };
const proof = proofs.en.spl;
const pin = (p: Proof): Approval => ({language:p.language,rev:p.rev,sourceFiles:structuredClone(p.sourceFiles),sourceManifestSha256:p.sourceManifestSha256,compiledTocSha256:p.compiledTocSha256,words:good.words});
const pins: ApprovedPair = { en:{spl:pin(proof)},ru:{spl:pin(proofs.ru.spl)} };
const empty = { en: {}, ru: {} };
assert.deepEqual(completePairs(empty, empty), empty);
assert.deepEqual(completePairs(pair, empty), empty);
assert.deepEqual(completePairs(pair, proofs), empty); // настоящий approved.json пуст
assert.deepEqual(completePairs(pair, proofs, {...pins,ru:{}}), empty);
assert.deepEqual(completePairs({ en: { spl: good }, ru: {} }, proofs,pins), empty);
assert.deepEqual(completePairs({ en: { spl: good }, ru: { spl: {...good, chapters: 49} } }, proofs,pins), empty);
assert.deepEqual(completePairs({ en: { spl: good }, ru: { spl: {...good, soon: 1} } }, proofs,pins), empty);
assert.deepEqual(completePairs({ en: { spl: good }, ru: { spl: {...pair.ru.spl, in:"en"} } }, proofs,pins), empty);
assert.deepEqual(completePairs({ en: { spl: {...good,words:Number.NaN} }, ru: pair.ru }, proofs,pins), empty);
assert.deepEqual(completePairs({ en: { spl: {...good,words:2} }, ru: pair.ru }, proofs,pins), empty);
assert.deepEqual(completePairs({ en: { spl: {...good,prose:0} }, ru: pair.ru }, proofs,pins), empty);
const bad = (p: Partial<Proof>) => assert.deepEqual(completePairs(pair, {...proofs, en: {spl:{...proof,...p}}},pins), empty);
bad({chapters:[...SPL_CHAPTERS.slice(0,-1), SPL_CHAPTERS[0]]}); // 65 записей, одна глава повторяется
bad({chapters:SPL_CHAPTERS.map((x) => x === "2.37" ? "1.37" : x)}); // подменён том
bad({chapters:[...SPL_CHAPTERS].reverse()});
bad({additional:SPL_ADDITIONAL.slice(0,-1)}); // отсутствует дополнительный материал
bad({additional:[...SPL_ADDITIONAL.slice(0,-1), SPL_ADDITIONAL[0]]}); // повтор при том же счёте
bad({additional:[...SPL_ADDITIONAL].reverse()});
bad({sourcePaths:SPL_SOURCE.slice(0,-1)}); // 86 из 87 адресов
bad({sourcePaths:[...SPL_SOURCE.slice(0,-1), SPL_SOURCE[0]]}); // повтор источника
bad({rev:"abcdef0123"}); // ведомость другой сборки
bad({language:"ru"});
bad({sourceManifestSha256:hash("замена ведомости")});
bad({compiledTocSha256:hash("замена toc")});
bad({compiledTocSha256:"a".repeat(64)});
bad({sourceFiles:undefined}); // без 87 отдельных SHA
bad({sourceFiles:proof.sourceFiles.slice(0,-1)});
bad({sourceFiles:[...proof.sourceFiles.slice(0,-1),proof.sourceFiles[0]]});
bad({sourceFiles:proof.sourceFiles.map((x,i)=>i===0?{...x,sha256:proof.sourceFiles[1].sha256}:x)}); // повтор тех же байтов
bad({sourceFiles:proof.sourceFiles.map((x,i)=>i===0?{...x,sha256:hash("другие байты")}:x)}); // валидный вид SHA при подмене
bad({sourceFiles:proof.sourceFiles.map((x,i)=>i===0?{...x,sha256:proof.sourceFiles[1].sha256}:i===1?{...x,sha256:proof.sourceFiles[0].sha256}:x)}); // перестановка SHA
const changedFiles=proof.sourceFiles.map((x,i)=>i===0?{...x,sha256:hash("другие байты")}:x);
bad({sourceFiles:changedFiles,sourceManifestSha256:hash(changedFiles)}); // пересчитанная ведомость не равна независимому pin
bad({sourceFiles:proofs.ru.spl.sourceFiles,sourceManifestSha256:proofs.ru.spl.sourceManifestSha256,compiledTocSha256:proofs.ru.spl.compiledTocSha256});
assert.deepEqual(completePairs(pair,proofs,{...pins, en:{spl:{...pins.en.spl,rev:"abcdef0123"}}}),empty);
assert.deepEqual(completePairs(pair,proofs,{...pins, en:{spl:{...pins.en.spl,sourceFiles:[...pins.en.spl.sourceFiles.slice(0,-1),pins.en.spl.sourceFiles[0]]}}}),empty);
assert.equal(SPL_CHAPTERS.length,65);
assert.equal(SPL_ADDITIONAL.length,19);
assert.equal(SPL_SOURCE.length,87);
assert.deepEqual(completePairs(pair, proofs,pins), pair); // только совпавшие независимые синтетические ведомости
assert.deepEqual(langsOf("books-about-prabhupada"), ["en", "ru"]);
assert.equal(aboutCards.length, 54);
assert.equal(new Set(aboutCards.map(b=>b.id)).size,54);
assert.equal(aboutCounts("ru").bbt,8);
assert.equal(aboutCounts("en").other,46);
assert(aboutCards.every(b=>b.sourceRef.startsWith("docs/chatgpt/knigi-o-prabhupade-prava.md#L")&&b.cover==="typeset"));
const page = sitePage("books-about-prabhupada") as {minor?:boolean;inside?:boolean}|undefined;
assert(!page || (page.minor===true && page.inside===true)); // Регистрация только после принятия inside №65, вне меню.
assert.equal(libSides.length,3);
for (const l of ["en","ru"] as const) {
 const root=aboutRoot(l),page=libraryAt(root);
 assert(page?.page?.open);
 const view=await fillLibrary(root,"https://mahabhava.com",{get:async()=>{throw Error("Каталог не читает хранилище текста")}});
 assert(view && !("none" in view));
 assert.equal((view.html.match(/<li>/g)||[]).length,54);
 assert(view.files.length===0);
 if(!ABOUT_OPEN){
  assert(aboutCards.every(b=>!aboutCard(b,l).href));
  for(const b of aboutCards) {
   assert.deepEqual(libraryAt(root+"/"+b.slug),{move:root});
   assert.deepEqual(libraryAt(root+"/"+b.slug+"/1"),{move:root});
   assert(!view.html.includes(`href="${root}/${b.slug}"`));
  }
 }
}
assert(libraryBooks().some(b=>b.ru==="/ru/books-about-prabhupada"&&b.en==="/books-about-prabhupada"));
console.log("Третья полка: 54 карточки, 8 BBT + 46 других; неполный текст закрыт, каталог и возврат доступны, старые полки не меняются.");
