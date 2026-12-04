# AI Contribution

**AI tool used:** Claude (Anthropic)

## Original Hangman game
Claude helped:
- draft the game logic (derived state for wins, losses and lives) and the styles
- Helped fix the `Dockerfile`, `docker-compose.yml` and the README

The hangman images were supplied with the assignment.

## Player stats update (DynamoDB)
Claude generated:
- **API (`server/`):** the Express server with `cors`, the DynamoDB client (AWS SDK v3), the `Players` table with a `playerID` partition key and a `PlayerNameIndex` GSI so lookups use a Query, and the GET / POST / PUT endpoints
- **Docker Compose:** added the `dynamodb-local`, `dynamodb-admin` and `api` services
- **Tests:** UI tests (Vitest + React Testing Library) and API tests (Jest + Supertest + aws-sdk-client-mock)
- **README:** the player stats, API, Postman and testing sections

## What I did
- **I reviewed the code making sure a person could log on and it would save their W vs L unless they said New Game. Also wrote the Orginal Hangman code and added on to it. Finally I fixed the issues that came up: I moved the project files to the repo root, removed a leftover container that caused a name conflict, recreated the .gitignore so node_modules wasn't committed, and applied the nginx fix so the game could reach the API in Codespaces.**
