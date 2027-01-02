# Local bibliographic video catalogue (closed)

Source of truth: `docs/chatgpt/video/catalog.psv` and `provenance.jsonl`. This module is an offline preview only. It is not imported by the application, has no route and must not be added to navigation, sitemap or deployed static assets while the video archive has no approved playback files.

From the repository root:
```
python3 docs/chatgpt/video/consolidate.py --check
(cd docs/chatgpt/video && python3 -m unittest test_catalogue_review test_rights)
python3 apps/web/src/dhama/archive/video/test_catalogue.py
python3 apps/web/src/dhama/archive/video/catalogue.py /tmp/video-catalogue
node apps/web/src/dhama/archive/video/catalogue.test.cjs /tmp/video-catalogue
```

The optional WebKit test uses the installed Playwright module (`PLAYWRIGHT_MODULE` if local dependencies are shared). All requests are constrained to its loopback server; no video, audio, images, external media links or rights assertions. The source titles and credits remain verbatim, date precision follows the source, empty values are not inferred. Both languages use the same records and filter by year/place/type/title. The no-JS list stays readable. The source host is bibliographic context, not a playable link. Rights remain in the independent five-field registry; no approval inherited from source availability. A release requires Claude's acceptance, version-specific rights evidence and an independently verified own file.
