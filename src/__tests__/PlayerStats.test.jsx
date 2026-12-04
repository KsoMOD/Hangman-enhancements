import { render, screen } from '@testing-library/react';
import PlayerStats from '../components/PlayerStats.jsx';
import { winPercentage } from '../api.js';

describe('PlayerStats', () => {
  test('shows the player name, wins, losses and win %', () => {
    render(
      <PlayerStats
        player={{ playerID: '1', playerName: 'Jordan', wins: 3, losses: 1 }}
        onLogout={() => {}}
      />
    );
    expect(screen.getByText('Jordan')).toBeInTheDocument();
    expect(screen.getByTestId('wins')).toHaveTextContent('3');
    expect(screen.getByTestId('losses')).toHaveTextContent('1');
    expect(screen.getByTestId('win-pct')).toHaveTextContent('75%');
  });

  test('a new player shows 0%', () => {
    render(
      <PlayerStats
        player={{ playerID: '2', playerName: 'New', wins: 0, losses: 0 }}
        onLogout={() => {}}
      />
    );
    expect(screen.getByTestId('win-pct')).toHaveTextContent('0%');
  });

  test('renders nothing without a player', () => {
    const { container } = render(<PlayerStats player={null} onLogout={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('winPercentage', () => {
  test('calculates and rounds', () => {
    expect(winPercentage(1, 2)).toBe(33);
    expect(winPercentage(2, 0)).toBe(100);
    expect(winPercentage(0, 0)).toBe(0);
  });
});
