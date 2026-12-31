"""Берёт одну запись с её страницы на Викискладе, только если лицензия и разрешение владельца на месте и сумма сходится."""
import hashlib, json, os, urllib.parse, urllib.request
T = "File:Yasomati-nandana (Sri Nama-kirtana).ogg"
UA = {"User-Agent": "film-sound-build/1.0"}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=120).read()
q = urllib.parse.urlencode({"action": "query", "format": "json", "titles": T, "prop": "imageinfo|categories", "cllimit": "50", "clshow": "", "iiprop": "url|sha1|size|extmetadata", "iiextmetadatafilter": "LicenseShortName|LicenseUrl|Artist|Credit"}).replace("&clshow=", "")
p = next(iter(json.loads(get("https://commons.wikimedia.org/w/api.php?" + q))["query"]["pages"].values()))
i = p["imageinfo"][0]; m = {k: v["value"] for k, v in i["extmetadata"].items()}; c = [x["title"] for x in p.get("categories", [])]
assert m["LicenseShortName"] == "CC BY-SA 3.0", m
assert any("VRT" in x for x in c), c
b = get(i["url"].split("?")[0]); assert hashlib.sha1(b).hexdigest() == i["sha1"], "сумма не сошлась"
os.makedirs("sound", exist_ok=True); open("sound/yasomati-nandana.ogg", "wb").write(b)
json.dump({"title": T, "page": i["descriptionurl"], "sha1": i["sha1"], "size": i["size"], "meta": m, "categories": c}, open("sound/yasomati-nandana.json", "w"), ensure_ascii=False, indent=1)
