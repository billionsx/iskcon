# Archive identity and master metadata dry-run

Offline Python 3 standard library tools only. No network, image decoding, rights decisions, uploads, writes to catalogue, or automatic replacement. Run reports outside repository; never commit exports, generated manifests, personal information or media.

Generate an identity manifest of the selected Git revision (packed `photos-0…4.json` and `photos.json` keys, not source URLs):

```sh
T=apps/web/src/dhama/archive/photos/tools
python3 -B "$T/manifest.py" --repo . --revision HEAD --output /tmp/catalogue-identities.json
python3 -B "$T/test_dry_run.py" -v
```

Optional `--vani-index` and `--have` are paths to read-only JSON exports (array of exact unique code strings or mapping of series to inclusive numeric ranges). Their absence produces null flags, not false or evidence of missing files. The two-character stored Vani bucket is a path hint, never a unique identity. The generator emits only code/namespace identifiers, flags and summary. An export containing unlisted codes fails rather than quietly admitting them.

Local join, no media needed:

```sh
python3 -B "$T/dry_run.py" \
  --catalogue /tmp/catalogue-identities.json \
  --baseline /tmp/existing-native-dimensions.json \
  --proposed /tmp/proposed-master-metadata.json \
  --output /tmp/master-review.json
```

Baseline JSON: map of exact canonical archive code to `[width,height]` of the **existing uncropped source digital copy** (not the web preview). Use `{}` if unknown; those records cannot establish a size increase. Example input below is entirely synthetic; numbers and digests do not attest to an actual image.

```json
[
  {
    "record_id": "synthetic-record-1",
    "archive_code": "CT14-001",
    "source_id": "synthetic-export",
    "variant_id": "synthetic-master",
    "variant_role": "master",
    "width": 4000,
    "height": 3000,
    "bytes": 123456,
    "sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "provenance": "synthetic fixture, not a real master",
    "rights_evidence": null
  }
]
```

* Required: globally unique `record_id`, stable `source_id`, `variant_id` (unique per code/source), `variant_role` (master, derivative or unknown), positive pixel dimensions and byte size, 64-hex nonzero SHA-256 and explicit provenance.
* Supply an explicit `archive_code`, or a BBT portfolio `bbt_node` string with `node_namespace: "bbtmedia"`, or both (must agree). An opaque code is never split; an unknown or ambiguous key is held. Different variants of one code remain separate records. Same hash across different codes, duplicate variant/record identifiers, missing metadata and conflicting keys are held for manual review.
* A dimension increase is a **metadata candidate only**; no upscaling or native detail is inferred. A supplied digest is not a byte-level verification. `rights_evidence` is optional opaque reference, never a license; neither presence nor absence grants rights. Missing baseline does not mean no prior copy. `can_replace` is always false and aggregate `rights_granted`/ `replace_allowed` are always zero.
* Exit 0 means a report was generated, not that findings passed publication. Inspect issue counts and individual dispositions. Validate visual identity, actual digest against bytes, native master provenance and permission scope separately, under authorized workflow. No generated content is used by the client bundle.
