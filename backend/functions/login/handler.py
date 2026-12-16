import hashlib
import hmac
import secrets
import time

from common.db import TABLE
from common.gig import now, read_body
from common.profile import to_api_profile
from common.response import response

TOKEN_DAYS = 90


def handler(event, context):
    profile_id = event["pathParameters"]["profileId"]
    body = read_body(event)
    if body is None:
        return response(400, {"message": "요청 내용이 올바른 JSON이 아니에요."})
    pin = str(body.get("pin") or "")

    # ① 프로필 꺼내기
    profile = TABLE.get_item(Key={"pk": "PROFILES", "sk": profile_id}).get("Item")
    if not profile or "pinHash" not in profile:
        return response(401, {"message": "PIN이 맞지 않아요"})

    # ② 입력한 PIN을 같은 방식으로 hash 만들어서 비교
    check = hashlib.pbkdf2_hmac(
        "sha256",
        pin.encode(),
        bytes.fromhex(profile["pinSalt"]),
        int(profile["pinIterations"]),
    ).hex()
    if not hmac.compare_digest(check, profile["pinHash"]):
        return response(401, {"message": "PIN이 맞지 않아요"})

    # ③ token(팔찌) 만들기
    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode()).hexdigest()

    # ④ DB에 저장 (원본 말고 hash로)
    TABLE.put_item(Item={
        "pk": f"TOKEN#{token_hash}",
        "sk": "TOKEN",
        "profileId": profile_id,
        "createdAt": now(),
        "expired_at": int(time.time()) + TOKEN_DAYS * 24 * 60 * 60,
    })

    # ⑤ token 원본은 사용자에게만 줌
    return response(200, {
        "token": token,
        "profile": to_api_profile(profile),
    })