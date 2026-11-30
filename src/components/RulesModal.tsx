import React, { useEffect, useState } from 'react';
import {
  X,
  Trophy,
  Users,
  Swords,
  Gamepad2,
  Grid3X3,
  Search,
  Coins,
  Keyboard,
  Lightbulb,
} from 'lucide-react';
import { playSelectSound } from '../utils/audio';
import { Card, PrimaryButton } from './ui';

export type RulesHelpTab = 'draft' | 'grid' | 'trivia';

interface RulesModalProps {
  initialTab?: RulesHelpTab;
  onClose: () => void;
  onReplayTutorial?: () => void;
}

const HELP_TABS: { id: RulesHelpTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'draft', label: 'Mayhem', Icon: Gamepad2 },
  { id: 'grid', label: 'Grid VCT', Icon: Grid3X3 },
  { id: 'trivia', label: 'Trivia', Icon: Search },
];

export const RulesModal: React.FC<RulesModalProps> = ({
  initialTab = 'draft',
  onClose,
  onReplayTutorial,
}) => {
  const [activeTab, setActiveTab] = useState<RulesHelpTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      onClick={e => {
        if (e.target === e.currentTarget) {
          playSelectSound();
          onClose();
        }
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
    >
      <Card variant="modal" padding="lg" className="w-full max-w-2xl max-h-[90vh] overflow-y-auto text-white animate-popIn">
        {/* Close Button */}
        <button
          onClick={() => {
            playSelectSound();
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-[3px] text-slate-300 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 transition-colors cursor-pointer"
          aria-label="Fechar"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4 pr-10">
          <span className="vct-slash h-7" aria-hidden />
          <div>
            <span className="text-xs font-mono-vct font-bold text-[#e2b714] uppercase tracking-wider block">
              Como funciona
            </span>
            <h3 className="text-2xl sm:text-3xl font-display font-bold uppercase text-white tracking-wide leading-none">
              Guia de Modos VCT Mayhem
            </h3>
          </div>
        </div>

        {/* Mode Tabs Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-[3px] bg-[#080b10] border border-white/10 mb-5 w-full sm:w-fit">
          {HELP_TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                id={`rules-tab-${id}-btn`}
                type="button"
                onClick={() => {
                  playSelectSound();
                  setActiveTab(id);
                }}
                className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-[2px] font-mono-vct text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#ff4655] text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: MAYHEM */}
        {activeTab === 'draft' && (
          <div className="space-y-4 mb-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="surface-sub p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-mono-vct">
                  <span className="text-[#ff4655] font-bold">01 · DRAFT</span>
                  <Users className="w-4 h-4 text-slate-400" />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Escolha 1 jogador entre os 3 times da rodada até fechar as 5 funções. Jogadores do mesmo elenco/ano somam química extra, e Bônus Mayhem surgem após o 2º e 4º pick.
                </p>
              </div>

              <div className="surface-sub p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-mono-vct">
                  <span className="text-white font-bold">02 · TORNEIO</span>
                  <Swords className="w-4 h-4 text-slate-400" />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Dispute 4 séries seguidas (Grupos, Quartas, Semis MD3 e Final MD5). O Overall fica oculto durante o draft para valorizar leitura de atributos e química.
                </p>
              </div>

              <div className="surface-sub p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-mono-vct">
                  <span className="text-[#e2b714] font-bold">03 · TROFÉU</span>
                  <Trophy className="w-4 h-4 text-slate-400" />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Ao vencer a final, seu elenco campeão, o MVP da campanha e as conquistas ficam salvos na Sala de Troféus, liberando molduras exclusivas.
                </p>
              </div>
            </div>

            <div className="surface-sub p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 font-mono-vct font-bold uppercase tracking-wider text-[#e2b714]">
                <Coins className="w-3.5 h-3.5" />
                <span>Mercado Entre Séries &amp; Regras Especiais</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                Cada série disputada rende créditos (4 cr. padrão ou 6 cr. em vitória limpa) para contratar troca pontual de atleta (5 cr.), comprar até 3 Bônus Mayhem por run (4 cr.), rerolar a oferta (2 cr.) ou ativar buffs táticos para a série seguinte (3 cr.). Você também pode jogar o <strong className="text-white">Draft do Dia</strong> ou ativar regras como <strong className="text-white">Só BR</strong>, <strong className="text-white">Sem Reroll</strong>, <strong className="text-white">Só 2022</strong> e <strong className="text-white">Só Campeões</strong>.
              </p>
            </div>

            <div className="surface-sub p-4 space-y-2 text-xs">
              <span className="font-mono-vct font-bold uppercase tracking-wider text-slate-300 block">
                Dificuldades
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <div className="p-2.5 bg-[#080b10] border border-emerald-500/25 rounded-[2px]">
                  <strong className="text-emerald-400 block">Normal</strong>
                  <span className="text-slate-300">3 rerolls · Sem vetos · Scouting total</span>
                </div>
                <div className="p-2.5 bg-[#080b10] border border-amber-500/25 rounded-[2px]">
                  <strong className="text-amber-300 block">Difícil</strong>
                  <span className="text-slate-300">2 rerolls · 3 vetos · Scouting parcial</span>
                </div>
                <div className="p-2.5 bg-[#080b10] border border-rose-500/25 rounded-[2px]">
                  <strong className="text-rose-400 block">Master</strong>
                  <span className="text-slate-300">1 reroll · 6 vetos · Scouting cego</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: GRID VCT */}
        {activeTab === 'grid' && (
          <div className="space-y-4 mb-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="surface-sub p-4 space-y-1.5">
                <span className="font-mono-vct font-bold uppercase tracking-wider text-[#ff4655] block">
                  01 · Times × Nacionalidades
                </span>
                <p className="text-slate-300 leading-relaxed">
                  Preencha as 9 células usando até <strong className="text-white">9 vidas</strong>, sem repetir jogadores no mesmo tabuleiro. Cada célula exige um atleta que cumpra a linha e a coluna ao mesmo tempo:
                </p>
                <ul className="text-slate-300 space-y-1 pt-1 list-disc list-inside">
                  <li><strong className="text-white">Time × Time:</strong> passou pelas duas equipes no VCT (2021–2026).</li>
                  <li><strong className="text-white">País × Time:</strong> atleta daquele país que já defendeu o clube.</li>
                </ul>
              </div>

              <div className="surface-sub p-4 space-y-1.5">
                <span className="font-mono-vct font-bold uppercase tracking-wider text-[#e2b714] block">
                  02 · Pontos, Diário &amp; Gabarito
                </span>
                <p className="text-slate-300 leading-relaxed">
                  Cada célula vale <strong className="text-white">60 pontos</strong> (total máximo 540 pts) e perde <strong className="text-rose-300">15 pts</strong> a cada erro naquela casa (mínimo 10 pts).
                </p>
                <p className="text-slate-300 leading-relaxed pt-1">
                  O <strong className="text-white">Grid Diário</strong> traz um desafio inédito por dia com contagem de sequência; ao terminar ou desistir, o gabarito completo é liberado.
                </p>
              </div>
            </div>

            <div className="surface-sub p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-mono-vct font-bold uppercase tracking-wider text-[#38bdf8]">
                <Keyboard className="w-4 h-4" />
                <span>Atalhos de Teclado no Grid</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 font-mono-vct">
                <div className="p-2.5 bg-[#080b10] border border-white/10 rounded-[2px]">
                  <strong className="text-white block">Setas no Tabuleiro</strong>
                  <span className="text-slate-300">Move entre células abertas</span>
                </div>
                <div className="p-2.5 bg-[#080b10] border border-white/10 rounded-[2px]">
                  <strong className="text-white block">↑ ↓ + Enter na Busca</strong>
                  <span className="text-slate-300">Seleciona o atleta direto</span>
                </div>
                <div className="p-2.5 bg-[#080b10] border border-white/10 rounded-[2px]">
                  <strong className="text-white block">Esc</strong>
                  <span className="text-slate-300">Fecha busca, gabarito e guias</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: TRIVIA */}
        {activeTab === 'trivia' && (
          <div className="space-y-4 mb-5">
            <div className="surface-sub p-4 space-y-2 text-xs">
              <span className="font-mono-vct font-bold uppercase tracking-wider text-[#38bdf8] block">
                01 · Descubra o Pro em até 8 tentativas
              </span>
              <p className="text-slate-300 leading-relaxed">
                Cada palpite compara 9 pistas reais do atleta secreto: <strong className="text-white">País, Equipe atual, Região, Idade, Ano de estreia, Títulos em LAN do VCT, Status, Função e Agente assinatura</strong>.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <div className="p-2.5 bg-[#081512] border border-emerald-500/35 rounded-[2px]">
                  <strong className="text-emerald-300 block">Verde · Exato</strong>
                  <span className="text-slate-300">Atributo idêntico ao alvo secreto.</span>
                </div>
                <div className="p-2.5 bg-[#171309] border border-[#e2b714]/40 rounded-[2px]">
                  <strong className="text-[#fde047] block">Dourado · Perto / Ex-time</strong>
                  <span className="text-slate-300">Já jogou pelo time no histórico, ±2 anos de idade ou direção ↑↓.</span>
                </div>
                <div className="p-2.5 bg-[#1a0a10] border border-[#ff4655]/35 rounded-[2px]">
                  <strong className="text-rose-300 block">Vermelho · Diferente</strong>
                  <span className="text-slate-300">País, equipe/região, função ou agente diferente.</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="surface-sub p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 font-mono-vct font-bold uppercase tracking-wider text-[#e2b714]">
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Dicas Progressivas</span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Após <strong className="text-white">4 erros</strong> você pode revelar a <strong className="text-white">Dica 1</strong> (Agente assinatura). Após <strong className="text-white">6 erros</strong> libera a <strong className="text-white">Dica 2</strong> (Clube atual + iniciais do nome real).
                </p>
              </div>

              <div className="surface-sub p-4 space-y-1.5">
                <span className="font-mono-vct font-bold uppercase tracking-wider text-white block">
                  Diário &amp; Treino Livre
                </span>
                <p className="text-slate-300 leading-relaxed">
                  O <strong className="text-white">Diário</strong> sorteia entre os nomes mais populares do cenário e mantém sua sequência. No modo <strong className="text-white">Treino</strong> você alterna entre <strong className="text-white">Populares</strong> ou <strong className="text-white">Todos</strong> os atletas.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          {activeTab === 'draft' && onReplayTutorial && (
            <button
              type="button"
              onClick={() => {
                playSelectSound();
                onClose();
                onReplayTutorial();
              }}
              className="px-4 py-2.5 rounded-[3px] border border-white/15 bg-[#0b0e14] hover:bg-white/10 text-xs font-mono-vct font-bold uppercase tracking-wider text-slate-200 cursor-pointer transition-colors"
            >
              Rever tutorial (3 passos)
            </button>
          )}
          <PrimaryButton
            size="md"
            onClick={() => {
              playSelectSound();
              onClose();
            }}
            className="flex-1"
          >
            Entendido, voltar
          </PrimaryButton>
        </div>
      </Card>
    </div>
  );
};
