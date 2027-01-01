# Search compatibility and pre-index input (offline fixture only)

This is an addition to VIRTUAL-COMPACT-PROTOCOL.md. It remains a service prototype, not a production page, release, or permission to show media. Only artificial indices and neutral SVG rectangles are used. No real images, rights data or source files are included.

## Reproduce

With existing Playwright/WebKit and Python 3, from the repository root:
```sh
T=apps/web/src/dhama/archive/photos/tools
TMP="$(mktemp -d)"
python3 -B "$T/make_window_fixture.py" --count 19321 --out "$TMP/19321"
python3 -B "$T/make_window_fixture.py" --count 40000 --out "$TMP/40000"
node "$T/test_excluded_filter.cjs" "$TMP/19321" "$TMP/40000"
python3 -B "$T/make_wide_fixture.py" --out "$TMP/wide"
node "$T/test_search_wide.cjs" "$TMP/wide"
```
Set PLAYWRIGHT_MODULE and the already installed browser location if needed. Generated files stay outside Git. The wide fixture uses lexical example labels, not historical claims.

## Checked behavior

- A deep link to a photo outside the active query opens that photo without changing the filtered grid or scrolling to a far-off ordinal. Close restores the input, browser Back leaves the archive and Forward keeps the search. This mirrors the current #58 filter behavior; no production files changed. 19,321 and 40,000 synthetic entries, three widths, two query types.
- Exact identity is preferred before aliases; explicit family+series+frame is parsed independently from place, year and photographer terms. Short frame tokens preserve the existing explicit-prefix semantics; exact three-digit frames do not match opaque longer codes. Bare numeric year and full ISO date/month constrain date, numeric frame terms are exact. Multiple text terms may match different metadata fields. Group aliases are limited to the known New York and Viśākhā labels; no inferred translations for other places or authors.
- The compact encoder accepts two- or three-digit family prefixes as spans. Original symbols and order are preserved: BN89 and BN089 remain distinct if both exist, exact prefix takes precedence, and long opaque identifiers remain opaque. This is a backward-compatible span representation, not a remapping of the real catalogue.
- Input before the awaited index response is tracked, including deliberate clearing. Existing URL parameters/hash and history state are preserved; no reversion to an earlier query.
- New synthetic wide fixture roundtrips 40,000; 23 query cases ×3 widths, keyboard open/close ×3, 4 early-input cases ×3. Existing outside-filter fixture verifies 12 scenarios on final candidate. Empty results clear unmounted aria-activedescendant.
- Still requires production integration of per-record provenance, derivative dimensions/current-generation metadata, dialog navigation/gesture parity, physical iOS, screen reader, full Apple/site acceptance and actual permissions/availability. No performance or deployment claim.

