/** Локальный просмотр до загрузки фотографий в хранилище. Запуск из корня через bun tools/dhama/preview-vishvanatha.ts */
import { mkdtempSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { build } from "../../apps/web/src/dhama/persons/build";
import { HEADS } from "../../apps/web/src/dhama/persons/heads";
import { BLOCKS, type Work } from "../../apps/web/src/dhama/persons/kit";
import inventory from "../../docs/dhama/acharya-heritage-inventory.json";
import shelf from "../../apps/web/src/library/acharya/works.json";
import { blocks } from "../../apps/web/src/dhama/persons/blocks/vishvanatha-chakravarti";
import head from "../../apps/web/src/dhama/persons/content/vishvanatha-chakravarti/record.json";

const root = "apps/web/src/dhama/persons";
const out = mkdtempSync(join(tmpdir(), "vishvanatha-"));
if (head.status !== "hidden" || HEADS.some(h => h.id === head.id)) throw new Error("Карточка уже подключена. Используйте обычную сборку.");
HEADS.push(head);
// До регистрации нового автора в общем каталоге наполняем существующий works-блок только в процессе локального просмотра.
// Публикация произведений и открытые ссылки требуют проверки текстов; спорные записи остаются в источниковом реестре.
const author = inventory.authors.find(a => a.id === head.id);
if (!author) throw new Error("Нет реестра наследия");
const reviewed = author.works.filter(w => ["edition", "bibliographic"].includes(w.evidence));
if (!reviewed.length || (shelf.works as unknown as Work[]).some(w => w.by === "vct")) throw new Error("Пустой или дублированный каталог");
(shelf.works as unknown as Work[]).push(...reviewed.map(w => ({
  id: w.id, by: "vct", kind: w.kind, title: { en: w.title.iast, ru: w.title.ru },
  lang: ["sa"], href: "", open: false, ...("in" in w && typeof w.in === "string" ? { in: w.in } : {}),
})));
Object.assign(BLOCKS, blocks);
build(root, out);
copyFileSync("apps/web/public/media/vrindavan.webp", join(out, "vrindavan.webp"));
for (const lang of ["en", "ru", "hi", "bn"]) {
  const html = readFileSync(join(out, "persona", head.id, lang + ".html"), "utf8");
  // В черновике один исходник. Не выдаём его за набор разных размеров.
  const preview = html.replace(/ (?:imagesrcset|srcset)="[^"]*vrindavan-[^"]*"/g, "")
    .replace(/<link rel="preload" as="image"[^>]*>/g, "")
    .replace(/src="\/media\/persona\/vishvanatha-chakravarti\/vrindavan-\d+\.webp"/g, 'src="./vrindavan.webp"')
    .replace(/"\/assets\//g, '"./assets/');
  if (!preview.includes('src="./vrindavan.webp"') || !preview.includes('noindex') || !preview.includes('class="wk-group"')) throw new Error(lang);
  writeFileSync(join(out, lang + ".html"), preview);
}
console.log(out);
