import React, { useEffect, useState } from 'react';
import { X, LogIn, UserPlus, LogOut, Crown, Check, Loader2, ShieldCheck, Palette } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PlayerRecords, UserTeamIdentity } from '../types';
import { computeLeaderboardScore } from '../utils/leaderboard';
import { TeamCrest } from './TeamCrest';
import { playSelectSound } from '../utils/audio';

interface AuthModalProps {
  records: PlayerRecords;
  teamIdentity: UserTeamIdentity;
  onEditTeamIdentity: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  records,
  teamIdentity,
  onEditTeamIdentity,
}) => {
  const {
    user,
    playerName,
    isAuthModalOpen,
    closeAuthModal,
    signInWithGoogle,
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
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nickSavedMsg, setNickSavedMsg] = useState(false);

  useEffect(() => {
    setEditNickValue(playerName);
  }, [playerName, isAuthModalOpen]);

  useEffect(() => {
    if (!isAuthModalOpen) {
      setErrorMsg(null);
      setNickSavedMsg(false);
    }
  }, [isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setGoogleSubmitting(true);
    try {
      const res = await signInWithGoogle();
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        playSelectSound();
        closeAuthModal();
      }
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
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
  const accentColor = teamIdentity.color || '#ff4655';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={closeAuthModal}
    >
      <div
        className="relative w-full max-w-md rounded-md border border-white/12 bg-[#0b0e14] p-5 shadow-2xl space-y-4"
        onClick={e => e.stopPropagation()}
      >
        <div
          className="absolute inset-x-0 top-0 h-[2px]"
          style={{ backgroundColor: user ? accentColor : '#ff4655' }}
          aria-hidden
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-[#ff4655]" />
              <h2 className="font-mono-vct text-sm font-bold uppercase tracking-wider text-white">
                {user ? 'Perfil do Jogador' : 'Ranking VCT (Firebase)'}
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {user
                ? 'Sua equipe do Draft e seus títulos sincronizados no placar global.'
                : 'Opcional — jogue livremente sem conta ou entre para disputar o placar.'}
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
            {/* Draft Team Identity Hero Card (Photo/Crest + Team Name) */}
            <div
              className="relative overflow-hidden rounded-md border p-3.5 flex items-center justify-between gap-3"
              style={{
                borderColor: `${accentColor}4d`,
                background: `linear-gradient(125deg, ${accentColor}1f 0%, rgba(17,22,33,0.92) 70%)`,
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <TeamCrest
                  emblemId={teamIdentity.emblemId}
                  color={accentColor}
                  logoTeamKey={teamIdentity.logoTeamKey}
                  size="lg"
                  className="w-14 h-14 rounded-md"
                />
                <div className="min-w-0">
                  <span className="block text-[10px] font-mono-vct uppercase tracking-widest text-slate-400">
                    Equipe do Draft
                  </span>
                  <h3 className="font-display text-2xl leading-none uppercase tracking-wide text-white truncate">
                    {teamIdentity.name}
                  </h3>
                  <span className="block text-[11px] font-mono-vct text-slate-400 truncate mt-1">
                    {user.email}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSelectSound();
                  closeAuthModal();
                  onEditTeamIdentity();
                }}
                className="shrink-0 px-2.5 py-1.5 rounded border border-white/15 bg-[#0b0e14]/80 hover:border-white/35 text-xs font-mono-vct font-bold text-slate-200 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Trocar foto/escudo e nome da equipe do Draft"
              >
                <Palette className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>Editar</span>
              </button>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-2 text-center font-mono-vct">
              <div className="p-2.5 rounded border border-white/[0.07] bg-white/[0.03]">
                <div className="text-[10px] uppercase text-slate-400">Títulos</div>
                <div className="text-sm font-bold text-amber-400">{records.titles}</div>
              </div>
              <div className="p-2.5 rounded border border-white/[0.07] bg-white/[0.03]">
                <div className="text-[10px] uppercase text-slate-400">Melhor OVR</div>
                <div className="text-sm font-bold text-white">{records.bestOverallRating}</div>
              </div>
              <div className="p-2.5 rounded border border-white/[0.07] bg-white/[0.03]">
                <div className="text-[10px] uppercase text-slate-400">Pontos</div>
                <div className="text-sm font-bold text-[#ff4655]">{currentScore}</div>
              </div>
            </div>

            {/* Edit Nick */}
            <form onSubmit={handleSaveProfileNick} className="space-y-1.5">
              <label className="block text-xs font-mono-vct uppercase tracking-wider text-slate-300">
                Seu Nick no Placar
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
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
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
                Protegido pelo Firebase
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
            {/* Recommended 1-Click Google Sign-In (Zero Passwords!) */}
            <button
              type="button"
              disabled={googleSubmitting || submitting}
              onClick={handleGoogleLogin}
              className="w-full py-2.5 px-4 rounded bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-900 font-mono-vct text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2.5 transition-colors cursor-pointer shadow"
            >
              {googleSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.24 1.26-.96 2.33-2.04 3.05l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.19-2.03H12z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A9.997 9.997 0 0 0 12 22z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M6.3 13.75A5.996 5.996 0 0 1 5.98 12c0-.61.11-1.2.32-1.75V7.61H2.89A9.997 9.997 0 0 0 2 12c0 1.61.39 3.14 1.08 4.39l3.22-2.64z"
                  />
                  <path
                    fill="#4285F4"
                    d="M12 6.05c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 3.01 14.74 2 12 2 8.09 2 4.71 4.24 3.08 7.61l3.22 2.64c.8-2.41 3.05-4.2 5.7-4.2z"
                  />
                </svg>
              )}
              <span>Continuar com Google (Recomendado)</span>
            </button>

            <div className="flex items-center gap-3 text-[10px] font-mono-vct uppercase tracking-widest text-slate-500">
              <div className="flex-1 h-px bg-white/[0.08]" />
              <span>ou e-mail e senha</span>
              <div className="flex-1 h-px bg-white/[0.08]" />
            </div>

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
                  autoComplete="email"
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
                  placeholder={mode === 'signup' ? 'Mínimo 8 caracteres fortes' : 'Sua senha'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  minLength={mode === 'signup' ? 8 : 6}
                  required
                  className="w-full px-3 py-2 rounded bg-[#111621] border border-white/15 text-sm font-mono-vct text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ff4655]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || googleSubmitting}
                className="w-full py-2.5 rounded bg-[#ff4655] hover:bg-[#ff4655]/90 disabled:opacity-50 text-xs font-mono-vct font-bold uppercase tracking-wider text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{mode === 'login' ? 'Entrar na Conta' : 'Criar Conta Segura'}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
