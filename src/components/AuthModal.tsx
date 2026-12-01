import React, { useEffect, useState } from 'react';
import { X, LogIn, UserPlus, LogOut, Crown, Check, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PlayerRecords } from '../types';
import { computeLeaderboardScore } from '../utils/leaderboard';
import { playSelectSound } from '../utils/audio';

interface AuthModalProps {
  records: PlayerRecords;
}

export const AuthModal: React.FC<AuthModalProps> = ({ records }) => {
  const {
    user,
    playerName,
    isAuthModalOpen,
    closeAuthModal,
    signIn,
    signUp,
    signOut,
    updateNick,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nick, setNick] = useState(playerName === 'Jogador' ? '' : playerName);
  const [editNickValue, setEditNickValue] = useState(playerName);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [nickSavedMsg, setNickSavedMsg] = useState(false);

  useEffect(() => {
    setEditNickValue(playerName);
  }, [playerName, isAuthModalOpen]);

  useEffect(() => {
    if (!isAuthModalOpen) {
      setErrorMsg(null);
      setInfoMsg(null);
      setNickSavedMsg(false);
    }
  }, [isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await signIn(email, password);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          playSelectSound();
          closeAuthModal();
        }
      } else {
        if (!nick.trim()) {
          setErrorMsg('Escolha um nick para aparecer no placar.');
          setSubmitting(false);
          return;
        }
        const res = await signUp(email, password, nick);
        if (res.error) {
          setErrorMsg(res.error);
        } else if (res.needsEmailConfirmation) {
          setInfoMsg(
            'Conta criada! Enviamos um link de confirmação para o seu e-mail. Confirme lá e depois clique em Entrar para ativar seu placar.'
          );
          setMode('login');
        } else {
          playSelectSound();
          closeAuthModal();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfileNick = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editNickValue.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);
    const res = await updateNick(editNickValue);
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
    } else {
      playSelectSound();
      setNickSavedMsg(true);
      setTimeout(() => setNickSavedMsg(false), 2000);
    }
  };

  const currentScore = computeLeaderboardScore(records);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={closeAuthModal}
    >
      <div
        className="relative w-full max-w-md rounded-md border border-white/12 bg-[#0b0e14] p-5 shadow-2xl space-y-4"
        onClick={e => e.stopPropagation()}
      >
        <div className="absolute inset-x-0 top-0 h-[2px] bg-[#ff4655]" aria-hidden />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-[#ff4655]" />
              <h2 className="font-mono-vct text-sm font-bold uppercase tracking-wider text-white">
                {user ? 'Sua Conta no Ranking' : 'Conta do Ranking VCT'}
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {user
                ? 'Seus títulos e recordes sincronizam automaticamente no placar global.'
                : 'Opcional — jogue sem conta normalmente ou entre para disputar o placar global.'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {user ? (
          <div className="space-y-4 pt-1">
            {/* Connected Account Summary */}
            <div className="p-3 rounded border border-white/[0.08] bg-white/[0.03] space-y-2">
              <div className="flex items-center justify-between text-xs font-mono-vct">
                <span className="text-slate-400">E-mail vinculado</span>
                <span className="text-slate-200 truncate max-w-[220px]">{user.email}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-center font-mono-vct">
                <div className="p-2 rounded bg-[#0b0e14]/80">
                  <div className="text-[10px] uppercase text-slate-400">Títulos</div>
                  <div className="text-sm font-bold text-amber-400">{records.titles}</div>
                </div>
                <div className="p-2 rounded bg-[#0b0e14]/80">
                  <div className="text-[10px] uppercase text-slate-400">Melhor OVR</div>
                  <div className="text-sm font-bold text-white">{records.bestOverallRating}</div>
                </div>
                <div className="p-2 rounded bg-[#0b0e14]/80">
                  <div className="text-[10px] uppercase text-slate-400">Pontos</div>
                  <div className="text-sm font-bold text-[#ff4655]">{currentScore}</div>
                </div>
              </div>
            </div>

            {/* Edit Nick */}
            <form onSubmit={handleSaveProfileNick} className="space-y-1.5">
              <label className="block text-xs font-mono-vct uppercase tracking-wider text-slate-300">
                Nick no Placar
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={editNickValue}
                  onChange={e => setEditNickValue(e.target.value)}
                  maxLength={20}
                  required
                  className="flex-1 px-3 py-2 rounded bg-[#111621] border border-white/15 text-sm font-mono-vct text-white focus:outline-none focus:border-[#ff4655]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3 py-2 rounded bg-[#ff4655] hover:bg-[#ff4655]/90 disabled:opacity-50 text-xs font-mono-vct font-bold uppercase tracking-wider text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>Salvar</span>
                </button>
              </div>
              {nickSavedMsg && (
                <p className="text-xs font-mono-vct text-emerald-400">Nick atualizado no ranking!</p>
              )}
            </form>

            {errorMsg && (
              <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}

            <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-mono-vct text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                Sincronizado online
              </span>
              <button
                type="button"
                onClick={async () => {
                  playSelectSound();
                  await signOut();
                  closeAuthModal();
                }}
                className="px-3 py-1.5 rounded border border-white/12 hover:border-rose-500/50 hover:text-rose-300 text-xs font-mono-vct text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sair da conta</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded bg-[#111621] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  playSelectSound();
                  setMode('login');
                  setErrorMsg(null);
                }}
                className={`py-1.5 rounded text-xs font-mono-vct font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  mode === 'login' ? 'bg-[#ff4655] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Entrar</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSelectSound();
                  setMode('signup');
                  setErrorMsg(null);
                }}
                className={`py-1.5 rounded text-xs font-mono-vct font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  mode === 'signup' ? 'bg-[#ff4655] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Criar Conta</span>
              </button>
            </div>

            {infoMsg && (
              <div className="p-3 rounded bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 leading-relaxed">
                {infoMsg}
              </div>
            )}

            {errorMsg && (
              <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {mode === 'signup' && (
                <div className="space-y-1">
                  <label className="block text-xs font-mono-vct uppercase tracking-wider text-slate-300">
                    Nick no Ranking
                  </label>
                  <input
                    type="text"
                    value={nick}
                    onChange={e => setNick(e.target.value)}
                    placeholder="Ex: aspas_goat"
                    maxLength={20}
                    required
                    className="w-full px-3 py-2 rounded bg-[#111621] border border-white/15 text-sm font-mono-vct text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ff4655]"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-mono-vct uppercase tracking-wider text-slate-300">
                  E-mail
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  required
                  className="w-full px-3 py-2 rounded bg-[#111621] border border-white/15 text-sm font-mono-vct text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ff4655]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-mono-vct uppercase tracking-wider text-slate-300">
                  Senha
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  minLength={6}
                  required
                  className="w-full px-3 py-2 rounded bg-[#111621] border border-white/15 text-sm font-mono-vct text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ff4655]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded bg-[#ff4655] hover:bg-[#ff4655]/90 disabled:opacity-50 text-xs font-mono-vct font-bold uppercase tracking-wider text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{mode === 'login' ? 'Entrar e Sincronizar' : 'Criar Conta no Ranking'}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
