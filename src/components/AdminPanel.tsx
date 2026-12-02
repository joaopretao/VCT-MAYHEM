import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldAlert,
  Trophy,
  Flag,
  Users,
  ScrollText,
  ArrowLeft,
  RefreshCw,
  Trash2,
  RotateCcw,
  Eraser,
  Eye,
  Ban,
  CheckCircle2,
  XCircle,
  Search,
  MessageSquare,
} from 'lucide-react';
import { DocumentSnapshot } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { LeaderboardEntry } from '../utils/leaderboard';
import {
  AdminAuditLog,
  AdminAuthUser,
  adminDeleteLeaderboardEntry,
  adminDeleteSupportTicket,
  adminResetLeaderboardScore,
  adminSanitizeNames,
  adminUpdateReportStatus,
  adminUpdateSupportStatus,
  fetchAdminLeaderboardPage,
  fetchAdminLogs,
  fetchAdminReports,
  fetchAdminSupportTickets,
  fetchAdminUsersApi,
  PlayerReport,
  postAdminUserAction,
  SupportTicket,
} from '../utils/admin';
import { TeamCrest } from './TeamCrest';
import { playSelectSound } from '../utils/audio';

type AdminTab = 'leaderboard' | 'reports' | 'support' | 'users' | 'logs';

interface AdminPanelProps {
  onBackHome: () => void;
}

const REASON_LABELS: Record<string, string> = {
  nick_ofensivo: 'Nick ofensivo',
  time_ofensivo: 'Time ofensivo',
  trapaca: 'Suspeita de trapaça',
  outro: 'Outro',
};

const SUPPORT_CATEGORY_LABELS: Record<string, string> = {
  bug: 'Bug',
  sugestao: 'Sugestão',
  outro: 'Outro',
};

export const AdminPanel: React.FC<AdminPanelProps> = ({ onBackHome }) => {
  const { user, isAdmin, loading: authLoading, openAuthModal } = useAuth();
  const [tab, setTab] = useState<AdminTab>('leaderboard');

  // Leaderboard moderation state
  const [lbItems, setLbItems] = useState<LeaderboardEntry[]>([]);
  const [lbCursor, setLbCursor] = useState<DocumentSnapshot | null>(null);
  const [lbHasMore, setLbHasMore] = useState(false);
  const [lbLoading, setLbLoading] = useState(false);

  // Reports state
  const [reports, setReports] = useState<PlayerReport[]>([]);
  const [reportFilter, setReportFilter] = useState<'open' | 'all'>('open');
  const [reportsLoading, setReportsLoading] = useState(false);

  // Support tickets state
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [supportFilter, setSupportFilter] = useState<'open' | 'all'>('open');
  const [supportLoading, setSupportLoading] = useState(false);

  // Users state
  const [authUsers, setAuthUsers] = useState<AdminAuthUser[]>([]);
  const [revealedEmails, setRevealedEmails] = useState<Record<string, string>>({});
  const [usersNextToken, setUsersNextToken] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [usersNotice, setUsersNotice] = useState<string | null>(null);
  const [usersLoading, setUsersLoading] = useState(false);

  // Audit log state
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const [actionBanner, setActionBanner] = useState<string | null>(null);

  const flashBanner = (msg: string) => {
    setActionBanner(msg);
    setTimeout(() => setActionBanner(null), 3500);
  };

  const loadLeaderboard = useCallback(async (append: boolean = false, cursor?: DocumentSnapshot | null) => {
    setLbLoading(true);
    try {
      const res = await fetchAdminLeaderboardPage(append ? cursor : null, 50);
      setLbItems(prev => (append ? [...prev, ...res.items] : res.items));
      setLbCursor(res.lastDoc);
      setLbHasMore(res.hasMore);
    } finally {
      setLbLoading(false);
    }
  }, []);

  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    try {
      const data = await fetchAdminReports(reportFilter);
      setReports(data);
    } finally {
      setReportsLoading(false);
    }
  }, [reportFilter]);

  const loadSupport = useCallback(async () => {
    setSupportLoading(true);
    try {
      const data = await fetchAdminSupportTickets(supportFilter);
      setTickets(data);
    } finally {
      setSupportLoading(false);
    }
  }, [supportFilter]);

  const loadUsers = useCallback(
    async (opts?: { append?: boolean; pageToken?: string | null; search?: string }) => {
      if (!user) return;
      setUsersLoading(true);
      setUsersNotice(null);
      try {
        const res = await fetchAdminUsersApi(user, {
          search: opts?.search,
          pageToken: opts?.append ? opts.pageToken : undefined,
        });
        if (res.serviceAccountMissing || res.error) {
          setUsersNotice(res.error || 'Serviço de listagem de usuários não configurado.');
        }
        setAuthUsers(prev => (opts?.append ? [...prev, ...res.users] : res.users));
        setUsersNextToken(res.nextPageToken);
      } finally {
        setUsersLoading(false);
      }
    },
    [user]
  );

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const data = await fetchAdminLogs();
      setLogs(data);
    } finally {
      setLogsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin || !user) return;
    if (tab === 'leaderboard') loadLeaderboard(false, null);
    else if (tab === 'reports') loadReports();
    else if (tab === 'support') loadSupport();
    else if (tab === 'users') loadUsers({ search: userSearch });
    else if (tab === 'logs') loadLogs();
  }, [tab, isAdmin, user, loadLeaderboard, loadReports, loadSupport, loadUsers, loadLogs]);

  if (authLoading) {
    return (
      <div className="flex-1 flex items-center justify-center py-20 text-xs font-mono-vct text-slate-400">
        Verificando credenciais no servidor...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-md border border-white/12 bg-[#0b0e14] p-6 space-y-4 text-center">
          <ShieldAlert className="w-8 h-8 text-[#ff4655] mx-auto" />
          <h2 className="font-display text-3xl uppercase text-white">Acesso Restrito</h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            O painel administrativo exige autenticação com marcador{' '}
            <code className="px-1.5 py-0.5 rounded bg-white/[0.06] font-mono-vct text-white">
              admin: true
            </code>{' '}
            validado diretamente no servidor do Firebase.
          </p>
          <div className="flex items-center justify-center gap-2 pt-2">
            {!user && (
              <button
                type="button"
                onClick={openAuthModal}
                className="px-4 py-2 rounded bg-[#ff4655] text-xs font-mono-vct font-bold uppercase text-white cursor-pointer"
              >
                Entrar
              </button>
            )}
            <button
              type="button"
              onClick={onBackHome}
              className="px-4 py-2 rounded border border-white/15 text-xs font-mono-vct text-slate-200 hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar ao jogo</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl w-full mx-auto py-3 md:py-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 text-[#ff4655]" />
          <div>
            <h1 className="font-display text-2xl sm:text-3xl uppercase text-white leading-none">
              Painel de Administração
            </h1>
            <p className="text-xs font-mono-vct text-slate-400 mt-1">
              Conectado como {user.email} · Moderação &amp; Auditoria
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            playSelectSound();
            onBackHome();
          }}
          className="self-start sm:self-auto px-3 py-1.5 rounded border border-white/12 bg-white/[0.04] hover:border-white/30 text-xs font-mono-vct text-slate-200 flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Voltar ao Início</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {(
          [
            { id: 'leaderboard', label: 'Placar', Icon: Trophy },
            { id: 'reports', label: 'Denúncias', Icon: Flag },
            { id: 'support', label: 'Suporte', Icon: MessageSquare },
            { id: 'users', label: 'Usuários', Icon: Users },
            { id: 'logs', label: 'Registro', Icon: ScrollText },
          ] as const
        ).map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              playSelectSound();
              setTab(t.id);
            }}
            className={`px-3.5 py-2 rounded text-xs font-mono-vct font-bold uppercase tracking-wider flex items-center gap-1.5 border transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[#ff4655] border-[#ff4655] text-white'
                : 'bg-[#0b0e14]/80 border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <t.Icon className="w-3.5 h-3.5" />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {actionBanner && (
        <div className="px-3.5 py-2 rounded border border-emerald-500/35 bg-emerald-500/10 text-xs font-mono-vct text-emerald-200">
          {actionBanner}
        </div>
      )}

      {/* TAB 1: LEADERBOARD MODERATION */}
      {tab === 'leaderboard' && (
        <div className="space-y-3 rounded-md border border-white/[0.08] bg-[#0b0e14]/85 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono-vct text-slate-300">
              Listando até 50 por página ({lbItems.length} carregados)
            </span>
            <button
              type="button"
              onClick={() => loadLeaderboard(false, null)}
              className="px-2.5 py-1 rounded border border-white/12 text-xs font-mono-vct text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${lbLoading ? 'animate-spin' : ''}`} />
              <span>Atualizar</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded border border-white/[0.08]">
            <table className="w-full text-left border-collapse text-xs font-mono-vct">
              <thead>
                <tr className="border-b border-white/[0.08] text-slate-400 uppercase">
                  <th className="py-2 px-3">Jogador / Time</th>
                  <th className="py-2 px-3 text-right">Títulos</th>
                  <th className="py-2 px-3 text-right">OVR</th>
                  <th className="py-2 px-3 text-right">Runs</th>
                  <th className="py-2 px-3 text-right">Pontos</th>
                  <th className="py-2 px-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {lbItems.map(item => {
                  const suspicious =
                    item.titles > 50 || item.titles > item.runsPlayed || item.score > 5500;
                  return (
                    <tr key={item.id} className={suspicious ? 'bg-amber-500/10' : 'hover:bg-white/[0.02]'}>
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2">
                          <TeamCrest
                            emblemId={item.teamEmblemId || 'shield'}
                            color={item.teamColor || '#ff4655'}
                            logoTeamKey={item.teamLogoKey}
                            size="xs"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate max-w-[160px]">
                              {item.playerName}
                              {suspicious && (
                                <span className="ml-1.5 px-1 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px]">
                                  Suspeito
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[160px]">
                              {item.teamName || 'SEU ELENCO'} · {item.id.slice(0, 8)}…
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums">{item.titles}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{item.bestOverallRating}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{item.runsPlayed}</td>
                      <td className="py-2 px-3 text-right font-bold tabular-nums text-white">{item.score}</td>
                      <td className="py-2 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={async () => {
                              await adminSanitizeNames(user, item.id, item.playerName);
                              flashBanner(`Nick/time de ${item.playerName} moderado.`);
                              loadLeaderboard(false, null);
                            }}
                            className="p-1.5 rounded border border-white/10 hover:border-amber-400/50 text-slate-300 hover:text-amber-300 cursor-pointer"
                            title="Limpar nick e nome de time"
                          >
                            <Eraser className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await adminResetLeaderboardScore(user, item.id, item.playerName);
                              flashBanner(`Pontuação de ${item.playerName} zerada.`);
                              loadLeaderboard(false, null);
                            }}
                            className="p-1.5 rounded border border-white/10 hover:border-amber-400/50 text-slate-300 hover:text-amber-300 cursor-pointer"
                            title="Zerar pontuação"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await adminDeleteLeaderboardEntry(user, item.id, item.playerName);
                              flashBanner(`${item.playerName} removido do placar.`);
                              loadLeaderboard(false, null);
                            }}
                            className="p-1.5 rounded border border-rose-500/30 hover:bg-rose-500/20 text-rose-300 cursor-pointer"
                            title="Remover do placar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!lbLoading && lbItems.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">
                      Nenhum registro no placar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {lbHasMore && (
            <button
              type="button"
              onClick={() => loadLeaderboard(true, lbCursor)}
              className="px-3 py-1.5 rounded border border-white/15 text-xs font-mono-vct text-slate-200 hover:text-white cursor-pointer"
            >
              Carregar mais 50
            </button>
          )}
        </div>
      )}

      {/* TAB 2: REPORTS */}
      {tab === 'reports' && (
        <div className="space-y-3 rounded-md border border-white/[0.08] bg-[#0b0e14]/85 p-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setReportFilter('open')}
                className={`px-2.5 py-1 rounded text-xs font-mono-vct cursor-pointer ${
                  reportFilter === 'open' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Abertas
              </button>
              <button
                type="button"
                onClick={() => setReportFilter('all')}
                className={`px-2.5 py-1 rounded text-xs font-mono-vct cursor-pointer ${
                  reportFilter === 'all' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Todas
              </button>
            </div>
            <button
              type="button"
              onClick={loadReports}
              className="px-2.5 py-1 rounded border border-white/12 text-xs font-mono-vct text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${reportsLoading ? 'animate-spin' : ''}`} />
              <span>Atualizar</span>
            </button>
          </div>

          <div className="space-y-2">
            {reports.map(r => (
              <div
                key={r.id}
                className="p-3 rounded border border-white/[0.08] bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono-vct"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white">{r.targetPlayerName}</span>
                    {r.targetTeamName && <span className="text-slate-400">({r.targetTeamName})</span>}
                    <span className="px-1.5 py-0.5 rounded bg-[#ff4655]/15 text-[#ff4655] text-[10px] uppercase">
                      {REASON_LABELS[r.reason] || r.reason}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase">{r.status}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    UID alvo: {r.targetUserId} · {new Date(r.createdAt).toLocaleString('pt-BR')}
                  </div>
                </div>

                {r.status === 'open' && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={async () => {
                        await adminSanitizeNames(user, r.targetUserId, r.targetPlayerName);
                        await adminUpdateReportStatus(user, r.id, 'resolved', r.targetPlayerName);
                        flashBanner(`Nick moderado e denúncia resolvida.`);
                        loadReports();
                      }}
                      className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-500/35 text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                    >
                      Limpar Nome
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteLeaderboardEntry(user, r.targetUserId, r.targetPlayerName);
                        await adminUpdateReportStatus(user, r.id, 'resolved', r.targetPlayerName);
                        flashBanner(`Entrada removida do placar e denúncia resolvida.`);
                        loadReports();
                      }}
                      className="px-2.5 py-1 rounded bg-rose-500/20 border border-rose-500/35 text-rose-200 hover:bg-rose-500/30 cursor-pointer"
                    >
                      Remover do Placar
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminUpdateReportStatus(user, r.id, 'resolved', r.targetPlayerName);
                        loadReports();
                      }}
                      className="p-1.5 rounded border border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                      title="Marcar como resolvida"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminUpdateReportStatus(user, r.id, 'dismissed', r.targetPlayerName);
                        loadReports();
                      }}
                      className="p-1.5 rounded border border-white/15 text-slate-400 hover:text-white cursor-pointer"
                      title="Ignorar denúncia"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
            {!reportsLoading && reports.length === 0 && (
              <p className="py-6 text-center text-xs font-mono-vct text-slate-400">
                Nenhuma denúncia encontrada nesta fila.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: SUPPORT TICKETS */}
      {tab === 'support' && (
        <div className="space-y-3 rounded-md border border-white/[0.08] bg-[#0b0e14]/85 p-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSupportFilter('open')}
                className={`px-2.5 py-1 rounded text-xs font-mono-vct cursor-pointer ${
                  supportFilter === 'open' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Abertos
              </button>
              <button
                type="button"
                onClick={() => setSupportFilter('all')}
                className={`px-2.5 py-1 rounded text-xs font-mono-vct cursor-pointer ${
                  supportFilter === 'all' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Todos
              </button>
            </div>
            <button
              type="button"
              onClick={loadSupport}
              className="px-2.5 py-1 rounded border border-white/12 text-xs font-mono-vct text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${supportLoading ? 'animate-spin' : ''}`} />
              <span>Atualizar</span>
            </button>
          </div>

          <div className="space-y-2">
            {tickets.map(t => (
              <div
                key={t.id}
                className="p-3 rounded border border-white/[0.08] bg-white/[0.02] flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs font-mono-vct"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white">{t.playerName}</span>
                    <span className="text-slate-400">{t.email}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold ${
                        t.category === 'bug'
                          ? 'bg-rose-500/20 text-rose-300'
                          : t.category === 'sugestao'
                            ? 'bg-sky-500/20 text-sky-300'
                            : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {SUPPORT_CATEGORY_LABELS[t.category] || t.category}
                    </span>
                    <span className="text-[10px] text-slate-500 uppercase">
                      Aba: {t.pageContext} · {t.status}
                    </span>
                  </div>
                  <p className="font-sans text-sm text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                    {t.message}
                  </p>
                  <div className="text-[11px] text-slate-500">
                    {new Date(t.createdAt).toLocaleString('pt-BR')} · UID: {t.uid}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {t.status === 'open' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateSupportStatus(user, t.id, 'resolved', t.playerName);
                          flashBanner('Chamado marcado como resolvido.');
                          loadSupport();
                        }}
                        className="p-1.5 rounded border border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                        title="Marcar como resolvido"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateSupportStatus(user, t.id, 'dismissed', t.playerName);
                          flashBanner('Chamado arquivado.');
                          loadSupport();
                        }}
                        className="p-1.5 rounded border border-white/15 text-slate-400 hover:text-white cursor-pointer"
                        title="Arquivar chamado"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await adminDeleteSupportTicket(user, t.id, t.playerName);
                      flashBanner('Chamado excluído.');
                      loadSupport();
                    }}
                    className="p-1.5 rounded border border-rose-500/30 hover:bg-rose-500/20 text-rose-300 cursor-pointer"
                    title="Excluir chamado"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {!supportLoading && tickets.length === 0 && (
              <p className="py-6 text-center text-xs font-mono-vct text-slate-400">
                Nenhum chamado de suporte encontrado.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: USERS (SERVERLESS / MASKED EMAILS) */}
      {tab === 'users' && (
        <div className="space-y-3 rounded-md border border-white/[0.08] bg-[#0b0e14]/85 p-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              loadUsers({ search: userSearch });
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={e => setUserSearch(e.target.value)}
                placeholder="Buscar por nick, e-mail ou UID..."
                className="w-full pl-8 pr-3 py-2 rounded bg-[#111621] border border-white/15 text-xs font-mono-vct text-white focus:outline-none focus:border-[#ff4655]"
              />
            </div>
            <button
              type="submit"
              disabled={usersLoading}
              className="px-3 py-2 rounded bg-[#ff4655] text-xs font-mono-vct font-bold uppercase text-white cursor-pointer"
            >
              Buscar
            </button>
          </form>

          {usersNotice && (
            <div className="p-3 rounded border border-amber-500/35 bg-amber-500/10 text-xs text-amber-200 leading-relaxed">
              {usersNotice}
            </div>
          )}

          <div className="overflow-x-auto rounded border border-white/[0.08]">
            <table className="w-full text-left border-collapse text-xs font-mono-vct">
              <thead>
                <tr className="border-b border-white/[0.08] text-slate-400 uppercase">
                  <th className="py-2 px-3">Nick</th>
                  <th className="py-2 px-3">E-mail</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {authUsers.map(u => {
                  const fullEmail = revealedEmails[u.uid];
                  return (
                    <tr key={u.uid} className="hover:bg-white/[0.02]">
                      <td className="py-2 px-3">
                        <div className="font-bold text-white">{u.displayName}</div>
                        <div className="text-[10px] text-slate-500">{u.uid}</div>
                      </td>
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-300">{fullEmail || u.maskedEmail}</span>
                          {!fullEmail && (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await postAdminUserAction(user, {
                                  action: 'reveal_email',
                                  targetUid: u.uid,
                                });
                                if (res.email) {
                                  setRevealedEmails(prev => ({ ...prev, [u.uid]: res.email! }));
                                } else if (res.error) {
                                  flashBanner(res.error);
                                }
                              }}
                              className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
                              title="Revelar e-mail (registra na auditoria)"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-3">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] uppercase ${
                            u.disabled
                              ? 'bg-rose-500/20 text-rose-300'
                              : u.emailVerified
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {u.disabled ? 'Banida' : u.emailVerified ? 'Verificada' : 'Não verificada'}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right">
                        {!u.isAdmin && (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await postAdminUserAction(user, {
                                action: u.disabled ? 'unban' : 'ban',
                                targetUid: u.uid,
                              });
                              if (res.error) flashBanner(res.error);
                              else {
                                flashBanner(
                                  u.disabled ? 'Conta desbanida.' : 'Conta banida e removida do placar.'
                                );
                                loadUsers({ search: userSearch });
                              }
                            }}
                            className={`px-2.5 py-1 rounded border text-[11px] inline-flex items-center gap-1 cursor-pointer ${
                              u.disabled
                                ? 'border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/15'
                                : 'border-rose-500/35 text-rose-300 hover:bg-rose-500/15'
                            }`}
                          >
                            <Ban className="w-3 h-3" />
                            <span>{u.disabled ? 'Desbanir' : 'Banir'}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {!usersLoading && authUsers.length === 0 && !usersNotice && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400">
                      Nenhum usuário encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {usersNextToken && (
            <button
              type="button"
              onClick={() => loadUsers({ append: true, pageToken: usersNextToken, search: userSearch })}
              className="px-3 py-1.5 rounded border border-white/15 text-xs font-mono-vct text-slate-200 hover:text-white cursor-pointer"
            >
              Carregar mais usuários
            </button>
          )}
        </div>
      )}

      {/* TAB 4: AUDIT LOGS */}
      {tab === 'logs' && (
        <div className="space-y-3 rounded-md border border-white/[0.08] bg-[#0b0e14]/85 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono-vct text-slate-300">
              Últimas 50 ações administrativas registradas (imutável)
            </span>
            <button
              type="button"
              onClick={loadLogs}
              className="px-2.5 py-1 rounded border border-white/12 text-xs font-mono-vct text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${logsLoading ? 'animate-spin' : ''}`} />
              <span>Atualizar</span>
            </button>
          </div>

          <div className="space-y-2">
            {logs.map(log => (
              <div
                key={log.id}
                className="p-2.5 rounded border border-white/[0.07] bg-white/[0.02] text-xs font-mono-vct flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="px-1.5 py-0.5 rounded bg-white/[0.08] text-white uppercase text-[10px] mr-2">
                    {log.action}
                  </span>
                  <span className="text-slate-200">{log.details}</span>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Por {log.adminEmail || log.adminUid} · Alvo: {log.targetId}
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {new Date(log.createdAt).toLocaleString('pt-BR')}
                </span>
              </div>
            ))}
            {!logsLoading && logs.length === 0 && (
              <p className="py-6 text-center text-xs font-mono-vct text-slate-400">
                Nenhuma ação registrada ainda.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
