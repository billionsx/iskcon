/**
 * PlayerProvider — единый стор аудио-плеера ISKCON ONE LOVE.
 *
 * Источник плейлиста — наш эндпоинт /api/books/bg/audio (строится из IA).
 * Очередь — вся книга. Режимы: plain (стих за стихом) и commentary
 * (с комментариями; на 4 вводных трека длиннее). Переключение режима
 * сохраняет позицию по главе; для вводного трека (его нет в plain) уходим
 * на 1-ю главу. Media Session даёт локскрин/AirPods. Состояние держим в
 * React-стейте для рендера и зеркалим в ref'ы, чтобы обработчики <audio>
 * и Media Session (живут долго) всегда читали актуальные значения.
 */
import { tx, OWN, LIB, BRAND, LANG } from "../i18n";
import {
  createContext, useContext, useEffect, useRef, useState, type ReactNode,
} from "react";
import { api } from "../api";
import { bookSlug } from "../books";
import { BOOKS, bookFullTitle } from "../books";
import { albumById, artistBySlug, albumCover } from "../kirtans";
import { kathaAlbumById, speakerBySlug } from "../katha";
import { recordListen, recordListenDone, recordPosition, fetchLastPosition } from "../account/track";
import { replaceUrl } from "../nav";
import { createWebEngine, type AudioEngine } from "./engine";
// ЗКН-Н092: адрес книги строит один модуль.
import { bookPath } from "../bookPath";

export type AudioMode = "plain" | "commentary";
export type Source = "book" | "kirtan" | "bhajan" | "katha";

export interface Track {
  kind: "intro" | "chapter" | "song";
  pos: number;
  chapter: number | null;
  title: string;
  file: string;
  url: string;
  durationSec: number | null;
  lila?: string;        // ЧЧ: adi|madhya|antya · ШБ: номер песни
  lilaLabel?: string;   // ЧЧ: «Ади-лила» · ШБ: «Песнь 10»
  part?: number | null; // ЧЧ: часть составной главы · ШБ: позиция стиха в главе
  group?: string;       // суб-таб очереди; по умолчанию = lila. ШБ: глава внутри песни
  groupLabel?: string;  // ШБ: «Глава 14»
  chapterTitle?: string; // ШБ: «Молитвы Господа Брахмы»
  ref?: string | null;  // ШБ: стих дорожки («ШБ 10.14.21-22»)
  covers?: string[];    // ШБ: ВСЕ стихи книги, покрытые дорожкой (аудио «18-20» = книга «18-19» + «20»)
  artist?: string;      // киртан: исполнитель
  album?: string;       // киртан: альбом
  /* ЗКН-Н090 — У АУДИОТЕКИ ТРИ УРОВНЯ: ГОЛОС → СОБРАНИЕ → ЗАПИСЬ.
   * `artist`/`album` — ОТОБРАЖАЕМЫЕ строки: по ним нельзя ни сгруппировать, ни
   * собрать очередь (имена совпадают и меняются). Уровень — это слаг. */
  authorSlug?: string;   // слаг рассказчика (катха) / исполнителя (киртан)
  collectionId?: string; // слаг цикла (катха) / альбома (киртан)
}

/* ЗКН-Н077: единый ключ трека-киртана — по хвосту audio-URL (после «/audio/»).
 * ОДИН источник для трёх мест: избранного (запись), вкладки «Моё» (сопоставление)
 * и deep-link из избранного (открытие). Разъедутся формы — избранное перестанет
 * находить/открывать трек. Хвост включает статичный ?v=… (AUDIO_CACHE_BUST) и
 * стабилен между деплоями. */
export function mediaTrackKey(tr: Track, kind: Source): string {
  const m = (tr.url || "").split("/audio/")[1];
  return m ? `${kind}:${decodeURIComponent(m)}` : "";
}
export function kirtanTrackKey(tr: Track): string { return mediaTrackKey(tr, "kirtan"); }
interface ModeData { identifier: string; tracks: Track[] }
export interface CantoRef { canto: number; label: string; tracks: number }
interface Manifest {
  book: string;
  modes: { plain: ModeData; commentary?: ModeData };
  lilas?: { lila: string; label: string }[];
  scope?: string;      // ШБ: песнь, которой ограничен манифест
  cantos?: CantoRef[]; // ШБ: песни, где озвучка уже есть
  /* Ц12·остаток: сколько дорожек ВО ВСЕЙ очереди. Если больше загруженного —
   * плеер доклеивает страницы по мере проигрывания (extendQueue). Манифесты
   * без total (книги, киртаны, циклы) ведут себя как раньше: их очередь целая. */
  total?: number;
}

/** Книги, чей манифест приходит НЕ целиком, а разделом (ШБ: одна песнь = 784…3662 дорожки;
 *  все 12 песней — 13 256 дорожек, такую очередь незачем ни грузить, ни рисовать). */
const SCOPED_BOOKS = new Set(["sb"]);

export type RepeatMode = "off" | "book" | "library" | "one" | "group";
export type OrderMode = "forward" | "shuffle" | "reverse";

export interface PlayerApi {
  ready: boolean;       // манифест загружен
  active: boolean;      // трек загружен (мини-плеер виден)
  expanded: boolean;    // Now Playing открыт
  loading: boolean;     // буферизация
  mode: AudioMode;
  tracks: Track[];      // очередь текущего режима
  index: number;
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  rate: number;
  order: OrderMode;
  repeat: RepeatMode;
  cover: string;
  bookTitle: string;
  book: string;           // активная книга (bg|cc|…) или альбом киртанов — для обложки Now Playing
  kind: Source;           // источник: книга или киртан
  artist: string;         // киртан: исполнитель (для подзаголовков); "" для книг
  hasCommentary: boolean; // прятать тумблер «комментарии», когда их нет (ЧЧ/киртаны)
  // точки входа
  // ШБ: очередь трёхуровневая — ПЕСНЬ → ГЛАВА → СТИХ. Манифест приходит по одной песни
  // (13 253 дорожки одним куском не грузят), поэтому список песней и дорожки ЧУЖОЙ песни
  // плеер отдаёт отдельно: иначе человек видит одну песнь и думает, что залита только она.
  cantos: CantoRef[];                                  // песни, где озвучка уже есть
  scope: string;                                       // песнь, которая ИГРАЕТ
  tracksFor(canto: string): Promise<Track[]>;          // дорожки песни, НЕ трогая воспроизведение
  playTrack(canto: string, file: string): void;        // включить дорожку (можно из другой песни)
  playBook(opts?: { book?: string; mode?: AudioMode; chapter?: number; expand?: boolean }): void;
  playChapter(book: string, chapter: number, mode: AudioMode, lila?: string, ref?: string | null): void;
  playKirtan(albumId: string, startIndex?: number, expand?: boolean): void;
  loadKirtan(albumId: string): void;
  playKatha(albumId: string, startIndex?: number, expand?: boolean): void;
  loadKatha(albumId: string): void;
  playBhajan(slug: string, startIndex?: number, set?: "lectures"): void;
  // транспорт
  togglePlay(): void;
  next(): void;
  prev(): void;
  seek(sec: number): void;
  skip(delta: number): void;
  cycleRate(): void;
  /** Скорость ВЫБИРАЮТ из списка, а не прокручивают по кругу: у лекции на два
   *  часа «1.5×» — это решение, а не следующий шаг цикла (ЗКН-Д023). */
  setRate(r: number): void;
  /** НАСТОЯЩИЙ порядок очереди (индексы) — по нему строится «Далее». */
  sequence: number[];
  cycleOrder(): void;
  /** Порядок ставится ПРЯМО — «Перемешать» в шапке собрания включает случайный
   *  порядок, а не «следующий по кругу» (ЗКН-Д023). */
  setOrder(o: OrderMode): void;
  cycleRepeat(): void;
  /** Встроенный плеер на экране — мини-плеер не нужен. */
  embeddedOn: boolean;
  setEmbeddedVisible(v: boolean): void;
  /** Таймер сна: минуты, "track" — после этой записи, null — выключить. */
  setSleep(v: number | "track" | null): void;
  sleepAt: number | null;
  sleepEnd: boolean;
  setMode(mode: AudioMode): void;
  jumpTo(index: number): void;
  // Now Playing
  open(): void;
  close(): void;
  dismiss(): void;
}

const Ctx = createContext<PlayerApi | null>(null);
export function usePlayer(): PlayerApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePlayer must be used within <PlayerProvider>");
  return v;
}

export const PLAYER_RATES = [1, 1.25, 1.5, 2];

/** Покрывает ли дорожка этот стих книги. Нарезка канала и издания расходится: аудио «18-20»
 *  = книга «18-19» + «20». Искать по одному `ref` — значит сказать «скоро» на стих 20,
 *  хотя звук есть. */
export function trackCoversRef(t: Track, ref: string): boolean {
  return t.ref === ref || !!t.covers?.includes(ref);
}

/** Номер стиха из ключа: «ШБ 9.8.9-10» → 9. Нужен, чтобы найти БЛИЖАЙШИЙ озвученный стих. */
function verseNum(ref?: string | null): number {
  if (!ref) return -1;
  const n = parseInt(String(ref).split(".").pop() ?? "", 10);
  return Number.isNaN(n) ? -1 : n;
}

/**
 * Подпись дорожки книги — ОДНА на все поверхности плеера (мини-плеер, Now Playing,
 * экран блокировки, «продолжить слушать»). Раньше каждая поверхность собирала строку
 * сама, и название главы не показывалось нигде: у ШБ дорожка — это СТИХ («Текст 5»),
 * и без главы человек не понимает, где он в книге.
 *
 *   ШБ:  «Песнь 1 · Глава 1. Вопросы мудрецов»
 *   ЧЧ:  «Ади-лила · Глава 7»
 *   БГ:  «Глава 7 · с комментариями»
 */
export function trackSubtitle(t: Track | null, mode: AudioMode, hasCommentary: boolean): string {
  if (!t) return "";
  if (t.kind === "intro" && !t.chapter) return mode === "commentary" ? tx("С комментариями · вступление") : tx("Вступление");
  const ch = t.chapter != null
    ? tx("Глава {0}{1}", t.chapter, t.chapterTitle ? `. ${t.chapterTitle}` : "")
    : "";
  if (t.lilaLabel) return [t.lilaLabel, ch].filter(Boolean).join(" · ");
  const cm = hasCommentary ? ` · ${mode === "commentary" ? tx("с комментариями") : tx("стих за стихом")}` : "";
  return ch ? `${ch}${cm}` : "";
}
/** Единая запасная обложка плеера (фирменный знак ISKCON ONE LOVE) — для любого
 *  аудио без собственной обложки. ЗКН-Д005: единая заглушка cover-fallback.svg. */
export const AUDIO_FALLBACK_COVER = "/cover-fallback.svg";        // ЗКН-Д005
/** Обложка фирменного знака для СПИСКА бхаджанов — золото на белом (всегда,
 *  вне зависимости от темы). В плеере используется тёмная AUDIO_FALLBACK_COVER. */
export const AUDIO_FALLBACK_COVER_LIGHT = "/cover-fallback.svg";  // ЗКН-Д005 — один ассет на обе темы
// Отображаемые название/обложка плеера по книге (источник — books.ts).
const BOOK_AUDIO: Record<string, { title: string; cover: string }> = {
  bg: { title: tx("Бхагавад-гита как она есть"), cover: BOOKS.bg?.covers?.[0] ?? AUDIO_FALLBACK_COVER },
  cc: { title: tx("Шри Чайтанья-чаритамрита"), cover: BOOKS.cc?.covers?.[0] ?? AUDIO_FALLBACK_COVER },
};
function bookCfg(id: string) {
  return BOOK_AUDIO[id] ?? { title: BOOKS[id] ? bookFullTitle(BOOKS[id]) : BRAND, cover: BOOKS[id]?.covers?.[0] ?? AUDIO_FALLBACK_COVER };
}
/** Дисплей-инфо бхаджанов (название/обложка/автор) — заполняется из манифеста при загрузке. */
const bhajanMeta: Record<string, { title: string; cover: string; artist: string }> = {};
/** Заголовок/обложка/исполнитель плеера по активному элементу (книга или альбом киртанов). */
function cfgFor(id: string, src: Source): { title: string; cover: string; artist: string } {
  if (src === "kirtan") {
    // `all` — ОДНА ОЧЕРЕДЬ на все киртаны канала. Альбома с таким id в реестре
    // нет и быть не должно: это не альбом, а вся аудиотека.
    if (id === "all") return { title: tx("Коллекция Гауранга Лилы"), cover: AUDIO_FALLBACK_COVER, artist: "" };
    if (id.startsWith("f:")) return { title: artistBySlug(id.slice(2))?.name ?? tx("Киртаны"), cover: AUDIO_FALLBACK_COVER, artist: "" };
    if (id.startsWith("fav")) return { title: tx("Избранное"), cover: AUDIO_FALLBACK_COVER, artist: "" };
    if (id.startsWith("q:")) return { title: tx("Найдено: {0}", id.slice(2)), cover: AUDIO_FALLBACK_COVER, artist: "" };
    const al = albumById(id);
    return {
      title: al?.title ?? tx("Киртан"),
      cover: al ? albumCover(al) : AUDIO_FALLBACK_COVER,
      artist: al ? (artistBySlug(al.artist)?.name ?? "") : "",
    };
  }
  if (src === "katha") {
    // `all` — вся катха одной очередью; `s:<голос>` — рассказчик; `a:<цикл>` — цикл; `q:` — найденное.
    if (id === "all") return { title: tx("Катха"), cover: AUDIO_FALLBACK_COVER, artist: "" };
    if (id.startsWith("q:")) return { title: tx("Найдено: {0}", id.slice(2)), cover: AUDIO_FALLBACK_COVER, artist: "" };
    if (id.startsWith("s:")) {
      const sp = speakerBySlug(id.slice(2));
      return { title: sp?.name ?? tx("Катха"), cover: AUDIO_FALLBACK_COVER, artist: sp?.name ?? "" };
    }
    const al = kathaAlbumById(id.startsWith("a:") ? id.slice(2) : id);
    return {
      title: al?.title ?? tx("Катха"),
      cover: AUDIO_FALLBACK_COVER,
      artist: al ? (speakerBySlug(al.speaker)?.name ?? "") : "",
    };
  }
  if (src === "bhajan") {
    const d = bhajanMeta[id];
    return { title: d?.title ?? tx("Бхаджан"), cover: d?.cover || AUDIO_FALLBACK_COVER, artist: d?.artist ?? "" };
  }
  const c = bookCfg(id);
  return { title: c.title, cover: c.cover, artist: "" };
}
const PERSIST_KEY = OWN + "iol.player.v2" + (LIB && LANG === "en" ? ".en" : "");   // записи у языков разные: русская не всплывает на английской странице
// {book,mode,chapter,time,rate}; мигрируем со старого bg-ключа

function absUrl(u: string): string {
  try { return new URL(u, typeof location !== "undefined" ? location.origin : "https://iskcone.com").href; }
  catch { return u; }
}

/** Адреса презентации Махабхава Дхамы. Слово владельца 28.12.2026: «Почему сразу всплывает плеер на презентации? Пока не показываем его». */
const onCover = () => typeof location !== "undefined" && /^\/(?:en|mahabhava)?\/?$/.test(location.pathname);

/** quiet — открыта презентация: последняя запись не вспоминается и не грузится, пока человек не перейдёт в само приложение. */
export function PlayerProvider({ children, quiet = false }: { children: ReactNode; quiet?: boolean }) {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [bookId, setBookId] = useState("bg");
  const [source, setSource] = useState<Source>("book");
  const [mode, setModeState] = useState<AudioMode>("plain");
  const [index, setIndex] = useState(0);
  const [active, setActive] = useState(false);
  const [expanded, setExpanded] = useState(false);

  /* ЗКН-Н065 — ДВА ПЛЕЕРА НА ОДНОМ ЭКРАНЕ — ЭТО ОШИБКА.
   * На витрине киртанов встроенный плеер уже на виду, а мини-плеер вылезал ПОВЕРХ
   * него: то же название, те же кнопки, и он ЗАСЛОНЯЛ то, чем человек пользуется.
   * Встроенный плеер объявляет о себе — мини-плеер уступает ему место. */
  const [embeddedOn, setEmbeddedOn] = useState(false);
  const [isPlaying, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);
  const [orderMode, setOrderMode] = useState<OrderMode>("forward");
  const [repeat, setRepeat] = useState<RepeatMode>("off");

  /* ═══ ЗКН-Н054 · ТАЙМЕР СНА ═══
   *
   * Киртан слушают, ЗАСЫПАЯ — это не догадка, это природа предмета: святое имя
   * ставят на ночь. Плеер без таймера заставляет ПРОСЫПАТЬСЯ, чтобы его выключить.
   * Это не мелкое удобство: без таймера человек либо не ставит киртан на ночь,
   * либо утром находит разряженный телефон.
   *
   * Два вида: «через N минут» и «после этой записи» — второй важнее, потому что
   * обрывать киртан на середине нельзя. */
  const [sleepAt, setSleepAt] = useState<number | null>(null);      // метка времени, мс
  const [sleepEnd, setSleepEnd] = useState(false);                  // «после этой записи»
  const sleepEndRef = useRef(false);
  sleepEndRef.current = sleepEnd;

  // Зеркала для долгоживущих обработчиков (избегаем устаревших замыканий).
  const manifestRef = useRef<Manifest | null>(null);
  const bookRef = useRef("bg");
  const scopeRef = useRef("");   // ШБ: песнь, которой ограничен манифест ("" — книга целиком)
  const [scopeId, setScopeId] = useState("");          // тот же раздел, но для перерисовки
  const scopeCache = useRef<Record<string, Track[]>>({});  // дорожки чужих песней — на просмотр
  const sourceRef = useRef<Source>("book");
  const modeRef = useRef<AudioMode>("plain");
  const indexRef = useRef(0);
  const timeRef = useRef(0);
  const durRef = useRef(0);
  const rateRef = useRef(1);
  const orderModeRef = useRef<OrderMode>("forward");
  const repeatRef = useRef<RepeatMode>("off");
  const seqRef = useRef<number[]>([]);
  const [sequence, setSequence] = useState<number[]>([]);
  manifestRef.current = manifest;
  bookRef.current = bookId;
  sourceRef.current = source;
  modeRef.current = mode;
  indexRef.current = index;
  timeRef.current = currentTime;
  durRef.current = duration;
  rateRef.current = rate;
  orderModeRef.current = orderMode;
  repeatRef.current = repeat;

  useEffect(() => {
    if (sleepAt == null) return;
    const tick = () => {
      if (Date.now() >= sleepAt) {
        engineRef.current?.pause(); setPlaying(false);
        setSleepAt(null);
      }
    };
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [sleepAt]);

  const engineRef = useRef<AudioEngine | null>(null);
  const pendingRef = useRef<{ mode: AudioMode; chapter: number | null; lila?: string; ref?: string | null; file?: string; expand?: boolean; index?: number } | null>(null);
  const restoreRef = useRef<{ time: number } | null>(null);

  const primedRef = useRef<string>("");   /* адрес уже согретого следующего трека */
  const lastBeatRef = useRef<number>(0); /* когда последний раз слали место на сервер */
  const tracks = manifest ? (manifest.modes[mode] ?? manifest.modes.plain).tracks : [];
  const track = tracks[index] ?? null;

  // ── engine (создаётся один раз) ──
  useEffect(() => {
    const eng = createWebEngine({
      onTime: (t) => {
        timeRef.current = t; setCurrentTime(t);
        /* ── ПРОГРЕВ СЛЕДУЮЩЕГО (16.08.2026) ────────────────────────────
           Следующий трек начинал грузиться только ПОСЛЕ конца текущего:
           на книге по главам и на лекции по частям это тишина в каждом
           стыке — чтение прерывается там, где в записи паузы нет.
           За 45 секунд до конца греем следующий адрес на запасном
           элементе; движок при переходе просто меняет элементы местами.
           Адрес берётся через relIndex(1) — тот же, что и у перехода,
           поэтому шаффл, повтор голоса и границы разделов учтены сами.
           Греем один раз на трек: primedRef держит уже согретый адрес. */
        const d = durRef.current;
        if (d > 0 && d - t <= 45 && t > 0) {
          const ni = relIndex(1);
          if (ni >= 0) {
            const m = manifestRef.current;
            const list = m ? (m.modes[modeRef.current] ?? m.modes.plain).tracks : [];
            const u = list[ni]?.url;
            if (u && primedRef.current !== u) {
              primedRef.current = u;
              engineRef.current?.prime(u);
            }
          }
        }
      },
      onDuration: (d) => { if (d && isFinite(d)) { durRef.current = d; setDuration(d); } },
      onPlay: () => setPlaying(true),
      onPause: () => setPlaying(false),
      onEnded: () => advance(true),
      onWaiting: () => setLoading(true),
      onPlaying: () => setLoading(false),
    });
    engineRef.current = eng;
    // deep-link ?listen → авто-открытие плеера на книге/главе (приоритет над restore)
    if (typeof location !== "undefined" && new URLSearchParams(location.search).has("listen")) {
      const seg = location.pathname.split("/").filter(Boolean);   // ["book","cc","madhya","13"] | ["book","bg","13"]
      const bk = seg[1] && BOOKS[seg[1]] ? seg[1] : "bg";
      const hier = !!BOOKS[bk]?.hierarchical;
      const lila = hier ? seg[2] : undefined;
      const chSeg = hier ? seg[3] : seg[2];
      const ch = chSeg ? parseInt(chSeg, 10) : NaN;
      replaceUrl(location.pathname);   // ЗКН-Н001: nav.ts сохраняет appIdx (raw replaceState стирал его и ломал «назад»)
      if (ch) playChapter(bk, ch, "plain", lila); else playBook({ book: bk, mode: "plain" });
      return () => eng.destroy();
    }
    if (onCover()) recallRef.current = true; else recall();
    return () => eng.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // презентация открыта — звук приложения молчит; ушли с неё — последняя запись возвращается на место
  const recallRef = useRef(false), quietRef = useRef(false);
  useEffect(() => {
    if (quiet) { quietRef.current = true; engineRef.current?.pause(); return; }
    if (quietRef.current && recallRef.current) { recallRef.current = false; recall(); }
    quietRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiet]);

  /** Восстановить последнюю позицию (пауза) — мини-плеер появится сразу. */
  function recall() {
    try {
      const raw = localStorage.getItem(PERSIST_KEY) ?? (LIB ? null : localStorage.getItem("iol.player.bg.v1"));
      if (raw) {
        const s = JSON.parse(raw) as { kind?: Source; book?: string; scope?: string | null; mode: AudioMode; chapter: number | null; index?: number; file?: string | null; time: number; rate: number };
        if (s && (s.mode === "plain" || s.mode === "commentary")) {
          const kd: Source = s.kind === "kirtan" || s.kind === "katha" ? s.kind : "book";
          if (kd === "book") {
            const bk = s.book && BOOKS[s.book] ? s.book : "bg";
            bookRef.current = bk; setBookId(bk);
            scopeRef.current = SCOPED_BOOKS.has(bk) && s.scope ? String(s.scope) : "";
            pendingRef.current = { mode: s.mode, chapter: s.chapter, lila: scopeRef.current || undefined, expand: false };
          } else {
            // ЗКН-Н091: у аудиотеки ключ восстановления — очередь + место в ней.
            bookRef.current = s.book || "all"; setBookId(s.book || "all");
            sourceRef.current = kd; setSource(kd);
            scopeRef.current = "";
            pendingRef.current = { mode: "plain", chapter: null, index: s.index ?? 0, file: s.file ?? undefined, expand: false };
          }
          restoreRef.current = { time: s.time || 0 };
          if (s.rate) { rateRef.current = s.rate; setRate(s.rate); }
          ensureManifest().then((m) => applyPending(m, false)).catch(() => { /* список записей не пришёл: плеер просто не показываем */ });
        }
      }
    } catch { /* ignore */ }

    /* ── В13 · СВЕРКА С СЕРВЕРОМ ─────────────────────────────────────────
       Локальное место уже применено выше — оно приходит мгновенно и не ждёт
       сети. Сервер спрашиваем следом и правим позицию ТОЛЬКО если он знает
       ту же самую дорожку и ушёл ВПЕРЁД больше чем на 10 секунд. Три
       ограничителя намеренные:
         · та же дорожка — иначе чужое место перебросило бы человека с того,
           что он слушает сейчас, на то, что слушал вчера с ноутбука;
         · только вперёд — на этом устройстве он мог отмотать назад
           сознательно, и сервер не вправе это отменять;
         · порог 10 секунд — биение идёт раз в 20 секунд, и расхождение
           меньше порога это не «другое устройство», а обычное запаздывание.
       Гость и офлайн — тихо ничего не делают, локальное место остаётся. */
    void fetchLastPosition().then((sv) => {
      if (!sv || sv.positionSec == null) return;
      const m = manifestRef.current; if (!m) return;
      const t = (m.modes[modeRef.current] ?? m.modes.plain).tracks[indexRef.current];
      if (!t?.url) return;
      let ref = t.url; try { ref = new URL(t.url).pathname; } catch { /* абсолютный */ }
      if (sv.ref !== ref) return;
      if (sv.positionSec <= timeRef.current + 10) return;
      engineRef.current?.seek(sv.positionSec);
      timeRef.current = sv.positionSec; setCurrentTime(sv.positionSec);
    });

  }

  /* Ц12·остаток: какие очереди приходят СТРАНИЦАМИ. Только большие ленты катхи —
   * «всё», голос, найденное. Цикл (`a:`) целый: ≤50 дорожек. */
  const KATHA_PAGE = 500;       // шаг доклейки — тот же, что у ленты витрины
  const QUEUE_PREFETCH = 20;    // за сколько дорожек до края начинаем доклейку (≈15 часов звука)
  function kathaSliced(src: Source, want: string): boolean {
    return src === "katha" && (want === "all" || want.startsWith("s:") || want.startsWith("q:"));
  }
  /** Путь манифеста очереди — ЕДИНСТВЕННОЕ место, где book id превращается в URL.
   *  Им же пользуется доклейка страниц: второго перевода id→адрес не заводим. */
  function manifestPath(src: Source, want: string, scope: string): string {
    const bhajIsLec = src === "bhajan" && want.endsWith("::lec");
    const bhajBase = bhajIsLec ? want.slice(0, -5) : want;
    // ПОИСК — свой альбом (`q:<запрос>`). В путь его класть нельзя: регулярка
    // воркера пускает только [a-z0-9._-], а запрос может быть любым.
    // Очереди киртанов: `all` — вся коллекция, `f:<слаг>` — папка исполнителя,
    // `fav:<msg_id,…>` — избранное, `q:<запрос>` — найденное. В путь адреса их
    // класть нельзя: регулярка воркера пускает туда только латиницу и цифры.
    return src === "kirtan"
      ? (want.startsWith("q:")
          ? `/kirtans/find/audio?q=${encodeURIComponent(want.slice(2))}`
          : want.startsWith("f:")
          ? `/kirtans/folder/audio?slug=${encodeURIComponent(want.slice(2))}`
          : want.startsWith("fav:")
          ? `/kirtans/fav/audio?ids=${encodeURIComponent(want.slice(4))}`
          : `/kirtans/${want}/audio`)
      : src === "katha"
      ? (want.startsWith("q:")
          ? `/katha/find/audio?q=${encodeURIComponent(want.slice(2))}`
          : want.startsWith("a:")
          ? `/katha/album/audio?id=${encodeURIComponent(want.slice(2))}`
          /* ЗКН-Н090: ГОЛОС — ЭТО ОЧЕРЕДЬ. Без неё «дальше» уводило от Шрилы
             Прабхупады к другому рассказчику посреди цикла. */
          : want.startsWith("s:")
          ? `/katha/speaker/audio?slug=${encodeURIComponent(want.slice(2))}`
          : `/katha/all/audio`)
      : src === "bhajan" ? `/bhajans/audio?slug=${encodeURIComponent(bhajBase)}${bhajIsLec ? "&set=lectures" : ""}`
      : `/books/${want}/audio${scope ? `?canto=${encodeURIComponent(scope)}` : ""}`;
  }

  function ensureManifest(): Promise<Manifest> {
    const want = bookRef.current;
    const src = sourceRef.current;
    const scope = scopeRef.current;
    const cur = manifestRef.current;
    if (cur && cur.book === want && (cur.scope ?? "") === scope) return Promise.resolve(cur);
    let path = manifestPath(src, want, scope);
    /* Ц12·остаток: большая лента катхи берётся НЕ целиком, а срезом от нуля до
     * потребности. Потребность — куда собираемся встать (pending.index: тап по
     * витрине, восстановление места после перезагрузки) плюс запас на доклейку.
     * Тап в №700 → одна страница 0..1000, а не весь мегабайтный список и не
     * три запроса подряд. Остальное доклеит extendQueue по мере проигрывания. */
    if (kathaSliced(src, want)) {
      const need = (pendingRef.current?.index ?? 0) + 1 + QUEUE_PREFETCH;
      const lim = Math.min(20000, Math.max(KATHA_PAGE, Math.ceil(need / KATHA_PAGE) * KATHA_PAGE));
      path += (path.includes("?") ? "&" : "?") + `after=0&limit=${lim}`;
    }
    return fetch(api(path))
      .then((r) => r.json())
      .then((m: Manifest & { title?: string; cover?: string; artist?: string }) => {
        if (src === "bhajan") bhajanMeta[want] = { title: m.title || tx("Бхаджан"), cover: m.cover || "", artist: m.artist || "" };
        if (LIB) for (const x of [m.modes?.plain, m.modes?.commentary]) for (const t of x?.tracks ?? []) t.title = t.title.replace(/^./u, (first) => first.toUpperCase());
        m.book = want; // ключ кэша = полный book id (вкл. суффикс ::lec)
        if (m.scope) { scopeRef.current = m.scope; setScopeId(m.scope); } // раздел не задали — воркер выбрал первый
        manifestRef.current = m; setManifest(m); return m;
      });
  }

  /* ═══ Ц12·остаток — ДОКЛЕЙКА ОЧЕРЕДИ ═══
   *
   * Очередь ОДНА (ЗКН-Б011): страница — не вторая очередь, а продолжение той же
   * (book не меняется, порядок тот же ORDER BY). Плеер видит `total` манифеста
   * и, подходя к краю загруженного, тихо доклеивает следующую страницу — за
   * QUEUE_PREFETCH дорожек до конца (одна дорожка ≈ 45 минут: запас на сеть
   * исполинский). Манифесты без total (книги, киртаны, циклы) сюда не попадают.
   *
   * Охраны: (1) очередь сменили, пока страница летела, — чужой срез в чужую
   * очередь не клеим; (2) конвейер заливки мог сдвинуть границу страницы —
   * задвоенную на стыке дорожку срезаем по file (пропуск одной при обратном
   * сдвиге не ловится — принято: окно 5 минут TTL, после заливки порядок
   * заморожен); (3) ПОКАЗАННЫЙ порядок не пересобираем (ЗКН-Н090) — новые
   * индексы ПРОДОЛЖАЮТ seq: вперёд/назад — как есть, перемешка — перемешанным
   * хвостом (уже показанное «Далее» не перетасовывается под рукой). */
  const extendingRef = useRef(false);
  function extendQueue(): Promise<boolean> {
    const m = manifestRef.current; if (!m) return Promise.resolve(false);
    const list = (m.modes[modeRef.current] ?? m.modes.plain).tracks;
    if (m.total == null || list.length >= m.total || extendingRef.current) return Promise.resolve(false);
    if (!kathaSliced(sourceRef.current, bookRef.current)) return Promise.resolve(false);
    const base = manifestPath(sourceRef.current, bookRef.current, scopeRef.current);
    const url = base + (base.includes("?") ? "&" : "?") + `after=${list.length}&limit=${KATHA_PAGE}`;
    extendingRef.current = true;
    return fetch(api(url))
      .then((r) => r.json())
      .then((mm: Manifest) => {
        extendingRef.current = false;
        if (manifestRef.current !== m) return false;               // охрана 1: очередь уже другая
        let add = mm.modes?.plain?.tracks ?? [];
        const lastFile = list[list.length - 1]?.file;
        while (add.length && add[0].file === lastFile) add = add.slice(1); // охрана 2: стык задвоил
        if (!add.length) return false;
        const merged = [...list, ...add];
        const plain = { ...m.modes.plain, tracks: merged };
        const next: Manifest = { ...m, total: mm.total ?? m.total, modes: { ...m.modes, plain } };
        manifestRef.current = next; setManifest(next);
        if (seqRef.current.length === list.length) {               // охрана 3: продолжаем порядок
          const fresh = add.map((_, k) => list.length + k);
          if (orderModeRef.current === "shuffle")
            for (let i = fresh.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fresh[i], fresh[j]] = [fresh[j], fresh[i]]; }
          setSeq([...seqRef.current, ...fresh]);
        }
        return true;
      })
      .catch(() => { extendingRef.current = false; return false; });
  }

  /* ЗКН-Н091 — ПЛЕЕР ПОМНИТ, ЧТО ИГРАЛО, ДЛЯ ЛЮБОГО ЗВУКА, А НЕ ТОЛЬКО ДЛЯ КНИГИ.
   *
   * Позиция сохранялась ТОЛЬКО у книг: катха и киртаны исчезали при перезагрузке
   * страницы, будто их и не включали. Для лекции на два часа это потеря места в
   * повествовании — то самое, ради чего человек и пришёл. Причина была
   * техническая (у аудиотеки нет «главы»), а не смысловая; ключ восстановления
   * для неё — ИНДЕКС в очереди, а очередь у неё уже своя (`a:`/`s:`/`f:`). */
  function persist() {
    try {
      const src = sourceRef.current;
      if (src === "bhajan") return;            // бхаджан — короткая запись со страницы текста
      const m = manifestRef.current; if (!m) return;
      const t = (m.modes[modeRef.current] ?? m.modes.plain).tracks[indexRef.current];
      localStorage.setItem(PERSIST_KEY, JSON.stringify({
        kind: src,
        book: bookRef.current, scope: scopeRef.current || null, mode: modeRef.current, chapter: t?.chapter ?? null,
        index: indexRef.current, file: t?.file ?? null,
        time: Math.floor(timeRef.current), rate: rateRef.current,
      }));
    } catch { /* ignore */ }
  }

  /* ── В13 · БИЕНИЕ ПОЗИЦИИ НА СЕРВЕР ──────────────────────────────────
     Отдельно от persist(): тот пишет ЛОКАЛЬНЫЙ снимок и обязан остаться
     коротким и синхронным (его стережёт ЗКН-Н091). Сеть — другая забота
     и другой ритм: тик плеера идёт раз в 5 секунд, а слать столько незачем
     — шлём раз в 20 секунд и только пока ЗВУК ИДЁТ (на паузе место не
     меняется, слать нечего). Признак игры спрашиваем у ДВИЖКА: он и есть
     источник правды, а состояние React в замыкании интервала устареет.
     Ключ — тот же `ref`, что у телеметрии старта (путь дорожки), иначе
     UPDATE на сервере не нашёл бы строку. */
  function beatPosition() {
    try {
      const src = sourceRef.current;
      if (src === "bhajan") return;
      if (!engineRef.current || engineRef.current.paused) return;
      const now = Date.now();
      if (now - lastBeatRef.current < 20000) return;
      const m = manifestRef.current; if (!m) return;
      const t = (m.modes[modeRef.current] ?? m.modes.plain).tracks[indexRef.current];
      if (!t?.url) return;
      lastBeatRef.current = now;
      let ref = t.url; try { ref = new URL(t.url).pathname; } catch { /* абсолютный url */ }
      const isK = src === "kirtan" || src === "katha";
      recordPosition(src === "katha" ? "katha" : (isK ? "kirtan" : "book"), ref, timeRef.current);
    } catch { /* ignore */ }
  }

  // ── загрузка трека по индексу ──
  function loadIndex(m: Manifest, md: AudioMode, i: number, autoplay: boolean) {
    const useMode: AudioMode = m.modes[md] ? md : "plain";
    const list = m.modes[useMode].tracks;
    if (i < 0 || i >= list.length) return;
    if (seqRef.current.length !== list.length) setSeq(buildOrder(list.length, orderModeRef.current, i));
    const t = list[i];
    modeRef.current = useMode; setModeState(useMode);
    indexRef.current = i; setIndex(i);
    setActive(true);
    timeRef.current = 0; setCurrentTime(0);
    durRef.current = t.durationSec ?? 0; setDuration(t.durationSec ?? 0);
    engineRef.current?.load(t.url, autoplay);
    engineRef.current?.setRate(rateRef.current);
    updateMediaSession(t, useMode);
    // Телеметрия прослушивания: только при реальном старте (autoplay), не при
    // тихом восстановлении позиции на старте приложения. No-op для гостя.
    if (autoplay && sourceRef.current !== "bhajan") {
      const isK = sourceRef.current === "kirtan" || sourceRef.current === "katha";
      const cfg = cfgFor(bookRef.current, sourceRef.current);
      let listenRef = t.url;
      try { listenRef = new URL(t.url).pathname; } catch { /* оставляем абсолютный url */ }
      recordListen({
        source: sourceRef.current === "katha" ? "katha" : (isK ? "kirtan" : "book"),
        ref: listenRef,
        title: t.title,
        subtitle: isK
          ? (t.artist || cfg.artist || cfg.title)
          : (trackSubtitle(t, useMode, !!manifestRef.current?.modes.commentary?.tracks.length)
             || (useMode === "commentary" ? tx("С комментариями") : tx("Стих за стихом"))),
        cover: cfg.cover,
        album: bookRef.current, // машинный id книги/альбома — для «продолжить слушать»
        artist: isK ? (t.artist || cfg.artist || null) : null,
        /* «Продолжить слушать» обязано вернуть в ТУ ЖЕ запись, а не в раздел.
         * У катхи для этого уже есть механизм — тот же, что у избранного
         * (ЗКН-Н077): `/katha?t=<хвост audio>` открывает витрину и прыгает на
         * дорожку. Второго способа делать то же самое не заводим. */
        href: sourceRef.current === "katha"
          ? `/katha?t=${encodeURIComponent(listenRef.replace(/^\/audio\//, ""))}`
          : isK ? null : bookPath(bookRef.current),
        durationSec: t.durationSec ?? null,
        positionSec: 0,
      });
    }
    persist();
    /* Ц12·остаток: подошли к краю загруженного — тихо доклеиваем следующую
     * страницу. Не await: звук уже идёт, страница успеет за часы. */
    if (m.total != null && list.length < m.total && list.length - 1 - i <= QUEUE_PREFETCH) void extendQueue();
  }

  function applyPending(m: Manifest, autoplay: boolean) {
    const p = pendingRef.current; if (!p) return;
    pendingRef.current = null;
    const list = (m.modes[p.mode] ?? m.modes.plain).tracks;
    let i = 0;
    if (p.file && list.some((t) => t.file === p.file)) {
      i = list.findIndex((t) => t.file === p.file);   // точная дорожка (тап по очереди)
    } else if (p.index != null) {
      i = p.index >= 0 && p.index < list.length ? p.index : 0;
    } else if (p.ref && list.some((t) => trackCoversRef(t, p.ref!))) {
      i = list.findIndex((t) => trackCoversRef(t, p.ref!));   // точное попадание в стих (ШБ)
    } else if (p.ref && p.chapter != null) {
      // Стих НЕ озвучен: в канале просто нет файла (так пропал «ШБ 9.8.11» — аудио идёт
      // «Тексты 9-10» → сразу «Текст 12»). Бросать человека в НАЧАЛО главы нельзя: там
      // «Введение» на два часа, и он не поймёт, почему слышит не то. Начинаем со
      // СЛЕДУЮЩЕГО озвученного стиха той же главы — и читалка сама туда переедет,
      // так что сдвиг ВИДЕН, а не молчалив (ЗКН-Б007, ЗКН-Б011).
      const want = verseNum(p.ref);
      const inCh = (t: Track) => t.chapter === p.chapter && (p.lila == null || t.lila === p.lila);
      const near = list.findIndex((t) => inCh(t) && verseNum(t.ref) >= want);
      const head = list.findIndex(inCh);
      i = near >= 0 ? near : (head >= 0 ? head : 0);
    } else if (p.chapter != null) {
      const f = list.findIndex((t) => t.chapter === p.chapter && (p.lila == null || t.lila === p.lila));
      i = f >= 0 ? f : 0;
    }
    loadIndex(m, p.mode, i, autoplay);
    if (p.expand) setExpanded(true);
    // восстановление позиции после загрузки метаданных
    const r = restoreRef.current;
    if (r && r.time > 0) {
      restoreRef.current = null;
      const apply = () => { engineRef.current?.seek(r.time); timeRef.current = r.time; setCurrentTime(r.time); };
      setTimeout(apply, 300);
    }
  }

  // ── точки входа ──
  function switchBook(b: string, src: Source = "book", scope = "") {
    if (b === bookRef.current && src === sourceRef.current && scope === scopeRef.current) return;
    bookRef.current = b; setBookId(b);
    sourceRef.current = src; setSource(src);
    scopeRef.current = scope; setScopeId(scope);
    manifestRef.current = null; setManifest(null); // вынудить перезагрузку манифеста новой книги/раздела
    setSeq([]);
  }
  function playBook(opts?: { book?: string; mode?: AudioMode; chapter?: number; expand?: boolean }) {
    const b = opts?.book ?? bookRef.current;
    switchBook(b, "book", SCOPED_BOOKS.has(b) ? (scopeRef.current || "1") : "");
    pendingRef.current = { mode: opts?.mode ?? "plain", chapter: opts?.chapter ?? null, expand: opts?.expand ?? true };
    restoreRef.current = null;
    ensureManifest().then((m) => applyPending(m, true));
  }
  function playChapter(book: string, chapter: number, md: AudioMode, lila?: string, ref?: string | null) {
    // ШБ: lila из читалки — это НОМЕР ПЕСНИ, он же раздел манифеста.
    // ref («ШБ 1.9.40») — из читалки СТИХА: озвучка ШБ по-стиховая, и «слушать» с открытого
    // стиха обязано начинать с НЕГО, а не отматывать человека к началу главы.
    switchBook(book, "book", SCOPED_BOOKS.has(book) ? (lila || scopeRef.current || "1") : "");
    pendingRef.current = { mode: md, chapter, lila, ref, expand: true };
    restoreRef.current = null;
    ensureManifest().then((m) => applyPending(m, true));
  }
  /** Дорожки ЛЮБОЙ песни — для просмотра очереди, БЕЗ смены воспроизведения.
   *  Играющая песнь берётся из манифеста; чужая тянется один раз и кэшируется. */
  function tracksFor(canto: string): Promise<Track[]> {
    const m = manifestRef.current;
    if (m && canto === scopeRef.current) return Promise.resolve((m.modes[modeRef.current] ?? m.modes.plain).tracks);
    const hit = scopeCache.current[canto];
    if (hit) return Promise.resolve(hit);
    return fetch(api(`/books/${bookRef.current}/audio?canto=${encodeURIComponent(canto)}`))
      .then((r) => r.json())
      .then((mm: Manifest) => {
        const t = mm.modes?.plain?.tracks ?? [];
        scopeCache.current[canto] = t;
        return t;
      })
      .catch(() => []);
  }

  /** Включить конкретную дорожку — в том числе из ДРУГОЙ песни (тап по очереди). */
  function playTrack(canto: string, file: string) {
    switchBook(bookRef.current, "book", canto);
    pendingRef.current = { mode: modeRef.current, chapter: null, file, expand: true };
    restoreRef.current = null;
    ensureManifest().then((m) => applyPending(m, true));
  }

  /* `expand` — раскрывать ли тёмный Now Playing.
   *
   * На витрине Киртанов плеер ВСТРОЕН в страницу (белая доска). Открывать поверх
   * неё тёмный оверлей — значит закрыть собой то, чем человек только что управлял.
   * Витрина зовёт playKirtan(..., false) и играет НА МЕСТЕ. */
  /** Загрузить очередь киртанов, НЕ начиная играть.
   *
   * Встроенный плеер на витрине показывает список дорожек СРАЗУ — до того, как
   * человек что-то нажал. Без этого он висел бы пустым: список берётся из
   * манифеста, а манифест грузился только вместе с воспроизведением. */
  function loadKirtan(albumId: string) {
    /* ⚠️ СВЕРЯЕМ И ИСТОЧНИК, А НЕ ТОЛЬКО ИМЯ ОЧЕРЕДИ.
     * У киртанов и у катхи общая очередь зовётся одинаково — `all`. Проверка по
     * одному имени считала «уже загружено» при переходе Катха → Киртаны, и
     * витрина киртанов показывала ЧУЖОЙ список. Имя очереди уникально внутри
     * раздела, а не между разделами. */
    if (bookRef.current === albumId && sourceRef.current === "kirtan" && manifestRef.current) return;
    switchBook(albumId, "kirtan");
    void ensureManifest();
  }

  function playKirtan(albumId: string, startIndex?: number, expand = true) {
    switchBook(albumId, "kirtan");
    pendingRef.current = { mode: "plain", chapter: null, index: startIndex ?? 0, expand };
    restoreRef.current = null;
    ensureManifest().then((m) => applyPending(m, true));
  }
  /* КАТХА. Устройство то же, что у киртанов: цикл — раздел очереди, а не второй
   * механизм поверх плеера. `loadKatha` показывает список ДО первого нажатия —
   * иначе встроенный плеер висел бы пустым (манифест грузится вместе со звуком). */
  function loadKatha(albumId: string) {
    if (bookRef.current === albumId && sourceRef.current === "katha" && manifestRef.current) return;
    switchBook(albumId, "katha");
    void ensureManifest();
  }
  function playKatha(albumId: string, startIndex?: number, expand = true) {
    switchBook(albumId, "katha");
    pendingRef.current = { mode: "plain", chapter: null, index: startIndex ?? 0, expand };
    restoreRef.current = null;
    ensureManifest().then((m) => applyPending(m, true));
  }
  function playBhajan(slug: string, startIndex?: number, set?: "lectures") {
    // Записи и аудио-лекции — РАЗНЫЕ очереди (book id с суффиксом ::lec), чтобы
    // автоплей не пересекал границу «петая запись → говорная лекция».
    switchBook(set === "lectures" ? `${slug}::lec` : slug, "bhajan");
    pendingRef.current = { mode: "plain", chapter: null, index: startIndex ?? 0, expand: true };
    restoreRef.current = null;
    ensureManifest().then((m) => applyPending(m, true));
  }

  function buildOrder(n: number, om: OrderMode, current: number): number[] {
    const seq = Array.from({ length: n }, (_, i) => i);
    if (n <= 1) return seq;
    if (om === "reverse") return seq.slice().reverse();
    if (om !== "shuffle") return seq;
    const rest = seq.filter((i) => i !== current);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    return current >= 0 && current < n ? [current, ...rest] : rest;
  }
  /* ЗКН-Н090 — ОЧЕРЕДЬ, КОТОРУЮ ВИДНО, И ОЧЕРЕДЬ, КОТОРАЯ ИГРАЕТ, — ОДНА.
   *
   * Настоящий порядок живёт в `seqRef` (при перемешивании это СЛУЧАЙНАЯ
   * последовательность индексов). Экран «Далее», построенный по исходному
   * списку, показывал бы соседние записи — а заиграла бы другая: та же болезнь,
   * что и с индексом манифеста, только видимая глазом. Поэтому порядок выходит
   * наружу состоянием, а не пересчитывается на витрине заново — второй вызов
   * `buildOrder` со случайностью дал бы ТРЕТИЙ порядок. */
  function setSeq(v: number[]) { seqRef.current = v; setSequence(v); }
  function rebuildOrder() {
    const m = manifestRef.current; if (!m) { setSeq([]); return; }
    setSeq(buildOrder((m.modes[modeRef.current] ?? m.modes.plain).tracks.length, orderModeRef.current, indexRef.current));
  }
  function relIndex(step: number): number {
    const m = manifestRef.current; if (!m) return -1;
    const list = (m.modes[modeRef.current] ?? m.modes.plain).tracks;
    const seq = seqRef.current.length === list.length ? seqRef.current : list.map((_, i) => i);
    const pos = seq.indexOf(indexRef.current);
    if (pos < 0) return -1;

    /* ═══ ПОВТОР ГОЛОСА ═══
     * Человек попросил крутиться внутри голоса — значит граница голоса и есть
     * граница очереди: дошёл до конца его записей — вернулся к первой. Наружу
     * не выходим ни автоматически, ни кнопкой «вперёд»: он ЯВНО попросил остаться.
     * (Тот же принцип, что у ШБ: повтор границу раздела не переступает.) */
    if (repeatRef.current === "group") {
      const g = (list[indexRef.current] as { group?: string })?.group ?? "";
      if (g) {
        const inG = seq.filter((i) => ((list[i] as { group?: string })?.group ?? "") === g);
        if (inG.length > 0) {
          const gp = inG.indexOf(indexRef.current);
          if (gp >= 0) return inG[(gp + step + inG.length) % inG.length];
        }
      }
    }

    const wrap = repeatRef.current === "book" || repeatRef.current === "library";
    const np = pos + step;
    if (np >= seq.length) return wrap ? seq[0] : -1;
    if (np < 0) return wrap ? seq[seq.length - 1] : -1;
    return seq[np];
  }
  // advance: auto=true — окончание трека (учитывает «повтор одного»); false — кнопка «вперёд»
  function advance(auto: boolean) {
    const m = manifestRef.current; if (!m) return;
    /* Ц7: onEnded — дорожка ДОСЛУШАНА. Кредит шраваны в дневник — до любых
     * ветвлений (сон/повтор/переход): факт прослушивания уже состоялся.
     * Киртан — другой столп: у него в дневнике нет минутной меры. */
    if (auto) {
      const cur = (m.modes[modeRef.current] ?? m.modes.plain).tracks[indexRef.current];
      const src = sourceRef.current;
      if (cur && (src === "katha" || src === "book") && (cur.durationSec ?? 0) > 0) {
        let ref = cur.url; try { ref = new URL(cur.url).pathname; } catch { /* абсолютный url */ }
        recordListenDone({ source: src, ref, listenedSec: cur.durationSec ?? 0 });
      }
    }
    // «Уснуть после этой записи»: киртан не обрывают на середине.
    if (auto && sleepEndRef.current) {
      engineRef.current?.pause(); setPlaying(false);
      sleepEndRef.current = false; setSleepEnd(false);
      return;
    }
    if (auto && repeatRef.current === "one") {
      engineRef.current?.seek(0); timeRef.current = 0; setCurrentTime(0);
      engineRef.current?.play().catch(() => {});
      return;
    }
    const ni = relIndex(1);
    if (ni >= 0) { loadIndex(m, modeRef.current, ni, true); return; }
    if (advanceScope(m)) return;   // ШБ: конец песни — не конец книги
    /* Ц12·остаток: край ЗАГРУЖЕННОГО — не край ОЧЕРЕДИ. Страховка на случай,
     * когда упреждающая доклейка не успела (сеть легла на 15 часов звука):
     * доклеиваем и шагаем. Не вышло (офлайн/правда конец) — честная пауза. */
    const list = (m.modes[modeRef.current] ?? m.modes.plain).tracks;
    if (m.total != null && list.length < m.total) {
      void extendQueue().then((ok) => { if (ok) advance(auto); else setPlaying(false); });
      return;
    }
    setPlaying(false);
  }
  /** ШБ: манифест ограничен песнью. Дойдя до её конца, подхватываем следующую песнь с
   *  озвучкой — иначе слушатель упирался бы в тишину на границе тома. Повтор/перемешивание
   *  границу не переступают: там человек явно попросил крутиться внутри раздела. */
  function advanceScope(m: Manifest): boolean {
    if (!SCOPED_BOOKS.has(bookRef.current)) return false;
    if (orderModeRef.current !== "forward" || repeatRef.current !== "off") return false;
    const cur = Number(scopeRef.current) || 0;
    const nxt = (m.cantos ?? []).map((c) => c.canto).filter((c) => c > cur).sort((a, b) => a - b)[0];
    if (!nxt) return false;
    scopeRef.current = String(nxt); setScopeId(String(nxt));
    manifestRef.current = null; setManifest(null); setSeq([]);
    pendingRef.current = { mode: modeRef.current, chapter: null, index: 0, expand: false };
    restoreRef.current = null;
    ensureManifest().then((mm) => applyPending(mm, true)).catch(() => setPlaying(false));
    return true;
  }
  function goNext() { advance(false); }
  function goPrev() {
    const m = manifestRef.current; if (!m) return;
    if (timeRef.current > 3) { engineRef.current?.seek(0); timeRef.current = 0; setCurrentTime(0); return; }
    const pi = relIndex(-1);
    if (pi >= 0) loadIndex(m, modeRef.current, pi, true);
    else { engineRef.current?.seek(0); timeRef.current = 0; setCurrentTime(0); }
  }
  function cycleOrder() {
    const opts: OrderMode[] = ["forward", "shuffle", "reverse"];
    applyOrder(opts[(opts.indexOf(orderModeRef.current) + 1) % opts.length]);
  }
  function applyOrder(o: OrderMode) {
    orderModeRef.current = o; setOrderMode(o); rebuildOrder();
  }
  function setSleep(v: number | "track" | null) {
    if (v === null) { setSleepAt(null); setSleepEnd(false); sleepEndRef.current = false; return; }
    if (v === "track") { setSleepAt(null); setSleepEnd(true); sleepEndRef.current = true; return; }
    setSleepEnd(false); sleepEndRef.current = false;
    setSleepAt(Date.now() + v * 60_000);
  }

  function cycleRepeat() {
    /* У книги: глава → книга → библиотека. У аудиотеки книги нет — есть ГОЛОС.
       Круг разный, потому что предметы разные. */
    const opts: RepeatMode[] = sourceRef.current === "kirtan"
      ? ["off", "one", "group", "library"]
      : ["off", "book", "library", "one"];
    const r = opts[(opts.indexOf(repeatRef.current) + 1) % opts.length];
    repeatRef.current = r; setRepeat(r);
  }
  function togglePlay() {
    const eng = engineRef.current; if (!eng) return;
    if (eng.paused) eng.play().catch(() => {}); else eng.pause();
  }
  function seek(sec: number) { engineRef.current?.seek(sec); timeRef.current = sec; setCurrentTime(sec); persist(); }
  function skip(delta: number) {
    const d = durRef.current || Infinity;
    seek(Math.min(Math.max(0, timeRef.current + delta), d));
  }
  function cycleRate() {
    const i = PLAYER_RATES.indexOf(rateRef.current);
    applyRate(PLAYER_RATES[(i + 1) % PLAYER_RATES.length]);
  }
  function applyRate(r: number) {
    rateRef.current = r; setRate(r); engineRef.current?.setRate(r); persist();
  }

  // ── смена режима: держим главу; вводный трек → 1-я глава ──
  function setMode(md: AudioMode) {
    const m = manifestRef.current;
    if (!m || !m.modes[md]) return; // нет такого режима (напр. у ЧЧ нет комментариев) — игнор
    if (md === modeRef.current) { modeRef.current = md; setModeState(md); return; }
    const cur = (m.modes[modeRef.current] ?? m.modes.plain).tracks[indexRef.current];
    const target = m.modes[md]!.tracks;
    let i = 0;
    if (cur?.chapter != null) {
      const f = target.findIndex((t) => t.chapter === cur.chapter);
      i = f >= 0 ? f : 0;
    } else {
      const f = target.findIndex((t) => t.kind === "chapter");
      i = f >= 0 ? f : 0;
    }
    const wasPlaying = !engineRef.current?.paused;
    loadIndex(m, md, i, wasPlaying);
  }
  function jumpTo(i: number) { const m = manifestRef.current; if (m) loadIndex(m, modeRef.current, i, true); }

  // полное закрытие плеера: стоп, скрыть мини-плеер, забыть позицию
  function dismiss() {
    engineRef.current?.pause();
    setExpanded(false);
    setActive(false);
    try { localStorage.removeItem(PERSIST_KEY); localStorage.removeItem("iol.player.bg.v1"); } catch { /* ignore */ }
  }

  // ── Media Session (локскрин / Пункт управления / AirPods) ──
  function updateMediaSession(t: Track, md: AudioMode) {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const isK = sourceRef.current === "kirtan" || sourceRef.current === "katha";
    const cfg = cfgFor(bookRef.current, sourceRef.current);
    const album = isK
      ? cfg.title
      : (trackSubtitle(t, md, !!manifestRef.current?.modes.commentary?.tracks.length)
         || (md === "commentary" ? tx("С комментариями") : tx("Стих за стихом")));
    try {
      ms.metadata = new MediaMetadata({
        title: t.title,
        artist: isK ? (cfg.artist || (sourceRef.current === "katha" ? tx("Катха") : tx("Киртан"))) : cfg.title,
        album,
        artwork: [
          { src: absUrl(cfg.cover), sizes: "512x512", type: "image/jpeg" },
          { src: absUrl(cfg.cover), sizes: "256x256", type: "image/jpeg" },
        ],
      });
      ms.setActionHandler("play", () => togglePlay());
      ms.setActionHandler("pause", () => togglePlay());
      ms.setActionHandler("previoustrack", () => goPrev());
      ms.setActionHandler("nexttrack", () => goNext());
      ms.setActionHandler("seekbackward", () => skip(-15));
      ms.setActionHandler("seekforward", () => skip(15));
      ms.setActionHandler("seekto", (d: MediaSessionActionDetails) => {
        if (typeof d.seekTime === "number") seek(d.seekTime);
      });
    } catch { /* ignore */ }
  }

  // позиция/состояние для локскрина
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";
      if (duration && isFinite(duration) && navigator.mediaSession.setPositionState) {
        navigator.mediaSession.setPositionState({
          duration, position: Math.min(currentTime, duration), playbackRate: rate,
        });
      }
    } catch { /* ignore */ }
  }, [isPlaying, currentTime, duration, rate]);

  // периодически сохраняем позицию
  useEffect(() => {
    const id = setInterval(() => { if (active) { persist(); beatPosition(); } }, 5000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const cfg = cfgFor(bookId, source);
  const value: PlayerApi = {
    ready: !!manifest, active, expanded, loading, mode, tracks, index, track,
    isPlaying, currentTime, duration, rate, order: orderMode, sequence, repeat, sleepAt, sleepEnd, embeddedOn,
    cover: cfg.cover, bookTitle: cfg.title, book: bookId, kind: source, artist: cfg.artist,
    hasCommentary: !!manifest?.modes.commentary && (manifest.modes.commentary.tracks.length > 0),
    cantos: manifest?.cantos ?? [], scope: scopeId, tracksFor, playTrack,
    playBook, playChapter, playKirtan, loadKirtan, playKatha, loadKatha, playBhajan, togglePlay, next: goNext, prev: goPrev, seek, skip, cycleRate, setRate: applyRate, cycleOrder, setOrder: applyOrder, cycleRepeat, setSleep, setEmbeddedVisible: setEmbeddedOn, setMode, jumpTo,
    open: () => setExpanded(true),   // встроенный плеер раскрывается и до первого нажатия
    close: () => setExpanded(false),
    dismiss,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** M:SS или H:MM:SS — длинные комментарии бывают по несколько часов. */
export function fmtTime(sec: number): string {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const s = Math.floor(sec % 60);
  const m = Math.floor((sec / 60) % 60);
  const h = Math.floor(sec / 3600);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
