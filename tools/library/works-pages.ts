/** Страницы трудов двух ачарьев, как их отдаёт воркер: bun works-pages.ts <dist> <папка>. Собирает все, сверяет ссылки между ними и кладёт страницы для снимков. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { WORKS, fill, textHtml, worksAt } from "../../apps/web/src/library/acharya/works";
const [dist, out] = process.argv.slice(2), shell = { en: readFileSync(join(dist, "works-shell/en.html"), "utf8"), ru: readFileSync(join(dist, "works-shell/ru.html"), "utf8") }, bad: string[] = [];
const paths = ["", ...WORKS.map((w) => "/" + w.id)].flatMap((x) => ["", "/ru"].map((l) => `${l}/acharya-books/works${x}`)), all = new Set(paths);
for (const p of paths) {
  const page = worksAt(p)?.page; if (!page) { bad.push(`${p}: нет страницы`); continue; }
  const html = fill(shell[page.lang], page, "https://mahabhava.com", page.text ? textHtml(JSON.parse(readFileSync(join(dist, `works-shell/t/${page.id}.json`), "utf8")), page.lang) : ""), main = html.slice(html.indexOf("<main"), html.indexOf("</main>")), plain = main.replace(/<[^>]+>/g, " ");
  if (html.includes("@@")) bad.push(`${p}: метка не заменена`); if (/undefined|\[object/.test(main)) bad.push(`${p}: пустое место`); if (page.lang === "en" && /[А-Яа-яЁё]/.test(plain)) bad.push(`${p}: русские буквы на английской странице`);
  for (const [, h] of main.matchAll(/href="([^"]+)"/g)) { if (h.startsWith("/ru/") !== (page.lang === "ru")) bad.push(`${p}: ссылка ${h} уводит на другой язык`); if (h.includes("/works") && !all.has(h)) bad.push(`${p}: ссылка ${h} никуда не ведёт`); }
  const to = join(out, p, "index.html"); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, html);
}
console.log(`ТРУДЫ: страниц ${paths.length}, ${bad.length ? "не так:\n  " + bad.slice(0, 30).join("\n  ") : "все ссылки ведут на место"}`); if (bad.length) process.exit(1);
