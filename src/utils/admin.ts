import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  DocumentSnapshot,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { firestoreDb } from './firebaseClient';
import { LeaderboardEntry, notifyLeaderboardUpdated } from './leaderboard';

export type ReportReason = 'nick_ofensivo' | 'time_ofensivo' | 'trapaca' | 'outro';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';
export type SupportCategory = 'bug' | 'sugestao' | 'outro';

export interface SupportTicket {
  id: string;
  uid: string;
  playerName: string;
  email: string;
  category: SupportCategory;
  message: string;
  pageContext: string;
  status: ReportStatus;
  createdAt: string;
  resolvedBy?: string;
}

export interface PlayerReport {
  id: string;
  targetUserId: string;
  targetPlayerName: string;
  targetTeamName: string;
  reason: ReportReason;
  reporterUid: string;
  status: ReportStatus;
  createdAt: string;
  resolvedBy?: string;
}

export interface AdminAuditLog {
  id: string;
  adminUid: string;
  adminEmail: string;
  action: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface AdminAuthUser {
  uid: string;
  displayName: string;
  maskedEmail: string;
  emailVerified: boolean;
  disabled: boolean;
  isAdmin: boolean;
  createdAt?: string;
  lastSignInAt?: string;
}

function tsToIso(ts?: Timestamp | null): string {
  if (ts && typeof ts.toDate === 'function') {
    return ts.toDate().toISOString();
  }
  return new Date().toISOString();
}

export async function submitLeaderboardReport(params: {
  reporterUid: string;
  targetUserId: string;
  targetPlayerName: string;
  targetTeamName?: string;
  reason: ReportReason;
}): Promise<{ error?: string }> {
  if (!firestoreDb) return { error: 'Firebase não configurado.' };

  try {
    await addDoc(collection(firestoreDb, 'denuncias'), {
      targetUserId: params.targetUserId.slice(0, 128),
      targetPlayerName: (params.targetPlayerName || 'Jogador').slice(0, 20),
      targetTeamName: (params.targetTeamName || '').slice(0, 30),
      reason: params.reason,
      reporterUid: params.reporterUid,
      status: 'open',
      createdAt: serverTimestamp(),
    });
    return {};
  } catch (err) {
    console.error('Erro ao enviar denúncia:', err);
    return { error: 'Não foi possível enviar a denúncia. Verifique se seu e-mail está confirmado.' };
  }
}

async function appendAdminLog(params: {
  adminUser: User;
  action: string;
  targetId: string;
  details: string;
}): Promise<void> {
  if (!firestoreDb) return;
  await addDoc(collection(firestoreDb, 'registroAdmin'), {
    adminUid: params.adminUser.uid,
    adminEmail: (params.adminUser.email || '').slice(0, 120),
    action: params.action.slice(0, 60),
    targetId: params.targetId.slice(0, 128),
    details: params.details.slice(0, 300),
    createdAt: serverTimestamp(),
  });
}

export async function fetchAdminLeaderboardPage(
  cursor?: DocumentSnapshot | null,
  pageSize: number = 50
): Promise<{ items: LeaderboardEntry[]; lastDoc: DocumentSnapshot | null; hasMore: boolean }> {
  if (!firestoreDb) return { items: [], lastDoc: null, hasMore: false };

  const q = cursor
    ? query(
        collection(firestoreDb, 'leaderboard'),
        orderBy('score', 'desc'),
        startAfter(cursor),
        limit(pageSize)
      )
    : query(collection(firestoreDb, 'leaderboard'), orderBy('score', 'desc'), limit(pageSize));

  const snap = await getDocs(q);
  const items: LeaderboardEntry[] = snap.docs.map(d => {
    const raw = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      playerName: String(raw.playerName || 'Jogador'),
      titles: Number(raw.titles || 0),
      bestOverallRating: Number(raw.bestOverallRating || 0),
      bestStreak: Number(raw.bestStreak || 0),
      runsPlayed: Number(raw.runsPlayed || 0),
      score: Number(raw.score || 0),
      teamName: typeof raw.teamName === 'string' ? raw.teamName : undefined,
      teamEmblemId: raw.teamEmblemId as LeaderboardEntry['teamEmblemId'],
      teamColor: typeof raw.teamColor === 'string' ? raw.teamColor : undefined,
      teamLogoKey: typeof raw.teamLogoKey === 'string' && raw.teamLogoKey ? raw.teamLogoKey : undefined,
      updatedAt: tsToIso(raw.updatedAt as Timestamp | undefined),
    };
  });

  const lastDoc = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
  return { items, lastDoc, hasMore: snap.docs.length === pageSize };
}

export async function adminResetLeaderboardScore(adminUser: User, targetUid: string, nick: string): Promise<void> {
  if (!firestoreDb) return;
  await updateDoc(doc(firestoreDb, 'leaderboard', targetUid), {
    titles: 0,
    bestOverallRating: 0,
    bestStreak: 0,
    runsPlayed: 0,
    score: 0,
    updatedAt: serverTimestamp(),
  });
  await appendAdminLog({
    adminUser,
    action: 'reset_score',
    targetId: targetUid,
    details: `Pontuação zerada para ${nick}`,
  });
  notifyLeaderboardUpdated();
}

export async function adminSanitizeNames(adminUser: User, targetUid: string, oldNick: string): Promise<void> {
  if (!firestoreDb) return;
  await updateDoc(doc(firestoreDb, 'leaderboard', targetUid), {
    playerName: 'Jogador',
    teamName: 'SEU ELENCO',
    updatedAt: serverTimestamp(),
  });
  await appendAdminLog({
    adminUser,
    action: 'moderate_names',
    targetId: targetUid,
    details: `Nick/time moderado (anterior: ${oldNick})`,
  });
  notifyLeaderboardUpdated();
}

export async function adminDeleteLeaderboardEntry(adminUser: User, targetUid: string, nick: string): Promise<void> {
  if (!firestoreDb) return;
  await deleteDoc(doc(firestoreDb, 'leaderboard', targetUid));
  await appendAdminLog({
    adminUser,
    action: 'delete_leaderboard_entry',
    targetId: targetUid,
    details: `Removido do placar: ${nick}`,
  });
  notifyLeaderboardUpdated();
}

export async function fetchAdminReports(statusFilter: 'open' | 'all' = 'open'): Promise<PlayerReport[]> {
  if (!firestoreDb) return [];
  const q =
    statusFilter === 'open'
      ? query(
          collection(firestoreDb, 'denuncias'),
          where('status', '==', 'open'),
          orderBy('createdAt', 'desc'),
          limit(50)
        )
      : query(collection(firestoreDb, 'denuncias'), orderBy('createdAt', 'desc'), limit(50));

  const snap = await getDocs(q);
  return snap.docs.map(d => {
    const raw = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      targetUserId: String(raw.targetUserId || ''),
      targetPlayerName: String(raw.targetPlayerName || 'Jogador'),
      targetTeamName: String(raw.targetTeamName || ''),
      reason: (raw.reason as ReportReason) || 'outro',
      reporterUid: String(raw.reporterUid || ''),
      status: (raw.status as ReportStatus) || 'open',
      createdAt: tsToIso(raw.createdAt as Timestamp | undefined),
      resolvedBy: typeof raw.resolvedBy === 'string' ? raw.resolvedBy : undefined,
    };
  });
}

export async function adminUpdateReportStatus(
  adminUser: User,
  reportId: string,
  status: 'resolved' | 'dismissed',
  targetNick: string
): Promise<void> {
  if (!firestoreDb) return;
  await updateDoc(doc(firestoreDb, 'denuncias', reportId), {
    status,
    resolvedAt: serverTimestamp(),
    resolvedBy: (adminUser.email || adminUser.uid).slice(0, 120),
  });
  await appendAdminLog({
    adminUser,
    action: `report_${status}`,
    targetId: reportId,
    details: `Denúncia contra ${targetNick} marcada como ${status}`,
  });
}

export async function submitSupportTicket(params: {
  uid: string;
  playerName: string;
  email: string;
  category: SupportCategory;
  message: string;
  pageContext: string;
}): Promise<{ error?: string }> {
  if (!firestoreDb) return { error: 'Firebase não configurado.' };

  try {
    await addDoc(collection(firestoreDb, 'suporte'), {
      uid: params.uid,
      playerName: (params.playerName || 'Jogador').slice(0, 20),
      email: (params.email || '').slice(0, 120),
      category: params.category,
      message: params.message.trim().slice(0, 800),
      pageContext: (params.pageContext || 'home').slice(0, 40),
      status: 'open',
      createdAt: serverTimestamp(),
    });
    return {};
  } catch (err) {
    console.error('Erro ao enviar chamado de suporte:', err);
    return {
      error: 'Não foi possível enviar sua mensagem. Confira se seu e-mail está verificado.',
    };
  }
}

export async function fetchAdminSupportTickets(
  statusFilter: 'open' | 'all' = 'open'
): Promise<SupportTicket[]> {
  if (!firestoreDb) return [];
  const q =
    statusFilter === 'open'
      ? query(
          collection(firestoreDb, 'suporte'),
          where('status', '==', 'open'),
          orderBy('createdAt', 'desc'),
          limit(50)
        )
      : query(collection(firestoreDb, 'suporte'), orderBy('createdAt', 'desc'), limit(50));

  const snap = await getDocs(q);
  return snap.docs.map(d => {
    const raw = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      uid: String(raw.uid || ''),
      playerName: String(raw.playerName || 'Jogador'),
      email: String(raw.email || ''),
      category: (raw.category as SupportCategory) || 'outro',
      message: String(raw.message || ''),
      pageContext: String(raw.pageContext || 'home'),
      status: (raw.status as ReportStatus) || 'open',
      createdAt: tsToIso(raw.createdAt as Timestamp | undefined),
      resolvedBy: typeof raw.resolvedBy === 'string' ? raw.resolvedBy : undefined,
    };
  });
}

export async function adminUpdateSupportStatus(
  adminUser: User,
  ticketId: string,
  status: 'resolved' | 'dismissed',
  playerName: string
): Promise<void> {
  if (!firestoreDb) return;
  await updateDoc(doc(firestoreDb, 'suporte', ticketId), {
    status,
    resolvedAt: serverTimestamp(),
    resolvedBy: (adminUser.email || adminUser.uid).slice(0, 120),
  });
  await appendAdminLog({
    adminUser,
    action: `support_${status}`,
    targetId: ticketId,
    details: `Chamado de ${playerName} marcado como ${status}`,
  });
}

export async function deleteOwnSupportTickets(uid: string): Promise<void> {
  if (!firestoreDb) return;
  const q = query(collection(firestoreDb, 'suporte'), where('uid', '==', uid), limit(50));
  const snap = await getDocs(q);
  await Promise.all(snap.docs.map(d => deleteDoc(doc(firestoreDb!, 'suporte', d.id))));
}

export async function adminDeleteSupportTicket(
  adminUser: User,
  ticketId: string,
  playerName: string
): Promise<void> {
  if (!firestoreDb) return;
  await deleteDoc(doc(firestoreDb, 'suporte', ticketId));
  await appendAdminLog({
    adminUser,
    action: 'support_deleted',
    targetId: ticketId,
    details: `Chamado de ${playerName} excluído`,
  });
}

export async function fetchAdminLogs(): Promise<AdminAuditLog[]> {
  if (!firestoreDb) return [];
  const q = query(collection(firestoreDb, 'registroAdmin'), orderBy('createdAt', 'desc'), limit(50));
  const snap = await getDocs(q);
  return snap.docs.map(d => {
    const raw = d.data() as Record<string, unknown>;
    return {
      id: d.id,
      adminUid: String(raw.adminUid || ''),
      adminEmail: String(raw.adminEmail || ''),
      action: String(raw.action || ''),
      targetId: String(raw.targetId || ''),
      details: String(raw.details || ''),
      createdAt: tsToIso(raw.createdAt as Timestamp | undefined),
    };
  });
}

export async function fetchAdminUsersApi(
  adminUser: User,
  opts?: { search?: string; pageToken?: string | null }
): Promise<{
  users: AdminAuthUser[];
  nextPageToken: string | null;
  serviceAccountMissing?: boolean;
  error?: string;
}> {
  try {
    const token = await adminUser.getIdToken();
    const params = new URLSearchParams();
    if (opts?.search) params.set('search', opts.search);
    if (opts?.pageToken) params.set('pageToken', opts.pageToken);

    const res = await fetch(`/api/admin/users?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.status === 501) {
      return { users: [], nextPageToken: null, serviceAccountMissing: true, error: data.message };
    }
    if (!res.ok) {
      return { users: [], nextPageToken: null, error: data.message || 'Erro ao carregar usuários.' };
    }
    return {
      users: Array.isArray(data.users) ? data.users : [],
      nextPageToken: data.nextPageToken || null,
    };
  } catch {
    return {
      users: [],
      nextPageToken: null,
      serviceAccountMissing: true,
      error: 'API /api/admin/users indisponível localmente (rode via Vercel ou vercel dev).',
    };
  }
}

export async function postAdminUserAction(
  adminUser: User,
  payload: { action: 'reveal_email' | 'ban' | 'unban'; targetUid: string }
): Promise<{ email?: string; disabled?: boolean; error?: string }> {
  try {
    const token = await adminUser.getIdToken();
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      return { error: data.message || 'Falha na ação administrativa.' };
    }
    if (payload.action === 'ban') notifyLeaderboardUpdated();
    return data;
  } catch {
    return { error: 'Erro de conexão com a API administrativa.' };
  }
}
