#!/usr/bin/env python3
"""Read-only migration acceptance: original public addresses, local evidence and optional archive.
No downloads, authorizations, external URLs, writes, redirects or media playback.
"""
import argparse
import collections
import csv
import hashlib
import html
import json
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

SOURCE_HOST = "iskcone.com"
TARGET_HOST = "mahabhava.com"
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
MEDIA = {"img", "video", "audio", "iframe", "source", "picture"}

def sha(b):
    return hashlib.sha256(b).hexdigest()

def norm(s):
    return " ".join(s.split())

def digest(paragraphs):
    return sha("\n".join(map(norm, paragraphs)).encode())

def public_url(s, host):
    u = urlsplit(s)
    return u.scheme == "https" and u.netloc == host and not u.query and not u.fragment and u.path.startswith("/")

def load_table(path, delimiter="\t"):
    with path.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f, delimiter=delimiter))

def load_json(path):
    return json.loads(path.read_text(encoding="utf-8"))

def archive_index(repo):
    out = {}
    for line in (repo / "docs/assets/iskcon-onelove-tilda.files.tsv").read_text().splitlines():
        a = line.split("\t")
        if len(a) != 3:
            continue
        m = re.search(r"/page(\d+)(body)?\.html$", a[0])
        if m:
            out.setdefault(m[1], {})["body" if m[2] else "shell"] = (a[1], a[2])
    return out

def checked(root, row, kind):
    if root is None:
        return None, "not_requested"
    if not row[kind + "_sha256"]:
        return None, "manifest_missing"
    page = row["page_id"]
    if not page.isdigit():
        return None, "invalid_id"
    path = (root / ("files" if kind == "body" else "") /
            ("page" + page + ("body" if kind == "body" else "") + ".html")).resolve()
    if root not in path.parents:
        return None, "path_outside_archive"
    try:
        b = path.read_bytes()
    except FileNotFoundError:
        return None, "file_missing"
    if sha(b) != row[kind + "_sha256"] or len(b) != int(row[kind + "_bytes"]):
        return None, "sha_or_size_mismatch"
    return b, "verified"

class Records(HTMLParser):
    """Collect only evidence about explicitly named records, never export source text/links."""
    def __init__(self, record_ids):
        super().__init__(convert_charrefs=True)
        self.want = set(record_ids)
        self.stack = []
        self.records = {k: {"text": [], "ids": set(), "links": set(), "media": set()} for k in self.want}
        self.ids, self.hrefs = set(), set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        id_ = a.get("id") or ""
        active = id_ if id_ in self.want else next((x[1] for x in reversed(self.stack) if x[1]), None)
        if id_:
            self.ids.add(id_)
        href = a.get("href") or ""
        if tag == "a" and href:
            self.hrefs.add(href)
        if tag not in VOID:
            self.stack.append((tag, active))
        if active:
            r = self.records[active]
            if id_:
                r["ids"].add(id_)
            if tag == "a" and href:
                r["links"].add(href)
            for k, v in a.items():
                if v and ((tag in MEDIA and k in ("src", "srcset", "poster")) or k in
                          ("data-original", "data-img-zoom-url", "data-youtube-id", "data-video-url",
                           "data-video-src", "data-vimeo-id")):
                    r["media"].add(v)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for i in range(len(self.stack)-1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        if any(x[0] in ("script", "style", "noscript") for x in self.stack):
            return
        active = next((x[1] for x in reversed(self.stack) if x[1]), None)
        if active:
            self.records[active]["text"].append(data)

def note_evidence(directory):
    evidence = {}
    for name in ("iskcone-note-pair-recheck.json", "iskcone-note-remaining-recheck.json"):
        for x in load_json(directory / name):
            evidence[x["source"]] = (str(x["source_record"]), x["expected_paragraph_sha"],
                                      x["expected_paragraph_count"])
    for x in load_json(directory / "iskcone-partial-main.json"):
        evidence[x["sourceUrl"]] = (str(x["record"]), x["articleTextSha"], None)
    return evidence

def local_notes(repo):
    return {x["slug"]: x for f in (repo / "apps/web/src/dhama/editorial/sources").glob("dasa-*.json")
            for x in load_json(f)}

def rendered_note(dist, row, item, catalog):
    if dist is None:
        return "not_requested"
    slug = item["slug"]
    if not re.fullmatch(r"[a-z0-9-]+", slug):
        return "invalid_slug"
    path = (dist / "book-pages/notes" / (slug + ".html")).resolve()
    if dist not in path.parents:
        return "path_outside_dist"
    if not path.is_file():
        return "missing_render"
    h = path.read_text(encoding="utf-8")
    p = re.search(r'<div class="prose t-sub2">([\s\S]*?)</div>\s*<nav', h)
    title = re.search(r'<h1 class="t-title">([\s\S]*?)</h1>', h)
    if not p or not title:
        return "unexpected_render_structure"
    un = lambda x: html.unescape(re.sub(r"<[^>]+>", "", x))
    paras = [un(x) for x in re.findall(r"<p>([\s\S]*?)</p>", p[1])]
    ok = (digest(paras) == row["paragraph_sha256"] and len(paras) == int(row["paragraph_count"])
          and un(title[1]) == item["translations"]["ru"]["title"]
          and len(re.findall(r"<h1\b", h)) == 1
          and 'rel="canonical" href="' + row["candidate_url"] + '"' in h
          and 'href="/ru/dasa">dāsa</a>' in h
          and 'id="note"' in h and 'id="rec' + row["source_record"] + '"' not in h
          and not re.search(r"<(?:img|audio|video|iframe|source)\b|<a\b", p[1])
          and 'datetime="' + item["date"] + '"' in h
          and catalog is not None and 'id="notes"' in catalog
          and 'href="' + urlsplit(row["candidate_url"]).path + '"' in catalog)
    return "verified" if ok else "render_mismatch"

def self_test():
    assert digest(["  alpha  beta ", "gamma"]) == sha(b"alpha beta\ngamma")
    assert public_url("https://iskcone.com/example", SOURCE_HOST)
    assert not public_url("https://iskcone.com.evil.test/example", SOURCE_HOST)
    assert not public_url("https://iskcone.com/x?token=x", SOURCE_HOST)
    p = Records(["rec1", "rec2"])
    p.feed('<div id="rec1"><p>Neutral <b>body</b></p><a href="#rec1">Jump</a><img src="fixture.png">'
           '<script>ignore</script></div><div id="rec2"><video src="fixture.mp4"/></div>')
    assert p.records["rec1"]["text"] == ["Neutral ", "body", "Jump"]
    assert p.records["rec1"]["links"] == {"#rec1"} and p.records["rec1"]["media"] == {"fixture.png"}
    assert p.records["rec2"]["media"] == {"fixture.mp4"} and p.ids == {"rec1", "rec2"}
    assert checked(None, {}, "body") == (None, "not_requested")
    print("8/8 synthetic self-tests passed")

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--self-test", action="store_true")
    ap.add_argument("--repo", type=Path, help="local current project checkout")
    ap.add_argument("--table", type=Path, help="iskcone-acceptance-delta.tsv")
    ap.add_argument("--evidence-dir", type=Path, help="local prior PR24 docs/seo evidence, no download")
    ap.add_argument("--dist", type=Path, help="optional local generated site; not a live URL")
    ap.add_argument("--archive-root", type=Path, help="optional existing authorized iskcone archive directory")
    args = ap.parse_args()
    if args.self_test:
        self_test()
        return
    if not all((args.repo, args.table, args.evidence_dir)):
        ap.error("--repo, --table and --evidence-dir required")
    repo, root = args.repo.resolve(), args.archive_root.resolve() if args.archive_root else None
    dist = args.dist.resolve() if args.dist else None
    table = load_table(args.table)
    prior = load_table(args.evidence_dir / "iskcone-url-register.csv", ",")
    by = {r["source_url"]: r for r in prior}
    notes, ev, manifest = local_notes(repo), note_evidence(args.evidence_dir), archive_index(repo)
    classes, archive, renders = collections.Counter(), collections.Counter(), collections.Counter()
    errors = []
    if len(table) != 185 or len(by) != 185 or len(prior) != 185 or len({r["source_url"] for r in table}) != 185:
        raise SystemExit("registry count/uniqueness mismatch")
    catalog = None
    if dist:
        f = (dist / "book-pages/ru-author.html").resolve()
        if dist in f.parents and f.is_file():
            catalog = f.read_text(encoding="utf-8")
    for row in table:
        source, candidate, page = row["source_url"], row["candidate_url"], row["page_id"]
        old = by.get(source)
        cls = row["acceptance_class"]
        classes[cls] += 1
        if not old or not public_url(source, SOURCE_HOST) or (candidate and not public_url(candidate, TARGET_HOST)):
            errors.append((source, "unexpected source/target"))
            continue
        if (candidate != old["candidate_url"] or page != old["tilda_page_id"] or
                any(row[k] != old[k] for k in ("category", "source_status")) or
                row["language"] != old["source_language"] or row["redirect_ready"] != "false"):
            errors.append((source, "registry drift"))
        for kind in ("body", "shell"):
            if (row[kind + "_bytes"], row[kind + "_sha256"]) != manifest.get(page, {}).get(kind, ("", "")):
                errors.append((source, "archive index drift " + kind))
        b, bs = checked(root, row, "body")
        _, ss = checked(root, row, "shell")
        archive["body:" + bs] += 1
        archive["shell:" + ss] += 1
        out = {"source": source, "candidate": candidate or None, "class": cls, "archive_body": bs,
               "archive_shell": ss, "redirect_ready": False}
        if row["category"] == "dasa-note":
            slug = source.rsplit("/", 1)[-1]
            item = notes.get(slug)
            rec = row["source_record"]
            old_note = ev.get(source)
            if (not item or not old_note or old_note[:2] != (rec, row["paragraph_sha256"]) or
                    str(item["sourceRecord"]) != rec or item["source"] != source or
                    digest(item["translations"]["ru"]["paragraphs"]) != row["paragraph_sha256"] or
                    len(item["translations"]["ru"]["paragraphs"]) != int(row["paragraph_count"]) or
                    (old_note[2] is not None and old_note[2] != int(row["paragraph_count"]))):
                errors.append((source, "author text/source evidence mismatch"))
            else:
                out["note_text_evidence_match"] = True
                rs = rendered_note(dist, row, item, catalog)
                renders[rs] += 1
                out["render"] = rs
                if rs not in ("not_requested", "verified"):
                    errors.append((source, rs))
                if b is not None:
                    ids = ["rec" + rec] + re.findall(r"rec\d+", row["known_extra_records"])
                    parser = Records(ids)
                    parser.feed(b.decode("utf-8", errors="strict"))
                    r = parser.records[ids[0]]
                    original = norm(" ".join(r["text"]))
                    expected = norm(" ".join(item["translations"]["ru"]["paragraphs"]))
                    prefix = original.startswith(expected)
                    suffix = original[len(expected):].strip() if prefix else None
                    out.update(record_present=ids[0] in parser.ids,
                               authored_prefix_match=prefix,
                               suffix_date_or_empty=suffix is not None and
                               (not suffix or bool(re.fullmatch(r"\d{1,2}[./-]\d{1,2}[./-]\d{4}", suffix))),
                               record_anchor_ids=sorted(r["ids"]),
                               authored_link_count=len(r["links"]),
                               authored_link_sha256=sorted(sha(v.encode()) for v in r["links"]),
                               authored_media_count=len(r["media"]),
                               authored_media_sha256=sorted(sha(v.encode()) for v in r["media"]),
                               same_page_fragment_reference_count=sum(v.startswith("#") and
                                   unquote(v[1:]) in r["ids"] for v in parser.hrefs),
                               known_extra_record_present={x: x in parser.ids for x in ids[1:]})
        print(json.dumps(out, ensure_ascii=False))
    expected = {"note-body-title-parity": 51, "note-partial": 3, "candidate-collision": 4,
                "candidate-parity-needed": 5, "no-candidate-open": 109,
                "no-candidate-restricted": 11, "no-candidate-other-locale": 2}
    if dict(classes) != expected:
        errors.append(("registry", "class distribution drift"))
    print(json.dumps({"summary": {"rows": len(table), "classes": classes, "archive": archive,
                                  "renders": renders, "errors": errors, "redirect_ready": 0}}, ensure_ascii=False))
    # Success here means evidence consistency, never approval of migration.
    if errors:
        raise SystemExit(2)

if __name__ == "__main__":
    main()
