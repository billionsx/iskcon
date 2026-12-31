/** Локальный просмотр до загрузки фотографий в хранилище. Запуск из корня через bun tools/dhama/preview-baladeva.ts */
import { mkdtempSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { build } from "../../apps/web/src/dhama/persons/build";
import { HEADS } from "../../apps/web/src/dhama/persons/heads";
import { BLOCKS } from "../../apps/web/src/dhama/persons/kit";
import { blocks } from "../../apps/web/src/dhama/persons/blocks/baladeva-vidyabhushana";
import head from "../../apps/web/src/dhama/persons/content/baladeva-vidyabhushana/record.json";

const root = "apps/web/src/dhama/persons";
const out = mkdtempSync(join(tmpdir(), "baladeva-"));
if (head.status !== "hidden" || HEADS.some(h => h.id === head.id)) throw new Error("Карточка уже подключена. Используйте обычную сборку.");
HEADS.push(head);
Object.assign(BLOCKS, blocks);
build(root, out);
copyFileSync("apps/web/public/who/baladeva.webp", join(out, "baladeva.webp"));
for (const lang of ["en", "ru", "hi", "bn"]) {
  const html = readFileSync(join(out, "persona", head.id, lang + ".html"), "utf8");
  // В черновике один исходник. Не выдаём его за набор разных размеров.
  const preview = html.replace(/ (?:imagesrcset|srcset)="[^"]*baladeva-[^"]*"/g, "")
    .replace(/<link rel="preload" as="image"[^>]*>/g, "")
    .replace(/src="\/media\/persona\/baladeva-vidyabhushana\/baladeva-\d+\.webp"/g, 'src="./baladeva.webp"')
    .replace(/"\/assets\//g, '"./assets/');
  if (!preview.includes('src="./baladeva.webp"') || !preview.includes('noindex')) throw new Error(lang);
  writeFileSync(join(out, lang + ".html"), preview);
}
console.log(out);
