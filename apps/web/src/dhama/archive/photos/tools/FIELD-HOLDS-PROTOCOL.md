# Field holds: offline compact prototype only

The previously tested compact UI ignored a `status: disputed` extra field on a normal claim. That made a disputed year look like an ordinary year in the caption and date search.

The projection is now explicit: `project_disputed_fields(meta, rows, group_claims, source_dict, row_facts, holds)`. It returns copies. `holds` is a dictionary indexed by exact photo code, each value maps `place` and/or `date` to an evidence source ID. A source must have `kind: "field-conflict"`, exact `code`, exact `field`, the unchanged original `raw_claim`, `label` and `label_ru` and its source URL. The original source must remain in the record's references. An unknown code, field, source, mismatch or missing label fails projection. No editing the input. For each held field, its active claim is null and packed dictionary index becomes zero. The independent other field survives. Unreferenced active dictionary entries and unused fact groups are pruned. Raw evidence stays in source metadata (never matched by active search). The per-ordinal holds and shard holds agree. Root validation blocks an active held field before search; shard validation rejects inconsistent evidence. Older unheld fixtures still work. No inference of geography, permission, or physical file availability.

Search aliases apply only to active search fields. Existing Paris/Париж and New York/Нью-Йорк tests demonstrate this; no alias linking Amnabad, Ahmadabad, Ahmedabad or Sanand was added. Do not derive geographically equivalent terms from a source note. Administrative hierarchies and candidate aliases need separate reviewed evidence. Do not use either raw evidence or dictionary strings directly to build verified facets or chronology joins.

Commands from the photo archive directory (dependencies as in existing WebKit tests):

```sh
T=$(mktemp -d)
python tools/test_field_holds.py --out "$T/fixture"
PLAYWRIGHT_MODULE=/path/to/playwright node tools/test_field_holds.cjs "$T/fixture"
python tools/project_archive_facts.py --generation synthetic --out "$T/legacy"
PLAYWRIGHT_MODULE=/path/to/playwright node tools/test_archive_facts.cjs "$T/legacy"
```

Observed: 7 negative projection cases; immutable input and unused dictionary values removed. 6 profiles RU/EN × 390/820/1440, each with 6 captions/direct addresses and 14 search cases (36 detail checks, 84 query checks), zero external requests/JS errors. Four malformed root index cases failed closed before requesting synthetic media. Legacy synthetic facts: three widths passed. These are local synthetic responses, not real files, not physical-device verification, no production import, no rights decision. The source-specific exception audit is separate, and this prototype does not apply that audit to any actual catalogue.
