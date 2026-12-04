import { useState } from 'react';

// Name entry. App only renders this while isLoggedIn is false,
// so the Login button disappears once the player is logged in.
function PlayerLogin({ onLogin, loading, error }) {
  const [name, setName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim()) onLogin(name.trim());
  };

  return (
    <form className="login" onSubmit={handleSubmit}>
      <h2>Who's playing?</h2>
      <label htmlFor="playerName">Enter your name to track your wins and losses</label>
      <input
        id="playerName"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Player name"
        maxLength={30}
        disabled={loading}
        autoFocus
      />
      <button type="submit" className="btn btn--primary" disabled={loading || !name.trim()}>
        {loading ? 'Logging in...' : 'Login'}
      </button>
      {error && (
        <p className="login__error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

export default PlayerLogin;
