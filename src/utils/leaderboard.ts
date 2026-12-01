import { PlayerRecords } from '../types';

export const LEADERBOARD_STORAGE_KEY = 'vct_mayhem_leaderboard';
export const PLAYER_NICK_STORAGE_KEY = 'vct_mayhem_player_nick';

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  titles: number;
  bestOverallRating: number;
  bestStreak: number;
  runsPlayed: number;
  score: number;
  isCurrentUser?: boolean;
  updatedAt: string;
}

const DEFAULT_SEED_ENTRIES: Omit<LeaderboardEntry, 'score'>[] = [
  {
    id: 'seed-saadhak',
    playerName: 'SaadhakTatico',
    titles: 4,
    bestOverallRating: 94,
    bestStreak: 3,
    runsPlayed: 12,
    updatedAt: '2026-11-20T12:00:00.000Z',
  },
  {
    id: 'seed-aspas',
    playerName: 'aspas_fan',
    titles: 3,
    bestOverallRating: 92,
    bestStreak: 2,
    runsPlayed: 9,
    updatedAt: '2026-11-22T15:30:00.000Z',
  },
  {
    id: 'seed-boaster',
    playerName: 'BoasterIGL',
    titles: 2,
    bestOverallRating: 89,
    bestStreak: 2,
    runsPlayed: 8,
    updatedAt: '2026-11-24T18:10:00.000Z',
  },
  {
    id: 'seed-less',
    playerName: 'LessClutch',
    titles: 1,
    bestOverallRating: 86,
    bestStreak: 1,
    runsPlayed: 5,
    updatedAt: '2026-11-25T20:00:00.000Z',
  },
];

export function computeLeaderboardScore(records: Pick<PlayerRecords, 'titles' | 'bestOverallRating' | 'bestStreak'>): number {
  return records.titles * 100 + records.bestOverallRating * 2 + records.bestStreak * 25;
}

export function getPlayerNick(): string {
  try {
    const saved = localStorage.getItem(PLAYER_NICK_STORAGE_KEY);
    if (saved && saved.trim().length > 0) return saved.trim().slice(0, 20);
  } catch {
    // ignore storage errors
  }
  return 'Você';
}

export function setPlayerNick(nick: string): string {
  const clean = nick.trim().slice(0, 20) || 'Você';
  try {
    localStorage.setItem(PLAYER_NICK_STORAGE_KEY, clean);
  } catch {
    // ignore storage errors
  }
  return clean;
}

export function loadLeaderboard(records: PlayerRecords): LeaderboardEntry[] {
  let stored: LeaderboardEntry[] = [];
  try {
    const raw = localStorage.getItem(LEADERBOARD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        stored = parsed.filter((item): item is LeaderboardEntry => Boolean(item && item.id && !item.isCurrentUser));
      }
    }
  } catch {
    stored = [];
  }

  if (stored.length === 0) {
    stored = DEFAULT_SEED_ENTRIES.map(entry => ({
      ...entry,
      score: computeLeaderboardScore(entry),
    }));
    try {
      localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // ignore storage errors
    }
  }

  const currentUserEntry: LeaderboardEntry = {
    id: 'current-user',
    playerName: getPlayerNick(),
    titles: records.titles,
    bestOverallRating: records.bestOverallRating,
    bestStreak: records.bestStreak,
    runsPlayed: records.runsPlayed,
    score: computeLeaderboardScore(records),
    isCurrentUser: true,
    updatedAt: new Date().toISOString(),
  };

  return [...stored, currentUserEntry].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.titles !== a.titles) return b.titles - a.titles;
    return b.bestOverallRating - a.bestOverallRating;
  });
}
