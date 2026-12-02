import {
  collection,
  deleteDoc,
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
import { containsOffensiveText, stripUnsafeChars } from './moderation';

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
    if (saved && saved.trim().length > 0) return stripUnsafeChars(saved).slice(0, 20) || 'Jogador';
  } catch {
    // ignore storage errors
  }
  return 'Jogador';
}

export function setPlayerNick(nick: string): string {
  const clean = stripUnsafeChars(nick).slice(0, 20);
  const safe = !clean || containsOffensiveText(clean) ? 'Jogador' : clean;
  try {
    localStorage.setItem(PLAYER_NICK_STORAGE_KEY, safe);
  } catch {
    // ignore storage errors
  }
  return safe;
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
    playerName: stripUnsafeChars(raw.playerName || 'Jogador').slice(0, 20) || 'Jogador',
    titles,
    bestOverallRating,
    bestStreak,
    runsPlayed,
    score,
    teamName:
      typeof raw.teamName === 'string' && raw.teamName.trim()
        ? stripUnsafeChars(raw.teamName).slice(0, 30)
        : undefined,
    teamEmblemId: raw.teamEmblemId ? sanitizeEmblem(raw.teamEmblemId) : undefined,
    teamColor:
      typeof raw.teamColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.teamColor)
        ? raw.teamColor
        : undefined,
    teamLogoKey:
      typeof raw.teamLogoKey === 'string' &&
      raw.teamLogoKey.trim() &&
      /^[a-zA-Z0-9_.-]{1,60}$/.test(raw.teamLogoKey)
        ? raw.teamLogoKey
        : undefined,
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

export async function deleteOwnLeaderboardEntry(userId: string): Promise<void> {
  if (!firestoreDb) return;
  await deleteDoc(doc(firestoreDb, LEADERBOARD_COLLECTION, userId));
  notifyLeaderboardUpdated();
}

export async function syncOnlineLeaderboardEntry(params: {
  userId: string;
  emailVerified: boolean;
  playerName: string;
  records: PlayerRecords;
  teamIdentity?: UserTeamIdentity;
}): Promise<LeaderboardEntry | null> {
  if (!firestoreDb || !params.emailVerified) return null;

  const { userId, records, teamIdentity } = params;
  const rawName = stripUnsafeChars(params.playerName).slice(0, 20);
  const cleanName = !rawName || containsOffensiveText(rawName) ? 'Jogador' : rawName;

  try {
    const existing = await fetchOwnLeaderboardRow(userId);

    const desiredTitles = Math.max(0, Math.floor(records.titles || 0), existing?.titles || 0);
    const desiredRuns = Math.max(
      desiredTitles,
      Math.floor(records.runsPlayed || 0),
      existing?.runsPlayed || 0
    );
    const desiredBestOvr = Math.min(
      100,
      Math.max(0, Math.round(records.bestOverallRating || 0), existing?.bestOverallRating || 0)
    );
    const desiredBestStreak = Math.max(
      0,
      Math.floor(records.bestStreak || 0),
      existing?.bestStreak || 0
    );

    // Enforce anti-cheat step bounds matching firestore.rules
    const maxAllowedTitles = existing ? Math.min(10000, existing.titles + 1) : 1;
    const maxAllowedRuns = existing ? Math.min(100000, existing.runsPlayed + 1) : 3;
    const mergedTitles = Math.min(desiredTitles, maxAllowedTitles);
    const mergedRuns = Math.max(mergedTitles, Math.min(desiredRuns, maxAllowedRuns));
    const maxAllowedStreak = existing
      ? Math.min(mergedTitles, existing.bestStreak + 1)
      : mergedTitles;
    const mergedBestStreak = Math.min(desiredBestStreak, maxAllowedStreak);
    const mergedBestOvr = desiredBestOvr;

    const computedScore =
      mergedTitles * 100 + mergedBestOvr * 2 + mergedBestStreak * 25;

    const isLocalDefaultTeam =
      !teamIdentity ||
      (teamIdentity.name === 'SEU ELENCO' &&
        !teamIdentity.logoTeamKey &&
        teamIdentity.emblemId === 'shield');

    const candidateTeamName = stripUnsafeChars(
      (!isLocalDefaultTeam ? teamIdentity?.name : existing?.teamName || teamIdentity?.name) ||
        'SEU ELENCO'
    ).slice(0, 30);
    const resolvedTeamName =
      !candidateTeamName || containsOffensiveText(candidateTeamName)
        ? 'SEU ELENCO'
        : candidateTeamName;

    const resolvedEmblemId = sanitizeEmblem(
      !isLocalDefaultTeam
        ? teamIdentity?.emblemId
        : existing?.teamEmblemId || teamIdentity?.emblemId
    );
    const rawColor = (
      (!isLocalDefaultTeam ? teamIdentity?.color : existing?.teamColor || teamIdentity?.color) ||
      '#ff4655'
    ).slice(0, 16);
    const resolvedColor = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : '#ff4655';
    const rawLogoKey = (
      !isLocalDefaultTeam
        ? teamIdentity?.logoTeamKey || ''
        : existing?.teamLogoKey || teamIdentity?.logoTeamKey || ''
    ).slice(0, 60);
    const resolvedLogoKey = /^[a-zA-Z0-9_.-]{0,60}$/.test(rawLogoKey) ? rawLogoKey : '';

    // Skip write if cloud document is already 100% identical (saves quota & preserves cooldown)
    if (
      existing &&
      existing.playerName === cleanName &&
      existing.titles === mergedTitles &&
      existing.bestOverallRating === mergedBestOvr &&
      existing.bestStreak === mergedBestStreak &&
      existing.runsPlayed === mergedRuns &&
      existing.score === computedScore &&
      (existing.teamName || 'SEU ELENCO') === resolvedTeamName &&
      (existing.teamEmblemId || 'shield') === resolvedEmblemId &&
      (existing.teamColor || '#ff4655') === resolvedColor &&
      (existing.teamLogoKey || '') === resolvedLogoKey
    ) {
      return existing;
    }

    const ref = doc(firestoreDb, LEADERBOARD_COLLECTION, userId);
    await setDoc(ref, {
      playerName: cleanName,
      titles: mergedTitles,
      bestOverallRating: mergedBestOvr,
      bestStreak: mergedBestStreak,
      runsPlayed: mergedRuns,
      score: computedScore,
      teamName: resolvedTeamName,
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
      teamName: resolvedTeamName,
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
