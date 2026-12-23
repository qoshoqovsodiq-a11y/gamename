import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Cog,
  Download,
  Feather,
  Flame,
  Gem,
  Gift,
  Infinity as InfinityIcon,
  KeyRound,
  Play,
  Settings,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { CodeModal } from './components/CodeModal';
import { InstallModal } from './components/InstallModal';
import { LuckyWheelModal } from './components/LuckyWheelModal';
import { OfflineModal } from './components/OfflineModal';
import { OrbCanvas, type OrbCanvasHandle } from './components/OrbCanvas';
import { SettingsModal } from './components/SettingsModal';
import { TitleEmblem } from './components/TitleEmblem';
import { UpgradePanel } from './components/UpgradePanel';
import {
  ACHIEVEMENTS,
  BOOSTERS,
  FACTIONS,
  FREE_SPIN_COOLDOWN_MS,
  GEAR,
  GEMS_EVERY_N_TAPS,
  GENERATORS,
  LEGACY_SAVE_STORAGE_KEYS,
  PETS,
  SAVE_STORAGE_KEY,
  SKINS,
  SPIN_COST_GEMS,
} from './game/data';
import {
  applyPrestige,
  buyGear,
  buyPet,
  checkNewAchievements,
  computeCosmicRayGain,
  computeDemonFuryGain,
  computeEclipseJudgementGain,
  computeGigaBurstGain,
  computeGodStrikeGain,
  computeLightningStormGain,
  computeMeteorStormGain,
  computeNovaGain,
  computeOfflineEarnings,
  computeStarSurgeGain,
  computeTapGain,
  computeVolcanoNovaGain,
  createInitialState,
  formatNumber,
  generateNextQuest,
  getActivePetDefs,
  getAutoLightningTapsPerSec,
  getBoosterBonusDurationSec,
  getBoosterGemCost,
  getBulkGeneratorCost,
  getBulkRelicCost,
  getBulkSpecialUpgradeCost,
  getComboHoldSeconds,
  getComboMultiplier,
  getCooldownMultiplier,
  getDiamondStoreCounts,
  getEffectiveTapPower,
  getEnergyToGemCost,
  getGoldenOrbBonusMult,
  getGoldenOrbGemReward,
  getGoldenOrbIntervalSec,
  getLuckyRewardMultiplier,
  getPotentialPrestigeStars,
  getPowerTierGemReward,
  getPowerTierInfo,
  getQuestProgress,
  getQuestRewardMultiplier,
  getSkinDef,
  getTotalCps,
  hasInfiniteGems,
  hasSaveProgress,
  hydrateState,
  isSkinUnlocked,
  redeemPromoCode,
  selectFaction,
  serializeState,
  toggleEquipPet,
} from './game/engine';
import { soundEngine, triggerHaptic } from './game/audio';
import type {
  BoosterId,
  BuyMode,
  CodeRedeemResult,
  FactionId,
  GameSaveState,
  GameScreenState,
  GearId,
  GeneratorId,
  OfflineEarningsInfo,
  PanelTab,
  PetId,
  RelicId,
  SkinId,
  SpecialUpgradeId,
  WheelReward,
} from './game/types';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { extractEmbeddedSaveFromDom, extractSaveFromHash } from './utils/downloadApp';
import {
  clearAllSaves,
  clearLegacySaves,
  readIndexedDbBackup,
  readLocalSave,
  requestPersistentStorage,
  writeLocalSave,
} from './utils/storage';

interface GoldenOrbState {
  id: number;
  xPct: number;
  yPct: number;
  expiresAt: number;
}

interface BoosterRuntime {
  turboUntil: number;
  turboCdUntil: number;
  barrageUntil: number;
  barrageCdUntil: number;
  novaCdUntil: number;
  goldenRainCdUntil: number;
  timeWarpCdUntil: number;
  gigaBurstCdUntil: number;
  superComboCdUntil: number;
  starSurgeCdUntil: number;
  lightningStormCdUntil: number;
  meteorStormCdUntil: number;
  cosmicRayCdUntil: number;
  godStrikeCdUntil: number;
  demonFuryCdUntil: number;
  angelBlessUntil: number;
  angelBlessCdUntil: number;
  volcanoNovaCdUntil: number;
  eclipseJudgementCdUntil: number;
}

interface ToastMessage {
  id: number;
  title: string;
  subtitle?: string;
}

function loadSavedGame(): {
  state: GameSaveState;
  offline: OfflineEarningsInfo | null;
  hadLocalSave: boolean;
  importedFromHash: boolean;
  pendingImport: GameSaveState | null;
} {
  if (typeof window === 'undefined') {
    return {
      state: createInitialState(),
      offline: null,
      hadLocalSave: false,
      importedFromHash: false,
      pendingImport: null,
    };
  }
  const now = Date.now();
  const raw = readLocalSave(SAVE_STORAGE_KEY);
  const hasLegacy = LEGACY_SAVE_STORAGE_KEYS.some((k) => readLocalSave(k) !== null);
  if (!raw || hasLegacy) {
    // Bump to v2: wipe legacy v1 save cleanly so old saves never linger
    clearLegacySaves(LEGACY_SAVE_STORAGE_KEYS);
  }
  let state = hydrateState(raw, now);
  let hadLocalSave = Boolean(raw);
  let importedFromHash = false;
  let pendingImport: GameSaveState | null = null;

  const hashJson = extractSaveFromHash(window.location.hash);
  const embeddedJson = hashJson ? null : extractEmbeddedSaveFromDom();
  const importJson = hashJson || embeddedJson;
  if (importJson) {
    const candidate = hydrateState(importJson, now);
    if (hashJson) {
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {
        // ignore history errors
      }
    }
    if (hasSaveProgress(candidate)) {
      if (!hasSaveProgress(state)) {
        state = { ...candidate, lastSavedAt: now };
        writeLocalSave(SAVE_STORAGE_KEY, serializeState(state));
        hadLocalSave = true;
        importedFromHash = true;
      } else if (hashJson) {
        pendingImport = { ...candidate, lastSavedAt: now };
      }
    }
  }

  if (!hadLocalSave) {
    return { state, offline: null, hadLocalSave: false, importedFromHash, pendingImport };
  }
  const elapsed = (now - state.lastSavedAt) / 1000;
  const offline = importedFromHash ? null : computeOfflineEarnings(state, elapsed);
  return { state, offline, hadLocalSave: true, importedFromHash, pendingImport };
}

export default function App() {
  const initialLoad = useMemo(() => loadSavedGame(), []);
  const shouldAutostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [screen, setScreen] = useState<GameScreenState>(shouldAutostart ? 'playing' : 'title');
  const [state, setState] = useState<GameSaveState>(initialLoad.state);
  const [offlineModal, setOfflineModal] = useState<OfflineEarningsInfo | null>(
    shouldAutostart ? null : initialLoad.offline
  );
  const [pendingImport, setPendingImport] = useState<GameSaveState | null>(
    initialLoad.pendingImport
  );
  const [activeTab, setActiveTab] = useState<PanelTab>('power');
  const [buyMode, setBuyMode] = useState<BuyMode>(1);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wheelOpen, setWheelOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [comboCount, setComboCount] = useState(0);
  const [comboTimeLeftRatio, setComboTimeLeftRatio] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [boosterRuntime, setBoosterRuntime] = useState<BoosterRuntime>({
    turboUntil: 0,
    turboCdUntil: 0,
    barrageUntil: 0,
    barrageCdUntil: 0,
    novaCdUntil: 0,
    goldenRainCdUntil: 0,
    timeWarpCdUntil: 0,
    gigaBurstCdUntil: 0,
    superComboCdUntil: 0,
    starSurgeCdUntil: 0,
    lightningStormCdUntil: 0,
    meteorStormCdUntil: 0,
    cosmicRayCdUntil: 0,
    godStrikeCdUntil: 0,
    demonFuryCdUntil: 0,
    angelBlessUntil: 0,
    angelBlessCdUntil: 0,
    volcanoNovaCdUntil: 0,
    eclipseJudgementCdUntil: 0,
  });
  const [goldenOrbs, setGoldenOrbs] = useState<GoldenOrbState[]>([]);

  const orbRef = useRef<OrbCanvasHandle | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const comboRef = useRef({ count: 0, expiresAt: 0 });
  const boosterRef = useRef(boosterRuntime);
  boosterRef.current = boosterRuntime;

  const nextGoldenAtRef = useRef(Date.now() + 65000);
  const goldenIdRef = useRef(1);
  const toastTimerRef = useRef<number | null>(null);
  const tapSaveTimerRef = useRef<number | null>(null);
  const lastTapAudioRef = useRef(0);

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();

  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  useEffect(() => {
    soundEngine.setEnabled(state.settings.soundEnabled);
  }, [state.settings.soundEnabled]);

  useEffect(() => {
    requestPersistentStorage();
    if (initialLoad.hadLocalSave) return;
    let cancelled = false;
    void readIndexedDbBackup().then((backupRaw) => {
      if (cancelled || !backupRaw) return;
      const cur = stateRef.current;
      if (hasSaveProgress(cur)) return;
      const now = Date.now();
      const restored = hydrateState(backupRaw, now);
      setState(restored);
      writeLocalSave(SAVE_STORAGE_KEY, serializeState(restored));
      if (!shouldAutostart) {
        const offline = computeOfflineEarnings(restored, (now - restored.lastSavedAt) / 1000);
        if (offline) setOfflineModal(offline);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [initialLoad.hadLocalSave, shouldAutostart]);

  const showToast = useCallback((title: string, subtitle?: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), title, subtitle });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    if (initialLoad.importedFromHash) {
      showToast('Saqlangan darajangiz tiklandi!', 'Barcha buyum va yutuqlaringiz tayyor');
    }
  }, [initialLoad.importedFromHash, showToast]);

  const persistSave = useCallback((next: GameSaveState) => {
    if (typeof window === 'undefined') return;
    const payload = { ...next, lastSavedAt: Date.now() };
    writeLocalSave(SAVE_STORAGE_KEY, serializeState(payload));
  }, []);

  const scheduleTapSave = useCallback(() => {
    if (tapSaveTimerRef.current) return;
    tapSaveTimerRef.current = window.setTimeout(() => {
      tapSaveTimerRef.current = null;
      persistSave(stateRef.current);
    }, 400);
  }, [persistSave]);

  const handleRestoreSave = useCallback(
    (rawJson: string): boolean => {
      try {
        const now = Date.now();
        const restored = hydrateState(rawJson, now);
        setState(restored);
        persistSave(restored);
        setPendingImport(null);
        soundEngine.playGoldenOrb();
        showToast('Darajangiz tiklandi!', 'Barcha buyum va yutuqlaringiz saqlandi');
        return true;
      } catch {
        return false;
      }
    },
    [persistSave, showToast]
  );

  const checkAchievementsOnState = useCallback(
    (s: GameSaveState): GameSaveState => {
      const newly = checkNewAchievements(s);
      if (newly.length === 0) return s;
      const updated: GameSaveState = {
        ...s,
        unlockedAchievements: [...s.unlockedAchievements, ...newly],
      };
      const firstDef = ACHIEVEMENTS.find((a) => a.id === newly[0]);
      if (firstDef) {
        soundEngine.playAchievement();
        showToast(
          `Yutuq ochildi: ${firstDef.name}`,
          `+${firstDef.gemReward} Kristal olish uchun bo'limga kiring`
        );
      }
      return updated;
    },
    [showToast]
  );

  const executeOrbTap = useCallback(
    (clientX: number | null, clientY: number | null, isAuto = false) => {
      const now = Date.now();
      const s = stateRef.current;

      const holdMs = getComboHoldSeconds(s) * 1000;
      if (comboRef.current.expiresAt > now) {
        comboRef.current.count += 1;
      } else {
        comboRef.current.count = isAuto ? Math.max(1, comboRef.current.count) : 1;
      }
      comboRef.current.expiresAt = now + holdMs;

      const turboActive = boosterRef.current.turboUntil > now;
      const angelBlessActive = boosterRef.current.angelBlessUntil > now;
      const result = computeTapGain(
        s,
        comboRef.current.count,
        turboActive,
        Math.random(),
        angelBlessActive
      );

      orbRef.current?.triggerTap(clientX, clientY, result.gain, result.isCrit, result.isSuperCrit);

      if (!isAuto || now - lastTapAudioRef.current > 105) {
        soundEngine.playTap(comboRef.current.count, result.isCrit || result.isSuperCrit);
        lastTapAudioRef.current = now;
      }
      if (!isAuto) {
        triggerHaptic(
          result.isSuperCrit ? [28, 12, 34] : result.isCrit ? [18, 12, 24] : 10,
          s.settings.vibrationEnabled
        );
      }

      setComboCount(comboRef.current.count);
      setComboTimeLeftRatio(1);

      setState((prev) => {
        const nextTapProg = (prev.gemTapProgress ?? 0) + 1;
        const earnedGem = nextTapProg >= GEMS_EVERY_N_TAPS ? 1 : 0;
        const next: GameSaveState = {
          ...prev,
          energy: prev.energy + result.gain,
          runEnergyEarned: prev.runEnergyEarned + result.gain,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + result.gain,
          gems: prev.gems + earnedGem,
          gemTapProgress: earnedGem > 0 ? 0 : nextTapProg,
          stats: {
            ...prev.stats,
            totalTaps: prev.stats.totalTaps + 1,
            totalCrits: prev.stats.totalCrits + (result.isCrit ? 1 : 0),
            bestCombo: Math.max(prev.stats.bestCombo, comboRef.current.count),
          },
          lastSavedAt: now,
        };
        if (earnedGem > 0 && !isAuto) {
          orbRef.current?.triggerBurst('+1 OLMOS', '#38BDF8', 18);
        }
        return checkAchievementsOnState(next);
      });
      scheduleTapSave();
    },
    [checkAchievementsOnState, scheduleTapSave]
  );

  const handleStartGame = useCallback(() => {
    setScreen('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    soundEngine.playUpgrade(false);
    if (initialLoad.offline && !offlineModal) {
      setOfflineModal(initialLoad.offline);
    }
  }, [initialLoad.offline, offlineModal]);

  const spawnGoldenOrb = useCallback((count = 1) => {
    const now = Date.now();
    const additions: GoldenOrbState[] = [];
    for (let i = 0; i < count; i++) {
      additions.push({
        id: goldenIdRef.current++,
        xPct: 16 + Math.random() * 68,
        yPct: 16 + Math.random() * 52,
        expiresAt: now + 11000,
      });
    }
    setGoldenOrbs((prev) => [...prev.slice(-4), ...additions]);
  }, []);

  const triggerBooster = useCallback(
    (id: BoosterId) => {
      const def = BOOSTERS.find((b) => b.id === id);
      if (!def) return;
      const now = Date.now();
      const rt = boosterRef.current;
      const curState = stateRef.current;
      const inf = curState.settings.infiniteMode;
      const infGems = hasInfiniteGems(curState);
      const gemCost = getBoosterGemCost(id, curState);
      const cdMult = getCooldownMultiplier(curState);
      const cdMs = inf ? 0 : Math.round(def.cooldownSec * cdMult * 1000);
      const bonusDurMs = getBoosterBonusDurationSec(curState) * 1000;

      const cdMap: Record<BoosterId, number> = {
        turbo: rt.turboCdUntil,
        barrage: rt.barrageCdUntil,
        nova: rt.novaCdUntil,
        goldenRain: rt.goldenRainCdUntil,
        timeWarp: rt.timeWarpCdUntil,
        gigaBurst: rt.gigaBurstCdUntil,
        superCombo: rt.superComboCdUntil,
        starSurge: rt.starSurgeCdUntil,
        lightningStorm: rt.lightningStormCdUntil,
        meteorStorm: rt.meteorStormCdUntil,
        cosmicRay: rt.cosmicRayCdUntil,
        godStrike: rt.godStrikeCdUntil,
        demonFury: rt.demonFuryCdUntil,
        angelBless: rt.angelBlessCdUntil,
        volcanoNova: rt.volcanoNovaCdUntil,
        eclipseJudgement: rt.eclipseJudgementCdUntil,
      };
      if (!inf && cdMap[id] > now) return;

      if (!infGems && curState.gems < gemCost) {
        soundEngine.playTap(1, false);
        showToast('Olmos yetarli emas!', `${def.name} uchun ${gemCost} olmos kerak`);
        return;
      }

      const deductAndPersist = (
        updater: (prev: GameSaveState) => GameSaveState
      ) => {
        setState((prev) => {
          const curInfGems = hasInfiniteGems(prev);
          const curCost = getBoosterGemCost(id, prev);
          if (!curInfGems && prev.gems < curCost) return prev;
          const afterGems: GameSaveState = {
            ...prev,
            gems: curInfGems ? prev.gems : prev.gems - curCost,
            lastSavedAt: now,
          };
          const checked = checkAchievementsOnState(updater(afterGems));
          persistSave(checked);
          return checked;
        });
      };

      if (id === 'turbo') {
        deductAndPersist((prev) => prev);
        setBoosterRuntime((prev) => ({
          ...prev,
          turboUntil: now + def.durationSec * 1000 + bonusDurMs,
          turboCdUntil: now + cdMs,
        }));
        soundEngine.playBooster();
        triggerHaptic([20, 15, 25], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst('×3 TEZLIK!', '#F5A623', 30);
      } else if (id === 'barrage') {
        deductAndPersist((prev) => prev);
        setBoosterRuntime((prev) => ({
          ...prev,
          barrageUntil: now + def.durationSec * 1000 + bonusDurMs,
          barrageCdUntil: now + cdMs,
        }));
        soundEngine.playBooster();
        triggerHaptic([15, 10, 15], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst('AVTO-ZARBA!', '#10B981', 28);
      } else if (id === 'nova') {
        const burst = computeNovaGain(curState, rt.turboUntil > now);
        setBoosterRuntime((prev) => ({ ...prev, novaCdUntil: now + cdMs }));
        soundEngine.playGoldenOrb();
        triggerHaptic([35, 20, 45], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst(`MEGA +${formatNumber(burst)}!`, '#EF4444', 36);
        deductAndPersist((prev) => ({
          ...prev,
          energy: prev.energy + burst,
          runEnergyEarned: prev.runEnergyEarned + burst,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + burst,
          stats: { ...prev.stats, novasTriggered: prev.stats.novasTriggered + 1 },
        }));
      } else if (id === 'goldenRain') {
        deductAndPersist((prev) => prev);
        setBoosterRuntime((prev) => ({ ...prev, goldenRainCdUntil: now + cdMs }));
        soundEngine.playGoldenOrb();
        spawnGoldenOrb(3);
        orbRef.current?.triggerBurst("OLTIN YOMG'IR!", '#FACC15', 32);
        showToast("Oltin Yomg'ir!", '3 ta oltin bonus sferani tezda bosing');
      } else if (id === 'timeWarp') {
        const cps = Math.max(getTotalCps(curState), getEffectiveTapPower(curState) * 2);
        const gain = Math.round(cps * 60);
        setBoosterRuntime((prev) => ({ ...prev, timeWarpCdUntil: now + cdMs }));
        soundEngine.playUpgrade(true);
        orbRef.current?.triggerBurst(`+60s (+${formatNumber(gain)})`, '#38BDF8', 32);
        deductAndPersist((prev) => ({
          ...prev,
          energy: prev.energy + gain,
          runEnergyEarned: prev.runEnergyEarned + gain,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + gain,
        }));
      } else if (id === 'gigaBurst') {
        const burst = computeGigaBurstGain(curState, rt.turboUntil > now);
        setBoosterRuntime((prev) => ({ ...prev, gigaBurstCdUntil: now + cdMs }));
        soundEngine.playPrestige();
        triggerHaptic([40, 15, 50], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst(`GIGA +${formatNumber(burst)}!`, '#C084FC', 44);
        deductAndPersist((prev) => ({
          ...prev,
          energy: prev.energy + burst,
          runEnergyEarned: prev.runEnergyEarned + burst,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + burst,
          stats: { ...prev.stats, novasTriggered: prev.stats.novasTriggered + 1 },
        }));
      } else if (id === 'superCombo') {
        const holdMs = getComboHoldSeconds(curState) * 1000;
        const nextCombo = (comboRef.current.expiresAt > now ? comboRef.current.count : 0) + 25;
        comboRef.current = { count: nextCombo, expiresAt: now + holdMs };
        setComboCount(nextCombo);
        setComboTimeLeftRatio(1);
        setBoosterRuntime((prev) => ({ ...prev, superComboCdUntil: now + cdMs }));
        soundEngine.playBooster();
        triggerHaptic([24, 10, 28], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst(`KOMBO ${nextCombo}!`, '#FB923C', 32);
        deductAndPersist((prev) => ({
          ...prev,
          stats: { ...prev.stats, bestCombo: Math.max(prev.stats.bestCombo, nextCombo) },
        }));
      } else if (id === 'starSurge') {
        const burst = computeStarSurgeGain(curState, rt.turboUntil > now);
        setBoosterRuntime((prev) => ({ ...prev, starSurgeCdUntil: now + cdMs }));
        soundEngine.playPrestige();
        triggerHaptic([45, 20, 55], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst(`YULDUZ +${formatNumber(burst)}!`, '#67E8F9', 48);
        deductAndPersist((prev) => ({
          ...prev,
          energy: prev.energy + burst,
          runEnergyEarned: prev.runEnergyEarned + burst,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + burst,
          stats: { ...prev.stats, novasTriggered: prev.stats.novasTriggered + 1 },
        }));
      } else if (id === 'lightningStorm') {
        const burst = computeLightningStormGain(curState, rt.turboUntil > now);
        setBoosterRuntime((prev) => ({ ...prev, lightningStormCdUntil: now + cdMs }));
        soundEngine.playPrestige();
        triggerHaptic([50, 18, 60], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst(`CHAQMOQ +${formatNumber(burst)}!`, '#FDE047', 58);
        deductAndPersist((prev) => ({
          ...prev,
          energy: prev.energy + burst,
          runEnergyEarned: prev.runEnergyEarned + burst,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + burst,
          stats: { ...prev.stats, novasTriggered: prev.stats.novasTriggered + 1 },
        }));
      } else if (id === 'meteorStorm') {
        const burst = computeMeteorStormGain(curState, rt.turboUntil > now);
        setBoosterRuntime((prev) => ({ ...prev, meteorStormCdUntil: now + cdMs }));
        spawnGoldenOrb(5);
        soundEngine.playGoldenOrb();
        triggerHaptic([40, 15, 50], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst(`METEOR +${formatNumber(burst)}!`, '#F472B6', 54);
        showToast("Meteor Bo'roni!", '5 ta oltin sfera tushdi — tez bosing!');
        deductAndPersist((prev) => ({
          ...prev,
          energy: prev.energy + burst,
          runEnergyEarned: prev.runEnergyEarned + burst,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + burst,
          stats: { ...prev.stats, novasTriggered: prev.stats.novasTriggered + 1 },
        }));
      } else if (id === 'cosmicRay') {
        const burst = computeCosmicRayGain(curState, rt.turboUntil > now);
        setBoosterRuntime((prev) => ({ ...prev, cosmicRayCdUntil: now + cdMs }));
        soundEngine.playPrestige();
        triggerHaptic([55, 20, 65], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst(`KOINOT +${formatNumber(burst)}!`, '#22D3EE', 68);
        deductAndPersist((prev) => ({
          ...prev,
          energy: prev.energy + burst,
          runEnergyEarned: prev.runEnergyEarned + burst,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + burst,
          stats: { ...prev.stats, novasTriggered: prev.stats.novasTriggered + 1 },
        }));
      } else if (id === 'godStrike') {
        const burst = computeGodStrikeGain(curState, rt.turboUntil > now);
        setBoosterRuntime((prev) => ({ ...prev, godStrikeCdUntil: now + cdMs }));
        soundEngine.playPrestige();
        triggerHaptic([65, 22, 75], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst(`MUTLAQ +${formatNumber(burst)}!`, '#FB7185', 84);
        showToast('Mutlaq Zarba!', `+${formatNumber(burst)} energiya portladi!`);
        deductAndPersist((prev) => ({
          ...prev,
          energy: prev.energy + burst,
          runEnergyEarned: prev.runEnergyEarned + burst,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + burst,
          stats: { ...prev.stats, novasTriggered: prev.stats.novasTriggered + 1 },
        }));
      } else if (id === 'demonFury') {
        const burst = computeDemonFuryGain(curState, rt.turboUntil > now);
        setBoosterRuntime((prev) => ({ ...prev, demonFuryCdUntil: now + cdMs }));
        soundEngine.playPrestige();
        triggerHaptic([65, 22, 80], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst(`DEMON +${formatNumber(burst)}!`, '#EF4444', 86);
        showToast("Qora Demon G'azabi!", `+${formatNumber(burst)} alvon kuch portladi!`);
        deductAndPersist((prev) => ({
          ...prev,
          energy: prev.energy + burst,
          runEnergyEarned: prev.runEnergyEarned + burst,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + burst,
          stats: { ...prev.stats, novasTriggered: prev.stats.novasTriggered + 1 },
        }));
      } else if (id === 'angelBless') {
        deductAndPersist((prev) => prev);
        setBoosterRuntime((prev) => ({
          ...prev,
          angelBlessUntil: now + def.durationSec * 1000 + bonusDurMs,
          angelBlessCdUntil: now + cdMs,
        }));
        soundEngine.playGoldenOrb();
        triggerHaptic([35, 18, 45], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst('ANGEL ×5 NUR!', '#FEF08A', 58);
        showToast('Ilohiy Angel Nuri!', '15 soniya davomida ×5 zarba kuchi!');
      } else if (id === 'volcanoNova') {
        const burst = computeVolcanoNovaGain(curState, rt.turboUntil > now);
        setBoosterRuntime((prev) => ({ ...prev, volcanoNovaCdUntil: now + cdMs }));
        soundEngine.playPrestige();
        triggerHaptic([70, 20, 85], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst(`VULKAN +${formatNumber(burst)}!`, '#EA580C', 92);
        showToast('Vulkan Portlashi!', `+${formatNumber(burst)} energiya ochildi!`);
        deductAndPersist((prev) => ({
          ...prev,
          energy: prev.energy + burst,
          runEnergyEarned: prev.runEnergyEarned + burst,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + burst,
          stats: { ...prev.stats, novasTriggered: prev.stats.novasTriggered + 1 },
        }));
      } else if (id === 'eclipseJudgement') {
        const burst = computeEclipseJudgementGain(curState, rt.turboUntil > now);
        setBoosterRuntime((prev) => ({ ...prev, eclipseJudgementCdUntil: now + cdMs }));
        soundEngine.playPrestige();
        triggerHaptic([80, 22, 95], curState.settings.vibrationEnabled);
        orbRef.current?.triggerBurst(`TUTILISH +${formatNumber(burst)}!`, '#FDE047', 100);
        showToast('Demon + Angel Hukmi!', `+${formatNumber(burst)} mutlaq energiya!`);
        deductAndPersist((prev) => ({
          ...prev,
          energy: prev.energy + burst,
          runEnergyEarned: prev.runEnergyEarned + burst,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + burst,
          stats: { ...prev.stats, novasTriggered: prev.stats.novasTriggered + 1 },
        }));
      }
    },
    [checkAchievementsOnState, persistSave, showToast, spawnGoldenOrb]
  );

  const handleSelectFaction = useCallback(
    (faction: Exclude<FactionId, 'neutral'>) => {
      const def = FACTIONS.find((f) => f.id === faction);
      if (!def) return;
      soundEngine.playPrestige();
      triggerHaptic(faction === 'demon' ? [35, 14, 40] : [25, 12, 30], stateRef.current.settings.vibrationEnabled);
      setState((prev) => {
        const updated = checkAchievementsOnState(selectFaction(prev, faction));
        persistSave(updated);
        return updated;
      });
      orbRef.current?.triggerBurst(`${def.name.toUpperCase()}!`, def.accent, 42);
      if (screen === 'playing') {
        showToast(`${def.name} tanlandi!`, def.bonusDesc);
      }
    },
    [checkAchievementsOnState, persistSave, screen, showToast]
  );

  const handleBuyRelic = useCallback(
    (id: RelicId, count = 1) => {
      setState((prev) => {
        const infGems = hasInfiniteGems(prev);
        const lv = prev.relics?.[id] ?? 0;
        const cost = getBulkRelicCost(id, lv, count, infGems);
        if (!infGems && prev.gems < cost) return prev;
        soundEngine.playUpgrade(true);
        triggerHaptic([18, 12, 22], prev.settings.vibrationEnabled);
        orbRef.current?.triggerBurst(`OLMOS KUCH +${count}!`, '#38BDF8', 24 + Math.min(24, count));
        const next: GameSaveState = {
          ...prev,
          gems: infGems ? prev.gems : prev.gems - cost,
          relics: {
            ...prev.relics,
            [id]: lv + count,
          },
          lastSavedAt: Date.now(),
        };
        const checked = checkAchievementsOnState(next);
        persistSave(checked);
        return checked;
      });
    },
    [checkAchievementsOnState, persistSave]
  );

  const handleBuyPet = useCallback(
    (id: PetId) => {
      setState((prev) => {
        const nextBase = buyPet(prev, id);
        if (nextBase === prev) return prev;
        const pet = PETS.find((p) => p.id === id);
        soundEngine.playGoldenOrb();
        triggerHaptic([24, 14, 30], prev.settings.vibrationEnabled);
        if (pet) {
          orbRef.current?.triggerBurst(`${pet.name.toUpperCase()}!`, pet.accent, 34);
          showToast(`Yangi pet qo‘shildi: ${pet.name}`, 'Sfera atrofida aylanib ×2 kuch beradi!');
        }
        const checked = checkAchievementsOnState({ ...nextBase, lastSavedAt: Date.now() });
        persistSave(checked);
        return checked;
      });
    },
    [checkAchievementsOnState, persistSave, showToast]
  );

  const handleToggleEquipPet = useCallback(
    (id: PetId) => {
      setState((prev) => {
        const next = { ...toggleEquipPet(prev, id), lastSavedAt: Date.now() };
        soundEngine.playTap(6, false);
        persistSave(next);
        return next;
      });
    },
    [persistSave]
  );

  const handleBuyGear = useCallback(
    (id: GearId) => {
      setState((prev) => {
        const nextBase = buyGear(prev, id);
        if (nextBase === prev) return prev;
        const gear = GEAR.find((g) => g.id === id);
        soundEngine.playUpgrade(true);
        triggerHaptic([24, 14, 28], prev.settings.vibrationEnabled);
        if (gear) {
          orbRef.current?.triggerBurst(`${gear.name.toUpperCase()}!`, gear.accent, 34);
          showToast(
            `Yangi jihoz olindi: ${gear.name}`,
            `Kuchaytirgich narxi -${gear.boosterDiscountPct}% chegirma!`
          );
        }
        const checked = checkAchievementsOnState({ ...nextBase, lastSavedAt: Date.now() });
        persistSave(checked);
        return checked;
      });
    },
    [checkAchievementsOnState, persistSave, showToast]
  );

  const handleRedeemCode = useCallback(
    (rawCode: string): CodeRedeemResult => {
      const res = redeemPromoCode(stateRef.current, rawCode, Date.now());
      if (res.ok) {
        setState(res.nextState);
        persistSave(res.nextState);
        if (res.effect === 'vip_gems') {
          soundEngine.playPrestige();
          triggerHaptic([45, 20, 45, 20, 65], res.nextState.settings.vibrationEnabled);
          orbRef.current?.triggerBurst('∞ OLMOS VIP!', '#38BDF8', 64);
          showToast(res.title, res.subtitle);
        } else if (res.effect === 'infinite_mode') {
          soundEngine.playPrestige();
          orbRef.current?.triggerBurst('∞ CHEKSIZ!', '#C084FC', 52);
          showToast(res.title, res.subtitle);
        } else if (res.effect === 'golden_bonus') {
          soundEngine.playGoldenOrb();
          spawnGoldenOrb(5);
          orbRef.current?.triggerBurst("OLTIN SOVG'A!", '#FACC15', 46);
          showToast(res.title, res.subtitle);
        } else if (res.effect === 'stars_bonus') {
          soundEngine.playPrestige();
          orbRef.current?.triggerBurst('+5 YULDUZ!', '#FFE082', 46);
          showToast(res.title, res.subtitle);
        }
      } else {
        soundEngine.playTap(1, false);
      }
      return res;
    },
    [persistSave, showToast, spawnGoldenOrb]
  );

  const handleGoldenOrbTap = useCallback(
    (orbId: number) => {
      const now = Date.now();
      const isTurbo = boosterRef.current.turboUntil > now;
      const bonus = Math.round(
        getEffectiveTapPower(stateRef.current, isTurbo) * getGoldenOrbBonusMult(stateRef.current)
      );
      const gemBonus = getGoldenOrbGemReward(stateRef.current);
      setGoldenOrbs((prev) => prev.filter((o) => o.id !== orbId));
      nextGoldenAtRef.current = now + getGoldenOrbIntervalSec(stateRef.current) * 1000;
      soundEngine.playGoldenOrb();
      triggerHaptic([20, 15, 30], stateRef.current.settings.vibrationEnabled);
      orbRef.current?.triggerBurst(`+${formatNumber(bonus)} · +${gemBonus} OLMOS`, '#FFE082', 32);

      setState((prev) => {
        const next: GameSaveState = {
          ...prev,
          energy: prev.energy + bonus,
          runEnergyEarned: prev.runEnergyEarned + bonus,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + bonus,
          gems: prev.gems + gemBonus,
          stats: { ...prev.stats, goldenOrbsCaught: prev.stats.goldenOrbsCaught + 1 },
          lastSavedAt: now,
        };
        const checked = checkAchievementsOnState(next);
        persistSave(checked);
        return checked;
      });
    },
    [checkAchievementsOnState, persistSave]
  );

  const handleUpgradePower = useCallback(
    (steps = 1) => {
      setState((prev) => {
        const inf = prev.settings.infiniteMode;
        let curEnergy = prev.energy;
        let curTier = prev.powerTier;
        let upgraded = 0;
        let gemBonus = 0;

        for (let i = 0; i < steps; i++) {
          const info = getPowerTierInfo(curTier);
          if (!inf && curEnergy < info.nextCost) break;
          if (!inf) curEnergy -= info.nextCost;
          curTier += 1;
          upgraded += 1;
          gemBonus += getPowerTierGemReward(curTier);
        }

        if (upgraded === 0) return prev;
        const nextInfo = getPowerTierInfo(curTier);
        soundEngine.playUpgrade(true);
        triggerHaptic([22, 18, 32], prev.settings.vibrationEnabled);
        orbRef.current?.triggerEvolution(nextInfo.power, `${nextInfo.name} · +${gemBonus} OLMOS`);

        const newlyUnlockedSkins = [...prev.unlockedSkins];
        SKINS.forEach((sk) => {
          if (
            sk.unlockType === 'powerTier' &&
            curTier >= sk.unlockValue &&
            !newlyUnlockedSkins.includes(sk.id)
          ) {
            newlyUnlockedSkins.push(sk.id);
          }
        });

        const next: GameSaveState = {
          ...prev,
          energy: curEnergy,
          gems: prev.gems + gemBonus,
          powerTier: curTier,
          unlockedSkins: newlyUnlockedSkins,
          lastSavedAt: Date.now(),
        };
        const checked = checkAchievementsOnState(next);
        persistSave(checked);
        return checked;
      });
    },
    [checkAchievementsOnState, persistSave]
  );

  const handleBuyGenerator = useCallback(
    (id: GeneratorId) => {
      setState((prev) => {
        const inf = prev.settings.infiniteMode;
        const owned = prev.generators[id] ?? 0;
        const bulk = getBulkGeneratorCost(id, owned, buyMode, prev.energy, inf);
        if (!inf && prev.energy < bulk.totalCost) return prev;
        soundEngine.playUpgrade(false);
        triggerHaptic(14, prev.settings.vibrationEnabled);
        const next: GameSaveState = {
          ...prev,
          energy: inf ? prev.energy : prev.energy - bulk.totalCost,
          generators: {
            ...prev.generators,
            [id]: owned + bulk.count,
          },
          stats: {
            ...prev.stats,
            totalGeneratorsBought: prev.stats.totalGeneratorsBought + bulk.count,
          },
          lastSavedAt: Date.now(),
        };
        const checked = checkAchievementsOnState(next);
        persistSave(checked);
        return checked;
      });
    },
    [buyMode, checkAchievementsOnState, persistSave]
  );

  const handleBuySpecial = useCallback(
    (id: SpecialUpgradeId, count = 1) => {
      setState((prev) => {
        const inf = prev.settings.infiniteMode;
        const lv = prev.specialUpgrades[id] ?? 0;
        const cost = getBulkSpecialUpgradeCost(id, lv, count, inf);
        if (!inf && prev.energy < cost) return prev;
        soundEngine.playUpgrade(false);
        triggerHaptic(16, prev.settings.vibrationEnabled);
        const next: GameSaveState = {
          ...prev,
          energy: inf ? prev.energy : prev.energy - cost,
          specialUpgrades: {
            ...prev.specialUpgrades,
            [id]: lv + count,
          },
          lastSavedAt: Date.now(),
        };
        persistSave(next);
        return next;
      });
    },
    [persistSave]
  );

  // PUBG-style direct Diamond purchases for Power, Generators, and Special Upgrades
  const handleBuyPowerWithGems = useCallback(() => {
    setState((prev) => {
      const infGems = hasInfiniteGems(prev);
      const info = getPowerTierInfo(prev.powerTier);
      const gemCost = getEnergyToGemCost(info.nextCost, infGems);
      if (!infGems && prev.gems < gemCost) return prev;
      const curTier = prev.powerTier + 1;
      const gemBonus = getPowerTierGemReward(curTier);
      const nextInfo = getPowerTierInfo(curTier);
      soundEngine.playUpgrade(true);
      triggerHaptic([22, 18, 32], prev.settings.vibrationEnabled);
      orbRef.current?.triggerEvolution(nextInfo.power, `${nextInfo.name} (Olmos)`);

      const newlyUnlockedSkins = [...prev.unlockedSkins];
      SKINS.forEach((sk) => {
        if (
          sk.unlockType === 'powerTier' &&
          curTier >= sk.unlockValue &&
          !newlyUnlockedSkins.includes(sk.id)
        ) {
          newlyUnlockedSkins.push(sk.id);
        }
      });

      const next: GameSaveState = {
        ...prev,
        gems: infGems ? prev.gems : prev.gems - gemCost + gemBonus,
        powerTier: curTier,
        unlockedSkins: newlyUnlockedSkins,
        lastSavedAt: Date.now(),
      };
      const checked = checkAchievementsOnState(next);
      persistSave(checked);
      return checked;
    });
  }, [checkAchievementsOnState, persistSave]);

  const handleBuyGeneratorWithGems = useCallback(
    (id: GeneratorId) => {
      setState((prev) => {
        const infGems = hasInfiniteGems(prev);
        const owned = prev.generators[id] ?? 0;
        const count = buyMode === 'max' ? 10 : buyMode;
        const bulk = getBulkGeneratorCost(id, owned, count, Infinity, false);
        const gemCost = getEnergyToGemCost(bulk.totalCost, infGems);
        if (!infGems && prev.gems < gemCost) return prev;
        soundEngine.playUpgrade(true);
        triggerHaptic(16, prev.settings.vibrationEnabled);
        const next: GameSaveState = {
          ...prev,
          gems: infGems ? prev.gems : prev.gems - gemCost,
          generators: {
            ...prev.generators,
            [id]: owned + count,
          },
          stats: {
            ...prev.stats,
            totalGeneratorsBought: prev.stats.totalGeneratorsBought + count,
          },
          lastSavedAt: Date.now(),
        };
        const checked = checkAchievementsOnState(next);
        persistSave(checked);
        return checked;
      });
    },
    [buyMode, checkAchievementsOnState, persistSave]
  );

  const handleBuySpecialWithGems = useCallback(
    (id: SpecialUpgradeId, count = 1) => {
      setState((prev) => {
        const infGems = hasInfiniteGems(prev);
        const lv = prev.specialUpgrades[id] ?? 0;
        const energyCost = getBulkSpecialUpgradeCost(id, lv, count, false);
        const gemCost = getEnergyToGemCost(energyCost, infGems);
        if (!infGems && prev.gems < gemCost) return prev;
        soundEngine.playUpgrade(true);
        triggerHaptic(16, prev.settings.vibrationEnabled);
        const next: GameSaveState = {
          ...prev,
          gems: infGems ? prev.gems : prev.gems - gemCost,
          specialUpgrades: {
            ...prev.specialUpgrades,
            [id]: lv + count,
          },
          lastSavedAt: Date.now(),
        };
        persistSave(next);
        return next;
      });
    },
    [persistSave]
  );

  const handleClaimAchievement = useCallback(
    (id: string) => {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (!def) return;
      setState((prev) => {
        if (!prev.unlockedAchievements.includes(id) || prev.claimedAchievements.includes(id)) {
          return prev;
        }
        soundEngine.playGoldenOrb();
        const next: GameSaveState = {
          ...prev,
          gems: prev.gems + def.gemReward,
          claimedAchievements: [...prev.claimedAchievements, id],
          lastSavedAt: Date.now(),
        };
        persistSave(next);
        return next;
      });
    },
    [persistSave]
  );

  const handleClaimQuest = useCallback(() => {
    setState((prev) => {
      const prog = getQuestProgress(prev);
      if (!prog.complete) return prev;
      const qMult = getQuestRewardMultiplier(prev);
      const bonusEnergy = Math.round(
        getEffectiveTapPower(prev) * prev.activeQuest.energyMultReward * qMult
      );
      const gemReward = Math.max(1, Math.round(prev.activeQuest.gemReward * qMult));
      const nextLevel = prev.activeQuest.level + 1;
      soundEngine.playGoldenOrb();
      orbRef.current?.triggerBurst(`+${gemReward} KRISTAL!`, '#38BDF8', 26);

      const intermediate: GameSaveState = {
        ...prev,
        energy: prev.energy + bonusEnergy,
        runEnergyEarned: prev.runEnergyEarned + bonusEnergy,
        lifetimeEnergyEarned: prev.lifetimeEnergyEarned + bonusEnergy,
        gems: prev.gems + gemReward,
        stats: {
          ...prev.stats,
          questsCompleted: prev.stats.questsCompleted + 1,
        },
        lastSavedAt: Date.now(),
      };
      const next: GameSaveState = {
        ...intermediate,
        activeQuest: generateNextQuest(nextLevel, intermediate),
      };
      const checked = checkAchievementsOnState(next);
      persistSave(checked);
      showToast(`Vazifa bajarildi!`, `+${gemReward} Kristal va +${formatNumber(bonusEnergy)} energiya`);
      return checked;
    });
  }, [checkAchievementsOnState, persistSave, showToast]);

  const handleSpinWin = useCallback(
    (reward: WheelReward, usedFree: boolean) => {
      const now = Date.now();
      soundEngine.playPrestige();
      setState((prev) => {
        const inf = prev.settings.infiniteMode;
        const infGems = hasInfiniteGems(prev);
        let nextEnergy = prev.energy;
        let nextGems = prev.gems;
        let nextStars = prev.prestigeStars;

        if (!usedFree && !infGems) {
          nextGems = Math.max(0, nextGems - SPIN_COST_GEMS);
        }

        const lMult = getLuckyRewardMultiplier(prev);
        if (reward.kind === 'gems') {
          nextGems += Math.max(1, Math.round(reward.amount * lMult));
        } else if (reward.kind === 'energy' || reward.kind === 'giga') {
          const add = Math.round(getEffectiveTapPower(prev) * reward.amount * lMult);
          nextEnergy += add;
          orbRef.current?.triggerBurst(`+${formatNumber(add)}!`, reward.color, 34);
        } else if (reward.kind === 'star') {
          nextStars += reward.amount;
          orbRef.current?.triggerBurst(`+${reward.amount} YULDUZ!`, '#FFE082', 36);
        } else if (reward.kind === 'turbo') {
          setBoosterRuntime((b) => ({
            ...b,
            turboUntil: Math.max(b.turboUntil, now) + reward.amount * 1000,
          }));
          orbRef.current?.triggerBurst('×3 TURBO!', '#10B981', 30);
        }

        const next: GameSaveState = {
          ...prev,
          energy: nextEnergy,
          gems: nextGems,
          prestigeStars: nextStars,
          nextFreeSpinAt: usedFree && !inf ? now + FREE_SPIN_COOLDOWN_MS : prev.nextFreeSpinAt,
          stats: { ...prev.stats, spinsCompleted: prev.stats.spinsCompleted + 1 },
          lastSavedAt: now,
        };
        const checked = checkAchievementsOnState(next);
        persistSave(checked);
        return checked;
      });
    },
    [checkAchievementsOnState, persistSave]
  );

  const handleSelectOrUnlockSkin = useCallback(
    (id: SkinId) => {
      const def = SKINS.find((s) => s.id === id);
      if (!def) return;
      setState((prev) => {
        const already = isSkinUnlocked(prev, def);
        if (already) {
          soundEngine.playTap(5, false);
          const next: GameSaveState = {
            ...prev,
            selectedSkin: id,
            unlockedSkins: prev.unlockedSkins.includes(id)
              ? prev.unlockedSkins
              : [...prev.unlockedSkins, id],
          };
          persistSave(next);
          return next;
        }
        const infGems = hasInfiniteGems(prev);
        if (def.unlockType === 'gems' && (infGems || prev.gems >= def.unlockValue)) {
          soundEngine.playUpgrade(true);
          const next: GameSaveState = {
            ...prev,
            gems: infGems ? prev.gems : prev.gems - def.unlockValue,
            unlockedSkins: [...prev.unlockedSkins, id],
            selectedSkin: id,
          };
          persistSave(next);
          showToast(`Yangi ko'rinish ochildi: ${def.name}`);
          return next;
        }
        return prev;
      });
    },
    [persistSave, showToast]
  );

  const handleToggleInfiniteMode = useCallback(() => {
    setState((prev) => {
      const nextInf = !prev.settings.infiniteMode;
      soundEngine.playUpgrade(nextInf);
      const next: GameSaveState = {
        ...prev,
        settings: { ...prev.settings, infiniteMode: nextInf },
        lastSavedAt: Date.now(),
      };
      persistSave(next);
      showToast(
        nextInf ? 'Cheksiz Rejim (∞) yoqildi!' : 'Oddiy rejim tiklandi',
        nextInf
          ? "Barcha kuchaytirishlar, ko'rinishlar va omad g'ildiragi bepul!"
          : "Energiya to'plash orqali o'ynash davom etmoqda"
      );
      if (nextInf) {
        orbRef.current?.triggerBurst('∞ CHEKSIZ KUCH!', '#C084FC', 44);
      }
      return next;
    });
  }, [persistSave, showToast]);

  const handlePrestige = useCallback(() => {
    setState((prev) => {
      const inf = prev.settings.infiniteMode;
      const gain = inf
        ? Math.max(5, getPotentialPrestigeStars(prev.runEnergyEarned, prev.prestigeStars, prev))
        : getPotentialPrestigeStars(prev.runEnergyEarned, prev.prestigeStars, prev);
      if (gain <= 0) return prev;
      soundEngine.playPrestige();
      triggerHaptic([40, 25, 40, 25, 60], prev.settings.vibrationEnabled);
      const next = applyPrestige(prev, Date.now());
      const checked = checkAchievementsOnState(next);
      if (!checked.unlockedSkins.includes('solar')) {
        checked.unlockedSkins = [...checked.unlockedSkins, 'solar'];
      }
      if (checked.prestigeCount >= 3 && !checked.unlockedSkins.includes('cosmos')) {
        checked.unlockedSkins = [...checked.unlockedSkins, 'cosmos'];
      }
      persistSave(checked);
      orbRef.current?.triggerBurst(`+${gain} YULDUZ!`, '#FFE082', 42);
      showToast("Qayta Tug'ilish bajarildi!", `+${gain} doimiy Yulduz qo'shildi`);
      return checked;
    });
    setComboCount(0);
    comboRef.current = { count: 0, expiresAt: 0 };
  }, [checkAchievementsOnState, persistSave, showToast]);

  const handleClaimOffline = useCallback(() => {
    if (!offlineModal) return;
    const amount = offlineModal.amount;
    setOfflineModal(null);
    soundEngine.playGoldenOrb();
    orbRef.current?.triggerBurst(`+${formatNumber(amount)}`, '#10B981', 28);
    setState((prev) => {
      const next: GameSaveState = {
        ...prev,
        energy: prev.energy + amount,
        runEnergyEarned: prev.runEnergyEarned + amount,
        lifetimeEnergyEarned: prev.lifetimeEnergyEarned + amount,
        lastSavedAt: Date.now(),
      };
      const checked = checkAchievementsOnState(next);
      persistSave(checked);
      return checked;
    });
  }, [offlineModal, checkAchievementsOnState, persistSave]);

  const handleResetAll = useCallback(() => {
    clearAllSaves(SAVE_STORAGE_KEY);
    const fresh = createInitialState(Date.now());
    setState(fresh);
    persistSave(fresh);
    setComboCount(0);
    comboRef.current = { count: 0, expiresAt: 0 };
    setGoldenOrbs([]);
    setBoosterRuntime({
      turboUntil: 0,
      turboCdUntil: 0,
      barrageUntil: 0,
      barrageCdUntil: 0,
      novaCdUntil: 0,
      goldenRainCdUntil: 0,
      timeWarpCdUntil: 0,
      gigaBurstCdUntil: 0,
      superComboCdUntil: 0,
      starSurgeCdUntil: 0,
      lightningStormCdUntil: 0,
      meteorStormCdUntil: 0,
      cosmicRayCdUntil: 0,
      godStrikeCdUntil: 0,
      demonFuryCdUntil: 0,
      angelBlessUntil: 0,
      angelBlessCdUntil: 0,
      volcanoNovaCdUntil: 0,
      eclipseJudgementCdUntil: 0,
    });
    showToast("O'yin noldan boshlandi");
  }, [persistSave, showToast]);

  // 10Hz passive loop
  useEffect(() => {
    if (screen !== 'playing') return;
    let lastTick = Date.now();
    let saveAccum = 0;
    let lightningAccum = 0;

    const id = window.setInterval(() => {
      const now = Date.now();
      const dt = Math.min(1, Math.max(0.01, (now - lastTick) / 1000));
      lastTick = now;
      setNowMs(now);

      const s = stateRef.current;
      const cps = getTotalCps(s);

      if (comboRef.current.count > 0) {
        const remaining = comboRef.current.expiresAt - now;
        if (remaining <= 0) {
          comboRef.current.count = 0;
          setComboCount(0);
          setComboTimeLeftRatio(0);
        } else {
          const holdMs = getComboHoldSeconds(s) * 1000;
          setComboTimeLeftRatio(Math.min(1, remaining / Math.max(1, holdMs)));
        }
      }

      if (boosterRef.current.barrageUntil > now) {
        executeOrbTap(null, null, true);
      }

      const lps = getAutoLightningTapsPerSec(s);
      if (lps > 0) {
        lightningAccum += Math.min(8, lps) * dt;
        if (lightningAccum >= 1) {
          lightningAccum -= 1;
          executeOrbTap(null, null, true);
        }
      }

      setState((prev) => {
        const add = cps * dt;
        const next: GameSaveState = {
          ...prev,
          energy: prev.energy + add,
          runEnergyEarned: prev.runEnergyEarned + add,
          lifetimeEnergyEarned: prev.lifetimeEnergyEarned + add,
          stats: {
            ...prev.stats,
            playTimeSec: prev.stats.playTimeSec + dt,
          },
          lastSavedAt: now,
        };
        return checkAchievementsOnState(next);
      });

      setGoldenOrbs((prev) => {
        const alive = prev.filter((o) => o.expiresAt > now);
        if (alive.length === 0 && now >= nextGoldenAtRef.current) {
          nextGoldenAtRef.current = now + getGoldenOrbIntervalSec(s) * 1000;
          return [
            {
              id: goldenIdRef.current++,
              xPct: 18 + Math.random() * 64,
              yPct: 16 + Math.random() * 50,
              expiresAt: now + 10000,
            },
          ];
        }
        return alive;
      });

      saveAccum += dt;
      if (saveAccum >= 1.5) {
        saveAccum = 0;
        persistSave(stateRef.current);
      }
    }, 100);

    return () => window.clearInterval(id);
  }, [screen, executeOrbTap, checkAchievementsOnState, persistSave]);

  useEffect(() => {
    const saveNow = () => {
      if (tapSaveTimerRef.current) {
        window.clearTimeout(tapSaveTimerRef.current);
        tapSaveTimerRef.current = null;
      }
      persistSave(stateRef.current);
    };
    const onVis = () => {
      if (document.visibilityState === 'hidden') saveNow();
    };
    window.addEventListener('beforeunload', saveNow);
    window.addEventListener('pagehide', saveNow);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      if (tapSaveTimerRef.current) {
        window.clearTimeout(tapSaveTimerRef.current);
        tapSaveTimerRef.current = null;
      }
      window.removeEventListener('beforeunload', saveNow);
      window.removeEventListener('pagehide', saveNow);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [persistSave]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      if (screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (codeOpen) setCodeOpen(false);
        else if (installOpen) setInstallOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else if (wheelOpen) setWheelOpen(false);
        else if (mobileDrawerOpen) setMobileDrawerOpen(false);
        return;
      }

      if (codeOpen || installOpen || settingsOpen || wheelOpen || offlineModal) return;

      if (e.key === 'm' || e.key === 'M') {
        setState((prev) => {
          const next = {
            ...prev,
            settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
          };
          persistSave(next);
          return next;
        });
      } else if (e.key === '1') triggerBooster('turbo');
      else if (e.key === '2') triggerBooster('barrage');
      else if (e.key === '3') triggerBooster('nova');
      else if (e.key === '4') triggerBooster('goldenRain');
      else if (e.key === '5') triggerBooster('timeWarp');
      else if (e.key === '6') triggerBooster('gigaBurst');
      else if (e.key === '7') triggerBooster('superCombo');
      else if (e.key === '8') triggerBooster('starSurge');
      else if (e.key === '9') triggerBooster('lightningStorm');
      else if (e.key === '0') triggerBooster('meteorStorm');
      else if (e.key === '-') triggerBooster('cosmicRay');
      else if (e.key === '=') triggerBooster('godStrike');
      else if (e.key === 'q' || e.key === 'Q') triggerBooster('demonFury');
      else if (e.key === 'w' || e.key === 'W') triggerBooster('angelBless');
      else if (e.key === 'e' || e.key === 'E') triggerBooster('volcanoNova');
      else if (e.key === 'r' || e.key === 'R') triggerBooster('eclipseJudgement');
      else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        executeOrbTap(null, null, false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    codeOpen,
    installOpen,
    settingsOpen,
    wheelOpen,
    offlineModal,
    mobileDrawerOpen,
    handleStartGame,
    triggerBooster,
    executeOrbTap,
    persistSave,
  ]);

  // Derived values
  const inf = state.settings.infiniteMode;
  const activeSkin = getSkinDef(state.selectedSkin, state.powerTier);
  const tierInfo = getPowerTierInfo(state.powerTier);
  const turboActive = boosterRuntime.turboUntil > nowMs;
  const barrageActive = boosterRuntime.barrageUntil > nowMs;
  const angelBlessActive = boosterRuntime.angelBlessUntil > nowMs;
  const effectivePower = getEffectiveTapPower(state, turboActive, angelBlessActive);
  const totalCps = getTotalCps(state);
  const comboMult = getComboMultiplier(comboCount);
  const canUpgradePower = inf || state.energy >= tierInfo.nextCost;
  const progressRatio = inf ? 1 : Math.min(1, state.energy / Math.max(1, tierInfo.nextCost));
  const totalGeneratorsOwned = GENERATORS.reduce(
    (sum, g) => sum + (state.generators[g.id] ?? 0),
    0
  );
  const unclaimedCount = state.unlockedAchievements.filter(
    (id) => !state.claimedAchievements.includes(id)
  ).length;
  const questReady = getQuestProgress(state).complete;
  const freeSpinReadyInSec = Math.max(0, (state.nextFreeSpinAt - nowMs) / 1000);
  const freeSpinAvailable = inf || freeSpinReadyInSec <= 0;
  const activeVisualTheme =
    activeSkin.theme ?? (state.faction !== 'neutral' ? state.faction : undefined);
  const activePets = getActivePetDefs(state);
  const diamondStoreTotal = getDiamondStoreCounts().total;

  if (screen === 'title') {
    const titleTheme = activeVisualTheme ?? 'eclipse';
    const titleSkin =
      state.faction === 'neutral'
        ? SKINS.find((s) => s.id === 'eclipseHybrid') ?? activeSkin
        : activeSkin;

    return (
      <main className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden bg-[#08070a] px-4 py-5 pt-safe pb-safe sm:px-6 sm:py-6">
        {/* Dramatic dual dark-crimson Demon (left) & celestial golden-white Angel (right) backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              titleTheme === 'demon'
                ? 'radial-gradient(circle at 50% 44%, rgba(220,38,38,0.42) 0%, rgba(127,29,29,0.22) 34%, rgba(8,5,7,0.96) 72%)'
                : titleTheme === 'angel'
                  ? 'radial-gradient(circle at 50% 44%, rgba(254,240,138,0.34) 0%, rgba(125,211,252,0.18) 36%, rgba(8,10,16,0.96) 74%)'
                  : 'radial-gradient(circle at 22% 46%, rgba(220,38,38,0.34) 0%, rgba(8,5,8,0) 52%), radial-gradient(circle at 78% 46%, rgba(254,240,138,0.28) 0%, rgba(8,10,16,0) 52%), radial-gradient(circle at 50% 46%, rgba(153,27,27,0.18) 0%, rgba(8,7,10,0.98) 70%)',
          }}
        />
        <div
          aria-hidden="true"
          className="animate-slow-spin pointer-events-none absolute left-1/2 top-[44%] h-[min(86vw,490px)] w-[min(86vw,490px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#EF4444]/25"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[44%] h-[min(70vw,400px)] w-[min(70vw,400px)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#FDE047]/15"
        />

        <div className="relative z-10 flex w-full flex-col items-center pt-0.5 sm:pt-2">
          <TitleEmblem className="w-[min(78vw,328px)] drop-shadow-[0_6px_28px_rgba(220,38,38,0.28)]" />
          <p className="mt-1 whitespace-nowrap text-center text-[11px] font-semibold tracking-[0.12em] text-[#D8DEE9]/90 uppercase">
            {SKINS.length} sfera · {PETS.length} pet · {diamondStoreTotal} olmos buyum
          </p>
        </div>

        {/* Living Demon/Angel Winged Sphere Preview */}
        <div className="relative z-10 flex min-h-0 w-full flex-1 items-center justify-center">
          <div className="h-[min(66vw,340px)] w-[min(92vw,440px)] sm:h-[385px] sm:w-[560px]">
            <OrbCanvas
              skin={titleSkin}
              powerTier={Math.max(5, state.powerTier)}
              effectivePower={effectivePower}
              nextPower={tierInfo.nextPower}
              progressRatio={0.82}
              canUpgradePower={false}
              totalGeneratorsOwned={Math.max(8, totalGeneratorsOwned)}
              turboActive={false}
              barrageActive={false}
              infiniteMode={inf}
              visualTheme={titleTheme}
              isTitleMode={true}
              onOrbTap={() => {}}
            />
          </div>
        </div>

        <div className="relative z-10 flex w-full max-w-[390px] flex-col items-center gap-2.5 pb-1">
          {/* Dark-Red Demon vs Celestial White-Gold Angel vs Hybrid Start Selector */}
          <div className="grid w-full grid-cols-3 gap-2" role="group" aria-label="Boshlang'ich kuchni tanlash">
            {FACTIONS.map((fac) => {
              const selected =
                state.faction === fac.id ||
                (state.faction === 'neutral' && fac.id === 'eclipse');
              const cls =
                fac.id === 'demon'
                  ? 'btn-tactile-demon'
                  : fac.id === 'angel'
                    ? 'btn-tactile-angel'
                    : 'btn-tactile-eclipse';
              return (
                <button
                  key={fac.id}
                  type="button"
                  data-testid={`title-faction-${fac.id}`}
                  onClick={() => handleSelectFaction(fac.id as Exclude<FactionId, 'neutral'>)}
                  className={`flex min-h-[62px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-2 text-center leading-tight ${cls} ${
                    selected ? 'ring-2 ring-white scale-[1.03]' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <span className="flex items-center gap-1 text-[11px] font-extrabold">
                    {fac.id === 'demon' ? (
                      <Flame className="h-3.5 w-3.5 shrink-0" />
                    ) : fac.id === 'angel' ? (
                      <Feather className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{fac.shortName}</span>
                  </span>
                  <span className="text-[9.5px] font-bold opacity-95">
                    {fac.id === 'demon'
                      ? '×1.35 Zarba'
                      : fac.id === 'angel'
                        ? '×1.35 Avto'
                        : '×1.5 Hamma'}
                  </span>
                  <span className="text-[8.5px] font-semibold opacity-80">
                    {fac.id === 'demon'
                      ? '+8% Kritik'
                      : fac.id === 'angel'
                        ? '+2 Olmos'
                        : '+6% Kritik'}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-start="true"
            onClick={handleStartGame}
            className={`btn-sheen flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-7 py-3 font-display text-xl font-extrabold tracking-wide ${
              titleTheme === 'demon'
                ? 'btn-tactile-demon'
                : titleTheme === 'angel'
                  ? 'btn-tactile-angel'
                  : 'btn-tactile-gold'
            }`}
          >
            <Play className="h-5 w-5 fill-current" />
            O'ynash
          </button>

          <button
            type="button"
            data-testid="title-download-btn"
            onClick={() => setInstallOpen(true)}
            className="btn-tactile-slate flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-1.5 text-xs font-bold text-[#E8ECF4]"
          >
            <Download className="h-4 w-4 text-[#F5A623]" />
            Yuklab olish (Telefon / PC / Telegram)
          </button>

          <p className="whitespace-nowrap text-center text-[10.5px] tracking-wide text-[#98A2B3]">
            {GENERATORS.length} Yordamchi · {BOOSTERS.length} Kuchaytirgich · Oflayn
          </p>
        </div>

        <InstallModal
          open={installOpen}
          onClose={() => setInstallOpen(false)}
          state={state}
          isInstallable={isInstallable}
          isInstalled={isInstalled}
          isIOS={isIOS}
          isAndroid={isAndroid}
          onInstallClick={install}
          onRestoreSave={handleRestoreSave}
        />
      </main>
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#0E1014] text-[#F4F5F7]">
      {/* Compact Game Top HUD Bar */}
      <header className="pt-safe z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#293244] bg-gradient-to-b from-[#151a24] to-[#10131a] px-3 shadow-[0_4px_20px_rgba(0,0,0,0.3)] sm:px-5">
        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
          <div className="flex flex-col leading-none">
            <span className="text-[10px] font-medium text-[#7E8799]">Energiya</span>
            <span
              data-testid="energy-display"
              className={`font-display text-xl font-extrabold font-mono-num sm:text-2xl ${
                inf ? 'text-[#C084FC]' : 'text-[#F4F5F7]'
              }`}
            >
              {inf ? '∞' : formatNumber(state.energy)}
            </span>
          </div>

          <div className="h-6 w-px bg-[#222834]" aria-hidden="true" />

          <div className="flex flex-col leading-none">
            <span className="text-[10px] font-medium text-[#7E8799]">Zarba</span>
            <span
              data-testid="power-display"
              className="font-display text-base font-bold text-[#F5A623] font-mono-num sm:text-lg"
            >
              +{formatNumber(effectivePower)}
            </span>
          </div>

          <div className="hidden h-6 w-px bg-[#222834] sm:block" aria-hidden="true" />

          <div className="hidden flex-col leading-none sm:flex">
            <span className="text-[10px] font-medium text-[#7E8799]">Avto/s</span>
            <span
              data-testid="cps-display"
              className="font-display text-base font-bold text-[#10B981] font-mono-num"
            >
              +{formatNumber(totalCps)}
            </span>
          </div>
        </div>

        {/* Right utility actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="mr-1 hidden items-center gap-2.5 text-xs font-semibold font-mono-num md:flex">
            <span
              data-testid="hud-gems"
              className={`flex items-center gap-1 ${state.settings.infiniteGems ? 'text-[#7DD3FC]' : 'text-[#38BDF8]'}`}
              title="Olmoslar (Kristallar)"
            >
              <Gem className="h-3.5 w-3.5" />
              {hasInfiniteGems(state) ? '∞' : formatNumber(state.gems)}
            </span>
            {state.prestigeStars > 0 && (
              <span className="flex items-center gap-1 text-[#F5A623]" title="Yulduzlar">
                <Star className="h-3.5 w-3.5 fill-[#F5A623]" />
                {state.prestigeStars}
              </span>
            )}
          </div>

          {/* Promo / Secret Code button */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="code-modal-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setCodeOpen(true);
            }}
            aria-label="Maxfiy kod kiritish"
            title="Maxfiy Kod"
            className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl ${
              state.settings.infiniteGems
                ? 'btn-tactile-sky'
                : 'btn-tactile-gold'
            }`}
          >
            <KeyRound className="h-4 w-4" />
          </button>

          {/* Show Cheksiz badge only when unlocked via code or Settings */}
          {inf && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="infinite-mode-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                handleToggleInfiniteMode();
              }}
              aria-label="Cheksiz rejimni o'chirish"
              title="Cheksiz Rejim faol"
              className="btn-tactile-violet btn-sheen flex h-10 cursor-pointer items-center justify-center gap-1 rounded-xl px-2.5 text-xs font-extrabold"
            >
              <InfinityIcon className="h-4 w-4 shrink-0" />
              <span className="hidden whitespace-nowrap sm:inline">Cheksiz</span>
            </button>
          )}

          {/* Lucky Wheel button */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="wheel-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setWheelOpen(true);
            }}
            aria-label="Omad g'ildiragi"
            title="Omad G'ildiragi"
            className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl ${
              freeSpinAvailable
                ? 'btn-tactile-gold'
                : 'btn-tactile-hud text-[#CBD5E1]'
            }`}
          >
            <Gift className="h-4 w-4" />
          </button>

          {/* 1-Click Download / Install button (Phone, PC, Laptop & Telegram) */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-download-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setInstallOpen(true);
            }}
            aria-label="O'yinni yuklab olish (Telefon, PC, Telegram)"
            title="Yuklab olish (Telefon / PC / Telegram)"
            className="btn-tactile-emerald flex h-10 min-w-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-extrabold sm:px-3"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span className="hidden whitespace-nowrap sm:inline">Yuklab olish</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setState((prev) => {
                const next = {
                  ...prev,
                  settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
                };
                persistSave(next);
                return next;
              });
            }}
            aria-label={state.settings.soundEnabled ? "Ovozni o'chirish" : 'Ovozni yoqish'}
            className="btn-tactile-hud hidden h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[#D4DBE8] sm:flex"
          >
            {state.settings.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#34D399]" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#7D8698]" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setSettingsOpen(true);
            }}
            aria-label="Sozlamalar va statistika"
            className="btn-tactile-hud flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[#D4DBE8]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Split Body */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <main
          className="relative flex min-h-0 flex-1 flex-col items-center justify-between overflow-hidden px-3 pb-2 pt-2 lg:px-6 lg:pb-5 lg:pt-3"
          style={{
            background: `radial-gradient(circle at 50% 42%, ${activeSkin.palette.bgTint} 0%, rgba(14,16,20,0) 68%)`,
          }}
        >
          {/* Combo & Tier Top Strip inside Arena */}
          <div className="z-10 flex w-full max-w-lg items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#9BA3B4]">
              <span className="font-semibold text-[#F4F5F7]">{tierInfo.name}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-[#10B981] sm:hidden">
                +{formatNumber(totalCps)}/s
              </span>
              <span className="hidden font-mono-num sm:inline">
                {tierInfo.tier + 1}-daraja
              </span>
            </div>

            {comboCount >= 2 ? (
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-xs font-bold text-[#F5A623] font-mono-num">
                  <Flame className="h-3.5 w-3.5" />
                  {comboCount} · ×{comboMult}
                </span>
                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#242A36]">
                  <div
                    className="h-full origin-left bg-[#F5A623]"
                    style={{ transform: `scaleX(${comboTimeLeftRatio})` }}
                  />
                </div>
              </div>
            ) : (
              <span className="text-[11px] text-[#7DD3FC] font-mono-num">
                {hasInfiniteGems(state)
                  ? 'Olmos: ∞'
                  : `Olmos: ${formatNumber(state.gems)} · ${state.gemTapProgress ?? 0}/${GEMS_EVERY_N_TAPS}`}
              </span>
            )}
          </div>

          {/* Interactive Orb Canvas Centerpiece */}
          <div className="relative flex min-h-0 w-full flex-1 items-center justify-center">
            <OrbCanvas
              ref={orbRef}
              skin={activeSkin}
              powerTier={state.powerTier}
              effectivePower={effectivePower}
              nextPower={tierInfo.nextPower}
              progressRatio={progressRatio}
              canUpgradePower={canUpgradePower}
              totalGeneratorsOwned={totalGeneratorsOwned}
              turboActive={turboActive}
              barrageActive={barrageActive}
              infiniteMode={inf}
              vipAura={state.vipUnlocked || state.settings.infiniteGems}
              angelBlessActive={angelBlessActive}
              visualTheme={activeVisualTheme}
              activePets={activePets}
              onOrbTap={(x, y) => executeOrbTap(x, y, false)}
            />

            {/* Floating Golden Bonus Orbs (multiple supported!) */}
            {goldenOrbs.map((orb) => (
              <button
                key={orb.id}
                type="button"
                onClick={() => handleGoldenOrbTap(orb.id)}
                aria-label="Oltin bonus sferani ushlash"
                className="absolute z-20 flex h-13 w-13 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-[#FFF3C4] shadow-[0_0_24px_rgba(245,166,35,0.75)] transition-transform hover:scale-110 active:scale-90"
                style={{
                  left: `${orb.xPct}%`,
                  top: `${orb.yPct}%`,
                  background:
                    'radial-gradient(circle at 32% 28%, #FFFBEB, #F5A623 55%, #B45309)',
                }}
              >
                <Sparkles className="h-5 w-5 text-[#3E2208]" />
              </button>
            ))}
          </div>

          {/* Bottom Thumb Zone: Quick Power Upgrade + 8 Active Boosters */}
          <div className="z-10 flex w-full max-w-xl flex-col gap-2">
            <button
              type="button"
              data-testid="quick-upgrade-btn"
              onClick={() => handleUpgradePower(1)}
              disabled={!canUpgradePower}
              className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-2 text-sm font-extrabold ${
                canUpgradePower
                  ? inf
                    ? 'btn-tactile-violet btn-sheen cursor-pointer'
                    : 'btn-tactile-emerald btn-sheen cursor-pointer'
                  : 'cursor-not-allowed border border-[#252B37] bg-[#161A22] text-[#8B93A5]'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <ArrowUpCircle className="h-4.5 w-4.5 shrink-0" />
                <span>
                  Kuchaytirish: +{formatNumber(tierInfo.power)} → +{formatNumber(tierInfo.nextPower)}
                </span>
              </span>
              <span className="shrink-0 font-mono-num">
                {inf ? '∞' : formatNumber(tierInfo.nextCost)}
              </span>
            </button>

            {/* 8 Active Booster Skills (compact 4x2 grid) */}
            <div className="grid grid-cols-4 gap-1.5">
              {BOOSTERS.filter((b) => !b.ultimate).map((b) => {
                const activeUntil =
                  b.id === 'turbo'
                    ? boosterRuntime.turboUntil
                    : b.id === 'barrage'
                      ? boosterRuntime.barrageUntil
                      : 0;
                const cdUntil =
                  b.id === 'turbo'
                    ? boosterRuntime.turboCdUntil
                    : b.id === 'barrage'
                      ? boosterRuntime.barrageCdUntil
                      : b.id === 'nova'
                        ? boosterRuntime.novaCdUntil
                        : b.id === 'goldenRain'
                          ? boosterRuntime.goldenRainCdUntil
                          : b.id === 'timeWarp'
                            ? boosterRuntime.timeWarpCdUntil
                            : b.id === 'gigaBurst'
                              ? boosterRuntime.gigaBurstCdUntil
                              : b.id === 'superCombo'
                                ? boosterRuntime.superComboCdUntil
                                : boosterRuntime.starSurgeCdUntil;

                const isActive = activeUntil > nowMs;
                const cdLeftSec = inf ? 0 : Math.max(0, (cdUntil - nowMs) / 1000);
                const activeLeftSec = Math.max(0, (activeUntil - nowMs) / 1000);
                const onCd = !isActive && cdLeftSec > 0;
                const infGemsNow = hasInfiniteGems(state);
                const gemCost = getBoosterGemCost(b.id, state);
                const cantAfford = !isActive && !onCd && !infGemsNow && state.gems < gemCost;
                const disabled = onCd || cantAfford;

                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`booster-${b.id}`}
                    onClick={() => triggerBooster(b.id)}
                    disabled={disabled}
                    style={
                      !disabled && !isActive
                        ? {
                            borderBottomColor: `${b.accent}cc`,
                            boxShadow: `inset 0 1px 0 rgba(255,255,255,0.14), 0 2.5px 0 #080a0f, 0 6px 16px ${b.accent}22`,
                          }
                        : undefined
                    }
                    className={`flex min-h-[42px] flex-col items-center justify-center rounded-xl border px-1 py-0.5 text-center transition-all active:scale-[0.95] sm:min-h-[46px] ${
                      isActive
                        ? 'btn-tactile-gold cursor-default'
                        : disabled
                          ? 'btn-tactile-disabled cursor-not-allowed'
                          : 'btn-booster-jewel cursor-pointer border-b-2 text-[#F8FAFC]'
                    }`}
                  >
                    <span className="flex max-w-full items-center gap-1 truncate text-[10px] font-bold leading-tight sm:text-[10.5px]">
                      {!isActive && !disabled && (
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: b.accent }}
                        />
                      )}
                      <span className="truncate">{b.name}</span>
                    </span>
                    <span
                      className={`mt-0.5 flex items-center gap-0.5 text-[9px] font-bold leading-none font-mono-num ${
                        isActive ? 'text-[#241302]' : cantAfford ? 'text-[#7D8597]' : 'text-[#7DD3FC]'
                      }`}
                    >
                      {isActive ? (
                        `${activeLeftSec.toFixed(0)} s`
                      ) : onCd ? (
                        `${cdLeftSec.toFixed(0)} s`
                      ) : infGemsNow ? (
                        'BEPUL'
                      ) : (
                        <>
                          <Gem className="h-2.5 w-2.5 shrink-0" />
                          {gemCost}
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 8 Ultimate Powers (2 clean rows of 4 -> total 16 boosters in 4x4 grid!) */}
            <div className="grid grid-cols-4 gap-1.5">
              {BOOSTERS.filter((b) => b.ultimate).map((b) => {
                const activeUntil = b.id === 'angelBless' ? boosterRuntime.angelBlessUntil : 0;
                const cdUntil =
                  b.id === 'lightningStorm'
                    ? boosterRuntime.lightningStormCdUntil
                    : b.id === 'meteorStorm'
                      ? boosterRuntime.meteorStormCdUntil
                      : b.id === 'cosmicRay'
                        ? boosterRuntime.cosmicRayCdUntil
                        : b.id === 'godStrike'
                          ? boosterRuntime.godStrikeCdUntil
                          : b.id === 'demonFury'
                            ? boosterRuntime.demonFuryCdUntil
                            : b.id === 'angelBless'
                              ? boosterRuntime.angelBlessCdUntil
                              : b.id === 'volcanoNova'
                                ? boosterRuntime.volcanoNovaCdUntil
                                : boosterRuntime.eclipseJudgementCdUntil;
                const isActive = activeUntil > nowMs;
                const cdLeftSec = inf ? 0 : Math.max(0, (cdUntil - nowMs) / 1000);
                const activeLeftSec = Math.max(0, (activeUntil - nowMs) / 1000);
                const onCd = !isActive && cdLeftSec > 0;
                const infGemsNow = hasInfiniteGems(state);
                const gemCost = getBoosterGemCost(b.id, state);
                const cantAfford = !isActive && !onCd && !infGemsNow && state.gems < gemCost;
                const disabled = onCd || cantAfford;
                const jewelClass =
                  b.id === 'lightningStorm'
                    ? 'btn-tactile-gold btn-sheen'
                    : b.id === 'meteorStorm'
                      ? 'btn-tactile-violet btn-sheen'
                      : b.id === 'cosmicRay'
                        ? 'btn-tactile-cyan btn-sheen'
                        : b.id === 'godStrike'
                          ? 'btn-tactile-rose btn-sheen'
                          : b.id === 'demonFury'
                            ? 'btn-tactile-crimson btn-sheen'
                            : b.id === 'angelBless'
                              ? 'btn-tactile-angel btn-sheen'
                              : b.id === 'volcanoNova'
                                ? 'btn-tactile-demon btn-sheen'
                                : 'btn-tactile-eclipse btn-sheen';
                return (
                  <button
                    key={b.id}
                    type="button"
                    data-testid={`booster-${b.id}`}
                    onClick={() => triggerBooster(b.id)}
                    disabled={disabled}
                    className={`flex min-h-[42px] flex-col items-center justify-center rounded-xl px-1 py-0.5 text-center leading-tight sm:min-h-[46px] ${
                      isActive
                        ? 'btn-tactile-angel cursor-default ring-2 ring-white/80'
                        : disabled
                          ? 'btn-tactile-disabled cursor-not-allowed'
                          : `${jewelClass} cursor-pointer`
                    }`}
                  >
                    <span className="max-w-full truncate text-[10px] font-extrabold">
                      {b.name}
                    </span>
                    <span className="mt-0.5 flex items-center gap-0.5 font-mono-num text-[8.5px] font-bold opacity-95">
                      {isActive ? (
                        `${activeLeftSec.toFixed(0)} s`
                      ) : onCd ? (
                        `${cdLeftSec.toFixed(0)} s`
                      ) : infGemsNow ? (
                        'BEPUL'
                      ) : (
                        <>
                          <Gem className="h-2.5 w-2.5 shrink-0" />
                          {gemCost}
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </main>

        {/* Desktop Fixed Right Upgrade Panel */}
        <aside className="hidden w-[410px] shrink-0 border-l border-[#222834] lg:flex xl:w-[450px]">
          <UpgradePanel
            state={state}
            activeTab={activeTab}
            buyMode={buyMode}
            onBuyModeChange={setBuyMode}
            onTabChange={setActiveTab}
            onUpgradePower={handleUpgradePower}
            onBuyPowerWithGems={handleBuyPowerWithGems}
            onBuyGenerator={handleBuyGenerator}
            onBuyGeneratorWithGems={handleBuyGeneratorWithGems}
            onBuySpecial={handleBuySpecial}
            onBuySpecialWithGems={handleBuySpecialWithGems}
            onBuyRelic={handleBuyRelic}
            onBuyPet={handleBuyPet}
            onToggleEquipPet={handleToggleEquipPet}
            onBuyGear={handleBuyGear}
            onOpenCodes={() => setCodeOpen(true)}
            onClaimAchievement={handleClaimAchievement}
            onClaimQuest={handleClaimQuest}
            onSelectOrUnlockSkin={handleSelectOrUnlockSkin}
            onSelectFaction={handleSelectFaction}
            onPrestige={handlePrestige}
            unclaimedCount={unclaimedCount}
            questReady={questReady}
          />
        </aside>
      </div>

      {/* Mobile Bottom Thumb Navigation Bar */}
      <nav
        aria-label="Mobil menyu"
        className="pb-safe z-20 grid h-16 shrink-0 grid-cols-5 border-t border-[#293244] bg-gradient-to-b from-[#151a24] to-[#0d1016] shadow-[0_-6px_24px_rgba(0,0,0,0.4)] lg:hidden"
      >
        {[
          { id: 'orb' as const, label: 'Sfera', icon: Sparkles },
          { id: 'power' as const, label: 'Kuch', icon: Zap },
          { id: 'auto' as const, label: 'Avto', icon: Cog },
          { id: 'relics' as const, label: 'Olmos', icon: Gem },
          { id: 'achievements' as const, label: 'Yutuq', icon: Trophy },
        ].map((item) => {
          const Icon = item.icon;
          const active =
            item.id === 'orb'
              ? !mobileDrawerOpen
              : mobileDrawerOpen && activeTab === item.id;
          const badge = unclaimedCount + (questReady ? 1 : 0);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'orb') {
                  setMobileDrawerOpen(false);
                } else {
                  setActiveTab(item.id);
                  setMobileDrawerOpen(true);
                }
              }}
              className={`relative flex min-h-[48px] cursor-pointer flex-col items-center justify-center gap-1 transition-colors ${
                active ? 'text-[#F5A623]' : 'text-[#848D9F]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-semibold">{item.label}</span>
              {item.id === 'achievements' && badge > 0 && (
                <span className="absolute right-3 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F5A623] px-1 text-[9px] font-bold text-[#0E1014]">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Mobile Slide-Up Upgrade Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-x-0 bottom-16 top-14 z-30 flex flex-col justify-end bg-black/55 lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="animate-drawer-up flex h-[80%] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#2E3646] bg-[#13161D] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[#222834] px-4 py-2.5">
              <div className="h-1 w-10 rounded-full bg-[#363F52]" />
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Bo'limni yopish"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#9BA3B4] hover:bg-[#222834] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <UpgradePanel
                state={state}
                activeTab={activeTab}
                buyMode={buyMode}
                onBuyModeChange={setBuyMode}
                onTabChange={setActiveTab}
                onUpgradePower={handleUpgradePower}
                onBuyPowerWithGems={handleBuyPowerWithGems}
                onBuyGenerator={handleBuyGenerator}
                onBuyGeneratorWithGems={handleBuyGeneratorWithGems}
                onBuySpecial={handleBuySpecial}
                onBuySpecialWithGems={handleBuySpecialWithGems}
                onBuyRelic={handleBuyRelic}
                onBuyPet={handleBuyPet}
                onToggleEquipPet={handleToggleEquipPet}
                onBuyGear={handleBuyGear}
                onOpenCodes={() => setCodeOpen(true)}
                onClaimAchievement={handleClaimAchievement}
                onClaimQuest={handleClaimQuest}
                onSelectOrUnlockSkin={handleSelectOrUnlockSkin}
                onSelectFaction={handleSelectFaction}
                onPrestige={handlePrestige}
                unclaimedCount={unclaimedCount}
                questReady={questReady}
              />
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="animate-sheet-in pointer-events-none fixed left-1/2 top-[94px] z-40 w-[min(92vw,340px)] -translate-x-1/2 rounded-xl border border-[#F5A623]/40 bg-[#181C25] px-4 py-2.5 text-center shadow-2xl lg:left-[calc(50%-205px)] lg:top-[98px] xl:left-[calc(50%-225px)]"
        >
          <p className="text-xs font-bold text-[#F5A623]">{toast.title}</p>
          {toast.subtitle && <p className="mt-0.5 text-[11px] text-[#CBD5E1]">{toast.subtitle}</p>}
        </div>
      )}

      {!isOnline && (
        <div className="fixed bottom-20 left-3 z-40 flex items-center gap-2 rounded-lg bg-[#D97706] px-3 py-1.5 text-xs font-semibold text-white shadow-lg lg:bottom-4">
          <WifiOff className="h-3.5 w-3.5" />
          Oflayn rejim — ma'lumotlar saqlanmoqda
        </div>
      )}

      <CodeModal
        open={codeOpen}
        onClose={() => setCodeOpen(false)}
        infiniteGems={hasInfiniteGems(state)}
        redeemedCodes={state.redeemedCodes}
        onRedeem={handleRedeemCode}
      />

      <LuckyWheelModal
        open={wheelOpen}
        onClose={() => setWheelOpen(false)}
        gems={state.gems}
        infiniteMode={hasInfiniteGems(state)}
        freeSpinReadyInSec={freeSpinReadyInSec}
        onSpinWin={handleSpinWin}
      />

      <InstallModal
        open={installOpen}
        onClose={() => setInstallOpen(false)}
        state={state}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        isAndroid={isAndroid}
        onInstallClick={install}
        onRestoreSave={handleRestoreSave}
      />

      {pendingImport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-confirm-title"
        >
          <div className="animate-sheet-in w-full max-w-sm rounded-2xl border border-[#2C3444] bg-[#161A22] p-5 shadow-2xl">
            <h2 id="import-confirm-title" className="font-display text-lg font-bold text-[#F4F5F7]">
              Saqlangan daraja topildi
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#A8B2C5]">
              Havoladagi saqlangan o‘yinni ({pendingImport.powerTier + 1}-daraja,{' '}
              {formatNumber(pendingImport.gems)} olmos) yuklaysizmi? Hozirgi saqlangan holat
              almashtiriladi.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => handleRestoreSave(serializeState(pendingImport))}
                className="btn-tactile-emerald min-h-[42px] flex-1 cursor-pointer rounded-xl text-xs font-extrabold"
              >
                Tiklash
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="btn-tactile-slate min-h-[42px] flex-1 cursor-pointer rounded-xl text-xs font-bold text-[#F4F5F7]"
              >
                Hozirgisini qoldirish
              </button>
            </div>
          </div>
        </div>
      )}

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        state={state}
        onToggleSound={() =>
          setState((prev) => {
            const next = {
              ...prev,
              settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
            };
            persistSave(next);
            return next;
          })
        }
        onToggleVibration={() =>
          setState((prev) => {
            const next = {
              ...prev,
              settings: { ...prev.settings, vibrationEnabled: !prev.settings.vibrationEnabled },
            };
            persistSave(next);
            return next;
          })
        }
        onToggleInfiniteMode={handleToggleInfiniteMode}
        onOpenInstall={() => setInstallOpen(true)}
        onOpenCodes={() => setCodeOpen(true)}
        onResetAll={handleResetAll}
      />

      <OfflineModal info={offlineModal} onClaim={handleClaimOffline} />
    </div>
  );
}
