import hashlib
import time

from common.db import TABLE


def handler(event, context):
    # ① header에서 token 꺼내기: "Bearer eijJbD..."
    auth = event.get("authorizationToken") or ""
    if not auth.startswith("Bearer "):
        raise Exception("Unauthorized")
    token = auth[len("Bearer "):]

    # ② hash로 바꿔서 DB에서 찾기
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    item = TABLE.get_item(Key={"pk": f"TOKEN#{token_hash}", "sk": "TOKEN"}).get("Item")

    # ③ 없거나 만료됐으면 막기
    if not item or int(item["expired_at"]) < int(time.time()):
        raise Exception("Unauthorized")

    # ④ 통과: "이 사람은 들어가도 돼" 허가증 만들기
    arn_parts = event["methodArn"].split("/")
    allow_all = "/".join(arn_parts[:2]) + "/*"

    return {
        "principalId": item["profileId"],
        "policyDocument": {
            "Version": "2012-10-17",
            "Statement": [{
                "Action": "execute-api:Invoke",
                "Effect": "Allow",
                "Resource": allow_all,
            }],
        },
        "context": {"profileId": item["profileId"]},
    }