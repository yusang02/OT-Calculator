from common.auth import require_owner
from common.db import TABLE
from common.gig import now, read_body
from common.profile import COLORS, NAME_MAX, to_api_profile
from common.response import response


def handler(event, context):
    denied = require_owner(event)
    if denied:
        return denied

    profile_id = event["pathParameters"]["profileId"]
    body = read_body(event)
    if body is None:
        return response(400, {"message": "요청 내용이 올바른 JSON이 아니에요."})

    # ① 값 검사: 바꿀 것만 온다
    if "name" in body:
        name = body["name"]
        if not isinstance(name, str) or not name.strip() or len(name.strip()) > NAME_MAX:
            return response(400, {"message": f"이름(name)은 1~{NAME_MAX}자로 적어 주세요."})
    if "color" in body and body["color"] not in COLORS:
        return response(400, {"message": "고를 수 있는 색(color)이 아니에요."})
    if "name" not in body and "color" not in body:
        return response(400, {"message": "바꿀 칸(name, color)이 없어요."})

    # ② 프로필 꺼내서 바꾸고 다시 저장
    key = {"pk": "PROFILES", "sk": profile_id}
    item = TABLE.get_item(Key=key).get("Item")
    if not item:
        return response(404, {"message": "프로필을 찾을 수 없어요."})

    if "name" in body:
        item["name"] = body["name"].strip()
    if "color" in body:
        item["color"] = body["color"]
    item["updatedAt"] = now()
    TABLE.put_item(Item=item)
    return response(200, to_api_profile(item))
