/** bun tools/seo/fallback.test.ts. Только локальные строки, без запросов к базе сайта. */
import assert from "node:assert/strict";
import { Database } from "bun:sqlite";
import { allCanonicalPaths, ROUTES } from "../../apps/web/src/routes";
import { appScreen, LOOKUP, missingPage, type Match } from "../../apps/web/src/seo/fallback";

const known = ["/search", "/ru/search", ...allCanonicalPaths(), ROUTES.puja(), ROUTES.privacy(), ROUTES.center("example"),
  ROUTES.book("bhagavad-gita", "2", "13"), ROUTES.darshanArchive(), "/note/example", "/practice/japa"];
for (const path of known) assert(appScreen(new URL(path, "https://example.test").pathname), path);
for (const path of ["/missing-example", "/ru/no-such-page", "/search/unknown", "/ru/search/unknown", "/about/unknown", "/unknown/article"]) {
  assert(!appScreen(path), path);
}
const db = new Database(":memory:");
db.exec(`
  CREATE TABLE entities(id TEXT,status TEXT,note TEXT);
  CREATE TABLE entity_names(entity_id TEXT,kind TEXT,lang TEXT,value TEXT);
  CREATE TABLE entity_profiles(entity_id TEXT,summary TEXT);
  CREATE TABLE content_items(slug TEXT,type TEXT);
  CREATE TABLE prayers(slug TEXT);
  INSERT INTO entities VALUES('named','published',NULL),('unnamed','published','заметка'),('hidden','draft',NULL),('closed-note','published','Мурти: ждёт алтарь'),('closed-summary','published',NULL);
  INSERT INTO entity_profiles VALUES('closed-summary','Личность, которую ждет алтарь.'),('named','Его алтарь стоит в Маяпуре.');
  INSERT INTO entity_names VALUES('closed-note','canonical','ru','Закрытая'),('closed-summary','canonical','ru','Закрытая');
  INSERT INTO entity_names VALUES('named','canonical','ru','Имя');
  INSERT INTO content_items VALUES('/example/story','article');
  INSERT INTO prayers VALUES('/example-prayer');
`);
const statement = db.query<Match, [string, string]>(LOOKUP);
for (const [slug, expected] of Object.entries({
  "/named":true, "/unnamed":true, "/hidden":false, "/unknown":false, "/closed-note":false, "/closed-summary":false,
  "/example/story":true, "/example-prayer":true, "/example/missing":false,
})) {
  const row = statement.get(slug.slice(1), slug)!;
  assert.equal(!!(row.entity || row.prayer || row.content), expected, slug);
  if (slug.startsWith("/closed")) assert.equal(row.name ?? row.summary, null, slug);
}
db.close();
for (const lang of ["ru", "en"]) {
  const path = (lang === "ru" ? "/ru" : "") + "/missing-example";
  const response = missingPage(path, false, ["assets/standard-test.css", "external.css"]);
  const body = await response.text();
  assert.equal(response.status, 404);
  assert.equal(response.headers.get("Content-Language"), lang);
  assert.match(response.headers.get("X-Robots-Tag")!, /noindex/);
  assert(body.includes(lang === "ru" ? 'href="/ru"' : 'href="/"'));
  assert(body.includes('<header class="gn"') && body.includes('<footer class="gf"'));
  assert(body.includes('src="/seo/menu.js"') && body.includes('href="/seo/menu.css"'));
  assert(body.includes('<a class="t-body" href="' + (lang === "ru" ? "/ru" : "/") + '">'));
  assert.equal(body.match(/<h1 /g)?.length, 1);
  assert(body.includes('action="' + (lang === "ru" ? '/ru/search' : '/search') + '" method="get" role="search"'));
  assert(body.includes('for="missing-query"') && body.includes('id="missing-query" type="search" name="q" maxlength="120" required'));
  assert(body.includes('type="submit"') && body.includes('src="/seo/missing-search.js"'));
  assert.equal(body.includes('Results and linked materials may be in their original languages.'), lang === "en");
  assert.match(response.headers.get("Content-Security-Policy")!, /form-action 'self'/);
  assert(!((await missingPage(path + '?q=%3Cscript%3E', false).text()).includes('%3Cscript%3E')));
  assert(body.includes('/assets/standard-test.css') && !body.includes("external.css"));
  assert(!body.includes("Священные тексты") && !body.includes("missing-example"));
  const head = missingPage(path, true);
  assert.equal(head.status, 404);
  assert.equal(head.body, null);
}
console.log("Проверены маршруты:", known.length, "динамические адреса: 7, ответы GET/HEAD: 4");

// Отсутствующий адрес и не пришедший файл — разные случаи.
const { fillLibrary } = await import("../../apps/web/src/library/seo");
assert(!appScreen("/japa/no-such-page"));
const verse = { ref: "2.13", label: "13", translation: "Test" };
const store = {
  async get(key: string) {
    const data = key.endsWith("/toc.json") ? { chapters: ["2", "3"].map(number => ({ id: "bg." + number, number, title_ru: "Test" })) }
      : key.endsWith("/l/2.json") ? { title: "Test", verses: [verse, { ...verse, ref: "2.14-15" }, { ...verse, ref: "2.16" }] }
      : key.endsWith("/v/2.13.json") ? verse : null;
    return data ? { async json<T>() { return data as T; } } : null;
  },
};
for (const prefix of ["", "/ru"]) {
  const read = (part: string) => fillLibrary(prefix + "/prabhupada-books/bhagavad-gita/" + part, "https://example.test", store);
  const valid = await read("2/13");
  assert(valid && "html" in valid);
  for (const part of ["2/999", "999/1"]) assert.deepEqual(await read(part), { none: true, absent: true });
  for (const part of ["2/013", "2/15", "2/16", "3/1"]) assert.deepEqual(await read(part), { none: true });
}
