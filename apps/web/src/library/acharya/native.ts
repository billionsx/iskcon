/**
 * Названия и пояснения произведений на хинди и бенгали. Санскритские и бенгальские названия переводятся письмом (../../dhama/translit.ts):
 * новому произведению хватает названия латиницей с диакритикой. Книга, изданная по-английски, остаётся под своим именем.
 * Пояснение (about) берётся по английскому слову из about.hi.json и about.bn.json; нет слова: труд стоит без пояснения, сборка пишет об этом (works.build.ts).
 */
import type { Lang } from "../../dhama/langs";
import { native } from "../../dhama/translit";
import hi from "./about.hi.json";
import bn from "./about.bn.json";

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
export const aboutOf = (x: Named, l: Lang): string | undefined => (!x.about ? undefined : l === "en" || l === "ru" ? x.about[l] : ABOUT[l][x.about.en]);
/** Пояснения, которым не хватает перевода. */
export const missing = (xs: Named[]): string[] => xs.filter((x) => x.about).flatMap((x) => ["hi", "bn"].filter((l) => !ABOUT[l][x.about!.en]).map((l) => `${x.id}: нет пояснения на ${l === "hi" ? "хинди" : "бенгали"} («${x.about!.en}»)`));
