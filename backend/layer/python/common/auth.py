from common.response import response


def require_owner(event):
    me = event["requestContext"]["authorizer"]["profileId"]
    target = event["pathParameters"]["profileId"]

    if me != target:
        return response(403, {"message": "다른 사람의 기록은 볼 수 없어요"})
    return None