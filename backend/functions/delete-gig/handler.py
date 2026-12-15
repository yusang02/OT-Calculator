from common.db import TABLE
from common.response import response
from common.auth import require_owner


def handler(event, context):
    denied = require_owner(event)
    if denied: 
        return denied
    
    params = event["pathParameters"]
    result = TABLE.delete_item(
        Key={"pk": params["profileId"], "sk": "GIG#" + params["gigId"]},
        ReturnValues="ALL_OLD",
    )
    if not result.get("Attributes"):
        return response(404, {"message": "공연 기록을 찾을 수 없어요."})
    return response(204)
