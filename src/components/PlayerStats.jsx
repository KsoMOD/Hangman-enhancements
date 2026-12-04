import { winPercentage } from '../api.js';

// Shows the logged-in player's name, record and winning percentage.
function PlayerStats({ player, onLogout }) {
  if (!player) return null;
  const { playerName, wins, losses } = player;
  return (
    <div className="player" data-testid="player-stats">
      <span className="player__name">
        Player: <strong>{playerName}</strong>
      </span>
      <span>
        W <strong data-testid="wins">{wins}</strong> · L{' '}
        <strong data-testid="losses">{losses}</strong>
      </span>
      <span>
        Win %: <strong data-testid="win-pct">{winPercentage(wins, losses)}%</strong>
      </span>
      <button className="btn btn--small" onClick={onLogout}>
        Log out
      </button>
    </div>
  );
}

export default PlayerStats;
