# World overview geometry

Natural Earth 1:110m land, v5.1.2, public domain (https://www.naturalearthdata.com/about/terms-of-use/). Exact source: https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_land.geojson (Git blob 04811d72fff2701ec67587e30ad8942675b511e3).

127 features, 128 rings, 4948 vertices after projection to 1440 × 720: x=round(4×(longitude+180)); y=round(4×(90−latitude)). Remove adjacent coincident vertices and the duplicate closing point; emit relative SVG path commands and evenodd fill. The shape is an approximate world overview, not street geography, political boundaries or geocoding. Pins are projected without rounding from the public API and never moved. Missing or overlapping points remain individually accessible in the list. No runtime network map resources.

## Offline acceptance fixture

From repository root, with existing Bun and Playwright dependencies:

```sh
out=$(mktemp -d)
bun apps/web/src/dhama/centres/build.ts "$out"
cp apps/web/public/iskcon.svg apps/web/public/favicon.svg "$out/"
CENTRES_DIST="$out" node tools/dhama/centres.browser.cjs
```

If Playwright lives in the existing app dependencies, set NODE_PATH accordingly. The fixture intercepts every request and supplies 107 synthetic center records, never calls a production API or actual geolocation. Optional CENTRES_SCREENSHOTS points to an already-created local directory. The new builder is deliberately not connected to Vite, the Worker, SEO, SITE_PAGES or shared language/menu files in this PR; these are Claude's acceptance integration.

