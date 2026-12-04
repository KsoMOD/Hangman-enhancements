// Creates the Players table if it doesn't exist.
// PK = playerID (avoids collisions for common names).
// GSI on playerName so the GET endpoint can QUERY by name instead of scanning.
const {
  CreateTableCommand,
  DescribeTableCommand,
  waitUntilTableExists,
} = require("@aws-sdk/client-dynamodb");
const { client, TABLE_NAME, NAME_INDEX } = require("./db");

async function createTable() {
  try {
    await client.send(new DescribeTableCommand({ TableName: TABLE_NAME }));
    console.log(`Table "${TABLE_NAME}" already exists`);
    return;
  } catch (err) {
    if (err.name !== "ResourceNotFoundException") throw err;
  }

  await client.send(
    new CreateTableCommand({
      TableName: TABLE_NAME,
      AttributeDefinitions: [
        { AttributeName: "playerID", AttributeType: "S" },
        { AttributeName: "playerName", AttributeType: "S" },
      ],
      KeySchema: [{ AttributeName: "playerID", KeyType: "HASH" }],
      GlobalSecondaryIndexes: [
        {
          IndexName: NAME_INDEX,
          KeySchema: [{ AttributeName: "playerName", KeyType: "HASH" }],
          Projection: { ProjectionType: "ALL" },
          ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 },
        },
      ],
      ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 },
    })
  );
  await waitUntilTableExists({ client, maxWaitTime: 30, minDelay: 1, maxDelay: 2 }, { TableName: TABLE_NAME });
  console.log(`Created table "${TABLE_NAME}"`);
}

// Retry while DynamoDB Local is still starting up
async function createTableWithRetry(retries = 10, delayMs = 2000) {
  for (let i = 1; i <= retries; i++) {
    try {
      await createTable();
      return;
    } catch (err) {
      console.log(`DynamoDB not ready (attempt ${i}/${retries}): ${err.message}`);
      if (i === retries) throw err;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

module.exports = { createTable, createTableWithRetry };

if (require.main === module) {
  createTableWithRetry().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
