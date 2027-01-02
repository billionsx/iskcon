"""Какие открытые собрания записей Шрилы Прабхупады есть на archive.org: имя, владелец, права, число звуковых файлов, часы. Ничего не скачивает."""
import json, urllib.parse, urllib.request, concurrent.futures as cf, collections
get = lambda u: json.load(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "audio-index/1.0"}), timeout=60))
seen = {}
for q in ('prabhupada AND mediatype:audio', 'title:(bhaktivedanta) AND mediatype:audio', 'creator:(prabhupada) AND mediatype:audio', 'subject:(prabhupada) AND mediatype:audio'):
    for page in range(1, 6):
        u = "https://archive.org/advancedsearch.php?" + urllib.parse.urlencode([("q", q), ("rows", 500), ("page", page), ("output", "json")] + [("fl[]", f) for f in ("identifier", "title", "creator", "item_size", "licenseurl", "downloads", "uploader", "access-restricted-item")])
        d = get(u)["response"]["docs"]
        for x in d: seen[x["identifier"]] = x
        if len(d) < 500: break
print(len(seen))
def one(x):
    try: m = get("https://archive.org/metadata/" + urllib.parse.quote(x["identifier"]))
    except Exception as e: return {**x, "error": str(e)[:80]}
    au = [f for f in m.get("files", []) if f.get("source") == "original" and f["name"].lower().endswith((".mp3", ".m4a", ".ogg", ".wav", ".flac", ".wma"))]
    md = m.get("metadata", {})
    return {**x, "n": len(au), "mb": round(sum(int(f.get("size", 0)) for f in au) / 1e6), "rights": md.get("rights"), "restricted": md.get("access-restricted-item"), "collection": md.get("collection"), "desc": str(md.get("description", ""))[:400], "names": [f["name"] for f in au[:12]], "all": [[f["name"], int(f.get("size", 0)), f.get("length"), f.get("md5"), f.get("title")] for f in au] if len(au) > 20 else []}
with cf.ThreadPoolExecutor(8) as ex: rows = list(ex.map(one, seen.values()))
rows.sort(key=lambda r: -r.get("n", 0)); json.dump(rows, open("out/sources.json", "w"), ensure_ascii=False)
for r in rows[:40]: print(r.get("n"), r.get("mb"), r["identifier"], r.get("title"), "|", r.get("creator"), "|", r.get("licenseurl"))
