import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import App from '../App.jsx';

// Always use the word "HI" so the tests can win or lose on purpose.
vi.mock('../data/words.js', () => ({
  getRandomWord: () => ({ word: 'HI', hint: 'A greeting' }),
  default: [{ word: 'HI', hint: 'A greeting' }],
}));

const jsonResponse = (status, body) =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) });

afterEach(() => vi.restoreAllMocks());

async function login(name) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/enter your name/i), name);
  await user.click(screen.getByRole('button', { name: 'Login' }));
  return user;
}

test('shows the login form first, not the game', () => {
  render(<App />);
  expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument();
  expect(screen.queryByText('A greeting')).not.toBeInTheDocument();
});

test('existing player: GET finds them, shows name and stats, hides the Login button', async () => {
  const fetchMock = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() =>
      jsonResponse(200, { playerID: 'p1', playerName: 'Jordan', wins: 1, losses: 1 })
    );
  render(<App />);
  await login('Jordan');

  expect(await screen.findByText('Jordan')).toBeInTheDocument();
  expect(screen.getByTestId('win-pct')).toHaveTextContent('50%');
  expect(screen.queryByRole('button', { name: 'Login' })).not.toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock.mock.calls[0][0]).toContain('/players?playerName=Jordan');
});

test('new player: GET returns 404, then POST creates them', async () => {
  const fetchMock = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementationOnce(() => jsonResponse(404, { error: 'Player not found' }))
    .mockImplementationOnce(() =>
      jsonResponse(201, { playerID: 'p2', playerName: 'Newbie', wins: 0, losses: 0 })
    );
  render(<App />);
  await login('Newbie');

  expect(await screen.findByText('Newbie')).toBeInTheDocument();
  expect(fetchMock.mock.calls[1][1].method).toBe('POST');
});

test('shows an error if the server is down', async () => {
  vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
  render(<App />);
  await login('Jordan');
  expect(await screen.findByRole('alert')).toHaveTextContent(/could not reach the server/i);
});

test('winning updates the stats in state, then sends a PUT', async () => {
  const fetchMock = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementationOnce(() =>
      jsonResponse(200, { playerID: 'p1', playerName: 'Jordan', wins: 0, losses: 0 })
    )
    .mockImplementationOnce(() =>
      jsonResponse(200, { playerID: 'p1', playerName: 'Jordan', wins: 1, losses: 0 })
    );
  render(<App />);
  const user = await login('Jordan');
  await screen.findByText('Jordan');

  await user.click(screen.getByRole('button', { name: 'H' }));
  await user.click(screen.getByRole('button', { name: 'I' }));

  expect(await screen.findByText(/You Win/)).toBeInTheDocument();
  expect(screen.getByTestId('wins')).toHaveTextContent('1');
  expect(screen.getByTestId('win-pct')).toHaveTextContent('100%');
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  const [url, opts] = fetchMock.mock.calls[1];
  expect(url).toContain('/players/p1');
  expect(opts.method).toBe('PUT');
  expect(JSON.parse(opts.body)).toEqual({ wins: 1, losses: 0 });
});

test('losing adds one loss', async () => {
  const fetchMock = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementationOnce(() =>
      jsonResponse(200, { playerID: 'p1', playerName: 'Jordan', wins: 2, losses: 0 })
    )
    .mockImplementationOnce(() => jsonResponse(200, {}));
  render(<App />);
  const user = await login('Jordan');
  await screen.findByText('Jordan');

  for (const l of ['A', 'B', 'C', 'D', 'E', 'F']) {
    await user.click(screen.getByRole('button', { name: l }));
  }

  expect(await screen.findByText(/Game Over/)).toBeInTheDocument();
  expect(screen.getByTestId('losses')).toHaveTextContent('1');
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ wins: 2, losses: 1 });
});
