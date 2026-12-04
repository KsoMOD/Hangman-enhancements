# Hangman

A classic Hangman word-guessing game built with **React** and **Vite**. It tracks every player's wins, losses and winning percentage in **DynamoDB** through an **Express API**, and the whole stack runs in **Docker Compose**.

The player guesses a hidden word one letter at a time. Every wrong guess adds a piece to the hangman drawing. Guess the whole word before the drawing is complete to win.

![Login screen](docs/login.png)

![Game with player stats](docs/game.png)

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Installation](#installation)
- [Usage](#usage)
- [Player Stats (DynamoDB)](#player-stats-dynamodb)
- [API Endpoints](#api-endpoints)
- [Testing](#testing)
- [Project Structure](#project-structure)
- [Components](#components)
- [AI Contribution](#ai-contribution)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Authors and Acknowledgment](#authors-and-acknowledgment)
- [License](#license)
- [Project Status](#project-status)

## Features

- **Current hangman picture** – one image per game state, from an empty gallows to game over (7 images, 6 lives).
- **Letter selection** – click the on-screen A–Z keyboard or type on your physical keyboard.
- **Chosen letters** – every guess is listed and colour-coded as correct (green) or wrong (red); used keys are disabled.
- **New Game button** – starts a fresh round with a new random word at any time.
- **Win / lose pop-up** – a modal announces the result and reveals the word, with a *Play Again* option.
- Hint for every word and a lives counter (hearts).
- Responsive layout for desktop and mobile.
- **Player login** – enter your name to log in. New players are created automatically, and the Login button is hidden once you're logged in.
- **Wins, losses and win %** – shown under the title and saved to DynamoDB after every game.

## Tech Stack

| Tool | Purpose |
| --- | --- |
| [React 19](https://react.dev/) | UI components and state |
| [Vite 8](https://vite.dev/) | Dev server and production build |
| [Express](https://expressjs.com/) + [cors](https://www.npmjs.com/package/cors) | REST API for player stats (`server/`) |
| [DynamoDB Local](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html) + AWS SDK v3 | Stores players, wins and losses |
| [Vitest](https://vitest.dev/) + React Testing Library, [Jest](https://jestjs.io/) + Supertest | UI and API unit tests |
| [Docker](https://www.docker.com/) + Docker Compose | Containerised build and hosting |
| [nginx](https://nginx.org/) | Serves the built static files inside the container |

## Installation

### Option 1 – Docker (recommended)

Requirements: [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Compose).

```bash
git clone https://github.com/KsoMOD/Hangman-enhancements.git
cd Hangman-enhancements
docker compose up --build
```

This starts four containers:

| Service | URL | Purpose |
| --- | --- | --- |
| `hangman` | http://localhost:8080 | The game (React, served by nginx) |
| `api` | http://localhost:5000 | Express API (`server/index.js`) |
| `dynamodb-local` | http://localhost:8000 | Local DynamoDB |
| `dynamodb-admin` | http://localhost:8001 | Web view of the `Players` table |

Open **http://localhost:8080** in your browser. The API creates the `Players` table automatically when it starts. Data is saved in `./docker/dynamodb`, so players and stats survive restarts.

To stop the containers:

```bash
docker compose down
```

### Option 2 – Run locally with Node

Requirements: [Node.js](https://nodejs.org/) 20 or newer and Docker (for the database).

```bash
# 1. Start just the database
docker compose up dynamodb-local

# 2. Start the API (new terminal)
cd server
npm install
npm start            # http://localhost:5000

# 3. Start the UI (new terminal, from the project root)
npm install
npm run dev
```

Open the URL Vite prints (usually **http://localhost:5173**).

Other scripts:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server with hot reload |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run the UI unit tests |

## Usage

1. Enter your name and click **Login**. If you've played before your stats load; if not, you're added as a new player.
2. Read the hint above the blank word.
3. Pick a letter by clicking a key or pressing it on your keyboard.
4. Correct letters appear in the word; wrong letters add a piece to the hangman and cost one life.
5. Guess every letter to win, or lose after 6 wrong guesses.
6. Your wins, losses and win % update as soon as the game ends.
7. When the pop-up appears, click **Play Again** (or press **Enter**). Use **New Game** at any time to restart, or **Log out** to switch players.

## Player Stats (DynamoDB)

**Table `Players`**

| Attribute | Type | Notes |
| --- | --- | --- |
| `playerID` | String (UUID) | **Partition key.** Using an ID instead of the name avoids collisions for common names. |
| `playerName` | String | Has a global secondary index, `PlayerNameIndex`, so players can be looked up by name with a **Query** instead of a Scan. |
| `wins` | Number | |
| `losses` | Number | |

**Login flow (`App.jsx` → `handleLogin`, `api.js` → `loginOrCreate`)**
1. The player enters a name. The UI sends `GET /players?playerName=<name>`.
2. **Found:** the player is logged in. `isLoggedIn` becomes `true`, which removes the Login button and shows the game.
3. **404 (new player):** the UI sends `POST /players` to create them, then logs them in and shows their name.

**Game-over flow (`App.jsx` → `handleGuess` → `recordResult`)**
1. The current player's stats are kept in React state (`player`).
2. The guess that ends the game updates `wins` or `losses` **locally in state first**, so the screen updates immediately.
3. Then the UI sends `PUT /players/:playerID` with the new totals. If the save fails, a message says so.

## API Endpoints

The server is in `server/index.js` (entry point, creates the table) and `server/app.js` (routes). It uses `cors` so the UI on port 8080 can call it.

| Method | Endpoint | Body | Responses |
| --- | --- | --- | --- |
| GET | `/players?playerName=Jordan` | – | `200` player · `404` new player · `400` missing name |
| POST | `/players` | `{ "playerName": "Jordan" }` | `201` new player with `playerID`, `wins: 0`, `losses: 0` |
| PUT | `/players/:playerID` | `{ "wins": 3, "losses": 1 }` | `200` updated player · `404` unknown ID · `400` bad numbers |

**Trying it in Postman**
1. `POST http://localhost:5000/players` with raw JSON `{ "playerName": "Jordan" }`
2. `GET http://localhost:5000/players?playerName=Jordan`
3. `PUT http://localhost:5000/players/<playerID from step 1>` with `{ "wins": 1, "losses": 0 }`

## Testing

Neither test suite needs Docker or a running database.

**UI tests** (Vitest + React Testing Library), from the project root:
```bash
npm install
npm test
```
These cover the player name, wins, losses and win % display; the login screen showing first; logging in an existing player (Login button hidden); creating a new player after a 404; the server-down error; and a win or loss updating state before the PUT is sent.

**API tests** (Jest + Supertest, with DynamoDB mocked by `aws-sdk-client-mock`):
```bash
cd server
npm install
npm test
```
These cover GET (found / 404 / 400 / 500), POST (create / validation) and PUT (update / validation / 404).

## Project Structure

```
hangman/
├── public/                 # Static files copied as-is (favicon, manifest, robots.txt)
├── src/
│   ├── assets/hangman/     # 0.png (empty gallows) … 6.png (game over)
│   ├── components/         # Reusable UI components (see below)
│   ├── data/words.js       # Word bank with hints
│   ├── __tests__/          # UI unit tests (Vitest)
│   ├── api.js              # fetch + async/await calls to the API
│   ├── App.jsx             # Root component – owns game and player state
│   ├── main.jsx            # React entry point
│   └── index.css           # Global styles
├── index.html              # Vite HTML entry
├── vite.config.js
├── server/                 # Express API
│   ├── index.js            # Entry point: creates the table, starts the server
│   ├── app.js              # GET / POST / PUT routes
│   ├── db.js               # DynamoDB client (AWS SDK v3)
│   ├── createTable.js      # Players table + PlayerNameIndex GSI
│   ├── __tests__/          # API unit tests (Jest)
│   └── Dockerfile
├── Dockerfile              # Multi-stage build: Node builds, nginx serves
├── docker-compose.yml      # UI, API, DynamoDB Local, dynamodb-admin
├── AI_CONTRIBUTION.md
└── package.json
```

## Components

The app follows core React principles: the UI is split into small, single-purpose **function components**, data flows **down through props**, and user actions flow **up through callback props**. `App` is the single source of truth for state; values such as wrong letters, lives left and win/lose status are **derived** from state on each render instead of being stored separately.

| Component | Responsibility | Props |
| --- | --- | --- |
| `App` | Holds game state (`entry`, `guessedLetters`, `showModal`), player state (`player`, `isLoggedIn`) and game logic | – |
| `PlayerLogin` | Name entry form; only rendered while logged out | `onLogin`, `loading`, `error` |
| `PlayerStats` | Player name, wins, losses, win % and Log out button | `player`, `onLogout` |
| `Header` | Title and instructions | – |
| `HangmanDrawing` | Shows the picture that matches the number of wrong guesses | `wrongGuesses` |
| `LivesCounter` | Hearts and "lives left" text | `livesLeft`, `maxLives` |
| `WordDisplay` | Blanks / revealed letters of the word | `word`, `guessedLetters`, `reveal` |
| `Keyboard` | A–Z buttons for choosing a letter | `correctLetters`, `wrongLetters`, `disabled`, `onGuess` |
| `GuessedLetters` | Lists the letters the user has chosen | `correctLetters`, `wrongLetters` |
| `NewGameButton` | Starts a new round (reused in the pop-up) | `onNewGame`, `label` |
| `ResultModal` | Win / lose pop-up | `isWinner`, `word`, `onNewGame`, `onClose` |

## AI Contribution

AI assistance (Claude, by Anthropic) was used on this project. See [AI_CONTRIBUTION.md](AI_CONTRIBUTION.md) for details.

## Roadmap

- Difficulty levels (word length / number of lives)
- Word categories
- Win streaks and a leaderboard
- Sound effects

## Contributing

1. Fork the repository and create a feature branch.
2. Make your changes and run `npm run build` to make sure the project still builds.
3. Open a pull request describing your change.

## Authors and Acknowledgment

- **Jordan Hemmings** – developer
- Hangman artwork provided with the course assignment.
- Built with [Vite](https://vite.dev/guide/) and [React](https://react.dev/).

## License

This project was created for a class assignment and is intended for educational use.

## Project Status

Complete – includes the player-stats update (DynamoDB, API, login and win %).
