from boto3.dynamodb.conditions import Key

from common.db import TABLE
from common.response import response


def handler(event, context):
    result = TABLE.query(KeyConditionExpression=Key("pk").eq("PROFILES"))
    profiles = [{"id": item["sk"], "name": item["name"]} for item in result["Items"]]
    return response(200, profiles)
