// Talks to the Hangman API (server/). Every call uses fetch with async/await.
export const API_URL = import.meta.env.VITE_API_URL || '/api';

// GET /players?playerName=... -> the player, or null on 404 (new player)
export async function getPlayer(playerName) {
  const res = await fetch(`${API_URL}/players?playerName=${encodeURIComponent(playerName)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Lookup failed (${res.status})`);
  return await res.json();
}

// POST /players -> the newly created player (wins 0, losses 0)
export async function createPlayer(playerName) {
  const res = await fetch(`${API_URL}/players`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerName }),
  });
  if (!res.ok) throw new Error(`Create failed (${res.status})`);
  return await res.json();
}

// PUT /players/:playerID -> the updated player
export async function updatePlayerStats(playerID, wins, losses) {
  const res = await fetch(`${API_URL}/players/${encodeURIComponent(playerID)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ wins, losses }),
  });
  if (!res.ok) throw new Error(`Update failed (${res.status})`);
  return await res.json();
}

// Log in an existing player, or create them if the GET returned 404.
export async function loginOrCreate(playerName) {
  const existing = await getPlayer(playerName);
  if (existing) return { player: existing, isNew: false };
  const created = await createPlayer(playerName);
  return { player: created, isNew: true };
}

export function winPercentage(wins, losses) {
  const total = wins + losses;
  return total === 0 ? 0 : Math.round((wins / total) * 100);
}
