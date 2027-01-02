/** node tools/seo/text.test.cjs — выход сборщика с зафиксированными блоками, без сети. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const { execFileSync } = require("node:child_process");
const tmp = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "seo-words-"));
const fixture = path.resolve(__dirname, "../../apps/web/src/seo/blocks.json");
execFileSync(process.execPath, [path.join(__dirname, "text.cjs"), tmp, fixture]);
let count = 0;
for (const lang of ["en", "ru", "hi", "bn"]) {
  const folder = path.join(tmp, "seo", lang);
  const articles = fs.readdirSync(folder).filter(name => name.endsWith(".html") && !name.endsWith(".first.html"));
  assert(articles.includes("movement.html"));
  let authors = 0;
  for (const name of articles) {
    const body = fs.readFileSync(path.join(folder, name), "utf8"), at = lang + "/" + name;
    assert.equal(body.match(/<h1>/g)?.length, 1, at);
    const titles = [...body.matchAll(/<h[1-6]>(.*?)<\/h[1-6]>/gs)].map(m => m[1].normalize().trim());
    assert(titles.every(Boolean), at);
    assert.equal(new Set(titles).size, titles.length, at);
    assert.doesNotMatch(body, /<p>\s*dāsa\s*<\/p>/u, at);
    for (const [, href] of body.matchAll(/<a href="([^"]+)" rel="author">dāsa<\/a>/g)) {
      assert.equal(href, (lang === "en" ? "" : "/" + lang) + "/dasa", at);
      authors++;
    }
    count++;
  }
  // 35, а не прежние 39: с 02.01.2027 главная о самой Махабхава Дхаме, четыре подписанные сцены о Гауранга Лиле, Голоке и одном древе стоят только на своих страницах.
  assert(authors >= 35, lang + ": пропали подписи автора");
}
console.log("Страницы без скриптов:", count);
