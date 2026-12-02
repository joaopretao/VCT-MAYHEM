import React, { useCallback, useEffect, useState } from 'react';
import { Crown, Edit3, Check, LogIn, RefreshCw, Flag, X } from 'lucide-react';
import { PlayerRecords } from '../types';
import {
  fetchOnlineLeaderboard,
  LEADERBOARD_UPDATED_EVENT,
  LeaderboardEntry,
} from '../utils/leaderboard';
import { ReportReason, submitLeaderboardReport } from '../utils/admin';
import { useAuth } from '../contexts/AuthContext';
import { TeamCrest } from './TeamCrest';
import { playSelectSound } from '../utils/audio';

interface LeaderboardPanelProps {
  records: PlayerRecords;
}

const REPORT_REASONS: { id: ReportReason; label: string }[] = [
  { id: 'nick_ofensivo', label: 'Nick ofensivo' },
  { id: 'time_ofensivo', label: 'Nome de equipe ofensivo' },
  { id: 'trapaca', label: 'Pontuação suspeita' },
  { id: 'outro', label: 'Outro motivo' },
];

export const LeaderboardPanel: React.FC<LeaderboardPanelProps> = ({ records: _records }) => {
  const { user, emailVerified, playerName, openAuthModal, updateNick } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [editingNick, setEditingNick] = useState(false);
  const [draftNick, setDraftNick] = useState(playerName);
  const [reportingEntry, setReportingEntry] = useState<LeaderboardEntry | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('nick_ofensivo');
  const [reportStatusMsg, setReportStatusMsg] = useState<string | null>(null);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    const data = await fetchOnlineLeaderboard(user?.uid, 25);
    setEntries(data);
    setLoading(false);
  }, [user?.uid]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  useEffect(() => {
    const handler = () => {
      loadEntries();
    };
    window.addEventListener(LEADERBOARD_UPDATED_EVENT, handler);
    return () => window.removeEventListener(LEADERBOARD_UPDATED_EVENT, handler);
  }, [loadEntries]);

  useEffect(() => {
    setDraftNick(playerName);
  }, [playerName]);

  const handleSaveNick = async () => {
    playSelectSound();
    await updateNick(draftNick);
    setEditingNick(false);
  };

  const handleSubmitReport = async () => {
    if (!user || !reportingEntry) return;
    playSelectSound();
    const res = await submitLeaderboardReport({
      reporterUid: user.uid,
      targetUserId: reportingEntry.id,
      targetPlayerName: reportingEntry.playerName,
      targetTeamName: reportingEntry.teamName,
      reason: reportReason,
    });
    setReportingEntry(null);
    setReportStatusMsg(
      res.error || 'Denúncia enviada para moderação. Obrigado por ajudar a comunidade!'
    );
    setTimeout(() => setReportStatusMsg(null), 4000);
  };

  return (
    <div className="space-y-3.5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-white/[0.08]">
        <div className="flex items-center gap-2">
          <Crown className="w-4 h-4 text-[#ff4655]" />
          <h3 className="text-sm font-mono-vct font-bold uppercase tracking-wider text-white">
            Placar de Líderes
          </h3>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[10px] font-mono-vct uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Online
          </span>
          <button
            type="button"
            onClick={() => {
              playSelectSound();
              loadEntries();
            }}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            title="Atualizar placar"
            aria-label="Atualizar placar"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-slate-300' : ''}`} />
          </button>
        </div>

        {/* Right Action: Login CTA (optional) or Inline Nick Editor */}
        <div className="flex items-center gap-2">
          {user ? (
            editingNick ? (
              <form
                onSubmit={e => {
                  e.preventDefault();
                  handleSaveNick();
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={draftNick}
                  onChange={e => setDraftNick(e.target.value)}
                  maxLength={20}
                  autoFocus
                  placeholder="Seu nick..."
                  className="px-2.5 py-1 rounded bg-[#0b0e14] border border-white/20 text-xs font-mono-vct text-white focus:outline-none focus:border-[#ff4655] w-36"
                />
                <button
                  type="submit"
                  className="p-1.5 rounded bg-[#ff4655] text-white hover:bg-[#ff4655]/90 transition-colors cursor-pointer"
                  title="Salvar nick"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playSelectSound();
                  setDraftNick(playerName);
                  setEditingNick(true);
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-mono-vct text-slate-300 transition-colors cursor-pointer"
              >
                <span>
                  Nick: <strong className="text-white">{playerName}</strong>
                </span>
                <Edit3 className="w-3 h-3 text-slate-400" />
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => {
                playSelectSound();
                openAuthModal();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/[0.04] hover:bg-[#ff4655]/15 border border-white/10 hover:border-[#ff4655]/50 text-xs font-mono-vct text-slate-200 transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-[#ff4655]" />
              <span>Entrar para participar do ranking</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Report Bar (only visible when reporting a specific entry) */}
      {reportingEntry && (
        <div className="p-3 rounded-md border border-white/12 bg-[#111621] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs font-mono-vct">
          <div className="flex items-center gap-2 text-slate-200">
            <Flag className="w-3.5 h-3.5 text-[#ff4655] shrink-0" />
            <span>
              Denunciar <strong className="text-white">{reportingEntry.playerName}</strong>:
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={reportReason}
              onChange={e => setReportReason(e.target.value as ReportReason)}
              className="px-2 py-1 rounded bg-[#0b0e14] border border-white/15 text-xs text-white focus:outline-none focus:border-[#ff4655]"
            >
              {REPORT_REASONS.map(r => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSubmitReport}
              className="px-2.5 py-1 rounded bg-[#ff4655] hover:bg-[#ff4655]/90 text-white font-bold uppercase cursor-pointer"
            >
              Enviar
            </button>
            <button
              type="button"
              onClick={() => setReportingEntry(null)}
              className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
              aria-label="Cancelar denúncia"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {reportStatusMsg && (
        <div className="px-3 py-2 rounded border border-emerald-500/30 bg-emerald-500/10 text-xs font-mono-vct text-emerald-200">
          {reportStatusMsg}
        </div>
      )}

      {/* Clean Table */}
      <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-[#0b0e14]/70">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/[0.08] text-[11px] font-mono-vct uppercase tracking-wider text-slate-400">
              <th className="py-2.5 px-3 w-12">#</th>
              <th className="py-2.5 px-3">Jogador / Equipe</th>
              <th className="py-2.5 px-3 text-right">Títulos</th>
              <th className="py-2.5 px-3 text-right">Melhor OVR</th>
              <th className="py-2.5 px-3 text-right hidden sm:table-cell">Seq.</th>
              <th className="py-2.5 px-3 text-right">Pontos</th>
              {user && emailVerified && <th className="py-2.5 px-2 w-9" aria-label="Ações" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05] text-xs sm:text-sm font-mono-vct">
            {loading && entries.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 px-3 text-center text-xs text-slate-400">
                  Carregando ranking...
                </td>
              </tr>
            ) : entries.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 px-3 text-center text-xs text-slate-400">
                  Nenhum jogador ranqueado ainda. Entre na sua conta no canto superior direito e inaugure o topo!
                </td>
              </tr>
            ) : (
              entries.map((entry, idx) => {
                const rank = idx + 1;
                const isFirst = rank === 1;
                return (
                  <tr
                    key={entry.id}
                    className={
                      entry.isCurrentUser
                        ? 'bg-[#ff4655]/[0.08] text-white'
                        : 'text-slate-300 hover:bg-white/[0.02]'
                    }
                  >
                    <td className="py-2.5 px-3 font-bold">
                      <span className={isFirst ? 'text-amber-400' : 'text-slate-400'}>#{rank}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamCrest
                          emblemId={entry.teamEmblemId || 'shield'}
                          color={entry.teamColor || '#ff4655'}
                          logoTeamKey={entry.teamLogoKey}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold truncate max-w-[130px] sm:max-w-none">
                              {entry.playerName}
                            </span>
                            {entry.isCurrentUser && (
                              <span className="px-1.5 py-0.5 rounded bg-[#ff4655]/20 text-[#ff4655] text-[10px] uppercase tracking-wider font-bold">
                                Você
                              </span>
                            )}
                          </div>
                          {entry.teamName && (
                            <div className="text-[10px] uppercase tracking-wider text-slate-400 truncate">
                              {entry.teamName}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{entry.titles}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums">{entry.bestOverallRating}</td>
                    <td className="py-2.5 px-3 text-right tabular-nums hidden sm:table-cell">
                      {entry.bestStreak}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold tabular-nums text-white">
                      {entry.score}
                    </td>
                    {user && emailVerified && (
                      <td className="py-2.5 px-2 text-right">
                        {!entry.isCurrentUser && (
                          <button
                            type="button"
                            onClick={() => {
                              playSelectSound();
                              setReportingEntry(entry);
                            }}
                            className="p-1 rounded text-slate-500 hover:text-[#ff4655] hover:bg-white/[0.05] transition-colors cursor-pointer"
                            title="Denunciar nick, time ou pontuação"
                            aria-label={`Denunciar ${entry.playerName}`}
                          >
                            <Flag className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <p className="text-[11px] font-mono-vct text-slate-500">
        Pontuação: 100 pts por título + 2 pts por melhor OVR + 25 pts por maior sequência.
      </p>
    </div>
  );
};
