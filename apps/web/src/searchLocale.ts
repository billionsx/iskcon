/** The common RU/EN vocabulary of the site search, shared by the screen and the 404 form. */
export type SearchLang = "ru" | "en";
export const searchLang = (path: string): SearchLang => /^\/ru\/search\/?$/.test(path) ? "ru" : "en";
export const isSearchPath = (path: string): boolean => /^\/(?:ru\/)?search\/?$/.test(path);
export const searchPath = (lang: SearchLang, q = ""): string =>
  (lang === "ru" ? "/ru/search" : "/search") + (q ? "?" + new URLSearchParams({ q: q.slice(0, 120) }) : "");
export const SEARCH_WORDS = {
  ru: {
    title: "Поиск по сайту", submit: "Найти", placeholder404: "Имя, книга или место", input: "Поиск по всему приложению",
    back: "Назад", clear: "Очистить", all: "Все", more: "Показать все", recent: "Недавнее", retry: "Повторить",
    cityError: "Не удалось загрузить поиск по городам. Остальные результаты доступны.",
    empty: "Ничего не найдено", loading: "Поиск…",
    hint: "Личности, книги, стихи, главы, молитвы, киртаны, города, рецепты, разделы… Начните вводить имя, название или строку.",
    sourceNote: "", prayer: "Молитва", page: "Страница", soon: "скоро",
    verse: "Стих", chapter: "Глава", section: "Раздел", otherLang: "English",
    groups: { people: "Личности", books: "Книги", verses: "Стихи", chapters: "Главы", prayers: "Молитвы", kirtans: "Киртаны", places: "Святые места", centers: "Центры", restaurants: "Рестораны", cities: "Города", recipes: "Рецепты", tools: "Разделы", pages: "Страницы" },
    levels: { chapter: "глава", canto: "песнь", lila: "лила", part: "часть", section: "раздел" },
    chaptersParts: "Главы и части", pagesSections: "Страницы и разделы",
  },
  en: {
    title: "Search the site", submit: "Search", placeholder404: "Name, book or place", input: "Search across the site",
    back: "Back", clear: "Clear", all: "All", more: "Show all", recent: "Recent", retry: "Try again",
    cityError: "City search could not load. Other results are still available.",
    empty: "No results found", loading: "Searching…",
    hint: "People, books, verses, chapters, prayers, kirtans, cities, recipes and sections… Start typing a name, title or phrase.",
    sourceNote: "Results and linked materials may be in their original languages.", prayer: "Prayer", page: "Page", soon: "Coming soon",
    verse: "Verse", chapter: "Chapter", section: "Section", otherLang: "Русский",
    groups: { people: "People", books: "Books", verses: "Verses", chapters: "Chapters", prayers: "Prayers", kirtans: "Kirtans", places: "Sacred places", centers: "Centers", restaurants: "Restaurants", cities: "Cities", recipes: "Recipes", tools: "Sections", pages: "Pages" },
    levels: { chapter: "chapter", canto: "canto", lila: "līlā", part: "part", section: "section" },
    chaptersParts: "Chapters and parts", pagesSections: "Pages and sections",
  },
} as const;
export type SearchWords = typeof SEARCH_WORDS[SearchLang];
/** A source's script is not an invitation to translate or invent a name. */
export const sourceLang = (value?: string | null) => /[А-Яа-яЁё]/.test(value ?? "") ? "ru" : undefined;

/** Verified interface labels, not external data translations. */
export const SEARCH_TOOL_EN: Record<string, readonly [string,string]> = {
  "calendar": [
    "Calendar",
    "Vaiṣṇava calendar"
  ],
  "japa": [
    "Japa",
    "Round counter"
  ],
  "diary": [
    "Sādhana journal",
    "Daily practice"
  ],
  "vow": [
    "Vow",
    "Commitment and austerity"
  ],
  "darshan": [
    "Darshan",
    "Temple Deities"
  ],
  "verse": [
    "Verse of the day",
    "Daily verse"
  ],
  "progress": [
    "My progress",
    "Practice statistics"
  ],
  "notes": [
    "Notes",
    "Personal notes"
  ],
  "favorites": [
    "Favorites",
    "Saved items"
  ],
  "prasadam": [
    "Prasadam",
    "Recipes and cooking"
  ],
  "cookbook": [
    "Cookbook",
    "Recipe book"
  ],
  "offering": [
    "Offering to the Deity",
    "Bhoga and prayers"
  ],
  "shop": [
    "Shop",
    "Books, devotional items and donations"
  ],
  "dhama": [
    "Sacred dhāmas",
    "Vṛndāvana · Navadvīpa · Purī"
  ],
  "centers": [
    "ISKCON centers",
    "Temples and communities"
  ],
  "books": [
    "Books",
    "Scripture library"
  ],
  "kirtans": [
    "Audio · Kirtans",
    "Bhajans and mantras"
  ],
  "katha": [
    "Kathā",
    "Bhāgavata kathā in the tradition"
  ]
};
