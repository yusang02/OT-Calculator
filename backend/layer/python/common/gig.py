import json
import math
from decimal import Decimal
from datetime import datetime, timezone

DAY_KEYS = ("date", "mode", "tin", "tout", "over24")


def now():
    return datetime.now(timezone.utc).isoformat()


def clean_days(days):
    return [{k: d[k] for k in DAY_KEYS if k in d} for d in days]


def to_api(item):
    out = {k: v for k, v in item.items() if k not in ("pk", "sk")}
    out["id"] = item["sk"].removeprefix("GIG#")
    return out


def read_body(event):
    """JSON body 를 dict 로. 비었거나 잘못되면 None."""
    raw = event.get("body")
    if not raw:
        return None
    try:
        body = json.loads(raw)
    except (TypeError, ValueError):
        return None
    return body if isinstance(body, dict) else None


def to_amount(value):
    """받은 금액을 DynamoDB에 넣을 모양으로. None 이면 None (아직 안 적음)."""
    return None if value is None else Decimal(str(value))


def check_gig_fields(body, partial=False):
    """concert, role, days, memo, receivedAmount 검사. 문제가 있으면 한국어 메시지, 없으면 None."""
    if not partial or "concert" in body:
        c = body.get("concert")
        if not isinstance(c, str) or not c.strip():
            return "공연 이름(concert)을 적어 주세요."
    if not partial or "role" in body:
        r = body.get("role")
        if not isinstance(r, str) or not r.strip():
            return "역할(role)을 적어 주세요."
    if not partial or "days" in body:
        days = body.get("days")
        if not isinstance(days, list) or not days:
            return "날짜 목록(days)이 필요해요."
        for d in days:
            if not isinstance(d, dict) or not isinstance(d.get("date"), str) or not d["date"]:
                return "각 날짜에 date가 있어야 해요."
            if d.get("mode") not in (None, "", "full", "half", "time"):
                return "mode는 full, half, time 중 하나여야 해요."
    if "memo" in body:
        m = body["memo"]
        if not isinstance(m, str) or len(m) > 1000:
            return "메모는 1000자 이하 글자여야 해요."
    if "receivedAmount" in body:
        a = body["receivedAmount"]
        ok_num = isinstance(a, (int, float)) and not isinstance(a, bool) and math.isfinite(a) and a >= 0
        if a is not None and not ok_num:
            return "받은 금액(receivedAmount)은 비워 두거나 0 이상 숫자여야 해요."
    if partial and not any(k in body for k in ("concert", "role", "days", "memo", "receivedAmount")):
        return "바꿀 칸(concert, role, days, memo, receivedAmount)이 없어요."
    return None
