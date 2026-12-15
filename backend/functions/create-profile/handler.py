import hashlib
import os
import re
import uuid

from common.db import TABLE
from common.gig import now, read_body
from common.response import response

ITERATIONS = 100_000


def handler(event, context):
    body = read_body(event)
    if body is None:
        return response(400, {"message": "요청 내용이 올바른 JSON이 아니에요."})

    name = body.get("name")
    pin = body.get("pin")
    if not isinstance(name, str) or not name.strip():
        return response(400, {"message": "이름(name)을 적어 주세요."})
    if not isinstance(pin, str) or not re.fullmatch(r"\d{4}", pin):
        return response(400, {"message": "PIN은 숫자 4자리여야 해요."})

    salt = os.urandom(16)
    pin_hash = hashlib.pbkdf2_hmac("sha256", pin.encode(), salt, ITERATIONS)

    profile_id = "p_" + uuid.uuid4().hex[:8]
    TABLE.put_item(Item={
        "pk": "PROFILES",
        "sk": profile_id,
        "name": name.strip(),
        "pinHash": pin_hash.hex(),
        "pinSalt": salt.hex(),
        "pinIterations": ITERATIONS,
        "createdAt": now(),
    })
    return response(201, {"id": profile_id, "name": name.strip()})
