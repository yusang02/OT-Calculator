from common.calc import calc_gig
from common.db import TABLE
from common.gig import check_gig_fields, clean_days, now, read_body, to_amount, to_api
from common.response import response
from common.auth import require_owner


def handler(event, context):
    denied = require_owner(event)
    if denied: 
        return denied
    params = event["pathParameters"]
    body = read_body(event)
    if body is None:
        return response(400, {"message": "요청 내용이 올바른 JSON이 아니에요."})
    err = check_gig_fields(body, partial=True)
    if err:
        return response(400, {"message": err})

    key = {"pk": params["profileId"], "sk": "GIG#" + params["gigId"]}
    item = TABLE.get_item(Key=key).get("Item")
    if not item:
        return response(404, {"message": "공연 기록을 찾을 수 없어요."})

    if "concert" in body:
        item["concert"] = body["concert"].strip()
    if "role" in body:
        item["role"] = body["role"].strip()
    if "days" in body:
        item["days"] = clean_days(body["days"])
    if "memo" in body:
        item["memo"] = (body["memo"] or "").strip()
    if "receivedAmount" in body:
        item["receivedAmount"] = to_amount(body["receivedAmount"])

    item.update(calc_gig(item["days"]))
    item["updatedAt"] = now()
    TABLE.put_item(Item=item)
    return response(200, to_api(item))
