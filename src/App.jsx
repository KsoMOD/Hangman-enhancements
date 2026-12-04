import { useState, useEffect } from 'react';
import Header from './components/Header.jsx';
import HangmanDrawing from './components/HangmanDrawing.jsx';
import LivesCounter from './components/LivesCounter.jsx';
import WordDisplay from './components/WordDisplay.jsx';
import Keyboard from './components/Keyboard.jsx';
import GuessedLetters from './components/GuessedLetters.jsx';
import NewGameButton from './components/NewGameButton.jsx';
import ResultModal from './components/ResultModal.jsx';
import PlayerLogin from './components/PlayerLogin.jsx';
import PlayerStats from './components/PlayerStats.jsx';
import { getRandomWord } from './data/words.js';
import { loginOrCreate, updatePlayerStats } from './api.js';
import { MAX_WRONG_GUESSES } from './components/HangmanDrawing.jsx';

// App is the single source of truth: it owns all game state and passes
// data down to child components through props. Children report user
// actions back up through callback props (onGuess, onNewGame, onLogin, ...).
function App() {
  const [entry, setEntry] = useState(getRandomWord);
  const [guessedLetters, setGuessedLetters] = useState([]);
  const [showModal, setShowModal] = useState(false);

  // Player state. The current player's stats are kept here so the UI can
  // update them locally before the PUT request is sent.
  const [player, setPlayer] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false); // hides the Login button
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [saveError, setSaveError] = useState('');

  const word = entry.word;

  // Derived values: computed from state on every render, never stored.
  const wrongLetters = guessedLetters.filter((l) => !word.includes(l));
  const correctLetters = guessedLetters.filter((l) => word.includes(l));
  const isLoser = wrongLetters.length >= MAX_WRONG_GUESSES;
  const isWinner = word.split('').every((l) => guessedLetters.includes(l));
  const isGameOver = isWinner || isLoser;

  // B) When a game ends, update the stats locally in state FIRST,
  //    then send the new totals to the API with a PUT request.
  const recordResult = async (won) => {
    if (!player) return;
    const updated = {
      ...player,
      wins: player.wins + (won ? 1 : 0),
      losses: player.losses + (won ? 0 : 1),
    };
    setPlayer(updated);
    try {
      await updatePlayerStats(updated.playerID, updated.wins, updated.losses);
      setSaveError('');
    } catch {
      setSaveError("Your result couldn't be saved to the server.");
    }
  };

  // The guess that ends the game opens the pop-up and records the result,
  // so each game is counted exactly once.
  const handleGuess = (letter) => {
    if (isGameOver || guessedLetters.includes(letter)) return;
    const next = [...guessedLetters, letter];
    setGuessedLetters(next);

    const won = word.split('').every((l) => next.includes(l));
    const lost = next.filter((l) => !word.includes(l)).length >= MAX_WRONG_GUESSES;
    if (won || lost) {
      setShowModal(true);
      recordResult(won);
    }
  };

  const handleNewGame = () => {
    setEntry(getRandomWord());
    setGuessedLetters([]);
    setShowModal(false);
  };

  // A) Look the player up with GET. On a 404 the API layer POSTs a new player.
  //    Either way the player is logged in and their name and stats are shown.
  const handleLogin = async (playerName) => {
    setLoginLoading(true);
    setLoginError('');
    try {
      const { player: p } = await loginOrCreate(playerName);
      setPlayer(p);
      setIsLoggedIn(true);
      handleNewGame();
    } catch {
      setLoginError('Could not reach the server. Make sure the API is running.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setPlayer(null);
    setIsLoggedIn(false);
    setSaveError('');
  };

  // Allow guessing with the physical keyboard too.
  useEffect(() => {
    const onKeyDown = (e) => {
      // Ignore keys while logged out or typing in a text box
      if (!isLoggedIn || e.target.tagName === 'INPUT') return;
      const key = e.key.toUpperCase();
      if (/^[A-Z]$/.test(key)) handleGuess(key);
      if (e.key === 'Enter' && isGameOver) handleNewGame();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isLoggedIn) {
    return (
      <div className="app">
        <Header />
        <PlayerLogin onLogin={handleLogin} loading={loginLoading} error={loginError} />
      </div>
    );
  }

  return (
    <div className="app">
      <Header />
      <PlayerStats player={player} onLogout={handleLogout} />
      {saveError && (
        <p className="save-error" role="alert">
          {saveError}
        </p>
      )}

      <main className="game">
        <section className="game__left">
          <HangmanDrawing wrongGuesses={wrongLetters.length} />
          <LivesCounter
            livesLeft={MAX_WRONG_GUESSES - wrongLetters.length}
            maxLives={MAX_WRONG_GUESSES}
          />
        </section>

        <section className="game__right">
          <p className="hint">
            <strong>Hint:</strong> {entry.hint}
          </p>
          <WordDisplay word={word} guessedLetters={guessedLetters} reveal={isLoser} />
          <GuessedLetters correctLetters={correctLetters} wrongLetters={wrongLetters} />
          <Keyboard
            correctLetters={correctLetters}
            wrongLetters={wrongLetters}
            disabled={isGameOver}
            onGuess={handleGuess}
          />
          <NewGameButton onNewGame={handleNewGame} />
        </section>
      </main>

      {showModal && (
        <ResultModal
          isWinner={isWinner}
          word={word}
          onNewGame={handleNewGame}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}

export default App;
