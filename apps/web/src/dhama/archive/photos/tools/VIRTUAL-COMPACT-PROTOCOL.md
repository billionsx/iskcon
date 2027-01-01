# Virtual-scroll + compact-index prototype (offline fixture only)

This supplements WINDOW-PROTOCOL.md with automatic viewport-based virtualization, instead of discrete windows. It is deliberately isolated in tools; **not the photo archive implementation or a production entry**. It never uses real metadata, photography, rights data or external URLs. The harness verifies that every group comes from the artificial fixture generator and serves only neutral SVG rectangles on loopback.

## Reproduce from scratch

Use Python 3, Node and an already installed Playwright/WebKit (set `PLAYWRIGHT_MODULE` to an existing installation if needed). No application build or dependency changes.

```sh
T=apps/web/src/dhama/archive/photos/tools
TMP="$(mktemp -d)"
for N in 19321 40000; do
  python3 -B "$T/make_window_fixture.py" --count "$N" --out "$TMP/$N"
  node "$T/test_virtual_compact.cjs" "$TMP/$N"
done
```

Both inputs are synthetic. Keep temporary files outside Git. Harness exits nonzero if a scenario fails; no screenshots or generated metadata committed.

## What the fixture proves

- Virtual rows are laid out from synthetic varying aspect ratios and fixed/modeled caption height; prefix offsets and binary search determine the visible row window. A spacer maintains native scrolling and only a bounded overscan is mounted. While metadata is pending or faulty, reserved skeleton geometry stays in place. Images are requested only after validated metadata.
- Compact index is loaded once; only visible shard(s) are fetched, max four concurrent requests, cache max eight verified shards. Each response checks version, shard number, SHA-256 of decompressed bytes, exact code and group. Obsolete render epochs do not paint into a later viewport; incomplete/invalid metadata is visible as a localized error, not a wrong image.
- In each of 390/820/1440 viewports, the fixture checks cold middle code, close to same focused code, EN→RU switch, synthetic 200% text size, keyboard open, Back/Forward/Escape, and resize with text scale preserved. It also checks a delayed middle→last jump while old data is pending and after language change; stale-version and wrong-shard responses remain errors until corrected, then Retry hydrates the same code with unchanged scroll geometry.
- The active code is protected while reflow changes column count: scroll handlers must not retarget it using old row geometry. The explicit regression is 40k 820→390 at 200% text after history navigation. Language preference remains current across Back/Forward rather than silently reverting; the URL is updated to match.
- The previous standalone fixture tested continuous wheel/scrollbar jumps and keyboard navigation over varying rows. This supplement tests compact metadata integration and history/error/language paths; it does not replace the standalone scroll stress or full site acceptance.

## Not accepted for production

The mock uses modeled aspect ratios and fixed caption line boxes, not real image-dimension metadata; production needs stable or measured image/caption heights, real localized labels without clipping at larger text sizes, and a robust anchor correction if estimates change. The test language switch localizes fixture UI only. CSS 200% is not physical Safari zoom. Screen reader, all keyboard/gesture paths, physical iOS, Apple visual standard, cache invalidation, full worker release/gates, real asset size/quality/rights and heap/FPS remain separate acceptance requirements. Do not import this HTML or test harness into the app bundle. No request or output certifies publication or available media.
