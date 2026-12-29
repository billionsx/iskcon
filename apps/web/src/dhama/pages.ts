/**
 * Страницы презентации. Слово владельца 29.12.2026 «Да, сделай так» на предложение: «главная становится коротким фильмом о Махабхава Дхаме, а каждая
 * из семи частей целиком открывается на своей странице. Ни один стих не пропадёт».
 *
 * Один список на всех: адреса сайта (routes.ts), превью ссылок (worker.ts), язык и адрес (lang.ts), меню и знаки (course.tsx).
 * id — знак части и её место на главной (#lineage), slug — адрес её страницы: /lineage по-английски и /ru/lineage по-русски.
 */
export interface DhamaPart { id: string; slug: string; label: string; title: [en: string, ru: string]; say: [en: string, ru: string]; image: string }
export const DHAMA_PARTS: readonly DhamaPart[] = [
  { id: "dhama", slug: "about", label: "Что это", title: ["What Mahābhāva Dhāma is", "Что такое Махабхава Дхама"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The bhakti creeper from śraddhā to mahābhāva, two oceans of divine love and the lotus of Navadvīpa.", "Лиана бхакти от шраддхи до махабхавы, два океана любви к Богу и лотос Навадвипы."] },
  { id: "now", slug: "now", label: "Почему сейчас", title: ["Why now", "Почему именно сейчас"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The līlā of Bhagavān is unfolding right now, on this planet. The sages of Śrīmad-Bhāgavatam were waiting for it.", "Лила Бхагавана идёт прямо сейчас, на этой планете. Её ждали мудрецы «Шримад-Бхагаватам»."] },
  { id: "lineage", slug: "lineage", label: "Как дошла до нас", title: ["How this love reached us", "Как эта любовь дошла до нас"], image: "/media/sp/arms-l.webp",
    say: ["An ocean of prema: from Kṛṣṇa to Śrīla Prabhupāda and onward.", "Океан премы: от Кришны до Шрилы Прабхупады и дальше."] },
  { id: "unprecedented", slug: "history", label: "Как проявилась", title: ["How Mahābhāva Dhāma appeared", "Как проявилась Махабхава Дхама"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The story of how Mahābhāva Dhāma appeared, from 2009 to this day.", "История проявления Махабхава Дхамы с 2009 года до наших дней."] },
  { id: "here", slug: "companions", label: "Кто здесь", title: ["Who is here", "Кто здесь"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The companions of Gaurāṅga Mahāprabhu are manifesting once again in this world.", "Спутники Гауранги Махапрабху вновь проявляются в этом мире."] },
  { id: "home", slug: "goloka", label: "Куда ведёт", title: ["Where it leads", "Куда это ведёт"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The soul’s journey home, to Goloka: Vṛndāvana and Māyāpur.", "Путь души домой, на Голоку: Вриндаван и Маяпур."] },
  { id: "everyone", slug: "everyone", label: "К кому обращаемся", title: ["To whom we speak", "К кому мы обращаемся"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["This road is open to all: to every maṭha, every parivāra and every sampradāya.", "Эта дорога открыта всем: каждому матху, каждой париваре и каждой сампрадае."] },
];
export const DHAMA_NAME = "Mahābhāva Dhāma";
/** Слаги всех страниц презентации, кроме главной. */
export const DHAMA_SLUGS: readonly string[] = [...DHAMA_PARTS.map((x) => x.slug), "movement"];
/** /lineage, /ru/lineage → { slug, ru }; чужой адрес → null. */
export function dhamaPage(path: string): { slug: string; ru: boolean } | null {
  const m = /^(\/ru)?\/([a-z-]+)\/?$/.exec(path); return m && DHAMA_SLUGS.includes(m[2]) ? { slug: m[2], ru: !!m[1] } : null;
}
