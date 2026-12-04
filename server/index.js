// Server entry point: make sure the table exists, then start listening.
const app = require("./app");
const { createTableWithRetry } = require("./createTable");

const PORT = process.env.PORT || 5000;

createTableWithRetry()
  .then(() => {
    app.listen(PORT, () => console.log(`Hangman API listening on port ${PORT}`));
  })
  .catch((err) => {
    console.error("Could not set up DynamoDB table:", err);
    process.exit(1);
  });
