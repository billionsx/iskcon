import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { build as buildPersonas } from "./src/dhama/persons/build";
import { build as buildWorks } from "./src/library/acharya/works.build";
import { build as buildShelves } from "./src/library/shelf.build";
import { build as buildBook } from "./src/dhama/book/build";
import { build as buildDisciples } from "./src/dhama/disciples/build";
import { build as buildSearch } from "./src/dhama/find/build";
import { pack as packGraph } from "./src/dhama/graph/pack";
import { collect as collectGraph, siteMedia, siteTexts, type Graph } from "./src/dhama/graph/sources";
import { build as buildPhotos } from "./src/dhama/archive/photos/build";
import { build as buildAudio } from "./src/dhama/audio/build";
import { build as buildChrono } from "./src/dhama/chrono/build";

/**
 * Preload основного шрифта (Gentium Regular woff2) в <head>.
 *
 * Иначе браузер узнаёт о шрифте только после парсинга CSS и стартует его загрузку
 * поздно → дольше держится подмена шрифта (FOUT). Preload запускает скачивание
 * параллельно с JS сразу из HTML. Имя файла содержит контент-хэш, поэтому берём
 * его из финального бандла (ctx.bundle доступен только на сборке; в dev — no-op).
 */
function preloadRegularFont(): Plugin {
  return {
    name: "preload-regular-font",
    enforce: "post",
    transformIndexHtml(html, ctx) {
      const bundle = ctx?.bundle;
      if (!bundle) return html; // dev-режим — бандла ещё нет
      const font = Object.keys(bundle).find((f) =>
        /GentiumBookPlus-Regular\.sub-[^/]*\.woff2$/.test(f) // 27.12.2026: набор 84 КБ, а не полный файл 307 КБ
      );
      if (!font) return html;
      return {
        html,
        tags: [
          {
            tag: "link",
            attrs: {
              rel: "preload",
              as: "font",
              type: "font/woff2",
              href: "/" + font,
              crossorigin: "", // запросы шрифтов всегда в CORS-режиме — атрибут обязателен, иначе preload не совпадёт
            },
            injectTo: "head-prepend",
          },
        ],
      };
    },
  };
}

/** Страницы личностей (src/dhama/persons): проверяются до сборки и пишутся рядом с сайтом. Не хватает перевода, снимка или стиха — сборка останавливается. */
function personas(): Plugin {
  const root = resolve(process.cwd(), "src/dhama/persons"), repo = resolve(process.cwd(), "../..");
  return { name: "personas", apply: "build", buildStart() { buildPersonas(root, null, repo); }, closeBundle() { buildPersonas(root, resolve(process.cwd(), "dist"), repo); } };
}

/** Книга dāsa «GAURANGA!» (src/dhama/book): страница книги и чтение, на двух языках. */
function book(): Plugin {
  const root = resolve(process.cwd(), "src/dhama/book"), files = resolve(process.cwd(), "public/gauranga-book");
  return { name: "gauranga-book", apply: "build", buildStart() { buildBook(root, null, files); }, closeBundle() { buildBook(root, resolve(process.cwd(), "dist"), files); } };
}

/** Страницы трудов двух ачарьев (src/library/acharya): обвязка на двух языках и сверка списка works.json. */
function works(): Plugin {
  const root = resolve(process.cwd(), "src/library/acharya");
  return { name: "acharya-works", apply: "build", buildStart() { buildWorks(root, null); }, closeBundle() { buildWorks(root, resolve(process.cwd(), "dist")); } };
}

/** Две полки библиотеки на хинди и бенгали (src/library/shelf.build.ts): готовые страницы. */
function shelves(): Plugin {
  const root = resolve(process.cwd(), "src/library");
  return { name: "library-shelves", apply: "build", buildStart() { buildShelves(root, null); }, closeBundle() { buildShelves(root, resolve(process.cwd(), "dist")); } };
}

/** Ученики Шрилы Прабхупады (src/dhama/disciples): страница на двух языках, список в одном файле disciples.json. */
function disciples(): Plugin {
  const root = resolve(process.cwd(), "src/dhama/disciples");
  return { name: "disciples", apply: "build", buildStart() { buildDisciples(root, null); }, closeBundle() { buildDisciples(root, resolve(process.cwd(), "dist")); } };
}

/** Фотоархив Шрилы Прабхупады (src/dhama/archive/photos): готовая страница на двух языках. */
function photos(): Plugin {
  const root = resolve(process.cwd(), "src/dhama/archive/photos");
  return { name: "photos", apply: "build", buildStart() { buildPhotos(root, null); }, closeBundle() { buildPhotos(root, resolve(process.cwd(), "dist")); } };
}

/** Аудиозаписи Шрилы Прабхупады (src/dhama/audio): обвязка языка и начинка каждой страницы, складывает их воркер. */
function sound(): Plugin {
  const root = resolve(process.cwd(), "src/dhama/audio");
  return { name: "audio", apply: "build", buildStart() { buildAudio(root, null); }, closeBundle() { buildAudio(root, resolve(process.cwd(), "dist")); } };
}

/** Связи и поиск (src/dhama/graph, src/dhama/find): сводка всего сайта, её указатель для воркера и страница поиска. */
function search(): Plugin {
  const web = process.cwd(); let g: Graph;
  return { name: "search", apply: "build", buildStart() { g = collectGraph(web); }, async closeBundle() { const dist = resolve(web, "dist"); siteTexts(g, resolve(dist, "seo"));
    /* лента, гости и снимки @mahabhava: живые блоки главной; сайт не ответил — запасной снимок seo/blocks.json */
    const live = await fetch("https://mahabhava.com/api/content/detail?slug=-mahabhava", { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) }).then((r) => r.json() as Promise<{ blocks?: { kind: string; text: string | null }[] }>).catch(() => null); siteMedia(g, web, live?.blocks?.some((b) => b.kind === "chronicle") ? live.blocks : undefined); console.log(packGraph(g, dist).join("\n")); buildSearch(resolve(web, "src/dhama/find"), dist, g); } };
}

/** Хронология Парампары (src/dhama/chrono): готовая страница на 14 вариантах языков. */
function chrono(): Plugin {
  const root = resolve(process.cwd(), "src/dhama/chrono");
  return { name: "chrono", apply: "build", buildStart() { buildChrono(root, null); }, closeBundle() { buildChrono(root, resolve(process.cwd(), "dist")); } };
}

/** Слова презентации без скриптов: для поисковика, мессенджера и читателя, у которого скрипты не работают. */
function words(): Plugin {
  return { name: "seo-words", apply: "build", generateBundle(_, bundle) {
    /* файлы страницы презентации: их цепочку браузер иначе узнаёт шаг за шагом (src/seo/pre.ts → early) */
    const chunks = Object.values(bundle).filter((c) => c.type === "chunk"), by = (end: string) => chunks.find((c) => c.facadeModuleId?.endsWith(end) || c.moduleIds.some((m) => m.endsWith(end))), js = new Set<string>(), css = new Set<string>();
    const entry = new Set<string>(), walk = (f: string, to: Set<string>) => { if (to.has(f)) return; to.add(f); const c = bundle[f]; if (c?.type === "chunk") { c.imports.forEach((x) => walk(x, to)); for (const x of (c as { viteMetadata?: { importedCss?: Set<string> } }).viteMetadata?.importedCss ?? []) if (to === js) css.add(x); } };
    const first = chunks.find((c) => c.isEntry && c.name === "index"), show = by("src/dhama/MahabhavaShow.tsx"), page = by("src/ContentDetailPage.tsx"), en = by("src/dhama/en.json"); if (!first || !show || !page || !en) throw new Error("seo-words: не найдены файлы презентации");
    walk(first.fileName, entry); walk(page.fileName, js); walk(show.fileName, js);
    this.emitFile({ type: "asset", fileName: "seo/files.json", source: JSON.stringify({ js: [...js].filter((x) => !entry.has(x)), css: [...css], tongue: Object.fromEntries(["en", "hi", "bn"].map((l) => [l, by(`src/dhama/${l}.json`)?.fileName]).filter(([, f]) => f).map(([l, f]) => [l, [f]])) }) });
  }, closeBundle() {
    /* куски, в которых был один css, сборка убирает в самом конце: просьба о таком файле давала 404, и сторож перезагружал страницу */
    const list = resolve(process.cwd(), "dist/seo/files.json"), all = JSON.parse(readFileSync(list, "utf8")) as { js: string[]; css: string[]; tongue: Record<string, string[]> }, here = (f: string) => existsSync(resolve(process.cwd(), "dist", f));
    // Для 404 нужен только общий верх и подвал. Не загружаем оболочку приложения.
    const menu = (file: string) => readFileSync(resolve(process.cwd(), "src/dhama/menu", file), "utf8");
    writeFileSync(resolve(process.cwd(), "dist/seo/menu.css"), menu("menu.css"));
    writeFileSync(resolve(process.cwd(), "dist/seo/menu.js"), menu("menu.client.js") + "\nwireMenu(document.body); wireFoot(document.body);\n");
    writeFileSync(list, JSON.stringify({ js: all.js.filter(here), css: all.css.filter(here), tongue: Object.fromEntries(Object.entries(all.tongue).map(([l, x]) => [l, x.filter(here)])) }));
    execFileSync(process.execPath, [resolve(process.cwd(), "../../tools/seo/text.cjs"), resolve(process.cwd(), "dist")], { stdio: "inherit" }); } };
}

/** Сторож пустого экрана (src/ui/guard.js): первым в шапке index.html и library.html, внутри страницы, а не отдельным файлом. */
function guard(): Plugin {
  return { name: "guard", transformIndexHtml: () => [{ tag: "script", children: readFileSync(resolve(process.cwd(), "src/ui/guard.js"), "utf8"), injectTo: "head-prepend" }] };
}

export default defineConfig({
  plugins: [guard(), react(), preloadRegularFont(), personas(), book(), disciples(), photos(), sound(), chrono(), works(), shelves(), words(), search() /* последним: слова частей презентации берутся из готовой разметки */],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    // Экраны разбиты на чанки через React.lazy (см. src/lazyScreens.tsx),
    // поэтому крупными остаются лишь вендор и печатный PDF-чанк.
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      // library.html — «Книги Шрилы Прабхупады» (src/library): отдельная точка входа, без остальных служб приложения
      input: { index: resolve(process.cwd(), "index.html"), library: resolve(process.cwd(), "library.html") },
      output: {
        minifyInternalExports: false, // страница до скриптов зовёт wireMenu и wireFoot из menu.client по именам (src/seo/pre.ts)
        // React/ReactDOM/scheduler редко меняются → выносим в стабильный
        // долгокэшируемый чанк, чтобы деплой кода не инвалидировал их у клиента.
        manualChunks(id: string) {
          // Поведение меню — отдельный файл без единого импорта: страница до скриптов оживляет им меню, не дожидаясь остального кода. Без этой строки
          // сборка клала к нему разметку меню (menu.ts) и тянула за ним общий кусок со страницами и языками, React и стили: 170 КБ вместо четырёх.
          if (id.endsWith("/src/dhama/menu/menu.client.js")) return "menu.client";
          if (
            id.includes("node_modules/react/") ||
            id.includes("node_modules/react-dom/") ||
            id.includes("node_modules/scheduler/")
          ) {
            return "react-vendor";
          }
        },
      },
    },
  },
});
