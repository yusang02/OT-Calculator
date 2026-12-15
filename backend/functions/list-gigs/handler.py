from boto3.dynamodb.conditions import Key

from common.db import TABLE
from common.gig import to_api
from common.response import response
from common.auth import require_owner


def _first_date(item):
    dates = [d.get("date", "") for d in item.get("days", [])]
    return min(dates) if dates else ""


def handler(event, context):
    denied = require_owner(event)
    if denied: 
        return denied
    
    
    profile_id = event["pathParameters"]["profileId"]

    items = []
    kwargs = {"KeyConditionExpression": Key("pk").eq(profile_id) & Key("sk").begins_with("GIG#")}
    while True:
        result = TABLE.query(**kwargs)
        items += result["Items"]
        if "LastEvaluatedKey" not in result:
            break
        kwargs["ExclusiveStartKey"] = result["LastEvaluatedKey"]

    items.sort(key=lambda i: (_first_date(i), i.get("createdAt", "")), reverse=True)
    return response(200, [to_api(i) for i in items])
