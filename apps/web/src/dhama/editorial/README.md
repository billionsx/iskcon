# Editorial dāsa pilot — no public route

A first migration pilot for the material still on iskcone.com. This is a separate read-only editorial article, not the private, user-editable NoteDetail feature. Its source page was absent from the old dāsa catalogue but present in the old sitemap.

The source article was checked on 30 December 2026, HTTP 200. The record ID and HTML digest in `pilot-dasa.json` identify the captured source. Nine original Russian paragraphs, one single line break and the article's date (20 July 2021) are preserved. The source's all-italic presentation is a visual style, not a change to the words. The text record has no article-specific pictures, video or audio. Shared Tilda navigation and logos are not article media: reuse the Mahābhāva global/local navigation and footer rather than copying them.

Run a preview outside the live output tree:

```sh
bun apps/web/src/dhama/editorial/build-preview.ts /tmp/dasa-preview
```

This is deliberately noindex and outside Vite, routes and sitemap: no redirect should point to it. The only present translation is the Russian original. Do not make up placeholder translations or language links; verify English, Hindi and Bengali against the original, preserving voice and content before they are opened.

The preview uses `standard.css`, `menu/menu.css`, `menu/menu.ts` and `menu/menu.client.js`. It does not claim full iOS 27.3.1 conformance. Static generated-HTML checks pass for title, nine exact paragraphs, date, one H1, noindex and absence of false alternates. Visual and interaction testing at the three widths is still required. Local WebKit 26.5 could not launch because GTK4 and graphene libraries were unavailable; no browser pass is claimed. Once the editorial catalogue is ready, register its address and adjacent pages through the existing shared site page/menu and language machinery, add verified share metadata/assets, SSR and sitemap, run all checks, then validate the new URL and only then mark the old redirect ready. Preserve the white theme and private Notes feature unchanged.
