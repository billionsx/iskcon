/**
 * Хронология Парампары: кто когда жил, кто кого застал и кто у кого учился. Слово владельца 31.12.2026: «ниже я бы хотел сделать хронологический
 * график пересечений всех саду, всей Парампары. Кто, когда, в какое время был» и «всю хронологию всей Парампары нужно отобразить со всеми связями».
 *
 * Единственное место, где живут годы ачарьев: из него берут их и график (view.ts), и имена над океаном (../years.ts). Неизвестное стоит неизвестным:
 * у такого имени нет числа, а полоса растворяется или остаётся пунктиром. Каждый год и каждая связь с источником: файл «Годы парампары» в папке проекта.
 *
 * when — что написано под именем: «1489~1564» нельзя, пишем поля. b — явление, d — уход, ca — примерно (b, d или bd), c — век или века, seat — годы во
 * главе матха, lila — годы проявленной лилы. span — полоса: [начало растворения, сплошная с, сплошная по, конец]; dot — годы неизвестны, стоит только место в ряду.
 */
export interface When { b?: number; d?: number; ca?: "b" | "d" | "bd"; c?: string; seat?: [number, number]; lila?: [number, number] }
/** d — посвящение, s — наставления, m — личное общение, n — преемство: следующий в ряду или через поколения учителей (via). */
export type Kind = "d" | "s" | "m" | "n";
export interface Tie { to: string; kind: Kind; /** Год, у которого стоит линия. */ at?: number; via?: string[]; src: string[] }
export interface Soul { id: string; ru: string; when: When; span: [number, number, number, number]; dot?: true; ties: Tie[]; /** Учителя, которых нет в этом ряду. */ also?: [Kind, string][]; note?: string; src: string[]; /** Страница на сайте. */ page?: string }
export interface Wave { id: string; souls: string[] }

/** Источники: книга, место, комментарий. Писание названо целиком, как велит правило сайта. */
export type Ref = { cc: ["adi" | "madhya" | "antya", string]; purport?: true } | { bg: "intro" } | { title: string };
export const REFS: Record<string, Ref> = {
  "m9.245": { cc: ["madhya", "9.245"], purport: true }, "a1": { cc: ["adi", "1"], purport: true }, "a1.37": { cc: ["adi", "1.36–37"] }, "a10.84": { cc: ["adi", "10.84"], purport: true }, "a10.85": { cc: ["adi", "10.85"], purport: true },
  "a10.91": { cc: ["adi", "10.91"], purport: true }, "a10.93": { cc: ["adi", "10.93"] }, "a10.105": { cc: ["adi", "10.105"], purport: true }, "a10.158": { cc: ["adi", "10.158"], purport: true }, "a13.8": { cc: ["adi", "13.8–9"] }, "a17.9": { cc: ["adi", "17.9"] }, "a17.10": { cc: ["adi", "17.10"] }, "a17.12": { cc: ["adi", "17.12"] }, "a6.40": { cc: ["adi", "6.40"] }, "a1.5": { cc: ["adi", "1.5"] },
  "m10.102": { cc: ["madhya", "10.102"] }, "m25.3": { cc: ["madhya", "25.3"] }, "n6.202": { cc: ["antya", "6.202"] }, "n8.30": { cc: ["antya", "8.30"] }, bg: { bg: "intro" },
  sharma: { title: "B. N. K. Sharma, History of the Dvaita School of Vedānta and Its Literature, 2000" }, stoker: { title: "V. Stoker, Polemics and Patronage in the City of Victory, 2016" },
  burton: { title: "A. P. Burton, Temples, Texts, and Taxes, Australian National University, 2000" }, bhaktiratna: { title: "Narahari Cakravartī Ṭhākura, Bhakti-ratnākara" }, history: { title: "Gauḍīya History, gaudiyahistory.iskcondesiretree.com" },
  succession: { title: "Brahma-Madhva-Gauḍīya Disciplic Succession, ISKCON Desire Tree" }, encyclopedia: { title: "Vedic Encyclopedia: Guru-paramparā, veda.harekrsna.cz" }, dimock: { title: "E. C. Dimock, Caitanya Caritāmṛta of Kṛṣṇadāsa Kavirāja, 2000" }, bvmlu: { title: "Śrī Caitanya Sārasvata Maṭha, bvmlu.org" },
};

/** Четверо, чей приход не измеряется земными годами. */
export const ETERNAL = ["krishna", "brahma", "narada", "vyasadeva"] as const;
export const ETERNAL_RU: Record<string, string> = { krishna: "Шри Кришна", brahma: "Брахма", narada: "Нарада Муни", vyasadeva: "Шрила Вьясадева" };

export const SOULS: readonly Soul[] = [
  { id: "madhva", ru: "Шрила Мадхвачарья", when: { b: 1238, d: 1317 }, span: [1238, 1238, 1317, 1317], ties: [{ to: "vyasadeva", kind: "n", src: ["bg"] }], note: "madhva", src: ["m9.245", "sharma"] },
  { id: "padmanabha", ru: "Шрила Падманабха", when: { seat: [1317, 1324] }, span: [1262, 1300, 1324, 1324], ties: [{ to: "madhva", kind: "d", at: 1290, src: ["sharma"] }], src: ["sharma"] },
  { id: "nrihari", ru: "Шрила Нрихари", when: { seat: [1324, 1333] }, span: [1243, 1264, 1333, 1333], ties: [{ to: "madhva", kind: "d", at: 1264, src: ["sharma"] }], src: ["sharma"] },
  { id: "madhava", ru: "Шрила Мадхава", when: { seat: [1333, 1350] }, span: [1295, 1333, 1350, 1350], ties: [{ to: "nrihari", kind: "n", at: 1333, src: ["bg"] }], src: ["encyclopedia", "sharma"] },
  { id: "akshobhya", ru: "Шрила Акшобхья", when: { seat: [1350, 1365] }, span: [1290, 1317, 1365, 1365], ties: [{ to: "madhva", kind: "d", at: 1310, src: ["encyclopedia"] }, { to: "madhava", kind: "n", src: ["bg"] }], src: ["encyclopedia", "sharma"] },
  { id: "jaya", ru: "Шрила Джая Тиртха", when: { b: 1345, d: 1388, ca: "bd" }, span: [1345, 1345, 1388, 1388], ties: [{ to: "akshobhya", kind: "d", at: 1363, src: ["sharma"] }], src: ["sharma"] },
  { id: "jnanasindhu", ru: "Шрила Гьянасиндху", when: { c: "14" }, span: [1365, 1370, 1395, 1400], dot: true, ties: [{ to: "jaya", kind: "n", at: 1380, src: ["bg"] }], src: ["bg"] },
  { id: "dayanidhi", ru: "Шрила Даянидхи", when: { c: "14" }, span: [1365, 1370, 1395, 1400], dot: true, ties: [{ to: "jnanasindhu", kind: "n", at: 1384, src: ["bg"] }], src: ["bg"] },
  { id: "vidyanidhi", ru: "Шрила Видьянидхи", when: { seat: [1388, 1392] }, span: [1355, 1385, 1392, 1392], ties: [{ to: "dayanidhi", kind: "n", at: 1388, src: ["bg"] }, { to: "jaya", kind: "d", src: ["sharma"] }], note: "vidyanidhi", src: ["sharma"] },
  { id: "rajendra", ru: "Шрила Раджендра", when: { c: "14-15" }, span: [1365, 1390, 1412, 1440], ties: [{ to: "vidyanidhi", kind: "d", at: 1391, src: ["sharma"] }], src: ["sharma", "history"] },
  { id: "jayadharma", ru: "Шрила Джаядхарма", when: { c: "15" }, span: [1395, 1420, 1450, 1475], ties: [{ to: "rajendra", kind: "n", at: 1424, src: ["bg", "m9.245"] }], src: ["history", "encyclopedia"] },
  { id: "purushottama", ru: "Шрила Пурушоттама", when: { c: "15" }, span: [1420, 1430, 1455, 1465], dot: true, ties: [{ to: "jayadharma", kind: "n", at: 1440, src: ["bg", "m9.245"] }], src: ["bg"] },
  { id: "brahmanya", ru: "Шрила Брахманья Тиртха", when: { d: 1476, ca: "d" }, span: [1420, 1445, 1476, 1476], ties: [{ to: "purushottama", kind: "n", at: 1452, src: ["bg", "m9.245"] }], src: ["sharma"] },
  { id: "vyasatirtha", ru: "Шрила Вьяса Тиртха", when: { b: 1447, d: 1539 }, span: [1447, 1447, 1539, 1539], ties: [{ to: "brahmanya", kind: "d", at: 1470, src: ["sharma"] }], note: "vyasatirtha", src: ["stoker"] },
  { id: "lakshmipati", ru: "Шрила Лакшмипати", when: { c: "15" }, span: [1405, 1435, 1480, 1510], ties: [{ to: "vyasatirtha", kind: "n", at: 1474, src: ["bg"] }], note: "link", src: ["encyclopedia"] },
  { id: "madhavendra", ru: "Шрила Мадхавендра Пури", when: { c: "15" }, span: [1405, 1425, 1485, 1500], ties: [{ to: "lakshmipati", kind: "n", at: 1455, src: ["bg", "encyclopedia"] }], note: "link", src: ["encyclopedia"] },
  { id: "ishvara", ru: "Шрила Ишвара Пури", when: { c: "15-16" }, span: [1440, 1455, 1500, 1512], dot: true, ties: [{ to: "madhavendra", kind: "d", at: 1478, src: ["n8.30"] }], src: ["n8.30", "a17.9"] },

  { id: "gauranga", ru: "Гауранга Махапрабху", when: { lila: [1486, 1534] }, span: [1486, 1486, 1534, 1534], ties: [{ to: "ishvara", kind: "d", at: 1505, src: ["a17.9"] }], src: ["a13.8", "a1.5"] },
  { id: "nityananda", ru: "Нитьянанда Прабху", when: { c: "15-16" }, span: [1470, 1490, 1534, 1545], dot: true, ties: [{ to: "gauranga", kind: "m", at: 1508, src: ["a17.12"] }, { to: "ishvara", kind: "n", src: ["bg"] }], src: ["bg", "a17.12"] },
  { id: "advaita", ru: "Шри Адвайта Ачарья", when: { c: "15-16" }, span: [1450, 1470, 1534, 1555], dot: true, ties: [{ to: "madhavendra", kind: "d", at: 1482, src: ["a6.40"] }, { to: "gauranga", kind: "m", src: ["a17.10"] }, { to: "ishvara", kind: "n", src: ["bg"] }], src: ["bg", "a6.40"] },
  { id: "svarupa", ru: "Шрила Сварупа Дамодара Госвами", when: { c: "15-16" }, span: [1488, 1510, 1534, 1540], dot: true, ties: [{ to: "gauranga", kind: "m", at: 1511, src: ["m10.102"] }], src: ["m10.102", "a10.93"] },
  { id: "rupa", ru: "Шрила Рупа Госвами", when: { b: 1489, d: 1564, ca: "bd" }, span: [1489, 1489, 1564, 1564], ties: [{ to: "gauranga", kind: "s", at: 1515, src: ["a10.84"] }], src: ["succession"] },
  { id: "sanatana", ru: "Шрила Санатана Госвами", when: { b: 1488, d: 1558, ca: "bd" }, span: [1488, 1488, 1558, 1558], ties: [{ to: "gauranga", kind: "s", at: 1516, src: ["m25.3", "a10.84"] }], src: ["succession"] },
  { id: "rbhatta", ru: "Шрила Рагхунатха Бхатта Госвами", when: { b: 1503, d: 1579, ca: "bd" }, span: [1503, 1503, 1579, 1579], ties: [{ to: "gauranga", kind: "m", at: 1530, src: ["a10.158"] }], src: ["a10.158", "succession"] },
  { id: "rdasa", ru: "Шрила Рагхунатха дас Госвами", when: { b: 1494, d: 1571, ca: "bd" }, span: [1494, 1494, 1571, 1571], ties: [{ to: "gauranga", kind: "m", at: 1517, src: ["a10.91", "a10.93"] }, { to: "svarupa", kind: "s", src: ["n6.202"] }, { to: "rupa", kind: "s", src: ["a1"] }], src: ["a10.91", "succession"] },
  { id: "gopala", ru: "Шрила Гопала Бхатта Госвами", when: { b: 1503, d: 1578, ca: "bd" }, span: [1503, 1503, 1578, 1578], ties: [{ to: "gauranga", kind: "m", at: 1511, src: ["a10.105"] }], src: ["succession"] },
  { id: "jiva", ru: "Шрила Джива Госвами", when: { b: 1513, d: 1598, ca: "bd" }, span: [1513, 1513, 1598, 1598], ties: [{ to: "rupa", kind: "d", at: 1540, src: ["a10.85"] }, { to: "sanatana", kind: "s", src: ["a10.85"] }], src: ["succession"] },
  { id: "kaviraja", ru: "Шрила Кришнадас Кавирадж Госвами", when: { b: 1528, d: 1617, ca: "bd" }, span: [1528, 1528, 1617, 1617], ties: [{ to: "rdasa", kind: "s", at: 1560, src: ["a1", "a1.37"] }, { to: "rupa", kind: "s", src: ["a1", "a1.37"] }, { to: "jiva", kind: "s", src: ["a10.85", "a1.37"] }], src: ["dimock"] },

  { id: "shrinivasa", ru: "Шрила Шринивас Ачарья", when: { c: "16" }, span: [1512, 1534, 1585, 1610], ties: [{ to: "gopala", kind: "d", at: 1568, src: ["a10.105"] }, { to: "jiva", kind: "s", at: 1571, src: ["a10.85", "bhaktiratna"] }], note: "shrinivasa", src: ["history", "bhaktiratna"] },
  { id: "narottama", ru: "Шрила Нароттам дас Тхакур", when: { b: 1531, ca: "b" }, span: [1531, 1531, 1585, 1612], ties: [{ to: "kaviraja", kind: "s", at: 1574, src: ["a1"] }, { to: "jiva", kind: "s", src: ["a10.85"] }], also: [["d", "lokanatha"]], src: ["encyclopedia", "history"] },
  { id: "shyamananda", ru: "Шрила Шьямананда Пандит", when: { b: 1534, d: 1630, ca: "bd" }, span: [1534, 1534, 1630, 1630], ties: [{ to: "jiva", kind: "s", at: 1577, src: ["a10.85", "encyclopedia"] }], also: [["d", "hridaya"]], src: ["bvmlu"] },

  { id: "vishvanatha", ru: "Шрила Вишванатха Чакраварти Тхакур", when: { b: 1638, d: 1730, ca: "bd" }, span: [1638, 1638, 1730, 1730], ties: [{ to: "narottama", kind: "n", at: 1624, via: ["ganganarayana", "krishnacharana", "radharamana"], src: ["a1", "history"] }], note: "vishvanatha", src: ["burton", "history"] },
  { id: "baladeva", ru: "Шрила Баладева Видьябхушана", when: { d: 1793, ca: "d" }, span: [1680, 1704, 1793, 1793], ties: [{ to: "vishvanatha", kind: "s", at: 1718, src: ["burton", "history"] }], also: [["d", "radhadamodara"]], note: "baladeva", src: ["burton"] },
  { id: "jagannatha", ru: "Шрила Джаганнатха дас Бабаджи Махарадж", when: { d: 1895 }, span: [1755, 1840, 1895, 1895], ties: [{ to: "baladeva", kind: "n", at: 1786, via: ["uddhava", "madhusudana"], src: ["encyclopedia"] }], note: "jagannatha", src: ["encyclopedia"], page: "jagannatha-das-babaji" },

  { id: "bhaktivinoda", ru: "Шрила Саччидананда Бхактивинода Тхакур", when: { b: 1838, d: 1914 }, span: [1838, 1838, 1914, 1914], ties: [{ to: "jagannatha", kind: "s", at: 1880, src: ["a1", "encyclopedia"] }], src: ["a1"], page: "bhaktivinoda" },
  { id: "gaurakishora", ru: "Шрила Гаура Кишора дас Бабаджи Махарадж", when: { d: 1915 }, span: [1826, 1850, 1915, 1915], ties: [{ to: "bhaktivinoda", kind: "s", at: 1898, src: ["a1"] }], note: "gaurakishora", src: ["a1"], page: "gaurakishora-das-babaji" },
  { id: "bhaktisiddhanta", ru: "Шрила Бхактисиддханта Сарасвати Тхакур Прабхупада", when: { b: 1874, d: 1937 }, span: [1874, 1874, 1937, 1937], ties: [{ to: "gaurakishora", kind: "d", at: 1901, src: ["a1"] }, { to: "bhaktivinoda", kind: "s", src: ["a1"] }], src: ["a1"], page: "bhaktisiddhanta" },

  { id: "prabhupada", ru: "Абхай Чаранаравинда Бхактиведанта Свами Шрила Прабхупада", when: { b: 1896, d: 1977 }, span: [1896, 1896, 1977, 1977], ties: [{ to: "bhaktisiddhanta", kind: "d", at: 1933, src: ["a1"] }], src: ["a1"], page: "srila-prabhupada" },
  { id: "disciples", ru: "Ученики Шрилы Прабхупады и их ученики", when: {}, span: [1953, 1966, 2026, 2040], ties: [{ to: "prabhupada", kind: "d", at: 1966, src: [] }], src: [], page: "disciples" },
];
/** Волны названы так же, как в сцене океана. */
export const WAVES: readonly Wave[] = [
  { id: "before", souls: ["madhva", "padmanabha", "nrihari", "madhava", "akshobhya", "jaya", "jnanasindhu", "dayanidhi", "vidyanidhi", "rajendra", "jayadharma", "purushottama", "brahmanya", "vyasatirtha", "lakshmipati", "madhavendra", "ishvara"] },
  { id: "first", souls: ["gauranga", "nityananda", "advaita", "svarupa", "rupa", "sanatana", "rbhatta", "rdasa", "gopala", "jiva", "kaviraja"] },
  { id: "second", souls: ["shrinivasa", "narottama", "shyamananda"] },
  { id: "third", souls: ["vishvanatha", "baladeva"] },
  { id: "eve", souls: ["jagannatha", "bhaktivinoda", "gaurakishora", "bhaktisiddhanta"] },
  { id: "great", souls: ["prabhupada", "disciples"] },
];
export const SOUL = new Map(SOULS.map((x) => [x.id, x]));
export const FROM = 1230, TO = 2040;

/** Кто жил в одно время с ним: только там, где годы обоих известны и сходятся хотя бы на год. Имена без лет сюда не попадают. */
export const beside = (s: Soul): string[] => (s.dot || s.id === "disciples" ? [] : SOULS.filter((x) => x !== s && !x.dot && x.id !== "disciples" && Math.min(x.span[2], s.span[2]) > Math.max(x.span[1], s.span[1])).map((x) => x.id));

/** Проверка: зовётся при сборке. Связь ведёт к тому, кто в ряду раньше; учитель и ученик, встречавшиеся лично, живут в одно время; у каждой связи источник. */
export function check(): string[] {
  const bad: string[] = [], order = WAVES.flatMap((w) => w.souls); if (order.length !== SOULS.length || order.some((x, i) => SOULS[i].id !== x)) bad.push("порядок волн и ряда расходится");
  SOULS.forEach((s, i) => {
    const [a, b, c, d] = s.span; if (!(a <= b && b < c && c <= d && a >= FROM && d <= TO)) bad.push(`${s.id}: полоса ${s.span}`); if (!s.src.length && s.id !== "disciples") bad.push(`${s.id}: нет источника`); for (const r of [...s.src, ...s.ties.flatMap((t) => t.src)]) if (!REFS[r]) bad.push(`${s.id}: нет источника «${r}»`);
    const w = s.when; if (w.b && w.b !== b) bad.push(`${s.id}: полоса начинается не с года явления`); if (w.d && w.d !== c) bad.push(`${s.id}: полоса кончается не годом ухода`);
    for (const t of s.ties) { const o = SOUL.get(t.to); if (!o) { if (!(ETERNAL as readonly string[]).includes(t.to)) bad.push(`${s.id}: нет «${t.to}»`); continue; } if (SOULS.indexOf(o) >= i) bad.push(`${s.id}: связь ведёт вперёд`); if (t.kind !== "n" && Math.min(o.span[3], d) <= Math.max(o.span[0], a)) bad.push(`${s.id} и ${o.id} встречались, а годы не сходятся`); if (t.at && t.kind !== "n" && (t.at < Math.max(o.span[0], a) || t.at > Math.min(o.span[3], d))) bad.push(`${s.id}: год связи ${t.at} вне жизни`); if (!t.src.length && s.id !== "disciples") bad.push(`${s.id}: связь без источника`); }
    if (s.ties[0] && !s.ties[0].at && s.ties[0].to !== "vyasadeva") bad.push(`${s.id}: у первой связи нет года линии`);
  });
  return bad;
}
