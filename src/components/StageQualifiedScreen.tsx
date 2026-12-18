import React, { useState } from 'react';
import { ArrowRight, Award, Crown } from 'lucide-react';
import {
  IntermissionShopOffer,
  Lineup,
  MayhemBonus,
  Player,
  Role,
  SeriesTacticBuff,
  TournamentMvpStats,
  TournamentStage,
  UserTeamIdentity,
} from '../types';
import { playVictoryFanfare, playSelectSound } from '../utils/audio';
import { ROLE_ORDER } from './roleOrder';
import { ROLE_COLORS, ROLE_NAMES_PT } from '../data/roleIcons';
import { AGENT_FULL_PORTRAITS } from '../data/agentIcons';
import { getPlayerPhotoUrl } from '../data/playerPhotos';
import { PlayerAvatar } from './PlayerAvatar';
import { CountryFlag } from './CountryFlag';
import { RoleEmblem } from './RoleEmblem';
import { TeamCrest, DEFAULT_TEAM_IDENTITY } from './TeamCrest';
import { TraitCardBackdrop, TraitCardOverlay, getTraitVisualTheme } from './TraitBadge';
import { IntermissionShop } from './IntermissionShop';
import { Card, PrimaryButton } from './ui';

interface StageQualifiedScreenProps {
  stage: TournamentStage;
  lineup?: Lineup;
  teamIdentity?: UserTeamIdentity;
  opponentName?: string;
  scoreLabel?: string;
  seriesMvp?: TournamentMvpStats | null;
  credits?: number;
  lastEarnedCredits?: number;
  shopOffer?: IntermissionShopOffer | null;
  selectedBonuses?: MayhemBonus[];
  activeSeriesBuff?: SeriesTacticBuff;
  onSwapPlayer?: (newPlayer: Player, targetRole: Role) => void;
  onBuyBonus?: (bonus: MayhemBonus) => void;
  onRerollBonus?: () => void;
  onBuyTacticBuff?: (buffId: SeriesTacticBuff, cost: number) => void;
  onNextStage: () => void;
}

const STAGE_COPY: Record<TournamentStage, { tag: string; title: string; next: string }> = {
  group: { tag: 'Fase de Grupos', title: 'Classificado às Quartas', next: 'Ir para as Quartas' },
  quarters: { tag: 'Quartas de Final', title: 'Classificado às Semis', next: 'Ir para as Semis' },
  semis: { tag: 'Semifinal', title: 'Na Grande Final', next: 'Disputar a Final' },
  finals: { tag: 'Grande Final', title: 'Campeão Mundial', next: 'Continuar' },
};

export const StageQualifiedScreen: React.FC<StageQualifiedScreenProps> = ({
  stage,
  lineup,
  teamIdentity = DEFAULT_TEAM_IDENTITY,
  opponentName,
  scoreLabel,
  seriesMvp,
  credits = 0,
  lastEarnedCredits = 0,
  shopOffer = null,
  selectedBonuses = [],
  activeSeriesBuff = 'none',
  onSwapPlayer,
  onBuyBonus,
  onRerollBonus,
  onBuyTacticBuff,
  onNextStage,
}) => {
  React.useEffect(() => {
    playVictoryFanfare();
  }, []);

  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const markImgError = (key: string) => {
    setImgErrors(prev => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const copy = STAGE_COPY[stage];

  return (
    <div className="min-h-[58vh] flex flex-col items-center justify-center p-3 sm:p-5 text-center animate-in fade-in duration-200">
      <Card
        padding="lg"
        cutCorner
        className={`border-emerald-500/35 ${
          shopOffer ? 'max-w-4xl' : 'max-w-2xl'
        } w-full flex flex-col items-center animate-popIn relative overflow-hidden`}
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-emerald-400" aria-hidden />

        <div className="flex items-center gap-2 mb-1">
          <TeamCrest
            emblemId={teamIdentity.emblemId}
            color={teamIdentity.color}
            logoTeamKey={teamIdentity.logoTeamKey}
            size="xs"
          />
          <span className="font-mono-vct text-xs font-bold uppercase tracking-widest text-emerald-400">
            {teamIdentity.name} · {copy.tag}
          </span>
        </div>

        <h2 className="text-4xl sm:text-5xl font-display font-bold uppercase text-white tracking-wide mb-2 leading-none">
          {copy.title}
        </h2>

        {opponentName && (
          <p className="text-sm text-slate-300 mb-4">
            {scoreLabel ? `${scoreLabel} ` : ''}em cima de <strong className="text-white">{opponentName}</strong>.
          </p>
        )}

        {/* Lineup showcase: full editorial portrait cards with name & trait inside */}
        {lineup && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 sm:gap-2.5 w-full mb-4">
            {ROLE_ORDER.map(role => {
              const p = lineup[role];
              if (!p) return null;
              const isSeriesMvp = seriesMvp?.player.id === p.id;
              const roleColor = ROLE_COLORS[role] || '#38bdf8';
              const traitTheme = p.trait ? getTraitVisualTheme(p.trait) : null;
              const accentColor = isSeriesMvp
                ? '#e2b714'
                : traitTheme
                ? traitTheme.accent
                : roleColor;
              const agentBg = p.signatureAgent ? AGENT_FULL_PORTRAITS[p.signatureAgent] : null;
              const photoUrl = getPlayerPhotoUrl(p.ign, { year: p.year, team: p.team });
              const errKey = `${role}-${p.id}`;
              const isCutoutPng = Boolean(photoUrl && photoUrl.toLowerCase().endsWith('.png'));

              return (
                <div
                  key={role}
                  title={
                    p.trait
                      ? `${p.ign} · Trait ${p.trait.name}: ${p.trait.description}`
                      : `${p.ign} · ${ROLE_NAMES_PT[role]} · Sem trait`
                  }
                  className={`relative h-[156px] sm:h-[178px] rounded-[4px] overflow-hidden border bg-[#070b12] flex flex-col justify-between text-left select-none ${
                    traitTheme?.isLegendary || isSeriesMvp ? 'vct-trophy-sheen' : ''
                  }`}
                  style={{
                    borderColor: isSeriesMvp
                      ? 'rgba(226, 183, 20, 0.72)'
                      : traitTheme
                      ? traitTheme.border
                      : 'rgba(255, 255, 255, 0.12)',
                  }}
                >
                  {/* Full-card Trait Visual Backdrop & Overlay */}
                  {p.trait && (
                    <>
                      <TraitCardBackdrop trait={p.trait} variant="slot" />
                      <TraitCardOverlay trait={p.trait} variant="slot" />
                    </>
                  )}

                  {/* Signature Agent Atmospheric Backdrop */}
                  {agentBg && (
                    <img
                      src={agentBg}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="pointer-events-none select-none absolute inset-x-0 top-[-12%] mx-auto h-[145%] w-auto max-w-none object-contain opacity-30"
                    />
                  )}

                  {/* Large Player Portrait filling card */}
                  {photoUrl && !imgErrors[errKey] ? (
                    <img
                      src={photoUrl}
                      alt={p.ign}
                      onError={() => markImgError(errKey)}
                      className={`pointer-events-none select-none absolute inset-0 w-full h-full ${
                        isCutoutPng
                          ? 'object-contain object-bottom pt-5 px-1'
                          : 'object-cover object-top'
                      }`}
                    />
                  ) : (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-40">
                      <RoleEmblem role={role} size="lg" showBackground={false} />
                    </div>
                  )}

                  {/* Editorial Dark Scrim for crisp inside-card typography */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(6,10,17,0.62) 0%, rgba(6,10,17,0.10) 34%, rgba(6,10,17,0.72) 70%, rgba(6,10,17,0.96) 100%)',
                    }}
                    aria-hidden
                  />

                  {/* Top Role Strip */}
                  <div className="relative z-20 px-2 pt-1.5 flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <RoleEmblem role={role} size="xs" showBackground={false} />
                      <span
                        className="font-mono-vct text-[9px] font-bold uppercase tracking-wider truncate drop-shadow"
                        style={{ color: isSeriesMvp ? '#fde047' : roleColor }}
                      >
                        {ROLE_NAMES_PT[role]}
                      </span>
                    </div>
                    {isSeriesMvp && (
                      <span className="inline-flex items-center gap-0.5 font-mono-vct text-[9px] font-bold uppercase text-[#fde047] shrink-0">
                        <Crown className="w-2.5 h-2.5 text-[#e2b714]" />
                        MVP
                      </span>
                    )}
                  </div>

                  {/* Bottom Name & Trait Inside Card */}
                  <div className="relative z-20 px-2.5 pb-2 pt-3">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-display text-xl leading-none text-white uppercase tracking-wide truncate drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                        {p.ign}
                      </span>
                      {p.countryCode && <CountryFlag code={p.countryCode} size="xs" />}
                    </div>
                    <div className="flex items-center justify-between gap-1 mt-0.5">
                      {p.trait ? (
                        <span
                          className="font-mono-vct text-[10px] font-bold uppercase tracking-wider truncate"
                          style={{ color: traitTheme?.accent || '#fde047' }}
                        >
                          {p.trait.name}
                        </span>
                      ) : (
                        <span className="font-mono-vct text-[10px] text-slate-400 truncate">
                          {p.signatureAgent || 'Sem trait'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Crisp Bottom Accent Bar */}
                  <div
                    className="absolute inset-x-0 bottom-0 h-[2.5px] z-20"
                    style={{ backgroundColor: accentColor }}
                    aria-hidden
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Series MVP Broadcast Hero Banner */}
        {seriesMvp && (
          <div
            id="series-mvp-highlight"
            className="relative overflow-hidden w-full rounded-[4px] bg-[#070b12] border border-[#e2b714]/45 p-3.5 mb-5 text-left flex items-center justify-between gap-3 flex-wrap"
          >
            {seriesMvp.player.signatureAgent &&
              AGENT_FULL_PORTRAITS[seriesMvp.player.signatureAgent] && (
                <img
                  src={AGENT_FULL_PORTRAITS[seriesMvp.player.signatureAgent]}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none select-none absolute right-[-4%] top-[-20%] h-[190%] w-auto max-w-none object-contain opacity-45"
                />
              )}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(7,11,18,0.95) 0%, rgba(7,11,18,0.75) 60%, rgba(7,11,18,0.42) 100%)',
              }}
              aria-hidden
            />

            <div className="relative z-10 flex items-center gap-3 min-w-0">
              <PlayerAvatar
                player={seriesMvp.player}
                size="lg"
                teamColor={teamIdentity.color}
                useEraPhoto
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-xs font-mono-vct font-bold uppercase tracking-wider text-[#e2b714]">
                    <Award className="w-3.5 h-3.5" />
                    MVP da Série
                  </span>
                  <span className="text-xs font-mono-vct text-slate-300">
                    · {ROLE_NAMES_PT[seriesMvp.player.primaryRole]}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <strong className="font-display text-2xl leading-none text-white uppercase tracking-wide">
                    {seriesMvp.player.ign}
                  </strong>
                  {seriesMvp.player.countryCode && (
                    <CountryFlag code={seriesMvp.player.countryCode} size="xs" />
                  )}
                  <span className="text-xs font-mono-vct text-slate-300 truncate">
                    · {seriesMvp.player.signatureAgent}
                  </span>
                </div>
              </div>
            </div>

            <div className="relative z-10 flex items-center gap-3 font-mono-vct text-xs bg-[#06090f]/85 px-2.5 py-1.5 rounded-[3px] border border-white/15 shrink-0">
              <div className="text-center">
                <span className="text-[10px] uppercase text-slate-300 block leading-none">ACS</span>
                <strong className="text-sm text-amber-400">{seriesMvp.acs}</strong>
              </div>
              <div className="w-px h-6 bg-white/10" aria-hidden />
              <div className="text-center">
                <span className="text-[10px] uppercase text-slate-300 block leading-none">K/D</span>
                <strong className="text-sm text-emerald-400">{seriesMvp.kdRatio}</strong>
              </div>
              <div className="w-px h-6 bg-white/10" aria-hidden />
              <div className="text-center">
                <span className="text-[10px] uppercase text-slate-300 block leading-none">Clutch</span>
                <strong className="text-sm text-sky-400">{seriesMvp.clutchesWon}</strong>
              </div>
            </div>
          </div>
        )}

        {/* Balatro-style Compact Intermission Shop */}
        {shopOffer && lineup && onSwapPlayer && onBuyBonus && onRerollBonus && onBuyTacticBuff && (
          <div className="w-full mb-5">
            <IntermissionShop
              credits={credits}
              lastEarned={lastEarnedCredits}
              offer={shopOffer}
              lineup={lineup}
              selectedBonuses={selectedBonuses}
              activeSeriesBuff={activeSeriesBuff}
              onSwapPlayer={onSwapPlayer}
              onBuyBonus={onBuyBonus}
              onRerollBonus={onRerollBonus}
              onBuyTacticBuff={onBuyTacticBuff}
            />
          </div>
        )}

        <PrimaryButton
          id="next-stage-btn"
          size="lg"
          onClick={() => {
            playSelectSound();
            onNextStage();
          }}
        >
          <span>{copy.next}</span>
          <ArrowRight className="w-4 h-4" />
        </PrimaryButton>
      </Card>
    </div>
  );
};
