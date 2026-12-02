import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { CustomEmblemId, PlayerRecords, UserTeamIdentity } from '../types';
import { firestoreDb } from './firebaseClient';

export const PLAYER_NICK_STORAGE_KEY = 'vct_mayhem_player_nick';
export const LEADERBOARD_UPDATED_EVENT = 'vct-leaderboard-updated';
const LEADERBOARD_COLLECTION = 'leaderboard';

const VALID_EMBLEMS = new Set<CustomEmblemId>([
  'shield',
  'flame',
  'crown',
  'sword',
  'phoenix',
  'bolt',
]);

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  titles: number;
  bestOverallRating: number;
  bestStreak: number;
  runsPlayed: number;
  score: number;
  teamName?: string;
  teamEmblemId?: CustomEmblemId;
  teamColor?: string;
  teamLogoKey?: string;
  isCurrentUser?: boolean;
  updatedAt: string;
}

interface FirestoreLeaderboardDoc {
  playerName?: string;
  titles?: number;
  bestOverallRating?: number;
  bestStreak?: number;
  runsPlayed?: number;
  score?: number;
  teamName?: string;
  teamEmblemId?: string;
  teamColor?: string;
  teamLogoKey?: string;
  updatedAt?: Timestamp | null;
}

export function computeLeaderboardScore(
  records: Pick<PlayerRecords, 'titles' | 'bestOverallRating' | 'bestStreak'>
): number {
  return (
    Math.max(0, Math.floor(records.titles || 0)) * 100 +
    Math.min(100, Math.max(0, Math.round(records.bestOverallRating || 0))) * 2 +
    Math.max(0, Math.floor(records.bestStreak || 0)) * 25
  );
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

function sanitizeEmblem(raw?: string): CustomEmblemId {
  if (raw && VALID_EMBLEMS.has(raw as CustomEmblemId)) {
    return raw as CustomEmblemId;
  }
  return 'shield';
}

function mapFirestoreDoc(
  docId: string,
  raw: FirestoreLeaderboardDoc,
  currentUserId?: string | null
): LeaderboardEntry {
  const titles = typeof raw.titles === 'number' ? raw.titles : 0;
  const bestOverallRating = typeof raw.bestOverallRating === 'number' ? raw.bestOverallRating : 0;
  const bestStreak = typeof raw.bestStreak === 'number' ? raw.bestStreak : 0;
  const runsPlayed = typeof raw.runsPlayed === 'number' ? raw.runsPlayed : 0;
  const score =
    typeof raw.score === 'number'
      ? raw.score
      : computeLeaderboardScore({ titles, bestOverallRating, bestStreak });

  return {
    id: docId,
    playerName: (raw.playerName || 'Jogador').slice(0, 20),
    titles,
    bestOverallRating,
    bestStreak,
    runsPlayed,
    score,
    teamName: typeof raw.teamName === 'string' && raw.teamName.trim() ? raw.teamName.slice(0, 30) : undefined,
    teamEmblemId: raw.teamEmblemId ? sanitizeEmblem(raw.teamEmblemId) : undefined,
    teamColor: typeof raw.teamColor === 'string' && raw.teamColor.length >= 4 ? raw.teamColor.slice(0, 16) : undefined,
    teamLogoKey: typeof raw.teamLogoKey === 'string' && raw.teamLogoKey.trim() ? raw.teamLogoKey.slice(0, 60) : undefined,
    isCurrentUser: Boolean(currentUserId && docId === currentUserId),
    updatedAt:
      raw.updatedAt && typeof raw.updatedAt.toDate === 'function'
        ? raw.updatedAt.toDate().toISOString()
        : new Date().toISOString(),
  };
}

export function notifyLeaderboardUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LEADERBOARD_UPDATED_EVENT));
  }
}

export async function fetchOnlineLeaderboard(
  currentUserId?: string | null,
  maxEntries: number = 25
): Promise<LeaderboardEntry[]> {
  if (!firestoreDb) return [];

  try {
    const leaderboardQuery = query(
      collection(firestoreDb, LEADERBOARD_COLLECTION),
      orderBy('score', 'desc'),
      limit(maxEntries)
    );
    const snapshot = await getDocs(leaderboardQuery);
    const items = snapshot.docs.map(snap =>
      mapFirestoreDoc(snap.id, snap.data() as FirestoreLeaderboardDoc, currentUserId)
    );

    return items.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.titles !== a.titles) return b.titles - a.titles;
      return b.bestOverallRating - a.bestOverallRating;
    });
  } catch (err) {
    console.error('Erro ao carregar placar do Firebase:', err);
    return [];
  }
}

export async function fetchOwnLeaderboardRow(userId: string): Promise<LeaderboardEntry | null> {
  if (!firestoreDb) return null;

  try {
    const snap = await getDoc(doc(firestoreDb, LEADERBOARD_COLLECTION, userId));
    if (!snap.exists()) return null;
    return mapFirestoreDoc(snap.id, snap.data() as FirestoreLeaderboardDoc, userId);
  } catch {
    return null;
  }
}

export async function syncOnlineLeaderboardEntry(params: {
  userId: string;
  playerName: string;
  records: PlayerRecords;
  teamIdentity?: UserTeamIdentity;
}): Promise<LeaderboardEntry | null> {
  if (!firestoreDb) return null;

  const { userId, records, teamIdentity } = params;
  const cleanName = params.playerName.trim().slice(0, 20) || 'Jogador';

  try {
    const existing = await fetchOwnLeaderboardRow(userId);

    const mergedTitles = Math.min(
      10000,
      Math.max(0, Math.floor(records.titles || 0), existing?.titles || 0)
    );
    const mergedBestOvr = Math.min(
      100,
      Math.max(0, Math.round(records.bestOverallRating || 0), existing?.bestOverallRating || 0)
    );
    const mergedBestStreak = Math.min(
      10000,
      Math.max(0, Math.floor(records.bestStreak || 0), existing?.bestStreak || 0)
    );
    const mergedRuns = Math.min(
      100000,
      Math.max(0, Math.floor(records.runsPlayed || 0), existing?.runsPlayed || 0)
    );
    const computedScore =
      mergedTitles * 100 + mergedBestOvr * 2 + mergedBestStreak * 25;

    const isLocalDefaultTeam =
      !teamIdentity ||
      (teamIdentity.name === 'SEU ELENCO' && !teamIdentity.logoTeamKey && teamIdentity.emblemId === 'shield');

    const resolvedTeamName = (
      (!isLocalDefaultTeam ? teamIdentity?.name : existing?.teamName || teamIdentity?.name) ||
      'SEU ELENCO'
    )
      .trim()
      .slice(0, 30);
    const resolvedEmblemId = sanitizeEmblem(
      !isLocalDefaultTeam ? teamIdentity?.emblemId : existing?.teamEmblemId || teamIdentity?.emblemId
    );
    const resolvedColor = (
      (!isLocalDefaultTeam ? teamIdentity?.color : existing?.teamColor || teamIdentity?.color) ||
      '#ff4655'
    ).slice(0, 16);
    const resolvedLogoKey = (
      (!isLocalDefaultTeam
        ? teamIdentity?.logoTeamKey || ''
        : existing?.teamLogoKey || teamIdentity?.logoTeamKey || '')
    ).slice(0, 60);

    const ref = doc(firestoreDb, LEADERBOARD_COLLECTION, userId);
    await setDoc(ref, {
      playerName: cleanName,
      titles: mergedTitles,
      bestOverallRating: mergedBestOvr,
      bestStreak: mergedBestStreak,
      runsPlayed: mergedRuns,
      score: computedScore,
      teamName: resolvedTeamName || 'SEU ELENCO',
      teamEmblemId: resolvedEmblemId,
      teamColor: resolvedColor,
      teamLogoKey: resolvedLogoKey,
      updatedAt: serverTimestamp(),
    });

    const synced: LeaderboardEntry = {
      id: userId,
      playerName: cleanName,
      titles: mergedTitles,
      bestOverallRating: mergedBestOvr,
      bestStreak: mergedBestStreak,
      runsPlayed: mergedRuns,
      score: computedScore,
      teamName: resolvedTeamName || 'SEU ELENCO',
      teamEmblemId: resolvedEmblemId,
      teamColor: resolvedColor,
      teamLogoKey: resolvedLogoKey || undefined,
      isCurrentUser: true,
      updatedAt: new Date().toISOString(),
    };

    notifyLeaderboardUpdated();
    return synced;
  } catch (err) {
    console.error('Erro ao sincronizar placar no Firebase:', err);
    return null;
  }
}
