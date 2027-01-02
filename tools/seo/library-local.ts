/**
 * Проверка описаний без сети и вывода текстов. R2_APP — абсолютный путь ВНЕ репозитория
 * к каталогу library/app локального экспорта, под ним <id>/<en|ru>/<rev>/toc.json, l/, v/.
 * R2_APP=/absolute/path/library/app bun tools/seo/library-local.ts [bg ...]
 * 0 — чисто, 1 — замечания, 2 — неполные данные или ошибка параметров.
 */
import { readFile, realpath, stat } from "node:fs/promises";
import { isAbsolute, join, relative, sep } from "node:path";
import { fillLibrary, textBooks, textMap } from "../../apps/web/src/library/seo";

const inside = (dir: string, file: string) => {
  const part = relative(dir, file);
  return !isAbsolute(part) && part !== ".." && !part.startsWith(".." + sep);
};

async function audit() {
  const dir = process.env.R2_APP, only = new Set(process.argv.slice(2));
  const books = textBooks().filter(([, b]) => !only.size || only.has(b.id));
  if (!dir || !isAbsolute(dir) || !books.length || (only.size && only.size !== books.length)) return 2;
  const root = await realpath(dir), repo = await realpath(join(import.meta.dir, "../.."));
  if (inside(repo, root) || !(await stat(root)).isDirectory()) return 2;
  const unavailable = new Set<string>();
  const store = {
    async get(key: string) {
      try {
        if (!key.startsWith("library/app/") || key.includes("..") || !key.endsWith(".json")) throw Error();
        const path = await realpath(join(root, key.slice("library/app/".length)));
        if (!inside(root, path) || inside(repo, path) || !(await stat(path)).isFile()) throw Error();
        const data = JSON.parse(await readFile(path, "utf8"));
        return { async json<T>() { return data as T; } };
      } catch {
        unavailable.add(key);
        return null;
      }
    },
  };
  type Spot = { label: string; chapter: boolean };
  const seen = new Map<string, Spot>();
  let missingChapters = 0, missingVerses = 0, mismatches = 0;
  let chapters = 0, verses = 0, short = 0, long = 0, duplicate = 0, mixed = 0, missing = 0;
  for (const [side, book] of books) {
    const map = await textMap(book.id, store);
    for (const l of ["en", "ru"] as const) {
      const edition = side.ready[l][book.id] as { in?: string; chapters: number; verses: number } | undefined;
      if (!edition || edition.in) continue;
      const urls = (map ?? []).flatMap(pair => pair[l] ? [pair[l]!] : []);
      if (!urls.length) { missing++; console.log("empty", book.id, l); }
      let total = 0, numbered = 0, units = 0;
      for (const [i, url] of urls.entries()) {
        // Порядковый номер в карте вместо произвольных заголовков или путей из экспорта.
        const id = book.id + "/" + l + "#" + (i + 1);
        const result = await fillLibrary(url, "https://example.invalid", store);
        if (!result || !("html" in result)) { missing++; console.log("missing", id); continue; }
        const chapter = (result.ld as { "@type": string })["@type"] === "Chapter";
        if (chapter) {
          chapters++; total++;
          if ("position" in (result.ld as object)) numbered++;
        } else {
          verses++;
          // Файл 16-18 один, но ready.json считает три стиха (tools/library/compile.py:span).
          const span = /\/(\d+)-(\d+)$/.exec(url);
          units += span ? Number(span[2]) - Number(span[1]) + 1 : 1;
        }
        const label = id + (chapter ? ":chapter" : ":verse");
        const d = result.description.normalize("NFC").replace(/\s+/g, " ").trim();
        if (d.length < 120 || d.length > 160) {
          if (d.length < 120) short++; else long++;
          console.log("length", label, d.length);
        }
        const key = l + "\n" + d, prev = seen.get(key);
        if (prev) {
          duplicate++;
          if (chapter !== prev.chapter) mixed++;
          console.log(chapter === prev.chapter ? "duplicate" : "chapter=verse", prev.label, label);
        } else seen.set(key, { label, chapter });
      }
      const count = numbered || total;
      if (count !== edition.chapters || units !== edition.verses) {
        mismatches++;
        missingChapters += Math.max(0, edition.chapters - count);
        missingVerses += Math.max(0, edition.verses - units);
        console.log("coverage", book.id, l, count, "/", edition.chapters, units, "/", edition.verses);
      }
    }
  }
  console.log(JSON.stringify({ chapters, verses, short, long, duplicate, mixed, missing, missingChapters, missingVerses, mismatches, unavailable: unavailable.size }));
  return missing || mismatches || unavailable.size ? 2 : short || long || duplicate ? 1 : 0;
}

process.exitCode = await audit().catch(() => 2);
if (process.exitCode === 2) console.error("Проверка неполна: проверьте R2_APP, список книг и файлы текущих редакций.");
