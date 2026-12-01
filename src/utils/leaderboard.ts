import { PlayerRecords } from '../types';
import { supabase } from './supabaseClient';

export const PLAYER_NICK_STORAGE_KEY = 'vct_mayhem_player_nick';
export const LEADERBOARD_UPDATED_EVENT = 'vct-leaderboard-updated';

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

interface LeaderboardDbRow {
  user_id: string;
  player_name: string;
  titles: number;
  best_overall_rating: number;
  best_streak: number;
  runs_played: number;
  score: number;
  updated_at: string;
}

export function computeLeaderboardScore(
  records: Pick<PlayerRecords, 'titles' | 'bestOverallRating' | 'bestStreak'>
): number {
  return records.titles * 100 + records.bestOverallRating * 2 + records.bestStreak * 25;
}

export function getPlayerNick(): string {
  try {
    const saved = localStorage.getItem(PLAYER_NICK_STORAGE_KEY);
    if (saved && saved.trim().length > 0) return saved.trim().slice(0, 20);
  } catch {
    // ignore storage errors
  }
  return 'Jogador';
}

export function setPlayerNick(nick: string): string {
  const clean = nick.trim().slice(0, 20) || 'Jogador';
  try {
    localStorage.setItem(PLAYER_NICK_STORAGE_KEY, clean);
  } catch {
    // ignore storage errors
  }
  return clean;
}

function mapDbRow(row: LeaderboardDbRow, currentUserId?: string | null): LeaderboardEntry {
  return {
    id: row.user_id,
    playerName: row.player_name,
    titles: row.titles,
    bestOverallRating: row.best_overall_rating,
    bestStreak: row.best_streak,
    runsPlayed: row.runs_played,
    score: row.score,
    isCurrentUser: Boolean(currentUserId && row.user_id === currentUserId),
    updatedAt: row.updated_at,
  };
}

export function notifyLeaderboardUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LEADERBOARD_UPDATED_EVENT));
  }
}

export async function fetchOnlineLeaderboard(
  currentUserId?: string | null,
  limit: number = 25
): Promise<LeaderboardEntry[]> {
  const { data, error } = await supabase
    .from('leaderboard_entries')
    .select('user_id, player_name, titles, best_overall_rating, best_streak, runs_played, score, updated_at')
    .order('score', { ascending: false })
    .order('titles', { ascending: false })
    .order('best_overall_rating', { ascending: false })
    .limit(limit);

  if (error || !data) {
    if (error) console.error('Erro ao carregar placar online:', error.message);
    return [];
  }

  return (data as LeaderboardDbRow[]).map(row => mapDbRow(row, currentUserId));
}

export async function fetchOwnLeaderboardRow(userId: string): Promise<LeaderboardEntry | null> {
  const { data, error } = await supabase
    .from('leaderboard_entries')
    .select('user_id, player_name, titles, best_overall_rating, best_streak, runs_played, score, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return mapDbRow(data as LeaderboardDbRow, userId);
}

export async function syncOnlineLeaderboardEntry(params: {
  userId: string;
  playerName: string;
  records: PlayerRecords;
}): Promise<LeaderboardEntry | null> {
  const { userId, records } = params;
  const cleanName = params.playerName.trim().slice(0, 20) || 'Jogador';

  const existing = await fetchOwnLeaderboardRow(userId);

  const mergedTitles = Math.max(records.titles || 0, existing?.titles || 0);
  const mergedBestOvr = Math.min(
    100,
    Math.max(Math.round(records.bestOverallRating || 0), existing?.bestOverallRating || 0)
  );
  const mergedBestStreak = Math.max(records.bestStreak || 0, existing?.bestStreak || 0);
  const mergedRuns = Math.max(records.runsPlayed || 0, existing?.runsPlayed || 0);

  const { data, error } = await supabase
    .from('leaderboard_entries')
    .upsert(
      {
        user_id: userId,
        player_name: cleanName,
        titles: mergedTitles,
        best_overall_rating: mergedBestOvr,
        best_streak: mergedBestStreak,
        runs_played: mergedRuns,
      },
      { onConflict: 'user_id' }
    )
    .select('user_id, player_name, titles, best_overall_rating, best_streak, runs_played, score, updated_at')
    .single();

  if (error || !data) {
    if (error) console.error('Erro ao sincronizar placar:', error.message);
    return null;
  }

  const mapped = mapDbRow(data as LeaderboardDbRow, userId);
  notifyLeaderboardUpdated();
  return mapped;
}
