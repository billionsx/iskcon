# SSR miniature handoff (synthetic network test)

Service prototype only. In opt-in native-link mode, SSR renders at most 12 links. Before hydration the original miniature may still be fetching. The old renderer created a new Image for each hydrated tile. Network test on localhost establishes a real duplicate on unfinished responses, not on every startup.

## Reproduce

```sh
T=apps/web/src/dhama/archive/photos/tools
TMP="$(mktemp -d)"
python3 -B "$T/make_wide_fixture.py" --out "$TMP/wide"
node "$T/test_ssr_handoff.cjs" "$TMP/wide"
# Optional: save previous fixture HTML from commit 87d6839a as $TMP/baseline.html
node "$T/test_ssr_handoff.cjs" "$TMP/wide" --baseline "$TMP/baseline.html"
```

Use existing Playwright/WebKit. No photo, production server, R2 or real media access. Each 390/820/1440 profile gets a fresh context under `Cache-Control: no-store` and `public,max-age=3600`, both with completed versus deliberately pending first 2 SSR responses; another tab in the same context under cacheable policy measures cross-tab reuse (not assumed). The harness counts actual server GETs by URL, exact DOM image instances and decoded images. It deliberately waits 500ms before releasing index and 200ms before releasing held thumbnails; this is controlled timing, not measured R2 or cellular latency.

## Evidence

- Settled baseline: previously decoded SSR images overlapping virtual window: 6/10/7 by width, each in both cache modes; 46 comparisons, **0 repeated GET**. WebKit reused same-document resources despite new image instances. Server total 10/15/12.
- Pending baseline: 2 repeated GETs per scenario, all 6 scenarios = **12 extra GETs**. Server total 12/17/14 instead of 10/15/12. Corrected model removes all 12 observed duplicates, exact original DOM img reused for 10/12/12 visible images, prior completed overlaps still 0 repeat. Identical final decode counts 10/15/12.
- Fresh context versus same-context separate-tab cacheable probe: second tab still made 10/15/12 server GETs under this harness. No claim of cross-tab cache reuse or cache hit rate; here “cacheable” means response policy, not proof of a warmed response. 
- No new requests for external resources and no exceptions in 15 network scenarios. Two additional native-mode regressions: pre-index q=BN175-006 yields exactly that code and correct URL/image; wrong SSR src is rejected (different element, correct code). No-JS and native link/keyboard/focus/early input regression tests are separate (test_native_links.cjs 13/13 and test_startup.cjs 8/8).

## Minimal change and limits

Capture at most 12 SSR img elements keyed by exact code before hiding fallback. Only after metadata hydration of the current epoch and exact matching code, reuse the original element **without assigning src again**. Require identical small path, no srcset/picture alternate source, no already failed decode, and if archiveFacts is present matching selected miniature width/height. Otherwise use ordinary new-image path. Entries consumed once; no long-lived image cache. SSR markup/no-JS link untouched, no changes to actual routes or CSS. No automatic retry loop or new external source; a failed/mismatched SSR object is not taken as valid. Reuse is limited to this startup transition, not a solution to all viewport rerenders and in-flight image reuse. Full actual source/derivative generation, network cache, decode correctness, memory/physical iOS and production service remain unverified. 
