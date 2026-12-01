import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Trophy,
  Award,
  Calendar,
  Trash2,
  Crown,
  ShieldAlert,
  Flame,
  Star,
  Zap,
  Snowflake,
  Crosshair,
  Target,
  CheckCircle2,
  Lock,
  Medal,
  RotateCcw,
  Users,
  Sparkles,
  Filter,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  CampaignHistory,
  Achievement,
  PlayerRecords,
  CardFrameId,
  Difficulty,
  RunRuleId,
  Player,
} from '../types';
import { evaluateAchievements } from '../data/achievements';
import { CARD_FRAMES, getFrameMeta, getUnlockedFrameIds } from '../data/frames';
import { getRunRuleMeta } from '../utils/runRules';
import { ROLE_COLORS, ROLE_NAMES_PT } from '../data/roleIcons';
import { AGENT_FULL_PORTRAITS } from '../data/agentIcons';
import { getPlayerPhotoUrl } from '../data/playerPhotos';
import { getTeamLogoData } from '../data/teamLogos';
import { PLAYERS_DATABASE } from '../data/teamsAndPlayers';
import { TRAITS_DICTIONARY } from '../data/traits';
import { BONUS_RARITY_META, getMayhemBonusById } from '../data/mayhemBonuses';
import { playSelectSound } from '../utils/audio';
import { buildRecordsFromCampaigns, getMostUsedBonus } from '../utils/records';
import { TeamLogo } from './TeamLogo';
import { TeamCrest } from './TeamCrest';
import { RoleEmblem } from './RoleEmblem';
import { CountryFlag } from './CountryFlag';
import { MayhemBonusChip, MayhemBonusIconSvg } from './MayhemBonusChip';
import { TraitCardBackdrop, TraitCardOverlay, getTraitVisualTheme } from './TraitBadge';
import { LeaderboardPanel } from './LeaderboardPanel';
import { Card, PrimaryButton } from './ui';

interface TrophyRoomModalProps {
  history: CampaignHistory[];
  records?: PlayerRecords;
  equippedFrameId?: CardFrameId;
  onSelectFrame?: (frameId: CardFrameId) => void;
  onClearHistory: () => void;
  onReplaySeed?: (params: { seed: string; difficulty: Difficulty; rule: RunRuleId }) => void;
  onClose: () => void;
}

type CampaignFilter = 'all' | 'champions' | 'hard_master' | 'special_rule';

const STAGE_NAMES_PT: Record<string, string> = {
  group: 'Grupos',
  quarters: 'Quartas',
  semis: 'Semis',
  finals: 'Final',
};

const DIFFICULTY_META: Record<Difficulty, { label: string; color: string; accent: string }> = {
  normal: {
    label: 'Normal',
    color: '#6ee7b7',
    accent: '#10b981',
  },
  hard: {
    label: 'Difícil',
    color: '#fde047',
    accent: '#e2b714',
  },
  master: {
    label: 'Master',
    color: '#fda4af',
    accent: '#ff4655',
  },
};

const ACHIEVEMENT_CATEGORY_META: Record<
  Achievement['category'],
  { label: string; color: string }
> = {
  trophy: { label: 'Títulos', color: '#e2b714' },
  draft: { label: 'Draft', color: '#ff4655' },
  clutch: { label: 'Clutch & Traits', color: '#38bdf8' },
  veteran: { label: 'Carreira', color: '#10b981' },
};

// Fast lookup maps for enriching saved campaign players with signatureAgent & countryCode
const PLAYER_LOOKUP_EXACT = new Map<string, Player>();
const PLAYER_LOOKUP_IGN = new Map<string, Player>();
for (const p of PLAYERS_DATABASE) {
  const ignKey = p.ign.trim().toLowerCase();
  PLAYER_LOOKUP_EXACT.set(`${ignKey}|${p.team.toLowerCase()}|${p.year}`, p);
  if (!PLAYER_LOOKUP_IGN.has(ignKey)) {
    PLAYER_LOOKUP_IGN.set(ignKey, p);
  }
}

function findPlayerRecord(ign: string, team?: string, year?: number): Player | undefined {
  const ignKey = ign.trim().toLowerCase();
  if (team && year) {
    const exact = PLAYER_LOOKUP_EXACT.get(`${ignKey}|${team.toLowerCase()}|${year}`);
    if (exact) return exact;
  }
  return PLAYER_LOOKUP_IGN.get(ignKey);
}

function computeAchievementPercent(ach: Achievement, history: CampaignHistory[]): number {
  if (ach.isUnlocked) return 100;
  const titlesCount = history.filter(h => h.wonChampionship).length;
  const highestRating = history.reduce((max, h) => Math.max(max, h.overallRating || 0), 0);
  const highestAcs = history.reduce((max, h) => Math.max(max, h.mvpDetails?.acs || 0), 0);

  switch (ach.id) {
    case 'first_glory':
      return Math.min(100, Math.round((titlesCount / 1) * 100));
    case 'dynasty':
      return Math.min(100, Math.round((titlesCount / 3) * 100));
    case 'penta_champ':
      return Math.min(100, Math.round((titlesCount / 5) * 100));
    case 'veteran':
      return Math.min(100, Math.round((history.length / 5) * 100));
    case 'super_team_90':
      return Math.min(99, Math.round((highestRating / 90) * 100));
    case 'mvp_beast':
      return Math.min(99, Math.round((highestAcs / 270) * 100));
    default:
      return 0;
  }
}

export const TrophyRoomModal: React.FC<TrophyRoomModalProps> = ({
  history,
  records,
  equippedFrameId = 'default',
  onSelectFrame,
  onClearHistory,
  onReplaySeed,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'campaigns' | 'achievements' | 'leaderboard'>('campaigns');
  const [campaignFilter, setCampaignFilter] = useState<CampaignFilter>('all');
  const [achievementFilter, setAchievementFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const shelfRef = useRef<HTMLDivElement>(null);
  const [shelfScroll, setShelfScroll] = useState<{ canLeft: boolean; canRight: boolean }>({
    canLeft: false,
    canRight: false,
  });

  const updateShelfScroll = useCallback(() => {
    const el = shelfRef.current;
    if (!el) return;
    setShelfScroll({
      canLeft: el.scrollLeft > 4,
      canRight: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  const scrollShelfBy = (delta: number) => {
    const el = shelfRef.current;
    if (!el) return;
    playSelectSound();
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  useEffect(() => {
    updateShelfScroll();
    const raf = requestAnimationFrame(updateShelfScroll);
    window.addEventListener('resize', updateShelfScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateShelfScroll);
    };
  }, [updateShelfScroll, history.length]);

  const markImgError = (key: string) => {
    setImgErrors(prev => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const resolvedRecords =
    records && records.runsPlayed > 0 ? records : buildRecordsFromCampaigns(history);
  const mostUsedBonus = getMostUsedBonus(resolvedRecords);
  const mostUsedBonusMeta = mostUsedBonus ? getMayhemBonusById(mostUsedBonus.id) : undefined;
  const equippedFrame = getFrameMeta(equippedFrameId);

  const championshipsWon = history.filter(h => h.wonChampionship).length;
  const totalCampaigns = history.length;
  const winRate = totalCampaigns > 0 ? Math.round((championshipsWon / totalCampaigns) * 100) : 0;

  const achievements: Achievement[] = useMemo(() => evaluateAchievements(history), [history]);
  const unlockedCount = achievements.filter(a => a.isUnlocked).length;
  const unlockedFrameIds = useMemo(() => getUnlockedFrameIds(achievements), [achievements]);

  const championCampaigns = useMemo(
    () => history.filter(h => h.wonChampionship),
    [history]
  );

  // Career Hall-of-Fame Highlights derived directly from saved campaign history
  const careerInsights = useMemo(() => {
    const playerCounts = new Map<
      string,
      { ign: string; picks: number; titles: number; lastTeam: string; lastYear: number }
    >();
    const mvpCounts = new Map<
      string,
      {
        ign: string;
        mvps: number;
        bestAcs: number;
        bestKd: number;
        bestClutches: number;
        signatureAgent?: string;
        team?: string;
        year?: number;
      }
    >();
    const orgCounts = new Map<
      string,
      { team: string; picks: number; titles: number; players: Map<string, number> }
    >();

    for (const camp of history) {
      for (const p of camp.lineup) {
        const pKey = p.ign.trim().toLowerCase();
        const existingP = playerCounts.get(pKey);
        if (existingP) {
          existingP.picks += 1;
          if (camp.wonChampionship) existingP.titles += 1;
        } else {
          playerCounts.set(pKey, {
            ign: p.ign,
            picks: 1,
            titles: camp.wonChampionship ? 1 : 0,
            lastTeam: p.team,
            lastYear: p.year,
          });
        }

        const orgKey = p.team.trim().toLowerCase();
        const existingOrg = orgCounts.get(orgKey);
        if (existingOrg) {
          existingOrg.picks += 1;
          if (camp.wonChampionship) existingOrg.titles += 1;
          existingOrg.players.set(p.ign, (existingOrg.players.get(p.ign) || 0) + 1);
        } else {
          const plMap = new Map<string, number>([[p.ign, 1]]);
          orgCounts.set(orgKey, {
            team: p.team,
            picks: 1,
            titles: camp.wonChampionship ? 1 : 0,
            players: plMap,
          });
        }
      }

      if (camp.mvp) {
        const mKey = camp.mvp.trim().toLowerCase();
        const det = camp.mvpDetails;
        const existingM = mvpCounts.get(mKey);
        if (existingM) {
          existingM.mvps += 1;
          if (det && det.acs > existingM.bestAcs) {
            existingM.bestAcs = det.acs;
            existingM.bestKd = det.kdRatio;
            existingM.bestClutches = det.clutchesWon;
            existingM.signatureAgent = det.signatureAgent;
            existingM.team = det.team;
            existingM.year = det.year;
          }
        } else {
          mvpCounts.set(mKey, {
            ign: camp.mvp,
            mvps: 1,
            bestAcs: det?.acs || 0,
            bestKd: det?.kdRatio || 0,
            bestClutches: det?.clutchesWon || 0,
            signatureAgent: det?.signatureAgent,
            team: det?.team,
            year: det?.year,
          });
        }
      }
    }

    const topPlayer =
      Array.from(playerCounts.values()).sort(
        (a, b) => b.picks - a.picks || b.titles - a.titles
      )[0] || null;

    const topMvp =
      Array.from(mvpCounts.values()).sort(
        (a, b) => b.mvps - a.mvps || b.bestAcs - a.bestAcs
      )[0] || null;

    const topOrgRaw =
      Array.from(orgCounts.values()).sort(
        (a, b) => b.picks - a.picks || b.titles - a.titles
      )[0] || null;

    const topOrg = topOrgRaw
      ? {
          team: topOrgRaw.team,
          picks: topOrgRaw.picks,
          titles: topOrgRaw.titles,
          topPlayers: Array.from(topOrgRaw.players.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([ign]) => ign),
        }
      : null;

    return { topPlayer, topMvp, topOrg };
  }, [history]);

  const filteredCampaigns = useMemo(() => {
    switch (campaignFilter) {
      case 'champions':
        return history.filter(c => c.wonChampionship);
      case 'hard_master':
        return history.filter(c => c.difficulty === 'hard' || c.difficulty === 'master');
      case 'special_rule':
        return history.filter(c => Boolean(c.runRule && c.runRule !== 'standard'));
      default:
        return history;
    }
  }, [history, campaignFilter]);

  const hardMasterCount = useMemo(
    () => history.filter(c => c.difficulty === 'hard' || c.difficulty === 'master').length,
    [history]
  );
  const specialRuleCount = useMemo(
    () => history.filter(c => Boolean(c.runRule && c.runRule !== 'standard')).length,
    [history]
  );

  const filteredAchievements = achievements.filter(a => {
    if (achievementFilter === 'unlocked') return a.isUnlocked;
    if (achievementFilter === 'locked') return !a.isUnlocked;
    return true;
  });

  const jumpToCampaign = (campId: string) => {
    playSelectSound();
    setActiveTab('campaigns');
    setCampaignFilter('all');
    requestAnimationFrame(() => {
      document.getElementById(`campaign-${campId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  };

  const getAchievementIcon = (iconName: string, isUnlocked: boolean) => {
    const className = `w-5 h-5 ${isUnlocked ? 'text-amber-300' : 'text-slate-500'}`;
    switch (iconName) {
      case 'Trophy':
        return <Trophy className={className} />;
      case 'Crown':
        return <Crown className={className} />;
      case 'Award':
        return <Award className={className} />;
      case 'ShieldAlert':
        return <ShieldAlert className={className} />;
      case 'Flame':
        return <Flame className={className} />;
      case 'Star':
      case 'Sparkles':
        return <Star className={className} />;
      case 'Zap':
        return <Zap className={className} />;
      case 'Snowflake':
        return <Snowflake className={className} />;
      case 'Calendar':
        return <Calendar className={className} />;
      case 'Crosshair':
        return <Crosshair className={className} />;
      case 'Target':
        return <Target className={className} />;
      default:
        return <Medal className={className} />;
    }
  };

  const topPlayerDb = careerInsights.topPlayer
    ? findPlayerRecord(
        careerInsights.topPlayer.ign,
        careerInsights.topPlayer.lastTeam,
        careerInsights.topPlayer.lastYear
      )
    : undefined;
  const topPlayerPhoto = careerInsights.topPlayer
    ? getPlayerPhotoUrl(careerInsights.topPlayer.ign)
    : null;
  const topPlayerAgentArt = topPlayerDb?.signatureAgent
    ? AGENT_FULL_PORTRAITS[topPlayerDb.signatureAgent]
    : null;
  const topPlayerTeamColor = careerInsights.topPlayer
    ? getTeamLogoData(careerInsights.topPlayer.lastTeam)?.primaryColor || '#ff4655'
    : '#ff4655';

  const topMvpDb = careerInsights.topMvp
    ? findPlayerRecord(
        careerInsights.topMvp.ign,
        careerInsights.topMvp.team,
        careerInsights.topMvp.year
      )
    : undefined;
  const topMvpPhoto = careerInsights.topMvp
    ? getPlayerPhotoUrl(careerInsights.topMvp.ign)
    : null;
  const topMvpAgentName = careerInsights.topMvp?.signatureAgent || topMvpDb?.signatureAgent;
  const topMvpAgentArt = topMvpAgentName ? AGENT_FULL_PORTRAITS[topMvpAgentName] : null;

  const topOrgColor = careerInsights.topOrg
    ? getTeamLogoData(careerInsights.topOrg.team)?.primaryColor || '#38bdf8'
    : '#38bdf8';

  return (
    <div className="max-w-6xl w-full mx-auto my-2 sm:my-4 space-y-5">
      {/* =====================================================================
          1. HERO SHOWCASE + VITRINE DE TAÇAS
         ===================================================================== */}
      <Card
        padding="none"
        cutCorner
        className="relative overflow-hidden border-[#e2b714]/40 p-4 sm:p-6"
      >
        {/* Top gold broadcast strip */}
        <div
          className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#ff4655] via-[#e2b714] to-transparent z-20"
          aria-hidden
        />
        <img
          src="/maps/abyss.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-28"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(96deg, rgba(6,10,17,0.95) 0%, rgba(6,10,17,0.84) 55%, rgba(6,10,17,0.68) 100%)',
          }}
          aria-hidden
        />

        {/* Hero Top Row */}
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-20 sm:w-16 sm:h-24 flex items-center justify-center shrink-0">
              <div
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(226,183,20,0.34) 0%, transparent 72%)',
                }}
                aria-hidden
              />
              <img
                src="/brand/champions-trophy.png"
                alt="Troféu VALORANT Champions"
                className="relative z-10 h-full w-auto object-contain select-none drop-shadow-[0_8px_18px_rgba(226,183,20,0.45)]"
              />
            </div>

            <span className="vct-slash h-9" aria-hidden />

            <div>
              <div className="flex items-center gap-2 flex-wrap font-mono-vct text-xs uppercase tracking-widest">
                <span className="font-bold text-[#e2b714]">
                  Champions Mayhem · Hall da Fama
                </span>
                <span className="text-white/20" aria-hidden>|</span>
                <span className="text-[11px] font-semibold text-slate-300">
                  Moldura{' '}
                  <strong style={{ color: equippedFrame.accentColor }}>
                    {equippedFrame.name}
                  </strong>
                </span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-display font-bold text-white uppercase tracking-wide leading-[0.95] mt-1">
                Sala de Troféus
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Seus títulos mundiais, atletas mais escalados, elencos campeões e conquistas do Mayhem.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center">
            {totalCampaigns > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Limpar todo o histórico de campanhas?')) {
                    playSelectSound();
                    onClearHistory();
                  }
                }}
                className="px-2.5 py-1.5 rounded-[2px] border border-white/[0.10] hover:border-rose-500/45 bg-white/[0.03] hover:bg-white/[0.06] text-slate-400 hover:text-rose-300 text-[11px] font-mono-vct font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar histórico</span>
              </button>
            )}
          </div>
        </div>

        {/* Deduplicated 6-KPI Telemetry Strip */}
        <div
          id="player-records-section"
          className="relative z-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mt-5 pt-4 border-t border-white/[0.08]"
        >
          <div className="relative overflow-hidden surface-sub px-3 py-2.5 text-center border-amber-500/30">
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-[#e2b714]" aria-hidden />
            <span className="text-[10px] font-mono-vct uppercase tracking-wider text-slate-300 block">
              Títulos
            </span>
            <strong className="font-display text-3xl leading-none text-[#fde047] tabular-nums block mt-0.5">
              {championshipsWon}
            </strong>
          </div>

          <div className="relative overflow-hidden surface-sub px-3 py-2.5 text-center">
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-white/30" aria-hidden />
            <span className="text-[10px] font-mono-vct uppercase tracking-wider text-slate-300 block">
              Campanhas
            </span>
            <strong className="font-display text-3xl leading-none text-white tabular-nums block mt-0.5">
              {Math.max(totalCampaigns, resolvedRecords.runsPlayed)}
            </strong>
          </div>

          <div className="relative overflow-hidden surface-sub px-3 py-2.5 text-center">
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-emerald-400/75" aria-hidden />
            <span className="text-[10px] font-mono-vct uppercase tracking-wider text-slate-300 block">
              Aproveitamento
            </span>
            <strong className="font-display text-3xl leading-none text-emerald-400 tabular-nums block mt-0.5">
              {winRate}%
            </strong>
          </div>

          <div className="relative overflow-hidden surface-sub px-3 py-2.5 text-center">
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-[#ff4655]/80" aria-hidden />
            <span className="text-[10px] font-mono-vct uppercase tracking-wider text-slate-300 block">
              Melhor Seq.
            </span>
            <strong className="font-display text-3xl leading-none text-rose-300 tabular-nums block mt-0.5">
              {resolvedRecords.bestStreak}
            </strong>
          </div>

          <div className="relative overflow-hidden surface-sub px-3 py-2.5 text-center">
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-[#38bdf8]/80" aria-hidden />
            <span className="text-[10px] font-mono-vct uppercase tracking-wider text-slate-300 block">
              Melhor Elenco
            </span>
            <strong className="font-display text-3xl leading-none text-sky-300 tabular-nums block mt-0.5">
              {resolvedRecords.bestOverallRating > 0 ? `${resolvedRecords.bestOverallRating}` : '--'}
              {resolvedRecords.bestOverallRating > 0 && (
                <span className="text-xs font-mono-vct text-sky-400/80 ml-0.5">OVR</span>
              )}
            </strong>
          </div>

          <div className="relative overflow-hidden surface-sub px-3 py-2.5 text-center">
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-amber-400/70" aria-hidden />
            <span className="text-[10px] font-mono-vct uppercase tracking-wider text-slate-300 block">
              Conquistas
            </span>
            <strong className="font-display text-3xl leading-none text-amber-300 tabular-nums block mt-0.5">
              {unlockedCount}
              <span className="text-base text-slate-400">/{achievements.length}</span>
            </strong>
          </div>
        </div>

        {/* Trophy Shelf Showcase (horizontally scrollable with arrow buttons + mouse wheel) */}
        {championCampaigns.length > 0 && (
          <div className="relative z-10 mt-4 pt-4 border-t border-white/[0.08]">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-mono-vct font-bold uppercase tracking-widest text-[#e2b714] flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5" />
                  Estante de Taças Conquistadas ({championCampaigns.length})
                </span>
                <span className="hidden md:inline text-[11px] font-mono-vct text-slate-400">
                  · Clique em uma taça para ir ao elenco
                </span>
              </div>

              {(shelfScroll.canLeft || shelfScroll.canRight) && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={!shelfScroll.canLeft}
                    onClick={() => scrollShelfBy(-440)}
                    aria-label="Rolar taças para a esquerda"
                    className={`w-7 h-7 rounded-[2px] border flex items-center justify-center transition-colors ${
                      shelfScroll.canLeft
                        ? 'bg-[#070b12] border-white/15 hover:border-white/40 text-white cursor-pointer'
                        : 'bg-[#070b12]/50 border-white/[0.06] text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!shelfScroll.canRight}
                    onClick={() => scrollShelfBy(440)}
                    aria-label="Rolar taças para a direita"
                    className={`w-7 h-7 rounded-[2px] border flex items-center justify-center transition-colors ${
                      shelfScroll.canRight
                        ? 'bg-[#070b12] border-white/15 hover:border-white/40 text-white cursor-pointer'
                        : 'bg-[#070b12]/50 border-white/[0.06] text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="relative">
              {shelfScroll.canLeft && (
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 w-10 z-10 bg-gradient-to-r from-[#070b12] to-transparent"
                  aria-hidden
                />
              )}
              {shelfScroll.canRight && (
                <div
                  className="pointer-events-none absolute inset-y-0 right-0 w-12 z-10 bg-gradient-to-l from-[#070b12] to-transparent"
                  aria-hidden
                />
              )}

              <div
                ref={shelfRef}
                onScroll={updateShelfScroll}
                onWheel={e => {
                  const el = shelfRef.current;
                  if (!el || el.scrollWidth <= el.clientWidth) return;
                  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                    e.preventDefault();
                    el.scrollLeft += e.deltaY;
                  }
                }}
                className="flex items-stretch gap-2.5 overflow-x-auto pb-1.5 scroll-smooth"
              >
                {championCampaigns.map((camp, idx) => {
                  const accent = camp.teamColor || '#e2b714';
                  return (
                    <button
                      key={camp.id}
                      type="button"
                      onClick={() => jumpToCampaign(camp.id)}
                      className="group/cup relative shrink-0 w-[195px] sm:w-[210px] rounded-[4px] border border-amber-500/30 hover:border-[#fde047] bg-[#070b12]/90 p-2.5 flex items-center gap-2.5 text-left transition-all cursor-pointer overflow-hidden vct-trophy-sheen"
                    >
                      <div
                        className="absolute inset-y-0 left-0 w-[3px]"
                        style={{ backgroundColor: accent }}
                        aria-hidden
                      />
                      <div className="relative w-8 h-12 shrink-0 flex items-center justify-center">
                        <img
                          src="/brand/champions-trophy.png"
                          alt=""
                          aria-hidden="true"
                          className="h-full w-auto object-contain drop-shadow-[0_3px_8px_rgba(226,183,20,0.45)] group-hover/cup:scale-105 transition-transform"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <TeamCrest
                            emblemId={camp.teamEmblemId}
                            color={camp.teamColor}
                            logoTeamKey={camp.teamLogoKey}
                            size="xs"
                          />
                          <span className="font-display text-lg leading-none text-white uppercase tracking-wide truncate">
                            {camp.teamName || `Título #${championCampaigns.length - idx}`}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 font-mono-vct text-[10px]">
                          <span className="text-amber-300 font-bold tabular-nums">
                            {camp.overallRating} OVR
                          </span>
                          {camp.seriesScore && (
                            <>
                              <span className="text-white/20" aria-hidden>·</span>
                              <span className="text-slate-300 tabular-nums">{camp.seriesScore}</span>
                            </>
                          )}
                        </div>
                        <span className="block text-[10px] font-mono-vct text-slate-400 truncate mt-0.5">
                          MVP: <strong className="text-slate-200">{camp.mvp || '—'}</strong>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* =====================================================================
          2. HALL DA FAMA DO MANAGER (ANTES DO HISTÓRICO)
         ===================================================================== */}
      {totalCampaigns > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Card 1: Jogador Mais Escalado */}
          <Card
            padding="none"
            className="relative overflow-hidden p-3.5 border-white/12 flex flex-col justify-between min-h-[132px]"
          >
            <div
              className="absolute inset-y-0 left-0 w-[3px] z-20"
              style={{ backgroundColor: topPlayerTeamColor }}
              aria-hidden
            />
            {topPlayerAgentArt && (
              <img
                src={topPlayerAgentArt}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none select-none absolute right-[-12%] top-[-18%] h-[175%] w-auto max-w-none object-contain opacity-30"
              />
            )}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(96deg, rgba(6,10,17,0.95) 0%, rgba(6,10,17,0.78) 58%, rgba(6,10,17,0.35) 100%)',
              }}
              aria-hidden
            />

            <div className="relative z-10 flex items-center justify-between gap-2 mb-2">
              <span className="font-mono-vct text-[10px] font-bold uppercase tracking-widest text-[#ff4655] flex items-center gap-1">
                <Users className="w-3 h-3" />
                Mais Escalado
              </span>
              {careerInsights.topPlayer && (
                <span className="font-mono-vct text-xs font-bold text-slate-200 tabular-nums">
                  {careerInsights.topPlayer.picks}x
                </span>
              )}
            </div>

            {careerInsights.topPlayer ? (
              <div className="relative z-10 flex items-center gap-3 mt-auto">
                <div
                  className="w-14 h-14 rounded-[3px] overflow-hidden border shrink-0 flex items-center justify-center"
                  style={{
                    background: `radial-gradient(circle at 50% 25%, ${topPlayerTeamColor}45 0%, #070b12 88%)`,
                    borderColor: `${topPlayerTeamColor}66`,
                  }}
                >
                  {topPlayerPhoto && !imgErrors['hof-top-player'] ? (
                    <img
                      src={topPlayerPhoto}
                      alt={careerInsights.topPlayer.ign}
                      onError={() => markImgError('hof-top-player')}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <Users className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-3xl leading-none uppercase tracking-wide text-white truncate">
                      {careerInsights.topPlayer.ign}
                    </span>
                    {topPlayerDb?.countryCode && (
                      <CountryFlag code={topPlayerDb.countryCode} size="xs" />
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-mono-vct text-slate-300 mt-1">
                    <TeamLogo teamName={careerInsights.topPlayer.lastTeam} size="xs" />
                    <span className="truncate">{careerInsights.topPlayer.lastTeam}</span>
                  </div>
                  <span className="block text-[11px] font-mono-vct text-amber-300 font-semibold mt-0.5">
                    {careerInsights.topPlayer.titles}{' '}
                    {careerInsights.topPlayer.titles === 1 ? 'título' : 'títulos'} ·{' '}
                    {Math.round(
                      (careerInsights.topPlayer.titles / careerInsights.topPlayer.picks) * 100
                    )}
                    % WR
                  </span>
                </div>
              </div>
            ) : (
              <span className="relative z-10 text-xs text-slate-400 mt-auto">—</span>
            )}
          </Card>

          {/* Card 2: Lenda dos MVPs */}
          <Card
            padding="none"
            className="relative overflow-hidden p-3.5 border-amber-500/30 flex flex-col justify-between min-h-[132px]"
          >
            <div
              className="absolute inset-y-0 left-0 w-[3px] bg-[#e2b714] z-20"
              aria-hidden
            />
            {topMvpAgentArt && (
              <img
                src={topMvpAgentArt}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none select-none absolute right-[-12%] top-[-18%] h-[175%] w-auto max-w-none object-contain opacity-30"
              />
            )}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(96deg, rgba(6,10,17,0.95) 0%, rgba(16,13,6,0.78) 58%, rgba(226,183,20,0.14) 100%)',
              }}
              aria-hidden
            />

            <div className="relative z-10 flex items-center justify-between gap-2 mb-2">
              <span className="font-mono-vct text-[10px] font-bold uppercase tracking-widest text-[#e2b714] flex items-center gap-1">
                <Award className="w-3 h-3" />
                Lenda dos MVPs
              </span>
              {careerInsights.topMvp && (
                <span className="font-mono-vct text-xs font-bold text-[#fde047] tabular-nums">
                  {careerInsights.topMvp.mvps}x MVP
                </span>
              )}
            </div>

            {careerInsights.topMvp ? (
              <div className="relative z-10 flex items-center gap-3 mt-auto">
                <div
                  className="w-14 h-14 rounded-[3px] overflow-hidden border border-amber-400/55 shrink-0 flex items-center justify-center"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 25%, rgba(226,183,20,0.42) 0%, #070b12 88%)',
                  }}
                >
                  {topMvpPhoto && !imgErrors['hof-top-mvp'] ? (
                    <img
                      src={topMvpPhoto}
                      alt={careerInsights.topMvp.ign}
                      onError={() => markImgError('hof-top-mvp')}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <Crown className="w-6 h-6 text-amber-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-3xl leading-none uppercase tracking-wide text-[#fde047] truncate">
                      {careerInsights.topMvp.ign}
                    </span>
                    {topMvpDb?.countryCode && (
                      <CountryFlag code={topMvpDb.countryCode} size="xs" />
                    )}
                  </div>
                  {careerInsights.topMvp.bestAcs > 0 ? (
                    <>
                      <span className="block text-xs font-mono-vct font-bold text-white mt-1">
                        Pico: {careerInsights.topMvp.bestAcs} ACS
                      </span>
                      <span className="block text-[11px] font-mono-vct text-slate-300 mt-0.5 truncate">
                        {careerInsights.topMvp.bestKd} K/D · {careerInsights.topMvp.bestClutches}{' '}
                        clutches
                      </span>
                    </>
                  ) : (
                    <span className="block text-[11px] font-mono-vct text-slate-300 mt-1">
                      Destaque em {careerInsights.topMvp.mvps}{' '}
                      {careerInsights.topMvp.mvps === 1 ? 'campanha' : 'campanhas'}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <span className="relative z-10 text-xs text-slate-400 mt-auto">Nenhum MVP ainda</span>
            )}
          </Card>

          {/* Card 3: Org Mais Recrutada */}
          <Card
            padding="none"
            className="relative overflow-hidden p-3.5 border-white/12 flex flex-col justify-between min-h-[132px]"
          >
            <div
              className="absolute inset-y-0 left-0 w-[3px] z-20"
              style={{ backgroundColor: topOrgColor }}
              aria-hidden
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `linear-gradient(110deg, rgba(6,10,17,0.95) 0%, rgba(6,10,17,0.86) 55%, ${topOrgColor}22 100%)`,
              }}
              aria-hidden
            />

            <div className="relative z-10 flex items-center justify-between gap-2 mb-2">
              <span className="font-mono-vct text-[10px] font-bold uppercase tracking-widest text-[#38bdf8] flex items-center gap-1">
                <Trophy className="w-3 h-3" />
                Org Mais Recrutada
              </span>
              {careerInsights.topOrg && (
                <span className="font-mono-vct text-xs font-bold text-slate-200 tabular-nums">
                  {careerInsights.topOrg.picks} picks
                </span>
              )}
            </div>

            {careerInsights.topOrg ? (
              <div className="relative z-10 flex items-center gap-3 mt-auto">
                <div
                  className="w-14 h-14 rounded-[3px] border shrink-0 flex items-center justify-center p-2"
                  style={{
                    background: `radial-gradient(circle, ${topOrgColor}30 0%, #070b12 85%)`,
                    borderColor: `${topOrgColor}55`,
                  }}
                >
                  <TeamLogo teamName={careerInsights.topOrg.team} size="md" />
                </div>
                <div className="min-w-0">
                  <span className="font-display text-2xl sm:text-3xl leading-none uppercase tracking-wide text-white block truncate">
                    {careerInsights.topOrg.team}
                  </span>
                  <span className="block text-[11px] font-mono-vct text-slate-300 mt-1 truncate">
                    {careerInsights.topOrg.topPlayers.join(', ')}
                  </span>
                  <span className="block text-[11px] font-mono-vct text-emerald-300 font-semibold mt-0.5">
                    {careerInsights.topOrg.titles}{' '}
                    {careerInsights.topOrg.titles === 1 ? 'participação campeã' : 'participações campeãs'}
                  </span>
                </div>
              </div>
            ) : (
              <span className="relative z-10 text-xs text-slate-400 mt-auto">—</span>
            )}
          </Card>

          {/* Card 4: Bônus Mais Usado */}
          <Card
            padding="none"
            className="relative overflow-hidden p-3.5 border-white/12 flex flex-col justify-between min-h-[132px]"
          >
            {(() => {
              const rarityAccent = mostUsedBonusMeta
                ? BONUS_RARITY_META[mostUsedBonusMeta.rarity].color
                : '#a855f7';
              return (
                <>
                  <div
                    className="absolute inset-y-0 left-0 w-[3px] z-20"
                    style={{ backgroundColor: rarityAccent }}
                    aria-hidden
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(110deg, rgba(6,10,17,0.95) 0%, rgba(6,10,17,0.86) 55%, ${rarityAccent}20 100%)`,
                    }}
                    aria-hidden
                  />

                  <div className="relative z-10 flex items-center justify-between gap-2 mb-2">
                    <span
                      className="font-mono-vct text-[10px] font-bold uppercase tracking-widest flex items-center gap-1"
                      style={{ color: rarityAccent }}
                    >
                      <Sparkles className="w-3 h-3" />
                      Bônus Favorito
                    </span>
                    {mostUsedBonus && (
                      <span className="font-mono-vct text-xs font-bold text-slate-200 tabular-nums">
                        {mostUsedBonus.count}x
                      </span>
                    )}
                  </div>

                  {mostUsedBonus ? (
                    <div className="relative z-10 flex items-center gap-3 mt-auto">
                      <div
                        className="w-12 h-12 rounded-[3px] border shrink-0 flex items-center justify-center"
                        style={{
                          backgroundColor: `${rarityAccent}18`,
                          borderColor: `${rarityAccent}55`,
                        }}
                      >
                        {mostUsedBonusMeta ? (
                          <MayhemBonusIconSvg
                            icon={mostUsedBonusMeta.icon}
                            className="w-6 h-6"
                            color={rarityAccent}
                          />
                        ) : (
                          <Sparkles className="w-5 h-5" style={{ color: rarityAccent }} />
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="font-display text-2xl leading-none uppercase tracking-wide text-white block truncate">
                          {mostUsedBonus.name}
                        </span>
                        {mostUsedBonusMeta && (
                          <span className="block text-[11px] text-slate-300 leading-snug line-clamp-2 mt-1">
                            {mostUsedBonusMeta.shortEffect}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="relative z-10 mt-auto">
                      <span className="text-xs text-slate-400 block">
                        Escolha bônus Mayhem durante o draft para registrar seu favorito.
                      </span>
                    </div>
                  )}
                </>
              );
            })()}
          </Card>
        </div>
      ) : (
        <Card
          padding="lg"
          className="relative overflow-hidden border-white/12 flex flex-col sm:flex-row items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5 text-center sm:text-left">
            <div className="w-12 h-12 rounded-[3px] bg-amber-500/12 border border-amber-500/35 flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6 text-[#e2b714]" />
            </div>
            <div>
              <h3 className="font-display text-2xl text-white uppercase tracking-wide leading-none">
                Sua estante ainda está vazia
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Monte um elenco no Champions Mayhem e conclua um torneio para desbloquear seu Hall da Fama, jogador mais escalado e taças.
              </p>
            </div>
          </div>
          <PrimaryButton
            size="md"
            onClick={() => {
              playSelectSound();
              onClose();
            }}
            className="shrink-0"
          >
            <span>Ir para o Draft</span>
            <ArrowRight className="w-4 h-4" />
          </PrimaryButton>
        </Card>
      )}

      {/* =====================================================================
          3. TABS + CONTEXTUAL FILTERS
         ===================================================================== */}
      <div className="flex items-center justify-between border-b border-white/10 pb-1 gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playSelectSound();
              setActiveTab('campaigns');
            }}
            className={`px-4 py-2.5 font-mono-vct font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'campaigns'
                ? 'border-[#ff4655] text-white'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Campanhas ({history.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSelectSound();
              setActiveTab('achievements');
            }}
            className={`px-4 py-2.5 font-mono-vct font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'achievements'
                ? 'border-[#ff4655] text-white'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Medal className="w-4 h-4 text-amber-400" />
            <span>Conquistas &amp; Molduras ({unlockedCount}/{achievements.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSelectSound();
              setActiveTab('leaderboard');
            }}
            className={`px-4 py-2.5 font-mono-vct font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 border-b-2 transition-colors cursor-pointer ${
              activeTab === 'leaderboard'
                ? 'border-[#ff4655] text-white'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Crown className="w-4 h-4 text-[#ff4655]" />
            <span>Ranking</span>
          </button>
        </div>

        {/* Campaign Filters */}
        {activeTab === 'campaigns' && history.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs font-mono-vct flex-wrap">
            <Filter className="w-3.5 h-3.5 text-slate-500 hidden sm:inline mr-0.5" />
            {(
              [
                { id: 'all', label: `Todas (${history.length})` },
                { id: 'champions', label: `Campeãs (${championshipsWon})` },
                { id: 'hard_master', label: `Difícil / Master (${hardMasterCount})` },
                { id: 'special_rule', label: `Regras Especiais (${specialRuleCount})` },
              ] as { id: CampaignFilter; label: string }[]
            ).map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  playSelectSound();
                  setCampaignFilter(f.id);
                }}
                className={`px-2.5 py-1 rounded-[2px] border transition-colors cursor-pointer ${
                  campaignFilter === f.id
                    ? 'bg-[#060a12] border-white/15 border-b-2 border-b-[#ff4655] text-white font-bold'
                    : 'bg-transparent border-white/[0.08] text-slate-400 hover:text-white hover:border-white/20'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {/* Achievement Filters */}
        {activeTab === 'achievements' && (
          <div className="flex items-center gap-1.5 text-xs font-mono-vct">
            <button
              type="button"
              onClick={() => setAchievementFilter('all')}
              className={`px-2.5 py-1 rounded-[2px] border transition-colors cursor-pointer ${
                achievementFilter === 'all'
                  ? 'bg-[#060a12] text-white font-bold border-white/15 border-b-2 border-b-white'
                  : 'border-white/[0.08] text-slate-400 hover:text-white'
              }`}
            >
              Todas ({achievements.length})
            </button>
            <button
              type="button"
              onClick={() => setAchievementFilter('unlocked')}
              className={`px-2.5 py-1 rounded-[2px] border transition-colors cursor-pointer ${
                achievementFilter === 'unlocked'
                  ? 'bg-[#060a12] text-emerald-300 border-white/15 border-b-2 border-b-emerald-400 font-bold'
                  : 'border-white/[0.08] text-slate-400 hover:text-white'
              }`}
            >
              Desbloqueadas ({unlockedCount})
            </button>
            <button
              type="button"
              onClick={() => setAchievementFilter('locked')}
              className={`px-2.5 py-1 rounded-[2px] border transition-colors cursor-pointer ${
                achievementFilter === 'locked'
                  ? 'bg-[#060a12] text-rose-300 border-white/15 border-b-2 border-b-rose-500 font-bold'
                  : 'border-white/[0.08] text-slate-400 hover:text-white'
              }`}
            >
              Bloqueadas ({achievements.length - unlockedCount})
            </button>
          </div>
        )}
      </div>

      {/* =====================================================================
          TAB 1: CAMPAIGNS WITH LARGE 5-PLAYER LINEUP CARDS
         ===================================================================== */}
      {activeTab === 'leaderboard' && (
        <LeaderboardPanel records={records ?? buildRecordsFromCampaigns(history)} />
      )}

      {activeTab === 'campaigns' && (
        <div className="space-y-4">
          {filteredCampaigns.length === 0 ? (
            <Card padding="lg" className="text-center text-slate-300 text-sm">
              {history.length === 0
                ? 'Nenhuma campanha salva ainda. Feche uma line no Mayhem e jogue o torneio para registrar aqui.'
                : 'Nenhuma campanha corresponde a este filtro.'}
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredCampaigns.map(camp => {
                const diffMeta = DIFFICULTY_META[camp.difficulty] || DIFFICULTY_META.normal;
                const campaignAccent = camp.wonChampionship
                  ? '#e2b714'
                  : camp.teamColor || '#ff4655';
                return (
                  <Card
                    key={camp.id}
                    padding="none"
                    className={`relative overflow-hidden p-3.5 sm:p-5 ${
                      camp.wonChampionship
                        ? 'border-amber-500/50 vct-trophy-sheen'
                        : 'border-white/12'
                    }`}
                  >
                    <div id={`campaign-${camp.id}`} className="scroll-mt-20" />
                    <div
                      className="absolute inset-y-0 left-0 w-[3px] z-20"
                      style={{ backgroundColor: campaignAccent }}
                      aria-hidden
                    />

                    {/* Campaign Header Bar */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-3.5 pb-3 border-b border-white/[0.08] pl-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        {camp.teamName && (
                          <div className="inline-flex items-center gap-2 pr-1">
                            <TeamCrest
                              emblemId={camp.teamEmblemId}
                              color={camp.teamColor}
                              logoTeamKey={camp.teamLogoKey}
                              size="sm"
                            />
                            <span className="font-display text-2xl sm:text-3xl leading-none text-white uppercase tracking-wide">
                              {camp.teamName}
                            </span>
                          </div>
                        )}

                        {camp.wonChampionship ? (
                          <span className="px-2.5 py-1 rounded-[2px] bg-[#060a12] border border-white/[0.10] border-l-2 border-l-[#e2b714] text-[#fde047] text-[11px] font-mono-vct font-bold uppercase tracking-wider flex items-center gap-1.5">
                            <Trophy className="w-3.5 h-3.5 text-[#e2b714]" />
                            <span>Campeão{camp.seriesScore ? ` · ${camp.seriesScore}` : ''}</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-[2px] bg-[#060a12] border border-white/[0.10] border-l-2 border-l-slate-500 text-slate-200 text-[11px] font-mono-vct font-bold uppercase tracking-wider">
                            Caiu: {STAGE_NAMES_PT[camp.stageReached] || camp.stageReached}
                            {camp.seriesScore ? ` (${camp.seriesScore})` : ''}
                          </span>
                        )}

                        {/* Clean VCT HUD Difficulty Indicator (only in History) */}
                        <span
                          className="inline-flex items-center gap-1.5 font-mono-vct text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-[2px] bg-[#060a12] border border-white/[0.10] border-l-2"
                          style={{
                            color: diffMeta.color,
                            borderLeftColor: diffMeta.accent,
                          }}
                        >
                          {diffMeta.label}
                        </span>

                        {camp.runRule && camp.runRule !== 'standard' && (
                          <span className="font-mono-vct text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-[2px] bg-[#060a12] border border-white/[0.10] border-l-2 border-l-[#38bdf8] text-slate-200">
                            {getRunRuleMeta(camp.runRule).label}
                          </span>
                        )}

                        <span className="text-xs font-mono-vct text-slate-400">
                          {camp.date}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono-vct">
                        <div className="px-2.5 py-1 rounded-[3px] bg-[#070b12] border border-white/12 text-slate-300">
                          Elenco:{' '}
                          <strong className="text-white text-sm">{camp.overallRating} OVR</strong>
                        </div>

                        {camp.seed && onReplaySeed && (
                          <button
                            type="button"
                            onClick={() => {
                              playSelectSound();
                              onReplaySeed({
                                seed: camp.seed!,
                                difficulty: camp.difficulty,
                                rule: camp.runRule || 'standard',
                              });
                            }}
                            title={`Rejogar exatamente a seed ${camp.seed}`}
                            className="px-2.5 py-1 rounded-[3px] bg-[#141a24] hover:bg-[#ff4655] border border-white/15 hover:border-[#ff4655] text-slate-200 hover:text-white font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Seed {camp.seed}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 5 Large LineupBar-Style Vertical Roster Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 pl-1">
                      {camp.lineup.map((p, pIdx) => {
                        const isMvp = camp.mvp === p.ign;
                        const roleColor = ROLE_COLORS[p.role] || '#ff4655';
                        const dbPlayer = findPlayerRecord(p.ign, p.team, p.year);
                        const photoUrl = getPlayerPhotoUrl(p.ign);
                        const photoErrKey = `${camp.id}-${p.ign}-${pIdx}`;
                        const agentPortrait = dbPlayer?.signatureAgent
                          ? AGENT_FULL_PORTRAITS[dbPlayer.signatureAgent]
                          : null;
                        const teamColor = getTeamLogoData(p.team)?.primaryColor || roleColor;
                        const trait = p.traitId ? TRAITS_DICTIONARY[p.traitId] : undefined;
                        const traitTheme = trait ? getTraitVisualTheme(trait) : null;
                        const isCutoutPng = Boolean(
                          photoUrl && photoUrl.toLowerCase().endsWith('.png')
                        );

                        return (
                          <div
                            key={`${p.ign}-${pIdx}`}
                            style={{
                              borderColor: isMvp
                                ? 'rgba(226, 183, 20, 0.72)'
                                : traitTheme
                                ? traitTheme.border
                                : 'rgba(255, 255, 255, 0.12)',
                            }}
                            className="relative h-[160px] sm:h-[176px] rounded-[4px] border bg-[#070b12]/90 overflow-hidden flex flex-col justify-between select-none"
                          >
                            {/* Full-card Trait Visual Backdrop & Overlay (zero pill clutter) */}
                            {trait && (
                              <>
                                <TraitCardBackdrop trait={trait} variant="slot" />
                                <TraitCardOverlay trait={trait} variant="slot" />
                              </>
                            )}

                            {/* Top 3px Role / Trait / MVP Strip */}
                            <div
                              className="h-[3px] w-full shrink-0 relative z-20"
                              style={{
                                backgroundColor: isMvp
                                  ? '#e2b714'
                                  : traitTheme
                                  ? traitTheme.accent
                                  : roleColor,
                              }}
                              aria-hidden
                            />

                            {/* Card Top Bar: Role + OVR / MVP */}
                            <div className="relative z-20 px-2 pt-1.5 flex items-center justify-between gap-1">
                              <div className="flex items-center gap-1 min-w-0">
                                <RoleEmblem role={p.role} size="xs" showBackground={false} />
                                <span
                                  className="font-mono-vct text-[10px] font-bold uppercase tracking-wider truncate"
                                  style={{ color: isMvp ? '#fde047' : roleColor }}
                                >
                                  {ROLE_NAMES_PT[p.role] || p.role}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {isMvp && (
                                  <span
                                    title="MVP da Campanha"
                                    className="text-[#fde047] font-mono-vct text-[9px] font-bold uppercase flex items-center gap-0.5"
                                  >
                                    <Crown className="w-2.5 h-2.5 text-[#e2b714]" />
                                    MVP
                                  </span>
                                )}
                                <span className="px-1.5 py-[1px] rounded-[2px] bg-[#06090f]/85 border border-white/12 font-mono-vct text-[11px] font-bold text-amber-300 tabular-nums">
                                  {p.rating}
                                </span>
                              </div>
                            </div>

                            {/* Portrait Center with Signature Agent Backdrop */}
                            <div className="relative z-10 flex-1 min-h-0 flex items-end justify-center overflow-hidden">
                              {agentPortrait && (
                                <img
                                  src={agentPortrait}
                                  alt=""
                                  aria-hidden="true"
                                  referrerPolicy="no-referrer"
                                  className="pointer-events-none select-none absolute inset-x-0 top-[-14%] mx-auto h-[155%] w-auto max-w-none object-contain opacity-38"
                                />
                              )}
                              <div
                                className="pointer-events-none absolute inset-0"
                                style={{
                                  background: traitTheme
                                    ? `linear-gradient(180deg, rgba(6,10,17,0.18) 0%, ${traitTheme.accent}18 55%, rgba(6,10,17,0.82) 100%)`
                                    : `linear-gradient(180deg, rgba(6,10,17,0.30) 0%, ${teamColor}22 55%, rgba(6,10,17,0.88) 100%)`,
                                }}
                                aria-hidden
                              />

                              {photoUrl && !imgErrors[photoErrKey] ? (
                                isCutoutPng ? (
                                  <img
                                    src={photoUrl}
                                    alt={p.ign}
                                    loading="lazy"
                                    onError={() => markImgError(photoErrKey)}
                                    className="relative z-10 h-full max-h-[104px] w-auto object-contain object-bottom select-none"
                                  />
                                ) : (
                                  <div
                                    className="relative z-10 my-auto w-[86px] h-[78px] sm:w-[96px] sm:h-[86px] rounded-[2px] overflow-hidden border"
                                    style={{
                                      background: traitTheme
                                        ? traitTheme.photoRadial
                                        : `radial-gradient(circle at 50% 25%, ${teamColor}45 0%, #0d1118 85%)`,
                                      borderColor: isMvp
                                        ? 'rgba(226,183,20,0.6)'
                                        : traitTheme
                                        ? traitTheme.border
                                        : `${teamColor}55`,
                                    }}
                                  >
                                    <img
                                      src={photoUrl}
                                      alt={p.ign}
                                      loading="lazy"
                                      onError={() => markImgError(photoErrKey)}
                                      className="w-full h-full object-cover object-top select-none"
                                    />
                                  </div>
                                )
                              ) : (
                                <div className="relative z-10 my-auto">
                                  <RoleEmblem role={p.role} size="md" />
                                </div>
                              )}
                            </div>

                            {/* Bottom Nameplate */}
                            <div
                              className="relative z-20 px-2 py-1.5 bg-[#070a10]/88 border-t flex items-center justify-between gap-1.5 shrink-0"
                              style={{
                                borderTopColor: isMvp
                                  ? 'rgba(226, 183, 20, 0.45)'
                                  : traitTheme
                                  ? traitTheme.border
                                  : 'rgba(255,255,255,0.08)',
                              }}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1">
                                  <span
                                    className={`font-display text-lg sm:text-xl leading-none uppercase tracking-wide truncate ${
                                      isMvp ? 'text-[#fde047]' : 'text-white'
                                    }`}
                                  >
                                    {p.ign}
                                  </span>
                                  {dbPlayer?.countryCode && (
                                    <CountryFlag code={dbPlayer.countryCode} size="xs" />
                                  )}
                                </div>
                                <span className="text-[10px] font-mono-vct text-slate-300 flex items-center gap-1 truncate mt-0.5">
                                  <TeamLogo teamName={p.team} size="xs" />
                                  <span className="truncate">
                                    {p.team} '{p.year.toString().slice(2)}
                                  </span>
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Footer: MVP Spotlight + Bonuses + Run Summary */}
                    {(camp.mvpDetails || camp.bonuses?.length || camp.runSummary) && (
                      <div className="mt-3.5 pt-3 border-t border-white/[0.08] flex flex-col gap-2.5 pl-1">
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          {camp.mvpDetails && (
                            <div className="inline-flex items-center gap-2.5 px-2.5 py-1.5 rounded-[3px] bg-amber-500/10 border border-amber-500/35 text-xs font-mono-vct flex-wrap">
                              <span className="inline-flex items-center gap-1 text-[#fde047] font-bold uppercase">
                                <Award className="w-3.5 h-3.5 text-amber-400" />
                                MVP {camp.mvpDetails.ign}
                              </span>
                              <span className="text-slate-400">·</span>
                              <span className="text-white font-bold">
                                {camp.mvpDetails.acs} ACS
                              </span>
                              <span className="text-slate-300">
                                {camp.mvpDetails.kdRatio} K/D
                              </span>
                              <span className="text-sky-300">
                                {camp.mvpDetails.clutchesWon}{' '}
                                {camp.mvpDetails.clutchesWon === 1 ? 'clutch' : 'clutches'}
                              </span>
                              {camp.mvpDetails.signatureAgent && (
                                <span className="text-slate-400 hidden sm:inline">
                                  · {camp.mvpDetails.signatureAgent}
                                </span>
                              )}
                            </div>
                          )}

                          {camp.bonuses && camp.bonuses.length > 0 && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono-vct text-[11px] text-slate-400 uppercase font-bold mr-0.5">
                                Bônus:
                              </span>
                              {camp.bonuses.map(b => (
                                <MayhemBonusChip
                                  key={b.id}
                                  id={b.id}
                                  name={b.name}
                                  rarity={b.rarity}
                                  subtitle={b.usageText}
                                  compact
                                />
                              ))}
                            </div>
                          )}
                        </div>

                        {camp.runSummary && (
                          <p className="text-xs text-slate-300 leading-relaxed">
                            {camp.runSummary}
                          </p>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 2: LIVE FRAME PREVIEWS + PROGRESSIVE ACHIEVEMENTS
         ===================================================================== */}
      {activeTab === 'achievements' && (
        <div className="space-y-5">
          {onSelectFrame && (
            <Card id="unlockable-frames-section" padding="md" className="space-y-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <span className="font-mono-vct text-xs font-bold uppercase tracking-widest text-[#e2b714] block">
                    Personalização por Conquista
                  </span>
                  <h3 className="font-display text-3xl leading-none text-white uppercase tracking-wide mt-0.5">
                    Molduras do Card ({unlockedFrameIds.size}/{CARD_FRAMES.length})
                  </h3>
                </div>
                <span className="text-xs font-mono-vct text-slate-300">
                  Aplicada na Lineup e no cartão PNG compartilhável
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {CARD_FRAMES.map(frame => {
                  const isUnlocked = unlockedFrameIds.has(frame.id);
                  const isEquipped = equippedFrameId === frame.id;
                  return (
                    <button
                      key={frame.id}
                      id={`frame-option-${frame.id}`}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => {
                        if (!isUnlocked) return;
                        playSelectSound();
                        onSelectFrame(frame.id);
                      }}
                      className={`group/frame relative text-left p-3.5 rounded-[4px] border bg-[#070b12]/90 transition-all overflow-hidden flex flex-col justify-between gap-2.5 ${
                        isEquipped
                          ? 'bg-[#101622]'
                          : isUnlocked
                          ? 'hover:bg-[#0e1420] cursor-pointer'
                          : 'opacity-55 cursor-not-allowed'
                      }`}
                      style={{
                        borderColor: isEquipped
                          ? frame.accentColor
                          : isUnlocked
                          ? frame.borderColor
                          : 'rgba(255,255,255,0.08)',
                        boxShadow: isEquipped ? frame.glowShadow : 'none',
                      }}
                    >
                      <div
                        className="absolute inset-x-0 top-0 h-[3px]"
                        style={{ background: frame.topStripGradient }}
                        aria-hidden
                      />

                      {/* Live Mini-Chassis Preview */}
                      <div
                        className="w-full rounded-[3px] border p-2 bg-[#06090f] relative overflow-hidden"
                        style={{
                          borderColor: frame.borderColor,
                          boxShadow: frame.glowShadow,
                        }}
                      >
                        <div
                          className="absolute inset-x-0 top-0 h-[2px]"
                          style={{ background: frame.topStripGradient }}
                          aria-hidden
                        />
                        <div className="flex items-center justify-between gap-2 mb-1.5 pt-0.5">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-[1px]"
                              style={{ backgroundColor: frame.accentColor }}
                            />
                            <span className="font-mono-vct text-[10px] font-bold uppercase tracking-wider text-slate-200">
                              SEU ELENCO
                            </span>
                          </div>
                          <span
                            className="font-mono-vct text-[9px] font-bold uppercase"
                            style={{ color: frame.accentColor }}
                          >
                            VCT MAYHEM
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-1">
                          {[0, 1, 2, 3, 4].map(slot => (
                            <div
                              key={slot}
                              className="h-5 rounded-[2px] border bg-[#0c111b]"
                              style={{
                                borderColor: `${frame.accentColor}40`,
                                background: `linear-gradient(180deg, ${frame.accentColor}20 0%, #0b0e16 100%)`,
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-display text-xl leading-none uppercase tracking-wide text-white truncate">
                            {frame.name}
                          </span>
                          {isEquipped ? (
                            <span className="text-[10px] font-mono-vct font-bold uppercase px-2 py-0.5 rounded-[2px] bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 shrink-0">
                              Equipada
                            </span>
                          ) : isUnlocked ? (
                            <span className="text-[10px] font-mono-vct font-bold uppercase px-2 py-0.5 rounded-[2px] bg-white/[0.06] border border-white/15 text-slate-200 group-hover/frame:border-white/35 shrink-0">
                              Equipar
                            </span>
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-300 leading-snug">{frame.description}</p>
                        {!isUnlocked && (
                          <span className="text-[11px] font-mono-vct text-amber-300 block mt-1.5">
                            {frame.unlockHint}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Achievements Grid with Category Tags & Progress Bars */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredAchievements.map(ach => {
              const catMeta = ACHIEVEMENT_CATEGORY_META[ach.category] || {
                label: 'Geral',
                color: '#e2b714',
              };
              const pct = computeAchievementPercent(ach, history);

              return (
                <Card
                  key={ach.id}
                  padding="none"
                  className={`relative overflow-hidden p-4 flex items-start gap-3.5 ${
                    ach.isUnlocked ? 'border-amber-500/45' : 'opacity-75 border-white/10'
                  }`}
                >
                  {ach.isUnlocked && (
                    <div
                      className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#e2b714] via-emerald-400 to-transparent"
                      aria-hidden
                    />
                  )}

                  <div
                    className={`w-11 h-11 rounded-[3px] flex items-center justify-center shrink-0 border ${
                      ach.isUnlocked
                        ? 'bg-amber-500/15 border-amber-500/45'
                        : 'bg-[#080b12] border-white/10'
                    }`}
                  >
                    {getAchievementIcon(ach.icon, ach.isUnlocked)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <h4
                          className={`font-display text-xl leading-none uppercase tracking-wide truncate ${
                            ach.isUnlocked ? 'text-white' : 'text-slate-300'
                          }`}
                        >
                          {ach.title}
                        </h4>
                        <span
                          className="text-[9px] font-mono-vct font-bold uppercase px-1.5 py-[1px] rounded-[2px] border shrink-0"
                          style={{
                            color: catMeta.color,
                            borderColor: `${catMeta.color}45`,
                            backgroundColor: `${catMeta.color}14`,
                          }}
                        >
                          {catMeta.label}
                        </span>
                      </div>

                      {ach.isUnlocked ? (
                        <span className="flex items-center gap-1 text-[10px] font-mono-vct font-bold uppercase text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-[2px] border border-emerald-500/40 shrink-0">
                          <CheckCircle2 className="w-3 h-3" />
                          Feito
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-[10px] font-mono-vct uppercase text-slate-400 bg-[#080b12] px-2 py-0.5 rounded-[2px] border border-white/10 shrink-0">
                          <Lock className="w-3 h-3" />
                          Bloqueada
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 leading-snug mt-1">
                      {ach.description}
                    </p>

                    {/* Progress Bar */}
                    <div className="mt-2.5 space-y-1">
                      <div className="w-full h-1.5 rounded-[1px] bg-[#0c111b] overflow-hidden border border-white/[0.06]">
                        <div
                          className="h-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: ach.isUnlocked ? '#10b981' : catMeta.color,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-vct">
                        <span
                          className={
                            ach.isUnlocked ? 'text-emerald-400 font-semibold' : 'text-slate-400'
                          }
                        >
                          {ach.progressText}
                        </span>
                        {ach.rewardLabel && (
                          <span className="text-amber-300 font-semibold">{ach.rewardLabel}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
