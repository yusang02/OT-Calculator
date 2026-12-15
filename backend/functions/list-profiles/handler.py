import json
import os
import boto3
from boto3.dynamodb.conditions import Key

TABLE = boto3.resource("dynamodb").Table(os.environ["TABLE_NAME"])


def handler(event, context):
    result = TABLE.query(KeyConditionExpression=Key("pk").eq("PROFILES"))

    profiles = []
    for item in result["Items"]:
        profiles.append({"id": item["sk"], "name": item["name"]})

    return {
        "statusCode": 200,
        "body": json.dumps(profiles)
    }