// Express app with the three endpoints the assignment asks for.
// Exported without app.listen() so the tests can import it.
const express = require("express");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");
const { PutCommand, QueryCommand, UpdateCommand } = require("@aws-sdk/lib-dynamodb");
const { docClient, TABLE_NAME, NAME_INDEX } = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

const cleanName = (name) => (typeof name === "string" ? name.trim() : "");
const isCount = (n) => Number.isInteger(n) && n >= 0;

app.get("/health", (req, res) => res.json({ status: "ok" }));

// GET /players?playerName=Jordan
// Uses a QUERY on the playerName GSI (not a scan). 404 when the player is new.
app.get("/players", async (req, res) => {
  const playerName = cleanName(req.query.playerName);
  if (!playerName) {
    return res.status(400).json({ error: "playerName query parameter is required" });
  }
  try {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: NAME_INDEX,
        KeyConditionExpression: "playerName = :name",
        ExpressionAttributeValues: { ":name": playerName },
      })
    );
    if (!result.Items || result.Items.length === 0) {
      return res.status(404).json({ error: "Player not found" });
    }
    return res.status(200).json(result.Items[0]);
  } catch (err) {
    console.error("GET /players failed:", err);
    return res.status(500).json({ error: "Failed to look up player" });
  }
});

// POST /players  body: { playerName }
// Creates a new player with a generated playerID and 0 wins / 0 losses.
app.post("/players", async (req, res) => {
  const playerName = cleanName(req.body && req.body.playerName);
  if (!playerName) {
    return res.status(400).json({ error: "playerName is required" });
  }
  const player = { playerID: uuidv4(), playerName, wins: 0, losses: 0 };
  try {
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: player,
        ConditionExpression: "attribute_not_exists(playerID)",
      })
    );
    return res.status(201).json(player);
  } catch (err) {
    console.error("POST /players failed:", err);
    return res.status(500).json({ error: "Failed to create player" });
  }
});

// PUT /players/:playerID  body: { wins, losses }
// The frontend updates stats locally first, then sends the new totals here.
app.put("/players/:playerID", async (req, res) => {
  const { playerID } = req.params;
  const { wins, losses } = req.body || {};
  if (!isCount(wins) || !isCount(losses)) {
    return res.status(400).json({ error: "wins and losses must be non-negative integers" });
  }
  try {
    const result = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { playerID },
        UpdateExpression: "SET wins = :w, losses = :l",
        ConditionExpression: "attribute_exists(playerID)",
        ExpressionAttributeValues: { ":w": wins, ":l": losses },
        ReturnValues: "ALL_NEW",
      })
    );
    return res.status(200).json(result.Attributes);
  } catch (err) {
    if (err.name === "ConditionalCheckFailedException") {
      return res.status(404).json({ error: "Player not found" });
    }
    console.error("PUT /players failed:", err);
    return res.status(500).json({ error: "Failed to update player" });
  }
});

module.exports = app;
