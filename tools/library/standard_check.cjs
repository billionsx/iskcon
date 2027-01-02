/** Read-only inventory for the book standard. No network, no corpus text output.
 * Run from the repository: node tools/library/standard_check.cjs
 * Optional --corpus <local authorized media/library/app root> counts physical JSON addresses.
 * Optional --ui <neutral WebKit observation JSON> summarizes the template sample, not the whole corpus.
 */
const fs = require("node:fs"), path = require("node:path"), ts = require("typescript");
const arg = name => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1] ?? null; };
const root = path.resolve(arg("--root") ?? path.join(__dirname, "../.."));
const json = p => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
const langs = ["ru", "en"], families = [
  ["prabhupada", "apps/web/src/library", "/prabhupada-books"],
  ["acharya", "apps/web/src/library/acharya", "/acharya-books"],
];
const editions = [], errors = [], counts = { editions: 0, chapters: 0, logicalVerses: 0, openParts: 0, shelves: 4 };
const corpus = arg("--corpus") && path.resolve(arg("--corpus"));
if (corpus && !fs.statSync(corpus).isDirectory()) throw Error("--corpus must be an existing local app directory");
function jsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.isFile() && e.name.endsWith(".json")).map(e=>e.name);
}
function matchesFile(name, key) {
  if (typeof key !== "string") return false;
  const stem=name.slice(0,-5);
  return stem===key || stem===encodeURIComponent(key);
}
// Explicit local authorized input only; output structural counters and identifiers,
// never any translation, commentary, IAST, song or other text.
function localScan(data) {
  const tocPath=path.join(data,"toc.json"), result={toc:false,chapterJson:0,verseJson:0,verifiedChapter:0,verifiedVerse:0,issues:[]};
  const ids=new Map();
  if(fs.existsSync(tocPath))try{
    const t=JSON.parse(fs.readFileSync(tocPath,"utf8"));
    const rows=Array.isArray(t.chapters)?t.chapters:Array.isArray(t.divisions)?t.divisions.flatMap(d=>d.chapters??[]):[];
    for(const c of rows){if(typeof c.id!=="string"||typeof c.number!=="string"||ids.has(c.id)){result.issues.push({kind:"toc-identity"});continue}ids.set(c.id,c.number)}
    result.toc=ids.size>0;
  }catch{result.issues.push({kind:"toc-json"})}
  else result.issues.push({kind:"toc-missing"});
  if(!result.toc&&!result.issues.length)result.issues.push({kind:"toc-empty"});
  const chapters=jsonFiles(path.join(data,"l")),verses=jsonFiles(path.join(data,"v"));result.chapterJson=chapters.length;result.verseJson=verses.length;
  for(const name of chapters)try{
    const d=JSON.parse(fs.readFileSync(path.join(data,"l",name),"utf8")),id=typeof d.id==="string"?d.id:"";
    if(!id.includes(".")||!matchesFile(name,id.slice(id.indexOf(".")+1))||ids.get(id)!==String(d.number))result.issues.push({kind:"chapter-identity",file:name});
    else result.verifiedChapter++;
  }catch{result.issues.push({kind:"chapter-json",file:name})}
  for(const name of verses)try{
    const d=JSON.parse(fs.readFileSync(path.join(data,"v",name),"utf8"));
    if(!matchesFile(name,d.ref)||typeof d.division!=="string"||ids.get(d.division)!==String(d.division_number))result.issues.push({kind:"verse-identity",file:name});
    else result.verifiedVerse++;
  }catch{result.issues.push({kind:"verse-json",file:name})}
  for(const id of ids.keys())if(!chapters.some(n=>matchesFile(n,id.slice(id.indexOf(".")+1))))result.issues.push({kind:"chapter-file-missing",id});
  return result;
}
for (const [family, dir, shelf] of families) {
  const catalog = json(dir + "/catalog.json"), ready = json(dir + "/ready.json");
  const ids = new Map(), slugs = new Set();
  for (const b of catalog.books) {
    if (ids.has(b.id) || slugs.has(b.slug)) errors.push({ rule: "catalog-identity", family, id: b.id });
    ids.set(b.id, b); slugs.add(b.slug);
  }
  for (const lang of langs) for (const [id, v] of Object.entries(ready[lang] ?? {})) {
    const b = ids.get(id);
    if (!b || !/^[a-z0-9-]+$/.test(b.slug ?? "") || !/^[a-f0-9]{10}$/.test(v.rev ?? "") ||
        !Number.isSafeInteger(v.chapters) || v.chapters < 0 || !Number.isSafeInteger(v.verses) || v.verses < 0 ||
        (v.parts !== undefined && (!Number.isSafeInteger(v.parts) || v.parts < 1))) {
      errors.push({ rule: "ready-identity", family, lang, id }); continue;
    }
    const e = { family, lang, id, rev: v.rev, href: (lang === "ru" ? "/ru" : "") + shelf + "/" + b.slug,
      chapters: v.chapters, logicalVerses: v.verses, openParts: v.parts ?? 0, pendingParts: v.soon ?? 0,
      prose: !!v.prose };
    if (corpus) {
      const data = path.join(corpus, id, lang, v.rev);
      e.local = localScan(data);
    }
    editions.push(e); counts.editions++; counts.chapters += e.chapters; counts.logicalVerses += e.logicalVerses; counts.openParts += e.openParts;
  }
}
const sourceFile = "apps/web/src/BookDetailPage.tsx";
const code = fs.readFileSync(path.join(root, sourceFile), "utf8"), tree = ts.createSourceFile(sourceFile, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let ruValues = 0; const quotes = [];
function scanQuotes(n) {
  if (ts.isStringLiteral(n) || ts.isJsxText(n) || ts.isNoSubstitutionTemplateLiteral(n) ||
      [ts.SyntaxKind.TemplateHead, ts.SyntaxKind.TemplateMiddle, ts.SyntaxKind.TemplateTail].includes(n.kind)) {
    const value = n.text ?? n.getText(tree), ru = /[А-Яа-яЁё]/.test(value); if (ru) ruValues++;
    const marks = [...value].filter(c => "«»„“”\"".includes(c));
    const left = marks.filter(c => c === "«").length, right = marks.filter(c => c === "»").length,
      curly = marks.filter(c => "„“”".includes(c)).length, straight = marks.filter(c => c === '"').length;
    if (left + right + curly || ru && straight) {
      let depth = 0, min = 0, max = 0;
      for (const c of marks) { if (c === "«") depth++; if (c === "»") depth--; min = Math.min(min, depth); max = Math.max(max, depth); }
      const line = tree.getLineAndCharacterOfPosition(n.getStart(tree)).line + 1;
      const conditional = ts.isConditionalExpression(n.parent) && n.parent.condition.getText(tree) === 'LANG === "ru"';
      const decoration = conditional && n === n.parent.whenTrue && value === "«";
      const englishOnly = conditional && n === n.parent.whenFalse && value === "“";
      const row = { line, node: ts.SyntaxKind[n.kind], attribute: ts.isJsxAttribute(n.parent) ? n.parent.name.getText(tree) : null,
        ru, left, right, curly, straight, maxDepth: max, decoration, englishOnly };
      quotes.push(row);
      if ((!decoration && (depth || min < 0)) || (!englishOnly && curly && ru) || ru && straight)
        errors.push({ rule: "russian-quotation-marks", line });
    }
  }
  ts.forEachChild(n, scanQuotes);
}
scanQuotes(tree);
const uiPath = arg("--ui"), ui = uiPath ? JSON.parse(fs.readFileSync(uiPath, "utf8")) : null;
if (ui && !Array.isArray(ui)) throw Error("--ui requires an observation array");
const uiRules = {};
for (const row of ui ?? []) for (const [rule, status] of Object.entries(row.rules ?? {})) {
  if (!["pass","fail","na","unverified"].includes(status)) throw Error("unknown observation status");
  const c = uiRules[rule] ?? (uiRules[rule] = { pass:0, fail:0, na:0, unverified:0 }); c[row.ok ? status : "unverified"]++;
}
const sums = quotes.reduce((a,r)=>(a.left+=r.left,a.right+=r.right,a.curly+=r.curly,a.straight+=r.straight,a),{left:0,right:0,curly:0,straight:0});
const output = { scope: "metadata, static quote literals, optional local JSON identities and neutral sample; not a verification of every actual text/URL",
  counts, metadataScopeEstimate: counts.editions + counts.chapters + counts.logicalVerses + counts.openParts + counts.shelves,
  localJsonCounts: corpus ? { editionsWithToc: editions.filter(e=>e.local?.toc).length, chapterFiles: editions.reduce((n,e)=>n+(e.local?.chapterJson??0),0), verseFiles: editions.reduce((n,e)=>n+(e.local?.verseJson??0),0), verifiedChapter: editions.reduce((n,e)=>n+(e.local?.verifiedChapter??0),0), verifiedVerse: editions.reduce((n,e)=>n+(e.local?.verifiedVerse??0),0), structuralIssues: editions.reduce((n,e)=>n+(e.local?.issues.length??0),0) } : null,
  quoteAudit: { file: sourceFile, ruValues, nodes: quotes.length, counts: sums, locations: quotes },
  templateSample: { screens: ui?.length ?? 0, rendered: ui?.filter(x=>x.ok).length ?? 0, rules: uiRules }, metadataErrors: errors, editions };
console.log(JSON.stringify(output,null,2));
process.exitCode = errors.length || (output.localJsonCounts?.structuralIssues ?? 0) ? 1 : 0;
