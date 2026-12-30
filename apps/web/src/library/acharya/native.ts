/**
 * Названия и пояснения произведений на хинди и бенгали. Санскритские и бенгальские названия переводятся письмом (../../dhama/translit.ts):
 * новому произведению хватает названия латиницей с диакритикой. Книга, изданная по-английски, остаётся под своим именем.
 * Пояснение (about) берётся по английскому слову из about.hi.json и about.bn.json; нет слова: труд стоит без пояснения, сборка пишет об этом (works.build.ts).
 */
import { MONTHS, type Lang } from "../../dhama/langs";
import { native } from "../../dhama/translit";
import hi from "./about.hi.json";
import bn from "./about.bn.json";
import source from "./source.json";

interface Named { id: string; lang?: string[]; title: { en: string; ru: string }; about?: { en: string; ru: string } }
/** Описательные названия: это не имя книги, а слова о ней, поэтому они переводятся. */
const SAID: Record<string, [string, string]> = {
  "speech-on-gautama": ["गौतम पर भाषण", "গৌতম সম্বন্ধে ভাষণ"],
  "thakur-haridas-verses-on-the-samadhi": ["ठाकुर हरिदास (समाधि पर खुदे छन्द)", "ঠাকুর হরিদাস (সমাধির উপর খোদিত পদ্য)"],
  "review-of-nitya-rupa-samsthapanam": ["नित्यरूपसंस्थापनम् की समीक्षा", "নিত্যরূপসংস্থাপনম্‌-এর সমালোচনা"],
  "bala-krsna-sahasra-nama-and-three-other-nama-sto": ["बालकृष्ण-सहस्रनाम और अन्य तीन नाम-स्तोत्र", "বালকৃষ্ণ-সহস্রনাম ও আরও তিনটি নাম-স্তোত্র"],
  "sri-sajjana-tosani-volumes-18-to-24": ["श्री सज्जनतोषणी, खण्ड 18 से 24", "শ্রীসজ্জনতোষণী, খণ্ড 18 থেকে 24"],
  "hari-bhakti-kalpa-latika-second-edition-1931": ["हरिभक्ति-कल्पलतिका, द्वितीय संस्करण, 1931", "হরিভক্তিকল্পলতিকা, দ্বিতীয় সংস্করণ, 1931"],
  "vedanta-sutra-notes": ["वेदान्त-सूत्र, टिप्पणियाँ", "বেদান্ত-সূত্র, টীকা"],
  "bst-je-dike-batasa": ["ये दिके बातास", "যে দিকে বাতাস"],
  "bhek-dharana": ["भेक धारण", "ভেক ধারণ"],
  "diary": ["दैनन्दिनी", "দিনলিপি"],
  "harmonist-1930-1": ["व्यास-पूजा का प्रत्युत्तर", "ব্যাসপূজার প্রতিভাষণ"],
  "harmonist-1930-2": ["अध्यक्षीय भाषण, श्रीधाम-प्रचारिणी सभा", "সভাপতির অভিভাষণ, শ্রীধাম-প্রচারিণী সভা"],
  "harmonist-1930-3": ["अध्यक्षीय भाषण, 24 अक्टूबर 1930", "সভাপতির অভিভাষণ, 24 অক্টোবর 1930"],
  "harmonist-1930-4": ["आध्यात्मिक सम्मेलन में अध्यक्षीय भाषण", "পারমার্থিক সম্মেলনে সভাপতির অভিভাষণ"],
  "harmonist-letter-1927": ["पत्र, सितंबर 1927", "পত্র, সেপ্টেম্বর 1927"],
  "jagannatha-dasa-amalajoda-kirtana": ["आमलाजोड़ा का कीर्तन", "আমলাজোড়ার কীর্তন"],
  "jagannatha-dasa-mayapura-temples": ["मायापुर के मन्दिरों के विषय में", "মায়াপুরের মন্দির সম্বন্ধে"],
  "jagannatha-dasa-garden": ["बगीचे की सेवा के विषय में", "বাগানের সেবা সম্বন্ধে"],
};
/** Написаны по-английски, а имя санскритское. */
const SANSKRIT = ["saragrahi-vaisnava", "nama-bhajana"];
const ABOUT = { hi, bn } as Record<string, Record<string, string>>;

/** Имя осталось латиницей: книга издана по-английски. */
export const latin = (x: Named): boolean => x.lang?.length === 1 && x.lang[0] === "en" && !SAID[x.id] && !SANSKRIT.includes(x.id);
export function titleOf(x: Named, l: Lang): string {
  if (l === "en" || l === "ru") return x.title[l];
  return SAID[x.id]?.[l === "hi" ? 0 : 1] ?? (latin(x) ? x.title.en : native(x.title.en.replace(/\. /g, ": "), l));
}
export function aboutOf(x: Named, l: Lang): string | undefined {
  if (!x.about || l === "en" || l === "ru") return x.about?.[l as "en" | "ru"];
  /* Пояснение, которое по-русски переводит санскритское название, на хинди и бенгали часто то же самое название: второй раз не пишется. */
  const says = ABOUT[l][x.about.en], bare = (s: string) => s.replace(/[-\s‌]/g, ""); return says && bare(says) === bare(titleOf(x, l)) ? undefined : says;
}
/** Пояснения, которым не хватает перевода. */
export const missing = (xs: Named[]): string[] => xs.filter((x) => x.about).flatMap((x) => ["hi", "bn"].filter((l) => !ABOUT[l][x.about!.en]).map((l) => `${x.id}: нет пояснения на ${l === "hi" ? "хинди" : "бенгали"} («${x.about!.en}»)`));

const MONTH: Record<string, number> = Object.fromEntries("January February March April May June July August September October November December".split(" ").map((x, i) => [x, i]));
/** Части строк о журнале, издании и находке текста: source.json, ключ английский. */
const SOURCE = source as unknown as Record<string, [string, string]>;
/** Где напечатано, раздел, дата и примечание на хинди и бенгали: строка собирается из частей. Санскритское имя без записи в source.json переводится письмом. */
export function saidOf(p: { en: string; ru: string }, l: Lang): string {
  if (l === "en" || l === "ru") return p[l];
  const at = l === "hi" ? 0 : 1, name = (s: string) => /[āīūṛṣṇṭḍśṁ]/.test(s) && !/[,.;:]|(?:^| )(?:the|of|in|by|on|at|with|and|or|edition|Mission) ?/i.test(s), one = (s: string): string | null => {
    if (SOURCE[s]) return SOURCE[s][at]; if (/^\d{4}(?: \(\d+\))?$/.test(s)) return s;
    let m = /^(\d{1,2} )?([A-Z][a-z]+) (\d{4})$/.exec(s); if (m && m[2] in MONTH) return `${m[1] ?? ""}${MONTHS[l]![MONTH[m[2]]]} ${m[3]}`;
    m = /^volume (\d+)$/.exec(s); if (m) return `${["खण्ड", "খণ্ড"][at]} ${m[1]}`;
    m = /^issues? (\d+)(?: (and|to) (\d+))?$/.exec(s); if (m) return `${["अंक", "সংখ্যা"][at]} ${m[1]}${m[2] ? (m[2] === "to" ? "–" : [" और ", " ও "][at]) + m[3] : ""}`;
    m = /^(First edition(?: of the translation)?): (\d{4})$/.exec(s); if (m) return `${SOURCE[m[1]][at]}: ${m[2]}`;
    m = /^([^\d]+?) (\d+)$/.exec(s); if (m && name(m[1])) return `${native(m[1], l)} ${m[2]}`;
    return name(s) ? native(s, l) : /^[\d ,–-]+$/.test(s) ? s : null;
  };
  const walk = (s: string): string | null => {
    const hit = one(s); if (hit !== null) return hit;
    for (const sep of [". ", "; ", ", "]) for (let i = s.indexOf(sep); i > 0; i = s.indexOf(sep, i + 1)) { const a = one(s.slice(0, i)), b = a !== null ? walk(s.slice(i + sep.length)) : null; if (a !== null && b !== null) return a + (sep === ". " ? "। " : sep) + b; }
    return null;
  };
  return walk(p.en) ?? p.en;
}
/** Строки, которые saidOf не разобрал: остались по-английски. */
export const unsaid = (ps: { en: string; ru: string }[]): string[] => [...new Set(ps.map((p) => p.en))].filter((en) => /[a-z]/.test(en) && saidOf({ en, ru: en }, "hi") === en && !SOURCE[en]);
