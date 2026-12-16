from boto3.dynamodb.conditions import Key

from common.auth import require_owner
from common.db import TABLE
from common.gig import read_body
from common.profile import pin_matches
from common.response import response


def handler(event, context):
    denied = require_owner(event)
    if denied:
        return denied

    profile_id = event["pathParameters"]["profileId"]
    body = read_body(event)
    if body is None:
        return response(400, {"message": "요청 내용이 올바른 JSON이 아니에요."})

    # ① PIN 다시 확인 (틀리면 403: 401은 화면이 "token 만료"로 씀)
    key = {"pk": "PROFILES", "sk": profile_id}
    profile = TABLE.get_item(Key=key).get("Item")
    if not profile:
        return response(404, {"message": "프로필을 찾을 수 없어요."})
    if not pin_matches(profile, body.get("pin") or ""):
        return response(403, {"message": "PIN이 맞지 않아요"})

    # ② 이 프로필의 gig 기록 모두 지우기
    kwargs = {
        "KeyConditionExpression": Key("pk").eq(profile_id) & Key("sk").begins_with("GIG#"),
        "ProjectionExpression": "pk, sk",
    }
    while True:
        result = TABLE.query(**kwargs)
        for gig in result["Items"]:
            TABLE.delete_item(Key={"pk": gig["pk"], "sk": gig["sk"]})
        if "LastEvaluatedKey" not in result:
            break
        kwargs["ExclusiveStartKey"] = result["LastEvaluatedKey"]

    # ③ 마지막으로 프로필 지우기 (중간에 실패해도 PIN으로 다시 시도할 수 있게)
    TABLE.delete_item(Key=key)
    return response(204)
