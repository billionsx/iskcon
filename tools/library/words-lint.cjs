/**
 * Полнота словаря библиотеки: каждая подпись tx("…"), plural(…) и txPlural(…) в файлах, которые попадают в library.html, есть в en.json,
 * с теми же подстановками; русские уточнения ru.json относятся к живым подписям. Запуск: node tools/library/words-lint.cjs
 */
const fs = require("fs"), path = require("path");
let ts; for (const p of ["typescript", "/opt/node-tools/node_modules/typescript"]) try { ts = require(p); break; } catch { /* ищем дальше */ }
if (!ts) { console.log("::warning::нет typescript, словарь не сверен"); process.exit(0); }
const root = path.resolve(__dirname, "../../apps/web/src"), lib = path.join(root, "library"), read = (f) => JSON.parse(fs.readFileSync(path.join(lib, f), "utf8"));
const find = (from, s) => { const b = path.resolve(path.dirname(from), s); for (const e of [".ts", ".tsx", "/index.ts", "/index.tsx", ""]) if (fs.existsSync(b + e) && fs.statSync(b + e).isFile()) return b + e; };
const seen = new Set(), keys = new Map(), queue = [path.join(lib, "main.tsx")];
while (queue.length) {
  const f = queue.pop(); if (!f || seen.has(f) || !/\.tsx?$/.test(f)) continue; seen.add(f);
  const at = path.relative(root, f), src = ts.createSourceFile(f, fs.readFileSync(f, "utf8"), 99, true, f.endsWith("x") ? 4 : 3), put = (n) => n && ts.isStringLiteralLike(n) && /[А-Яа-яЁё]/.test(n.text) && !keys.has(n.text) && keys.set(n.text, at);
  (function walk(n) {
    if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier?.text.startsWith(".") && !n.importClause?.isTypeOnly) queue.push(find(f, n.moduleSpecifier.text));
    if (ts.isCallExpression(n)) {
      const a = n.arguments, name = n.expression.getText(src);
      if (n.expression.kind === ts.SyntaxKind.ImportKeyword && a[0]?.text?.startsWith(".")) queue.push(find(f, a[0].text));
      if (name === "tx") put(a[0]); if (/^(plural|count|txPlural)$/.test(name)) put(a[1]);
    }
    ts.forEachChild(n, walk);
  })(src);
}
const en = read("en.json"), ru = read("ru.json"), bad = [], slots = (s) => [...new Set(s.match(/\{\d\}/g) ?? [])].sort().join();
for (const [k, f] of keys) if (!(k in en)) bad.push(`нет английской подписи: ${JSON.stringify(k)} (${f})`); else if (slots(k) !== slots(en[k])) bad.push(`другие подстановки: ${JSON.stringify(k)}`);
for (const [n, d] of [["en.json", en], ["ru.json", ru]]) for (const k in d) if (!keys.has(k)) bad.push(`${n}: лишняя подпись ${JSON.stringify(k)}`);
for (const k in en) if (/[А-Яа-яЁё—]/.test(en[k])) bad.push(`en.json: русские буквы или тире в «${en[k]}»`);
bad.forEach((x) => console.log("::error::" + x)); console.log(bad.length ? `СЛОВАРЬ: ${bad.length} замечаний` : `СЛОВАРЬ: ${keys.size} подписей, обе стороны полны`); process.exit(bad.length ? 1 : 0);
