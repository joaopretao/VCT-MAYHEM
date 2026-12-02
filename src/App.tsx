import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Analytics } from '@vercel/analytics/react';
import { Navbar, TabId } from './components/Navbar';
import { HomeScreen } from './components/HomeScreen';
import { AppBackground, AppBackdropConfig } from './components/AppBackground';
import { TeamIdentityModal, DEFAULT_TEAM_IDENTITY } from './components/TeamCrest';
import { DraftTutorialModal, hasSeenDraftTutorial } from './components/DraftTutorialModal';
import { AuthProvider } from './contexts/AuthContext';
import { AuthModal } from './components/AuthModal';
import { LegalModal } from './components/LegalModal';
import { SupportModal } from './components/SupportModal';
import {
  LegalDocTab,
  RIOT_JIBBER_JABBER_EN,
} from './legal/legalDocs';

const ValorantDraftBoard = lazy(() =>
  import('./components/ValorantDraftBoard').then(m => ({ default: m.ValorantDraftBoard }))
);
const PlayerModal = lazy(() =>
  import('./components/PlayerModal').then(m => ({ default: m.PlayerModal }))
);
const TournamentSimulation = lazy(() =>
  import('./components/TournamentSimulation').then(m => ({ default: m.TournamentSimulation }))
);
const TriviaMode = lazy(() =>
  import('./components/TriviaMode').then(m => ({ default: m.TriviaMode }))
);
const ValorantGridMode = lazy(() =>
  import('./components/ValorantGridMode').then(m => ({ default: m.ValorantGridMode }))
);
const TrophyRoomModal = lazy(() =>
  import('./components/TrophyRoomModal').then(m => ({ default: m.TrophyRoomModal }))
);
const RulesModal = lazy(() =>
  import('./components/RulesModal').then(m => ({ default: m.RulesModal }))
);
const OpponentBansModal = lazy(() =>
  import('./components/OpponentBansModal').then(m => ({ default: m.OpponentBansModal }))
);
const MayhemBonusModal = lazy(() =>
  import('./components/MayhemBonusModal').then(m => ({ default: m.MayhemBonusModal }))
);
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then(m => ({ default: m.AdminPanel }))
);

const ModeLoadingFallback: React.FC = () => (
  <div className="flex-1 flex flex-col items-center justify-center py-20 gap-3 text-slate-300">
    <div className="w-8 h-8 rounded-[3px] border-2 border-white/15 border-t-[#ff4655] animate-spin" />
    <span className="font-mono-vct text-xs uppercase tracking-widest text-slate-400">
      Carregando módulo...
    </span>
  </div>
);
import {
  Lineup,
  Role,
  Player,
  Team,
  Difficulty,
  CampaignHistory,
  MayhemBonus,
  PlayerRecords,
  UserTeamIdentity,
  SavedTournamentState,
  RunRuleId,
  CardFrameId,
} from './types';
import { rollMayhemBonusChoices } from './data/mayhemBonuses';
import { evaluateAchievements } from './data/achievements';
import { loadEquippedFrame, saveEquippedFrame } from './data/frames';
import { rollOpponentBans, isPlayerBanned } from './utils/bans';
import { playLockSound, playSelectSound, playBonusRevealSound } from './utils/audio';
import { vibrateLight, vibrateBonus } from './utils/haptics';
import {
  drawThreeTeamsForRun,
  isPlayerEligibleForRule,
  isPlayerInLineup,
  isSamePlayer,
  getRunRuleMeta,
} from './utils/runRules';
import {
  buildShareDraftUrl,
  clearUrlSeedParams,
  createSeededRng,
  generateRandomSeed,
  getDailyDraftSeed,
  hasCompletedDailyDraft,
  markDailyDraftCompleted,
  parseRunFromUrl,
} from './utils/seed';
import {
  loadActiveRun,
  saveActiveRun,
  clearActiveRun,
  hasSavedProgress,
} from './utils/activeRun';
import {
  EMPTY_PLAYER_RECORDS,
  loadPlayerRecords,
  savePlayerRecords,
  recordCampaignAndSave,
  clearPlayerRecords,
} from './utils/records';

export default function App() {
  const [urlBoot] = useState(() => parseRunFromUrl());
  const [restoredRun] = useState(() => loadActiveRun());
  const matchesUrlWithSave =
    Boolean(urlBoot) &&
    Boolean(restoredRun) &&
    hasSavedProgress(restoredRun) &&
    restoredRun?.seed === urlBoot?.seed &&
    restoredRun?.runRule === urlBoot?.rule &&
    restoredRun?.difficulty === urlBoot?.difficulty;
  const canResumeRun = urlBoot ? matchesUrlWithSave : hasSavedProgress(restoredRun);
  const bootFromUrl = Boolean(urlBoot) && !matchesUrlWithSave;

  const [currentTab, setCurrentTab] = useState<TabId>(
    bootFromUrl || canResumeRun ? 'draft' : 'home'
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(
    bootFromUrl && urlBoot ? urlBoot.difficulty : restoredRun?.difficulty ?? 'normal'
  );
  const [runRule, setRunRule] = useState<RunRuleId>(
    bootFromUrl && urlBoot ? urlBoot.rule : restoredRun?.runRule ?? 'standard'
  );
  const [runSeed, setRunSeed] = useState<string>(
    bootFromUrl && urlBoot ? urlBoot.seed : restoredRun?.seed ?? generateRandomSeed()
  );
  const [drawStep, setDrawStep] = useState<number>(
    bootFromUrl ? 0 : restoredRun?.drawStep ?? 0
  );
  const [rerollsUsed, setRerollsUsed] = useState<number>(
    bootFromUrl ? 0 : restoredRun?.rerollsUsed ?? 0
  );
  const [isDailyRun, setIsDailyRun] = useState<boolean>(
    bootFromUrl && urlBoot ? urlBoot.isDaily : Boolean(restoredRun?.isDaily)
  );
  const [dailyCompleted, setDailyCompleted] = useState<boolean>(() => hasCompletedDailyDraft());
  const [seedCopied, setSeedCopied] = useState<boolean>(false);
  const [equippedFrameId, setEquippedFrameId] = useState<CardFrameId>('default');
  const [teamIdentity, setTeamIdentity] = useState<UserTeamIdentity>(() => {
    if (restoredRun?.teamIdentity) return restoredRun.teamIdentity;
    try {
      const savedIdentity = localStorage.getItem('vct_mayhem_team_identity');
      if (savedIdentity) {
        const parsed = JSON.parse(savedIdentity);
        if (parsed && typeof parsed.name === 'string') {
          return {
            name: parsed.name,
            emblemId: parsed.emblemId || DEFAULT_TEAM_IDENTITY.emblemId,
            color: parsed.color || DEFAULT_TEAM_IDENTITY.color,
            logoTeamKey: parsed.logoTeamKey || undefined,
          };
        }
      }
      const savedCampaigns = localStorage.getItem('vct_mayhem_campaigns');
      if (savedCampaigns) {
        const campaigns = JSON.parse(savedCampaigns);
        if (Array.isArray(campaigns) && campaigns.length > 0 && campaigns[0]?.teamName) {
          return {
            name: campaigns[0].teamName,
            emblemId: campaigns[0].teamEmblemId || DEFAULT_TEAM_IDENTITY.emblemId,
            color: campaigns[0].teamColor || DEFAULT_TEAM_IDENTITY.color,
            logoTeamKey: campaigns[0].teamLogoKey || undefined,
          };
        }
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_TEAM_IDENTITY;
  });

  useEffect(() => {
    try {
      localStorage.setItem('vct_mayhem_team_identity', JSON.stringify(teamIdentity));
    } catch {
      // ignore storage errors
    }
  }, [teamIdentity]);
  const [showTeamIdentityModal, setShowTeamIdentityModal] = useState<boolean>(false);
  const [showTutorialModal, setShowTutorialModal] = useState<boolean>(false);
  const [pendingBansNotice, setPendingBansNotice] = useState<boolean>(false);
  const [lineup, setLineup] = useState<Lineup>(
    bootFromUrl
      ? { Duelist: null, Controller: null, Initiator: null, Sentinel: null, Flex: null }
      : restoredRun?.lineup ?? {
          Duelist: null,
          Controller: null,
          Initiator: null,
          Sentinel: null,
          Flex: null,
        }
  );

  const [availableTeams, setAvailableTeams] = useState<Team[]>(
    bootFromUrl ? [] : restoredRun?.availableTeams ?? []
  );
  const [rerollsLeft, setRerollsLeft] = useState<number>(
    bootFromUrl ? 3 : restoredRun?.rerollsLeft ?? 3
  );
  const [isTournamentActive, setIsTournamentActive] = useState<boolean>(
    canResumeRun && Boolean(restoredRun?.isTournamentActive)
  );
  const [savedTournamentState, setSavedTournamentState] = useState<SavedTournamentState | null>(
    canResumeRun ? restoredRun?.tournamentState ?? null : null
  );
  const [inspectedPlayer, setInspectedPlayer] = useState<Player | null>(null);
  const [showRulesModal, setShowRulesModal] = useState<boolean>(false);
  const [showSupportModal, setShowSupportModal] = useState<boolean>(false);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.pathname.toLowerCase() === '/admin';
  });

  const handleOpenAdmin = useCallback(() => {
    setIsAdminRoute(true);
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `/admin${window.location.search}`);
    }
  }, []);

  const handleCloseAdmin = useCallback(() => {
    setIsAdminRoute(false);
    if (typeof window !== 'undefined' && window.location.pathname.toLowerCase() === '/admin') {
      window.history.replaceState(null, '', `/${window.location.search}`);
    }
  }, []);
  const [legalModalTab, setLegalModalTab] = useState<LegalDocTab | null>(() => {
    if (typeof window === 'undefined') return null;
    const p = window.location.pathname.toLowerCase();
    if (p === '/termos') return 'terms';
    if (p === '/privacidade') return 'privacy';
    return null;
  });

  const handleOpenLegal = useCallback((tab: LegalDocTab) => {
    setLegalModalTab(tab);
    if (typeof window !== 'undefined') {
      const nextPath = tab === 'terms' ? '/termos' : '/privacidade';
      window.history.replaceState(null, '', `${nextPath}${window.location.search}`);
    }
  }, []);

  const handleCloseLegal = useCallback(() => {
    setLegalModalTab(null);
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      if (p === '/termos' || p === '/privacidade') {
        window.history.replaceState(null, '', `/${window.location.search}`);
      }
    }
  }, []);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [campaignHistory, setCampaignHistory] = useState<CampaignHistory[]>([]);
  const [playerRecords, setPlayerRecords] = useState<PlayerRecords>(EMPTY_PLAYER_RECORDS);

  // Roguelike Mayhem Bonuses (max 2 per run: after pick 2 and pick 4)
  const [selectedBonuses, setSelectedBonuses] = useState<MayhemBonus[]>(
    bootFromUrl ? [] : restoredRun?.selectedBonuses ?? []
  );
  const [pendingBonusChoices, setPendingBonusChoices] = useState<MayhemBonus[] | null>(
    bootFromUrl ? null : restoredRun?.pendingBonusChoices ?? null
  );
  const [bonusPromptStep, setBonusPromptStep] = useState<1 | 2>(
    bootFromUrl ? 1 : restoredRun?.bonusPromptStep ?? 1
  );

  // Opponent Ban System (Normal: 0 bans, Hard: 3 bans, Master: 6 bans)
  const [bannedPlayers, setBannedPlayers] = useState<Player[]>(
    bootFromUrl ? [] : restoredRun?.bannedPlayers ?? []
  );
  const [showBansModal, setShowBansModal] = useState<boolean>(false);
  const [tournamentBackdrop, setTournamentBackdrop] = useState<AppBackdropConfig | null>(null);

  // Load campaign history, player records and unlocked frames from localStorage
  useEffect(() => {
    let loadedCampaigns: CampaignHistory[] = [];
    try {
      const saved = localStorage.getItem('vct_mayhem_campaigns');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          loadedCampaigns = parsed;
          setCampaignHistory(parsed);
        }
      }
    } catch (e) {
      console.error('Failed to load campaigns history', e);
    }
    setPlayerRecords(loadPlayerRecords(loadedCampaigns));
    const ach = evaluateAchievements(loadedCampaigns);
    setEquippedFrameId(loadEquippedFrame(ach));
  }, []);

  // Initialize a new draft run with seed, rule, rerolls and opponent bans
  const initializeDraftRun = useCallback(
    (
      targetDifficulty: Difficulty,
      openBansNotification: boolean = true,
      overrides?: { seed?: string; rule?: RunRuleId; isDaily?: boolean }
    ) => {
      clearActiveRun();
      const targetRule = overrides?.rule ?? runRule;
      const targetSeed = overrides?.seed ?? generateRandomSeed();
      const targetDaily = overrides?.isDaily ?? false;

      if (!overrides?.seed) {
        clearUrlSeedParams();
      }

      const emptyLineup: Lineup = {
        Duelist: null,
        Controller: null,
        Initiator: null,
        Sentinel: null,
        Flex: null,
      };

      setSavedTournamentState(null);
      setLineup(emptyLineup);
      setIsTournamentActive(false);
      setSelectedBonuses([]);
      setPendingBonusChoices(null);
      setBonusPromptStep(1);
      setRunSeed(targetSeed);
      setRunRule(targetRule);
      setIsDailyRun(targetDaily);
      setDrawStep(0);
      setRerollsUsed(0);

      if (targetRule === 'no_reroll') {
        setRerollsLeft(0);
      } else if (targetDifficulty === 'normal') {
        setRerollsLeft(3);
      } else if (targetDifficulty === 'hard') {
        setRerollsLeft(2);
      } else {
        setRerollsLeft(1);
      }

      const bans = rollOpponentBans(targetDifficulty, targetSeed, targetRule);
      setBannedPlayers(bans);
      if (bans.length > 0 && openBansNotification) {
        setShowBansModal(true);
        setPendingBansNotice(false);
      } else if (bans.length > 0) {
        setPendingBansNotice(true);
      } else {
        setPendingBansNotice(false);
      }

      setAvailableTeams(
        drawThreeTeamsForRun({
          rule: targetRule,
          seed: targetSeed,
          step: 0,
          excludeIds: [],
          lineup: emptyLineup,
          bannedPlayers: bans,
        })
      );
    },
    [runRule]
  );

  // Initial draw only if no valid saved run restored availableTeams
  useEffect(() => {
    if (availableTeams.length === 0) {
      if (bootFromUrl && urlBoot) {
        initializeDraftRun(urlBoot.difficulty, true, {
          seed: urlBoot.seed,
          rule: urlBoot.rule,
          isDaily: urlBoot.isDaily,
        });
      } else {
        initializeDraftRun(difficulty, false, { seed: runSeed, rule: runRule, isDaily: isDailyRun });
      }
    }
  }, [availableTeams.length]);

  // Show short 3-step tutorial only on first visit to Draft mode (and when no modal blocks it)
  useEffect(() => {
    if (
      currentTab === 'draft' &&
      !isTournamentActive &&
      !pendingBonusChoices &&
      !showBansModal &&
      !hasSeenDraftTutorial()
    ) {
      setShowTutorialModal(true);
    }
  }, [currentTab, isTournamentActive, pendingBonusChoices, showBansModal]);

  // Auto-save active run to localStorage
  useEffect(() => {
    if (availableTeams.length === 0) return;
    if (savedTournamentState?.isChampionshipWon || savedTournamentState?.isEliminated) {
      clearActiveRun();
      return;
    }
    saveActiveRun({
      version: 1,
      savedAt: Date.now(),
      difficulty,
      runRule,
      seed: runSeed,
      drawStep,
      rerollsUsed,
      isDaily: isDailyRun,
      teamIdentity,
      lineup,
      availableTeams,
      rerollsLeft,
      selectedBonuses,
      pendingBonusChoices,
      bonusPromptStep,
      bannedPlayers,
      isTournamentActive,
      tournamentState: savedTournamentState,
    });
  }, [
    difficulty,
    runRule,
    runSeed,
    drawStep,
    rerollsUsed,
    isDailyRun,
    teamIdentity,
    lineup,
    availableTeams,
    rerollsLeft,
    selectedBonuses,
    pendingBonusChoices,
    bonusPromptStep,
    bannedPlayers,
    isTournamentActive,
    savedTournamentState,
  ]);

  const handleTabChange = (tab: TabId) => {
    setCurrentTab(tab);
    if (tab !== 'draft') {
      setIsTournamentActive(false);
    } else {
      if (
        savedTournamentState &&
        !savedTournamentState.isChampionshipWon &&
        !savedTournamentState.isEliminated
      ) {
        setIsTournamentActive(true);
      } else if (pendingBansNotice && bannedPlayers.length > 0) {
        setShowBansModal(true);
        setPendingBansNotice(false);
      }
    }
  };

  const handleDifficultyChange = (newDifficulty: Difficulty) => {
    setDifficulty(newDifficulty);
    initializeDraftRun(newDifficulty, currentTab === 'draft', { rule: runRule });
  };

  const handleRunRuleChange = (nextRule: RunRuleId) => {
    setRunRule(nextRule);
    initializeDraftRun(difficulty, false, { rule: nextRule });
  };

  const handleStartDailyDraft = () => {
    const dailySeed = getDailyDraftSeed();
    setDifficulty('normal');
    setRunRule('standard');
    setCurrentTab('draft');
    initializeDraftRun('normal', false, {
      seed: dailySeed,
      rule: 'standard',
      isDaily: true,
    });
  };

  const handleCopySeedUrl = () => {
    const url = buildShareDraftUrl(runSeed, runRule, difficulty);
    if (!url) return;
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url);
      }
    } catch {
      // Fallback ignored on restricted permissions
    }
    setSeedCopied(true);
    window.setTimeout(() => setSeedCopied(false), 2400);
  };

  const handleSelectFrame = (frameId: CardFrameId) => {
    setEquippedFrameId(frameId);
    saveEquippedFrame(frameId);
  };

  const handleReroll = () => {
    if (rerollsLeft <= 0 || pendingBonusChoices || runRule === 'no_reroll') return;
    const nextStep = drawStep + 1;
    setDrawStep(nextStep);
    setRerollsLeft(prev => prev - 1);
    setRerollsUsed(prev => prev + 1);
    const currentIds = availableTeams.map(t => t.id);
    setAvailableTeams(
      drawThreeTeamsForRun({
        rule: runRule,
        seed: runSeed,
        step: nextStep,
        excludeIds: currentIds,
        lineup,
        bannedPlayers,
      })
    );
  };

  const commitNewPick = (updatedLineup: Lineup) => {
    const pickedList = Object.values(updatedLineup).filter((p): p is Player => p !== null);
    for (let i = 0; i < pickedList.length; i++) {
      for (let j = i + 1; j < pickedList.length; j++) {
        if (isSamePlayer(pickedList[i], pickedList[j])) {
          setWarningMessage(`${pickedList[i].ign} já foi escalado em sua equipe.`);
          setTimeout(() => setWarningMessage(null), 3000);
          return;
        }
      }
    }

    const prevCount = Object.values(lineup).filter(p => p !== null).length;
    const nextCount = pickedList.length;
    const nextStep = drawStep + 1;

    setDrawStep(nextStep);
    setLineup(updatedLineup);
    playLockSound();
    vibrateLight();
    setWarningMessage(null);
    setAvailableTeams(
      drawThreeTeamsForRun({
        rule: runRule,
        seed: runSeed,
        step: nextStep,
        excludeIds: availableTeams.map(t => t.id),
        lineup: updatedLineup,
        bannedPlayers,
      })
    );

    if (nextCount > prevCount) {
      if (nextCount >= 2 && selectedBonuses.length === 0) {
        const offer = rollMayhemBonusChoices([], 3, {
          rng: createSeededRng(`${runSeed}-bonus-1`),
          rule: runRule,
        });
        if (offer.length > 0) {
          setBonusPromptStep(1);
          setPendingBonusChoices(offer);
          playBonusRevealSound();
          vibrateBonus();
        }
      } else if (nextCount >= 4 && selectedBonuses.length === 1) {
        const offer = rollMayhemBonusChoices(
          selectedBonuses.map(b => b.id),
          3,
          {
            rng: createSeededRng(`${runSeed}-bonus-2`),
            rule: runRule,
          }
        );
        if (offer.length > 0) {
          setBonusPromptStep(2);
          setPendingBonusChoices(offer);
          playBonusRevealSound();
          vibrateBonus();
        }
      }
    }
  };

  const handleSelectMayhemBonus = (bonus: MayhemBonus) => {
    playLockSound();
    vibrateBonus();
    setSelectedBonuses(prev => (prev.some(b => b.id === bonus.id) ? prev : [...prev, bonus]));
    if (bonus.modifiers.extraRerolls) {
      setRerollsLeft(prev => prev + bonus.modifiers.extraRerolls!);
    }
    if (bonus.modifiers.zeroRerolls) {
      setRerollsLeft(0);
    }
    setPendingBonusChoices(null);
  };

  // Assign player to a specific role in the lineup (supports moving/swapping already drafted players)
  const handleAssignRole = (player: Player, targetRole: Role) => {
    if (pendingBonusChoices) return;

    if (!isPlayerEligibleForRule(player, runRule)) {
      setWarningMessage(`${player.ign} não participa desta regra (${getRunRuleMeta(runRule).label}).`);
      setTimeout(() => setWarningMessage(null), 3000);
      return;
    }

    if (isPlayerBanned(player, bannedPlayers)) {
      setWarningMessage(`${player.ign} foi vetado pelo adversário nessa run.`);
      setTimeout(() => setWarningMessage(null), 3000);
      return;
    }

    // Check if this exact player card is already in lineup (moving/swapping slots)
    const existingEntry = Object.entries(lineup).find(([_, p]) => p?.id === player.id);
    const updatedLineup = { ...lineup };

    if (existingEntry) {
      const oldRole = existingEntry[0] as Role;
      if (oldRole === targetRole) return;
      const occupantInTarget = updatedLineup[targetRole];
      updatedLineup[oldRole] = occupantInTarget || null;
      updatedLineup[targetRole] = player;
      setLineup(updatedLineup);
      playSelectSound();
      setWarningMessage(null);
      return;
    }

    // Prevent drafting another team/year version of an already drafted player
    if (isPlayerInLineup(player, lineup)) {
      setWarningMessage(`${player.ign} já foi escalado em sua equipe (outra edição).`);
      setTimeout(() => setWarningMessage(null), 3000);
      return;
    }

    updatedLineup[targetRole] = player;
    commitNewPick(updatedLineup);
  };

  // Smart selection when player chip is clicked from team card
  const handleSelectPlayerFromCard = (player: Player) => {
    if (pendingBonusChoices) return;

    if (!isPlayerEligibleForRule(player, runRule)) {
      setWarningMessage(`${player.ign} não participa desta regra (${getRunRuleMeta(runRule).label}).`);
      setTimeout(() => setWarningMessage(null), 3000);
      return;
    }

    if (isPlayerBanned(player, bannedPlayers)) {
      setWarningMessage(`${player.ign} foi vetado pelo adversário nessa run.`);
      setTimeout(() => setWarningMessage(null), 3000);
      return;
    }

    // Check if player (any team/year edition) is already drafted
    if (isPlayerInLineup(player, lineup)) {
      setWarningMessage(`${player.ign} já foi escalado em sua equipe.`);
      setTimeout(() => setWarningMessage(null), 3000);
      return;
    }

    // 1. Can we place in primary role?
    if (!lineup[player.primaryRole]) {
      handleAssignRole(player, player.primaryRole);
      return;
    }

    // 2. Can we place in secondary roles?
    for (const secRole of player.secondaryRoles) {
      if (!lineup[secRole]) {
        handleAssignRole(player, secRole);
        return;
      }
    }

    // 3. Can we place in Flex?
    if (!lineup.Flex) {
      handleAssignRole(player, 'Flex');
      return;
    }

    // 4. Smart shift: can the current occupant of primaryRole or Flex move to an open secondary role?
    const primaryOccupant = lineup[player.primaryRole];
    if (primaryOccupant) {
      for (const altRole of primaryOccupant.secondaryRoles) {
        if (!lineup[altRole]) {
          const updatedLineup = { ...lineup, [altRole]: primaryOccupant, [player.primaryRole]: player };
          commitNewPick(updatedLineup);
          return;
        }
      }
    }

    const flexOccupant = lineup.Flex;
    if (flexOccupant) {
      const flexCandidates: Role[] = [flexOccupant.primaryRole, ...flexOccupant.secondaryRoles];
      for (const altRole of flexCandidates) {
        if (!lineup[altRole]) {
          const updatedLineup = { ...lineup, [altRole]: flexOccupant, Flex: player };
          commitNewPick(updatedLineup);
          return;
        }
      }
    }

    // If none are free
    setWarningMessage(
      `A função ${player.primaryRole} e a vaga Flex já estão ocupadas. Clique em um jogador no mapa para mudar sua posição ou removê-lo.`
    );
    setTimeout(() => setWarningMessage(null), 3500);
  };

  const handleRemovePlayer = (role: Role) => {
    setLineup(prev => ({ ...prev, [role]: null }));
  };

  const handleClearLineup = () => {
    initializeDraftRun(difficulty, false, { rule: runRule });
  };

  const handleStartTournament = () => {
    if (pendingBonusChoices) return;
    const isComplete = Object.values(lineup).every(p => p !== null);
    if (!isComplete) return;
    setIsTournamentActive(true);
  };

  const handleResetTournament = () => {
    initializeDraftRun(difficulty, true, { rule: runRule });
  };

  const handleSaveCampaign = (record: CampaignHistory) => {
    try {
      const updated = [record, ...campaignHistory];
      setCampaignHistory(updated);
      localStorage.setItem('vct_mayhem_campaigns', JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save campaign', e);
    }
    if (record.isDaily || isDailyRun) {
      markDailyDraftCompleted();
      setDailyCompleted(true);
    }
    setPlayerRecords(prev => recordCampaignAndSave(prev, record));
  };

  const handleClearHistory = () => {
    setCampaignHistory([]);
    try {
      localStorage.removeItem('vct_mayhem_campaigns');
    } catch (e) {
      console.error('Failed to remove campaigns history', e);
    }
    setPlayerRecords(clearPlayerRecords());
  };

  const handleMergeCloudRecords = useCallback(
    (cloudStats: Pick<PlayerRecords, 'titles' | 'bestOverallRating' | 'bestStreak' | 'runsPlayed'>) => {
      setPlayerRecords(prev => {
        const merged: PlayerRecords = {
          ...prev,
          titles: Math.max(prev.titles, cloudStats.titles),
          bestOverallRating: Math.max(prev.bestOverallRating, cloudStats.bestOverallRating),
          bestStreak: Math.max(prev.bestStreak, cloudStats.bestStreak),
          runsPlayed: Math.max(prev.runsPlayed, cloudStats.runsPlayed),
        };
        savePlayerRecords(merged);
        return merged;
      });
    },
    []
  );

  const championshipsCount = Math.max(
    campaignHistory.filter(c => c.wonChampionship).length,
    playerRecords.titles
  );
  const picksCount = Object.values(lineup).filter(Boolean).length;
  const hasOngoingTournament =
    Boolean(savedTournamentState) &&
    !savedTournamentState?.isChampionshipWon &&
    !savedTournamentState?.isEliminated;
  const homeHasActiveRun = hasOngoingTournament || picksCount > 0 || Boolean(pendingBonusChoices);
  const activeRunLabel = hasOngoingTournament
    ? savedTournamentState?.series?.stageTitle?.split(' - ')[0] || 'Torneio'
    : homeHasActiveRun
    ? `Pick ${Math.min(5, picksCount)}/5`
    : null;

  const DRAFT_BACKDROP_MAPS = ['Lotus', 'Corrode', 'Sunset', 'Haven', 'Split', 'Bind', 'Pearl', 'Icebox'];
  const seedHash = (runSeed || 'VCT')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const draftMapName = DRAFT_BACKDROP_MAPS[seedHash % DRAFT_BACKDROP_MAPS.length];

  const resolvedBackdrop: AppBackdropConfig =
    currentTab === 'draft' && isTournamentActive && tournamentBackdrop
      ? { ...tournamentBackdrop, intensity: 'stage' }
      : currentTab === 'draft'
      ? { mapName: draftMapName, leftGlowColor: teamIdentity.color, intensity: 'ambient' }
      : currentTab === 'grid'
      ? { mapName: 'Pearl', intensity: 'ambient' }
      : currentTab === 'trivia'
      ? { mapName: 'Haven', intensity: 'ambient' }
      : currentTab === 'history'
      ? { mapName: 'Abyss', isFinals: true, intensity: 'ambient' }
      : { mapName: 'Ascent', intensity: 'ambient' };

  const activeViewKey =
    currentTab === 'draft' ? (isTournamentActive ? 'tournament' : 'draft') : currentTab;
  const analyticsRoutes: Record<string, string> = {
    home: '/',
    draft: '/mayhem',
    tournament: '/mayhem/torneio',
    grid: '/grid',
    trivia: '/trivia',
    history: '/trofeus',
  };
  const analyticsRoute = analyticsRoutes[activeViewKey] || '/';
  const prevViewKeyRef = useRef<string>(activeViewKey);
  const [slashTick, setSlashTick] = useState(0);

  useEffect(() => {
    if (prevViewKeyRef.current !== activeViewKey) {
      prevViewKeyRef.current = activeViewKey;
      setSlashTick(t => t + 1);
    }
  }, [activeViewKey]);

  return (
    <AuthProvider
      records={playerRecords}
      teamIdentity={teamIdentity}
      onMergeCloudRecords={handleMergeCloudRecords}
      onRestoreCloudTeamIdentity={setTeamIdentity}
    >
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-hidden bg-transparent text-slate-100 flex flex-col selection:bg-[#ff4655] selection:text-white relative isolate">
      {/* Crisp Full-HD Map Background synced with active mode & tournament map */}
      <AppBackground backdrop={resolvedBackdrop} />

      {/* Top Navbar */}
      <Navbar
        currentTab={currentTab}
        onTabChange={tab => {
          if (isAdminRoute) handleCloseAdmin();
          handleTabChange(tab);
        }}
        onOpenHelp={() => setShowRulesModal(true)}
        trophiesCount={championshipsCount}
        teamIdentity={teamIdentity}
      />

      {/* Non-blocking VCT Broadcast Slash Sweep on Tab/Phase Switch */}
      {slashTick > 0 && (
        <div
          key={`slash-${slashTick}`}
          aria-hidden
          className="pointer-events-none fixed inset-x-0 top-[56px] z-40 h-[3px] overflow-hidden"
        >
          <div className="vct-broadcast-slash h-full w-2/3 bg-gradient-to-r from-transparent via-[#ff4655] to-[#e2b714]" />
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-2.5 py-2.5 md:px-4 md:py-4 flex flex-col relative z-10">
        {isAdminRoute ? (
          <Suspense fallback={<ModeLoadingFallback />}>
            <AdminPanel onBackHome={handleCloseAdmin} />
          </Suspense>
        ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeViewKey}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="flex-1 flex flex-col"
          >
            {currentTab === 'home' && (
              <HomeScreen
                difficulty={difficulty}
                onDifficultyChange={handleDifficultyChange}
                runRule={runRule}
                onRunRuleChange={handleRunRuleChange}
                onSelectMode={handleTabChange}
                onOpenHelp={() => setShowRulesModal(true)}
                trophiesCount={championshipsCount}
                totalCampaigns={campaignHistory.length}
                records={playerRecords}
                hasActiveRun={homeHasActiveRun}
                activeRunLabel={activeRunLabel}
              />
            )}

            {currentTab === 'draft' && (
              <Suspense fallback={<ModeLoadingFallback />}>
                {!isTournamentActive ? (
                  <ValorantDraftBoard
                    availableTeams={availableTeams}
                    lineup={lineup}
                    rerollsLeft={rerollsLeft}
                    selectedBonuses={selectedBonuses}
                    teamIdentity={teamIdentity}
                    frameId={equippedFrameId}
                    runRule={runRule}
                    seed={runSeed}
                    isDaily={isDailyRun}
                    onCopySeedUrl={handleCopySeedUrl}
                    seedCopied={seedCopied}
                    onEditTeamIdentity={() => setShowTeamIdentityModal(true)}
                    bannedPlayers={bannedPlayers}
                    onOpenBansModal={() => setShowBansModal(true)}
                    onReroll={handleReroll}
                    onSelectPlayer={handleSelectPlayerFromCard}
                    onInspectPlayer={setInspectedPlayer}
                    onRemovePlayer={handleRemovePlayer}
                    onClearLineup={handleClearLineup}
                    onStartTournament={handleStartTournament}
                    warningMessage={warningMessage}
                  />
                ) : (
                  <TournamentSimulation
                    lineup={lineup}
                    difficulty={difficulty}
                    runRule={runRule}
                    seed={runSeed}
                    rerollsUsed={rerollsUsed}
                    isDaily={isDailyRun}
                    frameId={equippedFrameId}
                    seedCopied={seedCopied}
                    onCopySeedUrl={handleCopySeedUrl}
                    selectedBonuses={selectedBonuses}
                    bannedPlayers={bannedPlayers}
                    teamIdentity={teamIdentity}
                    initialSavedState={savedTournamentState}
                    onTournamentStateChange={setSavedTournamentState}
                    onUpdateLineup={setLineup}
                    onAddShopBonus={bonus =>
                      setSelectedBonuses(prev =>
                        prev.some(b => b.id === bonus.id) ? prev : [...prev, bonus]
                      )
                    }
                    onBackdropChange={setTournamentBackdrop}
                    onResetTournament={handleResetTournament}
                    onSaveCampaign={handleSaveCampaign}
                  />
                )}
              </Suspense>
            )}

            {currentTab === 'grid' && (
              <Suspense fallback={<ModeLoadingFallback />}>
                <ValorantGridMode />
              </Suspense>
            )}

            {currentTab === 'trivia' && (
              <Suspense fallback={<ModeLoadingFallback />}>
                <TriviaMode />
              </Suspense>
            )}

            {currentTab === 'history' && (
              <Suspense fallback={<ModeLoadingFallback />}>
                <TrophyRoomModal
                  history={campaignHistory}
                  records={playerRecords}
                  equippedFrameId={equippedFrameId}
                  onSelectFrame={handleSelectFrame}
                  onClearHistory={handleClearHistory}
                  onReplaySeed={({ seed, difficulty: targetDiff, rule }) => {
                    setDifficulty(targetDiff);
                    initializeDraftRun(targetDiff, true, { seed, rule, isDaily: false });
                    setCurrentTab('draft');
                  }}
                  onClose={() => setCurrentTab('draft')}
                />
              </Suspense>
            )}
          </motion.div>
        </AnimatePresence>
        )}
      </main>

      <footer className="relative z-10 w-full px-4 py-3 border-t border-white/[0.06] bg-[#0b0e14]/70 text-center space-y-1.5">
        <p className="max-w-4xl mx-auto font-mono-vct text-[10px] sm:text-[11px] leading-relaxed text-slate-400">
          {RIOT_JIBBER_JABBER_EN}
        </p>
        <div className="flex items-center justify-center gap-3 flex-wrap text-[11px] font-mono-vct text-slate-300 pt-0.5">
          <button
            type="button"
            onClick={() => {
              playSelectSound();
              handleOpenLegal('terms');
            }}
            className="underline decoration-white/30 hover:text-white hover:decoration-[#ff4655] transition-colors cursor-pointer"
          >
            Termos de Uso
          </button>
          <span className="text-slate-600" aria-hidden>
            ·
          </span>
          <button
            type="button"
            onClick={() => {
              playSelectSound();
              handleOpenLegal('privacy');
            }}
            className="underline decoration-white/30 hover:text-white hover:decoration-[#ff4655] transition-colors cursor-pointer"
          >
            Política de Privacidade (LGPD)
          </button>
          <span className="text-slate-600" aria-hidden>
            ·
          </span>
          <button
            type="button"
            onClick={() => {
              playSelectSound();
              setShowSupportModal(true);
            }}
            className="underline decoration-[#ff4655]/60 text-slate-200 hover:text-[#ff4655] transition-colors cursor-pointer"
          >
            Suporte &amp; Bugs
          </button>
        </div>
      </footer>

      {/* Lazy-Loaded Modals */}
      <Suspense fallback={null}>
        {/* Roguelike Mayhem Bonus Selection Modal (Pick 2 & Pick 4) */}
        {pendingBonusChoices && currentTab === 'draft' && !isTournamentActive && (
          <MayhemBonusModal
            choices={pendingBonusChoices}
            stepNumber={bonusPromptStep}
            lineup={lineup}
            selectedBonuses={selectedBonuses}
            difficulty={difficulty}
            onSelect={handleSelectMayhemBonus}
          />
        )}

        {/* Team Identity Editor Modal */}
        {showTeamIdentityModal && (
          <TeamIdentityModal
            identity={teamIdentity}
            onSave={setTeamIdentity}
            onClose={() => setShowTeamIdentityModal(false)}
          />
        )}

        {/* First-Run 3-Step Tutorial Modal */}
        {showTutorialModal && (
          <DraftTutorialModal onClose={() => setShowTutorialModal(false)} />
        )}

        {/* Opponent Bans Modal */}
        {showBansModal && (
          <OpponentBansModal
            bannedPlayers={bannedPlayers}
            difficulty={difficulty}
            onClose={() => setShowBansModal(false)}
          />
        )}

        {/* Player Stats Inspector Modal */}
        {inspectedPlayer && (
          <PlayerModal
            player={inspectedPlayer}
            lineup={lineup}
            onClose={() => setInspectedPlayer(null)}
            onAssignToRole={handleAssignRole}
          />
        )}

        {/* Contextual Rules Guide Modal */}
        {showRulesModal && (
          <RulesModal
            initialTab={
              currentTab === 'grid' ? 'grid' : currentTab === 'trivia' ? 'trivia' : 'draft'
            }
            onClose={() => setShowRulesModal(false)}
            onReplayTutorial={() => {
              setCurrentTab('draft');
              setShowTutorialModal(true);
            }}
          />
        )}
      </Suspense>
      <AuthModal
        records={playerRecords}
        teamIdentity={teamIdentity}
        onEditTeamIdentity={() => setShowTeamIdentityModal(true)}
        onOpenLegal={handleOpenLegal}
        onOpenAdmin={handleOpenAdmin}
      />
      <LegalModal
        activeTab={legalModalTab}
        onSelectTab={handleOpenLegal}
        onClose={handleCloseLegal}
      />
      <SupportModal
        isOpen={showSupportModal}
        pageContext={isAdminRoute ? 'admin' : activeViewKey}
        onClose={() => setShowSupportModal(false)}
      />
      <Analytics
        mode={import.meta.env.PROD ? 'production' : 'development'}
        route={analyticsRoute}
        path={analyticsRoute}
      />
    </div>
    </MotionConfig>
    </AuthProvider>
  );
}
