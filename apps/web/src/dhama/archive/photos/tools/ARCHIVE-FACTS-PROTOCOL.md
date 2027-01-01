# CT14/CT08 metadata facts and derivative geometry (offline projection only)

This is a service prototype, not a production catalogue or publication. It uses only previously available textual manifests and documented source claims for 216 CT14 and 202 CT08-007–208 records. The browser server renders neutral SVG rectangles of the claimed dimensions. It never accesses photographs, asset storage, external source links, or rights systems. The projected files may contain public metadata, so keep them outside Git; only generator, tests, and prototype are committed.

## Reproduce

Use the existing local JSON metadata exports:
- have.json from foto-data 28d5fe056295a004bde9622a497073b1410d4f6f
- cut.json from foto-cut e6dbd44a9e4e01faa8a39598764c73b946fa9ecf
- bbt-ct-portfolio-metadata.json from the service audit branch at 3dd4c453807f27d347709258b9b23cdab0c65269.

```sh
T=apps/web/src/dhama/archive/photos/tools
TMP="$(mktemp -d)"
H=/path/to/have.json
C=/path/to/cut.json
B=/path/to/bbt-ct-portfolio-metadata.json
python3 -B "$T/test_projection.py" --have "$H" --cut "$C" --bbt "$B"
for GEN in have cut2; do
  python3 -B "$T/project_archive_facts.py" --have "$H" --cut "$C" --bbt "$B" --generation "$GEN" --out "$TMP/$GEN"
done
python3 -B "$T/project_archive_facts.py" --generation synthetic --out "$TMP/synthetic"
node "$T/test_archive_facts.cjs" "$TMP/have" "$TMP/cut2" "$TMP/synthetic"
```

Use existing Playwright/WebKit if available. Source links are stored as metadata and shown as plain source labels/data attributes; no automatic external request.

## Evidence separation and exact geometry

- Each field has value, scope, source, and for date an explicit precision. CT14-001–216: scanning journal printed line48; CT08-007–208: line21. Place New York/Paris, 1976 year, group photographer label Visakha/Murali Vadana. These are series-range claims, not independently verified per-frame authors or exact days. All418 individual photographer fields are null. CT14-050 identity conflict remains hold; no individual attribution imported. No fake date or permission.
- 35 existing individually verified BBT text-card IDs are included only as separate master dimension claims with reported size, not actual bytes or derivative geometry. No object availability established. Source references bind scope and exact code range; cross-range/group/geometry substitutions fail closed in hydration even when shard digest is recalculated.
- Source dimensions are not substituted for derivative dimensions. Manifest generation `have` or `cut2` must be explicit; index version and shard digests bind the selected facts/geometry. The selected small width/height reserve tile height; selected full dimensions are checked against the neutral decoded rectangle. The fixture does not assert which generation is live. 418/418 exact profiles per generation (836 comparisons), 289/214 distinct geometry profiles. CT08-017 small old420×524→cut2 420×672 yields mobile fixture height216→277; CT14-070 small old719×420→cut2 656×420. No actual media acquired.
- Geometry profiles are deduplicated and referenced by ordinal, while source/attribution remain separate in digested shard facts. Other existing synthetic indices without archiveFacts still work. Real whole-archive geometry availability and production integration remain open.
- 6 actual metadata-projection scenarios (2 generations ×390/820/1440), 3 separate synthetic individual/group/month/day/unknown cases, and 4 corrupted group/profile/scope/decoded-dimensions scenarios. Compound search, exact selected dimensions, resize, 200% caption clipping, modal source labels, foreign direct hash and filter restored. A wrong decoded geometry produces Retry without pretending the current source matches.
- Still separate: actual record-specific historical captions and permissions, full 19,321/40k geometry coverage, actual R2/current generation/bytes and cache, Apple visual and physical iOS/VoiceOver, official §10. The source facts and neutral rectangles are not proof of any specific uploaded asset.

