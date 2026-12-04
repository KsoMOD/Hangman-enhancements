// DynamoDB client setup (AWS SDK v3).
// Points at DynamoDB Local when DYNAMO_ENDPOINT is set (docker compose sets it).
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient } = require("@aws-sdk/lib-dynamodb");

const TABLE_NAME = process.env.TABLE_NAME || "Players";
const NAME_INDEX = "PlayerNameIndex";

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.DYNAMO_ENDPOINT || "http://localhost:8000",
  credentials: {
    // DynamoDB Local accepts any credentials
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "local",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "local",
  },
});

const docClient = DynamoDBDocumentClient.from(client);

module.exports = { client, docClient, TABLE_NAME, NAME_INDEX };
