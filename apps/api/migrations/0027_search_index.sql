-- 0027 · Указатель поиска (26.12.2026).
-- Поиск сворачивал регистр и диакритику ПРЯМО В ЗАПРОСЕ — 68 вложенных replace() по каждой строке каждой
-- таблицы на каждый набранный символ. Итог: «Expression tree is too large» (поиск отдавал 500) и
-- «D1 DB is overloaded» — перегрузка, от которой страдало всё приложение, а не только поиск.
-- Теперь свёрнутый вид хранится здесь, а запрос ищет подстроку в готовой колонке.
-- Строит tools/library/build_search_index.py (идемпотентно, целиком). DDL зеркалится по ЗКН-Ф007.
CREATE TABLE IF NOT EXISTS search_index (
  kind TEXT NOT NULL,   -- name · ci_name · ci_sub · pt · div · center
  id   TEXT NOT NULL,   -- entity_id · slug · division id · slug центра
  seq  INTEGER NOT NULL DEFAULT 0,   -- номер имени у сущности (имён несколько)
  nv   TEXT NOT NULL,   -- нижний регистр, без диакритики, ё→е — тот же вид, что normNeedle() в воркере
  PRIMARY KEY (kind, id, seq)
);
