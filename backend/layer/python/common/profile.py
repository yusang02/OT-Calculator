import hashlib
import hmac

COLORS = ("#3182f6", "#00b386", "#f59f00", "#8b5cf6", "#f0597a", "#14b8c4", "#ff7a2f", "#6b7684")
NAME_MAX = 20


def to_api_profile(item):
    """화면에 보낼 프로필 모양. PIN hash 같은 건 빼고 color는 있을 때만."""
    out = {"id": item["sk"], "name": item["name"]}
    if item.get("color"):
        out["color"] = item["color"]
    return out


def pin_matches(profile, pin):
    """login 과 같은 방식으로 PIN hash 를 만들어 비교."""
    if "pinHash" not in profile:
        return False
    check = hashlib.pbkdf2_hmac(
        "sha256",
        str(pin).encode(),
        bytes.fromhex(profile["pinSalt"]),
        int(profile["pinIterations"]),
    ).hex()
    return hmac.compare_digest(check, profile["pinHash"])
