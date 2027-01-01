# §2 — metadata-only citation audit
Snapshot: billionsx/iskcon main 9a45c8f51c6f9b02360062a36ebc6637680c6d8f.
Baseline: 469395c9ca998b02c47d070383263e5508455eb6 (local). GitHub compare 77 commits/74 files, no changes to persons/content/**/sources.json or library/ready.json (source metadata baseline reusable).
- docs/dhama/citaty.md d16c3f54b471540baff3a383ad8a651f17c22b89. Requested docs/dhama/citaty-opis.md absent (404), tools/dhama/citations.cjs absent (404). No claim prior op inventory accepted.
- PR100 merged f53faf188c6bd6a7a393b0f4cb33fa881b2597a8, PR145 merged fde577819bd45d3549ec17405f79eef22d363d53. PR100 covers core key-based resolution/section hash, PR145 documents dāsa notes; separate #158 map does not change note rendering.
- Current citation.ts 57ce3221, bookPath.ts d65880f6, bookRef.ts ab9fdd61, citation-test.cjs b50da945 exact local match. Existing tests pass via Node TS transpile hook (Bun not available); not full site gate. resolveCitation has no consumer in apps/web/src except its own definition. BookDetailPage 2645476d includes hash reveal + ids synonyms/purport (source check, no browser claim).

## Actual new/retained bypass
kit.ts 106086311c4f9ac916bce24f75169f028e7f6b78:50–56 inBook synthesizes paths, NOT versePath, takes presentation string, does not call resolveCitation. This existed in old landing.ts:47 for ref only, now shared kit go/sourced/by lines 58–80 and wider coverage. quoted() 41–45 still reads text from sources.
Metadata exact: 412 persons sources entries with ref.en, 412 text fields, 0 work/part keys. Evaluate exact inBook() on snapshot 412×RU/EN: 202 EN links and 0 RU (CC/SB RU closed); 9 source keys explicitly purport → href missing #purport; 6 unique targets:
- bhaktisiddhanta/books → madhya.19.132
- bhaktivinoda/cc-7-69 → madhya.7.69
- bhaktivinoda/cc-10-160 → adi.10.160
- praudha-maya/cc-2-8-90 → madhya.8.90
- ramananda-raya/m23p → madhya.8.23
- ramananda-raya/a134ggd,a134st,a134pm,a134nat → adi.10.134
These are source-key counts, not verified number of rendered uses or proof body exists.
No actual source key explicitly marked synonyms, synthetic ·synonyms yields no address. One open-part exact combined reference ramananda-raya/m8_51-52 (madhya.8.51-52) yields empty book path (independent ordinary index confirms exact group). Two introductory CC references are prose not numbered; three Antya ranges closed in EN. 202 singles confirmed within independent 62-chapter index and no grouped member/absent ID. No substitution of closed source. BG lecture on 2.8–12 is lecture, not a verse key.
MahabhavaShow Sign 504–519: RU/EN figcaption/cite/i/span only, no anchors; exact function unchanged since baseline, so existing outstanding coverage, not new defect. Person block pl-read landing.ts:172 still stores/prints copies and chapter links; chapter link not a versePath violation, separate from source anchors. Dāsa notes renderer still text paragraphs; prior evidence maps accepted, not implemented.

## Reproduce locally
Use current main and tools/library/citation-test.cjs. Read only metadata ref.en and boolean presence of fields in persons/*/sources.json. Extract exact `export const inBook` up to adjacent documentation comment from kit.ts, transpile with TS (CommonJS). Pass current library/ready.json object and LILAS=["adi","madhya","antya"]. Call on each record with ctx.lang RU/EN; count nonempty href, inspect only suffix and ID, never emit text. Assert 412, 202, 9 missing #purport, m8_51-52 empty; synthetic translation and purport same path, synonyms empty, RU closed empty. Compare all numeric refs against existing CC index metadata. Recheck if main/source/ready changed. The previous test harness is not a whole-site implementation gate.
## Acceptance delta
No change in ready until Claude verifies books; consume key-based resolver from one approved render layer, include section hash, canonical merged group and actual text key equality; maintain fallback source metadata of closed books with no invented link; build must inventory all source rows, equality and revision. Do not replace verse/prose/lecture or editorial versions. Route actual final site and compare source text only on approved local inputs. No source text/music here and no project change.
