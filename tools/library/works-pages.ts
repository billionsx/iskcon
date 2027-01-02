/** Страницы трудов двух ачарьев, как их отдаёт воркер: bun works-pages.ts <dist> <папка>. Собирает все, сверяет ссылки между ними и кладёт страницы для снимков. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { LANGS, isOpen, langAt, langsOf } from "../../apps/web/src/dhama/langs";
import { WORKS, fill, textHtml, worksAt, isSongPage } from "../../apps/web/src/library/acharya/works";
const [dist, out] = process.argv.slice(2), ALL = langsOf("acharya-books/works"), shell = Object.fromEntries(ALL.map((l) => [l, readFileSync(join(dist, `works-shell/${l}.html`), "utf8")])), bad: string[] = [];
const paths = ["", ...WORKS.map((w) => "/" + w.id)].flatMap((x) => ALL.map((l) => `${LANGS[l].prefix}/acharya-books/works${x}`)), all = new Set(paths);
for (const p of paths) {
  const page = worksAt(p)?.page; if (!page) { bad.push(`${p}: нет страницы`); continue; }
  const html = fill(shell[page.lang], page, "https://mahabhava.com", page.text ? textHtml(JSON.parse(readFileSync(join(dist, `works-shell/t/${page.id}.json`), "utf8")), page.lang, isSongPage(page.id)) : ""), main = html.slice(html.indexOf("<main"), html.indexOf("</main>")), plain = main.replace(/<[^>]+>/g, " ");
  if (html.includes("@@")) bad.push(`${p}: метка не заменена`); if (/undefined|\[object/.test(main)) bad.push(`${p}: пустое место`); if (page.lang !== "ru" && /[А-Яа-яЁё]/.test(plain)) bad.push(`${p}: русские буквы на странице другого языка`);
  for (const [, h] of main.matchAll(/href="([^"]+)"/g)) { const [to] = langAt(h); if (h.startsWith("/") && to !== page.lang && isOpen(page.lang, langAt(h)[1])) bad.push(`${p}: ссылка ${h} уводит на другой язык`); if (h.includes("/works") && !all.has(h)) bad.push(`${p}: ссылка ${h} никуда не ведёт`); }
  const to = join(out, p, "index.html"); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, html);
}
console.log(`ТРУДЫ: страниц ${paths.length}, ${bad.length ? "не так:\n  " + bad.slice(0, 30).join("\n  ") : "все ссылки ведут на место"}`); if (bad.length) process.exit(1);
