import { Hono } from 'hono';
import type { Bindings, Variables } from '~/index';

/**
 * Книги (писания) — оглавление, стихи главы и полный стих со «слоями».
 * Схема D1: works → divisions (иерархия) → verses → verse_texts / verse_tokens.
 * Перевод и комментарий берутся из издания <work>-ru (с фолбэком на любое
 * издание, где есть контент). Спайн (prev/next) — по композиту
 * divisions.ordinal + verses.ordinal, что даёт сквозной порядок чтения.
 */
export const booksRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

type Row = Record<string, any>;

// Ведущий кириллический токен в оригинальном тексте (деванагари/бенгали) — артефакт
// ингеста (затёкшая подпись-ярлык «Бенгальский»/«Деванагари»); срезаем на отдаче.
function stripScriptLabel(s: string | null | undefined): string | null {
  if (s == null) return null;
  return String(s).replace(/^[\u0400-\u04FF]+\s*/, '');
}

// Срезаем хвостовые точки у глоссы (рендер сам ставит финальную точку → иначе «океан..»).
function cleanGloss(s: string | null | undefined): string | null {
  if (s == null) return null;
  return String(s).replace(/[\s.\u2026]+$/u, '');
}

// Возвращаем потерянный при ингесте пробел: строчная + .!? + заглавная → с пробелом.
function fixSentenceSpacing(s: string | null | undefined): string | null {
  if (s == null) return null;
  return String(s).replace(/([а-яёa-z])([.!?])([А-ЯЁA-Z])/gu, '$1$2 $3');
}

// Отображаемые названия книг (works без title) — для ридера/оглавления
const WORK_NAMES: Record<string, string> = {
  bg: 'Бхагавад-гита',
  cc: 'Шри Чайтанья-чаритамрита',
  sb: 'Шримад-Бхагаватам',
  bs: 'Брахма-самхита',
  noi: 'Нектар наставлений',
  brs: 'Нектар преданности',
  iso: 'Шри Ишопанишад',
  owk: 'На пути к Кришне',
  rv: 'Раджа-видья. Царь знания',
  lob: 'Свет Бхагаваты',
  pop: 'Путь к совершенству',
  bbd: 'По ту сторону рождения и смерти',
  poy: 'Совершенство йоги',
  sc: 'Ещё один шанс',
  tqk: 'Молитвы царицы Кунти',
  spl: 'Шрила Прабхупада-лиламрита',
  cb: 'Чайтанья-бхагавата',
  cm: 'Чайтанья-манджуша',
  mahabharata: 'Махабхарата',
  ramayana: 'Рамаяна',
  'krishna-book': 'Кришна',
};

/**
 * Метка стиха для читалки — единая для всех книг. Снимает ведущую аббревиатуру
 * («БГ 1.8»→«1.8», «ИШО 1»→«1», «ИШО invocation»→обращение), берёт хвост после
 * последней точки, маппит мангалачарану/обращение. НЕ зависит от конкретной книги.
 */
function verseLabel(refRaw: string): string {
  const ref = String(refRaw || '');
  const stripped = ref.replace(/^[^\d.]*\s+/, '').trim() || ref;
  const tail = stripped.split('.').pop() ?? '';
  const low = tail.toLowerCase();
  if (/^(invocation|mangala|обращ|мангал)/.test(low)) return 'Обращение';
  if (/[-–—]/.test(tail)) return `Тексты ${tail.replace(/[–—]/g, '-')}`;
  return `Текст ${tail}`;
}

/* ── КРАЕВОЙ КЭШ ОГЛАВЛЕНИЯ (ЗКН-Ф035) · 01.09.2026 ────────────────────────
   Запрос оглавления считает `COUNT(v.id)` по КАЖДОМУ разделу книги, то есть
   проходит все стихи работы: 27 042 прочитанных строки НА ВЫЗОВ. У API книг
   кэша не было вовсе — каждое открытие «Содержания» шло в базу целиком.
   В час 20:00 01.09 это дало 135 210 строк на пяти открытиях одной страницы.

   Оглавление меняется только при заливке содержимого — то есть почти
   никогда. Держим ответ на крае сутки: повторное открытие не стоит ничего.
   Это не заменяет настоящую правку (счётчик стихов обязан лежать в
   `divisions` готовым числом, а не считаться заново), но снимает цену
   ПОВТОРНЫХ открытий сегодня же. */
const TOC_TTL = 86400;

/* Кладём ТОЛЬКО удачный ответ: положить на край пустоту значит раздавать её
   всем следующие сутки. `waitUntil` — чтобы запись не задерживала читателя. */
function tocOut(
  c: { json: (o: unknown) => Response; executionCtx?: { waitUntil(p: Promise<unknown>): void } },
  cache: Cache | undefined, key: Request, body: unknown,
): Response {
  const res = c.json(body);
  if (!cache) return res;
  const out = new Response(res.body, res);
  out.headers.set('Cache-Control', `public, max-age=${TOC_TTL}`);
  const copy = out.clone();
  try { c.executionCtx?.waitUntil(cache.put(key, copy)); } catch { /* вне воркера */ }
  return out;
}

// GET /v1/books/:work/toc — оглавление с учётом уровней (лила/песнь → глава)
booksRouter.get('/:work/toc', async (c) => {
  const work = c.req.param('work');
  const cache = (globalThis as { caches?: CacheStorage }).caches?.default;
  const key = new Request(new URL(c.req.url).toString(), { method: 'GET' });
  if (cache) {
    const hit = await cache.match(key);
    if (hit) return hit;
  }
  const { results } = await c.env.DB.prepare(
    `SELECT d.id, d.parent_id, d.level, d.number,
            json_extract(d.title,'$.ru') AS title_ru,
            COUNT(v.id) AS verses
     FROM divisions d
     LEFT JOIN verses v ON v.division_id = d.id
     WHERE d.work_id = ?
     GROUP BY d.id
     ORDER BY d.ordinal`,
  )
    .bind(work)
    .all();
  const rows = (results as Row[]) ?? [];
  const slugOf = (id: string) => { const p = id.split('.'); return p.length > 1 ? p[p.length - 1] : id; };

  const topDivs = rows.filter((r) => r.level === 'division');
  const hierarchical = topDivs.length > 0;

  if (hierarchical) {
    const divisions = topDivs.map((d) => ({
      id: d.id,
      slug: slugOf(d.id),
      number: String(d.number),
      title_ru: d.title_ru ?? '',
      chapters: rows
        .filter((r) => r.level === 'chapter' && r.parent_id === d.id)
        .map((ch) => ({ id: ch.id, number: String(ch.number), title_ru: ch.title_ru ?? '', verses: Number(ch.verses ?? 0) })),
    }));
    return tocOut(c, cache, key, { work, name: WORK_NAMES[work] ?? work, hierarchical: true, divisions });
  }

  // плоская книга (как bg): главы верхнего уровня
  const chapters = rows
    .filter((r) => r.level === 'chapter' || !r.parent_id)
    .map((ch) => ({ id: ch.id, number: String(ch.number), title_ru: ch.title_ru ?? '', verses: Number(ch.verses ?? 0) }));
  return tocOut(c, cache, key, { work, name: WORK_NAMES[work] ?? work, hierarchical: false, chapters });
});

// GET /v1/books/:work/chapters — оглавление (разделы верхнего уровня книги)
booksRouter.get('/:work/chapters', async (c) => {
  const work = c.req.param('work');
  const { results } = await c.env.DB.prepare(
    `SELECT d.id, d.number,
            json_extract(d.title,'$.ru') AS title_ru,
            json_extract(d.title,'$.en') AS title_en,
            d.source_url,
            COUNT(v.id) AS verses
     FROM divisions d
     LEFT JOIN verses v ON v.division_id = d.id
     WHERE d.work_id = ?
     GROUP BY d.id
     ORDER BY CAST(d.number AS INTEGER)`,
  )
    .bind(work)
    .all();

  const chapters = (results as Row[]).map((r) => ({
    id: r.id,
    number: String(r.number),
    title_ru: r.title_ru ?? '',
    title_en: r.title_en ?? '',
    source_url: r.source_url ?? '',
    verses: Number(r.verses ?? 0),
  }));
  return c.json({ chapters });
});

// GET /v1/books/:work/chapters/:number/verses — список стихов главы (для оглавления)
booksRouter.get('/:work/chapters/:number/verses', async (c) => {
  const work = c.req.param('work');
  const number = c.req.param('number');
  const { results } = await c.env.DB.prepare(
    `SELECT v.ref, v.source_url, v.devanagari, v.translit,
            EXISTS(
              SELECT 1 FROM verse_texts t
              WHERE t.verse_id = v.id AND COALESCE(t.translation,'') <> ''
            ) AS has_text
     FROM verses v
     WHERE v.division_id IN (SELECT id FROM divisions WHERE work_id = ? AND number = ?)
       AND +v.work_id = ?
     ORDER BY v.ordinal, v.id`,
  )
    .bind(work, number, work)
    .all();
  return c.json({ verses: results ?? [] });
});

// ── ЗКН-Ф027: глава читается ПО ГЛАВЕ, а не по всей книге (инцидент 24.12.2026) ──
// Раньше условие было `v.work_id = ? AND d.number = ?` с ORDER BY v.ordinal: живой D1 брал
// индекс idx_verse_work(work_id, ordinal) и просматривал ВСЕ стихи книги ради одной главы
// (замер: 9–12 тыс. строк на вызов). Пересборка PDF библиотеки стоила 4–5 млн строк и
// выбила суточный предел. Теперь стихи находятся через главу (idx_verses_division), а унарный
// плюс у `+v.work_id` запрещает планировщику идти по индексу книги.
// GET /v1/books/:work/chapters/:number/read — все стихи главы со слоями (для непрерывного чтения)
booksRouter.get('/:work/chapters/:number/read', async (c) => {
  const work = c.req.param('work');
  const number = c.req.param('number');

  const versesRes = await c.env.DB.prepare(
    `SELECT v.id, v.ref, v.ordinal, v.devanagari, v.translit, vt.translation, vt.purport
     FROM verses v
     LEFT JOIN verse_texts vt ON vt.verse_id = v.id AND vt.edition_id = ?
     WHERE v.division_id IN (SELECT id FROM divisions WHERE work_id = ? AND number = ?)
       AND +v.work_id = ?
     ORDER BY v.ordinal, v.id`,
  )
    .bind(`${work}-ru`, work, number, work)
    .all();
  const verses = (versesRes.results as Row[]) ?? [];

  const tokRes = await c.env.DB.prepare(
    `SELECT t.verse_id, t.term, t.gloss
     FROM verses v
     JOIN verse_tokens t ON t.verse_id = v.id
     WHERE v.division_id IN (SELECT id FROM divisions WHERE work_id = ? AND number = ?)
       AND +v.work_id = ?
     ORDER BY t.verse_id, t.ordinal`,
  )
    .bind(work, number, work)
    .all();
  const byVerse: Record<string, { term: string; gloss: string | null }[]> = {};
  for (const t of (tokRes.results as Row[]) ?? []) {
    (byVerse[t.verse_id] ??= []).push({ term: t.term, gloss: cleanGloss(t.gloss) });
  }

  const out = verses.map((v) => {
    const label = verseLabel(String(v.ref));
    return {
      ref: v.ref,
      label,
      devanagari: stripScriptLabel(v.devanagari),
      translit: v.translit ?? null,
      tokens: byVerse[v.id] ?? [],
      translation: fixSentenceSpacing(v.translation),
      purport: fixSentenceSpacing(v.purport),
    };
  });
  return c.json({ work, chapter: Number(number), verses: out });
});

// GET /v1/books/:work/verses/:ref — полный стих со слоями + сосед по спайну
booksRouter.get('/:work/verses/:ref', async (c) => {
  const work = c.req.param('work');
  const ref = decodeURIComponent(c.req.param('ref'));

  /* ЗКН-Н092: вместе со стихом отдаём `divisions.number` его раздела. Это
   * ЕДИНСТВЕННЫЙ ключ главы плоской книги (по нему ищет /chapters/:number/read),
   * и клиент обязан строить адрес стиха из него, а не из цифр в ref: у
   * Прабхупада-лиламриты id раздела «spl.1.5» ↔ number «9», у предисловий number
   * отрицательный («brs.preface» → «-2»). Без этого поля адрес стиха угадывался
   * строкой и вёл на чужую главу либо схлопывался на книгу. */
  const verse = await c.env.DB.prepare(
    `SELECT v.id, v.ref, v.division_id, v.ordinal, v.devanagari, v.translit, v.uvaca, v.source_url,
            d.number AS division_number
     FROM verses v LEFT JOIN divisions d ON d.id = v.division_id
     WHERE v.work_id = ? AND v.ref = ?`,
  )
    .bind(work, ref)
    .first<Row>();

  if (!verse) {
    return c.json({ error: { code: 'not_found', message: 'verse not found', ref } }, 404);
  }

  // Перевод + комментарий: предпочитаем <work>-ru, иначе любое издание с текстом.
  const text = await c.env.DB.prepare(
    `SELECT translation, purport, edition_id FROM verse_texts
     WHERE verse_id = ?
     ORDER BY (edition_id = ?) DESC, (COALESCE(translation,'') <> '') DESC
     LIMIT 1`,
  )
    .bind(verse.id, `${work}-ru`)
    .first<Row>();

  // Пословный перевод (слой word-by-word).
  const tokens =
    (
      await c.env.DB.prepare(
        `SELECT term, gloss FROM verse_tokens WHERE verse_id = ? ORDER BY ordinal`,
      )
        .bind(verse.id)
        .all()
    ).results ?? [];

  // Спайн: сквозной порядок чтения = divisions.ordinal, затем verses.ordinal.
  const neigh = await c.env.DB.prepare(
    `WITH spine AS (
       SELECT v.ref, ROW_NUMBER() OVER (ORDER BY d.ordinal, v.ordinal) AS rn
       FROM verses v JOIN divisions d ON d.id = v.division_id
       WHERE v.work_id = ?
     ), cur AS (SELECT rn FROM spine WHERE ref = ?)
     SELECT
       (SELECT ref FROM spine WHERE rn = (SELECT rn FROM cur) - 1) AS prev,
       (SELECT ref FROM spine WHERE rn = (SELECT rn FROM cur) + 1) AS next`,
  )
    .bind(work, ref)
    .first<Row>();

  // Метка: последний дотированный сегмент. "БГ 2.13" → "13"; "БГ 2.16-17" → "16-17".
  const label = verseLabel(String(verse.ref));

  return c.json({
    ref: verse.ref,
    label,
    division: verse.division_id ?? null,
    division_number: verse.division_number != null ? String(verse.division_number) : null,
    uvaca: verse.uvaca ?? null,
    devanagari: stripScriptLabel(verse.devanagari),
    translit: verse.translit ?? null,
    tokens: (tokens as Row[]).map((t) => ({ term: t.term, gloss: cleanGloss(t.gloss) })),
    translation: fixSentenceSpacing(text?.translation),
    purport: fixSentenceSpacing(text?.purport),
    source_url: verse.source_url ?? null,
    prev: neigh?.prev ?? null,
    next: neigh?.next ?? null,
  });
});
