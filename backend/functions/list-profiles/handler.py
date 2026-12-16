from boto3.dynamodb.conditions import Key

from common.db import TABLE
from common.profile import to_api_profile
from common.response import response


def handler(event, context):
    result = TABLE.query(KeyConditionExpression=Key("pk").eq("PROFILES"))
    profiles = [to_api_profile(item) for item in result["Items"]]
    return response(200, profiles)
