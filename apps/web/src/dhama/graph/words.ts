/**
 * Слово запроса и слово указателя в одном виде. Одна и та же функция работает при сборке сводки и в воркере: разойтись им нельзя.
 *
 * «Кṛṣṇa», «Krishna», «Кришна», «Кришны» дают krisn; «Чайтанья», «Caitanya», «Chaitanya» дают caitan; «Прабхупада», «прабупаду», «Prabhupāda» дают prabupad.
 * Шаги: русское окончание → письмо латиницей → знаки IAST → придыхания, w, y, oo, ee, двойные буквы → гласные на конце.
 * У слова бывает второй вид, без снятия окончания («бхагаватам»): в указатель идут оба.
 */
const RU: Record<string, string> = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "j", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "c", ш: "s", щ: "s", ъ: "", ы: "i", ь: "", э: "e", ю: "iu", я: "ia" };
const END = /(?:иями|ями|ами|иях|ого|его|ому|ему|ыми|ими|ией|иям|ием|ою|ею|ой|ей|ом|ем|ам|ям|ах|ях|ов|ев|ый|ий|ых|их|ым|им|ую|юю|ая|яя|ое|ее|ые|ие|ия|ию|ии)$/;
const CYR = /[а-яё]/;
export const plain = (s: string): string => s.toLowerCase().normalize("NFC").replace(/ё/g, "е");
/** Слова строки. Дефис делит: «Бхагавад-гита» находится и по «гита». */
export const split = (s: string): string[] => plain(s).replace(/['’ʼ`]/g, "").match(/[\p{L}\p{M}]+|\p{N}+/gu) ?? [];

function bone(w: string): string {
  let s = CYR.test(w) ? [...w].map((c) => RU[c] ?? c).join("").replace(/dj/g, "j") : w.normalize("NFD").replace(/r\u0323\u0304?/g, "ri").replace(/l\u0323(?![aeiou])/g, "l").replace(/[sS][\u0301\u0323]/g, "s").replace(/\p{M}/gu, "").normalize("NFC").replace(/sh/g, "s").replace(/ch/g, "c").replace(/oo/g, "u").replace(/ee/g, "i").replace(/ou/g, "u");
  s = s.replace(/w/g, "v").replace(/y/g, "i").replace(/([bdgkptcj])h/g, "$1").replace(/(^|[bcdfgjkpstvmn])r(?=[bcdfgjkpstvmn])/g, "$1ri").replace(/(.)\1+/g, "$1");
  return s;
}
const bare = (s: string): string => { while (s.length > 3 && /[aeiou]$/.test(s)) s = s.slice(0, -1); return s; };
/** Виды одного слова: главный и, если окончание спорное, второй. */
export function forms(w: string): string[] {
  if (/^\p{N}+$/u.test(w)) return [w];
  const out = new Set<string>();
  if (CYR.test(w)) { const t = w.length > 4 ? w.replace(END, "") : w; if (t.length >= 3 && t !== w) out.add(bare(bone(t))); out.add(bare(bone(w))); }
  else { const b = bone(w); out.add(bare(b)); if (w.length > 4 && /[^s]s$/.test(w)) out.add(bare(b.slice(0, -1))); }
  return [...out].filter(Boolean);
}
/** Строка указателя: все виды всех слов. */
export const index = (...parts: (string | undefined | null)[]): string => [...new Set(parts.flatMap((p) => (p ? split(p).flatMap(forms) : [])))].join(" ");

/** Пустые слова запроса: они не отбирают, но и не мешают. */
const STOP = new Set(split("и в во на с со о об от до из за по к ко у не а the a an of in on at to for and by with from что кто где когда как все всё about"));
export interface Term { forms: string[]; raw: string }
export function terms(q: string): Term[] {
  const w = split(q), keep = w.filter((x) => !STOP.has(x));
  return (keep.length ? keep : w).slice(0, 8).map((raw) => ({ raw, forms: forms(raw) }));
}
/** Запрос к FTS5: каждое слово обязательно, последнее ещё и как начало слова. */
export function match(t: Term[], any = false): string {
  const last = t.length - 1, one = (x: Term, i: number) => { const f = x.forms.map((v) => `"${v}"`); if (!/^\d+$/.test(x.raw) && (i === last || x.raw.length > 4)) f.push(...x.forms.filter((v) => v.length > (i === last ? 1 : 3)).map((v) => `"${v}"*`)); return f.length > 1 ? `(${f.join(" OR ")})` : f[0]; };
  return t.map(one).join(any ? " OR " : " AND ");
}
/** Ключи поиска слова с одной ошибкой: само слово и слово без одной буквы. Те же ключи у слов указателя. */
export const near = (w: string): string[] => [...new Set([w, ...Array.from(w, (_c, i) => w.slice(0, i) + w.slice(i + 1))])];
/** Имя без титулов: «Шрила Рупа Госвами» и «Рупа» сходятся. Из одних титулов имя остаётся как есть. */
const TITLE = new Set(split("sri srila srimati srimat srimad his grace holiness divine shri das dasa dasi devi prabhu svami swami goswami gosvami maharaja maharaj mahaprabhu махапрабху thakura thakur acarya acharya babaji lord шри шрила шримати шримад его святейшество милость дас даса даси деви прабху свами госвами махарадж махараджа тхакур ачарья бабаджи господь").flatMap(forms));
export function core(s: string): string { const w = split(s).map((x) => forms(x).slice(-1)[0]), k = w.filter((x) => !TITLE.has(x)); return (k.length ? k : w).join(" "); }
