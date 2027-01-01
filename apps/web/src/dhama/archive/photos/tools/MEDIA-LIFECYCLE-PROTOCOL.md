# Compact viewer image lifecycle (offline synthetic fixture)

Extends DIALOG-NAV-PROTOCOL.md; this still is a development fixture and does not modify #58, production, or rights. The synthetic server serves neutral SVG rectangles, explicit HTTP errors, HTML, malformed bytes, and controlled delays. It never requests a real photograph, audio or network service.

## Reproduce

```sh
T=apps/web/src/dhama/archive/photos/tools
TMP="$(mktemp -d)"
python3 -B "$T/make_wide_fixture.py" --out "$TMP/wide"
node "$T/test_media_lifecycle.cjs" "$TMP/wide"
node "$T/test_dialog_nav.cjs" "$TMP/wide"
```

Use an existing Playwright/WebKit via PLAYWRIGHT_MODULE if necessary. To reproduce the original broken state (one baseline 404), obtain the previous *fixture HTML only* from commit 958467e2 and pass its local path as `--baseline /path/to/old.html`. No real data is generated or committed.

## Tested behavior

- Metadata readiness is separate from image readiness. No prior image or false availability remains after failure. A pending image is detached from the displayed DOM; it replaces the visible image only when its native decode succeeds and its request is still the current frame. The status region is localized and aria-busy tracks pending/error/ready.
- HTTP 404, a 200 HTML response, corrupt bytes, ten-second timeout and wrong metadata shard produce explicit error state with accessible Retry. Metadata failure requests no photograph until the corrected shard arrives; retry reuses a verified shard when possible. A failed retry does not schedule a loop.
- Retry operates in-place, preserves code, query, hash, counter and history length. Before hiding a focused Retry control, focus is moved to Close; Escape returns to the opening virtual grid code and filter. Retry is min44px and visible on keyboard focus. Double activation while pending is ignored.
- Epoch plus exact candidate-instance guards reject stale decode success/error after rapid navigation and after closing/reopening the same code. Old promise resolution cannot mutate another frame or a subsequent open of the same frame. Synthetic delayed decode is deliberately controlled by the harness, not a claim about physical network latency or R2.
- A timeout can share an already active browser request on explicit retry; no cache-buster or automated retry is introduced.

Matrix: 404/HTML ×RU/EN ×390/820/1440 (12); metadata retry ×3; delayed success/error ×3 (6); close/reopen with late error ×3; one corrupted payload, one timeout, one double retry = 27. Updated navigation harness waits for image ready in addition to caption ready; 12 cases verify unchanged controls/history/focus. No camera data, licensed media, real dimensions, or real origin byte verification.

Still separate: actual source/crop/dimensions/provenance, original link and individual rights, physical iOS, VoiceOver, Apple visual acceptance, real delivery/cache/availability, production integration, full §10. Do not import this HTML or tests into production.

