import React from 'react';
import { X, Shield, FileText } from 'lucide-react';
import {
  LEGAL_VERSION,
  LegalDocTab,
  PRIVACY_SECTIONS,
  RIOT_JIBBER_JABBER_EN,
  RIOT_JIBBER_JABBER_PT,
  TERMS_SECTIONS,
} from '../legal/legalDocs';
import { playSelectSound } from '../utils/audio';

interface LegalModalProps {
  activeTab: LegalDocTab | null;
  onSelectTab: (tab: LegalDocTab) => void;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ activeTab, onSelectTab, onClose }) => {
  if (!activeTab) return null;

  const sections = activeTab === 'terms' ? TERMS_SECTIONS : PRIVACY_SECTIONS;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={activeTab === 'terms' ? 'Termos de Uso' : 'Política de Privacidade'}
    >
      <div
        className="relative w-full sm:max-w-2xl max-h-[88vh] rounded-t-lg sm:rounded-md border border-white/12 bg-[#0b0e14] shadow-2xl flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="h-[2px] w-full bg-[#ff4655] shrink-0" aria-hidden />

        {/* Fixed Header */}
        <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSelectSound();
                onSelectTab('terms');
              }}
              className={`px-3 py-1.5 rounded text-xs font-mono-vct font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'terms'
                  ? 'bg-[#ff4655] text-white'
                  : 'bg-white/[0.04] text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Termos de Uso</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSelectSound();
                onSelectTab('privacy');
              }}
              className={`px-3 py-1.5 rounded text-xs font-mono-vct font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'privacy'
                  ? 'bg-[#ff4655] text-white'
                  : 'bg-white/[0.04] text-slate-400 hover:text-white'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Privacidade (LGPD)</span>
            </button>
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

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-sm text-slate-300 leading-relaxed">
          <div className="flex items-center justify-between text-xs font-mono-vct text-slate-400">
            <span>
              {activeTab === 'terms'
                ? 'Termos de Uso — VCT Mayhem'
                : 'Política de Privacidade e Proteção de Dados'}
            </span>
            <span>Versão {LEGAL_VERSION}</span>
          </div>

          {sections.map(sec => (
            <section key={sec.title} className="space-y-1.5">
              <h3 className="font-mono-vct text-xs font-bold uppercase tracking-wider text-white">
                {sec.title}
              </h3>
              {sec.paragraphs.map((p, i) => (
                <p key={i} className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {p}
                </p>
              ))}
            </section>
          ))}

          {/* Official Riot Legal Jibber Jabber Block */}
          <div className="p-3 rounded border border-white/[0.08] bg-white/[0.03] space-y-1.5 text-xs text-slate-400">
            <p className="font-mono-vct text-[11px] uppercase tracking-wider text-slate-300 font-bold">
              Riot Games — Legal Jibber Jabber
            </p>
            <p>{RIOT_JIBBER_JABBER_EN}</p>
            <p className="text-slate-400/90">{RIOT_JIBBER_JABBER_PT}</p>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-white/[0.08] flex justify-end shrink-0 bg-[#0b0e14]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-white/[0.08] hover:bg-white/[0.14] text-xs font-mono-vct font-bold uppercase tracking-wider text-white transition-colors cursor-pointer"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
};
