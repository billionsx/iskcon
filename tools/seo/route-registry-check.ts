// Run with Bun. Read-only HTMLRewriter and sitemap response checks; no D1 or network.
import { ROUTES, url } from "../../apps/web/src/routes";
import { dress } from "../../apps/web/src/seo/dress";
import { MAPS, sitemapAt } from "../../apps/web/src/seo/sitemap";
import assert from "node:assert/strict";
const root=url(ROUTES.home());
assert.equal(ROUTES.robots(),"/robots.txt");
assert.equal(ROUTES.sitemap(),"/sitemap.xml");
assert.equal(ROUTES.sitemap("text-bg"),"/sitemap-text-bg.xml");
assert.equal(ROUTES.siteIcon(),"/icon-512.png");
const records: {path:string;length:number;hash:string}[]=[];
for (const path of [ROUTES.robots(),ROUTES.sitemap(),...Object.keys(MAPS).map(k=>ROUTES.sitemap(k))]) {
    const response=await sitemapAt(path);
    assert.equal(response?.status,200,path);
    const body=await response!.text();
    if (path===ROUTES.robots()) assert.ok(body.includes("Sitemap: "+url(ROUTES.sitemap())));
    if (path===ROUTES.sitemap()) for(const k of Object.keys(MAPS)) assert.ok(body.includes("<loc>"+url(ROUTES.sitemap(k))+"</loc>"));
    assert.ok(!body.includes("gaurangers.com/"),path);
    records.push({path,length:body.length,hash:Bun.hash(body).toString(16)});
}
const html='<html><head><title>Test</title><meta name="description" content="Test"><meta property="og:image" content="'+url(ROUTES.siteIcon())+'"></head><body></body></html>';
for(const path of ["/","/ru","/hi","/bn","/ru/goloka","/acharya-books/works","/ru/gauranga-book"]) {
    const rewriter=new HTMLRewriter();
    dress(rewriter as never,path,{});
    const result=await rewriter.transform(new Response(html)).text();
    assert.ok(result.includes('<link rel="canonical" href="'+url(path)+'">'),path);
    const ld=result.match(/<script type="application\/ld\+json">([^<]+)<\/script>/);
    assert.ok(ld,path);
    const graph=JSON.parse(ld![1])["@graph"] as Record<string,unknown>[];
    assert.ok(graph.some(node=>node["@id"]===root+"#website"),path);
    if (["/","/ru","/hi","/bn"].includes(path)) {
        const org=graph.find(node=>node["@type"]==="Organization")!;
        assert.equal(org["@id"],root+"#organization",path);
        assert.equal((org.logo as Record<string,unknown>).url,url(ROUTES.siteIcon()),path);
    }
    records.push({path,length:result.length,hash:Bun.hash(result).toString(16)});
}
console.log(JSON.stringify(records,null,2));
console.log(records.length+" checks passed");
