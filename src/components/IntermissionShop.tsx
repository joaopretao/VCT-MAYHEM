import React from 'react';
import {
  Coins,
  RefreshCw,
  ArrowLeftRight,
  Sparkles,
  Check,
  Trophy,
  Crosshair,
} from 'lucide-react';
import {
  IntermissionShopOffer,
  Lineup,
  MayhemBonus,
  Player,
  Role,
  SeriesTacticBuff,
} from '../types';
import { ROLE_COLORS, ROLE_NAMES_PT } from '../data/roleIcons';
import { AGENT_FULL_PORTRAITS } from '../data/agentIcons';
import { BONUS_RARITY_META } from '../data/mayhemBonuses';
import {
  MAX_RUN_BONUSES,
  PLAYER_SWAP_COST,
  SHOP_BONUS_COST,
  SHOP_REROLL_COST,
} from '../utils/shop';
import { playLockSound, playRerollSound } from '../utils/audio';
import { PlayerAvatar } from './PlayerAvatar';
import { CountryFlag } from './CountryFlag';
import { TraitCardBackdrop, TraitCardOverlay, getTraitVisualTheme } from './TraitBadge';
import { MayhemBonusIconSvg } from './MayhemBonusChip';

interface IntermissionShopProps {
  credits: number;
  lastEarned: number;
  offer: IntermissionShopOffer;
  lineup: Lineup;
  selectedBonuses: MayhemBonus[];
  activeSeriesBuff: SeriesTacticBuff;
  onSwapPlayer: (newPlayer: Player, targetRole: Role) => void;
  onBuyBonus: (bonus: MayhemBonus) => void;
  onRerollBonus: () => void;
  onBuyTacticBuff: (buffId: SeriesTacticBuff, cost: number) => void;
}

export const IntermissionShop: React.FC<IntermissionShopProps> = ({
  credits,
  lastEarned,
  offer,
  lineup,
  selectedBonuses,
  activeSeriesBuff,
  onSwapPlayer,
  onBuyBonus,
  onRerollBonus,
  onBuyTacticBuff,
}) => {
  const canHoldMoreBonuses = selectedBonuses.length < MAX_RUN_BONUSES;

  return (
    <div
      id="intermission-shop-panel"
      className="w-full rounded-[3px] bg-[#090c11] border border-white/15 p-3.5 sm:p-4 text-left space-y-3.5"
    >
      {/* Shop Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
        <div>
          <span className="font-mono-vct text-[11px] font-bold uppercase tracking-[0.14em] text-[#e2b714] block">
            Mercado Entre Séries
          </span>
          <h3 className="font-display text-2xl leading-none text-white uppercase tracking-wide mt-0.5">
            Ajustes para a Próxima Série
          </h3>
        </div>

        {/* Clean Broadcast Wallet Readout (no pastel pills) */}
        <div className="flex items-center gap-3">
          {lastEarned > 0 && (
            <span className="font-mono-vct text-[11px] font-bold uppercase tracking-wider text-emerald-400 tabular-nums">
              +{lastEarned} CR na série
            </span>
          )}
          <div
            id="shop-credits-pill"
            className="flex items-center gap-2 pl-3 border-l border-white/15"
          >
            <Coins className="w-4 h-4 text-[#e2b714] shrink-0" />
            <div className="leading-none">
              <span className="block font-mono-vct text-[9px] font-bold uppercase tracking-widest text-slate-400">
                Saldo
              </span>
              <span className="font-display text-2xl leading-none text-white tabular-nums">
                {credits} <span className="font-mono-vct text-xs font-bold text-[#e2b714]">CR</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 1. Market Player Swap (max 1 per intermission) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-mono-vct font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
            <ArrowLeftRight className="w-3.5 h-3.5 text-[#38bdf8]" />
            Troca Pontual de Atleta
          </span>
          <span className="font-mono-vct text-[11px] text-slate-400">
            {offer.swapUsed ? 'Troca realizada' : `${PLAYER_SWAP_COST} CR · OVR oculto`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {offer.swapCandidates.map(({ player, targetRole }) => {
            const currentOccupant = lineup[targetRole];
            const canAfford = credits >= PLAYER_SWAP_COST && !offer.swapUsed;
            const roleColor = ROLE_COLORS[targetRole] || '#38bdf8';
            const traitTheme = player.trait ? getTraitVisualTheme(player.trait) : null;
            const occupantTraitTheme = currentOccupant?.trait
              ? getTraitVisualTheme(currentOccupant.trait)
              : null;
            const agentPortrait = player.signatureAgent
              ? AGENT_FULL_PORTRAITS[player.signatureAgent]
              : null;

            return (
              <button
                key={player.id}
                type="button"
                disabled={!canAfford}
                title={
                  player.trait
                    ? `${player.ign} · Trait ${player.trait.name}: ${player.trait.description}`
                    : `${player.ign} · ${ROLE_NAMES_PT[targetRole]}`
                }
                onClick={() => {
                  playLockSound();
                  onSwapPlayer(player, targetRole);
                }}
                style={
                  traitTheme && canAfford
                    ? { borderColor: traitTheme.border }
                    : undefined
                }
                className={`group/swap relative overflow-hidden p-2.5 pl-3.5 rounded-[4px] border text-left flex items-center justify-between gap-2.5 transition-all ${
                  canAfford
                    ? traitTheme
                      ? `bg-[#070b12]/90 hover:brightness-110 cursor-pointer ${
                          traitTheme.isLegendary ? 'vct-trophy-sheen' : ''
                        }`
                      : 'bg-[#070b12]/85 border-white/15 hover:border-[#38bdf8] cursor-pointer'
                    : 'bg-[#070b12]/60 border-white/[0.06] opacity-55 cursor-not-allowed'
                }`}
              >
                <div
                  className="absolute inset-y-0 left-0 w-[3px] z-20"
                  style={{ backgroundColor: traitTheme ? traitTheme.accent : roleColor }}
                  aria-hidden
                />
                {player.trait && (
                  <>
                    <TraitCardBackdrop trait={player.trait} variant="banner" />
                    <TraitCardOverlay trait={player.trait} variant="banner" />
                  </>
                )}
                {agentPortrait && (
                  <img
                    src={agentPortrait}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className={`pointer-events-none select-none absolute right-[-6%] top-[-18%] h-[185%] w-auto max-w-none object-contain transition-opacity ${
                      canAfford ? 'opacity-40 group-hover/swap:opacity-65' : 'opacity-20 grayscale'
                    }`}
                  />
                )}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: traitTheme
                      ? 'linear-gradient(90deg, rgba(6,10,17,0.80) 0%, rgba(6,10,17,0.52) 58%, rgba(6,10,17,0.22) 100%)'
                      : 'linear-gradient(90deg, rgba(6,10,17,0.92) 0%, rgba(6,10,17,0.74) 60%, rgba(6,10,17,0.42) 100%)',
                  }}
                  aria-hidden
                />

                <div className="relative z-10 flex items-center gap-3 min-w-0">
                  <PlayerAvatar
                    player={player}
                    size="md"
                    teamColor={traitTheme?.accent || roleColor}
                    useEraPhoto
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-display text-xl leading-none uppercase tracking-wide text-white truncate">
                        {player.ign}
                      </span>
                      <CountryFlag code={player.countryCode} country={player.country} size="xs" />
                      {player.isChampionsWinner && (
                        <Trophy className="w-3 h-3 text-[#e2b714] shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 font-mono-vct text-[10px] truncate">
                      {player.trait ? (
                        <span
                          className="font-bold uppercase tracking-wider truncate"
                          style={{ color: traitTheme?.accent || '#fde047' }}
                        >
                          {player.trait.name}
                        </span>
                      ) : (
                        <span className="text-slate-400">Sem trait</span>
                      )}
                      {player.signatureAgent && (
                        <>
                          <span className="text-white/25" aria-hidden>·</span>
                          <span className="text-slate-300 truncate">{player.signatureAgent}</span>
                        </>
                      )}
                    </div>
                    <span className="text-[10px] font-mono-vct text-slate-300 block truncate mt-0.5">
                      {ROLE_NAMES_PT[targetRole]} · Sai {currentOccupant?.ign || '—'}
                      {currentOccupant?.trait && (
                        <span
                          className="font-semibold"
                          style={{ color: occupantTraitTheme?.accent || '#cbd5e1' }}
                        >
                          {' '}({currentOccupant.trait.name})
                        </span>
                      )}
                    </span>
                  </div>
                </div>

                {/* Clean Vertical-Divider Price Readout */}
                <div className="relative z-10 pl-3 border-l border-white/10 text-right shrink-0">
                  {offer.swapUsed ? (
                    <span className="font-mono-vct text-[11px] font-bold uppercase text-slate-500">
                      Usado
                    </span>
                  ) : (
                    <span
                      className={`font-display text-xl leading-none tabular-nums block ${
                        canAfford ? 'text-white' : 'text-slate-500'
                      }`}
                    >
                      {PLAYER_SWAP_COST}{' '}
                      <span
                        className={`font-mono-vct text-[10px] font-bold ${
                          canAfford ? 'text-[#38bdf8]' : 'text-slate-600'
                        }`}
                      >
                        CR
                      </span>
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Extra Bonus Card + 3. Next-Series Tactical Prep */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        {/* Bonus Offer */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono-vct font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#e2b714]" />
              Carta Bônus Extra
            </span>
            {!offer.bonusBought && offer.bonusOffer && canHoldMoreBonuses && (
              <button
                type="button"
                disabled={credits < SHOP_REROLL_COST}
                onClick={() => {
                  playRerollSound();
                  onRerollBonus();
                }}
                className={`inline-flex items-center gap-1.5 font-mono-vct text-[11px] font-bold px-2 py-0.5 rounded-[2px] border transition-colors ${
                  credits >= SHOP_REROLL_COST
                    ? 'bg-[#060a12] border-white/12 text-slate-200 hover:border-white/35 hover:text-white cursor-pointer'
                    : 'bg-[#060a12] border-white/[0.06] text-slate-500 cursor-not-allowed'
                }`}
              >
                <RefreshCw className="w-3 h-3" />
                <span>
                  Trocar · <strong className="text-[#e2b714]">{SHOP_REROLL_COST} CR</strong>
                </span>
              </button>
            )}
          </div>

          {offer.bonusBought ? (
            <div className="p-3 rounded-[3px] bg-[#060a12] border border-white/10 border-l-2 border-l-emerald-400 text-xs font-mono-vct text-slate-200 flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              Bônus adicionado à sua campanha!
            </div>
          ) : !canHoldMoreBonuses || !offer.bonusOffer ? (
            <div className="p-3 rounded-[3px] bg-[#060a12] border border-white/10 text-xs text-slate-400">
              Limite máximo de {MAX_RUN_BONUSES} bônus na run atingido.
            </div>
          ) : (
            (() => {
              const b = offer.bonusOffer;
              const meta = BONUS_RARITY_META[b.rarity];
              const canBuyBonus = credits >= SHOP_BONUS_COST;
              return (
                <button
                  type="button"
                  disabled={!canBuyBonus}
                  onClick={() => {
                    playLockSound();
                    onBuyBonus(b);
                  }}
                  className={`w-full p-2.5 rounded-[3px] border border-l-2 text-left flex items-center justify-between gap-2.5 transition-colors ${
                    canBuyBonus
                      ? 'bg-[#070b12] border-white/12 hover:border-white/30 hover:bg-[#0d1320] cursor-pointer'
                      : 'bg-[#070b12]/60 border-white/[0.06] opacity-55 cursor-not-allowed'
                  }`}
                  style={{ borderLeftColor: meta.color }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-[2px] bg-[#0c111b] border border-white/[0.08] flex items-center justify-center shrink-0">
                      <MayhemBonusIconSvg icon={b.icon} className="w-4 h-4" color={meta.color} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-white truncate">{b.name}</span>
                        <span className="text-white/20 text-[10px]" aria-hidden>·</span>
                        <span
                          className="text-[10px] font-mono-vct font-bold uppercase tracking-wider shrink-0"
                          style={{ color: meta.color }}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-300 block truncate">
                        {b.shortEffect}
                      </span>
                    </div>
                  </div>

                  <div className="pl-3 border-l border-white/10 text-right shrink-0">
                    <span
                      className={`font-display text-xl leading-none tabular-nums block ${
                        canBuyBonus ? 'text-white' : 'text-slate-500'
                      }`}
                    >
                      {SHOP_BONUS_COST}{' '}
                      <span
                        className={`font-mono-vct text-[10px] font-bold ${
                          canBuyBonus ? 'text-[#e2b714]' : 'text-slate-600'
                        }`}
                      >
                        CR
                      </span>
                    </span>
                  </div>
                </button>
              );
            })()
          )}
        </div>

        {/* Next-Series Tactical Prep */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono-vct font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <Crosshair className="w-3.5 h-3.5 text-[#ff4655]" />
              Preparo Tático (Próx. Série)
            </span>
          </div>

          <div className="space-y-1.5">
            {offer.tacticOptions.map(opt => {
              const isPicked = activeSeriesBuff === opt.id;
              const canBuy = credits >= opt.cost && !offer.tacticBought;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!canBuy && !isPicked}
                  onClick={() => {
                    if (!canBuy) return;
                    playLockSound();
                    onBuyTacticBuff(opt.id, opt.cost);
                  }}
                  className={`w-full px-3 py-2 rounded-[3px] border border-l-2 text-left flex items-center justify-between gap-2.5 transition-colors ${
                    isPicked
                      ? 'bg-[#070b12] border-white/15 border-l-emerald-400'
                      : canBuy
                      ? 'bg-[#070b12] border-white/12 border-l-[#ff4655] hover:border-white/30 hover:bg-[#0d1320] cursor-pointer'
                      : 'bg-[#070b12]/60 border-white/[0.06] border-l-white/15 opacity-55 cursor-not-allowed'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-white block truncate">{opt.name}</span>
                    <span className="text-[11px] text-slate-300 block truncate">
                      {opt.description}
                    </span>
                  </div>
                  <div className="pl-3 border-l border-white/10 text-right shrink-0">
                    {isPicked ? (
                      <span className="font-mono-vct text-[11px] font-bold uppercase text-emerald-400">
                        Ativo
                      </span>
                    ) : (
                      <span
                        className={`font-display text-lg leading-none tabular-nums block ${
                          canBuy ? 'text-white' : 'text-slate-500'
                        }`}
                      >
                        {opt.cost}{' '}
                        <span
                          className={`font-mono-vct text-[10px] font-bold ${
                            canBuy ? 'text-[#ff4655]' : 'text-slate-600'
                          }`}
                        >
                          CR
                        </span>
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
