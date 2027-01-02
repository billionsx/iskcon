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
export type { Pair };
/** name — имя в меню, строке страницы и подвале. Семь имён утверждены владельцем 29.12.2026: «Да, ставь названия». */
export interface DhamaPart { id: string; slug: string; label: string; name: Pair; title: Pair; say: Pair; image: string }
export const DHAMA_PARTS: readonly DhamaPart[] = [
  { id: "dhama", slug: "about", label: "Махабхава Дхама", name: ["Mahābhāva Dhāma", "Махабхава Дхама"], title: ["What Mahābhāva Dhāma is", "Что такое Махабхава Дхама"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The bhakti creeper from śraddhā to mahābhāva, two oceans of divine love and the lotus of Navadvīpa.", "Лиана бхакти от шраддхи до махабхавы, два океана любви к Богу и лотос Навадвипы."] },
  { id: "now", slug: "now", label: "Гауранга Лила", name: ["Gaurāṅga Līlā", "Гауранга Лила"], title: ["Gaurāṅga Līlā: why now", "Гауранга Лила: почему именно сейчас"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["Gaurāṅga-līlā is unfolding right now, on this planet. The sages of Śrīmad-Bhāgavatam say that even in Satya-yuga people longed to be born in this time.", "Гауранга Лила идёт прямо сейчас, на этой планете. Мудрецы «Шримад-Бхагаватам» говорят: родиться в это время мечтали ещё в Сатья-югу."] },
  { id: "lineage", slug: "lineage", label: "Парампара", name: ["Paramparā", "Парампара"], title: ["How this love reached us", "Как эта любовь дошла до нас"], image: "/media/sp/arms-l.webp",
    say: ["An ocean of prema: from Kṛṣṇa to Śrīla Prabhupāda and onward.", "Океан премы: от Кришны до Шрилы Прабхупады и дальше."] },
  { id: "unprecedented", slug: "history", label: "История", name: ["History", "История"], title: ["How Mahābhāva Dhāma appeared", "Как проявилась Махабхава Дхама"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The story of how Mahābhāva Dhāma appeared, from 2009 to this day.", "История проявления Махабхава Дхамы с 2009 года до наших дней."] },
  { id: "here", slug: "companions", label: "Личности", name: ["Personalities", "Личности"], title: ["The personalities of Mahābhāva Dhāma", "Личности Махабхава Дхамы"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The companions of Gaurāṅga Mahāprabhu are manifesting once again in this world.", "Спутники Гауранги Махапрабху вновь проявляются в этом мире."] },
  { id: "home", slug: "goloka", label: "Голока", name: ["Goloka", "Голока"], title: ["Where it leads", "Куда это ведёт"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["The soul’s journey home, to Goloka: Vṛndāvana and Māyāpur.", "Путь души домой, на Голоку: Вриндаван и Маяпур."] },
  { id: "everyone", slug: "everyone", label: "Сампрадаи", name: ["Sampradāyas", "Сампрадаи"], title: ["To whom we speak", "К кому мы обращаемся"], image: "/media/site/9f5feb0637d2f6c112c6.png",
    say: ["This road is open to all: to every maṭha, every parivāra and every sampradāya.", "Эта дорога открыта всем: каждому матху, каждому паривару и каждой сампрадае."] },
];
export const DHAMA_NAME = "Mahābhāva Dhāma";

/**
 * Раздел сайта: lead-страница и страницы под ней. Семь частей презентации, «Шрила Прабхупада» и «Книги». slug — страница, которая открывается с раздела.
 * Закон карты сайта: docs/dhama/site-map.md. index — имя lead-страницы в указателе, где имя раздела повторило бы заголовок столбца. near — разделы меню, где о lead-странице тоже уместно напомнить.
 */
export interface Section { id: string; slug: string; name: Pair; title: Pair; spa: boolean; index?: Pair; near?: readonly string[] }
const INDEX: Record<string, Pair> = { lineage: ["The paramparā and the waves", "Парампара и волны"], home: ["Goloka Dhāma", "Голока Дхама"], everyone: ["Sampradāyas", "Сампрадаи"] };
export const SECTIONS: readonly Section[] = [
  ...DHAMA_PARTS.map((x) => ({ id: x.id, slug: x.slug, name: x.name, title: x.title, spa: true, index: INDEX[x.id] })),
  // Полный титул: docs/dhama/names.md.
  { id: "prabhupada", slug: "srila-prabhupada", name: ["Śrīla Prabhupāda", "Шрила Прабхупада"], title: ["Śrīla Prabhupāda", "Шрила Прабхупада"], spa: false },
  { id: "books", slug: "prabhupada-books", name: ["Books", "Книги"], title: ["Books by Śrīla Prabhupāda", "Книги Шрилы Прабхупады"], spa: false, near: ["prabhupada"] },
];
/**
 * Пункты верхнего меню и столбцы подвала: один список на оба. Слово владельца 02.01.2027: «Махабхава Дхама — это один храм. Главная страница посвящена
 * полностью МД»; «единая система меню, которая динамически работает на всех уровнях проекта, и единая динамическая система подвала».
 * sections — разделы пункта по порядку чтения. col — столбец подвала. most — сколько страниц раздела показывает подвал: остальные стоят на lead-странице.
 * Новый пункт добавляется только по слову владельца.
 */
export interface MenuGroup { id: string; name: Pair; sections: readonly string[]; col: number; most?: number }
export const MENU_GROUPS: readonly MenuGroup[] = [
  { id: "dhama", name: ["Mahābhāva Dhāma", "Махабхава Дхама"], sections: ["dhama", "unprecedented"], col: 0 },
  { id: "lila", name: ["Gaurāṅga Līlā", "Гауранга Лила"], sections: ["now", "home", "everyone"], col: 1 },
  { id: "parampara", name: ["Paramparā", "Парампара"], sections: ["lineage"], col: 1 },
  { id: "prabhupada", name: ["Śrīla Prabhupāda", "Шрила Прабхупада"], sections: ["prabhupada"], col: 2 },
  { id: "persons", name: ["Personalities", "Личности"], sections: ["here"], col: 2, most: 6 },
  { id: "books", name: ["Books", "Книги"], sections: ["books"], col: 3 },
];
/** Сколько страниц раздела показывает подвал, если у пункта нет своего most. */
export const FOOT_MOST = 8;
/**
 * Сколько страниц раздела, кроме lead-страницы, показывают лист пункта меню, указатель «Все разделы» и карточка страницы. Остальные стоят на lead-странице
 * раздела: её карточка «Содержание» показывает раздел целиком, поэтому до любой страницы остаётся два нажатия. Закон: docs/dhama/site-map.md, «Правила роста».
 */
export const FLY_MOST = 8;
/**
 * Вид страницы. По нему сами наполняются каталоги и столбцы: story — рассказ, acharya — ачарья Парампары, person — личность Махабхава Дхамы,
 * book — книга, reader — читалка, catalogue — полка или перечень, archive — архив, note — заметка, service — служебный экран.
 */
export type Kind = "story" | "acharya" | "person" | "book" | "reader" | "catalogue" | "archive" | "note" | "service";
/** Страница внутри раздела. */
export interface SitePage {
  /** Адрес на английском без первой черты; по-русски перед ним стоит /ru. */
  slug: string;
  /** Раздел, в котором она стоит: id из SECTIONS. Ровно один. Порядок строк — порядок чтения внутри раздела. От раздела адрес не зависит. */
  under: string;
  name: Pair;
  /** Вид страницы. Ставится у каждой строки: проверяет tools/dhama/site_links.cjs. */
  kind?: Kind;
  /** Короткое имя для указателя внизу. */
  short?: Pair;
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
  // Махабхава Дхама
  { slug: LEVELS, under: "dhama", kind: "story", name: ["What mahābhāva is", "Что такое махабхава"], near: ["now", "home"], spa: true },
  ...noteSlugs.map(slug => ({ slug: "dasa/" + slug, under: "unprecedented", kind: "note" as const, name: ["dāsa", "dāsa"] as Pair, minor: true as const })),
  { slug: "dasa", under: "unprecedented", kind: "story", name: ["dāsa", "dāsa"] },
  // Гауранга Лила
  { slug: "tovp", under: "now", kind: "story", name: ["Temple of the Vedic Planetarium", "Храм Ведического Планетария"], near: ["prabhupada", "lineage"] },
  // Парампара
  { slug: CHRONO, under: "lineage", kind: "archive", name: ["The chronology of the paramparā", "Хронология Парампары"], near: ["now"] },
  { slug: "jagannatha-das-babaji", under: "lineage", kind: "acharya", name: ["Śrīla Jagannātha dāsa Bābājī Mahārāja", "Шрила Джаганнатха дас Бабаджи Махарадж"], near: ["here"] },
  { slug: "bhaktivinoda", under: "lineage", kind: "acharya", name: ["Śrīla Bhaktivinoda Ṭhākura", "Шрила Бхактивинода Тхакур"], near: ["now", "here"] },
  { slug: "gaurakishora-das-babaji", under: "lineage", kind: "acharya", name: ["Śrīla Gaurakiśora dāsa Bābājī Mahārāja", "Шрила Гаура Кишора дас Бабаджи Махарадж"], near: ["here"] },
  { slug: "bhaktisiddhanta", under: "lineage", kind: "acharya", name: ["Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura Prabhupāda", "Шрила Бхактисиддханта Сарасвати Тхакур Прабхупада"], near: ["now", "here"] },
  // Шрила Прабхупада. Первая строка — lead-страница раздела: по ней Парампара и другие разделы напоминают о ней через near.
  { slug: "srila-prabhupada", under: "prabhupada", kind: "acharya", name: ["Śrīla Prabhupāda", "Шрила Прабхупада"], near: ["lineage", "now", "everyone", "here"] },
  { slug: "srila-prabhupada/photos", under: "prabhupada", kind: "archive", name: ["Śrīla Prabhupāda Photo Archive", "Фотоархив Шрилы Прабхупады"], minor: true },
  { slug: "movement", under: "prabhupada", kind: "story", name: ["Śrīla Prabhupāda and ISKCON", "Шрила Прабхупада и ИСККОН"], near: ["dhama"], spa: true },
  { slug: "disciples", under: "prabhupada", kind: "catalogue", name: ["Disciples of Śrīla Prabhupāda", "Ученики Шрилы Прабхупады"] },
  // Личности
  { slug: "praudha-maya", under: "here", kind: "person", name: ["Prauḍhā Māyā Devī and Vṛddha Śiva", "Праудха Майя Деви и Вриддха Шива"], near: ["now", "unprecedented"] },
  { slug: "ramananda-ray", under: "here", kind: "person", name: ["Śrīla Rāmānanda Rāya", "Шрила Рамананда Рай"] },
  { slug: "jayapataka-swami-maharaja", under: "here", kind: "person", name: ["H.H. Jayapatākā Svāmī Mahārāja", "Е.С. Джаяпатака Свами Махарадж"] },
  // Книги
  { slug: "acharya-books", under: "books", kind: "catalogue", name: ["Books by Śrīla Bhaktivinoda Ṭhākura and Śrīla Bhaktisiddhānta Sarasvatī Ṭhākura Prabhupāda", "Книги Шрилы Бхактивиноды Тхакура и Шрилы Бхактисиддханты Сарасвати Тхакура Прабхупады"], short: ["Books by the ācāryas", "Книги ачарьев"], near: ["lineage"] },
  { slug: "acharya-books/works", under: "books", kind: "catalogue", name: ["All works of the acharyas", "Все труды ачарьев"], near: ["lineage"], minor: true },
  { slug: "gauranga-book", under: "books", kind: "book", name: ["GAURANGA! The book", "Книга GAURANGA!"], near: ["dhama", "home"] },
  { slug: "gauranga-book/read", under: "books", kind: "reader", name: ["Read GAURANGA!", "Читать GAURANGA!"], minor: true },
  { slug: "s-class", under: "books", kind: "book", name: ["To Heaven in an S-Class", "В рай на S-class’e"], near: ["unprecedented"] },
  { slug: "prabhupada-books/search", under: "books", kind: "service", name: ["Search the books", "Поиск по книгам"], minor: true },
  { slug: "prabhupada-books/favorites", under: "books", kind: "service", name: ["Favorites", "Избранное"], minor: true },
  { slug: "prabhupada-books/notes", under: "books", kind: "service", name: ["Notes", "Заметки"], minor: true },
];
export const sitePage = (slug: string): SitePage | undefined => SITE_PAGES.find((x) => x.slug === slug);
/** Страницы раздела по порядку, без служебных и без lead-страницы раздела: она стоит первой сама. */
export const isLead = (slug: string): boolean => SECTIONS.some((s) => s.slug === slug);
export const pagesOf = (id: string): SitePage[] => SITE_PAGES.filter((x) => x.under === id && !x.minor && !isLead(x.slug));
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
export const MOVEMENT_SAY: Pair = ["His Divine Grace Abhay Caraṇāravinda Bhaktivedanta Swami Śrīla Prabhupāda, Founder-Ācārya of the International Society for Krishna Consciousness, ISKCON, manifested the unprecedented wave of Gaurāṅga-līlā. Today ISKCON temples stand in nearly a hundred countries.", "Его Божественная Милость Абхай Чаранаравинда Бхактиведанта Свами Шрила Прабхупада, Ачарья-основатель Международного общества сознания Кришны, ИСККОН, проявил беспрецедентную волну Гауранга Лилы. Сегодня храмы ИСККОН стоят почти в ста странах."];
/** Строка о странице ступеней: она стоит под заголовком и в карточке ссылки. */
export const LEVELS_SAY: Pair = ["Mahābhāva is the highest expression of ecstatic love. Śrīmatī Rādhārāṇī manifests it, and for the sake of this love Kṛṣṇa came as Gaurāṅga Mahāprabhu.", "Махабхава — высшее проявление экстатической любви. Её являет Шримати Радхарани, и ради этой любви Кришна пришёл как Гауранга Махапрабху."];
/** Строка о странице презентации по её адресу. */
export const sayOf = (slug: string): Pair => DHAMA_PARTS.find((x) => x.slug === slug)?.say ?? (slug === LEVELS ? LEVELS_SAY : MOVEMENT_SAY);
/** Заголовок вкладки и ссылки в поиске: имя страницы из меню, её заголовок и имя сайта. Один на воркер и на переходы внутри презентации. */
export function pageTitle(l: Lang, slug: string): string {
  const site = say(l, HOME_CARD.name), end = l === "hi" || l === "bn" ? "। " : ". ", x = DHAMA_PARTS.find((y) => y.slug === slug); if (!slug) return l === "en" ? DHAMA_NAME : `${DHAMA_NAME}: ${site}`;
  if (!x) return say(l, sitePage(slug)!.name) + end + site;
  const name = say(l, x.name), title = say(l, x.title); return [title.includes(name) ? "" : name, title, title.includes(l === "ru" ? site.slice(0, -1) : site) ? "" : site].filter(Boolean).join(end);
}
