# CT14-094 ↔ Buddhimanta: offline pilot
Status: **pending source acceptance**. Nothing here is imported by the published photo archive or disciples catalogue. The only identity relation is the one recorded in `people-pilot.json`. The surviving attribution names Buddhimanta holding a mṛdaṅga in New York in July 1976 and supplies the exact CT14-094 image code; it is a saved republication, not the original Lotus Imprints URL (which now redirects). The film journal row 48 supports city/year, and the Krishna.com B list supports the identity. Neither proves a day. Do not infer another person from SPFPP_0797; do not infer a photographed person from a photographer credit. The additional CT87-162 caption naming Pradyumna is outside the current 56 films and is not a candidate here.
 
The test runs the existing locally built archive's HTML/JS with a test-only response overlay and synthetic image responses, never actual images; the disciple profile is a minimal anchor fixture, not the live profile. In normal (pending) mode the link and search result are absent; a copy marked accepted is injected only inside the test. The test validates canonical RU/EN anchors, search, navigation, Back/Forward, exact source, focus return, and absence on adjacent frames. It never changes the generated assets.
 
Run from a checkout containing the previous event/caption branch:
 
```sh
cd apps/web
bun src/dhama/archive/photos/build.ts /tmp/photo-pilot-dist
node src/dhama/archive/photos/tools/people-pilot.test.cjs /tmp/photo-pilot-dist
```
 
Playwright WebKit needs to be installed. The optional PLAYWRIGHT_MODULE and PLAYWRIGHT_BROWSERS_PATH environment variables select an existing local installation. No service, media or internet access is required; all requests except the local fixture are blocked.
