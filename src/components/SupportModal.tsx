import React, { useEffect, useState } from 'react';
import { X, Bug, Lightbulb, MessageSquare, Send, Loader2, LogIn, MailWarning, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { SupportCategory, submitSupportTicket } from '../utils/admin';
import { stripUnsafeChars } from '../utils/moderation';
import { playSelectSound } from '../utils/audio';

interface SupportModalProps {
  isOpen: boolean;
  pageContext: string;
  onClose: () => void;
}

const CATEGORIES: { id: SupportCategory; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'bug', label: 'Reportar Bug', Icon: Bug },
  { id: 'sugestao', label: 'Sugestão', Icon: Lightbulb },
  { id: 'outro', label: 'Outro', Icon: MessageSquare },
];

export const SupportModal: React.FC<SupportModalProps> = ({ isOpen, pageContext, onClose }) => {
  const { user, emailVerified, playerName, openAuthModal } = useAuth();
  const [category, setCategory] = useState<SupportCategory>('bug');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentSuccess, setSentSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setErrorMsg(null);
      setSentSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const cleaned = stripUnsafeChars(message);
    if (cleaned.length < 5) {
      setErrorMsg('Descreva o bug ou sugestão com pelo menos 5 caracteres.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    const res = await submitSupportTicket({
      uid: user.uid,
      playerName,
      email: user.email || '',
      category,
      message: cleaned,
      pageContext,
    });
    setSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
    } else {
      playSelectSound();
      setMessage('');
      setSentSuccess(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Suporte e Sugestões"
    >
      <div
        className="relative w-full sm:max-w-md max-h-[88vh] rounded-t-lg sm:rounded-md border border-white/12 bg-[#0b0e14] shadow-2xl flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="h-[2px] w-full bg-[#ff4655] shrink-0" aria-hidden />

        {/* Fixed Header */}
        <div className="px-5 pt-4 pb-3 border-b border-white/[0.08] flex items-start justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#ff4655]" />
              <h2 className="font-mono-vct text-sm font-bold uppercase tracking-wider text-white">
                Suporte &amp; Sugestões
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Envie bugs ou ideias direto para o painel dos administradores.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {!user ? (
            <div className="space-y-4 text-center py-2">
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Para evitar spam e podermos identificar sua conta caso seja um problema no placar ou
                campanha, faça login antes de enviar um chamado.
              </p>
              <button
                type="button"
                onClick={() => {
                  playSelectSound();
                  onClose();
                  openAuthModal();
                }}
                className="w-full py-2.5 rounded bg-[#ff4655] hover:bg-[#ff4655]/90 text-xs font-mono-vct font-bold uppercase tracking-wider text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar ou Criar Conta</span>
              </button>
            </div>
          ) : !emailVerified ? (
            <div className="space-y-3">
              <div className="p-3 rounded border border-amber-500/35 bg-amber-500/10 flex items-start gap-2 text-xs text-amber-200 leading-relaxed">
                <MailWarning className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Confirme seu e-mail no seu Perfil antes de enviar um chamado de suporte.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSelectSound();
                  onClose();
                  openAuthModal();
                }}
                className="w-full py-2 rounded border border-white/15 hover:border-white/30 text-xs font-mono-vct text-white cursor-pointer"
              >
                Abrir meu Perfil
              </button>
            </div>
          ) : sentSuccess ? (
            <div className="space-y-4 text-center py-3">
              <CheckCircle2 className="w-9 h-9 text-emerald-400 mx-auto" />
              <div className="space-y-1">
                <h3 className="font-mono-vct text-sm font-bold uppercase text-white">
                  Enviado para a moderação!
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Recebemos sua mensagem no painel de admin. Obrigado por ajudar a melhorar o VCT Mayhem!
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded bg-white/[0.08] hover:bg-white/[0.14] text-xs font-mono-vct font-bold uppercase text-white cursor-pointer"
              >
                Fechar
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Category Selector */}
              <div className="grid grid-cols-3 gap-1.5">
                {CATEGORIES.map(c => {
                  const active = category === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        playSelectSound();
                        setCategory(c.id);
                      }}
                      className={`py-2 px-2 rounded border text-[11px] font-mono-vct font-bold uppercase flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#ff4655] border-[#ff4655] text-white'
                          : 'bg-[#111621] border-white/10 text-slate-300 hover:text-white'
                      }`}
                    >
                      <c.Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{c.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Message */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-mono-vct">
                  <label className="uppercase tracking-wider text-slate-300">Mensagem</label>
                  <span className="text-slate-500 tabular-nums">{message.length}/800</span>
                </div>
                <textarea
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  maxLength={800}
                  minLength={5}
                  required
                  rows={4}
                  placeholder={
                    category === 'bug'
                      ? 'Conte o que aconteceu e em qual modo/tela...'
                      : 'Qual ideia ou melhoria você gostaria de ver no jogo?'
                  }
                  className="w-full px-3 py-2 rounded bg-[#111621] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ff4655] resize-none"
                />
              </div>

              <div className="text-[11px] font-mono-vct text-slate-400 bg-white/[0.03] border border-white/[0.06] rounded px-2.5 py-2">
                Enviando como <strong className="text-slate-200">{playerName}</strong> ({user.email}) · Aba:{' '}
                <span className="text-slate-300">{pageContext}</span>
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || message.trim().length < 5}
                className="w-full py-2.5 rounded bg-[#ff4655] hover:bg-[#ff4655]/90 disabled:opacity-50 text-xs font-mono-vct font-bold uppercase tracking-wider text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>Enviar ao Admin</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
