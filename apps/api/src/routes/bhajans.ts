import { Hono } from 'hono';
import type { Bindings, Variables } from '~/index';
import { open } from '../../../web/src/dhama/closed';

/**
 * Бхаджаны (молитвенник) — витрина, каталог и карточка.
 * Источник: таблица D1 `prayers` (контент с iskcone.com владельца).
 *  - is_section=1  — страницы-разделы (скрыты).
 *  - is_catalog=1  — каталожная запись (метаданные есть, полного текста ещё нет).
 *  - translit/translation — слои, отделённые из HTML; иначе показываем cleaned body.
 */
export const bhajansRouter = new Hono<{ Bindings: Bindings; Variables: Variables }>();

type Row = Record<string, any>;

// Аудио бхаджанов проигрывается через тот же потоковый прокси, что и аудио-книги:
// /audio/<ia-id>/<file>.mp3 (worker.ts → serveAudio, стрим с archive.org, кэш, Range).
// Прямые archive.org/download ссылки в <audio> спотыкаются на 302-редиректах.
// Относительный путь резолвится на origin страницы (gaurangers.com → прокси воркера).
function toAudioProxy(u: unknown): string | null {
  const s = u == null ? '' : String(u);
  if (!s) return null;
  const m = s.match(/^https?:\/\/(?:[a-z0-9.-]*\.)?archive\.org\/download\/([^/]+)\/(.+\.(?:mp3|m4a|mp4|aac|ogg|oga|wav|flac))$/i);
  return m ? `/audio/${m[1]}/${m[2]}` : s;
}

/* 27.12.2026 · ИМЯ И ПОВТОРЫ. В названии стояло имя автора («Хари! Хари! Нароттам дас Тхакур» под подписью
 * «Нароттам дас Тхакур»), «вигьяпти» писалось «Вигхьяпти», а восемь песен лежали на витрине дважды — полная
 * запись и короткая из песенника. Имя чистим при выдаче; на витрине из тёзок остаётся запись с записями
 * голоса, иначе — с более полным текстом. Обе страницы по прямым адресам открываются, каталог не тронут. */
function tidyName(name: unknown, author: unknown): string {
  let n = String(name ?? '').replace(/Вигхьяпти/g, 'Вигьяпти').trim();
  const a = String(author ?? '').trim();
  if (a && n.length > a.length + 3 && n.endsWith(a)) n = n.slice(0, -a.length).replace(/[\s—–·,:-]+$/, '').trim();
  return n;
}
const nameKey = (n: string) => n.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');

// GET /v1/bhajans — витрина: только записи с реальным текстом (наполненные)
bhajansRouter.get('/', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT slug, name, author_name, hero_image, category, length(COALESCE(text,'')) AS tlen,
            EXISTS(SELECT 1 FROM prayer_media m WHERE m.slug = prayers.slug AND m.kind = 'recording') AS has_rec
       FROM prayers
      WHERE is_section = 0 AND is_catalog = 0
      ORDER BY (author_name IS NULL), length(text) ASC`,
  ).all();
  const rows = (results as Row[]) ?? [];
  const best = new Map<string, Row>();
  const score = (r: Row) => (r.has_rec ? 1e9 : 0) + Number(r.tlen || 0);
  for (const r of rows) {
    const k = nameKey(tidyName(r.name, r.author_name));
    const cur = best.get(k);
    if (!cur || score(r) > score(cur)) best.set(k, r);
  }
  const bhajans = rows.filter((r) => best.get(nameKey(tidyName(r.name, r.author_name))) === r).map((r) => ({
    slug: r.slug,
    name: tidyName(r.name, r.author_name),
    author: r.author_name ?? null,
    hero_image: r.hero_image ?? null,
    category: r.category ?? null,
    has_recordings: !!r.has_rec,
  }));
  return c.json({ bhajans });
});

// GET /v1/bhajans/catalog — каталог заполненных молитв, сгруппирован
bhajansRouter.get('/catalog', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT slug, name, author_name, source_text, category, section, ord, length(COALESCE(text,'')) AS tlen
       FROM prayers
      WHERE is_section = 0 AND is_catalog = 0 AND length(COALESCE(text,'')) > 0
      ORDER BY (author_name IS NULL), author_name,
               (source_text IS NULL), source_text,
               (ord IS NULL), ord, name`,
  ).all();
  // Одна песня — одна строка каталога: из тёзок остаётся запись с полным текстом, а место в песеннике
  // (раздел и порядок) она берёт у короткой, если своего нет.
  const all = (results as Row[]) ?? [];
  const keep = new Map<string, Row>();
  for (const r of all) {
    const k = nameKey(tidyName(r.name, r.author_name));
    const cur = keep.get(k);
    if (!cur) { keep.set(k, r); continue; }
    const [win, lose] = Number(r.tlen || 0) > Number(cur.tlen || 0) ? [r, cur] : [cur, r];
    if (!win.section && lose.section) { win.section = lose.section; win.ord = win.ord ?? lose.ord; }
    if (!win.source_text && lose.source_text) win.source_text = lose.source_text;
    keep.set(k, win);
  }
  const items = all.filter((r) => keep.get(nameKey(tidyName(r.name, r.author_name))) === r).map((r) => ({
    slug: r.slug,
    name: tidyName(r.name, r.author_name),
    author: r.author_name ?? null,
    source_text: r.source_text ?? null,
    category: r.category ?? null,
    section: r.section ?? null,
    ord: r.ord ?? null,
    has_text: true,
  }));
  return c.json({ items });
});

// GET /v1/bhajans/audio?slug=/ru/... — манифест записей бхаджана для глобального плеера
// (та же форма, что /books/:id/audio и /kirtans/:id/audio).
bhajansRouter.get('/audio', async (c) => {
  const slug = c.req.query('slug');
  if (!slug) return c.json({ error: { code: 'bad_request', message: 'slug required' } }, 400);

  const meta = (await c.env.DB.prepare(
    `SELECT name, author_name, hero_image FROM prayers WHERE slug = ?`,
  ).bind(slug).first()) as Row | null;

  const wantLectures = c.req.query('set') === 'lectures';

  const { results } = await c.env.DB.prepare(
    wantLectures
      ? `SELECT ord, title, subtitle, duration, url
           FROM prayer_media
          WHERE slug = ? AND kind = 'lecture' AND media_type = 'audio' AND url IS NOT NULL AND length(url) > 0
          ORDER BY ord`
      : `SELECT ord, title, subtitle, duration, url
           FROM prayer_media
          WHERE slug = ? AND kind = 'recording' AND url IS NOT NULL AND length(url) > 0
          ORDER BY ord`,
  ).bind(slug).all();

  const parseDur = (d: unknown): number | null => {
    const m = String(d ?? '').trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    return (m[1] ? parseInt(m[1], 10) : 0) * 3600 + parseInt(m[2] ?? '0', 10) * 60 + parseInt(m[3] ?? '0', 10);
  };

  const pfx = wantLectures ? 'lec' : 'rec';
  const noun = wantLectures ? 'Лекция' : 'Запись';
  const tracks = ((results as Row[]) ?? []).map((r, i) => ({
    kind: 'song' as const,
    pos: i,
    chapter: null,
    title: r.title || `${noun} ${i + 1}`,
    file: `${pfx}-${r.ord}`,
    url: toAudioProxy(r.url),
    durationSec: parseDur(r.duration),
    artist: r.subtitle ?? undefined,
  }));

  return c.json({
    book: slug,
    title: meta?.name ? tidyName(meta.name, meta.author_name) : 'Бхаджан',
    cover: meta?.hero_image ?? '',
    artist: meta?.author_name ?? '',
    modes: { plain: { identifier: slug, tracks } },
  });
});

// GET /v1/bhajans/detail?slug=/ru/... — карточка (slug содержит слэши → query-param)
bhajansRouter.get('/detail', async (c) => {
  const slug = c.req.query('slug');
  if (!slug) return c.json({ error: { code: 'bad_request', message: 'slug required' } }, 400);

  const row = (await c.env.DB.prepare(
    `SELECT slug, name, author_name, hero_image, source_text, category, section,
            text, translit, translation, is_catalog, source_credit
       FROM prayers WHERE slug = ?`,
  )
    .bind(slug)
    .first()) as Row | null;
  if (!row) return c.json({ error: { code: 'not_found', message: 'bhajan not found' } }, 404);

  const { results: vrows } = await c.env.DB.prepare(
    `SELECT ord, verse_translit, verse_text, signature, word_by_word
       FROM prayer_verses WHERE slug = ? ORDER BY ord`,
  )
    .bind(slug)
    .all();
  const verses = ((vrows as Row[]) ?? []).map((v) => {
    let words: { t: string; m: string }[] = [];
    if (v.word_by_word) { try { words = JSON.parse(String(v.word_by_word)); } catch { words = []; } }
    return {
      ord: v.ord,
      translit: v.verse_translit ?? null,
      text: v.verse_text ?? null,
      signature: v.signature ?? null,
      words,
    };
  });

  const { results: mrows } = await c.env.DB.prepare(
    `SELECT kind, ord, title, subtitle, duration, url, media_type, platform, ext_id, description, date
       FROM prayer_media WHERE slug = ? ORDER BY kind, ord`,
  )
    .bind(slug)
    .all();
  const media = { recordings: [] as Row[], lectures: [] as Row[], scores: [] as Row[], commentaries: [] as Row[] };
  for (const m of (mrows as Row[]) ?? []) {
    const item = {
      title: m.title ?? null, subtitle: m.subtitle ?? null, duration: m.duration ?? null,
      url: toAudioProxy(m.url), media_type: m.media_type ?? null, platform: m.platform ?? null,
      ext_id: m.ext_id ?? null, description: m.description ?? null, date: m.date ?? null,
    };
    if (m.kind === 'recording') media.recordings.push(item as unknown as Row);
    else if (m.kind === 'lecture') media.lectures.push(item as unknown as Row);
    else if (m.kind === 'score') media.scores.push(item as unknown as Row);
    else if (m.kind === 'commentary') media.commentaries.push(item as unknown as Row);
  }

  const raw = String(row.text ?? '');
  const nl = raw.indexOf('\n');
  const body = (nl >= 0 ? raw.slice(nl + 1) : raw).trim(); // срезаем служебную первую строку
  const hasText = verses.length > 0 || body.length > 0 || !!(row.translit || row.translation);

  // Связь с графом: карточка ПКЛ автора (если личность с таким именем есть; алиасы учтены).
  let authorEntity: string | null = null;
  let authorEntityTitle: string | null = null;
  if (row.author_name) {
    const ae = (await c.env.DB.prepare(
      `SELECT n.entity_id AS id,
              (SELECT value FROM entity_names n2 WHERE n2.entity_id = n.entity_id AND n2.lang = 'ru'
                 ORDER BY (n2.kind = 'canonical') DESC LIMIT 1) AS title
         FROM entity_names n JOIN entities e ON e.id = n.entity_id
        WHERE e.type = 'personality' AND lower(n.value) = lower(?) AND ${open('e.id')} LIMIT 1`,
    ).bind(row.author_name).first()) as Row | null;
    if (ae && ae.id) { authorEntity = String(ae.id); authorEntityTitle = ae.title ? String(ae.title) : null; }
  }

  return c.json({
    slug: row.slug,
    name: tidyName(row.name, row.author_name),
    author: row.author_name ?? null,
    author_entity: authorEntity,
    author_entity_title: authorEntityTitle,
    hero_image: row.hero_image ?? null,
    source_text: row.source_text ?? null,
    category: row.category ?? null,
    section: row.section ?? null,
    source_credit: row.source_credit ?? null,
    verses,
    media,
    translit: row.translit ?? null,
    translation: row.translation ?? null,
    body,
    pending: !hasText, // каталожная запись без текста → карточка покажет «текст готовится»
  });
});
