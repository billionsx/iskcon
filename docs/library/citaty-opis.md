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

## Companion key inventory
`citaty-key-map.tsv` contains 412 unique public source identifiers, 13 metadata-only fields; no source words, personal information or excerpt. This is a proposal inventory, not imported keys. 308 records have work/ref candidates (CC289, SB5, SPL14); 290 distinct work/ref, 292 distinct work/ref/part slots. The 19 slots with explicit candidate part comprise 11 direct (6 CC purport, 1 CC intro, 4 SB purport), one secondary quotation (keep both attributions) and 7 future SPL prose slots (not a currently supported reader). 273 slots covering 278 records have part=?; **never infer or auto-assign translation**. No automatic conversion on metadata count alone. Four merged canonical refs: madhya.8.51-52, antya.1.103-104, antya.4.108-110, antya.20.67-68. The previous 9 missing purport fragments and one merged href can be corrected mechanically at the address layer, not the excerpt/translation layer.
Narrowing the former 61 unknown records using editions.json and works.json: five My Master and His Teachings (edition rays) identify the closed work amara-prabhura-katha by explicit original title, not the same translation/edition; the sixth rays record is a distinct address. Other precise categories: 26 identified bibliographic editions without registered reader (22 parama, 4 vaibhava); 10 lectures/letters (not verse substitutes); 9 identified journal/address without exact article reader; 8 identified secondary sources with unresolved primary edition; 2 identified article/biography without exact reader; 1 generic praṇāma attribution. No new ready entries. Final status counts RU closed324 / related-not-same-edition32 / unknown56; EN manifest-admitted205 / closed119 / related-not-same-edition32 / unknown56. Here closed includes identified pending/closed reader, not legal status; related is not a direct quotation address. 48 related-work-only, 46 unresolved-source, 10 non-book-source, 15 explicit-part-candidate, 1 secondary-quote-candidate, 14 future-schema-candidate, 278 part-unspecified.
The table uses no texts, and `part=?` is not a valid CitationKey. Even explicit parts need actual source body and excerpt boundaries confirmed on authorized local inputs. All 412 remain unchanged on the site.

## Presentation source metadata inventory (separate from personality records and dāsa notes)
Snapshot: main 43bd059659e05ee30f938ba0f017ad857dbcd9f5; tracked `docs/data/dhama/original-extras.json` blob cfe0ba3a9d6c771475d702241a73cf857e226b2c / SHA256 58c36cb1ff01cbd718d489e4bc26f388ec73877da860d209fce7b4392585ccd4. This is the existing metadata source identified by MahabhavaShow, not proof of the exact currently served API payload or the count of rendered signs. Nothing here changes the presentation.

295 sign/source fields discovered; 151 give numbered CC103/SB45/BG2 or BG introduction1 candidates. 137 distinct work/ref, 142 work/ref/part slots. 47 explicit purport, 103 part=? (do not auto-assign translation), 1 intro candidate. Registry: RU3 admitted/148 closed; EN95 admitted/56 closed (25 explicit purport, 69 unknown part, 1 intro). "admitted_manifest" means only catalogue availability, not body/excerpt verification. All 144 other source fields are left out of direct key assignment (other publications, lectures, personal sayings and source labels).

Boundaries: 128 independent numeric single positions (BG2 controls included); 4 exact merged occurrences (3 unique groups, SB11.5.38-40 cited in two distinct parts); 3 CC semantic ranges Adi2.89-90, Adi5.74-75, Adi4.96-97 contain independent verse numbers, not merged-group keys, so a first-target address does not imply complete quotation coverage. 15 SB1–2 positions have no independent exact group evidence in this audit; keep pending. 1 BG introduction is only a prose candidate; actual compiled section/body must be verified. Source quote layer, exact body, excerpt boundaries and edition remain unverified for every row. No quote words or author/user data are included below. Paths are JSON pointer-like source positions, not public URLs. No runtime API access and no publication.

| Source path | Work | Ref candidate | Part | Boundary check | RU | EN |
|---|---|---|---|---|---|---|
| `scenes/0/scene/parts/0/sign` | cc | `adi.2.89-90` | ? | semantic_range | closed | admitted_manifest |
| `scenes/0/scene/parts/0/who/0/sign` | cc | `adi.1.42` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/1/sign` | cc | `adi.5.5` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/1/who/0/sign` | cc | `adi.5.156` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/2/sign` | cc | `madhya.20.316` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/3/sign` | cc | `adi.5.74-75` | ? | semantic_range | closed | admitted_manifest |
| `scenes/0/scene/parts/3/who/0/sign` | cc | `adi.6.7` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/4/sign` | cc | `adi.2.70` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/4/who/0/sign` | cc | `madhya.20.298` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/5/sign` | cc | `adi.4.96-97` | ? | semantic_range | closed | admitted_manifest |
| `scenes/0/scene/parts/6/sign` | cc | `adi.4.79` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/6/who/0/sign` | cc | `madhya.8.165` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/6/who/1/sign` | cc | `adi.7.17` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/7/sign` | cc | `adi.7.116` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/8/sign` | cc | `madhya.20.373` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/8/who/0/sign` | cc | `madhya.20.371` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/8/who/1/sign` | cc | `adi.1.67` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/9/sign` | cc | `madhya.22.11` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/9/who/0/sign` | cc | `adi.1.38` | ? | single | closed | admitted_manifest |
| `scenes/0/scene/parts/10/sign` | cc | `adi.1.81` | ? | single | closed | admitted_manifest |
| `scenes/4/scene/sign` | cc | `adi.1.4` | ? | single | closed | admitted_manifest |
| `scenes/5/scene/parts/1/sign` | cc | `adi.10.7` | ? | single | closed | admitted_manifest |
| `scenes/8/scene/parts/0/sign` | cc | `adi.4.40` | ? | single | closed | admitted_manifest |
| `scenes/9/scene/parts/1/sign` | cc | `madhya.17.131` | ? | single | closed | admitted_manifest |
| `scenes/9/scene/parts/2/sign` | cc | `madhya.8.256` | ? | single | closed | admitted_manifest |
| `scenes/11/scene/sign` | cc | `madhya.8.282` | ? | single | closed | admitted_manifest |
| `scenes/12/scene/sign` | cc | `adi.12.92` | ? | single | closed | admitted_manifest |
| `scenes/16/scene/parts/1/sign` | sb | `8.5.23` | purport | single | closed | closed |
| `scenes/17/scene/parts/0/sign` | cc | `madhya.25.277` | ? | single | closed | admitted_manifest |
| `scenes/19/scene/parts/0/sign` | cc | `antya.5.88` | ? | single | closed | closed |
| `scenes/20/scene/parts/0/sign` | cc | `antya.6.292` | ? | single | closed | closed |
| `scenes/21/scene/parts/1/sign` | sb | `11.5.38-40` | ? | exact_merged | closed | closed |
| `scenes/21/scene/parts/2/sign` | sb | `11.5.38-40` | purport | exact_merged | closed | closed |
| `scenes/22/scene/parts/1/sign` | sb | `1.18.7` | purport | not_checked_exact_group | closed | closed |
| `scenes/22/scene/parts/3/sign` | cc | `antya.7.12` | purport | single | closed | closed |
| `scenes/25/scene/parts/1/sign` | sb | `12.3.51` | ? | single | closed | closed |
| `scenes/25/scene/parts/1/who/sign` | sb | `11.24.12` | ? | single | closed | closed |
| `scenes/25/scene/parts/2/sign` | sb | `2.2.24` | ? | not_checked_exact_group | closed | closed |
| `scenes/25/scene/parts/2/who/sign` | sb | `2.2.24` | ? | not_checked_exact_group | closed | closed |
| `scenes/25/scene/parts/3/sign` | sb | `2.2.25` | ? | not_checked_exact_group | closed | closed |
| `scenes/25/scene/parts/3/who/sign` | sb | `2.2.24` | purport | not_checked_exact_group | closed | closed |
| `scenes/25/scene/parts/4/sign` | sb | `2.2.25` | ? | not_checked_exact_group | closed | closed |
| `scenes/25/scene/parts/4/who/sign` | sb | `2.2.25` | ? | not_checked_exact_group | closed | closed |
| `scenes/25/scene/parts/5/sign` | sb | `2.2.27` | ? | not_checked_exact_group | closed | closed |
| `scenes/25/scene/parts/5/who/sign` | sb | `2.5.39` | ? | not_checked_exact_group | closed | closed |
| `scenes/25/scene/parts/6/sign` | sb | `6.16.37` | ? | single | closed | closed |
| `scenes/25/scene/parts/7/sign` | cc | `madhya.21.50` | ? | single | closed | admitted_manifest |
| `scenes/25/scene/parts/7/who/sign` | cc | `adi.5.51` | ? | single | closed | admitted_manifest |
| `scenes/25/scene/parts/8/sign` | sb | `10.28.15` | ? | single | closed | closed |
| `scenes/25/scene/parts/8/who/sign` | cc | `adi.5.38` | ? | single | closed | admitted_manifest |
| `scenes/25/scene/parts/10/sign` | sb | `2.9.13` | ? | not_checked_exact_group | closed | closed |
| `scenes/25/scene/parts/10/who/sign` | sb | `3.15.14` | ? | single | closed | closed |
| `scenes/25/scene/parts/11/who/sign` | sb | `5.19.8` | ? | single | closed | closed |
| `scenes/26/scene/parts/2/sign` | sb | `10.28.14` | ? | single | closed | closed |
| `scenes/26/scene/parts/5/sign` | cc | `adi.5.9` | ? | single | closed | admitted_manifest |
| `scenes/27/scene/parts/1/sign` | sb | `5.18.35` | ? | single | closed | closed |
| `scenes/27/scene/parts/2/sign` | sb | `11.5.32` | ? | single | closed | closed |
| `scenes/28/scene/parts/1/sign` | cc | `adi.9.33` | ? | single | closed | admitted_manifest |
| `scenes/28/scene/parts/2/sign` | cc | `adi.9.34` | ? | single | closed | admitted_manifest |
| `scenes/28/scene/parts/4/sign` | cc | `adi.9.36` | ? | single | closed | admitted_manifest |
| `scenes/34/scene/parts/2/sign` | sb | `10.87.33` | purport | single | closed | closed |
| `scenes/34/scene/parts/4/sign` | cc | `adi.1.46` | purport | single | closed | admitted_manifest |
| `scenes/36/scene/beats/0/sign` | cc | `adi.13.32` | purport | single | closed | admitted_manifest |
| `scenes/36/scene/beats/11/sign` | cc | `adi.1.46` | purport | single | closed | admitted_manifest |
| `scenes/36/scene/beats/19/sign` | sb | `2.9.43` | purport | not_checked_exact_group | closed | closed |
| `scenes/36/scene/whole/sign` | bg | `@introduction` | intro | prose_candidate | admitted_manifest | admitted_manifest |
| `scenes/37/scene/sign` | cc | `madhya.22.128` | ? | single | closed | admitted_manifest |
| `scenes/38/scene/parts/0/sign` | cc | `madhya.20.6` | purport | single | closed | admitted_manifest |
| `scenes/38/scene/parts/1/sign` | cc | `adi.7.24` | purport | single | closed | admitted_manifest |
| `scenes/40/scene/rows/0/quotes/0/sign` | cc | `madhya.7.128` | ? | single | closed | admitted_manifest |
| `scenes/40/scene/rows/0/quotes/1/sign` | cc | `adi.1.44` | purport | single | closed | admitted_manifest |
| `scenes/40/scene/rows/1/quotes/0/sign` | cc | `adi.10.147` | ? | single | closed | admitted_manifest |
| `scenes/40/scene/rows/1/quotes/1/sign` | cc | `antya.2.169` | ? | single | closed | closed |
| `scenes/41/scene/parts/0/sign` | sb | `9.4.68` | ? | single | closed | closed |
| `scenes/41/scene/parts/1/sign` | sb | `9.4.63` | ? | single | closed | closed |
| `scenes/41/scene/parts/2/sign` | sb | `9.4.66` | ? | single | closed | closed |
| `scenes/42/scene/rows/0/quote/sign` | cc | `adi.10.85` | purport | single | closed | admitted_manifest |
| `scenes/47/scene/parts/2/sign` | cc | `adi.9.38` | ? | single | closed | admitted_manifest |
| `scenes/47/scene/parts/3/sign` | cc | `adi.9.39` | ? | single | closed | admitted_manifest |
| `scenes/48/scene/ways/0/more/sign` | sb | `4.30.37` | purport | single | closed | closed |
| `scenes/48/scene/ways/1/more/sign` | sb | `4.30.37` | purport | single | closed | closed |
| `scenes/48/scene/note/sign` | cc | `adi.8.25` | purport | single | closed | admitted_manifest |
| `scenes/49/scene/quotes/0/sign` | cc | `madhya.23.18-19` | ? | exact_merged | closed | admitted_manifest |
| `scenes/50/scene/quotes/0/sign` | cc | `adi.7.22` | ? | single | closed | admitted_manifest |
| `scenes/50/scene/quotes/1/sign` | cc | `adi.7.22` | purport | single | closed | admitted_manifest |
| `scenes/58/scene/parts/0/sign` | sb | `1.17.24` | ? | not_checked_exact_group | closed | closed |
| `scenes/58/scene/parts/1/sign` | sb | `1.17.24` | ? | not_checked_exact_group | closed | closed |
| `scenes/58/scene/parts/2/sign` | sb | `4.26.5` | purport | single | closed | closed |
| `scenes/59/scene/items/0/sign` | cc | `adi.17.22` | ? | single | closed | admitted_manifest |
| `scenes/59/scene/items/1/sign` | sb | `1.3.40` | purport | not_checked_exact_group | closed | closed |
| `scenes/59/scene/items/2/sign` | cc | `adi.5.226` | purport | single | closed | admitted_manifest |
| `scenes/59/scene/items/3/sign` | cc | `antya.11.20` | purport | single | closed | closed |
| `scenes/59/scene/items/4/sign` | cc | `adi.1.45` | ? | single | closed | admitted_manifest |
| `scenes/59/scene/items/5/sign` | cc | `madhya.16.281` | purport | single | closed | admitted_manifest |
| `scenes/61/scene/quote/sign` | cc | `madhya.23.39` | ? | single | closed | admitted_manifest |
| `scenes/62/scene/rows/0/also/0/sign` | cc | `madhya.14.216` | ? | single | closed | admitted_manifest |
| `scenes/62/scene/rows/0/also/1/sign` | cc | `adi.10.8` | purport | single | closed | admitted_manifest |
| `scenes/62/scene/rows/1/also/1/sign` | cc | `antya.11.25` | purport | single | closed | closed |
| `scenes/63/scene/steps/1/sign` | sb | `10.8.48` | purport | single | closed | closed |
| `scenes/63/scene/steps/3/sign` | sb | `10.33.6` | ? | single | closed | closed |
| `scenes/63/scene/steps/5/sign` | cc | `adi.7.9` | ? | single | closed | admitted_manifest |
| `scenes/64/scene/rows/1/quote/sign` | cc | `adi.7.73` | purport | single | closed | admitted_manifest |
| `scenes/65/scene/steps/1/sign` | sb | `6.2.19` | ? | single | closed | closed |
| `scenes/65/scene/steps/5/sign` | cc | `adi.8.31` | purport | single | closed | admitted_manifest |
| `scenes/66/scene/rows/1/quote/sign` | cc | `madhya.23.8` | ? | single | closed | admitted_manifest |
| `scenes/66/scene/rows/2/quote/sign` | sb | `11.14.15` | ? | single | closed | closed |
| `scenes/66/scene/rows/4/quote/sign` | sb | `10.47.61` | ? | single | closed | closed |
| `scenes/67/scene/rows/0/quotes/1/sign` | cc | `madhya.8.286` | ? | single | closed | admitted_manifest |
| `scenes/67/scene/rows/0/quotes/2/sign` | cc | `madhya.8.282` | purport | single | closed | admitted_manifest |
| `scenes/67/scene/rows/1/quotes/1/sign` | cc | `madhya.20.397` | purport | single | closed | admitted_manifest |
| `scenes/68/scene/quotes/0/sign` | cc | `adi.15.22` | purport | single | closed | admitted_manifest |
| `scenes/68/scene/quotes/1/sign` | cc | `adi.9.37` | ? | single | closed | admitted_manifest |
| `scenes/68/scene/quotes/2/sign` | sb | `7.9.44` | ? | single | closed | closed |
| `scenes/69/scene/quotes/0/sign` | cc | `adi.1.5` | ? | single | closed | admitted_manifest |
| `scenes/70/scene/quotes/0/sign` | cc | `adi.3.78` | purport | single | closed | admitted_manifest |
| `scenes/70/scene/quotes/1/sign` | cc | `madhya.19.132` | purport | single | closed | admitted_manifest |
| `scenes/70/scene/quotes/2/sign` | cc | `madhya.5.113` | purport | single | closed | admitted_manifest |
| `scenes/71/scene/steps/0/quotes/0/sign` | sb | `1.3.28` | ? | not_checked_exact_group | closed | closed |
| `scenes/71/scene/steps/1/quotes/0/sign` | sb | `4.21.44` | purport | single | closed | closed |
| `scenes/71/scene/steps/3/quotes/0/sign` | bg | `2.23` | ? | single | admitted_manifest | admitted_manifest |
| `scenes/71/scene/steps/3/quotes/1/sign` | bg | `2.12` | ? | single | admitted_manifest | admitted_manifest |
| `scenes/71/scene/steps/4/quotes/0/sign` | sb | `4.28.54` | purport | single | closed | closed |
| `scenes/71/scene/steps/4/quotes/1/sign` | sb | `4.29.65` | purport | single | closed | closed |
| `proofs/0/items/0/sign` | cc | `adi.4.68` | ? | single | closed | admitted_manifest |
| `proofs/0/items/1/sign` | cc | `adi.4.69` | ? | single | closed | admitted_manifest |
| `proofs/1/items/0/sign` | cc | `madhya.22.129` | ? | single | closed | admitted_manifest |
| `proofs/2/items/1/sign` | cc | `adi.7.25` | ? | single | closed | admitted_manifest |
| `proofs/2/items/3/sign` | sb | `4.22.42` | purport | single | closed | closed |
| `proofs/3/items/0/sign` | cc | `antya.2.14` | purport | single | closed | closed |
| `proofs/4/items/0/sign` | cc | `madhya.11.96` | purport | single | closed | admitted_manifest |
| `proofs/5/items/0/sign` | cc | `adi.4.41` | purport | single | closed | admitted_manifest |
| `proofs/6/items/0/sign` | cc | `adi.1.63` | ? | single | closed | admitted_manifest |
| `proofs/7/items/0/sign` | cc | `madhya.18.37` | ? | single | closed | admitted_manifest |
| `proofs/8/items/0/sign` | cc | `madhya.19.151` | ? | single | closed | admitted_manifest |
| `proofs/8/items/1/sign` | cc | `madhya.5.96` | ? | single | closed | admitted_manifest |
| `proofs/9/items/0/sign` | cc | `madhya.18.11` | ? | single | closed | admitted_manifest |
| `proofs/10/items/0/sign` | cc | `madhya.23.14-15` | ? | exact_merged | closed | admitted_manifest |
| `proofs/11/items/0/sign` | cc | `adi.17.212` | purport | single | closed | admitted_manifest |
| `proofs/12/items/0/sign` | cc | `madhya.7.69` | purport | single | closed | admitted_manifest |
| `proofs/13/items/0/sign` | cc | `madhya.17.45` | purport | single | closed | admitted_manifest |
| `proofs/13/items/1/sign` | cc | `adi.17.22` | ? | single | closed | admitted_manifest |
| `proofs/14/items/0/sign` | cc | `madhya.8.162` | ? | single | closed | admitted_manifest |
| `proofs/14/items/1/sign` | cc | `madhya.8.165` | ? | single | closed | admitted_manifest |
| `proofs/14/items/2/sign` | cc | `madhya.8.143` | ? | single | closed | admitted_manifest |
| `proofs/15/items/0/sign` | sb | `3.28.18` | purport | single | closed | closed |
| `proofs/16/items/1/sign` | cc | `antya.7.12` | ? | single | closed | closed |
| `proofs/17/items/0/sign` | cc | `adi.2.120` | ? | single | closed | admitted_manifest |
| `proofs/17/items/1/sign` | cc | `antya.3.52` | purport | single | closed | closed |
| `proofs/18/items/0/sign` | cc | `antya.7.12` | ? | single | closed | closed |
| `proofs/18/items/1/sign` | cc | `antya.3.50` | purport | single | closed | closed |
| `plot/parts/0/more/0/sign` | cc | `madhya.19.154` | ? | single | closed | admitted_manifest |
