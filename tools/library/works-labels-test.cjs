const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"../../apps/web/src"),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const works=read("library/acharya/works.ts"),client=read("library/acharya/works.client.js"),pages=read("dhama/pages.ts");
// This label is shared by the existing H1, SEO title, return link and live announcement.
const wanted='en: "All works of the acharyas", ru: "Все труды ачарьев"';
assert(works.includes("all: { "+wanted));
assert(pages.includes('name: ["All works of the acharyas", "Все труды ачарьев"]'));
assert(client.includes('"Все труды ачарьев: " : "All works of the acharyas: "'));
assert(!works.includes('ru: "Все труды"')&&!client.includes('"Все труды: "'));
assert(works.includes('["edition", { en: "Published work by another author", ru: "Изданный труд другого автора"'));
assert(works.includes('en: "Published works by other authors", ru: "Изданные труды других авторов"'));
assert(!works.includes('ru: "В его издании"'));
assert(works.includes('hi: "उनके संस्करण में", bn: "তাঁর সম্পাদনায়"'));
assert(works.includes('hi: "सभी ग्रन्थ", bn: "সমস্ত রচনা"'));
console.log("9/9 names and language-preservation controls");
