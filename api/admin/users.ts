import type { IncomingMessage, ServerResponse } from 'node:http';
import { App, cert, getApps, initializeApp, ServiceAccount } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

function getServiceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw || !raw.trim()) return null;
  try {
    return JSON.parse(raw) as ServiceAccount;
  } catch {
    return null;
  }
}

function getAdminApp(): App | null {
  const existing = getApps();
  if (existing.length > 0) return existing[0];
  const sa = getServiceAccount();
  if (!sa) return null;
  return initializeApp({
    credential: cert(sa),
  });
}

function maskEmail(email?: string): string {
  if (!email) return 'sem-email';
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  const visible = local.slice(0, 2);
  return `${visible}•••@${domain}`;
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.end(JSON.stringify(body));
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return {};
  }
}

async function verifyAdminCaller(req: IncomingMessage, app: App) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  try {
    const decoded = await getAuth(app).verifyIdToken(token, true);
    if (decoded.admin !== true) return null;
    return decoded;
  } catch {
    return null;
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const app = getAdminApp();
  if (!app) {
    sendJson(res, 501, {
      error: 'SERVICE_ACCOUNT_MISSING',
      message:
        'Configure a variável FIREBASE_SERVICE_ACCOUNT na Vercel para gerenciar contas de login pelo servidor.',
    });
    return;
  }

  const caller = await verifyAdminCaller(req, app);
  if (!caller) {
    sendJson(res, 403, { error: 'FORBIDDEN', message: 'Acesso restrito a administradores.' });
    return;
  }

  const auth = getAuth(app);
  const db = getFirestore(app);

  try {
    if (req.method === 'GET') {
    const url = new URL(req.url || '/', 'http://localhost');
    const pageToken = url.searchParams.get('pageToken') || undefined;
    const search = (url.searchParams.get('search') || '').trim().toLowerCase();

    const listResult = await auth.listUsers(50, pageToken);
    const filtered = search
      ? listResult.users.filter(
          u =>
            (u.email || '').toLowerCase().includes(search) ||
            (u.displayName || '').toLowerCase().includes(search) ||
            u.uid.toLowerCase().includes(search)
        )
      : listResult.users;

    sendJson(res, 200, {
      users: filtered.map(u => ({
        uid: u.uid,
        displayName: u.displayName || 'Sem nick',
        maskedEmail: maskEmail(u.email),
        emailVerified: u.emailVerified,
        disabled: u.disabled,
        isAdmin: Boolean(u.customClaims?.admin),
        createdAt: u.metadata.creationTime,
        lastSignInAt: u.metadata.lastSignInTime,
      })),
      nextPageToken: listResult.pageToken || null,
    });
    return;
  }

  if (req.method === 'POST') {
    const body = await readJsonBody(req);
    const action = typeof body.action === 'string' ? body.action : '';
    const targetUid = typeof body.targetUid === 'string' ? body.targetUid.trim() : '';

    if (!targetUid || !/^[a-zA-Z0-9_-]{1,128}$/.test(targetUid)) {
      sendJson(res, 400, { error: 'BAD_REQUEST', message: 'targetUid inválido.' });
      return;
    }

    if (action === 'reveal_email') {
      const targetUser = await auth.getUser(targetUid);
      await db.collection('registroAdmin').add({
        adminUid: caller.uid,
        adminEmail: caller.email || '',
        action: 'reveal_email',
        targetId: targetUid,
        details: 'Visualizou e-mail completo no painel de usuários',
        createdAt: FieldValue.serverTimestamp(),
      });
      sendJson(res, 200, { email: targetUser.email || 'sem-email' });
      return;
    }

    if (action === 'ban' || action === 'unban') {
      if (targetUid === caller.uid) {
        sendJson(res, 400, { error: 'SELF_BAN', message: 'Você não pode banir a própria conta.' });
        return;
      }
      const disabled = action === 'ban';
      await auth.updateUser(targetUid, { disabled });
      if (disabled) {
        await auth.revokeRefreshTokens(targetUid);
        await db.collection('leaderboard').doc(targetUid).delete();
      }
      await db.collection('registroAdmin').add({
        adminUid: caller.uid,
        adminEmail: caller.email || '',
        action: disabled ? 'ban_user' : 'unban_user',
        targetId: targetUid,
        details: disabled
          ? 'Conta suspensa, tokens revogados e removida do placar'
          : 'Conta reativada no Firebase Auth',
        createdAt: FieldValue.serverTimestamp(),
      });
      sendJson(res, 200, { ok: true, disabled });
      return;
    }

    sendJson(res, 400, { error: 'UNKNOWN_ACTION', message: 'Ação desconhecida.' });
    return;
  }

    sendJson(res, 405, { error: 'METHOD_NOT_ALLOWED' });
  } catch (err) {
    console.error('Admin API error:', err);
    sendJson(res, 500, { error: 'INTERNAL_ERROR', message: 'Erro interno no servidor administrativo.' });
  }
}
