/** Проверка нового реестра и адресов без сетевых вызовов, базы или выкладки.
 * bun tools/dhama/disciples-profile-check.ts [папка сборки apps/web/dist]
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import profiles from "../../apps/web/src/dhama/disciples/profiles.json";
import pilot from "../../docs/dhama/disciples-history/pilot.json";
import { disciplesAt } from "../../apps/web/src/dhama/disciples/address";
import { isOpen, twinsOf } from "../../apps/web/src/seo/policy";
import { sitemapAt } from "../../apps/web/src/seo/sitemap";
import { LANG_LIST, at } from "../../apps/web/src/dhama/langs";
import { ORIGIN } from "../../apps/web/src/routes";
const root=resolve(process.argv[2]??"apps/web/dist");
const xml=await (await sitemapAt("/sitemap-pages.xml"))?.text();
const fail=(s:string):never=>{throw new Error(s);};
for(const p of profiles) {
 const person=pilot.people.find(x=>x.id===p.id);
 if(!person||person.profile.route!=="/"+p.slug||person.profile.status!=="ready"&&person.profile.status!=="published")fail("Профиль не готов: "+p.id);
 for(const l of LANG_LIST) {
  const path=at(l,p.slug), route=disciplesAt(path);
  if(!route?.page||route.lang!==l||!isOpen(path)||Object.keys(twinsOf(path)).length!==4||!xml?.includes("<loc>"+ORIGIN+path+"</loc>")||disciplesAt(path+"/")?.move!==path)fail("Адрес: "+path);
  const html=readFileSync(join(root,route.page+".html"),"utf8");
  if((html.match(/<h1\b/g)??[]).length!==1||!html.includes('<html lang="'+l+'"')||!html.includes('<link rel="canonical" href="'+ORIGIN+path+'"')||!html.includes('class="disciple-history"')||!html.includes('class="gn')||!html.includes('class="ln')||!html.includes('class="gf')||!html.includes('class="nx'))fail("Разметка: "+path);
  const image=readFileSync(join(root,"share/disciples",p.id+"-"+l+".jpg"));
  if(image.length<10000||image[0]!==0xff||image[1]!==0xd8)fail("Превью: "+path);
  console.log(path,"OK");
 }
}
if(disciplesAt("/disciples/not-a-profile")||isOpen("/disciples/not-a-profile"))fail("Неизвестный адрес открыт");
const assets=join(root,"assets"), files=readdirSync(assets);
const expected=pilot.people.filter(x=>x.teacher==="srila-prabhupada").length;
for(const l of LANG_LIST){
 const f=files.find(x=>x.startsWith("disciples-"+l+"-")&&x.endsWith(".json"));
 if(!f)fail("Нет списка "+l);
 const d=JSON.parse(readFileSync(join(assets,f),"utf8"));
 if(d.p.length!==4794||Object.keys(d.history).length!==expected)fail("Не совпадает охват: "+l);
 for(const h of Object.values(d.history) as {rows:{sources:{url:string}[]}[]}[]) for(const e of h.rows) if(!e.sources.length||e.sources.some(x=>!x.url.startsWith("https://")))fail("Факт без источника");
}
console.log("Адреса, статический HTML, 4 языка, карта сайта, 4 794 строки и источники: OK");
