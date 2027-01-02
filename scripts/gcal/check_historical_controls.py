"""Read-only historical control: source evidence and engine result are separate.

Run from repo root: python3 -B scripts/gcal/check_historical_controls.py
Does not generate, write, or publish calendar feeds. A passed regression means
the reviewed observations are reproduced, NOT that all historical dates agree.
"""
import datetime as dt
import json
from pathlib import Path
from zoneinfo import ZoneInfo

from local_engine import load_engine

DATA = Path(__file__).with_name("historical-controls.json")
SYS_TZDATA = Path("/usr/share/zoneinfo/tzdata.zi")
ALIAS = {"Asia/Kolkata": "Asia/Calcutta"}


def main():
    data = json.loads(DATA.read_text(encoding="utf-8"))
    # System IANA is the agreed source. Do not silently substitute tzdata.
    version = SYS_TZDATA.read_text(encoding="utf-8").splitlines()[0].split()[-1]
    if version != data["tzdata"]:
        raise SystemExit(f"tzdata differs: {version}; reviewed {data['tzdata']}; review before changing expectations")
    engine = load_engine()
    from gaurabda import GCTithi
    from gaurabda.GCGregorianDate import CalculateJulianDay

    zones = {}
    for raw in engine.GetTimeZones():
        parts = raw.split(" ", 1)
        if len(parts) == 2:
            zones.setdefault(parts[1], raw)

    def location(place):
        p = data["places"][place]
        tz = p["tz"]
        name = zones.get(tz) or zones.get(ALIAS.get(tz, ""))
        if not name:
            raise ValueError(f"GCAL timezone not found: {tz}")
        return engine.GCLocation(data={"latitude": p["lat"], "longitude": p["lng"], "tzname": name, "name": place}), tz

    def calculate(date, place):
        y, m, d = map(int, date.split("-"))
        loc, tz = location(place)
        cal = engine.TCalendar()
        cal.CalculateCalendar(loc, engine.GCGregorianDate(year=y, month=m, day=d), 1)
        day, = cal.days_iter()
        a = day.astrodata
        offset = dt.datetime(y, m, d, 12, tzinfo=ZoneInfo(tz)).utcoffset().total_seconds() / 3600
        return {"masa": a.nMasa, "tithi": a.nTithi, "sunset": a.nTithiSunset,
                "arunodaya": a.nTithiArunodaya, "gaurabda": a.nGaurabdaYear,
                "offset": loc.m_fTimezone + day.hasDST, "ianaOffsetNoon": offset}, [
            event.get("text") for event in dict(day).get("events", []) if event.get("text")
        ]

    keys = [(r["date"], r["place"]) for r in data["rows"]]
    if len(keys) < 30 or len(keys) != len(set(keys)):
        raise ValueError("At least 30 distinct date-place source controls are required")
    exact = tithi_only = discrepant = 0
    for row in data["rows"]:
        actual, events = calculate(row["date"], row["place"])
        assert actual == row["expectedEngine"], (row["date"], row["place"], actual, row["expectedEngine"])
        if actual["tithi"] != row["comparisonTithi"]:
            result = "different-tithi"
            discrepant += 1
        elif actual["masa"] != row["comparisonMasa"]:
            result = "different-month"
            tithi_only += 1
        else:
            result = "same-numbers"
            exact += 1
        print(json.dumps({"date": row["date"], "place": row["place"], "evidence": row["evidence"],
                          "calendar": row["calendar"], "source": row["source"], "reference": [row["comparisonMasa"], row["comparisonTithi"]],
                          "engine": actual, "events": events, "result": result}, ensure_ascii=False))
    for row in data["adjacent"]:
        actual, events = calculate(row["date"], row["place"])
        assert (actual["masa"], actual["tithi"]) == (row["masa"], row["tithi"]), row
        print(json.dumps({"adjacent": row, "engine": actual, "events": events}, ensure_ascii=False))
    for row in data["moments"]:
        moment = dt.datetime.fromisoformat(row["date"])
        loc, tz = location(row["place"])
        offset = moment.replace(tzinfo=ZoneInfo(tz)).utcoffset().total_seconds() / 3600
        start = engine.GCGregorianDate(year=moment.year, month=moment.month, day=moment.day,
                                       shour=(moment.hour + moment.minute / 60) / 24, tzone=offset)
        prev, nxt = engine.GCGregorianDate(), engine.GCGregorianDate()
        GCTithi.GetPrevTithiStart(loc.GetEarthData(), start, prev)
        after = GCTithi.GetNextTithiStart(loc.GetEarthData(), start, nxt)
        idx = GCTithi.PREV_TITHI(after)
        assert (idx, dict(prev), dict(nxt)) == (row["tithi"], row["previous"], row["next"]), row
        print(json.dumps({"moment": row, "offset": offset}, ensure_ascii=False))

    # Document the engine hybrid-calendar discontinuity, not a new conversion.
    assert CalculateJulianDay(1582, 10, 4) == 2299160
    assert CalculateJulianDay(1582, 10, 5) == 2299151
    assert CalculateJulianDay(1582, 10, 14) == 2299160
    assert CalculateJulianDay(1582, 10, 15) == 2299161
    assert CalculateJulianDay(1486, 2, 18) == 2263868
    assert CalculateJulianDay(1486, 2, 27) == 2263877
    assert (exact, tithi_only, discrepant) == (24, 1, 12)
    print(f"REPRODUCED: {len(keys)} source controls, {exact} same numbers, "
          f"{tithi_only} different month, {discrepant} different tithi; "
          f"{len(data['adjacent'])} adjacent, {len(data['moments'])} explicit time. tzdata {version}. NO FEED WRITES.")


if __name__ == "__main__":
    main()
