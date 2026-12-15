from common.db import TABLE
from common.gig import to_api
from common.response import response
from common.auth import require_owner


def handler(event, context):
    
    denied = require_owner(event)
    if denied: 
        return denied
    
    params = event["pathParameters"]
    result = TABLE.get_item(Key={"pk": params["profileId"], "sk": "GIG#" + params["gigId"]})
    item = result.get("Item")
    if not item:
        return response(404, {"message": "공연 기록을 찾을 수 없어요."})
    return response(200, to_api(item))
