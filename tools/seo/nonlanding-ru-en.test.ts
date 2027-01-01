/** bun tools/seo/nonlanding-ru-en.test.ts [папка исходных HTML] — без сети. */
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { build as books } from "../../apps/web/src/dhama/book/build";
import { build as disciples } from "../../apps/web/src/dhama/disciples/build";
import { build as chrono } from "../../apps/web/src/dhama/chrono/build";
import { build as shelves } from "../../apps/web/src/library/shelf.build";
import { robots } from "../../apps/web/src/seo/policy";

const source = resolve(import.meta.dir, "../../apps/web"), out = mkdtempSync(join(tmpdir(), "ru-en-meta-"));
const baseline = process.argv[2] ? resolve(process.argv[2]) : null;
const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(join(dir, f.name)) : [join(dir, f.name)]);
try {
  books(join(source, "src/dhama/book"), out, join(source, "public/gauranga-book"));
  disciples(join(source, "src/dhama/disciples"), out);
  chrono(join(source, "src/dhama/chrono"), out);
  shelves(join(source, "src/library"), out);
  const titles = new Set<string>(), descriptions = new Set<string>(), addresses = new Set<string>();
  let other = 0, body = 0, changed = 0;
  for (const file of walk(out).filter(f => f.endsWith(".html"))) {
    const html = readFileSync(file, "utf8"), pick = (pattern: RegExp) => decode(html.match(pattern)?.[1] ?? "");
    const lang = pick(/<html lang="([^"]+)"/);
    const old = baseline ? readFileSync(join(baseline, relative(out, file)), "utf8") : null;
    if (old !== null) {
      assert.equal(html.slice(html.indexOf("<body")), old.slice(old.indexOf("<body")), file + ": изменён видимый HTML");
      body++;
    }
    if (lang !== "ru" && lang !== "en") {
      if (old !== null) assert.equal(html, old, file + ": затронут другой язык");
      other++;
      continue;
    }
    if (old !== null && old !== html) changed++;
    const title = pick(/<title>([^<]+)<\/title>/), desc = pick(/<meta name="description" content="([^"]+)"/), url = pick(/<link rel="canonical" href="([^"]+)"/);
    assert(title && title.length <= 60, file + ": title " + title.length);
    assert(desc.length >= 120 && desc.length <= 160, file + ": description " + desc.length);
    assert(url && !addresses.has(url), file);
    assert(!titles.has(title) && !descriptions.has(desc), file + ": повтор");
    addresses.add(url); titles.add(title); descriptions.add(desc);
    assert.equal((html.match(/<h1[\s>]/gi) ?? []).length, 1, file);
    const response = robots(new Request(url), new Response(html, { headers: {"Content-Type": "text/html", "X-Robots-Tag": "noindex"} }));
    assert(!response.headers.has("x-robots-tag"), file);
    assert((await response.text()).includes('content="index, follow'), file);
  }
  assert(addresses.size >= 66 && other >= 36, "Потеряны страницы");
  console.log(JSON.stringify({ruEn: addresses.size, other, baseline: Boolean(baseline), unchangedBody: body, changed}));
} finally {
  rmSync(out, { recursive: true, force: true });
}
