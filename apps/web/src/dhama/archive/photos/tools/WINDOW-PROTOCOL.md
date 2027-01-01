# Bounded-window protocol fixture (development only)

This is a deliberately isolated HTML/HTTP experiment. It is **not** the archive page, is not imported by any production entry, and is not a publication, design approval, or permission to use media. It does not read the site catalogue: the generator creates artificial codes, cities, dates, names and neutral placeholder metadata. The browser server emits only colored SVG rectangles, never real files or remote URLs. Do not commit the generated indexes, shards or real exports.

## Reproduce

Prerequisites: Python 3, Node.js and an existing Playwright installation with its WebKit browser. No application build or dependency changes are required. If Playwright is not available through normal Node resolution, set `PLAYWRIGHT_MODULE` to an already installed module path; use its existing browser location/environment.

```sh
T=apps/web/src/dhama/archive/photos/tools
TMP="$(mktemp -d)"
for N in 19321 40000; do
  python3 -B "$T/make_window_fixture.py" --count "$N" --out "$TMP/$N"
  node "$T/test_window_protocol.cjs" "$TMP/$N"
done
```

The generator refuses outputs under a Git checkout. Tests require an explicit directory containing synthetic `fixture-info.json`; they do not fetch real media. Nonzero exit means a scenario failed. The artificial dataset uses contiguous group spans to exercise the compact representation; highly fragmented groups can enlarge the index considerably, so measure the actual metadata distribution before integration.

## Protocol exercised

- Compact schema/version, exact ordinal coverage, spans and opaque codes; one index at startup, only the shard(s) of the visible window. The Python generator uses the existing `compact_index.py` and verifies exact roundtrip.
- At most 24 live tile nodes. Direct links in the middle/end of a series or global catalogue select the exact code and group; closing returns to that tile. A full code lookup is exact and case-normalized; opaque code, ordinary code, numeric prefix and unknown code are not merged by substring.
- Each shard is checked against its expected version, number and SHA-256 of the decompressed response; the row's code and exact group tuple are also checked before display. A version mismatch or substituted shard is rejected, not rendered as another photograph. A correct retry can recover.
- At most four simultaneous shard fetches; in-flight requests deduplicated, LRU cache at most eight verified shards. Late results from old filter epochs may populate only the validated cache, never the current tiles. Obsolete queued jobs are dropped. The fixture includes a group spanning four shards and a second queued group; the harness delays responses, switches filters quickly, and checks the final exact code.
- Browser tests examine 390/820/1440 synthetic viewports. A separate earlier window experiment examined resizing, keyboard navigation and Back/Forward, but this combined fixture is not a replacement for the full production acceptance matrix.

## Still prototype / required before integration

Continuous scroll virtualization, production focus/scroll/history transitions, complete locale/Apple visual standards, actual low-bandwidth and physical device behavior, rights and native media verification, retry/release strategy for independently cached versions, worker/asset cache semantics, and all project acceptance gates must be implemented and accepted separately. No claim about measured heap, FPS, full catalogue availability, or site readiness. Real source/derivative files must remain governed by their separate validation and permission workflow. The test code has no production import; do not copy it blindly into the client bundle.
