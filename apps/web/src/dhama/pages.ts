/**
 * Страницы презентации. Слово владельца 29.12.2026 «Да, сделай так» на предложение: «главная становится коротким фильмом о Махабхава Дхаме, а каждая
 * из семи частей целиком открывается на своей странице. Ни один стих не пропадёт».
 *
 * Здесь единственный список страниц сайта. Из него строятся верхнее меню, строка страницы, переход к следующей и указатель внизу (menu/menu.ts), адреса
 * (routes.ts), превью ссылок (worker.ts), язык и адрес (lang.ts). Новая страница — строка в SITE_PAGES, больше нигде ничего править не нужно.
 * Порядок описан в CLAUDE.md, проверяет tools/dhama/site_links.cjs.
 *
 * id — знак части и её место на главной (#lineage), slug — адрес её страницы: /lineage по-английски и /ru/lineage по-русски.
 */
import { isOpen, langAt, noteSlugs, say, type Lang, type Pair } from "./langs";
import { ABOUT_OPEN } from "../library/about/availability";
export type { Pair };
/** name — имя в меню, строке страницы и подвале. Семь имён утверждены владельцем 29.12.2026: «Да, ставь названия». */
export interface DhamaPart { id: string; slug: string; label: string; name: Pair; title: Pair; say: Pair; image: string }
export const DHAMA_PARTS: readonly DhamaPart[] = [
  { id: "dhama", slug: "about", label: "Махабхава Дхама", name: ["Mahābhāva Dhāma", "Махабхава Дхама"], title: ["What Mahābhāva Dhāma is", "Что такое Махабхава Дхама"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The bhakti creeper from śraddhā to mahābhāva, two oceans of divine love and the lotus of Navadvīpa.", "Лиана бхакти от шраддхи до махабхавы, два океана любви к Богу и лотос Навадвипы."] },
  { id: "now", slug: "now", label: "Гауранга Лила", name: ["Gaurāṅga Līlā", "Гауранга Лила"], title: ["Why now", "Почему именно сейчас"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The līlā of Bhagavān is unfolding right now, on this planet. The sages of Śrīmad-Bhāgavatam were waiting for it.", "Лила Бхагавана идёт прямо сейчас, на этой планете. Её ждали мудрецы «Шримад-Бхагаватам»."] },
  { id: "lineage", slug: "lineage", label: "Парампара", name: ["Paramparā", "Парампара"], title: ["How this love reached us", "Как эта любовь дошла до нас"], image: "/media/sp/arms-l.webp",
    say: ["An ocean of prema: from Kṛṣṇa to Śrīla Prabhupāda and onward.", "Океан премы: от Кришны до Шрилы Прабхупады и дальше."] },
  { id: "unprecedented", slug: "history", label: "История", name: ["History", "История"], title: ["How Mahābhāva Dhāma appeared", "Как проявилась Махабхава Дхама"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The story of how Mahābhāva Dhāma appeared, from 2009 to this day.", "История проявления Махабхава Дхамы с 2009 года до наших дней."] },
  { id: "here", slug: "companions", label: "Личности", name: ["Personalities", "Личности"], title: ["Who is here", "Кто здесь"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The companions of Gaurāṅga Mahāprabhu are manifesting once again in this world.", "Спутники Гауранги Махапрабху вновь проявляются в этом мире."] },
  { id: "home", slug: "goloka", label: "Голока", name: ["Goloka", "Голока"], title: ["Where it leads", "Куда это ведёт"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The soul’s journey home, to Goloka: Vṛndāvana and Māyāpur.", "Путь души домой, на Голоку: Вриндаван и Маяпур."] },
  { id: "everyone", slug: "everyone", label: "Сампрадаи", name: ["Sampradāyas", "Сампрадаи"], title: ["To whom we speak", "К кому мы обращаемся"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["This road is open to all: to every maṭha, every parivāra and every sampradāya.", "Эта дорога открыта всем: каждому матху, каждой париваре и каждой сампрадае."] },
];
export const DHAMA_NAME = "Mahābhāva Dhāma";

/** Раздел сайта: пункт верхнего меню. Семь частей презентации и «Книги». slug — страница, которая открывается с этого пункта. */
export interface Section { id: string; slug: string; name: Pair; title: Pair; spa: boolean }
export const SECTIONS: readonly Section[] = [
  ...DHAMA_PARTS.map((x) => ({ id: x.id, slug: x.slug, name: x.name, title: x.title, spa: true })),
  { id: "books", slug: "prabhupada-books", name: ["Books", "Книги"], title: ["Books by Śrīla Prabhupāda", "Книги Шрилы Прабхупады"], spa: false },
];
/** Страница внутри раздела. */
export interface SitePage {
  /** Адрес на английском без первой черты; по-русски перед ним стоит /ru. */
  slug: string;
  /** Раздел, в котором она стоит: id из SECTIONS. Порядок строк — порядок чтения внутри раздела. */
  under: string;
  name: Pair;
  /** Другие разделы, где о ней тоже уместно напомнить. */
  near?: readonly string[];
  /** Открывается внутри презентации без перезагрузки. */
  spa?: true;
  /** Служебная: есть в меню раздела и в указателе, но не в переходах «Дальше». */
  minor?: true;
}
/** Все ступени от шраддхи до махабхавы на своей странице (levels.tsx; слово владельца 31.12.2026). Короткий адрес /mahabhava занят: он открывает главную. */
export const LEVELS = "what-is-mahabhava";
/** Хронология Парампары со всеми источниками (chrono/): страница, открытая сразу на 14 вариантах языков. */
export const CHRONO = "parampara-chronology";
export const SITE_PAGES: readonly SitePage[] = [
  { slug: LEVELS, under: "dhama", name: ["What mahābhāva is", "Что такое махабхава"], near: ["now", "home"], spa: true },
  { slug: CHRONO, under: "lineage", name: ["The chronology of the paramparā", "Хронология Парампары"], near: ["now"] },
  { slug: "jagannatha-das-babaji", under: "lineage", name: ["Śrīla Jagannātha dāsa Bābājī Mahārāja", "Шрила Джаганнатха дас Бабаджи Махарадж"] },
  { slug: "bhaktivinoda", under: "lineage", name: ["Śrīla Bhaktivinoda Ṭhākura", "Шрила Бхактивинода Тхакур"], near: ["now"] },
  { slug: "gaurakishora-das-babaji", under: "lineage", name: ["Śrīla Gaurakiśora dāsa Bābājī Mahārāja", "Шрила Гаура Кишора дас Бабаджи Махарадж"] },
  { slug: "bhaktisiddhanta", under: "lineage", name: ["Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura Prabhupāda", "Шрила Бхактисиддханта Сарасвати Тхакур Прабхупада"], near: ["now"] },
  { slug: "srila-prabhupada", under: "lineage", name: ["Śrīla Prabhupāda", "Шрила Прабхупада"], near: ["now", "books", "everyone"] },
  { slug: "movement", under: "lineage", name: ["Śrīla Prabhupāda and ISKCON", "Шрила Прабхупада и ИСККОН"], near: ["dhama", "unprecedented", "everyone", "books"], spa: true },
  ...noteSlugs.map(slug => ({ slug: "dasa/" + slug, under: "unprecedented", name: ["dāsa", "dāsa"] as Pair, minor: true as const })),
  { slug: "dasa", under: "unprecedented", name: ["dāsa", "dāsa"], near: ["books"] },
  { slug: "disciples", under: "lineage", name: ["Disciples of Śrīla Prabhupāda", "Ученики Шрилы Прабхупады"] },
  { slug: "praudha-maya", under: "here", name: ["Prauḍhā Māyā Devī and Vṛddha Śiva", "Праудха Майя Деви и Вриддха Шива"], near: ["now", "unprecedented"] },
  { slug: "ramananda-ray", under: "here", name: ["Śrīla Rāmānanda Rāya", "Шрила Рамананда Рай"] },
  { slug: "s-class", under: "books", name: ["To Heaven in an S-Class", "В рай на S-class’e"], near: ["unprecedented"] },
  { slug: "gauranga-book", under: "books", name: ["GAURANGA! The book", "Книга GAURANGA!"], near: ["dhama", "home"] },
  { slug: "gauranga-book/read", under: "books", name: ["Read GAURANGA!", "Читать GAURANGA!"], minor: true },
  { slug: "prabhupada-books/search", under: "books", name: ["Search the books", "Поиск по книгам"], minor: true },
  { slug: "prabhupada-books/favorites", under: "books", name: ["Favorites", "Избранное"], minor: true },
  { slug: "prabhupada-books/notes", under: "books", name: ["Notes", "Заметки"], minor: true },
  { slug: "acharya-books", under: "books", name: ["Books by Śrīla Bhaktivinoda Ṭhākura and Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura Prabhupāda", "Книги Шрилы Бхактивиноды Тхакура и Шрилы Бхактисиддханты Сарасвати Тхакура Прабхупады"], near: ["lineage"] },
  ...(ABOUT_OPEN ? [{ slug: "books-about-prabhupada", under: "books", name: ["Books about Śrīla Prabhupāda", "Книги о Шриле Прабхупаде"] as Pair, near: ["lineage"] }] : []),
  { slug: "acharya-books/works", under: "books", name: ["All works of the acharyas", "Все труды ачарьев"], near: ["lineage"], minor: true },
];
export const sitePage = (slug: string): SitePage | undefined => SITE_PAGES.find((x) => x.slug === slug);
/** Страницы раздела по порядку, без служебных. */
export const pagesOf = (id: string): SitePage[] => SITE_PAGES.filter((x) => x.under === id && !x.minor);
/** Раздел, которому принадлежит адрес. */
export const sectionOf = (slug: string): Section | undefined => { const under = SITE_PAGES.find((x) => x.slug === slug)?.under; return SECTIONS.find((x) => x.slug === slug || x.id === under); };
/** Все страницы в порядке чтения: раздел, за ним его страницы. С последней дорога ведёт на главную. */
export const SITE_ORDER: readonly { slug: string; name: Pair; spa: boolean }[] = SECTIONS.flatMap((s) => [{ slug: s.slug, name: s.title, spa: s.spa }, ...pagesOf(s.id).map((p) => ({ slug: p.slug, name: p.name, spa: !!p.spa }))]);

/** Слаги страниц, которые открываются внутри презентации, кроме главной. */
export const DHAMA_SLUGS: readonly string[] = SITE_ORDER.filter((x) => x.spa).map((x) => x.slug);
/** /lineage, /ru/lineage, /hi/lineage → { slug, lang }; чужой адрес и страница, которой на этом языке ещё нет, → null. */
export function dhamaPage(path: string): { slug: string; lang: Lang } | null {
  const [lang, slug] = langAt(path); return DHAMA_SLUGS.includes(slug) && isOpen(lang, slug) ? { slug, lang } : null;
}
/** Главная на одном из языков: /, /ru, /hi, /bn. */
export const isHome = (path: string): boolean => { const [lang, slug] = langAt(path); return slug === "" && isOpen(lang, ""); };
/** Имя главной и одна строка о ней: заголовок страницы и карточка ссылки. */
export const HOME_CARD: { name: Pair; say: Pair } = {
  name: ["Mahābhāva Dhāma", "Махабхава Дхама"],
  say: ["A small traveling temple where two oceans of divine love meet: the pastimes of Śrīmatī Rādhārāṇī and Kṛṣṇa and the pastimes of Gaurāṅga Mahāprabhu.", "Маленький странствующий храм, где встречаются два океана любви к Богу: игры Шримати Радхарани и Кришны и игры Гауранги Махапрабху."],
};
/** Строка о странице внутри презентации, которая не из семи частей. */
export const MOVEMENT_SAY: Pair = ["Mahābhāva Dhāma is a humble offering of ISKCON devotees to Śrīla Prabhupāda, the Ācārya of the unprecedented wave of Gaurāṅga-līlā.", "Махабхава Дхама — смиренное подношение преданных ИСККОН Шриле Прабхупаде, Ачарье беспрецедентной волны Гауранга Лилы."];
/** Строка о странице ступеней: она стоит под заголовком и в карточке ссылки. */
export const LEVELS_SAY: Pair = ["Mahābhāva is the highest expression of ecstatic love. Every stage of bhakti from śraddhā to mahābhāva, with the words of Śrī Caitanya-caritāmṛta.", "Махабхава — высшее проявление экстатической любви. Все ступени бхакти от шраддхи до махабхавы словами «Шри Чайтанья Чаритамриты»."];
/** Строка о странице презентации по её адресу. */
export const sayOf = (slug: string): Pair => DHAMA_PARTS.find((x) => x.slug === slug)?.say ?? (slug === LEVELS ? LEVELS_SAY : MOVEMENT_SAY);
/** Заголовок вкладки и ссылки в поиске: имя страницы из меню, её заголовок и имя сайта. Один на воркер и на переходы внутри презентации. */
export function pageTitle(l: Lang, slug: string): string {
  const site = say(l, HOME_CARD.name), end = l === "hi" || l === "bn" ? "। " : ". ", x = DHAMA_PARTS.find((y) => y.slug === slug); if (!slug) return l === "en" ? DHAMA_NAME : `${DHAMA_NAME}: ${site}`;
  if (!x) return say(l, sitePage(slug)!.name) + end + site;
  const name = say(l, x.name), title = say(l, x.title); return [title.includes(name) ? "" : name, title, title.includes(site) ? "" : site].filter(Boolean).join(end);
}
