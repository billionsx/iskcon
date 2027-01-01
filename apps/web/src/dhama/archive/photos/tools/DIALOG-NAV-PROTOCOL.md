# Dialog navigation compatibility (offline fixture only)

Extends SEARCH-COMPAT-PROTOCOL.md. The viewport, archive data, artwork and controls are synthetic; this remains a development prototype, not a production page or an Apple visual acceptance.

## Reproduce

```sh
T=apps/web/src/dhama/archive/photos/tools
TMP="$(mktemp -d)"
python3 -B "$T/make_wide_fixture.py" --out "$TMP/wide"
node "$T/test_dialog_nav.cjs" "$TMP/wide"
```

Use an existing Playwright/WebKit, optionally via PLAYWRIGHT_MODULE. No network other than the test loopback server; no image files, audio, source catalogues or real rights data. Generated fixtures remain outside Git.

## Behavior modeled to match #58 navigation

- Prev/Next controls, keyboard Left/Right, horizontal synthetic touch gesture and first/last boundaries. A vertical gesture or cancelled gesture does not navigate. Disabled focused controls pass focus to the other direction, or Close when no direction is available. Tab wraps only visible enabled dialog buttons.
- As in #58, use the filtered list while the displayed record belongs to that list, otherwise the full list. Opening an out-of-filter deep link does not mutate the filter; entering a record in a one-result filter disables both arrows.
- A user-opened viewer adds exactly one history entry. Subsequent moves replace the current fragment, preserving query and other URL parameters/history state. Escape/Close/native Back restore the opening grid code and scroll coordinate, not the last viewed photo. Forward restores the last viewed detail without replacing the opener. Direct external hash does not own prior-page history; close retains query, and Back can leave the archive.
- Virtualization stores the opener coordinate and viewport dimensions, restores exact scroll within the same geometry when the opener remains visible, and reveals the opener after a genuine resize. Only bounded live rows are mounted. Background geometry is anchored to the opener, not the currently displayed later photo.
- A delayed shard delivering after a later frame has already resolved cannot overwrite the current caption/full placeholder. Repeated close/move while closing is guarded.
- 40,000 synthetic rows; 390/820/1440; four focused scenarios at each width (filtered edges/keys/swipes/history, large mid-list same-size and real viewport change, out-of-filter transition to one-record boundary, pending adjacent sharded detail). The fixture explicitly verifies delayed shard delivery after the final caption. Synthetic touch dispatch is not physical iOS testing.

Still separate: real per-record rights, provenance and date precision, current-generation derivative dimensions, real image decode/error/retry validation (synthetic lifecycle now covered in MEDIA-LIFECYCLE-PROTOCOL.md), visible attribution and original links, full production keyboard/accessibility gestures, Apple visual standard, screen reader, physical iOS, actual cache/asset availability, heap/FPS, and official release checks. Do not import this fixture or its tests into production.


