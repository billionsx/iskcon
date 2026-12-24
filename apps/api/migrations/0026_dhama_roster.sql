-- 0026 · Реестр алтаря Mahābhāva Dhāma (решение основателя от 24.12.2026).
-- Порядок и подписи — как дал основатель; источник истины — docs/data/mahabhava-dhama-roster.tsv,
-- заливает tools/dhama/roster_load.py (идемпотентно). Здесь DDL зеркалится по ЗКН-Ф007.
CREATE TABLE IF NOT EXISTS dhama_roster (
  pos        INTEGER PRIMARY KEY,   -- сквозной порядок, как в списках основателя
  list       TEXT NOT NULL,         -- A — основной список «D H A M A»; B, C, D — дополнения
  n          TEXT NOT NULL,         -- номер внутри списка, как у основателя («14.1» — вложенный)
  entity_id  TEXT REFERENCES entities(id),  -- NULL — предмет алтаря, не личность
  label      TEXT NOT NULL,         -- имя дословно, как дал основатель
  note       TEXT                   -- пометка основателя: соответствие в Кришна-лиле, место, приметы образа
);
CREATE INDEX IF NOT EXISTS idx_dhama_roster_entity ON dhama_roster(entity_id);
