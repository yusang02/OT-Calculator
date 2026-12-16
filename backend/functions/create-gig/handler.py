import uuid

from common.calc import calc_gig
from common.db import TABLE
from common.gig import check_gig_fields, clean_days, now, read_body, to_amount, to_api
from common.response import response
from common.auth import require_owner


def handler(event, context):
    denied = require_owner(event)
    if denied: 
        return denied
    
    profile_id = event["pathParameters"]["profileId"]
    body = read_body(event)
    if body is None:
        return response(400, {"message": "요청 내용이 올바른 JSON이 아니에요."})
    err = check_gig_fields(body)
    if err:
        return response(400, {"message": err})

    days = clean_days(body["days"])
    item = {
        "pk": profile_id,
        "sk": "GIG#" + uuid.uuid4().hex[:8],
        "concert": body["concert"].strip(),
        "role": body["role"].strip(),
        "memo": (body.get("memo") or "").strip(),
        "receivedAmount": to_amount(body.get("receivedAmount")),
        "days": days,
        **calc_gig(days),
        "createdAt": now(),
    }
    TABLE.put_item(Item=item)
    return response(201, to_api(item))
