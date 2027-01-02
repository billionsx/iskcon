/** bun tools/seo/verification.test.ts. Никаких настоящих значений в тестах. */
import assert from "node:assert/strict";
import { verificationTags } from "../../apps/web/src/seo/dress";

const example = {
  "google-site-verification": " G-test ",
  "yandex-verification": "Y-test",
  "msvalidate.01": "M-test",
  unsupported: "ignored",
};
assert.equal(verificationTags("/", {}), "");
assert.equal(verificationTags("/", { "msvalidate.01": "   " }), "");
assert.equal(verificationTags("/", example),
  '<meta name="google-site-verification" content="G-test">' +
  '<meta name="yandex-verification" content="Y-test">' +
  '<meta name="msvalidate.01" content="M-test">');
for (const path of ["/ru", "/ru/", "/history", "/prabhupada-books", "/unknown"]) {
  assert.equal(verificationTags(path, example), "");
}
assert.equal(verificationTags("/", { "yandex-verification": 'a"&<b' }),
  '<meta name="yandex-verification" content="a&quot;&amp;&lt;b">');
console.log("Проверка меток подтверждения: 9 из 9");
