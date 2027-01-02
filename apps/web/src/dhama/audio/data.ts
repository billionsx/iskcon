/** Собрания аудиотеки: имя, вид и снимок обложки из фотоархива Шрилы Прабхупады (../archive/photos). Записи лежат в catalog.json (tools/audio/catalog.py). */
import type { Pair } from "../langs";
export interface Coll { id: string; name: Pair; /** Вторая строка: песнь, род записи. */ part?: Pair; kind: "book" | "talk" | "music"; cover: string; /** Куда смотрит снимок, когда его край срезан. */ focus?: string }
const SB: Pair = ["Śrīmad-Bhāgavatam", "Шримад-Бхагаватам"], canto = (n: number, cover: string, focus?: string): Coll => ({ id: `srimad-bhagavatam-${n}`, name: SB, part: [`Canto ${n}`, `Песнь ${n}`], kind: "book", cover, focus });
export const COLLS: readonly Coll[] = [
  canto(1, "ct06-052", "50% 22%"), canto(2, "ct04-186", "50% 30%"), canto(3, "ct06-121", "50% 20%"), canto(5, "ct22-183", "50% 30%"), canto(6, "ct04-056", "50% 45%"), canto(7, "ct09-113", "50% 20%"),
  { id: "bhagavad-gita", name: ["Bhagavad-gītā As It Is", "Бхагавад-гита как она есть"], kind: "book", cover: "ct06-123", focus: "50% 20%" },
  { id: "caitanya-caritamrta", name: ["Śrī Caitanya-caritāmṛta", "Шри Чайтанья-чаритамрита"], kind: "book", cover: "ct10-056", focus: "50% 30%" },
  { id: "sri-isopanisad", name: ["Śrī Īśopaniṣad", "Шри Ишопанишад"], kind: "book", cover: "ct22-182", focus: "50% 25%" },
  { id: "nectar-of-devotion", name: ["The Nectar of Devotion", "Нектар преданности"], kind: "book", cover: "ct06-138", focus: "60% 40%" },
  { id: "morning-walks", name: ["Morning Walks", "Утренние прогулки"], kind: "talk", cover: "ct46-022", focus: "38% 50%" },
  { id: "conversations", name: ["Conversations", "Беседы"], kind: "talk", cover: "ct13-203", focus: "70% 50%" },
  { id: "lectures", name: ["Lectures and Addresses", "Лекции и выступления"], kind: "talk", cover: "ct15-096", focus: "15% 50%" },
  { id: "festivals", name: ["Festivals and Initiations", "Праздники и инициации"], kind: "talk", cover: "ct14-094", focus: "50% 50%" },
  { id: "interviews", name: ["Interviews", "Интервью"], kind: "talk", cover: "ct16-028", focus: "35% 50%" },
  { id: "bhajans", name: ["Bhajans and Prayers", "Бхаджаны и молитвы"], kind: "music", cover: "ct03-069", focus: "30% 50%" },
  { id: "kirtans", name: ["Kīrtanas", "Киртаны"], kind: "music", cover: "ct06-217", focus: "50% 30%" },
];
export const HERO = "ct03-089";
/** Слова интерфейса: те же, что в Apple Music и Apple Podcasts. */
export const WORDS: Record<string, Pair> = {
  title: ["Śrīla Prabhupāda Audio", "Аудиозаписи Шрилы Прабхупады"],
  about: ["The voice of Śrīla Prabhupāda, Founder-Ācārya of ISKCON: lectures on his books, morning walks, conversations, interviews, bhajans and kīrtanas. Listen online or download any recording.", "Голос Шрилы Прабхупады, Ачарьи-основателя ИСККОН: лекции по его книгам, утренние прогулки, беседы, интервью, бхаджаны и киртаны. Любую запись можно слушать здесь и скачать."],
  play: ["Play", "Слушать"], pause: ["Pause", "Пауза"], shuffle: ["Shuffle", "Вперемешку"], next: ["Next", "Следующая"], prev: ["Previous", "Предыдущая"], back15: ["Back 15 seconds", "Назад на 15 секунд"], fwd30: ["Forward 30 seconds", "Вперёд на 30 секунд"],
  repeat: ["Repeat", "Повтор"], repeatAll: ["Repeat all", "Повторять список"], repeatOne: ["Repeat one", "Повторять запись"], volume: ["Volume", "Громкость"], close: ["Close", "Закрыть"], closePlayer: ["Close the player", "Закрыть плеер"], open: ["Open the player", "Открыть плеер"],
  queue: ["Playing Next", "Далее"], clear: ["Clear", "Очистить"], empty: ["The queue is empty.", "Очередь пуста."], speed: ["Playback speed", "Скорость"], sleep: ["Sleep timer", "Таймер сна"], off: ["Off", "Выключить"], end: ["End of recording", "До конца записи"], min: ["min", "мин"], h: ["h", "ч"],
  more: ["More", "Ещё"], playNext: ["Play Next", "Слушать следующей"], playLast: ["Play Last", "Слушать последней"], fav: ["Favorite", "В избранное"], unfav: ["Remove from Favorites", "Убрать из избранного"], download: ["Download", "Скачать"], go: ["Go to Recording", "Открыть запись"], share: ["Share", "Поделиться"], copied: ["Link copied", "Ссылка скопирована"], text: ["Verse", "Стих"], song: ["Song text", "Текст песни"], inBook: ["Open in the book", "Открыть в книге"],
  search: ["Search", "Поиск"], searchIn: ["Theme, verse, place, year", "Тема, стих, место, год"], found: ["Results", "Найдено"], none: ["Nothing found.", "Ничего не найдено."], noneHint: ["Try a year, a city or a verse, for example 1974, Bombay or 2.13.", "Попробуйте год, город или стих: 1974, Бомбей, 2.13."], showMore: ["Show more", "Показать ещё"],
  all: ["All recordings", "Все записи"], books: ["Lectures on the books", "Лекции по книгам"], talks: ["Walks, conversations, lectures", "Прогулки, беседы, лекции"], music: ["Bhajans and kīrtanas", "Бхаджаны и киртаны"], years: ["Years", "Годы"], places: ["Places", "Места"], favorites: ["Favorites", "Избранное"], recent: ["Continue listening", "Продолжить"], today: ["On this day", "В этот день"],
  noFav: ["No favorites yet.", "Здесь пока пусто."], noFavHint: ["Tap the heart on any recording to keep it here.", "Нажмите на сердечко у записи, и она останется здесь."],
  info: ["Information", "Сведения"], date: ["Date", "Дата"], place: ["Place", "Место"], kind: ["Collection", "Собрание"], verse: ["Verse", "Стих"], length: ["Length", "Длительность"], size: ["File", "Файл"], source: ["Source", "Источник"], sourceName: ["ISKCON One Love audio archive", "Аудиоархив ISKCON One Love"], rights: ["Rights", "Права"], bbt: ["The Bhaktivedanta Book Trust", "Бхактиведанта Бук Траст"], unknownDate: ["Date not recorded", "Дата не указана"], unknownPlace: ["Place not recorded", "Место не указано"], undated: ["Undated", "Без даты"],
  sameVerse: ["More on this chapter", "Ещё по этой главе"], sameTime: ["The same days", "В те же дни"], sameSong: ["Other recordings", "Другие записи"], events: ["That day in the life of Śrīla Prabhupāda", "Этот день в жизни Шрилы Прабхупады"], year: ["More from this year", "Ещё этого года"],
  left: ["left", "осталось"], loading: ["Loading…", "Загрузка…"], failed: ["The recording did not load. Check the connection and try again.", "Запись не загрузилась. Проверьте связь и повторите."], retry: ["Try again", "Повторить"], moreText: ["MORE", "ЕЩЁ"], lists: ["Collections", "Собрания"],
};
