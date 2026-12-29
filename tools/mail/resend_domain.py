#!/usr/bin/env python3
"""Почтовый домен отправителя → mahabhava.com (Resend + записи DNS в Cloudflare).

Ключ Resend берётся из app_config живой базы и НИКУДА не печатается. Шаги идемпотентны:
домен в Resend заводится, если его нет; его записи DNS (SPF, DKIM, MX поддомена send) ставятся в зону
Cloudflare, если их нет; затем Resend просят проверить домен. Печатается только состояние.
"""
import json, os, sys, time, urllib.error, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dhama"))
import visits_media as vm

DOMAIN = "mahabhava.com"


def call(url, key, method="GET", body=None):
    rq = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body is not None else None,
                                headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json", "User-Agent": "iskcon-mail/1"})
    try:
        with urllib.request.urlopen(rq, timeout=60) as r: return r.status, json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        return e.code, {"error": e.read().decode()[:300]}


row = vm.d1("SELECT value FROM app_config WHERE key = 'resend_api_key' LIMIT 1")
if not row or not row[0]["value"]: raise SystemExit("ключа Resend в app_config нет — отправка идёт иным путём, домен заводить негде")
RK = row[0]["value"]; CF = os.environ["CLOUDFLARE_API_TOKEN"]
st, doms = call("https://api.resend.com/domains", RK)
if st != 200: raise SystemExit(f"Resend не дал список доменов: {st} {doms.get('error', '')[:200]} — ключ, вероятно, только на отправку")
have = {d["name"]: d for d in doms.get("data", [])}
print("домены в Resend:", {n: d.get("status") for n, d in have.items()}, flush=True)
if DOMAIN not in have:
    st, d = call("https://api.resend.com/domains", RK, "POST", {"name": DOMAIN})
    if st not in (200, 201): raise SystemExit(f"Resend не завёл домен: {st} {d.get('error', '')[:200]}")
    print("домен заведён в Resend", flush=True)
else: d = have[DOMAIN]
st, full = call(f"https://api.resend.com/domains/{d['id']}", RK)
recs = full.get("records") or d.get("records") or []
st, z = call(f"https://api.cloudflare.com/client/v4/zones?name={DOMAIN}", CF)
zid = z["result"][0]["id"]
st, cur = call(f"https://api.cloudflare.com/client/v4/zones/{zid}/dns_records?per_page=200", CF)
exist = {(r["type"], r["name"], r["content"].strip('"')) for r in cur.get("result", [])}
for r in recs:
    name = r["name"] if r["name"].endswith(DOMAIN) else f"{r['name']}.{DOMAIN}"
    if (r["type"], name, r["value"]) in exist: print(f"запись есть: {r['type']} {name}", flush=True); continue
    body = {"type": r["type"], "name": name, "content": r["value"], "ttl": 1, "proxied": False}
    if r["type"] == "MX": body["priority"] = int(r.get("priority") or 10)
    st, o = call(f"https://api.cloudflare.com/client/v4/zones/{zid}/dns_records", CF, "POST", body)
    print(f"запись {r['type']} {name}: {'поставлена' if st == 200 else 'НЕ поставлена ' + str(st) + ' ' + json.dumps(o)[:200]}", flush=True)
call(f"https://api.resend.com/domains/{d['id']}/verify", RK, "POST", {})
for _ in range(12):
    time.sleep(15)
    st, full = call(f"https://api.resend.com/domains/{d['id']}", RK)
    if full.get("status") in ("verified", "failed"): break
print(f"::notice::почтовый домен {DOMAIN} в Resend: {full.get('status')}", flush=True)
