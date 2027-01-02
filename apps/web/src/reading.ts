/**
 * reading.ts — прогресс чтения книг на устройстве (без сервера, работает и для гостя).
 *
 * Модель сверена с эталонными читалками (Kindle, Apple Books, Readwise Reader):
 *
 *  1. Прогресс пропорционален ОБЪЁМУ, а не числу глав (как «локации» Kindle):
 *     процент = Σ(дочитанность главы × вес главы) ÷ Σ(вес всех глав), где вес —
 *     число стихов в главе. Глава на 78 стихов весит больше, чем на 5.
 *  2. Дочитанность главы (frac 0..1) растёт по ГЛУБИНE СКРОЛЛА внутри главы, а не
 *     от факта открытия. Открыл главу и ушёл — это 0, а не «прочитано».
 *  3. Учитывается ВРЕМЯ: глубина скролла засчитывается только после порога активного
 *     чтения (dwell); мгновенная прокрутка до конца и простой во вкладке не считаются.
 *  4. «Самая дальняя точка» (furthest-read) отделена от текущей: возврат к ранней
 *     главе или перечитывание процент не снижают (frac берём по максимуму). Точка
 *     возобновления = последнее открытие.
 *
 * Источник правды — на устройстве (localStorage). Серверный recordRead (кабинет
 * вошедшего) живёт отдельно и не мешает этой полке.
 */

import { BASE, LIB, OWN } from "./i18n";
import { editionRecordKey, libraryReadingNamespace, readingRefKey } from "./library/readingScope";

const KEY = OWN + "iol:reading:v2";
const storeKey = () => LIB ? libraryReadingNamespace() : KEY;
const recordKey = (work: string) => LIB ? editionRecordKey(work) : work;

/** Событие «прогресс изменился» — полки/карточки перечитывают состояние. */
export const READING_CHANGED_EVENT = "iol:reading-changed";

/** Дочитанность одной главы: frac 0..1 + вес (число стихов) для взвешивания. */
interface ChapProgress {
  frac: number;
  w: number;
}

export interface ReadingRec {
  /** Машинный id книги (bg|cc|sb|brs|…). */
  work: string;
  /** Ref последней открытой единицы (для возобновления). */
  ref: string;
  /** Человекочитаемая подпись места: «Глава 2 · О душе», «Текст 2.13». */
  label: string;
  /** Routable-путь возобновления: /book/bg/2 · /book/bg/2/13 · /book/cc/madhya/6. */
  href: string;
  /** chapter|prose|verse. */
  kind: string;
  /** Дочитанность по главам: ключ — индекс главы (1-based строкой). */
  chapters: Record<string, ChapProgress>;
  /** Всего глав в книге (0 — неизвестно). */
  total: number;
  /** Σ стихов по всем главам (0 — неизвестно → равный вес глав). */
  totalWeight: number;
  /** Текущее смещение скролла в главе `ref` (0..1) — возобновление точно по месту. */
  posFrac: number;
  /** LIB: last position of each confirmed ref in this exact edition. */
  refPositions?: Record<string, number>;
  /** Метка последнего обновления, мс. */
  at: number;
}

type Store = Record<string, ReadingRec>;

/** Первый заход после разделения по языкам: прежнее место этого же устройства продолжает работать.
 *  Старая запись не стирается и профилю не приписывается; берутся только места этой полки на этом языке. */
function deviceSeed(): Store {
  const out: Store = {};
  try {
    const old = JSON.parse(window.localStorage.getItem(KEY) || "{}") as unknown;
    if (!old || typeof old !== "object" || Array.isArray(old)) return out;
    for (const r of Object.values(old as Store)) {
      const key = r && typeof r.work === "string" && typeof r.href === "string" && r.href.startsWith(BASE + "/") ? recordKey(r.work) : null;
      if (key) out[key] = { ...r, refPositions: { [readingRefKey(r.ref)]: r.posFrac || 0 } };
    }
  } catch { /* прежняя запись нечитаема: начинаем с чистого места */ }
  return out;
}

function loadAll(): Store {
  if (typeof window === "undefined") return {};
  try {
    const key = storeKey(); if (!key) return {};
    const raw = window.localStorage.getItem(key);
    if (!raw) return LIB ? deviceSeed() : {};
    const obj = JSON.parse(raw) as unknown;
    return obj && typeof obj === "object" && (!LIB || !Array.isArray(obj)) ? (obj as Store) : {};
  } catch {
    return {};
  }
}

function saveAll(s: Store, silent = false): void {
  if (typeof window === "undefined") return;
  try {
    const key = storeKey(); if (!key) return;
    window.localStorage.setItem(key, JSON.stringify(s));
  } catch {
    /* приватный режим / квота — телеметрия не должна ломать чтение */
  }
  if (silent) return; // тихое сохранение позиции скролла — без перерисовки полок
  try {
    window.dispatchEvent(new Event(READING_CHANGED_EVENT));
  } catch {
    /* noop */
  }
}

function posInt(n: number | undefined): number {
  return Number.isFinite(n) ? Math.max(0, Math.floor(n as number)) : 0;
}

function chaptersOf(rec: ReadingRec | undefined): Record<string, ChapProgress> {
  return rec && rec.chapters && typeof rec.chapters === "object" ? rec.chapters : {};
}

export interface OpenInput {
  work: string;
  ref: string;
  label?: string | null;
  href?: string | null;
  kind?: string;
  /** Индекс открываемой главы в порядке чтения (1-based). 0 — неизвестно. */
  idx?: number;
  /** Всего глав в книге. */
  total?: number;
  /** Вес открываемой главы (число стихов). */
  weight?: number;
  /** Σ стихов по всем главам книги. */
  totalWeight?: number;
}

/**
 * Открытие главы/стиха: задаёт точку возобновления и РЕГИСТРИРУЕТ главу (frac не
 * трогаем — растёт отдельно по скроллу). Перезапись более ранней главой процент не
 * снижает: существующий frac сохраняется.
 */
export function noteOpen(i: OpenInput): void {
  if (!i.work || !i.ref || !i.href || (LIB && !i.href.startsWith(BASE + "/"))) return;
  const key = recordKey(i.work); if (!key) return;
  const s = loadAll();
  const prev = s[key];
  const idx = posInt(i.idx);
  const weight = posInt(i.weight);
  const total = posInt(i.total);
  const totalWeight = posInt(i.totalWeight);
  const chapters: Record<string, ChapProgress> = { ...chaptersOf(prev) };
  if (idx > 0) {
    const ex = chapters[idx];
    chapters[idx] = { frac: ex?.frac ?? 0, w: weight > 0 ? weight : ex?.w ?? 0 };
  }
  // смещение скролла привязано к ref: возвращаемся в ту же главу — храним, в новую — с начала
  const posFrac = LIB ? positionFor(prev,i.ref) ?? 0 : prev && prev.ref === i.ref ? prev.posFrac ?? 0 : 0;
  s[key] = {
    work: i.work,
    ref: i.ref,
    label: i.label ?? prev?.label ?? i.ref,
    href: i.href,
    kind: i.kind ?? prev?.kind ?? "chapter",
    chapters,
    total: total > 0 ? total : prev?.total ?? 0,
    totalWeight: totalWeight > 0 ? totalWeight : prev?.totalWeight ?? 0,
    posFrac,
    ...(LIB ? {refPositions: {...prev?.refPositions}} : {}),
    at: Date.now(),
  };
  saveAll(s);
}

export interface ProgressInput {
  work: string;
  /** Индекс читаемой главы (1-based). */
  idx: number;
  /** Достигнутая дочитанность главы 0..1. */
  frac: number;
  weight?: number;
  total?: number;
  totalWeight?: number;
}

/**
 * Прогресс чтения главы (по скроллу, уже после порога времени). frac берём по
 * максимуму — назад не откатывается. Открытие всегда предшествует прогрессу.
 */
export function noteProgress(i: ProgressInput): void {
  if (!i.work || !(i.idx > 0)) return;
  const frac = Math.min(1, Math.max(0, i.frac));
  if (frac <= 0 || (LIB && !Number.isFinite(frac))) return;
  const key = recordKey(i.work); if (!key) return;
  const s = loadAll();
  const prev = s[key];
  if (!prev) return;
  const chapters: Record<string, ChapProgress> = { ...chaptersOf(prev) };
  const ex = chapters[i.idx];
  const weight = posInt(i.weight);
  chapters[i.idx] = { frac: Math.max(ex?.frac ?? 0, frac), w: weight > 0 ? weight : ex?.w ?? 0 };
  s[key] = {
    ...prev,
    chapters,
    total: posInt(i.total) > 0 ? posInt(i.total) : prev.total,
    totalWeight: posInt(i.totalWeight) > 0 ? posInt(i.totalWeight) : prev.totalWeight,
    at: Date.now(),
  };
  saveAll(s);
}

/**
 * Сохранить текущее смещение скролла внутри читаемой главы (возобновление точно по
 * месту). Пишем тихо (без перерисовки полок) и только для главы, которая сейчас —
 * точка возобновления (ref совпадает). `at` не трогаем: это не новое событие чтения.
 */
export function notePosition(i: { work: string; ref: string; frac: number }): void {
  if (!i.work || !i.ref) return;
  const key = recordKey(i.work); if (!key) return;
  const s = loadAll();
  const prev = s[key];
  if (!prev || prev.ref !== i.ref) return;
  const frac = Math.min(1, Math.max(0, i.frac));
  if (LIB && !Number.isFinite(frac)) return;
  if (LIB ? prev.refPositions?.[readingRefKey(i.ref)] === frac : Math.abs((prev.posFrac ?? 0) - frac) < 0.005) return; // микродвижения не пишем
  s[key] = { ...prev, posFrac: frac, ...(LIB ? {refPositions: {...prev.refPositions, [readingRefKey(i.ref)]: frac}} : {}) };
  saveAll(s, true);
}

/** Прогресс по конкретной книге (или null). */
export function getReading(work: string): ReadingRec | null {
  if (!work) return null;
  const key = recordKey(work);
  return key ? loadAll()[key] ?? null : null;
}
function positionFor(rec: ReadingRec | null | undefined, ref: string): number | null {
  const value = LIB ? rec?.refPositions?.[readingRefKey(ref)] : rec?.ref === ref ? rec.posFrac : undefined;
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1 ? value : null;
}
/** Restore only the requested ref in this exact edition and language. Legacy v2 is not consulted for LIB. */
export function getReadingPosition(work: string, ref: string): number | null {
  return positionFor(getReading(work),ref);
}

/** Недавно читаемые книги, свежие сверху (для полки «Продолжить»). */
export function recentReadings(limit = 4): ReadingRec[] {
  return Object.entries(loadAll())
    .filter(([key,r]) => !!r?.href && (!LIB || key === recordKey(r.work)))
    .map(([,r]) => r)
    .sort((a, b) => b.at - a.at)
    .slice(0, Math.max(0, limit));
}

/**
 * Процент дочитанности 0..100, взвешенный по объёму глав (или null, если ничего
 * ещё не прочитано / нет данных). Открытая, но не читанная глава (frac 0) в числитель
 * не идёт — открытие само по себе процент не поднимает.
 */
export function pctOf(rec: ReadingRec | null | undefined): number | null {
  if (!rec) return null;
  const list = Object.values(chaptersOf(rec));
  if (list.length === 0) return null;
  let num = 0;
  let den = 0;
  if (rec.totalWeight > 0) {
    for (const c of list) num += (c.frac || 0) * (c.w || 0);
    den = rec.totalWeight;
  } else if (rec.total > 0) {
    for (const c of list) num += c.frac || 0;
    den = rec.total;
  } else {
    return null;
  }
  if (den <= 0 || num <= 0) return null;
  return Math.min(100, Math.max(1, Math.round((num / den) * 100)));
}

/** Забыть прогресс по книге (для будущего смахивания/«убрать с полки»). */
export function forgetReading(work: string): void {
  if (!work) return;
  const key = recordKey(work); if (!key) return;
  const s = loadAll();
  if (s[key]) {
    delete s[key];
    saveAll(s);
  }
}

/* ───────── личная скорость чтения → оценка «осталось ~N мин» (как Kindle) ─────────
 * Копим активное время чтения и пройденный объём (в стихах). Окно «забывающее»: при
 * переполнении масштабируем оба счётчика, чтобы оценка подстраивалась под недавний темп. */
const SPEED_KEY = OWN + "iol:reading-speed:v1";

interface SpeedRec {
  ms: number;
  verses: number;
}

function loadSpeed(): SpeedRec {
  if (typeof window === "undefined") return { ms: 0, verses: 0 };
  try {
    const raw = window.localStorage.getItem(SPEED_KEY);
    if (!raw) return { ms: 0, verses: 0 };
    const o = JSON.parse(raw) as Partial<SpeedRec>;
    return { ms: Number(o.ms) || 0, verses: Number(o.verses) || 0 };
  } catch {
    return { ms: 0, verses: 0 };
  }
}

function saveSpeed(r: SpeedRec): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SPEED_KEY, JSON.stringify(r));
  } catch {
    /* noop */
  }
}

/** Учесть сессию чтения: активное время (мс) и пройденный объём (стихов). */
export function noteReadingTime(i: { ms: number; verses: number }): void {
  if (!(i.ms > 0) || !(i.verses > 0)) return;
  const r = loadSpeed();
  let ms = r.ms + i.ms;
  let verses = r.verses + i.verses;
  const CAP_MS = 6 * 60 * 60 * 1000; // окно ~6 ч активного чтения
  if (ms > CAP_MS) {
    const k = CAP_MS / ms;
    ms *= k;
    verses *= k;
  }
  saveSpeed({ ms, verses });
}

/** Минут на один стих по личной истории, или null если данных пока мало. */
export function minutesPerVerse(): number | null {
  const r = loadSpeed();
  if (r.ms < 45000 || r.verses < 3) return null; // мало данных — не гадаем
  const mpv = r.ms / 60000 / r.verses;
  return Math.min(8, Math.max(0.15, mpv));
}

/** Оценка «осталось минут» до конца книги (или null, если объём/скорость неизвестны). */
export function etaMinutesForBook(rec: ReadingRec | null | undefined): number | null {
  if (!rec || rec.totalWeight <= 0) return null;
  const mpv = minutesPerVerse();
  if (mpv == null) return null;
  let read = 0;
  for (const c of Object.values(chaptersOf(rec))) read += (c.frac || 0) * (c.w || 0);
  const remaining = Math.max(0, rec.totalWeight - read);
  return remaining <= 0 ? 0 : Math.round(remaining * mpv);
}

/* ───────── дневник минут чтения → дневная цель и серия дней (как Apple Books) ─────────
 * Активное время чтения (из ридера) копится по календарным дням; от этого считаем
 * «сегодня прочитано», прогресс к дневной цели и серию выполненных дней подряд. */
const DAYS_KEY = OWN + "iol:reading-days:v1";
const GOAL_KEY = OWN + "iol:reading-goal:v1";
const DEFAULT_GOAL_MIN = 10;

function ymdLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function dayKeyOffset(k: number): string {
  return ymdLocal(new Date(Date.now() - k * 86400000));
}
function loadDays(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(DAYS_KEY);
    const o = raw ? JSON.parse(raw) : {};
    return o && typeof o === "object" ? (o as Record<string, number>) : {};
  } catch {
    return {};
  }
}
function saveDays(m: Record<string, number>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DAYS_KEY, JSON.stringify(m));
  } catch {
    /* noop */
  }
  try {
    window.dispatchEvent(new Event(READING_CHANGED_EVENT));
  } catch {
    /* noop */
  }
}

/** Добавить активное время чтения за сегодня (мс). Старше ~140 дней — чистим. */
export function addReadingMs(ms: number): void {
  if (!(ms > 0)) return;
  const m = loadDays();
  const key = dayKeyOffset(0);
  m[key] = (m[key] || 0) + ms;
  const cutoff = dayKeyOffset(140);
  for (const k of Object.keys(m)) if (k < cutoff) delete m[k];
  saveDays(m);
}

/** Минут прочитано сегодня. */
export function readingMinutesToday(): number {
  return Math.round((loadDays()[dayKeyOffset(0)] || 0) / 60000);
}

/** Дневная цель чтения, минут (по умолчанию 10). */
export function readingGoalMin(): number {
  if (typeof window === "undefined") return DEFAULT_GOAL_MIN;
  try {
    const v = Number(window.localStorage.getItem(GOAL_KEY));
    return v >= 1 ? Math.min(180, Math.round(v)) : DEFAULT_GOAL_MIN;
  } catch {
    return DEFAULT_GOAL_MIN;
  }
}
export function setReadingGoalMin(min: number): void {
  if (typeof window === "undefined") return;
  const v = Math.min(180, Math.max(1, Math.round(min)));
  try {
    window.localStorage.setItem(GOAL_KEY, String(v));
  } catch {
    /* noop */
  }
  try {
    window.dispatchEvent(new Event(READING_CHANGED_EVENT));
  } catch {
    /* noop */
  }
}

/** Серия дней подряд с выполненной целью (сегодня не обрывает серию до конца суток). */
export function readingStreakDays(goalMin?: number): number {
  const goalMs = Math.max(1, goalMin ?? readingGoalMin()) * 60000;
  const m = loadDays();
  const met = (k: number) => (m[dayKeyOffset(k)] || 0) >= goalMs;
  const start = met(0) ? 0 : 1; // если сегодня ещё не дотянул — считаем серию по вчерашний день
  let streak = 0;
  for (let k = start; k < 400; k++) {
    if (met(k)) streak++;
    else break;
  }
  return streak;
}
