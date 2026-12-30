/* PDF книги на хинди и бенгали: node tools/dhama/book_pdf.mjs <страница.html> <книга.pdf>. Зовёт book_files.py; PLAYWRIGHT — папка node_modules с playwright-core, CHROME — файл Chrome. */
import { pathToFileURL } from "node:url";
const [from, to] = process.argv.slice(2), { chromium } = await import(pathToFileURL(`${process.env.PLAYWRIGHT}/playwright-core/index.mjs`).href);
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox"] }), p = await b.newPage();
await p.goto(pathToFileURL(from).href); await p.evaluate(() => document.fonts.ready); await p.pdf({ path: to, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true }); await b.close();
