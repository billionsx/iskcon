/** Проверка настоящей политики адресов и поисковиков. Запуск после сборки Vite: bun tools/dhama/deity-routes-check.ts */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { HEADS } from "../../apps/web/src/dhama/persons/heads";
import { personaAt, pathOf } from "../../apps/web/src/dhama/persons/address";
import { LANG_LIST } from "../../apps/web/src/dhama/langs";
import { isOpen, twinsOf, robots, OPEN } from "../../apps/web/src/seo/policy";
import { sitemapAt } from "../../apps/web/src/seo/sitemap";
import { ORIGIN } from "../../apps/web/src/routes";
const IDS = ["srimati-radharani", "sri-krishna", "gauranga-mahaprabhu", "jagannatha-patita-pavana"];
const root = join(import.meta.dir,"../../apps/web/dist");
const check = (x: unknown, message: string) => { if (!x) throw new Error(message); };
const map = (await (await sitemapAt("/sitemap-pages.xml"))!.text());
for (const slug of ["krishna", "gauranga", "radharani"]) check(!personaAt(`/${slug}`), `старый адрес занят: ${slug}`);
for(const id of IDS){
  const head = HEADS.find(h => h.id === id)!;
  check(head?.status === "live", `${id} не подготовлен к выпуску`);
  for(const lang of LANG_LIST){
    const path = pathOf(head,lang), url=ORIGIN+path, hit=personaAt(path), twin=twinsOf(path);
    check(hit?.kind==="page" && hit.lang===lang, `${path}: адрес`);
    check(isOpen(path) && Object.keys(twin).length===4, `${path}: индексация или языки`);
    check(map.includes(`<loc>${url}</loc>`), `${path}: не в sitemap`);
    const html=readFileSync(join(root,`persona/${id}/${lang}.html`),"utf8");
    const response=robots(new Request(url),new Response(html,{headers:{"content-type":"text/html"}}));
    const out=await response.text();
    check(!response.headers.has("X-Robots-Tag") && out.includes(OPEN), `${path}: robots`);
    check(out.includes(`rel="canonical" href="${url}"`) && (out.match(/hreflang=/g)||[]).length>=5, `${path}: canonical/hreflang`);
    check(out.includes('"@type":"BreadcrumbList"') && out.includes('"@type":"Thing"'),`${path}: schema`);
    check((out.match(/<h1\b/g)||[]).length===1, `${path}: H1`);
    check(head.shareImage && existsSync(join(root,head.shareImage)),`${path}: изображение ссылки`);
    console.log(path,"OK");
  }
}
console.log("16 публичных адресов в тестовой сборке; не доказательство выкладки.");
