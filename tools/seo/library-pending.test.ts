/** bun tools/seo/library-pending.test.ts — только синтетические данные, без сети. */
import assert from "node:assert/strict";
import { libraryAt, libSides } from "../../apps/web/src/library/server";
import { resolveCitation } from "../../apps/web/src/library/citation";
import { fillLibrary, textMap } from "../../apps/web/src/library/seo";
import { robots, isOpen, HINT, pack, CLOSED } from "../../apps/web/src/seo/policy";
import { pendingPart } from "../../apps/web/src/seo/library-availability";
const root = "/prabhupada-books/caitanya-caritamrta", origin = "https://mahabhava.com";
const refs = ["antya.20.12", "antya.20.39"], paths = refs.map(r => root + "/" + r.replaceAll(".", "/"));
const row = (ref: string) => ({ ref, label: "Fixture", translation: "Synthetic text", division: "cc." + ref.split(".").slice(0,2).join("."), division_number: 20 });
const toc = { divisions: ["adi", "madhya", "antya"].map(slug => ({ slug, kick: slug, title_ru: slug, chapters: [{ id: "cc." + slug + ".20", number: "20", title_ru: "Fixture chapter" }] })) };
const valid = row("madhya.20.12");
let reads: string[] = [];
const extra = { async get(key: string) {
  reads.push(key);
  const match = /\/l\/(adi|madhya|antya)\.20\.json$/.exec(key), data = key.endsWith("/toc.json") ? toc
    : match ? { number: "20", title: "Fixture chapter", verses: match[1] === "madhya" ? [valid] : match[1] === "antya" ? refs.map(row) : [] }
    : key.endsWith("/v/madhya.20.12.json") ? valid : null;
  return data ? { async json<T>() { return data as T; } } : null;
}};
const none = { async get() { reads.push("absent"); return null; } };
const fail = { async get(): Promise<never> { reads.push("fail"); throw Error("unavailable"); } };
const render = async (path: string, store?: typeof extra) => {
  const words = store ? await fillLibrary(path,origin,store).catch(() => null) : null;
  const h = new Headers({ "content-type": "text/html", "X-Robots-Tag": CLOSED });
  if (words) h.set(HINT, pack("none" in words ? { none: true } : words.hint));
  const shell = '<html><head><title>Fixture</title><meta name="robots" content="'+CLOSED+'"></head><body><main>'+((words&&"html" in words)?words.html:"")+'</main></body></html>';
  const result = robots(new Request(origin + path), new Response(shell, { headers: h }));
  return { body: await result.text(), result, words };
};
let n = 0;
for (const [i,path] of paths.entries()) {
  assert.equal(isOpen(path), false);
  assert.equal(await resolveCitation({ work:"cc", ref:refs[i],part:"translation" },"en",async()=>assert.fail("closed citation reads")),null);
  for (const store of [extra,none,fail,undefined]) {
    reads = [];
    // No bound store, missing object, read failure or inconsistent toc cannot open Antya.
    const {body,result,words} = await render(path,store);
    assert.equal(reads.length,0,path);
    assert.equal(result.status,200);
    assert.equal(result.headers.get("X-Robots-Tag"),CLOSED);
    assert(body.includes('content="'+CLOSED+'"'));
    assert(!body.includes('rel="canonical"'));
    assert(!store || words && "none" in words && !("absent" in words));
    n++;
  }
}
// Русская Ади-лила открыта 2.01.2027: Антья на русском теперь ждёт своей очереди, как и английская, а не уводит на английскую книгу.
assert.equal(libraryAt("/ru"+paths[0])?.move,undefined);
assert.equal(await resolveCitation({work:"cc",ref:refs[0],part:"translation"},"ru",async()=>assert.fail("RU unavailable")),null);
assert.equal(isOpen("/ru"+paths[0]),false);
const openPath=root+"/madhya/20/12";
assert.equal(isOpen(openPath),true);
assert.equal((await resolveCitation({work:"cc",ref:"madhya.20.12",part:"translation"},"en",async()=>valid))?.href,openPath);
const open=await render(openPath,extra);
assert.equal(open.result.headers.get("X-Robots-Tag"),null);
assert(open.body.includes('rel="canonical" href="'+origin+openPath+'"'));
const book=await fillLibrary(root,origin,extra);
assert(book && "html" in book);
assert(book.html.includes(root+"/madhya/20") && !book.html.includes(root+"/antya/20"));
const map=await textMap("cc",extra);
assert(map?.some(t=>t.en===openPath));
assert(map?.every(t=>!t.en?.includes("/antya/")));
assert.equal(pendingPart("cc","antya",{parts:3,soon:1}),false);
assert.equal(pendingPart("cc","antya",{parts:2,soon:1}),true);
assert.equal(pendingPart("cc","madhya",{parts:2,soon:1}),false);
assert.equal(pendingPart("bg","3",{}),false);
assert.equal(pendingPart("sb","3",{parts:2,soon:10}),true);
console.log("OK",n,"closed responses, open Madhya, RU redirect, root toc and map, five ready cases");

/** Принятая №110 отличает отсутствующий стих от неготовой части и группы.
 * Отдельная ревизия фикстуры не разделяет кэш с предыдущим сценарием. */
const side = libSides.find(s => s.ready.en.cc)!;
const saved = side.ready.en.cc;
const grouped = { ref: "madhya.20.108-109", label: "Fixture grouped 108-109", translation: "Synthetic grouped verse", blocks: [] };
const partialToc = { divisions: toc.divisions.filter(d => d.slug !== "antya") };
const pendingReads: string[] = [];
const incomplete = { async get(key: string) {
  pendingReads.push(key);
  const data = key.endsWith("/toc.json") ? partialToc : key.endsWith("/l/madhya.20.json")
    ? { number: "20", title: "Fixture chapter", verses: [grouped] }
    : key.endsWith("/v/madhya.20.108-109.json") ? grouped : null;
  return data ? { async json<T>() { return data as T; } } : null;
}};
try {
  side.ready.en.cc = { ...saved, rev: "00000000a1" };
  for (const path of paths) {
    const f = await fillLibrary(path, origin, incomplete);
    assert.deepEqual(f, { none: true });
    assert.equal(pendingReads.length, 0);
  }
  const group = await fillLibrary(root + "/madhya/20/108-109", origin, incomplete);
  assert(group && "html" in group);
  for (const n of [108,109]) assert.deepEqual(await fillLibrary(root + "/madhya/20/" + n, origin, incomplete), { none: true });
  const absent = await fillLibrary(root + "/madhya/20/111", origin, incomplete);
  assert(absent && "absent" in absent && absent.absent === true);
  assert((await textMap("cc", incomplete))?.every(t => !t.en?.includes("/antya/")));
  // Позднейшая действительно готовая редакция: тот же адрес снова доступен поиску.
  side.ready.en.cc = { ...saved, parts: 3, soon: 0, rev: "00000000a2" } as typeof saved;
  const reopened = { async get(key: string) {
    const match = /\/l\/(adi|madhya|antya)\.20\.json$/.exec(key);
    const data = key.endsWith("/toc.json") ? toc : match ? {
      number: "20", title: "Fixture chapter", verses: match[1] === "antya" ? refs.map(row) : match[1] === "madhya" ? [valid] : []
    } : key.endsWith("/v/antya.20.12.json") ? row(refs[0]) : null;
    return data ? { async json<T>() { return data as T; } } : null;
  }};
  const page = await render(paths[0], reopened);
  assert.equal(isOpen(paths[0]), true);
  assert(page.words && "html" in page.words);
  assert.equal(page.result.headers.get("X-Robots-Tag"), null);
  assert(page.body.includes('rel="canonical" href="' + origin + paths[0] + '"'));
  assert((await textMap("cc", reopened))?.some(t => t.en === paths[0]));
} finally { side.ready.en.cc = saved; }
console.log("OK partial toc, grouped verse, verified absent and new ready revision");
