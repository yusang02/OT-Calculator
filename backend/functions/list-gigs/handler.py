import json
import os

import boto3
from boto3.dynamodb.conditions import Key

TABLE = boto3.resource("dynamodb").Table(os.environ["TABLE_NAME"])


def handler(event, context):
    profile_id = event["pathParameters"]["profileId"]

    result = TABLE.query(
        KeyConditionExpression=Key("pk").eq(profile_id) & Key("sk").begins_with("GIG#")
    )

    gigs = []
    for item in result["Items"]:
        gigs.append({
            "id": item["sk"].replace("GIG#", ""),
            "concert": item["concert"],
            "role": item["role"],
            "days": item["days"],
            "base": int(item["base"]),
            "ot": int(item["ot"]),
            "total": int(item["total"]),
            "createdAt": item["createdAt"],
        })

    return {
        "statusCode": 200,
        "body": json.dumps(gigs)
    }