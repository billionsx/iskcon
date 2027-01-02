# Native links and bounded no-JS fallback (service model)

This introduces an **opt-in, isolated test mode**, activated by `<html data-native-links>` from the loopback harness. The previous model remains the default. Neither production page nor Worker, SEO, #58 or data is changed.

## Reproduce

```sh
T=apps/web/src/dhama/archive/photos/tools
TMP="$(mktemp -d)"
python3 -B "$T/make_wide_fixture.py" --out "$TMP/wide"
node "$T/test_native_links.cjs" "$TMP/wide"
```

Existing Python/Node/Playwright/WebKit only. Loopback serves synthetic 40k metadata and neutral SVG rectangles. The test server simulates the **proposed** GET detail fallback `/archive?photo=CODE&…#CODE`: a fragment alone never reaches a server. It returns 12 links on first page (not 40k), or a single full image and a back-to-archive link for one known code. No-JS means browsing that limited slice and opening linked details, not whole-catalogue search or history-aware virtualization. Query/filter in the URL is retained; the no-JS slice is unfiltered and explicitly labelled. This is not a proposal to add a live route without Claude.

- Native `a[href]` in the virtual window. Ordinary unmodified activation opens the modal in place. Modified activations are not prevented by application; copied href resolves the same exact code in a separate tab without opener state. Tested four synthetic modifier events (Ctrl/Meta/Shift/Alt), intercepted by the test harness only, and a real separate tab navigation using the copied href. Physical context menu, browser tab policy and long press remain untested.
- Roving focus inside a labelled region, one real anchor with tabindex=0. Tab from search enters current anchor, arrows/Home/End remount and focus the target, Enter uses native link activation. After gallery is a real next-region link; Tab leaves, Shift+Tab re-enters the same anchor. The model deliberately does **not** mimic #58's all-tile sequential Tab + More semantics across the entire 40k rows. Claude must choose the accessible production traversal and validate with VoiceOver.
- On modal close, restore actual opening link instead of the generic virtual grid focus, even after selected frame changes or viewport resize. On initial delayed index, if user is focused on one of 12 static links, preserve the same code on client handoff. Static fallback remains useful until verified index; then hide it without keeping thousands of nodes.
- 6 native-link and 6 JS-disabled scenarios RU/EN×390/820/1440, plus 1 delayed index focus handoff. Verified 12 initial links, no index/shard requests with JS disabled, one synthetic full response on native detail; actual browser Back restores list and query. Virtualized final code, modifier bypass, separate tab, keyboard End/ArrowLeft/Enter, modal ArrowRight/Escape, resized opener, Tab/Shift+Tab exit, 0 JS/external. Test asserts bounded current live set ≤40 (observed 10–14 at final sampled states). Prior startup test remains on default mode. 
- New URL query `photo` must be synchronized with direct hash and deployment route, including canonical/old addresses, only after a real server implementation is approved. The fixture cannot establish real full-object availability. Static first-page thumbnails may overlap later virtual requests; real cache/handoff/network budget not measured. No original links beyond the synthetic full route; source/rights/manifest validation and accessibility/Apple/site acceptance remain separate.

Do not import fixture HTML/server into production. See [ACCEPTANCE-BOUNDARY](ACCEPTANCE-BOUNDARY.md).
