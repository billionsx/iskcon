/**
 * Санскрит и бенгали из латиницы с диакритикой в деванагари и бенгальское письмо: имена, названия произведений, строки песен.
 * Запись латиницей у нас побуквенная, поэтому перевод письма точный и отдельного списка не требует. Слова других языков сюда не давать.
 */
import type { Lang } from "./langs";

type Script = { v: Record<string, [string, string]>; c: Record<string, string>; stop: string; nasal: string; visarga: string; moon: string };
const HI: Script = {
  v: { a: ["अ", ""], ā: ["आ", "ा"], i: ["इ", "ि"], ī: ["ई", "ी"], u: ["उ", "ु"], ū: ["ऊ", "ू"], ṛ: ["ऋ", "ृ"], ṝ: ["ॠ", "ॄ"], ḷ: ["ऌ", "ॢ"], e: ["ए", "े"], ai: ["ऐ", "ै"], o: ["ओ", "ो"], au: ["औ", "ौ"] },
  c: { k: "क", kh: "ख", g: "ग", gh: "घ", ṅ: "ङ", c: "च", ch: "छ", j: "ज", jh: "झ", ñ: "ञ", ṭ: "ट", ṭh: "ठ", ḍ: "ड", ḍh: "ढ", ṇ: "ण", t: "त", th: "थ", d: "द", dh: "ध", n: "न", p: "प", ph: "फ", b: "ब", bh: "भ", m: "म", y: "य", ẏ: "य", r: "र", l: "ल", v: "व", w: "व", ś: "श", ṣ: "ष", s: "स", h: "ह", ṟ: "ड़" },
  stop: "्", nasal: "ं", visarga: "ः", moon: "ँ",
};
const BN: Script = {
  v: { a: ["অ", ""], ā: ["আ", "া"], i: ["ই", "ি"], ī: ["ঈ", "ী"], u: ["উ", "ু"], ū: ["ঊ", "ূ"], ṛ: ["ঋ", "ৃ"], ṝ: ["ৠ", "ৄ"], ḷ: ["ঌ", "ৢ"], e: ["এ", "ে"], ai: ["ঐ", "ৈ"], o: ["ও", "ো"], au: ["ঔ", "ৌ"] },
  c: { k: "ক", kh: "খ", g: "গ", gh: "ঘ", ṅ: "ঙ", c: "চ", ch: "ছ", j: "জ", jh: "ঝ", ñ: "ঞ", ṭ: "ট", ṭh: "ঠ", ḍ: "ড", ḍh: "ঢ", ṇ: "ণ", t: "ত", th: "থ", d: "দ", dh: "ধ", n: "ন", p: "প", ph: "ফ", b: "ব", bh: "ভ", m: "ম", y: "য", ẏ: "য়", r: "র", l: "ল", v: "ব", w: "ব", ś: "শ", ṣ: "ষ", s: "স", h: "হ", ṟ: "ড়" },
  stop: "্", nasal: "ং", visarga: "ঃ", moon: "ঁ",
};
const VOWEL = /^(?:ai|au|[aāiīuūṛṝḷeo])/, CONS = /^(?:kh|gh|ch|jh|ṭh|ḍh|th|dh|ph|bh|[kgṅcjñṭḍṇtdnpbmyẏrlvwśṣshṟ])/;

/** Слово или строка целиком. Знаки, цифры и пробелы остаются как есть. */
export function native(latin: string, lang: Lang): string {
  if (lang !== "hi" && lang !== "bn") return latin;
  const S = lang === "hi" ? HI : BN; let s = latin.normalize("NFC").toLowerCase().replace(/m̐/g, "\u0303").replace(/ṃ/g, "ṁ").replace(/r̥/g, "ṛ").replace(/([kgcjṭḍtpb])-(?=[kgcjṭḍtdpbśṣshyrvlnm])/g, "$1").replace(/d-(?=[kgṭḍtdpbśṣshyrvlnm])/g, "d"), out = "", held = false, vowel = false;
  s = s.normalize("NFD").replace(/([aeiou])(\u0304?)\u0303/g, "$1$2\ue000").replace(/\u0303/g, "\ue000").normalize("NFC").replace(/n\ue000/g, "ñ");
  /* сандхи, записанные раздельно, и «шриман» с немой н */
  s = s.replace(/catur-/g, "catur").replace(/gurv-/g, "gurv").replace(/([oi])r (?=a[sṣ]t|a[sṣ]ṭ)/g, "$1r").replace(/(śrīma)n(?= )/g, "$1n\ue001").replace(/(^|[ ,])(na|baḍa)i(?=$|[ ,])/g, "$1$2|i");
  s = s.replace(/(^|[^a-zāīūṛśṣṭḍṇṅñ])([hl]a)i(?=[tyblnc](?!uk|av))/g, "$1$2|i");   // হইতে, লইয়া: это не двугласная «ай»
  while (s) {
    const v = VOWEL.exec(s)?.[0], c = v ? undefined : CONS.exec(s)?.[0];
    if (v) { out += held ? S.v[v][1] : S.v[v][0]; held = false; vowel = true; s = s.slice(v.length); continue; }
    if (c) {
      const rest = s.slice(c.length), open = VOWEL.test(rest); let sign = S.c[c];
      if (held) out += S.stop;
      /* между гласными: ड़ и ড়, а бенгальская «й» пишется য় */
      if (!held && vowel && open && (c === "ḍ" || c === "ḍh")) sign += lang === "hi" ? "़" : "়";
      if (!held && vowel && lang === "bn" && c === "y" && !/^(?:y|uga(?!l)|ogy|ajñ|ukt|auvan|ātr|antr|aśo|āmun)/.test(rest)) sign += "়";
      /* носовой перед согласной того же ряда на хинди пишется точкой: गौरांग, पंच */
      if (lang === "hi" && !held && ((c === "ṅ" && /^[kg]/.test(rest)) || (c === "ñ" && /^[cj]/.test(rest)))) { out += S.nasal; vowel = false; s = rest; continue; }
      if (lang === "bn" && c === "t" && !open && !/^(?:th?|[nmyrvw])/.test(rest) && !held) { out += "ৎ"; vowel = false; s = rest; continue; }
      out += sign; held = true; vowel = false; s = rest;
      if (!open && !CONS.test(rest)) { if (/^[mtdk]$/.test(c) || rest[0] === "\ue001") out += S.stop; held = false; }
      continue;
    }
    const x = s[0]; s = s.slice(1); if (x === "|" && /^i/.test(s)) { held = false; vowel = true; continue; }
    if (x === "ṁ") out += S.nasal; else if (x === "ḥ") out += S.visarga; else if (x === "\ue001") continue; else if (x === "\ue000") { out += S.moon; continue; } else out += x;
    held = false; if (!/[’'‘]/.test(x)) vowel = false;
  }
  return (lang === "bn" ? out.replace(/শ্রী[ -](?=\S)/g, "শ্রী") : out).normalize("NFC");
}
