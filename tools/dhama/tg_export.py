#!/usr/bin/env python3
"""Выгрузка публичного Telegram-канала в JSON — только чтение, без скачивания медиа.

Зачем: канал слуги Mahābhāva Dhāma (@anudasa) — летопись Дхамы. Из подписей к постам
выясняется, кто приходил в Дхаму лично; сами фото и видео забираются вторым шагом,
точечно, по найденным постам.

Env: TG_API_ID, TG_API_HASH, TG_SESSION_STRING · TG_CHANNEL · EXPORT_OUT
"""
import asyncio, json, os, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tg-archive"))
from tg_archive import build_client, load_dotenv_if_present  # noqa: E402


def media_kind(m):
    if m.photo: return "photo"
    if m.video: return "video"
    if m.audio or m.voice: return "audio"
    if m.document: return "document"
    if m.web_preview: return "link"
    return None


async def main():
    load_dotenv_if_present()
    channel = os.environ["TG_CHANNEL"]
    out = Path(os.environ.get("EXPORT_OUT", "export.json"))
    client = build_client()
    await client.start()
    ent = await client.get_entity(channel)
    rows = []
    async for m in client.iter_messages(ent, reverse=True):
        if not (m.message or m.media): continue
        fwd = None
        if m.forward:
            fwd = getattr(m.forward.chat, "title", None) or getattr(m.forward.sender, "first_name", None) or m.forward.from_name
        rows.append({
            "id": m.id,
            "date": m.date.isoformat() if m.date else None,
            "text": m.message or "",
            "media": media_kind(m),
            "grouped_id": m.grouped_id,
            "views": m.views,
            "fwd_from": fwd,
            "duration": getattr(getattr(m, "file", None), "duration", None),
        })
    info = {"channel": getattr(ent, "username", channel), "title": getattr(ent, "title", None),
            "count": len(rows), "first": rows[0]["date"] if rows else None, "last": rows[-1]["date"] if rows else None}
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"info": info, "messages": rows}, ensure_ascii=False, indent=1), encoding="utf-8")
    kinds = {}
    for r in rows: kinds[r["media"] or "text"] = kinds.get(r["media"] or "text", 0) + 1
    print(f"::notice::{info['channel']}: сообщений {len(rows)} · {info['first']} → {info['last']} · {kinds}")
    await client.disconnect()


if __name__ == "__main__":
    asyncio.run(main())
