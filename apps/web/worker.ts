import { handleAdmin } from "./loader/handler";
import { homeApi } from "./workerHome";
import { calendarApi } from "./workerCalendar";
import { accountApi, ensureSchema as ensureAccountSchema } from "./src/account/server";
import { oauthApi } from "./src/account/oauth";
import { pushApi, runNotifications } from "./src/push/server";
import { vowsApi } from "./src/vows/server";
import { centersApi } from "./src/centers/server";
import { darshanApi, DARSHAN_RE, NON_DARSHAN_RE } from "./src/darshan/server";
/* ЗКН-Н020 — АДРЕС ТОЛЬКО ИЗ РЕЕСТРА. Воркер собирал боевой домен СТРОКОЙ — а это
 * адреса, уходящие НАРУЖУ НАВСЕГДА: `bookPageUrl` печатается в метаданные Internet
 * Archive, ссылка подтверждения — в почту. И `bookPageUrl` вёл на `/books/<слаг>`,
 * хотя книга по ЗКН-Н023b живёт В КОРНЕ (`/brahma-samhita`). Ссылка была МЁРТВАЯ —
 * ровно та поломка, ради которой Н020 и написан: адрес переехал, писатель остался. */
import { ORIGIN, ROUTES, url, SITE_HOST, MAIL_HOST, API_ORIGIN, isServiceHost } from "./src/routes";
import { HOME_CARD, dhamaPage, isHome, pageTitle, sayOf } from "./src/dhama/pages";
import { LANGS, at, indic, isOpen, langAt, say, twins } from "./src/dhama/langs";
import { readingApi } from "./src/reading/server";
import { downloaderApi } from "./src/downloader/server";
import { storiesSyncApi } from "./src/stories/server";
import { BOOKS, BOOK_ABOUT, bookShareTitle, bookShareImage, bookFullTitle, bookWork, type BookData } from "./src/books";
import { albumById as kirtanAlbumById, artistBySlug as kirtanArtistBySlug } from "./src/kirtans";
import { coverHtml } from "./src/pdfCover";
import { PDF_CACHE_REV } from "./src/pdfRev";
import puppeteer from "@cloudflare/puppeteer";
// pdf-lib грузим ЛЕНИВО. Он большой (~0.5-0.8МБ бандла воркера) и нужен ТОЛЬКО
// для склейки PDF (обложка+тело). Статический импорт тянул его в КАЖДЫЙ холодный
// старт воркера — а холодный старт и есть TTFB отдачи HTML (первый запрос ~5.8с на
// мобильном). Теперь pdf-lib загружается лишь при реальной генерации PDF.
type PdfLibNS = typeof import("pdf-lib");
let _pdfLib: PdfLibNS | null = null;
async function pdfDoc(): Promise<PdfLibNS["PDFDocument"]> {
  return (_pdfLib ??= await import("pdf-lib")).PDFDocument;
}
import { EmailMessage } from "cloudflare:email";
import { createMimeMessage } from "mimetext/browser";
import { personaAt } from "./src/dhama/persons/address";
import { HEADS } from "./src/dhama/persons/heads";
import { sClassAt, bookAt, BOOK_FILE, BOOK_NAME } from "./src/dhama/book/address";
import { disciplesAt } from "./src/dhama/disciples/address";
import { searchAt } from "./src/dhama/find/address";
import { findApi, Index } from "./src/dhama/graph/find";
import { findBooks } from "./src/dhama/graph/books";
import { photosAt } from "./src/dhama/archive/photos/address";
import { audioAt, oldAudioAt } from "./src/dhama/audio/address";
import { compose } from "./src/dhama/audio/shell";
import { librarySlash } from "./src/seo/library-slash";
import { chronoAt } from "./src/dhama/chrono/address";
import { libraryAt, libraryKey, libraryPdf, shelfAt } from "./src/library/server";
import { HINT, isOpen as inSearch, pack, robots } from "./src/seo/policy";
import { ldTag } from "./src/seo/dress";
import { fillLibrary } from "./src/library/seo";
import { pre, first, firstAt, shareOf, early, menuFirst, wordsAt, SLOT } from "./src/seo/pre";
import { appScreen, LOOKUP, missingPage, type Match } from "./src/seo/fallback";
import { open } from "./src/dhama/closed";
import { sitemapAt } from "./src/seo/sitemap";
import { fill as fillWork, workDescription, textHtml, worksAt, isSongPage, type Text as WorkText } from "./src/library/acharya/works";

interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
  DB: D1Database;
  // Cloudflare Browser Rendering — серверный рендер PDF (headless Chrome)
  BROWSER: Fetcher;
  // Своё хранилище медиа (R2): /media/<ключ>
  MEDIA?: R2Bucket;
  // Секрет для CRM-загрузчика: wrangler secret put ADMIN_TOKEN
  ADMIN_TOKEN?: string;
  // Загрузчик аудио (/api/downloader/*): GitHub-токен для запуска tg-archive.yml.
  //   wrangler secret put GH_TOKEN   (PAT: Actions read+write, Contents read)
  GH_TOKEN?: string;
  GH_REPO?: string;
  GH_WORKFLOW?: string;
  // Отчёты об ошибках → письмо на support@billionsx.com (Resend). Без ключа отчёт
  // только сохраняется в D1, а клиент доставляет письмо через mailto-фолбэк.
  //   wrangler secret put RESEND_API_KEY
  RESEND_API_KEY?: string;
  REPORT_FROM?: string; // напр. "ISKCON ONE LOVE <noreply@<почтовый домен>>"
  // Нативная отправка через Cloudflare Email Routing (без сторонних сервисов).
  // Биндинг send_email в wrangler.toml; destination support@billionsx.com должен
  // быть подтверждён, а Email Routing включён на почтовом домене (MAIL_HOST).
  SEB?: { send: (m: EmailMessage) => Promise<void> };
  REPORT_FROM_ADDR?: string; // напр. "noreply@<почтовый домен>"
  // Доставка отчётов в Telegram (без DNS, не зависит от домена). Секреты:
  //   wrangler secret put TELEGRAM_BOT_TOKEN   /   wrangler secret put TELEGRAM_CHAT_ID
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
}

/** ЗКН-Ф022 — ВЫБИТЬ ОТРАВЛЕННЫЙ КЭШ.
 *  Cloudflare запомнил 404 на год и переживает деплой. Единственный способ обойти
 *  сохранённый отказ — СМЕНИТЬ КЛЮЧ: другая ссылка — другая запись в кэше.
 *  Поднимать при каждом случае отравления. */
const AUDIO_CACHE_BUST = "?v=2";

const NOINDEX = "noindex, nofollow, noarchive, nosnippet, noimageindex";

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "X-Robots-Tag": NOINDEX,
      "Cache-Control": "public, max-age=300",
    },
  });
}

/* КРАЙ ДЕРЖИТ ЧИТАЕМОЕ (ЗКН-Ф026, тот же приём, что у книг).
 *
 * Каталог катхи одинаков для всех и меняется только когда отработал конвейер
 * заливки. При этом КАЖДОЕ открытие раздела шло полным путём воркер → D1: три
 * запроса, из них один на 3151 строку, и ответ приходил за 0.8–1.5 с. Заголовок
 * `max-age` тут не помогал: он говорит браузеру, а край Cloudflare сам по себе
 * ответы воркера не кэширует — нужен явный `caches.default`.
 *
 * Теперь первый заход в регионе греет край, остальные берут готовое. D1 при
 * этом перестаёт получать по три запроса на каждого пришедшего — это и есть
 * настоящая цена при росте аудитории, а не миллисекунды одного человека.
 *
 * Срок 300 с уже объявлен браузеру в `json()`; край живёт по тому же сроку,
 * так что заливка доезжает до слушателя за пять минут, как и обещано.
 */
async function edgeCached(
  request: Request,
  ctx: { waitUntil(p: Promise<unknown>): void },
  make: () => Promise<Response>,
): Promise<Response> {
  if (request.method !== "GET") return make();
  const cache = caches.default;
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await make();
  // Кэшируем ТОЛЬКО удачный ответ: положить на край ошибку или пустоту значит
  // раздавать её всем следующим пять минут.
  if (res.status !== 200) return res;
  const out = new Response(res.body, res);
  ctx.waitUntil(cache.put(request, out.clone()));
  return out;
}

// Запрет кэширования (браузер + край Cloudflare) — для динамики вроде поиска,
// чтобы устаревший/пустой ответ никогда не «залипал» по URL запроса.
function noStore(r: Response): Response {
  r.headers.set("Cache-Control", "no-store");
  r.headers.set("CDN-Cache-Control", "no-store");
  r.headers.set("Cloudflare-CDN-Cache-Control", "no-store");
  return r;
}

// Полные русские названия работ (для выдачи стихов в поиске): аббревиатуры в ref
// (НПК, ЕОШ, МЦК, ПС, ПЛ, Свет…) непрозрачны — показываем книгу целиком.
const WORK_TITLES: Record<string, string> = {
  bg: "Бхагавад-гита",
  cc: "Шри Чайтанья-чаритамрита",
  sb: "Шримад-Бхагаватам",
  brs: "Нектар преданности",
  iso: "Шри Ишопанишад",
  gl: "Говинда-лиламрита",
  ks: "Кришна-сандарбха",
  vp: "Вишну-пурана",
  bs: "Брахма-самхита",
  noi: "Нектар наставлений",
  owk: "На пути к Кришне",
  rv: "Раджа-видья",
  pop: "Путь к совершенству",
  bbd: "По ту сторону рождения и смерти",
  poy: "Совершенство йоги",
  sc: "Ещё один шанс",
  tqk: "Молитвы царицы Кунти",
  lob: "Свет Бхагаваты",
  spl: "Шрила Прабхупада-лиламрита",
};

// Распознавание прямой ссылки на стих в запросе: «БГ 2.13», «ШБ 1.2.6», «ЧЧ Ади 1.1».
const REF_TO_WORK: Record<string, string> = {
  "бг": "bg", "шб": "sb", "чч": "cc", "нп": "brs", "ишо": "iso", "бс": "bs",
  "нн": "noi", "вп": "vp", "гл": "gl", "кс": "ks", "рв": "rv", "пс": "pop",
  "пл": "spl", "птс": "bbd", "сй": "poy", "мцк": "tqk", "еош": "sc", "нпк": "owk", "свет": "lob",
  "bg": "bg", "sb": "sb", "cc": "cc", "iso": "iso", "bs": "bs",
  "бхагавад-гита": "bg", "бхагаватам": "sb", "шримад-бхагаватам": "sb",
  "чайтанья-чаритамрита": "cc", "ишопанишад": "iso", "брахма-самхита": "bs", "вишну-пурана": "vp",
};
const DIV_SLUG: Record<string, string> = {
  "ади": "adi", "мадхья": "madhya", "антья": "antya", "adi": "adi", "madhya": "madhya", "antya": "antya",
};
function resolveRef(query: string): { work: string; id: string } | null {
  const parts = query.trim().toLowerCase().replace(/[.,:]/g, " ").replace(/\s+/g, " ").split(" ").filter(Boolean);
  if (parts.length < 2) return null;
  const work = REF_TO_WORK[parts[0]];
  if (!work) return null;
  let i = 1;
  const div = DIV_SLUG[parts[i]];
  if (div) i++;
  const nums = parts.slice(i);
  if (nums.length && !nums.every((n) => /^\d+(?:[-–]\d+)?$/.test(n))) return null; // хвост не числовой — не ссылка
  if (!div && !nums.length) return null; // одно название книги — это поиск книги, не ссылка
  return { work, id: [work, ...(div ? [div] : []), ...nums].join(".") };
}

/* ЗКН-Ф023 — КИРИЛЛИЦА ИЩЕТСЯ НОРМАЛИЗАЦИЕЙ, А НЕ КЛАССАМИ РЕГИСТРА.
 *
 * SQLite не складывает регистр для не-ASCII. Обходили это классом `[аА]` на КАЖДУЮ
 * букву — и упёрлись в стену: **D1 ограничивает GLOB-шаблон 50 БАЙТАМИ** (измерено:
 * 7 классов проходят, 8 — «LIKE or GLOB pattern too complex»). Класс `[аА]` стоит
 * 6 байт. Значит потолок — **8 кириллических букв**.
 *
 *   «прабхупада»    — 10 букв
 *   «бхактиведанта» — 13 букв
 *   «нитьянанда»    — 10 букв
 *
 * Поиск по личностям ОТДАВАЛ 500 на любое настоящее имя, а клиент показывал
 * «Ничего не найдено». Найти Шрилу Прабхупаду в приложении было НЕЛЬЗЯ.
 *
 * Костыль в `/api/search` (обрезать число классов шестью) лечил падение, но не
 * поиск: с 7-й буквы регистр переставал складываться. А `/api/entities` жил СВОЕЙ
 * копией этой же логики — без обрезки — и падал. Копия разъехалась (ЗКН-Д002).
 *
 * ЛЕЧЕНИЕ. Складываем ОБЕ стороны к одному виду — нижний регистр, без диакритики —
 * и ищем подстроку через `instr`. Длина запроса больше не упирается ни во что:
 *
 *   колонка:  normSql("n.value")   → SQL-цепочка replace() (SQLite lower() — только ASCII)
 *   запрос:   normNeedle(q)        → тот же свод в JS (NFKD снимает диакритику разом)
 *
 * Побочная выгода: «prabhupada» теперь находит «Prabhupāda», «шри» — «Śrī».
 */
const FOLD: readonly (readonly [string, string])[] = [
  ...[..."АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ"].map((c) => [c, c.toLowerCase()] as const),
  ["Ё", "е"], ["ё", "е"],
  ["Ā","a"],["ā","a"],["Ī","i"],["ī","i"],["Ū","u"],["ū","u"],
  ["Ṛ","r"],["ṛ","r"],["Ṝ","r"],["ṝ","r"],["Ḷ","l"],["ḷ","l"],["Ḹ","l"],["ḹ","l"],
  ["Ṅ","n"],["ṅ","n"],["Ñ","n"],["ñ","n"],["Ṭ","t"],["ṭ","t"],["Ḍ","d"],["ḍ","d"],
  ["Ṇ","n"],["ṇ","n"],["Ś","s"],["ś","s"],["Ṣ","s"],["ṣ","s"],["Ḥ","h"],["ḥ","h"],
  ["Ṁ","m"],["ṁ","m"],["Ṃ","m"],["ṃ","m"],
] as const;

/** Колонка → нормализованный вид, прямо в SQL. */
function normSql(col: string): string {
  let s = `lower(${col})`;
  for (const [from, to] of FOLD) s = `replace(${s},'${from}','${to}')`;
  return s;
}

/** Запрос → тот же нормализованный вид. Обе стороны обязаны совпасть. */
function normNeedle(q: string): string {
  return q.toLowerCase()
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")   // снимает диакритику IAST разом
    .replace(/ё/g, "е")
    // «уджвала» должна находить «Уджжвала», «удхава» — «Уддхаву»: двойные буквы пишут по-разному. Тот же свод — в указателе.
    // 27.12.2026: «бхагавад гита» не находила «Бхагавад-гиту», «чайтания» — «Чайтанью». Дефис равен пробелу,
    // мягкий знак перед гласной — «и» (тот же свод в tools/library/build_search_index.py).
    .replace(/[-‐‑–—]+/g, " ").replace(/\s+/g, " ")
    .replace(/[ьъ](?=[аеиоуюя])/g, "и")
    .replace(/(.)\1+/g, "$1")
    .trim();
}

/* 26.12.2026 · ПОИСК ОТДАВАЛ 500 НА ЛЮБОЙ ЗАПРОС ОТ ДВУХ БУКВ.
 * Свёртка — 68 вложенных replace(). Сама по себе она проходит, но стоило ей оказаться внутри EXISTS
 * или в длинном условии, D1 отвечал «Expression tree is too large (maximum depth 100)», воркер падал
 * (ошибка 1101), а человек видел пустой поиск. То же — фильтр ?q= у /api/entities.
 *
 * Вторая причина — перегрузка: свёртка считалась по каждой строке каждой таблицы на каждый набранный символ,
 * и D1 отвечал «DB is overloaded» — уже всему приложению. Свёрнутый вид теперь лежит в таблице search_index
 * (миграция 0027, строит tools/library/build_search_index.py раз в сутки), запрос ищет подстроку в готовой колонке. */

// FTS5 MATCH из пользовательского ввода: буквенно-цифровые токены, неявный AND,
// префиксная «звёздочка» на последнем токене для поиска на лету. Операторы FTS
// (кавычки, скобки, двоеточия и т.п.) отсекаются токенизацией.
function ftsMatch(q: string): string | null {
  const toks = q.toLowerCase().match(/[\p{L}\p{N}]+/gu);
  if (!toks || !toks.length) return null;
  return toks.map((t, i) => (i === toks.length - 1 ? t + "*" : t)).join(" ");
}

// Расширенный MATCH: все токены префиксами через OR — для recall (опечатка/пропуск
// слова). bm25 всё равно поднимает наверх стихи, где совпали все слова.
function ftsMatchOr(q: string): string | null {
  const toks = q.toLowerCase().match(/[\p{L}\p{N}]+/gu);
  if (!toks || !toks.length) return null;
  return toks.map((t) => t + "*").join(" OR ");
}

// Сниппет вокруг совпадения в произвольном тексте (молитвы/страницы — без FTS).
// Регистронезависимо: JS toLowerCase знает кириллицу. Окно ~160 символов вокруг
// первого совпадения фразы целиком, иначе — первого токена.
function bodySnippet(body: string, q: string, max = 160): string | null {
  if (!body) return null;
  const lc = body.toLowerCase();
  const ql = q.toLowerCase().trim();
  let idx = ql ? lc.indexOf(ql) : -1;
  if (idx < 0) {
    const tok = ql.match(/[\p{L}\p{N}]+/u)?.[0];
    if (tok) idx = lc.indexOf(tok);
  }
  if (idx < 0) return null;
  const start = Math.max(0, idx - 50);
  const slice = body.slice(start, start + max).replace(/\s+/g, " ").trim();
  if (!slice) return null;
  return (start > 0 ? "…" : "") + slice + (start + max < body.length ? "…" : "");
}
// Начало текста как запасной контекст (для статей без подзаголовка).
function introOf(body: string, max = 140): string {
  const o = (body || "").replace(/\s+/g, " ").trim();
  return o.length > max ? o.slice(0, max) + "…" : o;
}

// ── Обложка по стандарту BBT (единая для всех книг) ──
// Вёрстка обложки вынесена в общий модуль src/pdfCover.ts — её переиспользуют и
// серверный рендер (этот воркер), и пре-генерация PDF в CI (scripts/genpdf).
// Рендер обложки в одностраничный PDF (без колонтитулов, на всю страницу).
async function renderCoverPdf(
  page: Awaited<ReturnType<Awaited<ReturnType<typeof puppeteer.launch>>["newPage"]>>,
  book: BookData,
  origin: string,
  volume?: string,
  range?: string,
): Promise<Uint8Array> {
  const imgUrl = origin + (book.covers[0] ?? "/og-default.png");
  await page.setContent(
    coverHtml({
      titleLine1: book.titleLine1, titleLine2: book.titleLine2, iast: book.iast,
      tagline: book.tagline, author: book.author, imgUrl, uniformTitle: book.uniformTitle,
      volume, range,
    }),
    { waitUntil: "load", timeout: 60000 },
  );
  // Дожидаемся загрузки иллюстрации (и шрифтов), но не дольше ~8с — обложка без
  // картинки всё равно валидна, поэтому по таймауту печатаем как есть.
  try {
    await Promise.race([
      page.evaluate(() => Promise.all([
        ...[...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })),
        (document as unknown as { fonts?: { ready?: Promise<unknown> } }).fonts?.ready ?? 0,
      ])),
      new Promise((r) => setTimeout(r, 8000)),
    ]);
  } catch { /* печатаем что есть */ }
  return await page.pdf({
    format: "A4",
    printBackground: true,
    timeout: 60000,
    displayHeaderFooter: false,
    margin: { top: "0", bottom: "0", left: "0", right: "0" },
  });
}

// ── Серверный рендер PDF через Cloudflare Browser Rendering ──
// Открываем печатный режим SPA (/?pdf=…) в headless Chrome и снимаем page.pdf
// с настоящими полями на каждой странице и колонтитулом с нумерацией. Для
// уровня книги/лилы спереди прикрепляется обложка BBT (см. renderCoverPdf).
async function handlePdf(env: Env, url: URL): Promise<Response> {
  if (url.searchParams.has("lib")) return libraryPdf(url, () => puppeteer.launch(env.BROWSER), pdfDoc);   // «Книги Шрилы Прабхупады» на сайте Махабхава Дхамы
  const kind = url.searchParams.get("kind");
  const work = url.searchParams.get("work") || "bg";
  const lila = url.searchParams.get("lila") || "";
  const from = url.searchParams.get("from") || "";
  const to = url.searchParams.get("to") || "";
  const div = url.searchParams.get("div") || "";
  const n = url.searchParams.get("n") || "";
  const ref = url.searchParams.get("ref") || "";
  const bare = url.searchParams.get("bare") === "1";
  // Том (название лилы/песни) и диапазон для обложки — присылает клиент, чтобы
  // воркер оставался книго-независимым (для ЧЧ есть запасной ccLilaName).
  const label = url.searchParams.get("label") || "";
  const rangeParam = url.searchParams.get("range") || "";
  const ccLilaName = (s: string) => s === "adi" ? "Ади-лила" : s === "madhya" ? "Мадхья-лила" : s === "antya" ? "Антья-лила" : s;
  // Книга для обложки/имени файла — единый источник BookData (по умолчанию БГ).
  const book: BookData = BOOKS[work] ?? BOOKS.bg;
  let printPath: string;
  let filename: string;
  // Параметры обложки (только для уровня книги/лилы); иначе обложка не нужна.
  let coverVolume: string | undefined;
  let coverRange: string | undefined;
  if (kind === "book") {
    // Книга целиком (БГ — стихи, прозовые книги — главы прозы): печатный режим
    // тянет содержимое по work.
    printPath = `/?pdf=book${work && work !== "bg" ? `&work=${encodeURIComponent(work)}` : ""}`;
    filename = `${bookFullTitle(book)}.pdf`;
  } else if (kind === "lila" && lila) {
    printPath = `/?pdf=lila&work=${encodeURIComponent(work)}&lila=${encodeURIComponent(lila)}${from ? `&from=${encodeURIComponent(from)}` : ""}${to ? `&to=${encodeURIComponent(to)}` : ""}${bare ? "&bare=1" : ""}`;
    coverVolume = label || ccLilaName(lila);
    coverRange = rangeParam || undefined;
    filename = `${bookFullTitle(book)}. ${coverVolume}.pdf`;
  } else if (kind === "cover" && lila) {
    // Только обложка — одна на лилу при клиентской склейке частей (pdf-lib).
    printPath = "";
    coverVolume = label || ccLilaName(lila);
    coverRange = rangeParam || undefined;
    filename = `${bookFullTitle(book)}. ${coverVolume}. Обложка.pdf`;
  } else if (kind === "lilamerged" && lila) {
    // Одна лила = ОДИН файл. Обложка + части (ranges) рендерятся в ОДНОЙ сессии
    // браузера (ОДИН запуск вместо десятков → не упираемся в rate-limit Cloudflare
    // «Unable to create new browser: 429») и склеиваются на сервере (pdf-lib).
    printPath = "";
    coverVolume = label || ccLilaName(lila);
    coverRange = rangeParam || undefined;
    filename = `${bookFullTitle(book)}. ${coverVolume}.pdf`;
  } else if (kind === "chapter" && div) {
    // ЧЧ/ШБ: глава по division id (<work>.<lila>.<n>)
    printPath = `/?pdf=chapter&work=${encodeURIComponent(work)}&div=${encodeURIComponent(div)}`;
    const parts = div.split(".");
    filename = `${bookFullTitle(book)}. ${ccLilaName(parts[1] ?? "")}. Глава ${parts[2] ?? ""}.pdf`;
  } else if (kind === "chapter" && n) {
    printPath = `/?pdf=chapter&work=${encodeURIComponent(work)}&n=${encodeURIComponent(n)}`;
    filename = `${bookFullTitle(book)}. Глава ${n}.pdf`;
  } else if (kind === "card") {
    // Печатная карточка: место/ресторан/личность/документ/бхаджан/киртан.
    const ctype = url.searchParams.get("type") || "";
    const cid = url.searchParams.get("id") || "";
    const cname = url.searchParams.get("name") || "Карточка";
    if (!ctype || !cid) return new Response("bad request", { status: 400, headers: { "X-Robots-Tag": NOINDEX } });
    const extra = ["album", "track", "tab", "sub"].map((k) => { const v = url.searchParams.get(k); return v ? `&${k}=${encodeURIComponent(v)}` : ""; }).join("");
    printPath = `/?pdf=card&type=${encodeURIComponent(ctype)}&id=${encodeURIComponent(cid)}${extra}`;
    filename = `${cname}.pdf`;
  } else if (kind === "verse" && ref) {
    printPath = `/?pdf=verse&work=${encodeURIComponent(work)}&ref=${encodeURIComponent(ref)}`;
    const rd = ref.replace(/^[^\d]*/, "");
    const vch = rd.split(".")[0];
    const vseg = rd.includes(".") ? rd.slice(rd.indexOf(".") + 1) : "";
    filename = `${bookFullTitle(book)}. Глава ${vch}${vseg ? `. Стих ${vseg}` : ""}.pdf`;
  } else {
    return new Response("bad request", { status: 400, headers: { "X-Robots-Tag": NOINDEX } });
  }
  const target = url.origin + printPath;
  const coverOnly = kind === "cover";
  const wantCover = kind === "book" || (kind === "lila" && !bare) || coverOnly || kind === "lilamerged";

  // ── Кэш на «крае» Cloudflare ───────────────────────────────────────────────
  // Тяжёлые сборки (целая книга / лила) рендерятся ОДИН раз, дальше отдаются из
  // кэша любому числу пользователей мгновенно — без запуска браузера. Это и есть
  // масштабируемость: рендерер трогается один раз на книгу/лилу, а не на каждое
  // скачивание. ?fresh=1 — принудительно пересобрать (после правок контента).
  const cacheable = kind === "lilamerged" || kind === "book";
  // PDF_CACHE_REV (см. src/pdfRev.ts) — версия edge-ключа. Бамп орфанит ВСЕ ранее
  // закэшированные book/lila-PDF (они immutable на год), заставляя пересобрать с
  // актуальной обложкой/контентом. Тот же ключ клиент шлёт как ?v=, пробивая и кэш браузера.
  const cacheKey = cacheable
    ? new Request(`https://pdfcache.internal/${PDF_CACHE_REV}/${encodeURIComponent(work)}/${kind === "book" ? "book" : "lila-" + encodeURIComponent(lila)}`)
    : null;
  const fresh = url.searchParams.get("fresh") === "1";
  const edge = (caches as unknown as { default: Cache }).default;
  if (cacheKey && !fresh) {
    try { const hit = await edge.match(cacheKey); if (hit) return hit; } catch { /* промах — рендерим */ }
  }
  const cacheCtl = cacheable ? "public, max-age=31536000, immutable" : "no-store";

  let browser: Awaited<ReturnType<typeof puppeteer.launch>> | undefined;
  try {
    browser = await puppeteer.launch(env.BROWSER);
    const page = await browser.newPage();
    // page.pdf() по умолчанию ограничен 30с (через CDP Page.printToPDF). Большие
    // лилы ЧЧ — сотни страниц, сериализация > 30с → page.pdf падал и возвращался
    // 500 → клиент уходил в печать. Поднимаем дефолтный таймаут страницы.
    page.setDefaultTimeout(280000);
    // Обложку рендерим ПЕРВОЙ (setContent), пока страница не ушла на тело.
    let coverBytes: Uint8Array | undefined;
    if (wantCover) {
      try { coverBytes = await renderCoverPdf(page, book, url.origin, coverVolume, coverRange); }
      catch { coverBytes = undefined; /* обложка не критична — лучше без неё, чем 500 */ }
    }
    if (coverOnly) {
      if (!coverBytes) return new Response("cover render failed", { status: 500, headers: { "X-Robots-Tag": NOINDEX } });
      return new Response(coverBytes, { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(filename)}`, "X-Robots-Tag": NOINDEX, "Cache-Control": "no-store" } });
    }
    if (kind === "lilamerged") {
      // Рендерим части лилы по очереди в ОДНОЙ вкладке (page.goto — без новых
      // запусков браузера) и склеиваем: обложка + части → один PDF на лилу.
      const ranges = (url.searchParams.get("ranges") || "").split(",").map((s) => s.trim()).filter(Boolean);
      const escH = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const headerText = `${bookFullTitle(book)}${coverVolume ? ` · ${coverVolume}` : ""}`;
      const headerT = `<div style="width:100%;padding:0 16mm;text-align:center;-webkit-print-color-adjust:exact;print-color-adjust:exact;"><div style="font-family:Georgia,'Times New Roman',serif;font-size:8px;letter-spacing:1.5px;line-height:1.3;text-transform:uppercase;color:#9a9a9e;">${escH(headerText)}</div></div>`;
      const footerT = `<div style="width:100%;padding:0 18mm;font-family:Georgia,'Times New Roman',serif;text-align:center;line-height:1.45;color:#8a8a8e;-webkit-print-color-adjust:exact;print-color-adjust:exact;"><div style="font-size:8.5px;letter-spacing:2px;">ISKCON ONE LOVE</div><div style="font-size:8px;letter-spacing:1px;color:#a7a8b0;">iskcone.com</div></div>`;
      await page.setViewport({ width: 820, height: 1160, deviceScaleFactor: 1 });
      const PDFDocument = await pdfDoc();
      const merged = await PDFDocument.create();
      if (coverBytes) {
        try { const c = await PDFDocument.load(coverBytes); for (const p of await merged.copyPages(c, c.getPageIndices())) merged.addPage(p); }
        catch { /* обложка не критична */ }
      }
      for (const rg of ranges) {
        const [f, t] = rg.split("-");
        const sub = `${url.origin}/?pdf=lila&work=${encodeURIComponent(work)}&lila=${encodeURIComponent(lila)}&from=${encodeURIComponent(f)}&to=${encodeURIComponent(t || f)}&bare=1`;
        await page.goto(sub, { waitUntil: "domcontentloaded", timeout: 60000 });
        try { await page.waitForFunction("window.__pdfReady === true", { timeout: 150000 }); } catch { /* печатаем что отрисовалось */ }
        const partPdf = await page.pdf({ format: "A4", printBackground: true, timeout: 220000, displayHeaderFooter: true, headerTemplate: headerT, footerTemplate: footerT, margin: { top: "20mm", bottom: "22mm", left: "18mm", right: "18mm" } });
        const pd = await PDFDocument.load(partPdf as unknown as Uint8Array);
        for (const p of await merged.copyPages(pd, pd.getPageIndices())) merged.addPage(p);
      }
      if (merged.getPageCount() === 0) return new Response("pdf render failed: empty", { status: 500, headers: { "X-Robots-Tag": NOINDEX } });
      const out = await merged.save();
      const resp = new Response(out, { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(filename)}`, "X-Robots-Tag": NOINDEX, "Cache-Control": cacheCtl } });
      if (cacheKey) { try { await edge.put(cacheKey, resp.clone()); } catch { /* кэш не критичен */ } }
      return resp;
    }
    await page.setViewport({ width: 820, height: 1160, deviceScaleFactor: (kind === "book" || kind === "lila") ? 1 : 2 });
    await page.goto(target, { waitUntil: "domcontentloaded", timeout: 60000 });
    try {
      // Книга/лила тяжёлые (вся «Гита» ≈ 1100 стр.; лилы ЧЧ — сотни страниц) —
      // даём дорисоваться; по таймауту печатаем что успело отрисоваться.
      await page.waitForFunction("window.__pdfReady === true", { timeout: kind === "book" ? 110000 : kind === "lila" ? 180000 : 45000 });
    } catch {
      /* отрисовка затянулась — печатаем что отрисовалось */
    }
    // Текст верхнего колонтитула задаёт сама страница (window.__pdfHeader):
    //   книга → «Бхагавад-гита как она есть»
    //   глава → «… · {название главы}»
    //   стих  → «… · {глава} · Текст N»
    let headerText = "Бхагавад-гита как она есть";
    try {
      const h = await page.evaluate(() => (window as unknown as { __pdfHeader?: string }).__pdfHeader);
      if (h && typeof h === "string") headerText = h;
    } catch { /* ignore */ }
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    // Нижний колонтитул: номер страницы сверху, затем бренд (ISKCON ONE LOVE / iskcone.com).
    const footer =
      `<div style="width:100%;padding:0 18mm;font-family:Georgia,'Times New Roman',serif;text-align:center;line-height:1.45;color:#8a8a8e;-webkit-print-color-adjust:exact;print-color-adjust:exact;">` +
      (bare ? "" : `<div style="font-size:8px;"><span class="pageNumber"></span> / <span class="totalPages"></span></div>`) +
      `<div style="font-size:8.5px;letter-spacing:2px;margin-top:2.5px;">ISKCON ONE LOVE</div>` +
      `<div style="font-size:8px;letter-spacing:1px;color:#a7a8b0;">iskcone.com</div></div>`;
    // Верхний колонтитул — на каждой странице. Структура как у футера, чтобы Chrome его рисовал.
    const header =
      `<div style="width:100%;padding:0 16mm;text-align:center;-webkit-print-color-adjust:exact;print-color-adjust:exact;">` +
      `<div style="font-family:Georgia,'Times New Roman',serif;font-size:8px;letter-spacing:1.5px;line-height:1.3;text-transform:uppercase;color:#9a9a9e;">${esc(headerText)}</div></div>`;
    const bodyPdf = await page.pdf({
      format: "A4",
      printBackground: true,
      timeout: 270000,
      displayHeaderFooter: true,
      headerTemplate: header,
      footerTemplate: footer,
      margin: { top: "20mm", bottom: "22mm", left: "18mm", right: "18mm" },
    });
    // Прикрепляем обложку спереди (pdf-lib): обложка + тело → один документ.
    let out: Uint8Array = bodyPdf as unknown as Uint8Array;
    if (coverBytes) {
      try {
        const PDFDocument = await pdfDoc();
        const merged = await PDFDocument.create();
        const cover = await PDFDocument.load(coverBytes);
        const body = await PDFDocument.load(bodyPdf as unknown as Uint8Array);
        for (const p of await merged.copyPages(cover, cover.getPageIndices())) merged.addPage(p);
        for (const p of await merged.copyPages(body, body.getPageIndices())) merged.addPage(p);
        out = await merged.save();
      } catch { out = bodyPdf as unknown as Uint8Array; /* при сбое склейки отдаём тело */ }
    }
    const resp = new Response(out, {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `inline; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "X-Robots-Tag": NOINDEX,
        "Cache-Control": cacheCtl,
      },
    });
    if (cacheKey) { try { await edge.put(cacheKey, resp.clone()); } catch { /* кэш не критичен */ } }
    return resp;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response("pdf render failed: " + msg, { status: 500, headers: { "X-Robots-Tag": NOINDEX } });
  } finally {
    if (browser) { try { await browser.close(); } catch { /* ignore */ } }
  }
}

// ── Open-Graph / share preview metadata (read by social crawlers despite noindex) ──
function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

interface OG { title: string; description: string; image: string; url: string; locale?: string; /** Для <html lang>. */ lang?: string; twins?: [string, string][]; }

/** Превью разделов: первый сегмент адреса → имя раздела и одна строка о нём.
 *  Адреса берутся из реестра ROUTES, а не строками (ЗКН-Н020). */
const OG_SECTIONS: Record<string, [string, string]> = {
  [ROUTES.books()]: ["Книги", "Книги Шрилы Прабхупады и ачарьев: читайте и слушайте."],
  [ROUTES.katha()]: ["Катха", "Лекции и катха вайшнавов: слушайте по голосам и циклам."],
  [ROUTES.kirtans()]: ["Киртаны", "Киртаны вайшнавов: слушайте по исполнителям и альбомам."],
  [ROUTES.bhajans()]: ["Бхаджаны", "Молитвы ачарьев: текст, перевод и запись."],
  [ROUTES.hero()]: ["Личности", "Ачарьи, спутники Господа и вайшнавы: жизнь, наследие и связи."],
  [ROUTES.dhama()]: ["Святые дхамы", "Святые места Враджа, Навадвипы и Пури."],
  [ROUTES.prasad()]: ["Прасад", "Рецепты для предложения Господу."],
  [ROUTES.calendar()]: ["Календарь", "Вайшнавский календарь: экадаши и праздники."],
  [ROUTES.darshan()]: ["Даршан", "Ежедневный даршан Божеств."],
  [ROUTES.iskcon()]: ["ИСККОН", "Храмы, центры и рестораны ИСККОН по всему миру."],
  "/gauranga-lila": ["Гауранга Лила", "Спутники Гауранги Махапрабху: пять волн санкиртаны, ачарьи и ИСККОН."],
  "/krishna-lila": ["Кришна Лила", "Спутники Шри Кришны во Врадже — по расам, от шанты до мадхурьи."],
  "/bhagavatam-lila": ["Шримад Бхагаватам", "Аватары, мудрецы, цари и преданные «Шримад-Бхагаватам»."],
  "/mahabharata-lila": ["Махабхарата", "Герои «Махабхараты»."],
  "/ramayana-lila": ["Рамаяна", "Герои «Рамаяны»."],
  "/japa": ["Джапа", "Счётчик кругов маха-мантры."],
  "/search": ["Поиск", "Личности, книги, стихи, святые места, молитвы и киртаны."],
};
const OG_BRAND = "Mahābhāva Dhāma.";   // 26.12.2026: у сайта одно имя: имя во вкладке и в превью то же, что в шапке

async function notFound(request: Request, env: Env, url: URL): Promise<Response> {
  const head = request.method === "HEAD";
  const files = head ? null : await env.ASSETS.fetch(new Request(url.origin + "/seo/files.json"))
    .then(r => r.ok && r.headers.get("Content-Type")?.includes("application/json") ? r.json<{ css?: string[] }>() : null)
    .catch(() => null);
  return missingPage(url.pathname, head, files?.css);
}

/** null означает подтверждённое отсутствие. При сбое базы разрешаем приложению
 * повторить поиск, не превращая временный отказ в постоянное удаление адреса. */
async function ogForEntity(url: URL, env: Env, base: OG): Promise<OG | null> {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (appScreen(path)) return base;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const row = await Promise.race([
      env.DB.prepare(LOOKUP).bind(path.slice(1), path).first<Match>(),
      new Promise<null>(resolve => { timeout = setTimeout(() => resolve(null), 500); }),
    ]);
    if (!row) return base;
    if (!row.entity && !row.content && !row.prayer) return null;
    if (!row.entity || !row.name) return base;
    const sum = (row.summary || "").replace(/\s+/g, " ").trim();
    return {
      ...base,
      title: `${row.name}. ${OG_BRAND}`,
      description: sum ? (sum.length > 200 ? sum.slice(0, 197).replace(/[\s,;:—-]+\S*$/, "") + "…" : sum) : base.description,
    };
  } catch { return base; } finally { clearTimeout(timeout); }
}

/** Derive share metadata from the route. Books come straight from books.ts (single source);
 *  sections get their own title; every other page falls back to the default lockup. */
function ogFor(url: URL): OG {
  const origin = url.origin;
  const pageUrl = origin + url.pathname;
  const segs = url.pathname.split("/").filter(Boolean);
  // Книга: канонический адрес — слаг в КОРНЕ (/bhagavad-gita/…); /book/<id> — прежний.
  // Раньше узнавался только прежний, и после переезда книг в корень их превью
  // стало общим (аудит 24.12.2026, В2).
  const bookKey = segs[0] === "book" ? segs[1] : segs[0] ? bookWork(segs[0]) : null;
  const b = bookKey ? BOOKS[bookKey] : undefined;
  if (b) {
    // 27.12.2026: ссылка на стих или главу называлась как вся книга. Теперь в имени — само место:
    // «Шримад-Бхагаватам 10.31.1», «Шри Чайтанья-чаритамрита, Мадхья 8.57».
    const rest = (segs[0] === "book" ? segs.slice(2) : segs.slice(1)).map((x) => x.toLowerCase());
    const LILA: Record<string, string> = { adi: "Ади", madhya: "Мадхья", antya: "Антья" };
    const part = rest[0] && LILA[rest[0]] ? LILA[rest.shift() as string] : "";
    const nums = rest.filter((x) => /^\d{1,3}(-\d{1,3})?$/.test(x)).slice(0, 3);
    const ref = nums.length === rest.length && nums.length ? nums.join(".") : "";
    const place = [part, ref].filter(Boolean).join(" ");
    const sep = part ? ", " : nums.length === 1 ? ", глава " : " ";
    const title = place ? bookShareTitle(b).replace(". " + OG_BRAND, `${sep}${place}. ${OG_BRAND}`) : bookShareTitle(b);
    return { title, description: b.description, image: origin + bookShareImage(b), url: pageUrl };
  }
  // Презентация Mahābhāva Dhāma: главная (и прежний адрес /mahabhava), семь частей, /what-is-mahabhava и /movement. Язык берётся из адреса, страницы на других языках — src/dhama/langs.ts.
  const path = segs[0] === "mahabhava" && segs.length === 1 ? "/" : "/" + segs.join("/"), part = isHome(path) ? { slug: "", lang: langAt(path)[0] } : dhamaPage(path);
  if (part) {
    const l = part.lang, tongues = { url: origin + at(l, part.slug), locale: LANGS[l].og, lang: LANGS[l].tag, twins: twins(part.slug).map(([k, u]): [string, string] => [k, origin + u]) };
    if (!part.slug) return { title: pageTitle(l, ""), description: say(l, HOME_CARD.say), image: origin + shareOf(""), ...tongues };
    return { title: pageTitle(l, part.slug), description: say(l, sayOf(part.slug)), image: origin + shareOf(part.slug), ...tongues };
  }
  const sec = segs[0] ? OG_SECTIONS["/" + segs[0]] : undefined;
  return {
    title: sec ? `${sec[0]}. ${OG_BRAND}` : OG_BRAND,
    description: sec ? sec[1] : "Священные тексты в сознании Кришны: читайте, слушайте и делитесь.",
    image: origin + "/og-default.png",
    url: pageUrl,
  };
}

function ogTagsHtml(o: OG): string {
  return [
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Mahābhāva Dhāma">`,
    `<meta property="og:locale" content="${o.locale ?? "ru_RU"}">`,
    `<meta property="og:title" content="${esc(o.title)}">`,
    `<meta property="og:description" content="${esc(o.description)}">`,
    `<meta property="og:url" content="${esc(o.url)}">`,
    `<meta property="og:image" content="${esc(o.image)}">`,
    `<meta name="description" content="${esc(o.description)}">`,
    `<link rel="canonical" href="${esc(o.url)}">`,
    ...(o.twins ?? []).map(([l, u]) => `<link rel="alternate" hreflang="${l}" href="${esc(u)}">`),
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(o.title)}">`,
    `<meta name="twitter:description" content="${esc(o.description)}">`,
    `<meta name="twitter:image" content="${esc(o.image)}">`,
  ].join("");
}

class HeadInjector {
  constructor(private readonly html: string) {}
  element(el: Element) { el.append(this.html, { html: true }); }
}
class TitleRewriter {
  constructor(private readonly title: string) {}
  element(el: Element) { el.setInnerContent(this.title); }
}

// ── Audio: stream Bhagavad-gita recordings from Internet Archive through our origin ──
// Two IA items hold the audio: iskcone-bg (verse-by-verse) and iskcone-bg-comments
// (with commentary; also carries the 4 intro tracks 00.0X.*). We proxy the bytes so the
// app stays same-origin (no CORS), Cloudflare edge-caches them, and the IA identifiers
// stay out of the client. The playlist manifest is built live from each item's IA
// metadata, so new uploads appear automatically without code changes.
const AUDIO_ITEMS = { plain: "iskcone-bg", commentary: "iskcone-bg-comments" } as const;

// Readable Russian titles for the commentary-only intro tracks (no chapter number).
const BG_INTRO_TITLES: Record<string, string> = {
  "00.01.Predystoriya": "Предыстория",
  "00.02.Predislovie": "Предисловие",
  "00.03.Vvedenie": "Введение",
  "00.04.Molitvy.mangalacharana": "Мангала-ачарана",
};

interface IaFile { name: string; source?: string; format?: string; length?: string; }
interface AudioTrack {
  kind: "intro" | "chapter" | "song";
  pos: number;            // 0-based position within this mode's playlist
  chapter: number | null; // chapter number, or null for intros/songs
  title: string;
  file: string;
  url: string;            // same-origin proxy URL
  durationSec: number | null;
  lila?: string;          // CC: adi|madhya|antya · SB: номер песни (синхронизация с читалкой)
  lilaLabel?: string;     // CC: «Ади-лила» · SB: «Песнь 10»
  part?: number | null;   // CC only: part index when a chapter is split (else null)
  group?: string;         // суб-таб очереди; по умолчанию = lila. ШБ: глава внутри песни
  groupLabel?: string;    // ШБ: «Глава 14»
  chapterTitle?: string;  // ШБ: «Молитвы Господа Брахмы» — название главы для подписи плеера
  ref?: string | null;    // ШБ: стих дорожки («ШБ 10.14.21-22»)
  covers?: string[];      // ШБ: ВСЕ стихи книги, которые дорожка покрывает. Нарезка канала и
                          // издания расходится: аудио «18-20» = книга «18-19» + «20» — один
                          // файл на ДВА стиха. Иначе «Слушать» со стиха 20 сказал бы «скоро»,
                          // хотя звук есть.
  artist?: string;        // kirtan only: исполнитель (отображаемое имя)
  album?: string;         // kirtan only: название альбома
  /* ЗКН-Н090 — У АУДИОТЕКИ ТРИ УРОВНЯ: ГОЛОС → СОБРАНИЕ → ЗАПИСЬ.
   * Дорожка несла ТОЛЬКО отображаемые строки (`artist`/`album`) — по ним нельзя
   * ни сгруппировать, ни отфильтровать, ни собрать очередь: имена совпадают,
   * склоняются и меняются. Слаг — машинный ключ, он и есть уровень. */
  authorSlug?: string;    // слаг рассказчика (катха) / исполнителя (киртан)
  collectionId?: string;  // слаг цикла (катха) / альбома (киртан)
}

function audioDuration(len?: string): number | null {
  if (!len) return null;
  if (len.includes(":")) {
    const parts = len.split(":").map(Number);
    return parts.some((x) => Number.isNaN(x)) ? null : parts.reduce((a, b) => a * 60 + b, 0);
  }
  const n = Number(len);
  return Number.isNaN(n) ? null : Math.round(n);
}

async function audioTracks(identifier: string, origin: string, titles: Map<number, string>): Promise<AudioTrack[]> {
  const meta = await fetch(`https://archive.org/metadata/${identifier}`, {
    headers: { accept: "application/json" },
    cf: { cacheEverything: true, cacheTtl: 300 },
  });
  if (!meta.ok) return [];
  const data = (await meta.json()) as { files?: IaFile[] };
  const originals = (data.files || []).filter((f) => f.source === "original" && /\.mp3$/i.test(f.name));
  const intros: AudioTrack[] = [];
  const chapters: AudioTrack[] = [];
  for (const f of originals) {
    const stem = f.name.replace(/\.mp3$/i, "");
    const url = `${origin}/audio/${identifier}/${f.name}${AUDIO_CACHE_BUST}`;
    const durationSec = audioDuration(f.length);
    const introM = stem.match(/^00\.(\d+)\./);
    if (introM) {
      intros.push({
        kind: "intro",
        pos: parseInt(introM[1], 10),
        chapter: null,
        title: BG_INTRO_TITLES[stem] || stem.replace(/^[\d.]+/, "").replace(/[._-]+/g, " ").trim() || stem,
        file: f.name,
        url,
        durationSec,
      });
    } else {
      const chM = stem.match(/^(\d{1,2})\./);
      const chapter = chM ? parseInt(chM[1], 10) : 0;
      chapters.push({
        kind: "chapter",
        pos: chapter,
        chapter,
        title: titles.get(chapter) || `Глава ${chapter}`,
        file: f.name,
        url,
        durationSec,
      });
    }
  }
  intros.sort((a, b) => a.pos - b.pos);
  chapters.sort((a, b) => (a.chapter || 0) - (b.chapter || 0));
  const ordered = [...intros, ...chapters];
  ordered.forEach((t, i) => (t.pos = i));
  return ordered;
}

async function audioManifest(env: Env, origin: string): Promise<Response> {
  // Chapter titles come straight from D1 (single source of truth for the book structure).
  const { results } = await env.DB.prepare(
    `SELECT CAST(number AS INTEGER) AS n, json_extract(title,'$.ru') AS title_ru
     FROM divisions WHERE work_id='bg' ORDER BY n`
  ).all<{ n: number; title_ru: string }>();
  const titles = new Map<number, string>();
  for (const r of results) titles.set(r.n, r.title_ru);
  const [plain, commentary] = await Promise.all([
    audioTracks(AUDIO_ITEMS.plain, origin, titles),
    audioTracks(AUDIO_ITEMS.commentary, origin, titles),
  ]);
  return json({
    book: "bg",
    modes: {
      plain: { identifier: AUDIO_ITEMS.plain, tracks: plain },
      commentary: { identifier: AUDIO_ITEMS.commentary, tracks: commentary },
    },
  });
}

// ── «Нектар преданности» (Бхакти-расамрита-синдху): прозовая книга, ОДИН IA-элемент ──
// Имена файлов источника: главы «Нектар_преданности_<I|II|III>_<NN>_<…>.mp3» (номер
// главы 1..51 берём по якорю «римская часть + число»); передняя материя — три файла
// без римской части, с нулевым маркером: «…_000_Наука_бхакти_йоги», «…_00_Предисловие»,
// «… - 0 Введение». Заголовки глав — из D1 (work_id='brs'); тексты в именах файлов
// косметические. Форма манифеста как у БГ (modes.plain.tracks); комментариев нет (проза).
async function brsAudioTracks(identifier: string, origin: string, titles: Map<number, string>): Promise<AudioTrack[]> {
  const meta = await fetch(`https://archive.org/metadata/${identifier}`, {
    headers: { accept: "application/json" },
    cf: { cacheEverything: true, cacheTtl: 300 },
  });
  if (!meta.ok) return [];
  const data = (await meta.json()) as { files?: IaFile[] };
  const originals = (data.files || []).filter((f) => f.source === "original" && /\.mp3$/i.test(f.name));
  const intros: { order: number; t: AudioTrack }[] = [];
  const chapters: AudioTrack[] = [];
  for (const f of originals) {
    const stem = f.name.replace(/\.mp3$/i, "");
    const url = `${origin}/audio/${identifier}/${f.name}${AUDIO_CACHE_BUST}`;
    const durationSec = audioDuration(f.length);
    // Глава: якорь на римскую часть издания (I/II/III/IV…) + номер главы.
    const chM = stem.match(/[_\s]([IVX]+)[_\s](\d{1,2})(?=[_\s])/);
    if (chM) {
      const chapter = parseInt(chM[2], 10);
      chapters.push({ kind: "chapter", pos: chapter, chapter, title: titles.get(chapter) || `Глава ${chapter}`, file: f.name, url, durationSec });
      continue;
    }
    // Передняя материя: порядок — по длине нулевого маркера (000→00→0), название — по ключевому слову.
    const dm = stem.match(/(\d+)/);
    const order = dm ? -dm[1].length : 0;
    const lc = stem.toLowerCase();
    let title = stem.replace(/^Нектар[_\s]*преданности[_\s-]*\d*[_\s]*/i, "").replace(/[_\s]+/g, " ").trim() || stem;
    if (/наук/.test(lc) && /бхакти/.test(lc)) title = "Наука бхакти-йоги";
    else if (/предислови/.test(lc)) title = "Предисловие";
    else if (/введени/.test(lc)) title = "Введение";
    intros.push({ order, t: { kind: "intro", pos: order, chapter: null, title, file: f.name, url, durationSec } });
  }
  intros.sort((a, b) => a.order - b.order);
  chapters.sort((a, b) => (a.chapter || 0) - (b.chapter || 0));
  const ordered = [...intros.map((x) => x.t), ...chapters];
  ordered.forEach((t, i) => (t.pos = i));
  return ordered;
}

async function brsAudioManifest(env: Env, origin: string): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT CAST(number AS INTEGER) AS n, json_extract(title,'$.ru') AS title_ru
     FROM divisions WHERE work_id='brs' AND level='chapter' ORDER BY n`
  ).all<{ n: number; title_ru: string }>();
  const titles = new Map<number, string>();
  for (const r of results) titles.set(r.n, r.title_ru);
  const tracks = await brsAudioTracks("iskcone-brs", origin, titles);
  return json({ book: "brs", modes: { plain: { identifier: "iskcone-brs", tracks } } });
}

// ── «Шрила Прабхупада-лиламрита»: прозовая биография, ОДИН IA-элемент iskcone-spl ──
// Имена файлов от загрузчика (tg-archive, режим stream/книга): «NNN_<slug>.mp3», где NNN —
// порядковый номер дорожки. Хронологический порядок канала = порядок книги, поэтому
// NNN ↔ номер главы 1..62 в divisions(work_id='spl'); заголовки берём из D1 (единый источник).
async function splAudioTracks(identifier: string, origin: string, titles: Map<number, string>): Promise<AudioTrack[]> {
  const meta = await fetch(`https://archive.org/metadata/${identifier}`, {
    headers: { accept: "application/json" },
    cf: { cacheEverything: true, cacheTtl: 300 },
  });
  if (!meta.ok) return [];
  const data = (await meta.json()) as { files?: IaFile[] };
  const originals = (data.files || []).filter((f) => f.source === "original" && /\.mp3$/i.test(f.name));
  const chapters: AudioTrack[] = [];
  for (const f of originals) {
    const stem = f.name.replace(/\.mp3$/i, "");
    const url = `${origin}/audio/${identifier}/${f.name}${AUDIO_CACHE_BUST}`;
    const durationSec = audioDuration(f.length);
    const chM = stem.match(/^(\d{1,3})[._-]/); // ведущий номер дорожки
    const chapter = chM ? parseInt(chM[1], 10) : 0;
    chapters.push({
      kind: "chapter", pos: chapter, chapter,
      title: titles.get(chapter) || `Глава ${chapter}`,
      file: f.name, url, durationSec,
    });
  }
  chapters.sort((a, b) => (a.chapter || 0) - (b.chapter || 0));
  chapters.forEach((t, i) => (t.pos = i));
  return chapters;
}

async function splAudioManifest(env: Env, origin: string): Promise<Response> {
  const { results } = await env.DB.prepare(
    `SELECT CAST(number AS INTEGER) AS n, json_extract(title,'$.ru') AS title_ru
     FROM divisions WHERE work_id='spl' AND level='chapter' ORDER BY n`
  ).all<{ n: number; title_ru: string }>();
  const titles = new Map<number, string>();
  for (const r of results) titles.set(r.n, r.title_ru);
  const tracks = await splAudioTracks("iskcone-spl", origin, titles);
  return json({ book: "spl", modes: { plain: { identifier: "iskcone-spl", tracks } } });
}

// ── Каноничные метаданные книги для заливки аудиокниги на archive.org (единый стандарт) ──
// Источник истины — books.ts (то же, что карточки/детальная страница). Загрузчик (tg-archive)
// тянет этот эндпоинт и создаёт IA-объект iskcone-<work> с этими названием/автором/описанием/
// предметами — без ручного ввода, строго по стандарту библиотеки. Так аудиокнига получается
// «как у нас уже залиты книги», а не из вольного текста Telegram-канала.
async function bookMetaResponse(env: Env, work: string): Promise<Response> {
  const b = BOOKS[work];
  if (!b) return json({ error: "unknown_book" }, 404);
  let relatedBookUrl = "";
  try {
    const row = await env.DB.prepare(
      `SELECT source_url FROM editions WHERE work_id=? AND source_url IS NOT NULL AND source_url!='' ORDER BY (lang='ru') DESC LIMIT 1`
    ).bind(work).first<{ source_url: string }>();
    relatedBookUrl = row?.source_url || "";
  } catch { /* D1 недоступна — не критично, ссылку просто опустим */ }
  const about = BOOK_ABOUT[work] && BOOK_ABOUT[work].length ? BOOK_ABOUT[work] : [b.description];
  return json({
    work,
    identifier: `iskcone-${work}`,
    metadata: {
      title: bookFullTitle(b),
      creator: b.author,
      description: about.join("\n\n"),
      subject: ["ISKCON", "Гаудия-вайшнавизм", "Сознание Кришны", "Hare Krishna", b.author, "аудиокнига"],
      language: "rus",
      mediatype: "audio",
      collection: "opensource_audio",
    },
    relatedBookUrl,
    bookPageUrl: url(ROUTES.book(b.slug)),
  });
}

// ── Общий аудио-хэндлер: треки = mp3-оригиналы объекта iskcone-<work>, упорядоченные по
// ведущему номеру в имени (NNN_*.mp3); заголовки — из сайдкара playlist.json (реальные названия
// дорожек Telegram-канала). Для книг без глав (стихи/мантры): Нектар наставлений, Шри Ишопанишад,
// Брахма-самхита — и любых будущих аудиокниг, заливаемых тем же загрузчиком.
// Чистка подписей дорожек аудиокниг: подписи из Telegram-канала часто несут мусор —
// подчёркивания, повтор названия книги и автора, имя чтеца, нижний регистр, ведущие номера.
// Применяется только к новым аудиокнигам (AUDIO_CLEAN); noi/iso/bs не трогаем.
const AUDIO_CLEAN = new Set<string>([
  "manah-siksa", "siksastaka", "bhakti-tattva-viveka", "mukunda-mala-stotra",
  "sanmodana-bhashya", "bhaktyaloka", "prema-pradipa", "harinama-cintamani",
  "caitanya-siksamrta", "jagannatha-vallabha-nataka", "sri-namamrita",
  "ray-of-vishnu", "vrindavane-bhajana",
]);
const AUDIO_TITLE_STRIP: Record<string, string[]> = {
  "manah-siksa": ["Манах-шикша", "Манах шикша"],
  "siksastaka": ["Шри Шикшаштака", "Шикшаштака", "(Виврити)", "Виврити"],
  "sanmodana-bhashya": ["Шри Шикшаштака", "Шикшаштака", "(Санмодана бхашья)", "Санмодана бхашья"],
  "harinama-cintamani": ["Шри Харинама Чинтамани", "Харинама Чинтамани", "Шрила Бхактивинода Тхакур", "Шрила Бхактивинода", "Бхактивинода Тхакур", "Бхактивинода"],
  "caitanya-siksamrta": ["Шрилы Бхактивинода Тхакура", "Шрила Бхактивинода Тхакур", "Бхактивинода Тхакура", "Бхактивинода"],
  "mukunda-mala-stotra": ["Шрила Прабхупада", "Прабхупада", "Ученики"],
};
const AUDIO_TITLE_UNIT: Record<string, string> = {
  "manah-siksa": "Стих", "siksastaka": "Стих", "sanmodana-bhashya": "Стих",
};
function cleanAudioTitle(slug: string, raw: string, fileNum: number): string {
  let s = String(raw || "").replace(/_/g, " ").replace(/\s+/g, " ").trim();
  const sectionLead = /^\d{1,3}\.\d/.test(s); // «1.1» / «1.0» — осмысленный номер раздела, сохраняем
  let n: number | null = null;
  if (!sectionLead) {
    const m = s.match(/^\s*(?:[IVXLC]+\.?\s*)?(\d{1,3})[.\-–):]?\s+/);
    if (m) { n = parseInt(m[1], 10); s = s.slice(m[0].length); }
  }
  for (const p of AUDIO_TITLE_STRIP[slug] || []) s = s.split(p).join(" ");
  s = s.replace(/«\s*»|\(\s*\)|<\s*>/g, " ").replace(/\s+/g, " ").replace(/^[\s.,:;\-–—]+|[\s.,:;\-–—]+$/g, "").trim();
  if (!s) {
    s = `${AUDIO_TITLE_UNIT[slug] || "Часть"} ${n ?? fileNum}`;
  } else {
    const u = s.match(/^(Глава|Песнь|Часть|Луч|Стих)\s+(\d{1,3})\s*[.:\-–]?\s*(.*)$/i);
    if (u) {
      const word = u[1][0].toUpperCase() + u[1].slice(1).toLowerCase();
      const rest = u[3].trim();
      s = rest ? `${word} ${u[2]}. ${rest[0].toUpperCase()}${rest.slice(1)}` : `${word} ${u[2]}`;
    }
  }
  // заглавная — у ведущей буквы (с учётом числового префикса «1.1 »)
  s = s.replace(/^(\s*(?:\d{1,3}(?:\.\d{1,3})?[.)]?\s+)?)([a-zа-яё])/, (_m, pre, ch) => pre + ch.toUpperCase());
  return s;
}

async function bookAudioGeneric(work: string, identifier: string, origin: string): Promise<Response> {
  const meta = await fetch(`https://archive.org/metadata/${identifier}`, {
    headers: { accept: "application/json" },
    cf: { cacheEverything: true, cacheTtl: 300 },
  });
  if (!meta.ok) return json({ book: work, modes: { plain: { identifier, tracks: [] } } });
  const data = (await meta.json()) as { files?: IaFile[] };
  const files = data.files || [];

  const titles = new Map<string, string>();
  if (files.some((f) => f.name === "playlist.json")) {
    try {
      const pl = await fetch(`https://archive.org/download/${identifier}/playlist.json`, { cf: { cacheTtl: 300 } });
      if (pl.ok) {
        const j = (await pl.json()) as { tracks?: { file: string; title: string }[] };
        for (const t of j.tracks || []) if (t.file) titles.set(t.file, t.title);
      }
    } catch { /* нет сайдкара — заголовок соберём из имени файла */ }
  }

  const tracks: AudioTrack[] = files
    .filter((f) => f.source === "original" && /\.mp3$/i.test(f.name))
    .map((f) => {
      const m = f.name.match(/^(\d{1,3})[._-]/);
      const num = m ? parseInt(m[1], 10) : 0;
      const fallback = f.name.replace(/\.mp3$/i, "").replace(/^\d{1,3}[._-]/, "").replace(/[._-]+/g, " ").trim();
      const raw = titles.get(f.name) || fallback;
      return {
        kind: "chapter" as const, pos: num, chapter: num,
        title: AUDIO_CLEAN.has(work) ? cleanAudioTitle(work, raw, num) : (raw || `Часть ${num}`),
        file: f.name, url: `${origin}/audio/${identifier}/${f.name}${AUDIO_CACHE_BUST}`,
        durationSec: audioDuration(f.length),
      };
    });
  tracks.sort((a, b) => (a.pos || 0) - (b.pos || 0));
  tracks.forEach((t, i) => (t.pos = i));
  return json({ book: work, modes: { plain: { identifier, tracks } } });
}

// ── Чайтанья-чаритамрита: три IA-элемента по лилам (без комментариев пока) ──
// Файлы: «NN.CC.<Lila>-lila.mp3» (глава) или «NN.PP.CC.<Lila>-lila.mp3» (часть главы).
const CC_AUDIO_LILAS: { lila: string; label: string; identifier: string }[] = [
  { lila: "adi", label: "Ади-лила", identifier: "iskcone-cc-adi" },
  { lila: "madhya", label: "Мадхья-лила", identifier: "iskcone-cc-madhya" },
  { lila: "antya", label: "Антья-лила", identifier: "iskcone-cc-antya" },
];

async function ccLilaTracks(
  identifier: string, origin: string, lila: string, lilaLabel: string, titles: Map<number, string>,
): Promise<AudioTrack[]> {
  const meta = await fetch(`https://archive.org/metadata/${identifier}`, {
    headers: { accept: "application/json" },
    cf: { cacheEverything: true, cacheTtl: 300 },
  });
  if (!meta.ok) return [];
  const data = (await meta.json()) as { files?: IaFile[] };
  const originals = (data.files || []).filter((f) => f.source === "original" && /\.mp3$/i.test(f.name));
  const rows: { chapter: number; part: number; t: AudioTrack }[] = [];
  for (const f of originals) {
    const stem = f.name.replace(/\.mp3$/i, "");
    const m = stem.match(/^(\d{1,3})(?:\.(\d{1,3}))?\.CC\./i); // NN[.PP].CC.<Lila>-lila
    if (!m) continue;
    const chapter = parseInt(m[1], 10);
    const part = m[2] ? parseInt(m[2], 10) : null;
    const base = titles.get(chapter) || `Глава ${chapter}`;
    rows.push({
      chapter, part: part ?? 0,
      t: {
        kind: "chapter", pos: 0, chapter,
        title: part ? `${base} — часть ${part}` : base,
        file: f.name, url: `${origin}/audio/${identifier}/${f.name}${AUDIO_CACHE_BUST}`,
        durationSec: audioDuration(f.length), lila, lilaLabel, part,
      },
    });
  }
  rows.sort((a, b) => (a.chapter - b.chapter) || (a.part - b.part));
  return rows.map((r) => r.t);
}

async function ccAudioManifest(env: Env, origin: string): Promise<Response> {
  // Заголовки глав — из D1 (divisions id = cc.<lila>.<n>), единый источник структуры.
  const { results } = await env.DB.prepare(
    `SELECT id, CAST(number AS INTEGER) AS n, json_extract(title,'$.ru') AS title_ru
     FROM divisions WHERE work_id='cc' AND level='chapter'`
  ).all<{ id: string; n: number; title_ru: string }>();
  const byLila = new Map<string, Map<number, string>>();
  for (const r of results) {
    const lila = String(r.id).split(".")[1]; // cc.<lila>.<n>
    if (!byLila.has(lila)) byLila.set(lila, new Map());
    byLila.get(lila)!.set(r.n, r.title_ru);
  }
  const lilas: { lila: string; label: string; identifier: string; tracks: AudioTrack[] }[] = [];
  let flat: AudioTrack[] = [];
  for (const L of CC_AUDIO_LILAS) {
    const tracks = await ccLilaTracks(L.identifier, origin, L.lila, L.label, byLila.get(L.lila) || new Map());
    lilas.push({ lila: L.lila, label: L.label, identifier: L.identifier, tracks });
    flat = flat.concat(tracks);
  }
  flat.forEach((t, i) => (t.pos = i));
  // Та же форма, что у БГ (modes.plain.tracks) + группировка по лилам для UI. Комментариев пока нет.
  return json({ book: "cc", lilas, modes: { plain: { identifier: CC_AUDIO_LILAS[0].identifier, tracks: flat } } });
}

// ── Шримад-Бхагаватам: озвучка СТИХ ЗА СТИХОМ с комментариями ──
// Один объект archive.org на песнь (iskcone-sb-1 … iskcone-sb-12); дорожка = стих
// (стих + комментарий), плюс введение к каждой главе. Всего 13 256 дорожек — поэтому
// плейлист строится из D1 (таблица sb_audio, наполняет воркфлоу sb-audio), а НЕ разбором
// метаданных archive.org: иначе каждый запрос тянул бы с IA мегабайты JSON.
// Манифест ограничен ОДНОЙ песнью (?canto=N): у БТТ песнь — самостоятельный том, и очередь
// на 13 тысяч дорожек не нужна ни человеку, ни телефону. Границу песни плеер переступает сам.
const SB_CANTO_NAMES: Record<number, string> = {
  1: "Творение", 2: "Космическое проявление", 3: "Статус-кво",
  4: "Творение четвёртого уровня", 5: "Движущая сила творения",
  6: "Предписанные обязанности человечества", 7: "Наука о Боге",
  8: "Сворачивание космического проявления", 9: "Освобождение",
  10: "Summum Bonum", 11: "Всеобщая история", 12: "Век деградации",
};

function parseCovers(raw: string | null): string[] | undefined {
  if (!raw) return undefined;
  try {
    const a = JSON.parse(raw);
    return Array.isArray(a) && a.length ? (a as string[]) : undefined;
  } catch { return undefined; }
}

function sbCantoList(avail: { canto: number; n: number }[]) {
  return avail.map((a) => ({
    canto: a.canto,
    label: `Песнь ${a.canto}${SB_CANTO_NAMES[a.canto] ? ` «${SB_CANTO_NAMES[a.canto]}»` : ""}`,
    tracks: a.n,
  }));
}

/** Подпись стиха — ТОТ ЖЕ стандарт, что в читалке: «Текст 5» / «Тексты 21-22» (мн. ч.).
 *  Считаем из `ref` прямо здесь, а не берём то, что записал ингест: подпись обязана быть
 *  одна и та же в книге и в плеере, а единственный её источник — сам стих. */
function sbVerseLabel(ref: string): string {
  const tail = String(ref).split(".").pop() ?? "";
  return /[-–]/.test(tail) ? `Тексты ${tail.replace(/[–—]/g, "-")}` : `Текст ${tail}`;
}

async function sbAudioManifest(env: Env, origin: string, cantoRaw: string | null): Promise<Response> {
  const empty = (c: number, avail: { canto: number; n: number }[] = []) => json({
    book: "sb", scope: String(c), cantos: sbCantoList(avail),
    modes: { plain: { identifier: `iskcone-sb-${c}`, tracks: [] } },
  });

  // Песни, где озвучка РЕАЛЬНО залита (ЗКН-Пр007: обещаем только то, что есть).
  let avail: { canto: number; n: number }[] = [];
  try {
    const r = await env.DB.prepare(
      `SELECT canto, COUNT(*) AS n FROM sb_audio GROUP BY canto ORDER BY canto`
    ).all<{ canto: number; n: number }>();
    avail = r.results ?? [];
  } catch { return empty(Number(cantoRaw) || 1); }        // таблицы ещё нет — тишина, а не ошибка
  if (!avail.length) return empty(Number(cantoRaw) || 1);

  // Попросили песнь, которой ещё нет → ПУСТОЙ плейлист. Подставить вместо неё другую
  // песнь — молчаливая подмена: человек открыл «Песнь 7», а услышал бы «Песнь 1» и не
  // понял бы, почему (ЗКН-Б007). Без песни в запросе — берём первую озвученную.
  const asked = Number(cantoRaw);
  if (cantoRaw && !avail.some((a) => a.canto === asked)) return empty(asked || 1, avail);
  const canto = asked || avail[0].canto;
  const identifier = `iskcone-sb-${canto}`;

  // Названия глав — из D1 (единый источник структуры книги; 'sb.1.%' не цепляет 'sb.11.…').
  const titles = new Map<number, string>();
  const ch = await env.DB.prepare(
    `SELECT CAST(number AS INTEGER) AS n, json_extract(title,'$.ru') AS t
     FROM divisions WHERE work_id='sb' AND level='chapter' AND id LIKE ?`
  ).bind(`sb.${canto}.%`).all<{ n: number; t: string }>();
  for (const r of ch.results ?? []) titles.set(r.n, r.t);

  const rows = await env.DB.prepare(
    `SELECT chapter, seq, kind, ref, covers, title, duration, src
     FROM sb_audio WHERE canto=? ORDER BY chapter, seq`
  ).bind(canto).all<{ chapter: number; seq: number; kind: string; ref: string | null; covers: string | null; title: string; duration: number | null; src: string }>();

  const tracks: AudioTrack[] = (rows.results ?? []).map((r, i) => ({
    // Передняя материя песни (chapter=0) — вступление: главы у неё нет, читалку не дёргает.
    kind: r.chapter ? "chapter" : "intro",
    pos: i,
    chapter: r.chapter || null,
    title: r.kind === "verse" && r.ref ? sbVerseLabel(r.ref) : r.title,
    file: r.src.slice(r.src.lastIndexOf("/") + 1),
    url: `${origin}${r.src}`,
    durationSec: r.duration ?? null,
    lila: String(canto),                    // слот ЧЧ: у ШБ это ПЕСНЬ — по ней читалка идёт за плеером
    lilaLabel: `Песнь ${canto}`,
    part: r.seq,
    group: `${canto}.${r.chapter}`,         // суб-табы очереди = главы песни
    groupLabel: r.chapter ? `Глава ${r.chapter}` : "Вступление",
    chapterTitle: titles.get(r.chapter) || undefined,  // «Вопросы мудрецов» — в подпись плеера
    ref: r.ref,
    covers: parseCovers(r.covers),
  }));

  return json({
    book: "sb",
    scope: String(canto),
    cantos: sbCantoList(avail),
    modes: { plain: { identifier, tracks } },
  });
}

// ── Киртаны и бхаджаны: альбом = IA-элемент; трек-лист строится live из метаданных ──
// Файлы IA-альбомов идут с числовым префиксом дорожки («1896 Amara Jivana.mp3»,
// «10 Jaya_Radha_Madhava.mp3»). Префикс — только для сортировки; в названии он
// убирается, подчёркивания → пробелы. Имена с пробелами корректно резолвит
// serveAudio (decode→encode). Каталог (исполнители/альбомы) — единый источник в
// src/kirtans.ts, общий с фронтом.
function cleanKirtanTitle(stem: string): { sort: number; title: string } {
  const m = stem.match(/^(\d{1,4})\b[.\-_ ]*(.*)$/);
  const sort = m ? parseInt(m[1], 10) : Number.MAX_SAFE_INTEGER;
  let title = (m ? m[2] : stem).replace(/_/g, " ").replace(/\s+/g, " ").trim();
  if (!title) title = stem;
  return { sort, title };
}

async function kirtanTracks(identifier: string, origin: string, artist: string, album: string): Promise<AudioTrack[]> {
  const meta = await fetch(`https://archive.org/metadata/${identifier}`, {
    headers: { accept: "application/json" },
    cf: { cacheEverything: true, cacheTtl: 300 },
  });
  if (!meta.ok) return [];
  const data = (await meta.json()) as { files?: IaFile[] };
  const originals = (data.files || []).filter((f) => f.source === "original" && /\.mp3$/i.test(f.name));
  const rows = originals.map((f) => {
    const stem = f.name.replace(/\.mp3$/i, "");
    const { sort, title } = cleanKirtanTitle(stem);
    return {
      sort, name: f.name,
      t: {
        kind: "song" as const, pos: 0, chapter: null,
        title, file: f.name, url: `${origin}/audio/${identifier}/${f.name}${AUDIO_CACHE_BUST}`,
        durationSec: audioDuration(f.length), artist, album,
      } as AudioTrack,
    };
  });
  rows.sort((a, b) => (a.sort - b.sort) || a.name.localeCompare(b.name));
  const tracks = rows.map((r) => r.t);
  tracks.forEach((t, i) => (t.pos = i));
  return tracks;
}

/**
 * ЗКН-Б011 — ОДИН ПЛЕЙЛИСТ, ПОКА КАТАЛОГА НЕТ.
 *
 * Альбом `all` — ВСЕ киртаны канала одной очередью. Пока записи заливаются,
 * дробить их по исполнителям бессмысленно: человек пришёл слушать, а не искать
 * по фамилиям. Список берётся из `kirtan_tracks` (его пишет конвейер заливки на
 * КАЖДУЮ залитую запись), а не из одного элемента archive.org.
 *
 * Порядок ДОЛЖЕН совпадать с тем, что отдаёт `/api/kirtans` (ORDER BY artist_slug,
 * file) — иначе индекс, который шлёт витрина, укажет НЕ НА ТУ дорожку: человек
 * нажмёт одно, а заиграет другое.
 */
/** Название записи без имени исполнителя впереди. В канале запись подписана
 * «Исполнитель. Название», а на экране имя стоит отдельной строкой — в узкой
 * строке оно съедало само название («Шрила Прабхупада. Бхаджа Бха…»). */
/* 27.12.2026: записи канала названы с даты — «2005.09.11 Радхаштами», «2008.03.12 Майапур». В списке глаз читал
 * столбец цифр, а не названия. Дата уходит в конец в привычном виде («Радхаштами · 11.09.2005»), «Майапур» —
 * по-русски «Маяпур». Порядок записей от названия не зависит (сортировка по файлу). */
function kirtanDate(t: string): string {
  let m = t.match(/^(\d{4})[.\-_](\d{2})[.\-_](\d{2})[\s.,:—–-]+(.{2,})$/);
  if (m) return `${m[4].trim()} · ${m[3]}.${m[2]}.${m[1]}`;
  m = t.match(/^((?:19|20)\d{2})\s+(\D.{1,})$/);
  if (m) return `${m[2].trim()} · ${m[1]}`;
  return t;
}
function kirtanTitle(title: string, artist: string | null | undefined): string {
  let t = (title || "").trim();
  const a = (artist || "").trim();
  if (a && t.length > a.length + 2 && t.toLowerCase().startsWith(a.toLowerCase())) {
    const rest = t.slice(a.length).replace(/^[\s.,:;—–-]+/, "");
    if (rest.length >= 2) t = rest.slice(0, 1).toLocaleUpperCase("ru") + rest.slice(1);
  }
  return kirtanDate(t).replace(/Майапур/g, "Маяпур").replace(/майапур/g, "маяпур");
}

async function kirtanAllManifest(env: Env, origin: string): Promise<Response> {
  const res = await env.DB.prepare(
    `SELECT t.identifier, t.file, t.title, t.duration, t.artist_slug, a.name AS artist, a.sort
       FROM kirtan_tracks t LEFT JOIN kirtan_artists a ON a.slug = t.artist_slug
      ORDER BY COALESCE(a.sort, 9999), a.name, t.file`
  ).all<{ identifier: string; file: string; title: string; duration: number | null; artist_slug: string; artist: string | null; sort: number | null }>();

  // ═══ РАЗДЕЛ ОЧЕРЕДИ = ИСПОЛНИТЕЛЬ ═══
  //
  // В плеере УЖЕ ЕСТЬ этот механизм — им сделаны песни/главы/стихи у книг:
  // дорожка несёт `group`/`groupLabel`, из них строятся пилюли разделов, очередь
  // показывает только активный раздел, а активная пилюля сама следует за звуком.
  //
  // Я сперва налепил поверх плеера СВОЮ сетку папок — это была работа впустую и
  // второй способ делать то же самое. Достаточно проставить дорожке раздел.
  const tracks: AudioTrack[] = (res.results || []).map((r, i) => ({
    kind: "song" as const, pos: i, chapter: null,
    title: kirtanTitle(r.title, r.artist), file: r.file,
    url: `${origin}/audio/${r.identifier}/${encodeURIComponent(r.file)}${AUDIO_CACHE_BUST}`,
    durationSec: r.duration || 0,
    artist: r.artist ?? "", album: "Коллекция Гауранга Лилы",
    authorSlug: r.artist_slug || "various",
    group: r.artist_slug || "various",
    groupLabel: r.artist ?? "Без исполнителя",
  }));
  return json({ book: "all", kind: "kirtan", modes: { plain: { identifier: "kirtans-all", tracks } } });
}

/* ══════════════════ КАТХА ══════════════════
 *
 * Устройство то же, что у киртанов, и намеренно: цикл катхи — РАЗДЕЛ ОЧЕРЕДИ
 * (`group`/`groupLabel`), а не отдельный механизм. Плеер уже умеет разделы —
 * ими сделаны песни и главы у книг. Второй способ делать то же самое кончается
 * тем, что экран и очередь расходятся.
 *
 * Порядок дорожек ОДИН И ТОТ ЖЕ здесь и в `/api/katha` (ORDER BY цикл, sort):
 * разойдутся — витрина пошлёт индекс, а заиграет не то.
 */
/** КАНОНИЧЕСКИЙ ПОРЯДОК КАТХИ — один на все выборки. Витрина шлёт ИНДЕКС в
 *  очереди; два места с «почти таким же» ORDER BY — и заиграет не то. */
const KATHA_ORDER = "COALESCE(b.sort, 9999), b.title, t.sort, t.file";

async function kathaTrackRows(env: Env, where = "", binds: unknown[] = [], limit = 0, offset = 0) {
  /* Ц12: страничный срез — тем же ORDER BY, что и полный список; страница —
   * окно того же порядка, а не другой порядок. */
  const lim = limit > 0 ? ` LIMIT ${limit} OFFSET ${offset}` : "";
  const stmt = env.DB.prepare(
    `SELECT t.identifier, t.file, t.title, t.duration, t.album_id, t.speaker_slug,
            b.title AS album, b.sort AS bsort, s.name AS speaker
       FROM katha_tracks t
       LEFT JOIN katha_albums b ON b.id = t.album_id
       LEFT JOIN katha_speakers s ON s.slug = t.speaker_slug
      ${where}
      ORDER BY ${KATHA_ORDER}${lim}`
  );
  const res = await (binds.length ? stmt.bind(...binds) : stmt).all<{
    identifier: string; file: string; title: string; duration: number | null;
    album_id: string; speaker_slug: string; album: string | null; speaker: string | null;
  }>();
  return res.results || [];
}

function kathaTracksToAudio(
  rows: Awaited<ReturnType<typeof kathaTrackRows>>, origin: string,
  base = 0, manyOverride?: boolean,
): AudioTrack[] {
  /* Раздел очереди называется циклом — но «Шри Ишопанишад» читали и Шрила
     Прабхупада, и Пурначандра Госвами, и в общей очереди два таких раздела
     неразличимы. Пока голос один, имя рассказчика — лишний шум; как только
     голосов больше, оно становится единственным различителем.
     Ц12: у СРЕЗА «многоголосость» считать по срезу нельзя — страница может
     целиком лечь в один голос, и подписи начнут мигать от страницы к странице.
     Срез получает ответ снаружи (по всему WHERE), полный список — как раньше.
     `base` — смещение среза: pos у дорожки ГЛОБАЛЬНЫЙ, страница его не обнуляет. */
  const many = manyOverride ?? new Set(rows.map((r) => r.speaker_slug)).size > 1;
  return rows.map((r, i) => ({
    kind: "song" as const, pos: base + i, chapter: null,
    title: r.title, file: r.file,
    url: `${origin}/audio/${r.identifier}/${encodeURIComponent(r.file)}${AUDIO_CACHE_BUST}`,
    durationSec: r.duration || 0,
    artist: r.speaker ?? "", album: r.album ?? "Катха",
    authorSlug: r.speaker_slug || "", collectionId: r.album_id || "",
    group: r.album_id || "katha",
    groupLabel: many && r.speaker ? `${r.album ?? "Катха"} · ${r.speaker}` : (r.album ?? "Катха"),
  }));
}

/* ── Ц12·остаток · СТРАНИЧНЫЙ МАНИФЕСТ ОЧЕРЕДИ ──
 * «Играть всё» тянуло ВСЕ дорожки разом: при 6900 это ~1,7 МБ JSON в главный
 * поток телефона — по нажатию одной кнопки. Манифест научился срезу
 * (`after`/`limit`): плеер берёт первую страницу и доклеивает следующие по мере
 * проигрывания (одна дорожка ≈ 45 минут — запас на доклейку огромен). Очередь
 * при этом ОДНА (ЗКН-Б011): страница — окно того же порядка, book тот же.
 * `total` в ответе — сколько всего: без него плееру не знать, что доклеивать.
 * Без параметров — прежний полный ответ (совместимость на время выката).
 * ⚠️ OFFSET при живом конвейере: вставка в середину порядка сдвигает границы
 * страниц, стык может задвоить/пропустить одну дорожку в течение TTL кэша
 * (5 мин) — самолечится, после окончания заливки порядок заморожен. */
async function kathaCount(env: Env, where = "", binds: unknown[] = []): Promise<number> {
  const stmt = env.DB.prepare(`SELECT COUNT(*) AS n FROM katha_tracks t ${where}`);
  const row = await (binds.length ? stmt.bind(...binds) : stmt).first<{ n: number }>();
  return row?.n ?? 0;
}
async function kathaManyVoices(env: Env, where = "", binds: unknown[] = []): Promise<boolean> {
  const stmt = env.DB.prepare(`SELECT COUNT(DISTINCT t.speaker_slug) AS n FROM katha_tracks t ${where}`);
  const row = await (binds.length ? stmt.bind(...binds) : stmt).first<{ n: number }>();
  return (row?.n ?? 0) > 1;
}
async function kathaAllManifest(env: Env, origin: string, after = 0, limit = 0): Promise<Response> {
  const rows = await kathaTrackRows(env, "", [], limit, after);
  const total = limit > 0 ? await kathaCount(env) : rows.length;
  const many = limit > 0 ? await kathaManyVoices(env) : undefined;
  return json({ book: "all", kind: "katha", total, modes: { plain: { identifier: "katha-all", tracks: kathaTracksToAudio(rows, origin, after, many) } } });
}

async function kathaAlbumManifest(env: Env, origin: string, id: string): Promise<Response> {
  const rows = await kathaTrackRows(env, "WHERE t.album_id = ?1", [id]);
  return json({ book: `a:${id}`, kind: "katha", total: rows.length, modes: { plain: { identifier: "katha-" + id, tracks: kathaTracksToAudio(rows, origin) } } });
}

/* ЗКН-Н090 — ОЧЕРЕДЬ РАССКАЗЧИКА. Её НЕ БЫЛО, и это корень свалки: единственной
 * общей очередью катхи была `all` — 857 записей четырёх голосов вперемешку, где
 * «дальше» уводило от Шрилы Прабхупады к другому рассказчику посреди цикла.
 * Голос — это контекст слушания, а не фильтр показа: значит у него своя очередь. */
async function kathaSpeakerManifest(env: Env, origin: string, slug: string, after = 0, limit = 0): Promise<Response> {
  const rows = await kathaTrackRows(env, "WHERE t.speaker_slug = ?1", [slug], limit, after);
  const total = limit > 0 ? await kathaCount(env, "WHERE t.speaker_slug = ?1", [slug]) : rows.length;
  return json({ book: `s:${slug}`, kind: "katha", total, modes: { plain: { identifier: "katha-s-" + slug, tracks: kathaTracksToAudio(rows, origin, after, false) } } });
}

/* ── Ц12 · ПРОВОД БЕЗ ПОВТОРОВ (тот же принцип, что у /api/katha) ──
 * Дорожка не везёт то, что выводится из её цикла: `identifier` и `speaker`
 * пишутся только когда ОТЛИЧАЮТСЯ (два рассказчика одной «Упадешамриты»). */
type KathaWireRow = {
  album_id: string; file: string; title: string; duration: number | null;
  identifier: string; speaker_slug: string; aarch: string | null; aspk: string | null;
};
function kathaWire(rows: KathaWireRow[]): Record<string, unknown>[] {
  return rows.map((r) => {
    const t: Record<string, unknown> = { album: r.album_id, file: r.file, title: r.title, duration: r.duration ?? 0 };
    if (r.identifier !== r.aarch) t.identifier = r.identifier;
    if (r.speaker_slug !== r.aspk) t.speaker = r.speaker_slug;
    return t;
  });
}
async function kathaWireRows(env: Env, where = "", binds: unknown[] = [], limit = 0, offset = 0) {
  const lim = limit > 0 ? ` LIMIT ${limit} OFFSET ${offset}` : "";
  const stmt = env.DB.prepare(
    `SELECT t.album_id, t.file, t.title, t.duration, t.identifier, t.speaker_slug,
            b.archive AS aarch, b.speaker_slug AS aspk
       FROM katha_tracks t LEFT JOIN katha_albums b ON b.id = t.album_id
      ${where} ORDER BY ${KATHA_ORDER}${lim}`
  );
  const res = await (binds.length ? stmt.bind(...binds) : stmt).all<KathaWireRow>();
  return res.results || [];
}

/* ── Ц12 · ПОИСК В БАЗЕ, А НЕ В ПАМЯТИ ──
 * Было: каждый запрос вытягивал ВСЕ дорожки из D1 и фильтровал в JS, потому
 * что SQLite `lower()` кириллицу не понимает. С фонотекой на тысячи записей
 * это чтение всей таблицы на каждый ввод.
 * Стало: заголовки живут в `katha_fts` (FTS5, unicode61 — регистр складывает
 * САМ токенизатор, кириллицу тоже; проверено живьём на D1: «ШРИМАД» находит
 * «Шримад», ответ идёт из индекса, а не сканом). Таблицу ведут ТРИГГЕРЫ на
 * katha_tracks (insert/delete/update of title) — конвейеры заливки о ней не
 * знают и знать не обязаны: REPLACE у них превращается в delete+insert, и оба
 * триггера срабатывают сами.
 * Связь идёт по `rowid`, а не по столбцу `tid`. Так было не всегда: раньше
 * таблица объявляла `tid UNINDEXED`, и триггер удалял строку перебором всей
 * таблицы поиска — 6 908 прочитанных строк на КАЖДУЮ записанную. Это стоило
 * 7,7 млрд прочитанных строк в сутки, 98,7% всего расхода базы (замер
 * 2026-08-25, docs/d1-quota/). Теперь katha_fts живёт «внешним содержимым»
 * (content='katha_tracks'), а rowid у FTS5 индексирован всегда — правка одной
 * строки стоит одной строки. Схема: tools/d1-katha-fts.sql.
 * Названия циклов и имена рассказчиков — таблицы
 * на сотни строк: их читаем целиком и сводим к спискам id в JS, где
 * toLowerCase честный. */
async function kathaFindParts(env: Env, q: string): Promise<{ where: string; binds: unknown[] } | null> {
  const tokens = q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (!tokens.length) return null;
  // Токен в кавычках + «*» — префиксный поиск без права на FTS-синтаксис из запроса.
  const match = tokens.map((t) => `"${t.replaceAll('"', '""')}"*`).join(" AND ");
  const [aRes, sRes] = await Promise.all([
    env.DB.prepare(`SELECT id, title FROM katha_albums`).all<{ id: string; title: string }>(),
    env.DB.prepare(`SELECT slug, name FROM katha_speakers`).all<{ slug: string; name: string }>(),
  ]);
  const needle = q.trim().toLowerCase();
  const albumIds = (aRes.results || []).filter((a) => (a.title || "").toLowerCase().includes(needle)).map((a) => a.id);
  const spk = (sRes.results || []).filter((s) => (s.name || "").toLowerCase().includes(needle)).map((s) => s.slug);
  return {
    where: `WHERE (t.rowid IN (SELECT rowid FROM katha_fts WHERE katha_fts MATCH ?1)
        OR t.album_id IN (SELECT value FROM json_each(?2))
        OR t.speaker_slug IN (SELECT value FROM json_each(?3)))`,
    binds: [match, JSON.stringify(albumIds), JSON.stringify(spk)],
  };
}

async function kathaFindManifest(env: Env, origin: string, q: string, after = 0, limit = 0): Promise<Response> {
  const parts = await kathaFindParts(env, q);
  const rows = parts ? await kathaTrackRows(env, parts.where, parts.binds, limit, after) : [];
  const total = parts ? (limit > 0 ? await kathaCount(env, parts.where, parts.binds) : rows.length) : 0;
  const many = parts && limit > 0 ? await kathaManyVoices(env, parts.where, parts.binds) : undefined;
  return json({ book: `q:${q}`, kind: "katha", total, modes: { plain: { identifier: "katha-find", tracks: kathaTracksToAudio(rows, origin, after, many) } } });
}

/**
 * ПОИСК — ЭТО СВОЙ АЛЬБОМ, А НЕ ФИЛЬТР СПИСКА.
 *
 * Человек ввёл имя и нажал ввод — очередь плеера СТАНОВИТСЯ найденным: первое
 * играет, остальные идут следом. Библиотека при этом никуда не девается: она
 * остаётся отдельным альбомом-папкой («Все киртаны»), и вернуться в неё — один тап.
 *
 * ⚠️ Фильтруем В JS, а не в SQL. SQLite `lower()` кириллицу НЕ ПОНИМАЕТ: «Джайа»
 * и «джайа» для него разные слова, и поиск бы молча не находил половину.
 */
async function kirtanFindManifest(env: Env, origin: string, q: string): Promise<Response> {
  const res = await env.DB.prepare(
    `SELECT t.identifier, t.file, t.title, t.duration, t.artist_slug, a.name AS artist
       FROM kirtan_tracks t LEFT JOIN kirtan_artists a ON a.slug = t.artist_slug
      ORDER BY t.artist_slug, t.file`
  ).all<{ identifier: string; file: string; title: string; duration: number | null; artist_slug: string; artist: string | null }>();

  const nq = q.trim().toLowerCase();
  const hits = (res.results || []).filter(
    (r) => (r.title || "").toLowerCase().includes(nq) || (r.artist || "").toLowerCase().includes(nq),
  );
  const tracks: AudioTrack[] = hits.map((r, i) => ({
    kind: "song" as const, pos: i, chapter: null,
    title: kirtanTitle(r.title, r.artist), file: r.file,
    url: `${origin}/audio/${r.identifier}/${encodeURIComponent(r.file)}${AUDIO_CACHE_BUST}`,
    durationSec: r.duration || 0,
    artist: r.artist ?? "", album: `Найдено: ${q}`, authorSlug: r.artist_slug || "",
  }));
  return json({ book: `q:${q}`, kind: "kirtan", modes: { plain: { identifier: "kirtans-find", tracks } } });
}

/**
 * ПАПКА — ЭТО ОЧЕРЕДЬ, А НЕ ФИЛЬТР СПИСКА.
 *
 * Выбрал исполнителя — очередь плеера СТАЛА его записями. «Следующая» ведёт к
 * следующей записи ТОГО ЖЕ исполнителя, а не куда-то в общую свалку. Если бы
 * папка просто фильтровала показ, очередь разъехалась бы с тем, что на экране:
 * видишь десять строк, а «дальше» уводит в одиннадцатую, которой не видно.
 */
async function kirtanFolderManifest(env: Env, origin: string, slug: string): Promise<Response> {
  const res = await env.DB.prepare(
    `SELECT t.identifier, t.file, t.title, t.duration, a.name AS artist
       FROM kirtan_tracks t LEFT JOIN kirtan_artists a ON a.slug = t.artist_slug
      WHERE t.artist_slug = ?1 ORDER BY t.file`
  ).bind(slug).all<{ identifier: string; file: string; title: string; duration: number | null; artist: string | null }>();
  const rows = res.results || [];
  const tracks: AudioTrack[] = rows.map((r, i) => ({
    kind: "song" as const, pos: i, chapter: null,
    title: kirtanTitle(r.title, r.artist), file: r.file,
    url: `${origin}/audio/${r.identifier}/${encodeURIComponent(r.file)}${AUDIO_CACHE_BUST}`,
    durationSec: r.duration || 0,
    artist: r.artist ?? "", album: r.artist ?? "Киртаны", authorSlug: slug,
  }));
  return json({ book: `f:${slug}`, kind: "kirtan", modes: { plain: { identifier: "kirtans-" + slug, tracks } } });
}

/** ИЗБРАННОЕ — тоже очередь. Ключ — `msg_id` (короткое число): список из полусотни
 *  влезает в адрес, в отличие от длинных идентификаторов дорожек. */
async function kirtanFavManifest(env: Env, origin: string, ids: string): Promise<Response> {
  const nums = ids.split(",").map((x) => parseInt(x, 10)).filter((n) => Number.isFinite(n)).slice(0, 300);
  if (!nums.length) return json({ book: "fav", kind: "kirtan", modes: { plain: { identifier: "", tracks: [] } } });
  const ph = nums.map((_, i) => `?${i + 1}`).join(",");
  const res = await env.DB.prepare(
    `SELECT t.identifier, t.file, t.title, t.duration, t.msg_id, a.name AS artist
       FROM kirtan_tracks t LEFT JOIN kirtan_artists a ON a.slug = t.artist_slug
      WHERE t.msg_id IN (${ph})`
  ).bind(...nums).all<{ identifier: string; file: string; title: string; duration: number | null; msg_id: number; artist: string | null }>();
  const by = new Map((res.results || []).map((r) => [r.msg_id, r]));
  const tracks: AudioTrack[] = [];
  nums.forEach((id) => {                       // порядок — как человек добавлял
    const r = by.get(id);
    if (!r) return;
    tracks.push({
      kind: "song", pos: tracks.length, chapter: null,
      title: kirtanTitle(r.title, r.artist), file: r.file,
      url: `${origin}/audio/${r.identifier}/${encodeURIComponent(r.file)}${AUDIO_CACHE_BUST}`,
      durationSec: r.duration || 0, artist: r.artist ?? "", album: "Избранное",
    });
  });
  return json({ book: "fav", kind: "kirtan", modes: { plain: { identifier: "kirtans-fav", tracks } } });
}

async function kirtanManifest(env: Env, origin: string, albumId: string): Promise<Response> {
  if (albumId === "all") return kirtanAllManifest(env, origin);
  const album = kirtanAlbumById(albumId);
  if (!album || !album.archive) {
    return json({ book: albumId, kind: "kirtan", modes: { plain: { identifier: "", tracks: [] } } });
  }
  const artist = kirtanArtistBySlug(album.artist)?.name ?? "";
  const tracks = await kirtanTracks(album.archive, origin, artist, album.title);
  return json({ book: albumId, kind: "kirtan", modes: { plain: { identifier: album.archive, tracks } } });
}

// Один согласованный PDF, не весь каталог документов R2.
const editionKey = "books/s-class/ru-2016.pdf";
const jacketKey = "books/s-class/cover-2016.jpg";
async function editionPage(page: Response, env: Env) {
  const present = async (key: string, size: number) =>
    (await env.MEDIA?.head(key).catch(() => null))?.size === size;
  const [pdf, cover] = await Promise.all([present(editionKey, 5293508), present(jacketKey, 252251)]);
  if (pdf && cover) return page;
  const view = new HTMLRewriter();
  if (!pdf) view.on("main.edition a.open", { element(el) { el.remove(); } });
  if (!cover) {
    view.on("main.edition img", { element(el) { el.remove(); } })
      .on("main.edition .spread", { element(el) { el.setAttribute("class", "spread without-cover"); } })
      .on('meta[property="og:image"]', { element(el) { el.setAttribute("content", url("/media/site/9f5feb0637d2f6c112c6.png")); } })
      .on('meta[property="og:image:alt"]', { element(el) { el.remove(); } });
  }
  return view.transform(page);
}

// Файл из своего хранилища R2: /media/<ключ>. Range — чтобы видео и звук перематывались.
const MEDIA_CT: Record<string, string> = {
  mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", m4v: "video/mp4",
  mp3: "audio/mpeg", m4a: "audio/mp4", ogg: "audio/ogg", oga: "audio/ogg", aac: "audio/aac", wav: "audio/wav", flac: "audio/flac",
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", gif: "image/gif",
};
async function serveMedia(request: Request, env: Env, key: string): Promise<Response> {
  if (!env.MEDIA) return new Response("media storage not bound", { status: 503 });
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("method not allowed", { status: 405 });
  let obj: R2ObjectBody | R2Object | null;
  try {
    obj = request.method === "HEAD" ? await env.MEDIA.head(key) : await env.MEDIA.get(key, { range: request.headers });
  } catch {
    return new Response("range not satisfiable", { status: 416 });
  }
  if (!obj) return new Response("not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const h = new Headers();
  const ext = (key.split(".").pop() || "").toLowerCase();
  h.set("Content-Type", obj.httpMetadata?.contentType || MEDIA_CT[ext] || "application/octet-stream");
  h.set("ETag", obj.httpEtag);
  h.set("Accept-Ranges", "bytes");
  h.set("Cache-Control", "public, max-age=31536000, immutable");
  const r = obj.range as { offset?: number; length?: number } | undefined;
  const partial = !!request.headers.get("range") && !!r && typeof r.offset === "number";
  const start = partial ? (r!.offset as number) : 0;
  const len = partial ? (r!.length ?? obj.size - start) : obj.size;
  h.set("Content-Length", String(len));
  if (partial) h.set("Content-Range", `bytes ${start}-${start + len - 1}/${obj.size}`);
  const body = "body" in obj ? (obj as R2ObjectBody).body : null;
  return new Response(body, { status: partial ? 206 : 200, headers: h });
}

/** Медиа с ближайшего к зрителю узла. Хранилище лежит в одном месте, и каждый кусок видео шёл оттуда:
 *  ролик в Индии открывался секундами. Первый запрос кладёт файл на узел целиком, дальше куски отдаёт узел.
 *  Большие записи (от 90 МБ) в кэш не идут: их читают частями прямо из хранилища. */
async function serveMediaCached(request: Request, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }, key: string): Promise<Response> {
  if (request.method !== "GET") return serveMedia(request, env, key);
  const edge = (caches as unknown as { default: Cache }).default;
  const u = new URL(request.url); const full = new Request(`${u.origin}/media/${key}`);
  const range = request.headers.get("range");
  try { const hit = await edge.match(range ? new Request(full, { headers: { range } }) : full); if (hit) return hit; } catch { /* промах — читаем хранилище */ }
  const res = await serveMedia(request, env, key);
  const size = Number((res.headers.get("content-range") || "").split("/")[1] || res.headers.get("content-length") || 0);
  if (!size || size > 90 * 1024 * 1024) return res;
  if (res.status === 200) ctx.waitUntil(edge.put(full, res.clone()).catch(() => undefined));
  else if (res.status === 206 && /^bytes 0-/.test(res.headers.get("content-range") || "")) {
    ctx.waitUntil(serveMedia(full, env, key).then((all) => (all.status === 200 ? edge.put(full, all) : undefined)).catch(() => undefined));
  }
  return res;
}

// Stream one file from IA, forwarding Range (for seeking) and stamping an immutable cache.
async function serveAudio(request: Request, identifier: string, filename: string): Promise<Response> {
  // Имя из пути приходит percent-кодированным. encodeURI поверх него удваивал бы
  // кодировку (%20→%2520) и ломал файлы с пробелами (записи Прабхупады). Сначала
  // раскодируем, затем закодируем один раз — для имён без пробелов поведение прежнее.
  let name = filename;
  try { name = decodeURIComponent(filename); } catch { /* keep as-is */ }
  /* ⚠️ МЕТКА СТАВИТСЯ НА АДРЕС АРХИВА, А НЕ НА НАШ.
   *
   * Кэшируется ПОДЗАПРОС к archive.org, и ключ у него — адрес архива. Поменяв
   * только наш `/audio/...?v=2`, я бы сменил ключ ВНЕШНЕГО кэша и снова попал в тот
   * же отравленный подзапрос. Отравлены могут быть оба слоя — метим оба. */
  const iaUrl = `https://archive.org/download/${identifier}/${encodeURI(name)}${AUDIO_CACHE_BUST}`;
  const range = request.headers.get("Range");

  /* ⚠️ ЗДЕСЬ ЗАПИСИ И «ЛОМАЛИСЬ». ОТКАЗ КЭШИРОВАЛСЯ НА ГОД.
   *
   * Было `cacheTtl: 31536000` — год на ЛЮБОЙ ответ, включая 404. Пока шла заливка,
   * плеер запрашивал файл, которого ещё не было; приходил 404 — и Cloudflare
   * запоминал ЕГО на год. Файл давно в архиве, архив его отдаёт, а наш край
   * продолжает отдавать сохранённый отказ. И кэш переживает деплой: новой сборкой
   * это не лечится.
   *
   * Правило: КЭШИРУЕТСЯ ТОЛЬКО УСПЕХ. Отказ — это состояние минуты, а не года;
   * запоминать его надолго — значит закрепить временную беду навсегда. */
  const upstream = await fetch(iaUrl, {
    method: "GET",
    headers: range ? { Range: range } : {},
    redirect: "follow",
    cf: {
      cacheEverything: true,
      cacheTtlByStatus: {
        "200-299": 31536000,   // успех — на год, файлы в архиве неизменны
        "301-399": 0,          // перенаправление не запоминаем
        "400-499": 0,          // ОТКАЗ НЕ ЗАПОМИНАЕМ — он временный
        "500-599": 0,
      },
    },
  });
  const h = new Headers(upstream.headers);
  h.set("Accept-Ranges", "bytes");
  h.set("Cache-Control", "public, max-age=31536000, immutable");
  h.set("X-Robots-Tag", NOINDEX);
  h.delete("set-cookie");
  const ct = h.get("Content-Type");
  if (!ct || ct === "application/octet-stream") {
    const ext = (name.split(".").pop() || "").toLowerCase();
    const mime = ext === "m4a" || ext === "mp4" || ext === "aac" ? "audio/mp4"
      : ext === "ogg" || ext === "oga" ? "audio/ogg"
      : ext === "wav" ? "audio/wav"
      : ext === "flac" ? "audio/flac"
      : "audio/mpeg";
    h.set("Content-Type", mime);
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: h });
}

// Видео-прокси на Internet Archive: как serveAudio, но с video/* Content-Type и правкой
// случая, когда IA отдаёт mp4 под audio/* — иначе <video> проигрывал бы только звук.
async function serveVideo(request: Request, identifier: string, filename: string): Promise<Response> {
  let name = filename;
  try { name = decodeURIComponent(filename); } catch { /* keep as-is */ }
  // ЗКН-Ф024 — та же ловушка, что у звука: отказ не кэшируем.
  const iaUrl = `https://archive.org/download/${identifier}/${encodeURI(name)}${AUDIO_CACHE_BUST}`;
  const range = request.headers.get("Range");
  const upstream = await fetch(iaUrl, {
    method: "GET",
    headers: range ? { Range: range } : {},
    redirect: "follow",
    cf: {
      cacheEverything: true,
      cacheTtlByStatus: { "200-299": 31536000, "301-399": 0, "400-499": 0, "500-599": 0 },
    },
  });
  const h = new Headers(upstream.headers);
  h.set("Accept-Ranges", "bytes");
  h.set("Cache-Control", "public, max-age=31536000, immutable");
  h.set("X-Robots-Tag", NOINDEX);
  h.delete("set-cookie");
  const ct = h.get("Content-Type");
  if (!ct || ct === "application/octet-stream" || /^audio\//i.test(ct)) {
    const ext = (name.split(".").pop() || "").toLowerCase();
    const mime = ext === "webm" ? "video/webm" : ext === "ogv" ? "video/ogg" : "video/mp4";
    h.set("Content-Type", mime);
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: h });
}

function jsonResp(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": NOINDEX } });
}
function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
}

/** Bug report: persist to D1 (never lost) and email support@billionsx.com if Resend is configured. */
async function handleReport(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return jsonResp({ error: "method" }, 405);
  let body: Record<string, unknown>;
  try { body = (await request.json()) as Record<string, unknown>; } catch { return jsonResp({ error: "bad json" }, 400); }
  const clip = (v: unknown, n: number) => String(v ?? "").slice(0, n);
  const message = clip(body.message, 4000).trim();
  if (!message) return jsonResp({ error: "empty" }, 400);
  const rec = {
    category: clip(body.category, 40),
    categoryLabel: clip(body.categoryLabel, 80) || clip(body.category, 80) || "Другое",
    message,
    email: clip(body.email, 200) || null,
    context: clip(body.context, 300),
    url: clip(body.url, 600),
    ua: clip(body.ua, 600),
    viewport: clip(body.viewport, 40),
    lang: clip(body.lang, 40),
  };
  const cf = (request as unknown as { cf?: Record<string, unknown> }).cf || {};
  const country = clip(cf.country, 8);

  try {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        category TEXT, category_label TEXT, message TEXT NOT NULL,
        email TEXT, context TEXT, url TEXT, user_agent TEXT, viewport TEXT, lang TEXT, country TEXT
      )`
    ).run();
    await env.DB.prepare(
      `INSERT INTO reports (category, category_label, message, email, context, url, user_agent, viewport, lang, country)
       VALUES (?,?,?,?,?,?,?,?,?,?)`
    ).bind(rec.category, rec.categoryLabel, rec.message, rec.email, rec.context, rec.url, rec.ua, rec.viewport, rec.lang, country).run();
  } catch {
    return jsonResp({ ok: false, emailed: false, error: "store" }, 500);
  }

  // ── Compose the report email once (shared by Cloudflare Email Routing + Resend) ──
  const subject = `ISKCON ONE LOVE — отчёт: ${rec.categoryLabel}`;
  const meta: Array<[string, string]> = [
    ["Категория", rec.categoryLabel],
    ...(rec.context ? [["Раздел", rec.context] as [string, string]] : []),
    ...(rec.email ? [["Email для ответа", rec.email] as [string, string]] : []),
    ["Страница", rec.url],
    ["Устройство", rec.ua],
    ["Экран", `${rec.viewport} · ${rec.lang} · ${country}`],
  ];
  const text = [rec.message, "", "————", ...meta.map(([k, v]) => `${k}: ${v}`)].join("\n");
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;color:#1f2024;line-height:1.55">`
    + `<p style="white-space:pre-wrap;margin:0 0 16px">${escapeHtml(rec.message)}</p>`
    + `<hr style="border:none;border-top:1px solid #ececec;margin:16px 0">`
    + `<table style="font-size:13px;color:#70727b;border-collapse:collapse">`
    + meta.map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;vertical-align:top;color:#a7a8b0">${escapeHtml(k)}</td><td style="padding:2px 0;word-break:break-all">${escapeHtml(v)}</td></tr>`).join("")
    + `</table></div>`;

  let emailed = false;
  let sebErr = "";

  // 1) Cloudflare Email Routing — нативно, без сторонних сервисов (основной путь).
  const fromAddr = env.REPORT_FROM_ADDR || `noreply@${MAIL_HOST}`;
  if (env.SEB) {
    try {
      const mm = createMimeMessage();
      mm.setSender({ name: "ISKCON ONE LOVE", addr: fromAddr });
      mm.setRecipient("support@billionsx.com");
      mm.setSubject(subject);
      mm.addMessage({ contentType: "text/plain", data: text });
      await env.SEB.send(new EmailMessage(fromAddr, "support@billionsx.com", mm.asRaw()));
      emailed = true;
    } catch (e) { sebErr = String((e as Error)?.message || e).slice(0, 300); }
  } else {
    sebErr = "no SEB binding";
  }

  // 2) Резерв — Resend (если задан ключ и нативная отправка не сработала).
  let resendErr = "";
  const rkey = await resendKey(env);
  if (!emailed && rkey) {
    try {
      const from = env.REPORT_FROM || `ISKCON ONE LOVE <noreply@${MAIL_HOST}>`;
      const payload: Record<string, unknown> = { from, to: ["support@billionsx.com"], subject, text, html };
      if (rec.email) payload.reply_to = rec.email;
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${rkey}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      emailed = r.ok;
      if (!r.ok) resendErr = "resend http " + r.status;
    } catch (e) { resendErr = String((e as Error)?.message || e).slice(0, 200); }
  }

  // 3) Telegram — мгновенно, без DNS и без привязки к домену.
  let telegrammed = false;
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    try {
      const tg = [
        `🔔 ISKCON ONE LOVE — отчёт: ${rec.categoryLabel}`,
        "",
        rec.message,
        "",
        ...meta.filter(([k]) => k !== "Категория").map(([k, v]) => `${k}: ${v}`),
      ].join("\n");
      const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: tg.slice(0, 3900), disable_web_page_preview: true }),
      });
      telegrammed = r.ok;
    } catch { telegrammed = false; }
  }

  const delivered = emailed || telegrammed;
  return jsonResp({ ok: true, emailed, delivered, dbg: { seb: !!env.SEB, sebErr, resendErr } });
}

/** Заказ магазина: сохраняем в D1 (никогда не теряем) и шлём письмо на support@billionsx.com. */
async function handleOrder(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return jsonResp({ error: "method" }, 405);
  let body: Record<string, unknown>;
  try { body = (await request.json()) as Record<string, unknown>; } catch { return jsonResp({ error: "bad json" }, 400); }
  const clip = (v: unknown, n: number) => String(v ?? "").slice(0, n);
  const num = (v: unknown) => Math.max(0, Math.round(Number(v) || 0));
  const orderNo = clip(body.orderNo, 40) || ("IOL-" + Date.now().toString(36).toUpperCase());
  type OI = { title: string; kind: string; qty: number; sum: number };
  const items: OI[] = (Array.isArray(body.items) ? body.items : []).slice(0, 60).map((it) => {
    const o = (it || {}) as Record<string, unknown>;
    return { title: clip(o.title, 160), kind: clip(o.kind, 20), qty: Math.max(1, Math.min(99, Math.round(Number(o.qty) || 1))), sum: num(o.sum) };
  }).filter((it) => it.title);
  if (!items.length) return jsonResp({ error: "empty" }, 400);
  const total = num(body.total), goods = num(body.goods), shipping = num(body.shipping);
  const method = clip(body.method, 60) || "—";
  const c = (body.contact || {}) as Record<string, unknown>;
  const contact = {
    name: clip(c.name, 120), phone: clip(c.phone, 60), email: clip(c.email, 200),
    method: clip(c.method, 20), country: clip(c.country, 80), city: clip(c.city, 120),
    street: clip(c.street, 240), zip: clip(c.zip, 20), note: clip(c.note, 300),
  };
  const cf = (request as unknown as { cf?: Record<string, unknown> }).cf || {};
  const country = clip(cf.country, 8);

  try {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        order_no TEXT, total INTEGER, goods INTEGER, shipping INTEGER, method TEXT,
        items TEXT, contact TEXT, url TEXT, user_agent TEXT, lang TEXT, country TEXT,
        status TEXT NOT NULL DEFAULT 'pending', paid_at TEXT, pay_ref TEXT
      )`
    ).run();
    // Идемпотентная миграция для уже существующей таблицы (ALTER падает, если колонка есть).
    for (const ddl of [
      "ALTER TABLE orders ADD COLUMN status TEXT NOT NULL DEFAULT 'pending'",
      "ALTER TABLE orders ADD COLUMN paid_at TEXT",
      "ALTER TABLE orders ADD COLUMN pay_ref TEXT",
    ]) { try { await env.DB.prepare(ddl).run(); } catch { /* колонка уже есть */ } }
    await env.DB.prepare(
      `INSERT INTO orders (order_no, total, goods, shipping, method, items, contact, url, user_agent, lang, country, status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,'pending')`
    ).bind(orderNo, total, goods, shipping, method, JSON.stringify(items), JSON.stringify(contact), clip(body.url, 600), clip(body.ua, 600), clip(body.lang, 40), country).run();
  } catch { /* не валим заказ из-за БД — продолжаем письмо */ }

  const fmt = (n: number) => n.toLocaleString("ru-RU") + " \u20bd";
  const ship = contact.method === "pickup" ? "Самовывоз" : ([contact.country, contact.city, contact.street, contact.zip].filter(Boolean).join(", ") || "—");
  const subject = `ISKCON ONE LOVE — заказ ${orderNo} · ${fmt(total)}`;
  const confirmUrl = env.ADMIN_TOKEN ? url(`/api/order/confirm?no=${encodeURIComponent(orderNo)}&token=${encodeURIComponent(env.ADMIN_TOKEN)}`) : "";
  const lns = items.map((it) => `• ${it.title}${it.kind === "physical" && it.qty > 1 ? ` ×${it.qty}` : ""} — ${fmt(it.sum)}`);
  const meta: Array<[string, string]> = [
    ["Сумма", fmt(total)], ["Товары", fmt(goods)], ...(shipping ? [["Доставка", fmt(shipping)] as [string, string]] : []),
    ["Оплата", method],
    ["Имя", contact.name || "—"], ["Телефон", contact.phone || "—"], ...(contact.email ? [["Email", contact.email] as [string, string]] : []),
    ["Получение", contact.method === "pickup" ? "Самовывоз" : "Доставка"], ["Адрес", ship],
    ...(contact.note ? [["Комментарий", contact.note] as [string, string]] : []),
    ["Страна (IP)", country],
  ];
  const text = [`Заказ ${orderNo}`, "", ...lns, "", "————", ...meta.map(([k, v]) => `${k}: ${v}`), ...(confirmUrl ? ["", `Подтвердить оплату: ${confirmUrl}`] : [])].join("\n");
  const html = `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;color:#1f2024;line-height:1.55">`
    + `<h2 style="margin:0 0 4px;font-size:18px">Заказ ${escapeHtml(orderNo)}</h2>`
    + `<div style="font-size:20px;font-weight:800;margin:0 0 14px">${escapeHtml(fmt(total))}</div>`
    + `<table style="font-size:14px;border-collapse:collapse;margin:0 0 14px">`
    + items.map((it) => `<tr><td style="padding:3px 14px 3px 0">${escapeHtml(it.title)}${it.kind === "physical" && it.qty > 1 ? ` ×${it.qty}` : ""}</td><td style="padding:3px 0;font-weight:600;text-align:right">${escapeHtml(fmt(it.sum))}</td></tr>`).join("")
    + `</table><hr style="border:none;border-top:1px solid #ececec;margin:14px 0">`
    + `<table style="font-size:13px;color:#70727b;border-collapse:collapse">`
    + meta.map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;vertical-align:top;color:#a7a8b0">${escapeHtml(k)}</td><td style="padding:2px 0;word-break:break-word">${escapeHtml(v)}</td></tr>`).join("")
    + `</table>`
    + (confirmUrl ? `<div style="margin-top:18px"><a href="${confirmUrl}" style="display:inline-block;background:#34c759;color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:11px 18px;border-radius:10px">Подтвердить оплату</a><div style="margin-top:6px;font-size:11px;color:#a7a8b0">Нажмите после поступления средств — клиент увидит «Оплачено».</div></div>` : "")
    + `</div>`;

  let emailed = false;
  const fromAddr = env.REPORT_FROM_ADDR || `noreply@${MAIL_HOST}`;
  if (env.SEB) {
    try {
      const mm = createMimeMessage();
      mm.setSender({ name: "ISKCON ONE LOVE", addr: fromAddr });
      mm.setRecipient("support@billionsx.com");
      mm.setSubject(subject);
      mm.addMessage({ contentType: "text/plain", data: text });
      await env.SEB.send(new EmailMessage(fromAddr, "support@billionsx.com", mm.asRaw()));
      emailed = true;
    } catch { /* fallthrough */ }
  }
  const rkey = await resendKey(env);
  if (!emailed && rkey) {
    try {
      const from = env.REPORT_FROM || `ISKCON ONE LOVE <noreply@${MAIL_HOST}>`;
      const payload: Record<string, unknown> = { from, to: ["support@billionsx.com"], subject, text, html };
      if (contact.email) payload.reply_to = contact.email;
      const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${rkey}`, "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      emailed = r.ok;
    } catch { /* noop */ }
  }
  let telegrammed = false;
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    try {
      const tg = [`🛒 ISKCON ONE LOVE — заказ ${orderNo} · ${fmt(total)}`, "", ...lns, "", ...meta.filter(([k]) => k !== "Сумма").map(([k, v]) => `${k}: ${v}`)].join("\n");
      const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: tg.slice(0, 3900), disable_web_page_preview: true }) });
      telegrammed = r.ok;
    } catch { telegrammed = false; }
  }
  return jsonResp({ ok: true, orderNo, emailed, delivered: emailed || telegrammed });
}

/** Статус заказа по номеру (публичное чтение): { status, total, method, paidAt }. */
async function handleOrderStatus(orderNo: string, env: Env): Promise<Response> {
  if (!orderNo) return jsonResp({ error: "no_order" }, 400);
  try {
    const row = await env.DB.prepare("SELECT order_no, status, total, method, paid_at FROM orders WHERE order_no = ? LIMIT 1")
      .bind(orderNo).first<{ order_no: string; status: string; total: number; method: string; paid_at: string | null }>();
    if (!row) return jsonResp({ error: "not_found" }, 404);
    return jsonResp({ orderNo: row.order_no, status: row.status || "pending", total: row.total, method: row.method, paidAt: row.paid_at });
  } catch { return jsonResp({ error: "db" }, 500); }
}

/**
 * Подтверждение оплаты — РУЧНАЯ сверка (мост до автоматической). Защита: ADMIN_TOKEN
 * (заголовок X-Admin-Token или ?token= для ссылки из письма). GET/POST; номер из ?no=
 * или тела. Помечает заказ оплаченным и шлёт клиенту письмо «оплата подтверждена».
 */
async function handleOrderConfirm(request: Request, env: Env, url: URL): Promise<Response> {
  if (typeof env.ADMIN_TOKEN === "undefined") return jsonResp({ error: "admin_not_configured" }, 503);
  let bodyNo = "", bodyRef = "";
  if (request.method === "POST") {
    try { const b = (await request.json()) as Record<string, unknown>; bodyNo = String(b.orderNo ?? b.no ?? ""); bodyRef = String(b.ref ?? ""); } catch { /* пусто */ }
  }
  const token = request.headers.get("x-admin-token") ?? url.searchParams.get("token") ?? "";
  if (token !== env.ADMIN_TOKEN) return jsonResp({ error: "unauthorized" }, 401);
  const orderNo = (url.searchParams.get("no") || bodyNo || "").slice(0, 40);
  const ref = (url.searchParams.get("ref") || bodyRef || "").slice(0, 120);
  if (!orderNo) return jsonResp({ error: "no_order" }, 400);

  let row: { order_no: string; status: string; total: number; contact: string | null } | null = null;
  try {
    row = await env.DB.prepare("SELECT order_no, status, total, contact FROM orders WHERE order_no = ? LIMIT 1")
      .bind(orderNo).first();
    if (!row) return jsonResp({ error: "not_found" }, 404);
    if (row.status !== "paid") {
      await env.DB.prepare("UPDATE orders SET status='paid', paid_at=datetime('now'), pay_ref=? WHERE order_no = ?").bind(ref || null, orderNo).run();
    }
  } catch { return jsonResp({ error: "db" }, 500); }

  // письмо клиенту (если оставил email) — best-effort
  let custEmail = "", custName = "";
  try { const c = JSON.parse(row.contact || "{}") as { email?: string; name?: string }; custEmail = String(c.email || "").trim(); custName = String(c.name || "").trim(); } catch { /* noop */ }
  if (custEmail) {
    const fmt = (n: number) => n.toLocaleString("ru-RU") + " \u20bd";
    const subj = `Оплата получена — заказ ${orderNo}`;
    const txt = `${custName ? custName + ", о" : "О"}плата по заказу ${orderNo} на сумму ${fmt(row.total)} получена. Спасибо! Мы приступаем к обработке.\n\nISKCON ONE LOVE · support@billionsx.com`;
    const fromAddr = env.REPORT_FROM_ADDR || `noreply@${MAIL_HOST}`;
    let sent = false;
    if (env.SEB) {
      try {
        const mm = createMimeMessage();
        mm.setSender({ name: "ISKCON ONE LOVE", addr: fromAddr });
        mm.setRecipient(custEmail);
        mm.setSubject(subj);
        mm.addMessage({ contentType: "text/plain", data: txt });
        await env.SEB.send(new EmailMessage(fromAddr, custEmail, mm.asRaw()));
        sent = true;
      } catch { /* fallthrough */ }
    }
    const rkey = await resendKey(env);
    if (!sent && rkey) {
      try {
        await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${rkey}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: env.REPORT_FROM || `ISKCON ONE LOVE <noreply@${MAIL_HOST}>`, to: [custEmail], subject: subj, text: txt }) });
      } catch { /* noop */ }
    }
  }

  // если открыли ссылку из письма в браузере — показываем человекочитаемую страницу
  const wantsHtml = (request.headers.get("accept") || "").includes("text/html");
  if (request.method === "GET" && wantsHtml) {
    return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Оплата подтверждена</title><div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:420px;margin:18vh auto;text-align:center;color:#1d1d1f"><div style="width:72px;height:72px;border-radius:50%;background:#34c759;margin:0 auto 18px;display:grid;place-items:center"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4.5 4.5L19 7"/></svg></div><h1 style="font-size:22px;margin:0 0 6px">Оплата подтверждена</h1><p style="color:#6e6e73;font-size:15px;margin:0">Заказ ${escapeHtml(orderNo)} помечен оплаченным. Клиент уведомлён.</p></div>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  return jsonResp({ ok: true, orderNo, status: "paid" });
}

// Чистим оригинальный текст от затёкшей при ингесте подписи-ярлыка («Бенгальский»,
// «Деванагари» и т.п.): в письменностях (деванагари/бенгали) кириллицы быть не может,
// поэтому ведущий кириллический токен — всегда артефакт.
function stripScriptLabel(s: string | null | undefined): string | null {
  if (s == null) return null;
  return s.replace(/^[\u0400-\u04FF]+\s*/, "");
}

// Пословный перевод: у последнего слова в исходнике остаётся точка-конец строки;
// рендер добавляет свою точку → «океан..». Срезаем хвостовые точки у глоссы.
function cleanGloss(s: string | null | undefined): string | null {
  if (s == null) return null;
  return String(s).replace(/[\s.\u2026]+$/u, "");
}

// Комментарий/перевод: при ингесте местами потерян пробел после конца предложения
// («…Чайтаньи.Движение»). Возвращаем пробел, когда строчная буква + .!? + заглавная.
function fixSentenceSpacing(s: string | null | undefined): string | null {
  if (s == null) return null;
  return String(s).replace(/([а-яёa-z])([.!?])([А-ЯЁA-Z])/gu, "$1$2 $3");
}

/* ────────────────────────────────────────────────────────────────────────
   IG-даршан: Browser Rendering грузит профиль храма в Instagram настоящим
   Chrome (голый запрос ловит 467/429 по IP дата-центра, реальный браузер с
   сессией проходит), перехватывает ответ web_profile_info, берёт последний
   пост-фото/карусель, перекладывает кадры в D1 (ig_darshan) и отдаёт их
   маршрутом /api/darshan/igimg/... — потому что ссылки cdninstagram протухают.
   Запускается по крону (см. scheduled) и вручную через /api/ig/run?key=...
   ──────────────────────────────────────────────────────────────────────── */
const IG_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36";
const IG_TARGETS: { user: string; slug: string; deities: string; place: string }[] = [
  { user: "iskcon_noida",        slug: "noida",  deities: "Шри Шри Радха-Говинда",        place: "Шри Шри Радха-Говинда Мандир · ИСККОН Ноида" },
  { user: "iskconnashik",        slug: "nashik", deities: "Шри Шри Радха-Мадан-Гопал",     place: "Шри Шри Радха-Мадан-Гопал Мандир · ИСККОН Насик" },
  { user: "iskcon_gev_official", slug: "gev",    deities: "Шри Шри Радха-Вриндаванбихари", place: "Говардхан Эковилладж · ИСККОН" },
];

// Распознавание даршана по подписи IG-поста. NON: афиши/анонсы/программы/астрономия
// (постеры Экадаши, флаеры лекций — сессии/регистрация/venue, фото луны/затмений). POS:
// даршанная лексика + имена Божеств. «Фестиваль/утсав» НЕ режем — фестивальные даршаны реальны.
/* ЗКН-Н036 · ЗКН-Ф011 — ОДНО СОДЕРЖИМОЕ, ОДНО МЕСТО. Здесь ЛЕЖАЛА ВТОРАЯ КОПИЯ
 * фильтра даршанов. Копию в `src/darshan/server.ts` починили (три мёртвых условия
 * `\\bкурс\\b`, `\\bбилет`, `\\bзакат\\b` — `\\b` не работает с кириллицей) и дополнили
 * отсевом постеров экадаши. А ЭТУ — НЕТ: линтер не смотрел за пределы `apps/web/src`,
 * и копии молча разошлись. Фильтр воркера продолжал пропускать курсы, билеты и закаты.
 * Копий больше нет — берём канон из одного места. */


async function igSid(env: Env): Promise<string> {
  try { const r = await env.DB.prepare("SELECT v FROM ig_config WHERE k='ig_sessionid'").first(); return (r && (r as { v?: string }).v) || ""; } catch { return ""; }
}

// Опциональный резидентный прокси / web-unlocker для публичного забора (как у веб-сервисов,
// которые так обходят бан дата-центровых IP). Значение в ig_config.ig_proxy — шаблон URL
// c плейсхолдером {url}, напр. "https://api.scraperapi.com/?api_key=KEY&country_code=in&url={url}".
// Пусто → ходим напрямую с воркера. Воркеры CF не умеют HTTP/SOCKS-прокси, поэтому именно
// URL-обёртка (forward-заголовки зависят от параметров провайдера).
async function igProxyTmpl(env: Env): Promise<string> {
  try { const r = await env.DB.prepare("SELECT v FROM ig_config WHERE k='ig_proxy'").first(); return (r && (r as { v?: string }).v) || ""; } catch { return ""; }
}
function igProxied(tmpl: string, target: string): string {
  return tmpl && tmpl.includes("{url}") ? tmpl.replace("{url}", encodeURIComponent(target)) : target;
}

type IgPost = { ts: number; isVideo: boolean; urls: string[]; thumbs: string[]; shortcode: string; caption: string };

function igOneUrl(n: Record<string, any>): string {
  if (!n) return "";
  if (n.display_url) return String(n.display_url);
  const cands = n?.image_versions2?.candidates;
  if (Array.isArray(cands) && cands.length) {
    const best = [...cands].sort((a, b) => (Number(b?.width) || 0) - (Number(a?.width) || 0))[0];
    if (best?.url) return String(best.url);
  }
  return "";
}

function igThumbUrl(n: Record<string, any>): string {
  if (!n) return "";
  const tr = n?.thumbnail_resources;
  if (Array.isArray(tr) && tr.length) {
    const best = [...tr].sort((a, b) => (Number(b?.config_width) || 0) - (Number(a?.config_width) || 0))[0];
    if (best?.src) return String(best.src);
  }
  const cands = n?.image_versions2?.candidates;
  if (Array.isArray(cands) && cands.length) {
    const small = [...cands].sort((a, b) => (Number(a?.width) || 0) - (Number(b?.width) || 0)).find((c) => (Number(c?.width) || 0) >= 600) || cands[cands.length - 1];
    if (small?.url) return String(small.url);
  }
  if (n.thumbnail_src) return String(n.thumbnail_src);
  return "";
}

function igNodeToPost(n: Record<string, any>): IgPost | null {
  if (!n) return null;
  const isVideo = !!(n.is_video || n.media_type === 2 || (Array.isArray(n.video_versions) && n.video_versions.length));
  const ts = Number(n.taken_at_timestamp || n.taken_at) || 0;
  const shortcode = String(n.shortcode || n.code || "");
  let urls: string[] = [];
  let thumbs: string[] = [];
  const kids = n?.edge_sidecar_to_children?.edges;
  const carousel = n?.carousel_media;
  if (Array.isArray(kids) && kids.length) {
    for (const k of kids) { const u = igOneUrl(k?.node); if (u) { urls.push(u); thumbs.push(igThumbUrl(k?.node) || u); } }
  } else if (Array.isArray(carousel) && carousel.length) {
    for (const c of carousel) { const u = igOneUrl(c); if (u) { urls.push(u); thumbs.push(igThumbUrl(c) || u); } }
  } else {
    const u = igOneUrl(n); if (u) { urls = [u]; thumbs = [igThumbUrl(n) || u]; }
  }
  const caption = String(
    n?.edge_media_to_caption?.edges?.[0]?.node?.text ??
    n?.caption?.text ??
    (typeof n?.caption === "string" ? n.caption : "") ?? "",
  );
  return urls.length ? { ts, isVideo, urls, thumbs, shortcode, caption } : null;
}

async function igFetchMedia(browser: Awaited<ReturnType<typeof puppeteer.launch>>, user: string, sid: string): Promise<IgPost[]> {
  const page = await browser.newPage();
  await page.setUserAgent(IG_UA);
  await page.setViewport({ width: 1280, height: 2200 });
  const uid = (sid.match(/\d+/) || ["0"])[0];
  await page.setCookie(
    { name: "sessionid", value: sid, domain: ".instagram.com", path: "/", httpOnly: true, secure: true },
    { name: "ds_user_id", value: uid, domain: ".instagram.com", path: "/", secure: true },
  );
  const posts: IgPost[] = [];
  const seen = new Set<string>();
  const addEdges = (edges: any) => {
    if (!Array.isArray(edges)) return;
    for (const e of edges) {
      const node = e?.node || e;
      const p = igNodeToPost(node);
      if (!p) continue;
      if (p.shortcode && seen.has(p.shortcode)) continue;
      if (p.shortcode) seen.add(p.shortcode);
      posts.push(p);
    }
  };
  page.on("response", async (r: { url(): string; json(): Promise<any> }) => {
    try {
      const u = r.url();
      if (!/web_profile_info|graphql\/query|api\/v1\/feed\/user|user_timeline/.test(u)) return;
      const j = await r.json();
      addEdges(j?.data?.user?.edge_owner_to_timeline_media?.edges);
      addEdges(j?.data?.xdt_api__v1__feed__user_timeline_graphql_connection?.edges);
      if (Array.isArray(j?.items)) addEdges(j.items);
    } catch { /* ignore */ }
  });
  try { await page.goto(`https://www.instagram.com/${user}/`, { waitUntil: "domcontentloaded", timeout: 25000 }); } catch { /* ignore */ }
  for (let w = 0; w < 14 && !posts.length; w++) await new Promise((res) => setTimeout(res, 1000));
  if (!posts.length) { try { await page.evaluate(() => window.scrollBy(0, 1400)); } catch { /* */ } for (let w = 0; w < 5 && !posts.length; w++) await new Promise((res) => setTimeout(res, 1000)); }
  if (!posts.length) {
    try {
      const domUrls: string[] = await page.evaluate(() => Array.from(document.querySelectorAll("article img, main img")).map((i) => (i as HTMLImageElement).currentSrc || (i as HTMLImageElement).src).filter((s) => /cdninstagram|scontent/.test(s)));
      if (domUrls.length) posts.push({ ts: Math.floor(Date.now() / 1000), isVideo: false, urls: [domUrls[0]], shortcode: "", caption: "" });
    } catch { /* ignore */ }
  }
  try { await page.close(); } catch { /* ignore */ }
  return posts;
}

function igPickLatestPhoto(posts: IgPost[]): { ts: number; urls: string[]; thumbs: string[]; postUrl: string } | null {
  const photos = posts.filter((p) => !p.isVideo && p.urls.length).sort((a, b) => b.ts - a.ts);
  if (!photos.length) return null;
  // Только ДАРШАН: отсекаем афиши/анонсы/астрономию (постеры Экадаши, флаеры лекций, фото
  // луны), затем предпочитаем пост с даршанной лексикой; иначе свежайший НЕ-афишный пост.
  // Если все недавние посты — не даршаны, возвращаем null (лучше пропустить день, чем
  // выложить афишу/луну как «ежедневный даршан»).
  const ok = photos.filter((p) => !NON_DARSHAN_RE.test(p.caption || ""));
  const top = ok.find((p) => DARSHAN_RE.test(p.caption || "")) || ok[0] || null;
  if (!top) return null;
  const ts = top.ts || Math.floor(Date.now() / 1000);
  return { ts, urls: top.urls, thumbs: top.thumbs, postUrl: top.shortcode ? `https://www.instagram.com/p/${top.shortcode}/` : "https://www.instagram.com/" };
}

async function igDownloadB64(u: string): Promise<{ b64: string; ct: string } | null> {
  try {
    const r = await fetch(u, { headers: { "User-Agent": IG_UA, Referer: "https://www.instagram.com/", Accept: "image/*,*/*" }, cf: { cacheTtl: 60 } } as RequestInit);
    if (!r.ok) return null;
    const ct = r.headers.get("content-type") || "image/jpeg";
    const bytes = new Uint8Array(await r.arrayBuffer());
    if (!bytes.length || bytes.length > 1_400_000) return null;
    let bin = ""; const CH = 0x8000;
    for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode(...Array.from(bytes.subarray(i, i + CH)));
    return { b64: btoa(bin), ct };
  } catch { return null; }
}

function igIstDate(ts: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ts * 1000));
}

// Без авторизации (как веб-даунлоадеры): прямой fetch к публичному web-API инсты.
// x-ig-app-id — публичный id веб-приложения Instagram; браузер и сессия не нужны.
// Узлы парсим тем же igNodeToPost (форма совпадает). Возвращаем [] при блоке/429/пустом.
async function igFetchMediaPublic(user: string, proxyTmpl = ""): Promise<IgPost[]> {
  const headers: Record<string, string> = {
    "User-Agent": IG_UA,
    "x-ig-app-id": "936619743392459",
    "x-asbd-id": "129477",
    "x-requested-with": "XMLHttpRequest",
    Accept: "*/*",
    "Accept-Language": "en-US,en;q=0.9",
    Referer: `https://www.instagram.com/${user}/`,
    Origin: "https://www.instagram.com",
  };
  const eps = [
    `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(user)}`,
    `https://i.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(user)}`,
  ];
  for (const ep of eps) {
    try {
      const r = await fetch(igProxied(proxyTmpl, ep), { headers, cf: { cacheTtl: 0 } } as RequestInit);
      if (!r.ok) continue;
      const j = (await r.json().catch(() => null)) as any;
      const edges = j?.data?.user?.edge_owner_to_timeline_media?.edges;
      if (!Array.isArray(edges) || !edges.length) continue;
      const posts: IgPost[] = [];
      const seen = new Set<string>();
      for (const e of edges) {
        const p = igNodeToPost(e?.node);
        if (!p) continue;
        if (p.shortcode && seen.has(p.shortcode)) continue;
        if (p.shortcode) seen.add(p.shortcode);
        posts.push(p);
      }
      if (posts.length) return posts;
    } catch { /* пробуем следующий endpoint */ }
  }
  return [];
}

// Выбор свежего фото-поста и сохранение кадров в ig_darshan. Источник постов —
// igFetchMediaPublic (без авторизации) либо igFetchMedia (браузер+кука, фолбэк).
async function igStoreLatestPhoto(env: Env, t: { user: string; slug: string; deities: string; place: string }, posts: IgPost[]): Promise<{ slug: string; ok: boolean; n: number; msg: string }> {
  if (!posts.length) return { slug: t.slug, ok: false, n: 0, msg: "no media (429/login?)" };
  const pick = igPickLatestPhoto(posts);
  if (!pick) return { slug: t.slug, ok: false, n: 0, msg: "no photo post" };
  const date = igIstDate(pick.ts);
  const stored: { idx: number; b64: string; ct: string }[] = [];
  let idx = 0;
  const urls = pick.urls.slice(0, 6);
  for (let i = 0; i < urls.length; i++) {
    let d = await igDownloadB64(urls[i]);
    if (!d && pick.thumbs[i] && pick.thumbs[i] !== urls[i]) d = await igDownloadB64(pick.thumbs[i]);
    if (d) stored.push({ idx: idx++, b64: d.b64, ct: d.ct });
  }
  if (!stored.length) {
    let diag = "";
    try { const rr = await fetch(urls[0], { headers: { "User-Agent": IG_UA, Referer: "https://www.instagram.com/" } }); diag = `http=${rr.status} cl=${rr.headers.get("content-length")}`; } catch (e) { diag = "ferr " + String(e).slice(0, 30); }
    return { slug: t.slug, ok: false, n: 0, msg: "download failed [" + diag + "]" };
  }
  try {
    await env.DB.prepare("DELETE FROM ig_darshan WHERE slug=?1").bind(t.slug).run();
    for (const s of stored) {
      await env.DB.prepare("INSERT INTO ig_darshan (slug,date,deities,place,idx,img,ct,post_url,ts) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)")
        .bind(t.slug, date, t.deities, t.place, s.idx, s.b64, s.ct, pick.postUrl, pick.ts).run();
    }
  } catch (e) { return { slug: t.slug, ok: false, n: 0, msg: "d1 " + String(e).slice(0, 50) }; }
  return { slug: t.slug, ok: true, n: stored.length, msg: date };
}

async function igRunTargets(env: Env, targets: { user: string; slug: string; deities: string; place: string }[]): Promise<{ slug: string; ok: boolean; n: number; msg: string }[]> {
  const out: { slug: string; ok: boolean; n: number; msg: string }[] = [];
  const needAuth: { user: string; slug: string; deities: string; place: string }[] = [];
  const proxy = await igProxyTmpl(env);
  // 1) Основной путь — БЕЗ авторизации: публичный web-API инсты (как веб-даунлоадеры).
  //    Ни браузера, ни сессии — аккаунт под удар не ставим. При наличии ig_proxy идём
  //    через резидентный прокси (обход бана дата-центровых IP). Кого не отдало — в needAuth.
  for (const t of targets) {
    let posts: IgPost[] = [];
    try { posts = await igFetchMediaPublic(t.user, proxy); } catch { posts = []; }
    if (posts.length) out.push(await igStoreLatestPhoto(env, t, posts));
    else needAuth.push(t);
    await new Promise((res) => setTimeout(res, 1200 + Math.floor(Math.random() * 900)));
  }
  if (!needAuth.length) return out;
  // 2) Фолбэк только для неотданных и только если в D1 есть sid: браузер Cloudflare +
  //    сессия (старый путь). Без sid публичный путь единственный.
  const sid = await igSid(env);
  if (!sid) { for (const t of needAuth) out.push({ slug: t.slug, ok: false, n: 0, msg: "no media (unauth; нет sid)" }); return out; }
  let browser: Awaited<ReturnType<typeof puppeteer.launch>> | undefined;
  try { browser = await puppeteer.launch(env.BROWSER); }
  catch (e) { for (const t of needAuth) out.push({ slug: t.slug, ok: false, n: 0, msg: "launch " + String(e).slice(0, 50) }); return out; }
  try {
    for (const t of needAuth) {
      let posts: IgPost[] = [];
      try { posts = await igFetchMedia(browser, t.user, sid); }
      catch (e) { out.push({ slug: t.slug, ok: false, n: 0, msg: "fetch " + String(e).slice(0, 40) }); continue; }
      out.push(await igStoreLatestPhoto(env, t, posts));
      await new Promise((res) => setTimeout(res, 1500));
    }
  } finally { try { if (browser) await browser.close(); } catch { /* ignore */ } }
  return out;
}

async function igIngestAll(env: Env): Promise<{ slug: string; ok: boolean; n: number; msg: string }[]> {
  return igRunTargets(env, IG_TARGETS);
}


/**
 * Ключ Resend — ИЗ ОДНОГО МЕСТА (ЗКН-Ф007 по духу: ключ живёт в конфиге, не в
 * коде и не в двух местах). Раньше письма с кодами входа читали ключ из
 * `app_config`, а отчёты и заказы — из секрета воркера `RESEND_API_KEY`: замена
 * ключа чинила одну половину почты и молча оставляла сломанной вторую.
 * Порядок: app_config (меняется без деплоя) → секрет воркера (запасной путь).
 */
async function resendKey(env: Env): Promise<string | null> {
  try {
    const row = await env.DB.prepare(`SELECT value FROM app_config WHERE key = 'resend_api_key' LIMIT 1`)
      .first<{ value: string }>();
    if (row?.value) return row.value;
  } catch { /* конфиг недоступен — идём к секрету */ }
  return env.RESEND_API_KEY || null;
}

async function serveIgImg(env: Env, slug: string, date: string, idx: number): Promise<Response> {
  try {
    const row = await env.DB.prepare("SELECT img, ct FROM ig_darshan WHERE slug=?1 AND date=?2 AND idx=?3").bind(slug, date, idx).first();
    if (!row) return new Response("not found", { status: 404 });
    const rec = row as { img: string; ct: string };
    const bytes = Uint8Array.from(atob(rec.img), (c) => c.charCodeAt(0));
    return new Response(bytes, { headers: { "content-type": rec.ct || "image/jpeg", "Cache-Control": "public, max-age=86400, immutable", "X-Robots-Tag": "noindex" } });
  } catch { return new Response("err", { status: 500 }); }
}

/* ─────────────────────────────────────────────────────────────────
   ЛЕТОПИСЬ ИЗ INSTAGRAM: вся лента одного профиля (подписи, даты, ссылки на посты).
   Нужна, чтобы свести посты @mahabhava со списком тех, кто приходил в Дхаму, и забрать
   медиа на свои зеркала. Только чтение. Доступ — по ADMIN_TOKEN в заголовке (не в адресе:
   адрес оседает в логах). Путь тот же, что у IG-даршана: сначала публичный web-API,
   если он не отдал — настоящий браузер с сохранённой сессией и прокруткой ленты.
   ───────────────────────────────────────────────────────────────── */
const IG_PUB_HEADERS = (user: string): Record<string, string> => ({
  "User-Agent": IG_UA, "x-ig-app-id": "936619743392459", "x-asbd-id": "129477", "x-requested-with": "XMLHttpRequest",
  Accept: "*/*", "Accept-Language": "en-US,en;q=0.9", Referer: `https://www.instagram.com/${user}/`, Origin: "https://www.instagram.com",
});

async function igProfileDump(env: Env, request: Request, url: URL): Promise<Response> {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
  if (typeof env.ADMIN_TOKEN === "undefined") return json({ error: "admin_not_configured" }, 503);
  if (request.headers.get("x-admin-token") !== env.ADMIN_TOKEN) return json({ error: "unauthorized" }, 401);
  const user = (url.searchParams.get("user") || "").toLowerCase();
  if (!/^[a-z0-9._]{1,30}$/.test(user)) return json({ error: "bad_user" }, 400);
  const max = Math.min(Math.max(Number(url.searchParams.get("max")) || 60, 1), 800);
  const posts: IgPost[] = [];
  const seen = new Set<string>();
  const add = (nodes: unknown) => {
    if (!Array.isArray(nodes)) return;
    for (const e of nodes) {
      const p = igNodeToPost((e as { node?: Record<string, any> })?.node || (e as Record<string, any>));
      if (!p || !p.shortcode || seen.has(p.shortcode)) continue;
      seen.add(p.shortcode); posts.push(p);
    }
  };
  const log: string[] = [];
  let profile: Record<string, unknown> = {};
  let source = "none";
  const proxy = await igProxyTmpl(env);
  // 1) Публичный путь: профиль + постраничная лента.
  try {
    const r = await fetch(igProxied(proxy, `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(user)}`), { headers: IG_PUB_HEADERS(user), cf: { cacheTtl: 0 } } as RequestInit);
    log.push(`profile_info http=${r.status}`);
    const u = r.ok ? ((await r.json().catch(() => null)) as any)?.data?.user : null;
    if (u) {
      profile = { id: u.id, full_name: u.full_name, biography: u.biography, followers: u.edge_followed_by?.count, posts: u.edge_owner_to_timeline_media?.count, is_private: u.is_private };
      add(u.edge_owner_to_timeline_media?.edges);
      if (posts.length) source = "public";
      let maxId = "";
      for (let page = 0; page < 25 && posts.length < max && u.id; page++) {
        const ep = `https://www.instagram.com/api/v1/feed/user/${u.id}/?count=33${maxId ? `&max_id=${encodeURIComponent(maxId)}` : ""}`;
        const fr = await fetch(igProxied(proxy, ep), { headers: IG_PUB_HEADERS(user), cf: { cacheTtl: 0 } } as RequestInit);
        if (!fr.ok) { log.push(`feed page=${page} http=${fr.status}`); break; }
        const fj = (await fr.json().catch(() => null)) as any;
        const before = posts.length;
        add(fj?.items);
        if (posts.length > before) source = "public";
        if (!fj?.more_available || !fj?.next_max_id || posts.length === before) break;
        maxId = String(fj.next_max_id);
        await new Promise((res) => setTimeout(res, 900 + Math.floor(Math.random() * 700)));
      }
    }
  } catch (e) { log.push("public " + String(e).slice(0, 80)); }
  // 2) Браузер с сессией — если публичный путь дал мало.
  if (posts.length < Math.min(max, 13)) {
    const sid = await igSid(env);
    if (!sid) log.push("browser: нет сохранённой сессии");
    else {
      let browser: Awaited<ReturnType<typeof puppeteer.launch>> | undefined;
      try {
        browser = await puppeteer.launch(env.BROWSER);
        const page = await browser.newPage();
        await page.setUserAgent(IG_UA);
        await page.setViewport({ width: 1280, height: 2200 });
        const uid = (sid.match(/\d+/) || ["0"])[0];
        await page.setCookie(
          { name: "sessionid", value: sid, domain: ".instagram.com", path: "/", httpOnly: true, secure: true },
          { name: "ds_user_id", value: uid, domain: ".instagram.com", path: "/", secure: true },
        );
        page.on("response", async (r: { url(): string; json(): Promise<any> }) => {
          try {
            if (!/web_profile_info|graphql\/query|api\/v1\/feed\/user|user_timeline/.test(r.url())) return;
            const j = await r.json();
            const u = j?.data?.user;
            if (u?.id && !profile.id) profile = { id: u.id, full_name: u.full_name, biography: u.biography, followers: u.edge_followed_by?.count, posts: u.edge_owner_to_timeline_media?.count, is_private: u.is_private };
            add(u?.edge_owner_to_timeline_media?.edges);
            add(j?.data?.xdt_api__v1__feed__user_timeline_graphql_connection?.edges);
            add(j?.items);
          } catch { /* ignore */ }
        });
        try { await page.goto(`https://www.instagram.com/${user}/`, { waitUntil: "domcontentloaded", timeout: 25000 }); } catch { /* ignore */ }
        let still = 0;
        for (let round = 0; round < 40 && posts.length < max && still < 6; round++) {
          const before = posts.length;
          try { await page.evaluate(() => window.scrollBy(0, 2600)); } catch { /* ignore */ }
          await new Promise((res) => setTimeout(res, 1400));
          still = posts.length === before ? still + 1 : 0;
        }
        try { log.push("browser url=" + page.url().slice(0, 60)); } catch { /* ignore */ }
        if (posts.length) source = source === "public" ? "public+browser" : "browser";
      } catch (e) { log.push("browser " + String(e).slice(0, 80)); }
      finally { try { if (browser) await browser.close(); } catch { /* ignore */ } }
    }
  }
  posts.sort((a, b) => b.ts - a.ts);
  return json({
    user, profile, source, count: posts.length, log,
    posts: posts.slice(0, max).map((p) => ({
      ts: p.ts, date: p.ts ? new Date(p.ts * 1000).toISOString() : null, shortcode: p.shortcode,
      url: `https://www.instagram.com/p/${p.shortcode}/`, video: p.isVideo, n: p.urls.length, caption: p.caption, img: p.thumbs[0] || p.urls[0] || "",
    })),
  });
}

async function igRun(env: Env, url: URL): Promise<Response> {
  let want = "";
  try { want = ((await env.DB.prepare("SELECT v FROM ig_config WHERE k='run_key'").first()) as { v?: string } | null)?.v || ""; } catch { /* */ }
  if (!want || url.searchParams.get("key") !== want) return new Response("forbidden", { status: 403 });
  const only = url.searchParams.get("slug");
  const targets = only ? IG_TARGETS.filter((t) => t.slug === only) : IG_TARGETS;
  const res = await igRunTargets(env, targets);
  return new Response(JSON.stringify(res, null, 2), { headers: { "content-type": "application/json", "Cache-Control": "no-store" } });
}

// Диспетч забора Telegram-сторис (@iskcone → archive.org) через GitHub Actions
// tg-stories.yml. Telethon-сессию нельзя крутить внутри воркера, поэтому надёжный
// крон Cloudflare лишь ЗАПУСКАЕТ воркфлоу — это снимает зависимость от флаки-крона
// GitHub (который массово пропускал слоты на :00, и свежие сторис висели часами).
// Идемпотентно: concurrency-группа воркфлоу сериализует прогоны, забор пропускает
// уже залитое. GH_TOKEN/GH_REPO — те же секреты, что у /api/stories-sync.
/* ЗКН-Пл027 · БЕССМЕРТНАЯ ЦЕПОЧКА ЗАЛИВКИ.
 * Самоцепочка goswami-ingest смертна ровно одним способом — ОТМЕНОЙ: у GitHub
 * `always()` на cancelled не выполняется, отменил ран — и хвост в 4000 записей
 * молча стоит (так и стоял: отмена 19.07 13:17 → десять дней тишины при живом
 * плане). Крон Cloudflare — единственный надёжный планировщик (см.
 * dispatchStories) — раз в 30 минут смотрит: конвейер объявлен живым
 * (pipeline_state='running'), а ранов нет ни в очереди, ни в работе — значит
 * цепь порвана, дёргаем заново. «Готово» объявляет САМ воркфлоу (LEFT=0 →
 * state='done'), и сторож замолкает; ручной запуск воркфлоу снова ставит
 * 'running' — взводит сторожа без рук в D1. GitHub не ответил — не дёргаем
 * вслепую: лучше пропустить тик, чем плодить раны по слепоте. */
async function goswamiWatchdog(env: Env): Promise<void> {
  if (!env.GH_TOKEN) return;
  const st = await env.DB.prepare(`SELECT state FROM pipeline_state WHERE name='goswami-ingest'`)
    .first<{ state: string }>().catch(() => null);
  if (st?.state !== "running") return;
  const repo = env.GH_REPO || "billionsx/iskcon";
  const gh = {
    Authorization: `Bearer ${env.GH_TOKEN}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": `${SITE_HOST}-goswami-watchdog`,
  };
  const runs = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/goswami-ingest.yml/runs?per_page=5`, { headers: gh })
    .then((r) => r.json() as Promise<{ workflow_runs?: { status: string }[] }>).catch(() => null);
  if (!runs?.workflow_runs) return;
  if (runs.workflow_runs.some((r) => r.status === "queued" || r.status === "in_progress" || r.status === "waiting")) return;
  await fetch(`https://api.github.com/repos/${repo}/actions/workflows/goswami-ingest.yml/dispatches`, {
    method: "POST",
    headers: { ...gh, "content-type": "application/json" },
    body: JSON.stringify({ ref: "main", inputs: { note: "watchdog" } }),
  });
}

async function dispatchStories(env: Env): Promise<void> {
  if (!env.GH_TOKEN) return;
  const repo = env.GH_REPO || "billionsx/iskcon";
  const tag = "cron-" + Date.now().toString(36);
  await fetch(`https://api.github.com/repos/${repo}/actions/workflows/tg-stories.yml/dispatches`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.GH_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": `${SITE_HOST}-stories-cron`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ ref: "main", inputs: { run_tag: tag, channel: "", identifier: "" } }),
  });
}

let graph: Index | undefined;
/** Ответ /api/find…: файлы указателя лежат в сборке. Сборка на неизвестный адрес отвечает страницей приложения, поэтому html здесь значит «такого файла нет». */
async function findResponse(url: URL, env: Env): Promise<Response> {
  graph ??= new Index(async (f) => { const r = await env.ASSETS.fetch(new Request(`${url.origin}/find/${f}`)); return r.ok && !(r.headers.get("content-type") ?? "").includes("text/html") ? r.arrayBuffer() : null; });
  const book = url.pathname === "/api/find/books", get = async (key: string) => { const o = await env.MEDIA?.get(key); return o ? o.json() : null; }, at = (k: string) => url.searchParams.get(k) ?? "";
  const got = book ? await findBooks(get, at("q"), at("l") === "ru" ? "ru" : "en", at("work"), Math.min(600, +at("skip") || 0)) : await findApi(url, graph), res = json(got ?? { error: "not found" }, got ? 200 : 404);
  res.headers.set("Cache-Control", got ? "public, max-age=300" : "no-store"); return res;
}

export default {
  // Крон (см. [triggers] в wrangler.toml): ОДИН триггер "*/30 * * * *" — каждые 30 мин.
  // Каждый тик: ЗАПУСК забора сторис (дёшево, надёжно). Тяжёлый IG-даршан храмов
  // (Browser Rendering) — только в три суточных слота ≈04/09/14 UTC, по времени тика.
  // Один cron-триггер вместо четырёх: укладываемся в лимит триггеров воркера.
  async scheduled(event: { cron?: string; scheduledTime?: number }, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<void> {
    // Сторис — на каждом тике (каждые 30 мин, надёжный планировщик Cloudflare).
    ctx.waitUntil(dispatchStories(env).catch(() => undefined));
    // ЗКН-Пл027: сторож самоцепочки заливки — порванную цепь дёргает заново.
    ctx.waitUntil(goswamiWatchdog(env).catch(() => undefined));
    // Уведомления преданных (Ц3) — каждый тик: генерация по локальному времени
    // подписок + пустой web-push. Дедуп внутри (UNIQUE user/cat/day). Изолировано.
    ctx.waitUntil(runNotifications(env).catch(() => undefined));
    // Даршан храмов — только в суточные слоты (тик :00 часов 4/9/14 UTC; дорогой headless-Chrome).
    const now = new Date(typeof (event && event.scheduledTime) === "number" ? (event.scheduledTime as number) : Date.now());
    const h = now.getUTCHours();
    if (now.getUTCMinutes() < 30 && (h === 4 || h === 9 || h === 14)) {
      ctx.waitUntil(igIngestAll(env).then(() => undefined).catch(() => undefined));
    }
  },
  /* 26.12.2026: необработанная ошибка в /api/* уходила человеку страницей Cloudflare «Worker threw exception»,
   * а причину было не узнать — так поиск простоял сломанным. Теперь у /api/* на ошибку есть ответ в JSON
   * с текстом причины, а кратковременный сбой базы повторяется один раз. */
  async fetch(request: Request, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const isApi = new URL(request.url).pathname.startsWith("/api/");
    if (!isApi) return robots(request, await this.handle(request, env, ctx));   // кто открыт поисковику: src/seo/policy.ts
    const again = request.method === "GET" ? request.clone() : null;
    try {
      return await this.handle(request, env, ctx);
    } catch (e1) {
      if (again) {
        try { return await this.handle(again, env, ctx); } catch (e2) {
          return new Response(JSON.stringify({ error: { code: "internal", message: String((e2 as Error)?.message ?? e2).slice(0, 400) } }),
            { status: 500, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
        }
      }
      return new Response(JSON.stringify({ error: { code: "internal", message: String((e1 as Error)?.message ?? e1).slice(0, 400) } }),
        { status: 500, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
    }
  },

  async handle(request: Request, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const reqStart = Date.now();   // замер обработки воркера (Server-Timing app) — диагностика TTFB
    const url = new URL(request.url);

    // ── Проверка домена Apple (Sign in with Apple) ──────────────────────────
    // Apple тянет https://<домен>/.well-known/apple-developer-domain-association.txt
    // и НЕ ходит по редиректам: 301 = «Verification failed for domain». Поэтому
    // файл отдаётся ДО канонизации www→apex и на обоих хостах. Ассет-сервер здесь
    // не годится: not_found_handling=single-page-application вернул бы index.html,
    // и Apple увидела бы HTML вместо токена. Содержимое лежит в app_config
    // (ключ apple_domain_association) — меняется без деплоя, как и ключи OAuth.
    if (url.pathname === "/.well-known/apple-developer-domain-association.txt") {
      const row = await env.DB.prepare(`SELECT value FROM app_config WHERE key = 'apple_domain_association' LIMIT 1`)
        .first<{ value: string }>().catch(() => null);
      if (!row?.value) return new Response("not configured", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      return new Response(row.value, {
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
      });
    }

    // ── ГЛАЗА АГЕНТА: /__shot ────────────────────────────────────────────────
    // Снимок и геометрия собственной страницы через привязку BROWSER (та же,
    // что рендерит PDF). Отдельного права у API-токена не требуется: биндинг
    // работает на уровне аккаунта. Ключ доступа лежит в app_config (shot_token)
    // — как apple_domain_association выше, поэтому его нет ни в репозитории,
    // ни в переменных. Снимать разрешено ТОЛЬКО свои пути (path начинается с /),
    // иначе endpoint стал бы бесплатным рендерером для чужих сайтов.
    if (url.pathname === "/__shot") {
      const keyRow = await env.DB.prepare(`SELECT value FROM app_config WHERE key = 'shot_token' LIMIT 1`)
        .first<{ value: string }>().catch(() => null);
      const given = request.headers.get("x-shot-key") || "";
      if (!keyRow?.value || given !== keyRow.value) return new Response("nope", { status: 403 });

      const path = url.searchParams.get("path") || "/";
      if (!path.startsWith("/")) return new Response("only own paths", { status: 400 });
      const w = Math.min(2000, Number(url.searchParams.get("w") || 393));
      const h = Math.min(4000, Number(url.searchParams.get("h") || 852));
      const dpr = Math.min(4, Number(url.searchParams.get("dpr") || 3));
      const wait = Math.min(15000, Number(url.searchParams.get("wait") || 3000));
      const fmt = url.searchParams.get("fmt") || "png";
      const sels = (url.searchParams.get("sel") || "").split("|").map((s) => s.trim()).filter(Boolean);

      let browser: Awaited<ReturnType<typeof puppeteer.launch>> | null = null;
      try {
        browser = await puppeteer.launch(env.BROWSER);
        const page = await browser.newPage();
        await page.setViewport({ width: w, height: h, deviceScaleFactor: dpr });
        await page.setExtraHTTPHeaders({ "x-shot-key": given });
        /* Телеметрия причин: консоль страницы, её ошибки и статус goto — без
           них пустой кадр неотличим от гонки (диагноз 30.07: book=белый). */
        const logs: string[] = []; const errs: string[] = [];
        page.on("console", (m) => { if (logs.length < 12) logs.push(m.type() + ": " + m.text().slice(0, 160)); });
        page.on("pageerror", (e) => { if (errs.length < 6) errs.push(String(e).slice(0, 200)); });
        const resp = await page.goto(`${url.origin}${path}`, { waitUntil: "networkidle0", timeout: 45000 });
        const gotoStatus = resp ? resp.status() : 0;
        await new Promise((r) => setTimeout(r, wait));
        // Диагностика: куда мы реально попали (защита зоны умеет подменять
        // страницу молча) и ожил ли SPA.
        const meta = await page.evaluate(() => ({
          href: location.href, title: document.title,
          bodyLen: (document.body?.innerText || "").length,
          head: (document.body?.innerText || "").slice(0, 200),
          amx: !!document.querySelector(".amx"),
          scripts: document.querySelectorAll("script").length,
        }));
        Object.assign(meta, { gotoStatus, logs, errs });
        if (fmt === "meta") {
          return new Response(JSON.stringify(meta, null, 1), {
            headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
          });
        }
        if (fmt === "geom") {
          const geom = await page.evaluate((list: string[]) => {
            const out: Record<string, Array<Record<string, number | string>>> = {};
            for (const s of list) {
              const nodes = Array.from(document.querySelectorAll(s)).slice(0, 12);
              if (!nodes.length) continue;
              out[s] = nodes.map((n) => {
                const r = (n as HTMLElement).getBoundingClientRect();
                const cs = getComputedStyle(n as HTMLElement);
                return {
                  left: +r.left.toFixed(2), top: +r.top.toFixed(2),
                  width: +r.width.toFixed(2), height: +r.height.toFixed(2),
                  fontSize: cs.fontSize, lineHeight: cs.lineHeight,
                  letterSpacing: cs.letterSpacing, fontWeight: cs.fontWeight,
                  color: cs.color, text: ((n as HTMLElement).innerText || "").slice(0, 40),
                };
              });
            }
            return out;
          }, sels);
          return new Response(JSON.stringify({ __meta: meta, ...geom }, null, 1), {
            headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
          });
        }
        const png = await page.screenshot({ type: "png" });
        if (fmt === "both") {
          // Один запуск браузера на кадр И геометрию: у Browser Rendering лимит
          // на НОВЫЕ экземпляры в минуту, два запроса подряд ловили 429.
          const geom = await page.evaluate((list: string[]) => {
            const out: Record<string, Array<Record<string, number | string>>> = {};
            for (const s of list) {
              const nodes = Array.from(document.querySelectorAll(s)).slice(0, 12);
              if (!nodes.length) continue;
              out[s] = nodes.map((n) => {
                const r = (n as HTMLElement).getBoundingClientRect();
                const cs = getComputedStyle(n as HTMLElement);
                return {
                  left: +r.left.toFixed(2), top: +r.top.toFixed(2),
                  width: +r.width.toFixed(2), height: +r.height.toFixed(2),
                  fontSize: cs.fontSize, lineHeight: cs.lineHeight,
                  letterSpacing: cs.letterSpacing, fontWeight: cs.fontWeight,
                  color: cs.color, text: ((n as HTMLElement).innerText || "").slice(0, 40),
                };
              });
            }
            return out;
          }, sels);
          // Разворачивать двухмегабайтный массив в аргументы нельзя — стек
          // переполняется («Maximum call stack size exceeded»). Кусками по 8 КБ.
          const bytes = new Uint8Array(png as ArrayBuffer);
          let bin = "";
          for (let i = 0; i < bytes.length; i += 8192) {
            bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 8192)));
          }
          const b64 = btoa(bin);
          return new Response(JSON.stringify({ __meta: meta, geom, png: b64 }), {
            headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
          });
        }
        return new Response(png as ArrayBuffer, {
          headers: { "Content-Type": "image/png", "Cache-Control": "no-store" },
        });
      } catch (e) {
        return new Response(`shot error: ${(e as Error)?.message || e}`, { status: 500 });
      } finally {
        try { await browser?.close(); } catch { /* сессия и так закроется */ }
      }
    }

    // ── Каноничный адрес (ЗКН-Н087) ──────────────────────────────────────────
    // Приложение живёт РОВНО на одном хосте — SITE_HOST из реестра. Любой другой
    // хост, на котором воркер вдруг исполнился, уводится на канонический 301-м,
    // сохраняя путь и query. Правило СПИСОЧНОЕ было хрупким: снимаешь домен с
    // проекта, а `custom_domain` в Cloudflare остаётся привязанным — и снятый
    // хост начинает отдавать ВТОРУЮ живую копию приложения вместо редиректа.
    // Теперь по умолчанию редиректится всё, что не канон. Исключение одно:
    // служебный workers.dev, на котором деплой мгновенно проверяет свежесть
    // бандла (шаг 16) — 301 сорвал бы проверку.
    // СЪЁМКА. Безголовый браузер ходит по workers.dev: зона brajs.com отвечает
    // датацентровым IP «1010» и вместо приложения отдаёт страницу блокировки —
    // именно её мы и сняли первым кадром. Все запросы съёмки (документ, скрипты,
    // стили) несут x-shot-key; при валидном ключе канонизацию пропускаем, иначе
    // страница уехала бы 301-м обратно на защищённый домен.
    const shotHdr = request.headers.get("x-shot-key");
    let shotOk = false;
    if (shotHdr) {
      const kr = await env.DB.prepare(`SELECT value FROM app_config WHERE key = 'shot_token' LIMIT 1`)
        .first<{ value: string }>().catch(() => null);
      shotOk = !!kr?.value && kr.value === shotHdr;
    }
    if (!shotOk && ((url.hostname !== SITE_HOST && !isServiceHost(url.hostname)) || url.protocol === "http:")) {
      url.hostname = SITE_HOST;
      url.protocol = "https:";
      url.port = "";
      return Response.redirect(url.toString(), 301);
    }

    // ── IG-даршан: отдать кадр из D1 (воркер перекладывает инстаграм-посты по крону) ──
    const igImgM = url.pathname.match(/^\/api\/darshan\/igimg\/([a-z0-9_-]+)\/(\d{4}-\d{2}-\d{2})\/(\d+)$/i);
    if (igImgM) return serveIgImg(env, igImgM[1], igImgM[2], Number(igImgM[3]));
    if (url.pathname === "/api/ig/run") return igRun(env, url);
    if (url.pathname === "/api/ig/profile") return igProfileDump(env, request, url);

    // ── Библиотека Шрилы Прабхупады: тексты и обложки; собранные страницы источника наружу не отдаются ──
    const libKey = libraryKey(url.pathname);
    if (libKey !== undefined) return libKey ? serveMediaCached(request, env, ctx, libKey) : new Response("not found", { status: 404, headers: { "Cache-Control": "no-store" } });

    if (url.pathname === "/media/" + editionKey) {
      const file = await serveMedia(request, env, editionKey);
      if (file.ok) {
        file.headers.set("Content-Type", "application/pdf");
        file.headers.set("Content-Disposition", 'inline; filename="S-class.pdf"');
        file.headers.set("X-Content-Type-Options", "nosniff");
        file.headers.set("Cache-Control", "no-cache");
      }
      return file;
    }
    // ── Своё хранилище: /media/<папка>/<файл> → R2 ──
    const mediaM = url.pathname.match(/^\/media\/([a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*\.(?:mp4|webm|mov|m4v|mp3|m4a|ogg|oga|aac|wav|flac|jpe?g|png|webp|avif|gif))$/i);
    if (mediaM) {
      /* 26.12.2026: адрес /media/* целиком ушёл в хранилище R2, а в сборке под тем же адресом лежат свои
       * снимки (public/media: храмы, фестивали, прасад, Шрила Прабхупада). Их в R2 нет — раздел «ИСККОН»
       * показывал 28 пустых рамок. Сначала хранилище, а чего в нём нет — из сборки. */
      const fromStore = await serveMediaCached(request, env, ctx, mediaM[1]);
      if (fromStore.status !== 404) return fromStore;
      const built = await env.ASSETS.fetch(request);
      const ct = built.headers.get("content-type") || "";
      /* 28.12.2026: при повторном визите браузер спрашивает «не изменилось ли», и сборка отвечает 304. Это не
       * «ok», и вместо снимка уходило 404: на втором заходе пропадали карты планеты и форма в сцене святого имени. */
      if (built.status === 304) return built;
      if (!built.ok || ct.startsWith("text/html")) {
        /* Лёгкой копии снимка первого экрана (t2560/<ключ>.webp, делает tools/dhama/media_fast.py) в хранилище ещё нет: отдаём исходник, а не пустую рамку.
         * Ответ живёт пять минут: копия появится — браузеры возьмут её. */
        const light = /^t2560\/(.+)\.webp$/i.exec(mediaM[1]);
        if (light && request.method === "GET" && !request.headers.get("range")) for (const ext of ["jpg", "jpeg", "png"]) {
          const src = await serveMedia(request, env, `${light[1]}.${ext}`); if (src.status !== 200) continue;
          const sh = new Headers(src.headers); sh.set("Cache-Control", "public, max-age=300"); return new Response(src.body, { status: 200, headers: sh });
        }
        return fromStore;
      }
      const h = new Headers(built.headers); h.set("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800"); return new Response(built.body, { status: built.status, headers: h });
    }

    // ── Audio proxy: /audio/<ia-identifier>/<file>.mp3 → streamed from Internet Archive ──
    const audioM = url.pathname.match(/^\/audio\/([a-z0-9][a-z0-9._-]*)\/(.+\.(?:mp3|m4a|mp4|aac|ogg|oga|wav|flac))$/i);
    if (audioM) {
      return serveAudio(request, audioM[1], audioM[2]);
    }

    // ── Video proxy: /video/<ia-identifier>/<file>.mp4 → streamed from Internet Archive ──
    // Близнец /audio, но с video/* Content-Type — чтобы <video> в ленте проигрывал файл.
    const videoM = url.pathname.match(/^\/video\/([a-z0-9][a-z0-9._-]*)\/(.+\.(?:mp4|webm|mov|m4v|ogv))$/i);
    if (videoM) {
      return serveVideo(request, videoM[1], videoM[2]);
    }

    // ── Library API (served from D1; structure + deep-links only) ──
    // GET /api/books/catalog → весь каталог библиотеки из D1. Источник истины —
    // таблица book_catalog; связь книга↔автор идёт через author_entity_id (FK на entities).
    // GET /api/personalities[/<id>] → карточки личностей для приложения: те же данные, из которых собраны страницы (src/dhama/persons).
    if (url.pathname === "/api/personalities" || url.pathname.startsWith("/api/personalities/")) {
      const id = url.pathname.slice("/api/personalities/".length), live = HEADS.filter((h) => h.status === "live");
      const cors = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300", "X-Robots-Tag": NOINDEX };
      if (!id) return new Response(JSON.stringify({ items: live }), { headers: cors });
      if (!live.some((h) => h.id === id)) return new Response(JSON.stringify({ error: { code: "not_found" } }), { status: 404, headers: { ...cors, "Cache-Control": "no-store" } });
      const data = await env.ASSETS.fetch(new Request(`${url.origin}/persona/${id}/data.json`));
      return new Response(data.body, { status: data.status, headers: cors });
    }
    if (url.pathname === "/api/books/catalog") {
      const { results } = await env.DB.prepare(
        `SELECT id, title, iast, note,
                author_name AS authorName, author_entity_id AS authorId,
                lineage, readable, audio, also
         FROM book_catalog ORDER BY sort`
      ).all<{ id: string; title: string; iast: string | null; note: string | null; authorName: string | null; authorId: string | null; lineage: string; readable: number; audio: number; also: string | null }>();
      const books = (results || []).map((r) => ({
        id: r.id, title: r.title,
        iast: r.iast ?? undefined, note: r.note ?? undefined,
        authorName: r.authorName ?? undefined, authorId: r.authorId ?? undefined,
        lineage: r.lineage, readable: !!r.readable, audio: !!r.audio,
        also: r.also ?? undefined,
      }));
      return json(books);
    }

    // GET /api/kirtans → реестр киртанов из D1: исполнители (+ entity_id личности) и
    // альбомы (artist → slug исполнителя). Форма совпадает с KIRTAN_ARTISTS/KIRTAN_ALBUMS.
    if (url.pathname === "/api/kirtans") {
      const [aRes, bRes] = await Promise.all([
        env.DB.prepare(
          `SELECT slug, name, full, role, era, origin, bio, mono, accent, entity_id
           FROM kirtan_artists ORDER BY sort`
        ).all<{ slug: string; name: string; full: string | null; role: string | null; era: string | null; origin: string | null; bio: string | null; mono: string | null; accent: number; entity_id: string | null }>(),
        env.DB.prepare(
          `SELECT id, artist_slug, title, archive, year, type, moods, langs, composers, note
           FROM kirtan_albums ORDER BY sort`
        ).all<{ id: string; artist_slug: string; title: string; archive: string | null; year: string | null; type: string; moods: string | null; langs: string | null; composers: string | null; note: string | null }>(),
      ]);
      const parse = (s: string | null): unknown[] => { try { return s ? JSON.parse(s) : []; } catch { return []; } };
      const artists = (aRes.results || []).map((r) => ({
        slug: r.slug, name: r.name,
        full: r.full ?? undefined, role: r.role ?? "", era: r.era ?? undefined,
        origin: r.origin ?? undefined, bio: r.bio ?? "", mono: r.mono ?? "",
        accent: !!r.accent, entityId: r.entity_id ?? undefined,
      }));
      const albums = (bRes.results || []).map((r) => ({
        id: r.id, artist: r.artist_slug, title: r.title,
        archive: r.archive ?? undefined, year: r.year ?? undefined, type: r.type,
        moods: parse(r.moods), langs: parse(r.langs), composers: parse(r.composers),
        note: r.note ?? undefined,
      }));
      // ДОРОЖКИ — записи, залитые из канала. Из них витрина строит СПИСОК КИРТАНОВ.
      // Он растёт по мере заливки: конвейер пишет строку на каждую залитую запись.
      // ПОРЯДОК ЗДЕСЬ И В МАНИФЕСТЕ `/api/kirtans/all/audio` — ОДИН И ТОТ ЖЕ
      // (artist_slug, file). Разойдутся — витрина пошлёт индекс, а заиграет не то.
      const tRes = await env.DB.prepare(
        `SELECT id, artist_slug, identifier, file, title, duration, msg_id FROM kirtan_tracks ORDER BY artist_slug, file`
      ).all<{ id: string; artist_slug: string; identifier: string; file: string; title: string; duration: number | null; msg_id: number | null }>();
      const nameOf = new Map(artists.map((x) => [x.slug, x.name] as const));
      const tracks = (tRes.results || []).map((r) => ({
        id: r.id, artist: r.artist_slug, identifier: r.identifier, file: r.file,
        title: kirtanTitle(r.title, nameOf.get(r.artist_slug)), duration: r.duration ?? 0, msgId: r.msg_id ?? 0,
      }));
      return json({ artists, albums, tracks });
    }

    // GET /api/dhamas → дхамы с вложенными кластерами и тиртхами из D1. Источник истины —
    // dhamas/dhama_clusters/tirthas; форма совпадает с DHAMAS (Dhama[] фронта).
    if (url.pathname === "/api/dhamas") {
      const [dRes, cRes, tRes, pRes] = await Promise.all([
        env.DB.prepare(`SELECT id, name, iast, tagline, deity, deity_entity_id, region, hero, accent, center_lat, center_lng, center_zoom, intro, facts FROM dhamas ORDER BY sort`).all<Record<string, unknown>>(),
        env.DB.prepare(`SELECT dhama_id, cluster_id, title, note FROM dhama_clusters ORDER BY dhama_id, sort`).all<Record<string, unknown>>(),
        env.DB.prepare(`SELECT id, dhama_id, cluster, name, iast, kind, lat, lng, blurb, about, lila, persons, maps, source, hero_image, gallery, sources_json FROM tirthas ORDER BY dhama_id, sort`).all<Record<string, unknown>>(),
        env.DB.prepare(`SELECT tirtha_id, name, entity_id FROM tirtha_persons WHERE entity_id IS NOT NULL AND ${open("tirtha_persons.entity_id")}`).all<Record<string, unknown>>(),
      ]);
      // Точный резолв связанных личностей: tirtha_id → { имя → entity_id }. Подмешаем в
      // persons, чтобы чип открывал героя по id мгновенно (без фаззи-поиска по имени).
      const entBy: Record<string, Record<string, string>> = {};
      for (const p of pRes.results || []) {
        ((entBy[p.tirtha_id as string] ||= {}))[p.name as string] = p.entity_id as string;
      }
      const pj = (s: unknown): unknown => { try { return s ? JSON.parse(s as string) : undefined; } catch { return undefined; } };
      const clustersBy: Record<string, unknown[]> = {};
      for (const c of cRes.results || []) {
        (clustersBy[c.dhama_id as string] ||= []).push({ id: c.cluster_id, title: c.title, note: c.note ?? undefined });
      }
      const tirthasBy: Record<string, unknown[]> = {};
      for (const t of tRes.results || []) {
        const rawPersons = (pj(t.persons) as { name: string; q: string }[] | undefined) ?? [];
        const emap = entBy[t.id as string];
        const persons = emap ? rawPersons.map((pp) => (emap[pp.name] ? { ...pp, entityId: emap[pp.name] } : pp)) : rawPersons;
        const gallery = pj(t.gallery) as string[] | undefined;
        const sources = pj(t.sources_json) as unknown[] | undefined;
        (tirthasBy[t.dhama_id as string] ||= []).push({
          id: t.id, dhama: t.dhama_id, cluster: t.cluster, name: t.name,
          iast: t.iast ?? undefined, kind: t.kind, lat: t.lat, lng: t.lng,
          blurb: t.blurb ?? "", about: t.about ?? "", lila: t.lila ?? undefined,
          persons, maps: t.maps ?? undefined, source: t.source ?? undefined,
          hero_image: (t.hero_image as string) || undefined,
          gallery: gallery && gallery.length ? gallery : undefined,
          sources: sources && sources.length ? sources : undefined,
        });
      }
      const dhamas = (dRes.results || []).map((d) => ({
        id: d.id, name: d.name, iast: d.iast ?? "", tagline: d.tagline ?? "",
        deity: d.deity ?? "", deityEntityId: d.deity_entity_id ?? undefined,
        region: d.region ?? "", hero: d.hero ?? undefined, accent: d.accent ?? "#888",
        center: { lat: d.center_lat, lng: d.center_lng, zoom: d.center_zoom },
        intro: pj(d.intro) ?? [], facts: pj(d.facts) ?? [],
        clusters: clustersBy[d.id as string] ?? [], tirthas: tirthasBy[d.id as string] ?? [],
      }));
      return json(dhamas);
    }

    // GET /api/recipes → рецепты прасада из D1 (форма = Recipe[] фронта; favoredBy из
    // favored_by JSON). Источник истины — таблица recipes (+ recipe_deities, deity FK).
    if (url.pathname === "/api/recipes") {
      const res = await env.DB.prepare(
        `SELECT slug, title, sanskrit, subtitle, category, diets, minutes, difficulty, servings, favored_by, region, ingredients, steps, note, pantry FROM recipes ORDER BY sort`
      ).all<Record<string, unknown>>();
      const pj = (s: unknown, fb: unknown): unknown => { try { return s ? JSON.parse(s as string) : fb; } catch { return fb; } };
      const recipes = (res.results || []).map((r) => ({
        slug: r.slug, title: r.title, sanskrit: r.sanskrit ?? undefined, subtitle: r.subtitle ?? "",
        category: r.category, diets: pj(r.diets, []), minutes: r.minutes, difficulty: r.difficulty,
        servings: r.servings ?? "", favoredBy: pj(r.favored_by, []), region: r.region ?? undefined,
        ingredients: pj(r.ingredients, []), steps: pj(r.steps, []), note: r.note ?? undefined,
        pantry: pj(r.pantry, []),
      }));
      return json(recipes);
    }

    // GET /api/shop → каталог магазина (группы с товарами) из D1. Форма = CatalogGroup[]
    // фронта; book_id отдаём как bookId (клиент восстановит обложку из BOOKS).
    if (url.pathname === "/api/shop") {
      const [gRes, pRes] = await Promise.all([
        env.DB.prepare(`SELECT key, title, note FROM shop_groups ORDER BY sort`).all<Record<string, unknown>>(),
        env.DB.prepare(`SELECT id, group_key, kind, title, subtitle, price, cover, weight_g, emblem, book_id FROM shop_products ORDER BY group_key, sort`).all<Record<string, unknown>>(),
      ]);
      const itemsBy: Record<string, unknown[]> = {};
      for (const p of pRes.results || []) {
        (itemsBy[p.group_key as string] ||= []).push({
          id: p.id, kind: p.kind, title: p.title, subtitle: p.subtitle ?? undefined,
          price: p.price, cover: p.cover ?? undefined, weightG: p.weight_g ?? undefined,
          emblem: p.emblem ? true : undefined, bookId: p.book_id ?? undefined,
        });
      }
      const groups = (gRes.results || []).map((g) => ({
        key: g.key, title: g.title, note: g.note ?? undefined, items: itemsBy[g.key as string] ?? [],
      }));
      return json(groups);
    }

    // GET /api/books/bg/chapters → 18 chapters with verse counts + source_url
    if (url.pathname === "/api/books/bg/chapters") {
      const { results } = await env.DB.prepare(
        `SELECT d.id, d.number,
                json_extract(d.title,'$.ru') AS title_ru,
                json_extract(d.title,'$.en') AS title_en,
                d.source_url,
                COUNT(v.id) AS verses
         FROM divisions d
         LEFT JOIN verses v ON v.division_id = d.id
         WHERE d.work_id = 'bg'
         GROUP BY d.id
         ORDER BY CAST(d.number AS INTEGER)`
      ).all();
      return json({ work: "bg", chapters: results });
    }

    // GET /api/books/:work/audio → ordered audio playlist, built live from IA
    if (url.pathname === "/api/books/bg/audio") {
      return audioManifest(env, url.origin);
    }
    if (url.pathname === "/api/books/cc/audio") {
      return ccAudioManifest(env, url.origin);
    }
    if (url.pathname === "/api/books/brs/audio") {
      return brsAudioManifest(env, url.origin);
    }
    if (url.pathname === "/api/books/spl/audio") {
      return splAudioManifest(env, url.origin);
    }
    // ШБ: озвучка стих за стихом; манифест по ОДНОЙ песни (?canto=N) — иначе очередь на 13 тыс. дорожек
    if (url.pathname === "/api/books/sb/audio") {
      return sbAudioManifest(env, url.origin, url.searchParams.get("canto"));
    }
    // Карта озвученного: {песнь: [главы]}. Читалка гейтит по ней кнопку «Слушать», чтобы на
    // неозвученной главе честно сказать «скоро», а не подсунуть чужую дорожку (ЗКН-Б007).
    if (url.pathname === "/api/books/sb/audio/available") {
      try {
        const r = await env.DB.prepare(
          `SELECT canto, chapter FROM sb_audio WHERE chapter > 0 GROUP BY canto, chapter ORDER BY canto, chapter`
        ).all<{ canto: number; chapter: number }>();
        const map: Record<string, number[]> = {};
        for (const x of r.results ?? []) (map[String(x.canto)] ||= []).push(x.chapter);
        return json({ cantos: map });
      } catch { return json({ cantos: {} }); }
    }
    // Любая другая работа со своей аудиокнигой → общий хэндлер (треки из iskcone-<work>,
    // заголовки из playlist.json). Спец-хэндлеры bg/cc/brs/spl обработаны выше; работы без
    // объекта на archive.org вернут пустой список (безвредно).
    const genAudioM = url.pathname.match(/^\/api\/books\/([a-z0-9-]+)\/audio$/);
    if (genAudioM) {
      return bookAudioGeneric(genAudioM[1], `iskcone-${genAudioM[1]}`, url.origin);
    }

    // GET /api/books/:work/meta → каноничные метаданные книги для заливки аудиокниги (tg-archive)
    const bookMetaM = url.pathname.match(/^\/api\/books\/([a-z0-9-]+)\/meta$/);
    if (bookMetaM) {
      return bookMetaResponse(env, bookMetaM[1]);
    }

    // ── КАТХА: реестр и очереди (вся катха · один цикл · найденное) ──
    /* ЛЕГАСИ (Ц12). Полный каталог С ДОРОЖКАМИ оставлен для СТАРЫХ сборок в
     * открытых вкладках: убери его в том же деплое, где витрина переехала на
     * /catalog, — и у них Катха молча опустеет до жёсткого обновления. Свежая
     * сборка сюда не ходит. Снять после того, как отлежится хотя бы неделя. */
    if (url.pathname === "/api/katha") {
      return edgeCached(request, ctx, async () => {
      const [sRes, aRes, tRes] = await Promise.all([
        env.DB.prepare(
          `SELECT slug, name, full, role, era, origin, bio, mono, accent, entity_id
             FROM katha_speakers ORDER BY sort, name`
        ).all<{ slug: string; name: string; full: string | null; role: string | null; era: string | null; origin: string | null; bio: string | null; mono: string | null; accent: number; entity_id: string | null }>(),
        env.DB.prepare(
          `SELECT b.id, b.speaker_slug, b.title, b.archive, b.year, b.note,
                  (SELECT COUNT(*) FROM katha_tracks k WHERE k.album_id = b.id) AS n
             FROM katha_albums b ORDER BY b.sort, b.title`
        ).all<{ id: string; speaker_slug: string; title: string; archive: string | null; year: string | null; note: string | null; n: number }>(),
        env.DB.prepare(
          `SELECT t.id, t.speaker_slug, t.album_id, t.identifier, t.file, t.title, t.duration
             FROM katha_tracks t LEFT JOIN katha_albums b ON b.id = t.album_id
            ORDER BY COALESCE(b.sort, 9999), b.title, t.sort, t.file`
        ).all<{ id: string; speaker_slug: string; album_id: string; identifier: string; file: string; title: string; duration: number | null }>(),
      ]);
      const allSpeakers = (sRes.results || []).map((r) => ({
        slug: r.slug, name: r.name, full: r.full ?? undefined, role: r.role ?? "",
        era: r.era ?? undefined, origin: r.origin ?? undefined, bio: r.bio ?? "",
        mono: r.mono ?? "", accent: !!r.accent, entityId: r.entity_id ?? undefined,
      }));
      // Пустой цикл в витрине — обещание без звука. Показываем те, где что-то залито.
      const albums = (aRes.results || []).filter((r) => r.n > 0).map((r) => ({
        id: r.id, speaker: r.speaker_slug, title: r.title, archive: r.archive ?? undefined,
        year: r.year ?? undefined, note: r.note ?? undefined, n: r.n,
      }));
      // То же и о рассказчике. Имя заводится в реестре ЗАРАНЕЕ — карта заливки
      // создаёт его до того, как поедет первый файл, — и до конца заливки за
      // именем нет ни одной лекции. Пока не залито, в витрине его нет.
      const voiced = new Set(albums.map((a) => a.speaker));
      const speakers = allSpeakers.filter((s) => voiced.has(s.slug));
      const albById = new Map(albums.map((a) => [a.id, a]));
      const tracks = (tRes.results || []).map((r) => {
        /* ПОЛОВИНА ОТВЕТА БЫЛА ПОВТОРОМ ТОГО, ЧТО УЖЕ ЕСТЬ У ЦИКЛА (Ц12).
         *
         * Замер на 3151 записи: массив дорожек весил 0,96 МБ, из них
         *   id (218 КБ) — это буквально `identifier + "/" + file`, склейка
         *     двух соседних полей той же строки: 3151 из 3151 совпали;
         *   identifier (154 КБ) — идентификатор архива, он у ЦИКЛА, а не у
         *     части: 3135 из 3151 равны `album.archive`;
         *   speaker (92 КБ) — рассказчик тоже у цикла: 3146 из 3151 равны.
         * Итого 464 КБ из 960 телефон разбирал, чтобы получить то, что у него
         * уже лежало в списке циклов.
         *
         * Исключения настоящие и их надо было сохранить, а не «упростить»:
         * «Упадешамриту» читали ДВА рассказчика, у цикла два элемента архива —
         * 16 дорожек с чужим identifier и 5 с чужим голосом. Поэтому поле
         * пишется, только когда оно ОТЛИЧАЕТСЯ от значения цикла. Витрина
         * собирает исходный вид обратно (`katha.ts`), и ниже по коду ничего
         * не меняется. */
        const a = albById.get(r.album_id);
        const t: Record<string, unknown> = {
          album: r.album_id, file: r.file, title: r.title, duration: r.duration ?? 0,
        };
        if (!a || r.identifier !== a.archive) t.identifier = r.identifier;
        if (!a || r.speaker_slug !== a.speaker) t.speaker = r.speaker_slug;
        return t;
      });
      return json({ speakers, albums, tracks });
      });
    }
    /* ЛЁГКИЙ СПИСОК ЦИКЛОВ. `/api/katha` отдаёт 1,68 МБ и разбирается на телефоне
       заметным подвисом (Ц12 в UX_AUDIT). Плееру для очереди нужен не весь
       каталог, а перечень циклов: 326 строк по пять полей — около 30 КБ.
       Дорожки тянутся отдельно и только для выбранного цикла. */
    if (url.pathname === "/api/katha/albums") {
      return edgeCached(request, ctx, async () => {
      const res = await env.DB.prepare(
        `SELECT b.id, b.title, s.name AS speaker, COUNT(t.file) AS n,
                SUM(COALESCE(t.duration, 0)) AS secs
           FROM katha_albums b
           LEFT JOIN katha_tracks t ON t.album_id = b.id
           LEFT JOIN katha_speakers s ON s.slug = b.speaker_slug
          GROUP BY b.id
         HAVING n > 0
          ORDER BY COALESCE(b.sort, 9999), b.title`
      ).all<{ id: string; title: string; speaker: string | null; n: number; secs: number }>();
      return json({ albums: res.results || [] });
      });
    }

    /* ── Ц12 · КАТАЛОГ БЕЗ ДОРОЖЕК ──
     * Открытие Катхи разбирало массив всех дорожек (0,96 МБ на 3151; при
     * фонотеке 5000+ — снова за потолком UX_AUDIT §Ц12 даже после ужатия
     * провода). Витрине на входе нужны ГОЛОСА и ЦИКЛЫ СО СЧЁТЧИКАМИ — это
     * десятки килобайт; дорожки едут отдельно и только для открытого уровня
     * (/api/katha/tracks). «Есть что играть» теперь считается суммой `n` по
     * циклам, а не длиной массива дорожек. */
    /* В8 · ОБРАТНАЯ ПОЛКА «АУДИО» НА КАРТОЧКЕ ЛИЧНОСТИ.
       Связь голос↔личность была односторонней: из плеера на карточку вела
       (у киртанов с В5), а карточка о звуке молчала. 38 личностей имеют
       записи — Шрила Прабхупада 1 234 лекции и 132 киртана, Бхакти Вигьяна
       Госвами 5 293 записи — и человек, стоящий на их карточке, не узнавал
       об этом ничего. Здесь встречный конец: по entity_id считаем, что у
       личности есть, и отдаём короткую сводку. Считаем ТОЛЬКО по одному
       id — общий свод по всем личностям читает десять миллионов строк.
       Пустой ответ — честный: полка не рисуется, обещания нет. */
    /* Адрес намеренно `/api/voices?entity=`, а не `/api/entity/audio`:
       `/entity/` — это адрес СТРАНИЦЫ личности, переехавший в корень
       (ЗКН-Н025), и API не вправе занимать чужой префикс. Форма взята у
       соседа по смыслу — `/api/centers?entity=`. */
    if (url.pathname === "/api/voices") {
      const id = (url.searchParams.get("entity") || "").trim();
      if (!id) return json({ katha: [], kirtan: [] });
      return edgeCached(request, ctx, async () => {
        const [kaRes, kiRes] = await Promise.all([
          env.DB.prepare(
            `SELECT s.slug, s.name,
                    (SELECT COUNT(*) FROM katha_tracks t WHERE t.speaker_slug = s.slug) AS n
               FROM katha_speakers s WHERE s.entity_id = ?1 AND ${open("s.entity_id")}`
          ).bind(id).all<{ slug: string; name: string; n: number }>(),
          env.DB.prepare(
            `SELECT a.slug, a.name,
                    (SELECT COUNT(*) FROM kirtan_tracks k
                      WHERE k.artist_slug = a.slug AND k.broken = 0) AS n
               FROM kirtan_artists a WHERE a.entity_id = ?1 AND ${open("a.entity_id")}`
          ).bind(id).all<{ slug: string; name: string; n: number }>(),
        ]);
        const keep = (r: { n: number }) => r.n > 0;
        return json({
          katha: (kaRes.results || []).filter(keep),
          kirtan: (kiRes.results || []).filter(keep),
        });
      });
    }

    if (url.pathname === "/api/katha/catalog") {
      return edgeCached(request, ctx, async () => {
      const [sRes, aRes] = await Promise.all([
        env.DB.prepare(
          `SELECT slug, name, full, role, era, origin, bio, mono, accent, entity_id
             FROM katha_speakers ORDER BY sort, name`
        ).all<{ slug: string; name: string; full: string | null; role: string | null; era: string | null; origin: string | null; bio: string | null; mono: string | null; accent: number; entity_id: string | null }>(),
        env.DB.prepare(
          `SELECT b.id, b.speaker_slug, b.title, b.archive, b.year, b.note,
                  COUNT(t.id) AS n, SUM(COALESCE(t.duration, 0)) AS secs
             FROM katha_albums b LEFT JOIN katha_tracks t ON t.album_id = b.id
            GROUP BY b.id ORDER BY b.sort, b.title`
        ).all<{ id: string; speaker_slug: string; title: string; archive: string | null; year: string | null; note: string | null; n: number; secs: number | null }>(),
      ]);
      // Пустой цикл в витрине — обещание без звука; рассказчик без записей — тем более.
      const albums = (aRes.results || []).filter((r) => r.n > 0).map((r) => ({
        id: r.id, speaker: r.speaker_slug, title: r.title, archive: r.archive ?? undefined,
        year: r.year ?? undefined, note: r.note ?? undefined, n: r.n, secs: r.secs ?? 0,
      }));
      const voiced = new Set(albums.map((a) => a.speaker));
      const speakers = (sRes.results || []).map((r) => ({
        slug: r.slug, name: r.name, full: r.full ?? undefined, role: r.role ?? "",
        era: r.era ?? undefined, origin: r.origin ?? undefined, bio: r.bio ?? "",
        mono: r.mono ?? "", accent: !!r.accent, entityId: r.entity_id ?? undefined,
      })).filter((s) => voiced.has(s.slug));
      return json({ speakers, albums });
      });
    }

    /* Ц12 · ДОРОЖКИ ПО ЗАПРОСУ: один цикл, один голос или все — постранично.
     * Порядок ВЕЗДЕ канонический (KATHA_ORDER): позиция строки в ответе и есть
     * её индекс в одноимённой очереди плеера. */
    if (url.pathname === "/api/katha/tracks") {
      return edgeCached(request, ctx, async () => {
      const album = url.searchParams.get("album");
      const speaker = url.searchParams.get("speaker");
      if (album) return json({ tracks: kathaWire(await kathaWireRows(env, "WHERE t.album_id = ?1", [album])) });
      if (speaker) return json({ tracks: kathaWire(await kathaWireRows(env, "WHERE t.speaker_slug = ?1", [speaker])) });
      const after = Math.max(0, parseInt(url.searchParams.get("after") || "0", 10) || 0);
      const limit = Math.min(1000, Math.max(1, parseInt(url.searchParams.get("limit") || "500", 10) || 500));
      const [rows, tot] = await Promise.all([
        kathaWireRows(env, "", [], limit, after),
        env.DB.prepare(`SELECT COUNT(*) AS n FROM katha_tracks`).first<{ n: number }>(),
      ]);
      const total = tot?.n ?? 0;
      const next = after + rows.length < total ? after + rows.length : null;
      return json({ tracks: kathaWire(rows), total, next });
      });
    }

    /* Ц12 · ТОЧЕЧНЫЙ ПОИСК ЗАПИСИ по хвосту audio (?t=<identifier/file>, можно
     * несколько). Нужен «Отложенному» и переходу из закладки (ЗКН-Н077): раньше
     * ради одной записи грузилась ВСЯ катха. Возвращает и МЕСТА записи в трёх
     * очередях (gi/vi/ci) — их считает ROW_NUMBER по каноническому порядку,
     * витрине не из чего считать самой: полного списка у неё больше нет. */
    if (url.pathname === "/api/katha/track") {
      const tails = url.searchParams.getAll("t").map((t) => t.split("?")[0]).filter(Boolean).slice(0, 200);
      if (!tails.length) return noStore(json({ tracks: [] }));
      const res = await env.DB.prepare(
        `WITH win AS (
           SELECT t.id, t.album_id, t.file, t.title, t.duration, t.identifier, t.speaker_slug,
                  b.archive AS aarch, b.speaker_slug AS aspk,
                  ROW_NUMBER() OVER (ORDER BY ${KATHA_ORDER}) - 1 AS gi,
                  ROW_NUMBER() OVER (PARTITION BY t.speaker_slug ORDER BY ${KATHA_ORDER}) - 1 AS vi,
                  ROW_NUMBER() OVER (PARTITION BY t.album_id ORDER BY t.sort, t.file) - 1 AS ci
             FROM katha_tracks t LEFT JOIN katha_albums b ON b.id = t.album_id)
         SELECT * FROM win WHERE id IN (SELECT value FROM json_each(?1))`
      ).bind(JSON.stringify(tails)).all<KathaWireRow & { id: string; gi: number; vi: number; ci: number }>();
      const tracks = (res.results || []).map((r) => ({
        ...kathaWire([r])[0], gi: r.gi, vi: r.vi, ci: r.ci,
      }));
      return noStore(json({ tracks }));
    }

    /* Ц12 · СЧЁТ НАЙДЕННОГО для сторожа витрины (ЗКН-Н089: сторож судит по тем
     * же полям, что и отбор, — теперь буквально: тем же WHERE). no-store: поиск
     * динамика, залипший по URL счёт хуже отсутствия кэша. */
    if (url.pathname === "/api/katha/find/count") {
      const q = (url.searchParams.get("q") || "").trim();
      const parts = q ? await kathaFindParts(env, q) : null;
      if (!parts) return noStore(json({ n: 0 }));
      const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM katha_tracks t ${parts.where}`)
        .bind(...parts.binds).first<{ n: number }>();
      return noStore(json({ n: row?.n ?? 0 }));
    }

    /* Ц12·остаток: срез манифеста. Кэш края ключуется ПОЛНЫМ URL запроса —
     * каждая страница живёт отдельной записью, страницы не подменяют друг друга. */
    const mAfter = Math.max(0, parseInt(url.searchParams.get("after") || "0", 10) || 0);
    const mLimit = Math.max(0, Math.min(20000, parseInt(url.searchParams.get("limit") || "0", 10) || 0));
    /* ── Ц7 · ЛЕКЦИЯ ДНЯ ──
     * Одна на всех, детерминированно от НОМЕРА UTC-дня: (день % счёт) — место
     * в KATHA_ORDER среди дорожек Шрилы Прабхупады. Ноль состояния, ноль
     * кураторских рук, ноль выдумки: только настоящие записи, по кругу через
     * весь архив (1234 дня — весь архив без повторов). Кэш края 5 минут —
     * внутри дня формула стабильна, смена в полночь UTC доедет с тем же лагом.
     * Ссылка — путь ЗКН-Н077 (/katha?t=…): витрина сама прыгнет в очередь цикла. */
    /* ── Ц9 · БОЖЕСТВА ──
     * Карточки Божеств ИСККОН из D1 (истина одна — та же таблица, к которой
     * привязаны алтари центров через center_deities). Контент — канонические
     * prose-факты, наполнены Ц9; кэш края: меняется редко. */
    if (url.pathname === "/api/deities") {
      return edgeCached(request, ctx, async () => {
        const rows = await env.DB.prepare(
          `SELECT id, name_ru, about_ru, entity_id, pranama_slug FROM deities ORDER BY rowid`,
        ).all<{ id: string; name_ru: string | null; about_ru: string | null; entity_id: string | null; pranama_slug: string | null }>();
        return json({ deities: rows.results ?? [] });
      });
    }

    if (url.pathname === "/api/katha/lecture-of-day") {
      return edgeCached(request, ctx, async () => {
        const W = "WHERE t.speaker_slug='prabhupada'";
        const cnt = await kathaCount(env, W);
        if (!cnt) return json({});
        const off = Math.floor(Date.now() / 86400000) % cnt;
        const r = (await kathaTrackRows(env, W, [], 1, off))[0];
        if (!r) return json({});
        const tail = `${r.identifier}/${r.file}`;
        return json({
          title: r.title, albumId: r.album_id, albumTitle: r.album ?? "Катха",
          speaker: r.speaker ?? "Шрила Прабхупада", durationSec: r.duration || 0,
          href: `/katha?t=${encodeURIComponent(tail)}`,
        });
      });
    }

    if (url.pathname === "/api/katha/all/audio") {
      return edgeCached(request, ctx, () => kathaAllManifest(env, url.origin, mAfter, mLimit));
    }
    if (url.pathname === "/api/katha/album/audio") {
      return edgeCached(request, ctx, () => kathaAlbumManifest(env, url.origin, url.searchParams.get("id") || ""));
    }
    if (url.pathname === "/api/katha/speaker/audio") {
      return edgeCached(request, ctx, () => kathaSpeakerManifest(env, url.origin, url.searchParams.get("slug") || "", mAfter, mLimit));
    }
    if (url.pathname === "/api/katha/find/audio") {
      const q = url.searchParams.get("q") || "";
      if (!q.trim()) return json({ book: "q:", kind: "katha", total: 0, modes: { plain: { identifier: "", tracks: [] } } });
      return kathaFindManifest(env, url.origin, q, mAfter, mLimit);
    }

    // GET /api/kirtans/:albumId/audio → трек-лист альбома киртанов/бхаджанов (live из IA)
    if (url.pathname === "/api/kirtans/folder/audio") {
      const slug = url.searchParams.get("slug") || "";
      return kirtanFolderManifest(env, url.origin, slug);
    }
    if (url.pathname === "/api/kirtans/fav/audio") {
      return kirtanFavManifest(env, url.origin, url.searchParams.get("ids") || "");
    }
    if (url.pathname === "/api/kirtans/find/audio") {
      const q = url.searchParams.get("q") || "";
      if (!q.trim()) return json({ book: "q:", kind: "kirtan", modes: { plain: { identifier: "", tracks: [] } } });
      return kirtanFindManifest(env, url.origin, q);
    }
    const kirtanM = url.pathname.match(/^\/api\/kirtans\/([a-z0-9][a-z0-9._-]*)\/audio$/i);
    if (kirtanM) {
      return kirtanManifest(env, url.origin, kirtanM[1]);
    }

    // Центры (Ятра): публичный локатор/карточка + управление на той же
    // cookie-сессии (создание/правка/публикация). Матчим ДО кабинета: его guard
    // ловит весь префикс /api/me (включая /api/me/centers) и при отсутствии своего
    // маршрута вернул бы 404 раньше нас. centersApi отдаёт null на всё, кроме
    // /api/centers* и /api/me/centers — поэтому остальные /api/me/* и /api/auth/*
    // спокойно доходят до кабинета ниже. См. apps/web/src/centers/server.ts.
    const cenRes = await centersApi(request, env, url);
    if (cenRes) return cenRes;

    // ── Уведомления (Ц3): подписки/категории/pending + публичный VAPID-ключ.
    // ДО кабинета: accountApi ловит весь /api/me и 404-ил бы /api/me/push/*.
    // pushApi отдаёт null на всё, кроме /api/push* и /api/me/push*.
    const pushRes = await pushApi(request, env, url);
    if (pushRes) return pushRes;

    // ── Обеты (Ц6): личные (снимок) + совместные враты. ДО кабинета: /api/me/vows
    // иначе поймал бы accountApi. vowsApi отдаёт null на всё, кроме /api/me/vows* и /api/vows*.
    const vowsRes = await vowsApi(request, env, url);
    if (vowsRes) return vowsRes;

    // ── Личный кабинет: регистрация/вход/сессия (cookie) + закладки, прогресс
    // чтения, история прослушивания. Та же база D1, тот же origin. Матчим ДО
    // общего /api-прокси, иначе cookie-маршруты ушли бы на api.gaurangers.com.
    // ── Вход через внешние аккаунты (Apple/Google/Яндекс/VK): /api/auth/providers,
    // /api/auth/oauth/:p/start|callback. ДО кабинета — иначе accountApi ответил бы
    // 404 на неизвестные ему /api/auth/*-пути. Схему auth-таблиц гарантируем тут же.
    if (url.pathname.startsWith("/api/auth/")) await ensureAccountSchema(env).catch(() => undefined);
    const oaRes = await oauthApi(request, env, url);
    if (oaRes) return oaRes;

    const accRes = await accountApi(request, env, url);
    if (accRes) return accRes;

    // Главная: каталоги (центры/рестораны/документы из D1 с фолбэком на ассеты)
    // и лента Telegram с медиа — см. workerHome.ts
    const calRes = await calendarApi(request, url, env);
    if (calRes) return calRes;
    /* Связи и поиск по всему сайту (src/dhama/graph): указатель вышел вместе с сборкой, база не спрашивается; тексты книг читаются из хранилища. */
    if (request.method === "GET" && /^\/api\/find(\/|$)/.test(url.pathname)) return findResponse(url, env);
    const homeRes = await homeApi(request, env);
    if (homeRes) return homeRes;
    // Даршан дня — публичный read (сегодня живьём из храмовых каналов + архив из D1).
    const darRes = await darshanApi(request, env, url);
    if (darRes) return darRes;
    // «Стих дня» — системное чтение БГ→ШБ→ЧЧ (единица до первого пурпорта).
    const readRes = await readingApi(request, env, url);
    if (readRes) return readRes;

    // GET /api/books/bg/chapters/:n/verses → verse refs + source_url for a chapter
    const m = url.pathname.match(/^\/api\/books\/bg\/chapters\/(\d+)\/verses$/);
    if (m) {
      const divId = `bg.${m[1]}`;
      const { results } = await env.DB.prepare(
        `SELECT ref, source_url, devanagari, translit
         FROM verses WHERE work_id='bg' AND division_id=?1
         ORDER BY ordinal`
      ).bind(divId).all();
      return json({ work: "bg", chapter: Number(m[1]), verses: results });
    }

    // GET /api/books/:work/division/:divId/read → стихи главы со слоями по id раздела
    // (для ЧЧ/ШБ: номера глав повторяются между лилами/песнями, ключ — division_id)
    const divReadM = url.pathname.match(/^\/api\/books\/([a-z0-9]+)\/division\/([a-z0-9.]+)\/read$/i);
    if (divReadM) {
      const work = divReadM[1];
      const divId = divReadM[2];
      // ЗКН-Ф027 (инцидент 24.12.2026): глава читается по индексу главы. Унарный плюс у +v.work_id
      // запрещает D1 идти по idx_verse_work(work_id, ordinal) — иначе ради одной главы
      // просматривалась вся книга (замер: 11,6 тыс. строк на вызов, 6,2 млн за час).
      const vres = await env.DB.prepare(
        `SELECT v.id, v.ref, v.devanagari, v.translit, vt.translation, vt.purport
         FROM verses v
         LEFT JOIN verse_texts vt ON vt.verse_id = v.id AND vt.edition_id = ?1
         WHERE v.division_id = ?3 AND +v.work_id = ?2
         ORDER BY v.ordinal`
      ).bind(`${work}-ru`, work, divId).all<{ id: string; ref: string; devanagari: string | null; translit: string | null; translation: string | null; purport: string | null }>();
      const tres = await env.DB.prepare(
        `SELECT t.verse_id, t.term, t.gloss FROM verse_tokens t
         JOIN verses v ON v.id = t.verse_id
         WHERE v.division_id = ?1 ORDER BY t.verse_id, t.ordinal`
      ).bind(divId).all<{ verse_id: string; term: string; gloss: string | null }>();
      const byVerse: Record<string, { term: string; gloss: string | null }[]> = {};
      for (const t of tres.results ?? []) (byVerse[t.verse_id] ??= []).push({ term: t.term, gloss: cleanGloss(t.gloss) });
      const verses = (vres.results ?? []).map((v) => {
        const tail = String(v.ref).split(".").pop() ?? "";
        const label = /[-–]/.test(tail) ? `Тексты ${tail.replace(/[–—]/g, "-")}` : `Текст ${tail}`;
        return { ref: v.ref, label, devanagari: stripScriptLabel(v.devanagari), translit: v.translit ?? null, tokens: byVerse[v.id] ?? [], translation: fixSentenceSpacing(v.translation), purport: fixSentenceSpacing(v.purport) };
      });
      return json({ work, division: divId, verses });
    }

    // ── Bug reports → сохраняем в D1 + письмо на support@billionsx.com ──
    if (url.pathname === "/api/report") {
      return handleReport(request, env);
    }

    // ── Заказы магазина → сохраняем в D1 + письмо на support@billionsx.com ──
    if (url.pathname === "/api/order") {
      return handleOrder(request, env);
    }
    // Подтверждение оплаты (ручная сверка, ADMIN_TOKEN). До префиксного статус-роута.
    if (url.pathname === "/api/order/confirm") {
      return handleOrderConfirm(request, env, url);
    }
    // Статус заказа по номеру: GET /api/order/IOL-XXXXX
    if (url.pathname.startsWith("/api/order/")) {
      return handleOrderStatus(decodeURIComponent(url.pathname.slice("/api/order/".length)), env);
    }

    // ── Admin / CRM book-loader (writes to D1; protected by ADMIN_TOKEN) ──
    if (url.pathname.startsWith("/api/admin/")) {
      return handleAdmin(request, env, url);
    }

    // ── Entity registry (героев-граф) — read-only из D1 ──
    // GET /api/entities — обзор/поиск/фильтр: type, tattva, dataset, category,
    //   rel+relTo (id это from_id связи), rel+relFrom (id это to_id), ids, q, limit, offset
    if (url.pathname === "/api/entities") {
      const qp = url.searchParams;
      const where: string[] = [open("e.id")];
      const binds: unknown[] = [];
      const type = qp.get("type"); if (type) { where.push("e.type = ?"); binds.push(type); }
      const tattva = qp.get("tattva"); if (tattva) { where.push("e.tattva = ?"); binds.push(tattva); }
      const dataset = qp.get("dataset"); if (dataset) { where.push("e.dataset = ?"); binds.push(dataset); }
      const category = qp.get("category"); if (category) { where.push("EXISTS (SELECT 1 FROM entity_categories ec WHERE ec.entity_id=e.id AND ec.category=?)"); binds.push(category); }
      const rel = qp.get("rel");
      const relTo = qp.get("relTo"); if (rel && relTo) { where.push(`e.id IN (SELECT from_id FROM entity_relations WHERE relation=? AND to_id=? AND ${open("to_id")})`); binds.push(rel, relTo); }
      const relFrom = qp.get("relFrom"); if (rel && relFrom) { where.push(`e.id IN (SELECT to_id FROM entity_relations WHERE relation=? AND from_id=? AND ${open("from_id")})`); binds.push(rel, relFrom); }
      const idsRaw = qp.get("ids");
      if (idsRaw) { const arr = idsRaw.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 100); if (arr.length) { where.push(`e.id IN (${arr.map(() => "?").join(",")})`); binds.push(...arr); } }
      const q = (qp.get("q") || "").trim();
      if (q) {
        /* ЗКН-Ф023: здесь строился GLOB с классом [аА] на КАЖДУЮ букву — и БЕЗ
         * ограничителя, в отличие от `/api/search`. Копия разъехалась с оригиналом
         * (ЗКН-Д002), и на запросе длиннее 8 букв D1 отвечал «pattern too complex»,
         * воркер — 500, а человек видел «Ничего не найдено». Ищем нормализацией. */
        where.push(`e.id IN (SELECT id FROM search_index WHERE kind='name' AND instr(nv, ?) > 0)`);
        binds.push(normNeedle(q));
      }
      const limit = Math.min(Math.max(parseInt(qp.get("limit") || "60", 10) || 60, 1), 200);
      const offset = Math.max(parseInt(qp.get("offset") || "0", 10) || 0, 0);
      const sql = `
        SELECT e.id, e.type, e.tattva, e.dataset, e.note,
          (SELECT value FROM entity_names n WHERE n.entity_id=e.id AND n.lang='ru' AND n.kind='canonical' LIMIT 1) AS name_ru,
          (SELECT value FROM entity_names n WHERE n.entity_id=e.id AND n.lang='en' AND n.kind='canonical' LIMIT 1) AS name_en,
          (SELECT value FROM entity_names n WHERE n.entity_id=e.id AND n.lang='iast' AND n.kind='canonical' LIMIT 1) AS name_iast,
          (SELECT ci.hero_image FROM content_items ci
             WHERE ci.type='personality' AND ci.lang='ru' AND ci.hero_image IS NOT NULL AND ci.hero_image != ''
               AND (ci.slug = '/ru/' || e.id
                    OR ci.name = (SELECT value FROM entity_names n2 WHERE n2.entity_id=e.id AND n2.lang='ru' AND n2.kind='canonical' LIMIT 1))
             LIMIT 1) AS image
        FROM entities e
        ${where.length ? "WHERE " + where.join(" AND ") : ""}
        ORDER BY (name_ru IS NULL), name_ru
        LIMIT ${limit} OFFSET ${offset}`;
      const { results } = await env.DB.prepare(sql).bind(...binds).all();
      return json({ items: results ?? [] });
    }

    /* ЗКН-Н015: АЛИАСЫ СУЩНОСТЕЙ. Одна Личность — один id, но у неё могут быть
     * общеупотребимые синонимы-адреса. `gauranga` ≡ `chaitanya` (это одна Личность:
     * Гауранга Махапрабху = Шри Кришна Чайтанья Махапрабху, ЗКН-Сд002).
     * Без алиаса /gauranga отдавал 404 и белую страницу. */
    const ENTITY_ALIAS: Record<string, string> = {
      gauranga: "chaitanya",
      "gauranga-mahaprabhu": "chaitanya",
      mahaprabhu: "chaitanya",
    };

    // GET /api/entities/:id — полная карточка: имена, категории, профиль, связи (обе стороны)
    const entM = url.pathname.match(/^\/api\/entities\/([A-Za-z0-9][A-Za-z0-9-]*)$/);
    if (entM) {
      const raw = entM[1].toLowerCase();
      const id = ENTITY_ALIAS[raw] ?? raw;
      const entP = env.DB.prepare(
        `SELECT id, type, tattva, dataset, note, source_ref FROM entities WHERE id = ? AND ${open("entities.id")}`,
      ).bind(id).first<{ id: string; type: string; tattva: string | null; dataset: string | null; note: string | null; source_ref: string | null }>();
      // фото личности из перенесённого контента (там, где есть): по слагу или по каноническому русскому имени
      const IMG_ALIAS: Record<string, string> = { nrisimha: "narasimha", matsya: "matsia", "baladeva-vidyabhushana": "baladeva-vidiabhushana" };
      const cslug = IMG_ALIAS[id] ?? id;
      const imgP = env.DB.prepare(
        `SELECT hero_image FROM content_items
         WHERE type='personality' AND lang='ru' AND hero_image IS NOT NULL AND hero_image != ''
           AND (slug = ?1 OR name = (SELECT value FROM entity_names n WHERE n.entity_id = ?2 AND n.lang='ru' AND n.kind='canonical' LIMIT 1))
         ORDER BY (slug = ?1) DESC LIMIT 1`,
      ).bind(cslug, id).first<{ hero_image: string }>().catch(() => null);
      const namesP = env.DB.prepare(
        `SELECT lang, value, kind FROM entity_names WHERE entity_id = ?`,
      ).bind(id).all<{ lang: string; value: string; kind: string }>();
      const catsP = env.DB.prepare(
        `SELECT category FROM entity_categories WHERE entity_id = ?`,
      ).bind(id).all<{ category: string }>();
      const profP = env.DB.prepare(
        `SELECT summary, biography, contribution, level FROM entity_profiles WHERE entity_id = ?`,
      ).bind(id).first<{ summary: string | null; biography: string | null; contribution: string | null; level: string | null }>();
      const lfP = env.DB.prepare(
        `SELECT longform FROM entity_profiles WHERE entity_id = ?`,
      ).bind(id).first<{ longform: string | null }>().then((lf) => lf?.longform ?? null).catch(() => null);
      const outP = env.DB.prepare(
        `SELECT r.relation, r.to_id AS id, e.type,
           (SELECT value FROM entity_names n WHERE n.entity_id=r.to_id AND n.lang='ru' AND n.kind='canonical' LIMIT 1) AS name_ru,
           (SELECT value FROM entity_names n WHERE n.entity_id=r.to_id AND n.lang='iast' AND n.kind='canonical' LIMIT 1) AS name_iast
         FROM entity_relations r LEFT JOIN entities e ON e.id=r.to_id
         WHERE r.from_id = ? AND ${open("r.to_id")} ORDER BY r.relation`,
      ).bind(id).all<{ relation: string; id: string; type: string | null; name_ru: string | null; name_iast: string | null }>();
      const inP = env.DB.prepare(
        `SELECT r.relation, r.from_id AS id, e.type,
           (SELECT value FROM entity_names n WHERE n.entity_id=r.from_id AND n.lang='ru' AND n.kind='canonical' LIMIT 1) AS name_ru,
           (SELECT value FROM entity_names n WHERE n.entity_id=r.from_id AND n.lang='iast' AND n.kind='canonical' LIMIT 1) AS name_iast
         FROM entity_relations r LEFT JOIN entities e ON e.id=r.from_id
         WHERE r.to_id = ? AND ${open("r.from_id")} ORDER BY r.relation`,
      ).bind(id).all<{ relation: string; id: string; type: string | null; name_ru: string | null; name_iast: string | null }>();
      const linksP = env.DB.prepare(
        `SELECT kind, ref, title, subtitle FROM entity_links WHERE entity_id = ? ORDER BY kind, sort, ref`,
      ).bind(id).all<{ kind: string; ref: string; title: string | null; subtitle: string | null }>().then((r) => r.results ?? []).catch(() => []);
      /* 26.12.2026, аудит: девять запросов шли гуськом, и карточка открывалась до 1,8 с. Независимые идут вместе. */
      const [ent, imgRow, namesRes, catsRes, prof, longform, outRes, inRes, linksEarly] = await Promise.all([entP, imgP, namesP, catsP, profP, lfP, outP, inP, linksP]);
      if (!ent) return json({ error: "not_found" }, 404);
      const names = namesRes.results ?? [];
      const canon = (lang: string) => names.find((n) => n.lang === lang && n.kind === "canonical")?.value ?? null;
      const nameRu = canon("ru");
      // кросс-силос фасет-связи (блюда/киртаны/храмы/…). Таблица неразрушающая;
      // try/catch — чтобы гонка деплоя (воркер раньше загрузчика) не уронила выдачу.
      const linksRows: { kind: string; ref: string; title: string | null; subtitle: string | null }[] = linksEarly;
      // «Даршан дня»: по связям kind=darshan берём свежий даршан каждого храма из таблицы darshan.
      // Таблица может быть пуста (ингест в dry-run) или отсутствовать — try/catch, тогда [].
      let darshansArr: { temple_slug: string; temple_name: string; deities: string | null; image: string | null; date: string; url: string | null }[] = [];
      try {
        const slugs = [...new Set(linksRows.filter((l) => l.kind === "darshan").map((l) => l.ref))];
        for (const slug of slugs) {
          const d = await env.DB.prepare(
            `SELECT temple_slug, temple_name, deities, images_json, tg_message_id, src_channel, src_post_id, date
             FROM darshan WHERE temple_slug = ? ORDER BY date DESC, id DESC LIMIT 1`,
          ).bind(slug).first<{ temple_slug: string; temple_name: string; deities: string | null; images_json: string; tg_message_id: number | null; src_channel: string; src_post_id: string; date: string }>();
          if (!d) continue;
          let image: string | null = null;
          try { const arr = JSON.parse(d.images_json || "[]"); if (Array.isArray(arr) && arr.length) image = arr[0] as string; } catch { image = null; }
          const url = d.tg_message_id ? `https://t.me/iskcone/${d.tg_message_id}` : (d.src_channel && d.src_post_id ? `https://t.me/${d.src_channel}/${d.src_post_id}` : null);
          darshansArr.push({ temple_slug: d.temple_slug, temple_name: d.temple_name, deities: d.deities ?? null, image, date: d.date, url });
        }
      } catch { darshansArr = []; }
      return json({
        id: ent.id, type: ent.type, tattva: ent.tattva ?? null, dataset: ent.dataset ?? null,
        note: ent.note ?? null, source_ref: ent.source_ref ?? null,
        name_ru: nameRu, name_en: canon("en"), name_iast: canon("iast"),
        image: imgRow?.hero_image ?? null,
        aliases: names.filter((n) => n.kind !== "canonical").map((n) => n.value),
        categories: (catsRes.results ?? []).map((r) => r.category),
        profile: prof ? { summary: prof.summary ?? null, biography: prof.biography ?? null, contribution: prof.contribution ?? null, level: prof.level ?? null, longform: longform } : (longform ? { summary: null, biography: null, contribution: null, level: null, longform } : null),
        out: outRes.results ?? [],
        in: inRes.results ?? [],
        links: linksRows,
        darshans: darshansArr,
      });
    }

    // GET /api/geocode?q=<город> → ближайшее совпадение (Open-Meteo; серверный прокси, без CORS).
    // Питает «умный» подбор в календаре: если города нет в базе — берём его координаты и
    // предлагаем ближайшие города из базы (тот же восход → тот же вайшнавский календарь).
    if (url.pathname === "/api/geocode") {
      const name = (url.searchParams.get("q") || "").trim();
      if (name.length < 2) return json({ result: null });
      try {
        const r = await fetch(
          "https://geocoding-api.open-meteo.com/v1/search?count=1&format=json&language=ru&name=" + encodeURIComponent(name),
          { headers: { accept: "application/json" } },
        );
        if (r.ok) {
          const j = (await r.json()) as { results?: Array<{ name: string; latitude: number; longitude: number; timezone?: string; country?: string; admin1?: string }> };
          const h = j.results?.[0];
          if (h) {
            const out = json({ result: { name: h.name, lat: h.latitude, lng: h.longitude, tz: h.timezone ?? null, country: h.country ?? null, admin1: h.admin1 ?? null } });
            out.headers.set("Cache-Control", "public, max-age=86400");
            return out;
          }
        }
      } catch { /* сеть */ }
      return json({ result: null });
    }

    // ── Сквозной поиск по всему приложению ──────────────────────────────────
    // Личности, стихи, главы/части, молитвы и киртаны, страницы, центры. Книги
    // ищутся на клиенте (каталог LIBRARY с алиасами/фаззи). Стихи — через FTS5
    // (verse_fts: транслитерация+увача+перевод+комментарий), остальное — GLOB по
    // компактным таблицам. Каждая группа лимитирована; запросы — последовательно.
    if (url.pathname === "/api/search") {
      const q = (url.searchParams.get("q") || "").trim();
      const empty = { q, exact: null, personalities: [], places: [], scriptures: [], tirthas: [], verses: [], chapters: [], prayers: [], pages: [], centers: [] };
      if (q.length < 2) return noStore(json(empty));
      /* ЗКН-Ф023: игла одна на все запросы — нормализованный вид. Ранги считаются
       * не тремя разными шаблонами, а положением иглы: точно = / начало = 1 / внутри > 0. */
      const needle = normNeedle(q);
      const needle0 = needle;
      const m = ftsMatch(q);

      // стих/глава → URL: id без префикса работы, точки → слэши (bg.4.9 → /book/bg/4/9).
      // 26.12.2026: стояла НИЖЕ первого использования — запрос-ссылка («БГ 2.13», «ШБ 1.1.1») падал с 500.
      const tail = (id: string, work: string) =>
        (id.startsWith(work + ".") ? id.slice(work.length + 1) : id).replace(/\./g, "/");
      // 0) Прямая ссылка («БГ 2.13» → стих, «БГ 2» / «ЧЧ Ади 1» → глава) — карточка сверху.
      let exact: { kind: "verse" | "chapter"; book: string; ref?: string; snippet?: string; title?: string; level?: string | null; href: string } | null = null;
      const rr = resolveRef(q);
      if (rr) {
        const vrow = await env.DB.prepare(
          `SELECT v.id, v.work_id, v.ref, substr(vt.translation,1,160) AS snippet
           FROM verses v LEFT JOIN verse_texts vt ON vt.verse_id=v.id WHERE v.id = ?1 LIMIT 1`
        ).bind(rr.id).first<{ id: string; work_id: string; ref: string; snippet: string | null }>();
        if (vrow) {
          const full = WORK_TITLES[vrow.work_id];
          const sp = (vrow.ref || "").indexOf(" ");
          const loc = sp > 0 ? (vrow.ref || "").slice(sp + 1) : (vrow.ref || "");
          exact = { kind: "verse", book: full ?? (vrow.ref || ""), ref: full ? loc : "", snippet: vrow.snippet ?? "", href: `/book/${vrow.work_id}/${tail(vrow.id, vrow.work_id)}` };
        } else {
          const drow = await env.DB.prepare(
            `SELECT d.id, d.work_id, d.level, json_extract(d.title,'$.ru') AS title FROM divisions d WHERE d.id = ?1 LIMIT 1`
          ).bind(rr.id).first<{ id: string; work_id: string; level: string | null; title: string | null }>();
          if (drow) {
            exact = { kind: "chapter", book: WORK_TITLES[drow.work_id] ?? drow.work_id, title: drow.title ?? "", level: drow.level, href: `/book/${drow.work_id}/${tail(drow.id, drow.work_id)}` };
          }
        }
      }

      // 1) Личности и святые места — по именам и псевдонимам (точно, без флуда описаниями).
      // Поиск по сущностям разбит по типу: личности и места (дхамы/тиртхи) — отдельные
      // разделы; сущности-писания исключены (крупные находятся через «Книги», мелкие —
      // справочные стабы). Ранжирование внутри типа: «ядро» имени без гоноративов
      // (Шри/Шримати/Шрила/Господь) — точное совпадение → префикс → подстрока; короче
      // ядро — выше; алфавит — стабилизатор.
      /* Отбор — в базе (свёрнутые имена), порядок — здесь: та же лестница (точно → начало → внутри → короче),
       * но без свёртки «ядра» в ORDER BY, которая и роняла запрос. */
      type ERow = { id: string; type: string | null; name_ru: string | null; name_iast: string | null; best?: number | null };
      const coreOf = (n: string | null) => (n ?? "").replace(/^(Шри Шримати |Шри Шри |Шримати |Шрила |Господь |Шри )/, "").trim();
      const runEntities = async (etype: string, lim: number, needleArg?: string): Promise<{ results: ERow[] }> => {
        const needle = needleArg ?? needle0;
        if (needle.length < 2) return { results: [] };   // «зззззз» сворачивается в одну букву — по ней не ищем
        const { results } = await env.DB.prepare(
          `SELECT e.id AS id, e.type AS type,
             (SELECT value FROM entity_names n WHERE n.entity_id=e.id AND n.lang='ru' AND n.kind='canonical' LIMIT 1) AS name_ru,
             (SELECT value FROM entity_names n WHERE n.entity_id=e.id AND n.lang='iast' AND n.kind='canonical' LIMIT 1) AS name_iast,
             (SELECT MIN(length(x.nv)) FROM search_index x WHERE x.kind='name' AND x.id=e.id AND instr(x.nv, ?1) > 0) AS best
           FROM entities e
           WHERE e.type=?2 AND e.id IN (SELECT id FROM search_index WHERE kind='name' AND instr(nv, ?1) > 0) AND ${open("e.id")}
           ORDER BY e.id LIMIT 400`,
        ).bind(needle, etype).all<ERow>();
        const rank = (r: ERow): number[] => {
          const core = normNeedle(coreOf(r.name_ru));
          /* 27.12.2026: на «прабхупада» первым стоял Бхакти Прабхупада-Врата Дамодара Свами — у Шрилы Прабхупады
             основное имя — полный титул, и лестница по длине ставила его вторым. Если запрос целиком совпал с одним
             из имён личности (самое короткое подходящее имя равно запросу) — она первая; дальше — у кого подходящее имя короче. */
          const whole = (r.best ?? 0) === needle.length ? 0 : 1;
          return [whole, core === needle ? 0 : 1, core.startsWith(needle) ? 0 : 1, r.best ?? 999, normNeedle(r.name_ru ?? "").includes(needle) ? 0 : 1,
                  coreOf(r.name_ru).length, r.name_ru == null ? 1 : 0];
        };
        const sorted = [...(results ?? [])].sort((a, b) => {
          const x = rank(a), y = rank(b);
          for (let n = 0; n < x.length; n++) if (x[n] !== y[n]) return x[n] - y[n];
          return (a.name_ru ?? "").localeCompare(b.name_ru ?? "", "ru");
        });
        return { results: sorted.slice(0, lim) };
      };
      /* 27.12.2026: писания-карточки (труды ачарьев) и места раздела «Дхама» общий поиск не находил.
       * Писания идут в «Святые места и книги» следом за местами-карточками; место Дхамы открывается своим адресом. */
      const tirthasP = env.DB.prepare(
        `SELECT t.id AS id, t.dhama_id AS dhama, t.name AS name, t.iast AS iast FROM tirthas t
          WHERE (t.dhama_id || '/' || t.id) IN (SELECT id FROM search_index WHERE kind='tirtha' AND instr(nv, ?1) > 0)
          ORDER BY length(t.name) LIMIT 20`,
      ).bind(needle).all<{ id: string; dhama: string; name: string; iast: string | null }>().catch(() => ({ results: [] as { id: string; dhama: string; name: string; iast: string | null }[] }));
      const [people0, places, scriptures, tirthas] = await Promise.all([runEntities("personality", 30), runEntities("place", 20), runEntities("scripture", 12), tirthasP]);
      /* 27.12.2026 · ОПЕЧАТКА В ИМЕНИ. «прабупада», «бхактвинода», «нитянанда» не находили никого: имя ищется
       * точным вхождением. Если личностей нет — пробуем то же слово с одной поправкой: придыхание (бх, дх, тх…),
       * пропущенная гласная или «ь» (вычёркивание буквы не пробуем: «адвата» превращалось в «авата»). Берём поправку, которой отвечает больше всего имён. */
      let people = people0;
      if (!people0.results.length && !places.results.length && needle.length >= 5 && needle.length <= 24) {
        const vars = new Set<string>();
        for (let i = 0; i <= needle.length; i++) {
          const prev = needle[i - 1] ?? "";
          if ("бдгткпчж".includes(prev) && needle[i] !== "х") vars.add(needle.slice(0, i) + "х" + needle.slice(i));
          for (const ch of "аиуья") if (i > 0 && i < needle.length) vars.add(needle.slice(0, i) + ch + needle.slice(i));
        }
        const list = [...vars].filter((v) => v !== needle).slice(0, 90);
        if (list.length) {
          const { results: hits } = await env.DB.prepare(
            `SELECT nv FROM search_index WHERE kind='name' AND (${list.map((_v, i) => `instr(nv, ?${i + 1}) > 0`).join(" OR ")}) LIMIT 300`,
          ).bind(...list).all<{ nv: string }>().catch(() => ({ results: [] as { nv: string }[] }));
          let bestV = "", bestN = 0;
          for (const v of list) { const n = (hits ?? []).filter((h) => h.nv.includes(v)).length; if (n > bestN) { bestN = n; bestV = v; } }
          if (bestV) people = await runEntities("personality", 12, bestV);
        }
      }

      // 2) Стихи — FTS5 по транслитерации, увадже, переводу и комментарию.
      // Строгий проход (все слова, префикс на последнем). Если совпадений мало —
      // расширяем до OR-префикса (recall при опечатке/частичном вводе), дедуп.
      type VRow = { id: string; work_id: string; ref: string; trans: string | null; hl: string | null; vtext: string | null };
      // Канонические писания (БГ/ШБ/ЧЧ/…) — выше прозаических книг-цитат (НПК, ЕОШ, МЦК…),
      // где один и тот же стих процитирован десятки раз.
      const PROSE = "('owk','sc','lob','tqk','pop','spl','rv','bbd','poy')";

      // (а) Стихи, в самом ТЕКСТЕ которых (транслитерация) есть искомая фраза — это и есть
      // «тот самый стих», они идут ПЕРВЫМИ (стих, начинающийся с фразы — выше: БГ 4.9
      // «джанма карма…»). Отдельный поиск по translit нужен потому, что в едином FTS-индексе
      // bm25 поднимает короткие книги-цитаты выше самого стиха с длинным комментарием
      // (БГ 4.9 проваливалась на ~90-ю позицию и не попадала в выборку). Только для фраз
      // (≥2 слов), чтобы не сканировать на каждый одиночный запрос. translit в нижнем
      // регистре (классы регистра не нужны → нет лимита сложности GLOB); «?» между словами
      // терпит пробел/дефис («джанма карма» ловит и «джанма-карма̄ни»).
      const tWords = q.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
      /* ЗКН-Ф023: тут классов регистра нет (translit хранится в нижнем), но потолок
       * D1 в 50 БАЙТ на шаблон никуда не делся: кириллица — 2 байта на букву, значит
       * фраза длиннее ~24 символов снова роняет запрос в «pattern too complex».
       * Длинную фразу этим проходом не ищем — её и так найдёт FTS по телу стиха. */
      const tGlob = "*" + tWords.join("?") + "*";
      const tGlobFits = new TextEncoder().encode(tGlob).length <= 48;
      const textSql = `SELECT v.id, v.work_id, v.ref, substr(vt.translation,1,160) AS trans, NULL AS hl, v.translit AS vtext
             FROM verses v LEFT JOIN verse_texts vt ON vt.verse_id=v.id
             WHERE v.translit GLOB ?1
             ORDER BY (v.translit GLOB ?2) DESC,
               (CASE WHEN v.work_id IN ${PROSE} THEN 1 ELSE 0 END),
               (CASE v.work_id WHEN 'bg' THEN 0 WHEN 'sb' THEN 1 WHEN 'cc' THEN 2 ELSE 3 END), v.id
             LIMIT 20`;
      // (б) Совпадения в переводе/комментарии — через FTS по body (как раньше).
      const verseSql = `SELECT v.id, v.work_id, v.ref, substr(vt.translation,1,160) AS trans, snippet(verse_fts, 1, '', '', '…', 12) AS hl, NULL AS vtext
             FROM verse_fts f JOIN verses v ON v.id=f.verse_id LEFT JOIN verse_texts vt ON vt.verse_id=v.id
             WHERE verse_fts MATCH ?1
             ORDER BY (CASE WHEN v.work_id IN ${PROSE} THEN 1 ELSE 0 END), rank LIMIT 60`;
      const emptyRes = { results: [] as VRow[] };
      const [textRes, strictRes] = await Promise.all([
        tWords.length >= 2 && tGlobFits
          ? env.DB.prepare(textSql).bind(tGlob, tWords.join("?") + "*").all<VRow>()
          : Promise.resolve(emptyRes),
        m ? env.DB.prepare(verseSql).bind(m).all<VRow>() : Promise.resolve(emptyRes),
      ]);
      const textRows: VRow[] = textRes.results ?? [];
      let bodyRows: VRow[] = strictRes.results ?? [];
      if (m && bodyRows.length < 5) {
        const mOr = ftsMatchOr(q);
        if (mOr && mOr !== m) {
          const relaxed = await env.DB.prepare(verseSql).bind(mOr).all<VRow>();
          const seen = new Set(bodyRows.map((r) => r.id));
          for (const r of relaxed.results ?? []) {
            if (seen.has(r.id)) continue;
            bodyRows.push(r); seen.add(r.id);
            if (bodyRows.length >= 60) break;
          }
        }
      }
      // (в) Слияние: текстовые совпадения вперёд, затем комментарии. Схлопываем повторы
      // одного перевода (стих, процитированный в разных книгах) и дубли по id.
      const seenId = new Set<string>();
      const seenTxt = new Set<string>();
      const uniq: VRow[] = [];
      for (const r of [...textRows, ...bodyRows]) {
        if (seenId.has(r.id)) continue;
        const key = (r.trans ?? "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().slice(0, 120);
        if (key && seenTxt.has(key)) continue;
        seenId.add(r.id);
        if (key) seenTxt.add(key);
        uniq.push(r);
        if (uniq.length >= 30) break;
      }
      const verses = { results: uniq };

      // 3) Главы и части — по названию (хранится JSON {ru}).
      const chaptersP = env.DB.prepare(
        `SELECT d.id, d.work_id, d.level, json_extract(d.title,'$.ru') AS title
         FROM divisions d
         WHERE d.id IN (SELECT id FROM search_index WHERE kind='div' AND instr(nv, ?1) > 0)
         ORDER BY d.work_id, d.ordinal LIMIT 30`,
      ).bind(needle).all<{ id: string; work_id: string; level: string | null; title: string | null }>();

      // 4) Молитвы и киртаны — content_items типа prayer (+ тело страницы page_text).
      const prayersP = env.DB.prepare(
        `SELECT c.slug, c.name, c.subtitle,
                (SELECT substr(pt.text,1,4000) FROM page_text pt WHERE pt.slug=c.slug) AS body
         FROM content_items c
         LEFT JOIN search_index sn ON sn.kind='ci_name' AND sn.id=c.slug AND sn.seq=0
         LEFT JOIN search_index ss ON ss.kind='ci_sub' AND ss.id=c.slug AND ss.seq=0
         WHERE c.lang='ru' AND c.type='prayer'
           AND (instr(sn.nv, ?1) > 0 OR instr(ss.nv, ?1) > 0 OR c.slug IN (SELECT id FROM search_index WHERE kind='pt' AND instr(nv, ?1) > 0))
         ORDER BY (sn.nv = ?1) DESC, (instr(sn.nv, ?1) = 1) DESC, (instr(sn.nv, ?1) > 0) DESC, (coalesce(instr(ss.nv, ?1), 0) > 0) DESC,
                  length(c.name), c.name LIMIT 20`,
      ).bind(needle).all<{ slug: string; name: string | null; subtitle: string | null; body: string | null }>();

      // 5) Страницы и разделы — прочий контент (хабы, статьи).
      const pagesP = env.DB.prepare(
        `SELECT c.slug, c.name, c.subtitle, c.type,
                (SELECT substr(pt.text,1,4000) FROM page_text pt WHERE pt.slug=c.slug) AS body
         FROM content_items c
         LEFT JOIN search_index sn ON sn.kind='ci_name' AND sn.id=c.slug AND sn.seq=0
         LEFT JOIN search_index ss ON ss.kind='ci_sub' AND ss.id=c.slug AND ss.seq=0
         WHERE c.lang='ru' AND c.type IN ('hub','article')
           AND (instr(sn.nv, ?1) > 0 OR instr(ss.nv, ?1) > 0 OR c.slug IN (SELECT id FROM search_index WHERE kind='pt' AND instr(nv, ?1) > 0))
         ORDER BY (sn.nv = ?1) DESC, (instr(sn.nv, ?1) = 1) DESC, (instr(sn.nv, ?1) > 0) DESC, (coalesce(instr(ss.nv, ?1), 0) > 0) DESC,
                  length(c.name), c.name LIMIT 20`,
      ).bind(needle).all<{ slug: string; name: string | null; subtitle: string | null; type: string | null; body: string | null }>();

      // 6) Центры — опубликованные храмы/ятры.
      const centersP = env.DB.prepare(
        `SELECT slug, name, city FROM centers
         WHERE status='live' AND slug IN (SELECT id FROM search_index WHERE kind='center' AND instr(nv, ?1) > 0)
         LIMIT 20`,
      ).bind(needle).all<{ slug: string; name: string; city: string | null }>();
      // независимые запросы идут вместе, а не гуськом: поиск отвечал по две секунды
      const [chapters, prayers, pages, centers] = await Promise.all([chaptersP, prayersP, pagesP, centersP]);

      const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
      const ql = q.toLowerCase();

      return noStore(json({
        q,
        exact,
        personalities: (people.results ?? []).map((r) => ({ id: r.id, type: r.type ?? null, name_ru: r.name_ru, name_iast: r.name_iast })),
        places: (places.results ?? []).map((r) => ({ id: r.id, type: r.type ?? null, name_ru: r.name_ru, name_iast: r.name_iast })),
        scriptures: (scriptures.results ?? []).map((r) => ({ id: r.id, type: r.type ?? null, name_ru: r.name_ru, name_iast: r.name_iast })),
        // место Дхамы, у которого есть и карточка в библиотеке (Радха-кунда), вторым разом не показываем
        tirthas: (tirthas.results ?? []).filter((t) => !(places.results ?? []).some((p) => (p.name_ru ?? "").toLowerCase() === t.name.toLowerCase()))
          .map((t) => ({ id: t.id, dhama: t.dhama, name_ru: t.name, name_iast: t.iast })),
        verses: (verses.results ?? []).map((r) => {
          const full = WORK_TITLES[r.work_id];
          const sp = (r.ref || "").indexOf(" ");
          const loc = sp > 0 ? (r.ref || "").slice(sp + 1) : (r.ref || "");
          const disp = r.vtext ? oneLine(r.vtext).slice(0, 180) : (r.hl ? oneLine(r.hl) : "");
          const snippet = disp || (r.trans ?? "");
          return { book: full ?? (r.ref || ""), ref: full ? loc : "", work: r.work_id, snippet, href: `/book/${r.work_id}/${tail(r.id, r.work_id)}` };
        }),
        chapters: (chapters.results ?? []).map((r) => ({ title: r.title, work: r.work_id, level: r.level, href: `/book/${r.work_id}/${tail(r.id, r.work_id)}` })),
        prayers: (prayers.results ?? []).map((r) => {
          const sub = r.subtitle ?? "";
          const subHit = !!sub && sub.toLowerCase().includes(ql);
          const bs = bodySnippet(r.body ?? "", q);
          const snippet = subHit ? sub : (bs ?? (sub || introOf(r.body ?? "")));
          return { name: r.name, subtitle: r.subtitle ?? null, snippet: snippet || null, href: r.slug };
        }),
        pages: (pages.results ?? []).map((r) => {
          const sub = r.subtitle ?? "";
          const subHit = !!sub && sub.toLowerCase().includes(ql);
          const bs = bodySnippet(r.body ?? "", q);
          const snippet = subHit ? sub : (bs ?? (sub || introOf(r.body ?? "")));
          return { name: r.name, subtitle: r.subtitle ?? null, snippet: snippet || null, type: r.type, href: r.slug };
        }),
        centers: (centers.results ?? []).map((r) => ({ name: r.name, city: r.city ?? null, href: `/center/${r.slug}` })),
      }));
    }

    // ── Загрузчик аудио (/api/downloader/*): диспетчер GitHub Actions, защищён ADMIN_TOKEN ──
    const dlRes = await downloaderApi(request, env, url);
    if (dlRes) return dlRes;

    // ── Забор сторис (/api/stories-sync/*): диспетчер tg-stories.yml, защищён ADMIN_TOKEN ──
    const stRes = await storiesSyncApi(request, env, url);
    if (stRes) return stRes;

    // Same-origin proxy to the API so the browser never makes a cross-origin call.
    if (url.pathname.startsWith("/api/")) {
      /* ЗКН-Ф026 · КОНТЕНТ КНИГ КЭШИРУЕТСЯ НА КРАЮ (масштаб + скорость).
       * Чтения книг (/api/books/*: /toc, /verses/:ref, /chapters/:n/read) — статика:
       * стих не меняется от захода к заходу. Раньше прокси ставил no-store, и КАЖДЫЙ
       * заход на стих/главу делал полный хоп worker→api.gaurangers.com/v1→D1 — лишний
       * сетевой хоп на каждый экран И нагрузка на D1 при масштабе (100k = 100k запросов
       * в D1). Теперь GET-чтения книг кэшируются на краю Cloudflare (caches.default) и в
       * браузере: первый заход в регионе греет кэш, дальнейшие — из края без D1/хопа.
       * TTL 60с — правки книг в D1 доезжают за ≤1 мин (дев-цикл не ломается). Динамика
       * (me/push/заметки/обеты/мутации) — по-прежнему из сети (no-store). */
      const isBookRead = request.method === "GET" && /^\/api\/books\//.test(url.pathname);
      /* 26.12.2026, аудит: справочник личностей (/api/content/pkl, 275 КБ) запрашивается при каждом открытии
       * приложения и шёл без кэша — от 1 до 9 с, с нагрузкой на базу. Он одинаков для всех и меняется редко:
       * пять минут на краю. Адрес с параметрами (обход кэша) идёт мимо. */
      const isRefRead = request.method === "GET" && url.pathname === "/api/content/pkl" && !url.search;
      const cache = caches.default;
      if (isBookRead || isRefRead) {
        const hit = await cache.match(request);
        if (hit) return hit;
      }
      const target = `${API_ORIGIN}/v1/` + url.pathname.slice(5) + url.search;
      // Замер латентности второго бэкенда (/v1). Server-Timing на same-origin
      // ответе виден клиенту через Resource Timing API — так видно, что именно
      // тормозит: хоп на /v1 или сам воркер (временная диагностика).
      const t0 = Date.now();
      const upstream = await fetch(target, {
        method: request.method,
        headers: { accept: "application/json" },
      });
      const v1ms = Date.now() - t0;
      const out = new Response(upstream.body, upstream);
      out.headers.set("X-Robots-Tag", NOINDEX);
      out.headers.set("Server-Timing", `v1;dur=${v1ms}`);
      out.headers.set("Timing-Allow-Origin", "*");
      if ((isBookRead || isRefRead) && upstream.status === 200) {
        out.headers.set("Cache-Control", "public, max-age=60");
        if (isRefRead) out.headers.set("Cache-Control", "public, max-age=300");
        ctx.waitUntil(cache.put(request, out.clone()));
      } else {
        out.headers.set("Cache-Control", "no-store");
      }
      return out;
    }

    // ── Серверный PDF (Cloudflare Browser Rendering → headless Chrome) ──
    if (url.pathname === "/pdf") {
      return handlePdf(env, url);
    }

    /* ЗКН-Ф020 — /sw.js НИКОГДА НЕ КЕШИРУЕТСЯ. ЭТО БЫЛ ЗАМКНУТЫЙ КРУГ.
     *
     * Service Worker обновляется, ТОЛЬКО когда браузер сходит за новым файлом
     * `/sw.js`. А браузер, по спецификации, уважает `Cache-Control` НА САМОМ ЭТОМ
     * ФАЙЛЕ. Здесь он уходил через ASSETS как обычная статика — С КЕШЕМ.
     *
     * Круг замкнулся:
     *     старый SW отдаёт старый бандл  →  правки не доезжают до человека
     *     новый sw.js не запрашивается   →  старый SW не сменится никогда
     *
     * Я чинил, деплоил — а основатель видел ПРЕЖНИЕ БАГИ в новом деплое. Это и
     * есть «ничего не изменилось» после КАЖДОЙ починки. Недели отладки ушли на
     * поиск багов, которые уже были исправлены, но не доехали.
     *
     * `index.html` от кеша защищён (ниже). `sw.js` — не был. */
    /* ЗКН-Ф020 — АВАРИЙНЫЙ ВЫХОД: gaurangers.com/fresh
     *
     * Если человек застрял на старом сломанном воркере (а он отдаёт старый бандл
     * и не даёт себя обновить), этот адрес — гарантированный выход. Он идёт МИМО
     * приложения: чистая страница сносит ВСЕ воркеры и ВСЕ кеши, затем уводит
     * на главную. Никакой SW ей помешать не может — она приходит из сети. */
    if (url.pathname === "/fresh") {
      return new Response(
        "<!doctype html><meta charset=utf-8><title>Обновление…</title>" +
        "<body style=\"font-family:system-ui;padding:60px;text-align:center;color:#555\">" +
        "<p>Сбрасываю кеш…</p><script>" +
        "(async()=>{try{" +
        "const rs=await navigator.serviceWorker.getRegistrations();" +
        "await Promise.all(rs.map(r=>r.unregister()));" +
        "const ks=await caches.keys();" +
        "await Promise.all(ks.map(k=>caches.delete(k)));" +
        "}catch(e){}" +
        "location.replace('/');})();" +
        "<\/script>",
        { status: 200, headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        } }
      );
    }

    /* ТРУДЫ ДВУХ АЧАРЬЕВ (src/library/acharya, 29.12.2026): у каждой книги, бхаджана, статьи, речи и письма своя страница. */
    /* Адрес полки, книги или труда с лишней чертой в конце: навсегда на главный адрес, вопрос в адресе сохраняется. */
    const tidy = librarySlash(url); if (tidy) return Response.redirect(tidy, 301);
    const work = worksAt(url.pathname);
    if (work?.move) return Response.redirect(url.origin + work.move, 302);
    if (work?.page) {
      const got = await env.ASSETS.fetch(new Request(`${url.origin}/works-shell/${work.page.lang}`));
      const own = work.page.text ? await env.ASSETS.fetch(new Request(`${url.origin}/works-shell/t/${work.page.id}.json`)) : null;
      const text2 = own?.ok ? await own.json() as WorkText : null;
      const wp = { ...work.page, description: workDescription(work.page, text2) };
      if (got.ok) return new Response(fillWork(await got.text(), wp, url.origin, text2 ? textHtml(text2, wp.lang, isSongPage(wp.id)) : ""), { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Language": work.page.lang, "X-Robots-Tag": NOINDEX, "Cache-Control": "no-store", "Strict-Transport-Security": "max-age=31536000", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN", "Referrer-Policy": "strict-origin-when-cross-origin" } });
    }

    /* ПОЛКИ НА ХИНДИ И БЕНГАЛИ (src/library/shelf.build.ts, 30.12.2026): готовые страницы, книга с них открывается по-английски. */
    const shelf = shelfAt(url.pathname);
    if (shelf?.move) return Response.redirect(url.origin + shelf.move, 302);
    if (shelf?.page) {
      const got = await env.ASSETS.fetch(new Request(url.origin + shelf.page, { headers: request.headers }));
      if (got.ok || got.status === 304) {
        const out = new Response(got.body, got);
        out.headers.set("Content-Language", shelf.lang!); out.headers.set("X-Robots-Tag", NOINDEX);
        for (const k of ["Cache-Control", "CDN-Cache-Control", "Cloudflare-CDN-Cache-Control"]) out.headers.set(k, "no-store");
        out.headers.set("Strict-Transport-Security", "max-age=31536000"); out.headers.set("X-Content-Type-Options", "nosniff"); out.headers.set("X-Frame-Options", "SAMEORIGIN"); out.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
        return out;
      }
    }

    /* КНИГИ ШРИЛЫ ПРАБХУПАДЫ и вторая полка, книги двух ачарьев (src/library, 29.12.2026): одна точка входа library.html. Служб приложения в ней нет. */
    const lib = libraryAt(/^\/library(?:\.html)?\/?$/.test(url.pathname) ? "/prabhupada-books/-" : url.pathname);
    if (lib?.move) return Response.redirect(url.origin + lib.move, 302);
    if (lib?.page) {
      const p = lib.page, shut = p.open ? null : { none: true as const };   // поиск, избранное, заметки, печать
      const [got, filled] = await Promise.all([env.ASSETS.fetch(new Request(`${url.origin}/library`)), shut ?? (env.MEDIA ? fillLibrary(url.pathname, ORIGIN, env.MEDIA).catch(() => "down" as const) : null)]);
      /* Хранилище не ответило: страница откроется и дочитает книгу сама, а поиску говорим «зайди позже», чтобы пустая страница не попала в указатель. */
      const down = filled === "down", words = filled === "down" ? null : filled;
      if (words && "absent" in words && words.absent) return notFound(request, env, url);
      if (got.ok) {
        const w = words && "html" in words ? words : null;
        const tags = ogTagsHtml({ title: w?.title ?? p.title, description: w?.description ?? p.description, image: url.origin + p.image, url: url.origin + p.url }) + (w ? w.files.map((f) => `<link rel="preload" as="fetch" crossorigin href="${f}">`).join("") + (w.ld ? ldTag(w.ld) : "") : "");
        const page = new HTMLRewriter().on("html", { element(el: Element) { el.setAttribute("lang", p.lang); } }).on("title", new TitleRewriter(w?.title ?? p.title)).on("head", new HeadInjector(tags)).on("#root", { element(el: Element) { if (w) el.setInnerContent(pre(url.pathname, w.html), { html: true }); } }).transform(got);
        const out = new Response(page.body, down ? { status: 503, headers: page.headers } : page);
        if (down) out.headers.set("Retry-After", "120");
        out.headers.set("Content-Language", p.lang); out.headers.set("X-Robots-Tag", NOINDEX); if (w || (words && "none" in words)) out.headers.set(HINT, pack(w ? w.hint : { none: true }));
        for (const k of ["Cache-Control", "CDN-Cache-Control", "Cloudflare-CDN-Cache-Control"]) out.headers.set(k, "no-store");
        out.headers.set("Strict-Transport-Security", "max-age=31536000"); out.headers.set("X-Content-Type-Options", "nosniff"); out.headers.set("X-Frame-Options", "SAMEORIGIN"); out.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
        return out;
      }
    }

    /* КНИГА dāsa «GAURANGA!» (src/dhama/book, 29.12.2026): страница книги, чтение и два файла для скачивания. */
    const edition = sClassAt(url.pathname);
    const gb = edition ?? bookAt(url.pathname);
    if (gb?.move) return Response.redirect(url.origin + gb.move + url.search, 301);
    const gbFile = BOOK_FILE.exec(url.pathname);
    if (gb?.page || gbFile) {
      const got = await env.ASSETS.fetch(gb?.page ? new Request(url.origin + gb.page, { headers: request.headers }) : request);
      if (got.ok || got.status === 304) {
        const out = new Response(got.body, got);
        if (gb) out.headers.set("Content-Language", gb.lang!);
        if (gbFile) { out.headers.set("Content-Type", gbFile[2] === "epub" ? "application/epub+zip" : "application/pdf"); out.headers.set("Content-Disposition", `attachment; filename="GAURANGA.${gbFile[2]}"; filename*=UTF-8''${encodeURIComponent(`${BOOK_NAME[(gbFile[1] ?? "ru") as keyof typeof BOOK_NAME]}.${gbFile[2]}`)}`); }
        for (const k of ["Cache-Control", "CDN-Cache-Control", "Cloudflare-CDN-Cache-Control"]) out.headers.set(k, gb ? "no-store" : "no-cache");
        out.headers.set("X-Robots-Tag", NOINDEX); out.headers.set("Strict-Transport-Security", "max-age=31536000"); out.headers.set("X-Content-Type-Options", "nosniff"); out.headers.set("X-Frame-Options", "SAMEORIGIN"); out.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
        return edition?.page && out.body ? editionPage(out, env) : out;
      }
    }

    /* УЧЕНИКИ ШРИЛЫ ПРАБХУПАДЫ (src/dhama/disciples): /disciples и /ru/disciples, готовая страница на языке адреса. */
    /* ХРОНОЛОГИЯ ПАРАМПАРЫ (src/dhama/chrono): /parampara-chronology на 14 вариантах языков, так же готовой страницей. */
    /* ФОТОАРХИВ ШРИЛЫ ПРАБХУПАДЫ (src/dhama/archive/photos): /srila-prabhupada/photos, так же готовой страницей. */
    /* ПОИСК ПО ВСЕМУ САЙТУ (src/dhama/find): /search и /ru/search, так же готовой страницей. Данные: /api/find…, указатель вышел вместе с сайтом. */
    /* АУДИОЗАПИСИ ШРИЛЫ ПРАБХУПАДЫ (src/dhama/audio): /srila-prabhupada/audio, собрания, годы, места и каждая запись. Обвязка и начинка складываются здесь (shell.ts). */
    const sound = audioAt(url.pathname), was = sound ? null : oldAudioAt(url.pathname, url.searchParams.get("track"));
    if (was) return Response.redirect(url.origin + was, 301);
    if (sound?.move) return Response.redirect(url.origin + sound.move + url.search, sound.temp ? 302 : 301);
    if (sound?.page) {
      const [shell, part] = await Promise.all([sound.shell!, sound.page].map((f) => env.ASSETS.fetch(new Request(url.origin + f))));
      if (shell.ok && part.ok) return new Response(compose(await shell.text(), await part.text(), sound.leaf!), { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Language": sound.lang!, "X-Robots-Tag": NOINDEX, "Cache-Control": "no-store", "CDN-Cache-Control": "no-store", "Cloudflare-CDN-Cache-Control": "no-store", "Strict-Transport-Security": "max-age=31536000", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN", "Referrer-Policy": "strict-origin-when-cross-origin" } });
    }
    const dl = disciplesAt(url.pathname) ?? searchAt(url.pathname) ?? chronoAt(url.pathname) ?? photosAt(url.pathname);
    if (dl?.move) return Response.redirect(url.origin + dl.move + url.search, dl.temp ? 302 : 301);
    if (dl?.page) {
      const got = await env.ASSETS.fetch(new Request(url.origin + dl.page, { headers: request.headers }));
      if (got.ok || got.status === 304) {
        const out = new Response(got.body, got); out.headers.set("Content-Language", dl.lang!); out.headers.set("X-Robots-Tag", NOINDEX);
        for (const k of ["Cache-Control", "CDN-Cache-Control", "Cloudflare-CDN-Cache-Control"]) out.headers.set(k, "no-store");
        out.headers.set("Strict-Transport-Security", "max-age=31536000"); out.headers.set("X-Content-Type-Options", "nosniff"); out.headers.set("X-Frame-Options", "SAMEORIGIN"); out.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
        return out;
      }
    }

    /* СТРАНИЦЫ ЛИЧНОСТЕЙ (src/dhama/persons, 28.12.2026): готовая страница на языке адреса, один адрес на страницу.
     * Другое написание, кириллица в том числе, ведёт на главный адрес; личность без своей страницы — временно к той, где о ней рассказано. */
    const persona = personaAt(url.pathname, url.searchParams.has("preview"));
    if (persona?.kind === "move") return Response.redirect(url.origin + persona.to + url.search, persona.code);
    if (persona?.kind === "page") {
      const page = await env.ASSETS.fetch(new Request(`${url.origin}/persona/${persona.head.id}/${persona.lang}`, { headers: request.headers }));
      if (page.ok || page.status === 304) {
        const out = new Response(page.body, page);
        out.headers.set("Content-Language", persona.lang); out.headers.set("X-Robots-Tag", NOINDEX);
        for (const k of ["Cache-Control", "CDN-Cache-Control", "Cloudflare-CDN-Cache-Control"]) out.headers.set(k, "no-store");
        out.headers.set("Strict-Transport-Security", "max-age=31536000"); out.headers.set("X-Content-Type-Options", "nosniff"); out.headers.set("X-Frame-Options", "SAMEORIGIN"); out.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
        return out;
      }
    }

    const map = await sitemapAt(url.pathname, env.MEDIA); if (map) return map;   // robots.txt и карта сайта: src/seo/sitemap.ts
    /* Страницы, которой на хинди или бенгали ещё нет, человек не увидит пустой: открывается она же по-английски. */
    const [tongue, there] = langAt(url.pathname); if (tongue !== "en" && tongue !== "ru" && !isOpen(tongue, there)) return Response.redirect(url.origin + at("en", there) + url.search, 302);

    if (/^\/en\/?$/.test(url.pathname)) return Response.redirect(url.origin + "/" + url.search, 301);   // английская страница стала главной (28.12.2026)

    if (url.pathname === "/sw.js") {
      const swRes = await env.ASSETS.fetch(request);
      const out = new Response(swRes.body, swRes);
      out.headers.set("Cache-Control", "no-cache, must-revalidate");
      out.headers.set("CDN-Cache-Control", "no-cache");
      out.headers.set("Cloudflare-CDN-Cache-Control", "no-cache");
      return out;
    }

    const res = await env.ASSETS.fetch(request);
    const ct = res.headers.get("content-type") || "";
    /* ФАЙЛ СБОРКИ, КОТОРОГО ЗДЕСЬ НЕТ (29.12.2026, пустой экран в 16:33). Во время выпуска около минуты отвечают обе версии сайта, а вкладка,
     * открытая раньше, просит файлы прежней сборки. Раньше вместо файла уходила страница с кодом 200, и браузер молчал пустым экраном.
     * Теперь файл берётся из хранилища, куда tools/web/keep_assets.py кладёт каждую сборку до выкладки; нет и там — честное 404. */
    if (url.pathname.startsWith("/assets/") && ct.includes("text/html")) {
      const name = url.pathname.slice(8), kept = /^[\w.-]+$/.test(name) ? await env.MEDIA?.get("web/assets/" + name).catch(() => null) : null;
      if (!kept) return new Response("not found", { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": NOINDEX } });
      return new Response(request.method === "HEAD" ? null : kept.body, { headers: { "Content-Type": kept.httpMetadata?.contentType || "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable", "X-Robots-Tag": NOINDEX, "X-Kept": "1" } });
    }
    if (ct.includes("text/html")) {
      const og = await ogForEntity(url, env, ogFor(url));
      if (!og) return notFound(request, env, url);
      /* Слова презентации для тех, кто скриптов не запускает: src/seo/pre.ts, собирает tools/seo/text.cjs. */
      const shown = inSearch(url.pathname) && !url.search.includes("pdf"), here = url.pathname === "/mahabhava" ? "/" : url.pathname, own = async (p: string) => { const r = await env.ASSETS.fetch(new Request(url.origin + p)).catch(() => null), t = r?.ok ? await r.text() : ""; return t.includes("<!doctype") ? "" : t; };
      const [words, files, top] = shown ? await Promise.all([own(wordsAt(here)), own("/seo/files.json"), own(firstAt(here))]) : ["", "", ""];
      const transformed = new HTMLRewriter()
        /* Страница до скриптов несёт меню, первый экран, слова и подвал и листается сразу (src/seo/pre.ts → first): слова тогда стоят в ней, а не в #root. */
        .on("#root", { element(el: Element) { const whole = top.includes(SLOT); if (words && !whole) el.setInnerContent(pre(url.pathname, words), { html: true }); if (top) el.after(first(here, top, whole ? words : "", files), { html: true }); } })
        /* Шрифт стихов первому экрану презентации не нужен: его ранняя загрузка (84 КБ) шла впереди стилей меню. Понадобится — браузер возьмёт его сам. */
        .on('link[rel="preload"][as="font"]', { element(el: Element) { if (top) el.remove(); } })
        /* Файл меню (4 КБ) просится первым из скриптов, раньше основного кода; остальной ранний код первому экрану не нужен и уступает стилям и снимку. */
        .on('head script[type="module"][src]', { element(el: Element) { if (top) el.before(menuFirst(files, here), { html: true }); } })
        .on('head link[rel="modulepreload"]', { element(el: Element) { if (top && !el.getAttribute("fetchpriority")) el.setAttribute("fetchpriority", "low"); } })
        .on("html", { element(el: Element) { if (og.lang) el.setAttribute("lang", og.lang); if (top) el.setAttribute("class", "first"); } })
        .on("title", new TitleRewriter(og.title))
        .on("head", new HeadInjector(ogTagsHtml(og) + early(here, words, files)))
        .transform(res);
      const out = new Response(transformed.body, transformed);
      out.headers.set("X-Robots-Tag", NOINDEX);
      out.headers.set("Server-Timing", `app;dur=${Date.now() - reqStart}`);
      out.headers.set("Timing-Allow-Origin", "*");
      // index.html НИКОГДА не должен кэшироваться, иначе новые хэши ассетов после
      // деплоя не подхватываются (старый JS/CSS грузится из кэша). CDN-Cache-Control
      // и Cloudflare-CDN-Cache-Control явно запрещают кэш на «крае» Cloudflare и
      // перебивают возможное правило «Cache Everything».
      out.headers.set("Cache-Control", "no-store, must-revalidate");
      /* 26.12.2026, аудит: у страницы не было ни одного защитного заголовка. Ставим те, что ничего не ломают:
       * только https на год, запрет подмены типа файла, показ в чужой рамке — нет, наружу — только адрес сайта. */
      out.headers.set("Strict-Transport-Security", "max-age=31536000");
      out.headers.set("X-Content-Type-Options", "nosniff");
      out.headers.set("X-Frame-Options", "SAMEORIGIN");
      out.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
      out.headers.set("CDN-Cache-Control", "no-store");
      out.headers.set("Cloudflare-CDN-Cache-Control", "no-store");
      return out;
    }
    const out = new Response(res.body, res);
    out.headers.set("X-Robots-Tag", NOINDEX);
    // Хешированные ассеты (/assets/*-<hash>.{js,css,woff2,png,…}) неизменяемы по
    // содержимому — Vite вшивает контент-хэш в имя файла. Кэшируем на год: повторные
    // заходы и переключения между вкладками берут JS/CSS/шрифты из кэша браузера
    // мгновенно, без сетевого запроса. Новый деплой = новый хэш = новый URL (при этом
    // index.html — no-store и всегда тянет свежие хэши), поэтому устаревание невозможно.
    if (url.pathname.startsWith("/assets/")) {
      out.headers.set("Cache-Control", "public, max-age=31536000, immutable");
    }
    return out;
  },
};
