// API unit tests. DynamoDB is mocked with aws-sdk-client-mock,
// so these run without Docker or a database.
const request = require("supertest");
const { mockClient } = require("aws-sdk-client-mock");
const {
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} = require("@aws-sdk/lib-dynamodb");
const app = require("../app");

const ddbMock = mockClient(DynamoDBDocumentClient);

beforeEach(() => ddbMock.reset());

describe("GET /players", () => {
  test("returns the player when found (uses Query on the name index)", async () => {
    const player = { playerID: "abc", playerName: "Jordan", wins: 3, losses: 1 };
    ddbMock.on(QueryCommand).resolves({ Items: [player] });

    const res = await request(app).get("/players").query({ playerName: "Jordan" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(player);
    const call = ddbMock.commandCalls(QueryCommand)[0].args[0].input;
    expect(call.IndexName).toBe("PlayerNameIndex");
    expect(call.ExpressionAttributeValues[":name"]).toBe("Jordan");
  });

  test("returns 404 for a new player", async () => {
    ddbMock.on(QueryCommand).resolves({ Items: [] });
    const res = await request(app).get("/players").query({ playerName: "Newbie" });
    expect(res.status).toBe(404);
  });

  test("returns 400 when playerName is missing", async () => {
    const res = await request(app).get("/players");
    expect(res.status).toBe(400);
  });

  test("returns 500 when DynamoDB fails", async () => {
    ddbMock.on(QueryCommand).rejects(new Error("boom"));
    const res = await request(app).get("/players").query({ playerName: "Jordan" });
    expect(res.status).toBe(500);
  });
});

describe("POST /players", () => {
  test("creates a player with a playerID and zeroed stats", async () => {
    ddbMock.on(PutCommand).resolves({});
    const res = await request(app).post("/players").send({ playerName: "  Jordan  " });

    expect(res.status).toBe(201);
    expect(res.body.playerName).toBe("Jordan");
    expect(res.body.wins).toBe(0);
    expect(res.body.losses).toBe(0);
    expect(typeof res.body.playerID).toBe("string");
    expect(ddbMock.commandCalls(PutCommand)).toHaveLength(1);
  });

  test("returns 400 without a name", async () => {
    const res = await request(app).post("/players").send({});
    expect(res.status).toBe(400);
  });
});

describe("PUT /players/:playerID", () => {
  test("updates wins and losses", async () => {
    const updated = { playerID: "abc", playerName: "Jordan", wins: 4, losses: 1 };
    ddbMock.on(UpdateCommand).resolves({ Attributes: updated });

    const res = await request(app).put("/players/abc").send({ wins: 4, losses: 1 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(updated);
    const input = ddbMock.commandCalls(UpdateCommand)[0].args[0].input;
    expect(input.Key).toEqual({ playerID: "abc" });
    expect(input.ExpressionAttributeValues).toEqual({ ":w": 4, ":l": 1 });
  });

  test("returns 400 for invalid stats", async () => {
    const res = await request(app).put("/players/abc").send({ wins: -1, losses: "x" });
    expect(res.status).toBe(400);
  });

  test("returns 404 when the player doesn't exist", async () => {
    const err = new Error("not found");
    err.name = "ConditionalCheckFailedException";
    ddbMock.on(UpdateCommand).rejects(err);
    const res = await request(app).put("/players/missing").send({ wins: 1, losses: 0 });
    expect(res.status).toBe(404);
  });
});
