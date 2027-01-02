# Index startup and unknown address (offline prototype only)

The compact prototype previously discarded an unknown fragment in syncAddress and only assigned window.fatal when the initial index request failed. The new fixture uses localized, visible, aria-live initial status; 44px Retry with keyboard focus; one explicit request per activation (10s abort, no automatic retry). Rejects HTTP error, invalid JSON/HTML, malformed index schema/count/spans/digests and coverage before activation. No shard or image requests before validated index. Search entered or cleared during any failed/pending request remains, ref/hash retained; Back can leave the archive even before index readiness. Retry focus returns to search if still focused, not if moved elsewhere. No claim of trusted index authenticity: the immutable/version-bound production manifest remains a separate task.

Unknown CT/BN/W-shaped hash is retained verbatim with localized not-found status, no false frame selected. Foreign anchors remain unchanged without an incorrect error. Opening a valid frame while on an unknown hash pushes one entry and preserves that hash in the previous entry; Back/Escape restores it, Forward reopens the actual frame. Search, language and text-scale adjustments preserve non-photo hash, and use existing history state rather than replacing unrelated fields.

```sh
T=apps/web/src/dhama/archive/photos/tools
TMP="$(mktemp -d)"
python3 -B "$T/make_wide_fixture.py" --out "$TMP/wide"
node "$T/test_startup.cjs" "$TMP/wide"
```

WebKit, only synthetic neutral media and local metadata; 6 cases RU/EN ×390/820/1440 (404→invalid schema→held successful response, repeat via keyboard, both clear and changed search, no requests ahead of validation, unknown fragment before/after modal/history, foreign #archive); 1 HTML→timeout→recovery with out-of-filter direct link; 1 native Back before successful startup. These tests do not verify real R2, source data, product Apple compliance, actual HTTP/cache semantics, or physical iOS. No production code, real media, permissions, or catalog changed. See [ACCEPTANCE-BOUNDARY](ACCEPTANCE-BOUNDARY.md).
