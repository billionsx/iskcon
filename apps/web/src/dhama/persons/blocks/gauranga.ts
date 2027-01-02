/** Сборочный переходник П7. Никаких сетевых обращений на странице и копий стихов в Git. */
import { resolveCitation, type ReadVerse } from "../../../library/citation";
import type { Words } from "../heads";
import type { Cite, Scene } from "../kit";

interface Source {
  work: string;
  ref: string;
  part: string;
  ru: string;
  en: string;
}

type Pair = { ru: string; en: string };
type Selection = { ru: { from: string; to: string }; en: { from: string; to: string } };
const marks: Record<string, Selection> = {
  "a1.3": {
    ru: { from: "Господь Чайтанья", to: "шести совершенств." },
    en: { from: "Lord Caitanya", to: "six opulences." }
  },
  "a1.5": {
    ru: { from: "Я склоняюсь", to: "цвет Ее тела." },
    en: { from: "I bow down", to: "Kṛṣṇa Himself." }
  },
  "a7.23": {
    ru: { from: "Везде, где", to: "любовью к Богу." },
    en: { from: "Wherever they", to: "love of Godhead." }
  }
};
const narrator = { ru: "Шрила Кришнадас Кавирадж Госвами", en: "Śrīla Kṛṣṇadāsa Kavirāja Gosvāmī" };
const speakers: Record<string, Pair> = {
  "a3.19": { ru: "Кришна", en: "Kṛṣṇa" },
  "a3.52": { ru: "Карабхаджана Муни в беседе с царём Ними", en: "Karabhājana Muni speaking to King Nimi" },
  "a4.266": { ru: "Кришна", en: "Kṛṣṇa" },
  "a4.267": { ru: "Кришна", en: "Kṛṣṇa" },
  "a4.268": { ru: "Кришна", en: "Kṛṣṇa" }
};

/** Только две открываемые версии. Hindi и Bengali не подменяются английской версией. */
export async function introSources(
  scenes: Scene[], registry: Record<string, Source>, read: ReadVerse
): Promise<Record<string, Cite & { rev: Pair; href: Pair }>> {
  const result: Awaited<ReturnType<typeof introSources>> = {};
  const ids = new Set(scenes.flatMap(s => [...(s.cite ? [s.cite] : []), ...(s.cites ?? [])]));
  for (const id of ids) {
    const src = registry[id];
    if (!src || src.work !== "cc" || src.part !== "translation") throw new Error("П7: неверный источник " + id);
    const load = async (lang: keyof Pair) => {
      const locator = { work: src.work, ref: src.ref, part: "translation" as const };
      const full = await resolveCitation(locator, lang, read);
      if (!full || !full.rev || !full.href || !full.text.trim()) throw new Error("П7: нет стиха " + lang + " " + id);
      if ((lang === "ru") !== /[А-Яа-яЁё]/.test(full.text)) throw new Error("П7: неверный язык " + lang + " " + id);
      const cut = marks[id]?.[lang];
      const focus = cut ? await resolveCitation({ ...locator, ...cut }, lang, read) : full;
      if (!focus || full.rev !== focus.rev || !full.text.includes(focus.text)) throw new Error("П7: выделение " + id);
      return { ...full, key: focus.text };
    };
    const [ru, en] = await Promise.all([load("ru"), load("en")]);
    result[id] = {
      ref: { ru: src.ru.replace(" · ", "\n"), en: src.en.replace(" · ", "\n") } as Words,
      who: (speakers[id] ?? narrator) as Words,
      text: { ru: ru.text, en: en.text } as Words,
      key: { ru: ru.key, en: en.key } as Words,
      bare: /^[«“]/.test(ru.text) || /^[«“]/.test(en.text),
      edition: "bbt",
      rev: { ru: ru.rev, en: en.rev },
      href: { ru: ru.href, en: en.href }
    };
  }
  return result;
}
