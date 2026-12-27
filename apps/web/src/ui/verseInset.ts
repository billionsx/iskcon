/**
 * Санскритский стих внутри комментария.
 *
 * В книгах стих-вставка набран отдельными строками, но в тексте базы он слипся с прозой с обеих сторон:
 * «…в „Вишну-пуране“ (6.7.61):вишн̣у-ш́актих̣ пара̄ прокта̄⏎…⏎тр̣тӣйа̄ ш́актир ишйатеМудрецы разделили…».
 * Читалка к тому же сливала строки стиха в одну. Здесь текст делится на куски: проза и стих — чтобы стих
 * стоял отдельным блоком, строка под строкой. Содержание не меняется — только разрывы.
 */
export type Piece = { kind: "prose" | "verse"; text: string };

const MARK = /[\u0300-\u036f]/;
const marks = (s: string) => (s.match(/[\u0300-\u036f]/g) || []).length;
/** Строка транслитерации: диакритики много, кавычек-ёлочек нет. */
// Проза, густая санскритскими словами («Са̄на̄и — это медный духовой инструмент…»), начинается с заглавной — стих нет.
const isTranslit = (s: string) => { const t = s.trim(); return t.length > 3 && !/^[А-ЯЁ]/.test(t) && !/[«»]/.test(t) && marks(t) / t.length > 0.035; };

export function splitInsets(raw: string): Piece[] {
  const text = (raw || "").replace(/\r/g, "")
    // «…сказано:нӯнам̇ праматтах̣…» — двоеточие, за которым без пробела идёт строчная буква
    .replace(/:(?=[а-яё])/g, ":\n")
    // «…он занимает.киба̄ випра, киба̄ нйа̄сӣ…» — то же после точки, если дальше идёт слово с диакритикой
    .replace(/([.!?»)])(?=[а-яё][^\s]{0,30}[\u0300-\u036f])/g, "$1\n");
  const verseLike = (t: string) => t.length < 80 && /^[а-яё‘’'(]/.test(t) && !/[.!?«»]/.test(t);
  const lines: string[] = [];
  let prevVerse = false;
  for (const line of text.split("\n")) {
    // «…ш́актир ишйатеМудрецы разделили…» — конец стиха прилип к началу прозы. Голова строки — стих, если в ней
    // диакритика или (у строки без диакритики) выше стояла строка стиха.
    const m = line.match(/^(.*?[а-яё\u0300-\u036f’'])(?=[А-ЯЁ«„])/);
    const head = m ? m[1] : "";
    if (m && head.length < line.length && (isTranslit(head) || (prevVerse && verseLike(head.trim())))) {
      lines.push(head, "", line.slice(head.length)); prevVerse = false;
    } else { lines.push(line); prevVerse = isTranslit(line) || (prevVerse && verseLike(line.trim())); }
  }
  const out: Piece[] = [];
  let verse: string[] = [];
  const flush = () => { if (verse.length) { out.push({ kind: "verse", text: verse.join("\n") }); verse = []; } };
  // строка стиха без диакритики («бхаджанн апакво ’тха патет тато йади»): короткая, со строчной, без точек —
  // стихом её делает соседство со строкой транслитерации
  for (let k = 0; k < lines.length; k++) {
    const line = lines[k];
    if (!line.trim()) { flush(); continue; }
    if (isTranslit(line) || (verseLike(line.trim()) && (verse.length > 0 || (k + 1 < lines.length && isTranslit(lines[k + 1]))))) { verse.push(line.trim()); continue; }
    flush();
    out.push({ kind: "prose", text: line.trim() });
  }
  flush();
  return out;
}

/** То же одной строкой с разрывами — для мест, где текст выводится как есть (white-space: pre-line). */
export function withInsetBreaks(raw: string): string {
  return splitInsets(raw).map((p) => p.text).join("\n");
}
