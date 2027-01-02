"""Regression of explicitly reviewed catalogue metadata. No video/audio access."""
import csv, io, json, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import consolidate as c

def records(psv, provenance):
    by = {g["key"]:r for g,r in zip(map(json.loads,provenance.splitlines()),csv.DictReader(io.StringIO(psv),delimiter="|"))}
    return by

class CatalogueReview(unittest.TestCase):
    def test_reviewed_date_preserves_raw_sources(self):
        psv, prov, n, links = c.consolidate()
        rec=records(psv,prov)
        r=rec["vimeo-14571748"]
        assert r["date"]=="1972-09-04" and "September 4, 1972" in r["title"]
        assert r["precision"]=="day" and r["place"]=="New Vrindaban, USA"
        raw=next(x for x in map(json.loads,prov.splitlines()) if x["key"]=="vimeo-14571748")
        assert all("September 5" in t for t in raw["source_titles"])
        assert "720904sbnv" in r["notes"] and r["owner"]=="unknown"
        assert rec["vimeo-14572745"]["date"]=="1972-09-05"
        assert n==224 and links==49
    def test_unresolved_variant(self):
        psv, prov, *_=c.consolidate()
        r=records(psv,prov)["vimeo-14569538"]
        assert r["date"]==r["date_to"]==r["duration"]==""
        assert r["precision"]=="unknown" and r["owner"]=="unknown"
        assert "L5scQGExkvs claims" in r["notes"] and "26:30" in r["notes"]
    def test_named_scope_only(self):
        for (title, date), expected in c.DARSHAN_SINGLE_SCOPE.items():
            base={"title":title,"date":date,"precision":"period","date_to":""}
            assert c.date_precision(base)==expected
            for field,value in (("title",title+" other"),("date","1900"),("date_to","1977"),("precision","day")):
                changed=dict(base);changed[field]=value
                assert c.date_precision(changed)==changed["precision"]
    def test_source_edits_not_overridden(self):
        # A changed date or additional Vimeo duration requires a new review.
        original=c.rows
        def edit(name):
            for ref,r in original(name):
                r=dict(r)
                if ref=="A-vani-itv.psv:57":r["date"]="1972-09-06"
                if ref=="A-vani-itv.psv:51":r["duration"]="30:00"
                yield ref,r
        with patch.object(c,"rows",edit):
            psv,prov,*_=c.consolidate()
            rr=records(psv,prov)
            assert rr["vimeo-14571748"]["date"]!="1972-09-04"
            assert "Do not transfer date or duration" not in rr["vimeo-14569538"]["notes"]

if __name__=="__main__":unittest.main()
