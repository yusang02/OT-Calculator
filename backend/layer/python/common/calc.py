"""frontend/js/calc.js 의 calc() 를 옮긴 것."""
import re

RATE_FULL = 450
RATE_HALF = 225
HALF_MAX = 5 * 60    # 이 시간 이하면 하프
FULL_MAX = 10 * 60   # 이 시간을 넘긴 분마다 OT
OT_PER_MIN = 1       # 1분당 RM1

_TIME = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


def _to_min(t):
    h, m = t.split(":")
    return int(h) * 60 + int(m)


def _dur(tin, tout):
    if not (isinstance(tin, str) and isinstance(tout, str)):
        return None
    if not (_TIME.match(tin) and _TIME.match(tout)):
        return None
    d = _to_min(tout) - _to_min(tin)
    if d <= 0:  # 자정을 넘긴 근무
        d += 1440
    return d


def calc_day(day):
    zero = {"base": 0, "ot": 0, "total": 0}
    if not day:
        return zero
    mode = day.get("mode")
    if mode == "full":
        return {"base": RATE_FULL, "ot": 0, "total": RATE_FULL}
    if mode == "half":
        return {"base": RATE_HALF, "ot": 0, "total": RATE_HALF}
    if not mode:
        return zero

    mins = _dur(day.get("tin"), day.get("tout"))
    if mins is None:
        return zero
    if day.get("over24"):  # 24시간 넘긴 근무: 하루로 보고 OT 계속
        mins += 1440
    if mins <= HALF_MAX:
        return {"base": RATE_HALF, "ot": 0, "total": RATE_HALF}
    ot = max(0, mins - FULL_MAX) * OT_PER_MIN
    return {"base": RATE_FULL, "ot": ot, "total": RATE_FULL + ot}


def calc_gig(days):
    base = ot = 0
    for day in days or []:
        r = calc_day(day)
        base += r["base"]
        ot += r["ot"]
    return {"base": base, "ot": ot, "total": base + ot}
