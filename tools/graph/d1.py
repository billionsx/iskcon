"""Запросы к базе D1 сайта через API Cloudflare. Общий помощник инструментов связей (docs/dhama/svyazi.md)."""
import json, os, time, urllib.error, urllib.request

ACCOUNT = "d5cbe19470dc38599873eabfe148e6d1"
DATABASE = "6226aded-dd03-4e74-977f-9cd0b509e73d"
URL = f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT}/d1/database/{DATABASE}"


def call(path, body=None, tries=5):
    """POST к базе. 4xx, кроме 429, не повторяем: это ошибка запроса."""
    for n in range(tries):
        rq = urllib.request.Request(URL + path, data=None if body is None else json.dumps(body).encode(),
                                    headers={"Authorization": "Bearer " + os.environ["CLOUDFLARE_API_TOKEN"], "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(rq, timeout=180) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            text = e.read().decode(errors="replace")[:400]
            if n == tries - 1 or (e.code < 500 and e.code != 429 and "overloaded" not in text and "7429" not in text and "timeout" not in text.lower()):
                raise SystemExit(f"D1 {e.code}: {text}")
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            if n == tries - 1:
                raise SystemExit(f"D1 не отвечает: {e}")
        time.sleep(2 * (n + 1))


def q(sql, params=None):
    """Один запрос, строки ответа."""
    return call("/query", {"sql": sql, **({"params": params} if params else {})})["result"][0]["results"]


def rows(table, cols="*", where="1=1", page=2000):
    """Вся таблица по ключу rowid, без OFFSET (ЗКН-Ф027)."""
    last, out = -1, []
    while True:
        part = q(f"SELECT rowid AS _r, {cols} FROM {table} WHERE rowid > {last} AND ({where}) ORDER BY rowid LIMIT {page}")
        if not part:
            return out
        last = part[-1]["_r"]
        for r in part:
            r.pop("_r")
        out += part
        if len(part) < page:
            return out
