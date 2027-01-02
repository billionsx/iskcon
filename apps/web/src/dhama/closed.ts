/** Личная часть (слово владельца 28.12.2026): личности, чьё место в Махабхава Дхаме ещё готовится, наружу не показываются — ни именем, ни связью, ни адресом.
 * Признак стоит в самой записи (note или summary), поэтому имён здесь нет. Признак сняли с записи — она открылась сама; условие убрали — всё как прежде. Записи в базе не меняются.
 * Тем же признаком закрывает свой снимок tools/graph/snapshot.py. */
const mark = (c: string) => `(instr(coalesce(${c},''),'ждёт алтар')>0 OR instr(coalesce(${c},''),'ждет алтар')>0)`;
/** Условие SQL: личность с этим id открыта. `id` — столбец или параметр запроса, только из кода. */
export const open = (id: string) => `(NOT EXISTS (SELECT 1 FROM entities oe WHERE oe.id=${id} AND ${mark("oe.note")}) AND NOT EXISTS (SELECT 1 FROM entity_profiles op WHERE op.entity_id=${id} AND ${mark("op.summary")}))`;
