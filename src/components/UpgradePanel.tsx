import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  Cog,
  Feather,
  Flame,
  Gem,
  Infinity as InfinityIcon,
  KeyRound,
  Lock,
  Palette,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  FACTIONS,
  GEAR,
  GENERATORS,
  MAX_EQUIPPED_PETS,
  PETS,
  PRESTIGE_MIN_ENERGY,
  RELICS,
  SKINS,
  SPECIAL_UPGRADES,
} from '../game/data';
import {
  formatNumber,
  getBulkGeneratorCost,
  getBulkRelicCost,
  getBulkSpecialUpgradeCost,
  getDiamondStoreCounts,
  getEnergyToGemCost,
  getGearBonuses,
  getPotentialPrestigeStars,
  getPowerTierInfo,
  getPrestigeMultiplier,
  getQuestProgress,
  hasInfiniteGems,
  isSkinUnlocked,
} from '../game/engine';
import type {
  BuyMode,
  DiamondFilter,
  FactionId,
  GameSaveState,
  GearId,
  GearSlot,
  GeneratorId,
  PanelTab,
  PetId,
  PetRarity,
  RelicId,
  SkinId,
  SpecialUpgradeId,
} from '../game/types';

interface UpgradePanelProps {
  state: GameSaveState;
  activeTab: PanelTab;
  buyMode: BuyMode;
  onBuyModeChange: (mode: BuyMode) => void;
  onTabChange: (tab: PanelTab) => void;
  onUpgradePower: (steps?: number) => void;
  onBuyPowerWithGems: () => void;
  onBuyGenerator: (id: GeneratorId) => void;
  onBuyGeneratorWithGems: (id: GeneratorId) => void;
  onBuySpecial: (id: SpecialUpgradeId, count?: number) => void;
  onBuySpecialWithGems: (id: SpecialUpgradeId, count?: number) => void;
  onBuyRelic: (id: RelicId, count?: number) => void;
  onBuyPet: (id: PetId) => void;
  onToggleEquipPet: (id: PetId) => void;
  onBuyGear: (id: GearId) => void;
  onOpenCodes: () => void;
  onClaimAchievement: (id: string) => void;
  onClaimQuest: () => void;
  onSelectOrUnlockSkin: (id: SkinId) => void;
  onSelectFaction: (faction: Exclude<FactionId, 'neutral'>) => void;
  onPrestige: () => void;
  unclaimedCount: number;
  questReady: boolean;
}

const RARITY_STYLES: Record<PetRarity, { label: string; color: string; bg: string }> = {
  oddiy: { label: 'Oddiy', color: '#CBD5E1', bg: 'rgba(148,163,184,0.16)' },
  noyob: { label: 'Noyob', color: '#38BDF8', bg: 'rgba(56,189,248,0.16)' },
  epik: { label: 'Epik', color: '#C084FC', bg: 'rgba(192,132,252,0.18)' },
  afsonaviy: { label: 'Afsonaviy', color: '#FBBF24', bg: 'rgba(251,191,36,0.18)' },
  ilohiy: { label: 'Ilohiy', color: '#FB7185', bg: 'rgba(244,63,94,0.2)' },
};

const GEAR_SLOT_LABELS: Record<GearSlot, string> = {
  qurol: 'Qurol',
  zirh: 'Zirh',
  dubulga: 'Dubulga',
  uzuk: 'Uzuk',
  qalqon: 'Qalqon',
};

const TABS: { id: PanelTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'power', label: 'Kuch', icon: Zap },
  { id: 'auto', label: 'Avto', icon: Cog },
  { id: 'relics', label: 'Olmos', icon: Gem },
  { id: 'achievements', label: 'Yutuq', icon: Trophy },
  { id: 'skins', label: 'Rang', icon: Palette },
];

const BUY_MODES: { id: BuyMode; label: string }[] = [
  { id: 1, label: '×1' },
  { id: 10, label: '×10' },
  { id: 100, label: '×100' },
  { id: 'max', label: 'MAKS' },
];

export const UpgradePanel: React.FC<UpgradePanelProps> = ({
  state,
  activeTab,
  buyMode,
  onBuyModeChange,
  onTabChange,
  onUpgradePower,
  onBuyPowerWithGems,
  onBuyGenerator,
  onBuyGeneratorWithGems,
  onBuySpecial,
  onBuySpecialWithGems,
  onBuyRelic,
  onBuyPet,
  onToggleEquipPet,
  onBuyGear,
  onOpenCodes,
  onClaimAchievement,
  onClaimQuest,
  onSelectOrUnlockSkin,
  onSelectFaction,
  onPrestige,
  unclaimedCount,
  questReady,
}) => {
  const [specialBulk, setSpecialBulk] = useState<1 | 10 | 100>(1);
  const [relicBulk, setRelicBulk] = useState<1 | 10 | 100>(1);
  const [diamondFilter, setDiamondFilter] = useState<DiamondFilter>('all');
  const [visiblePets, setVisiblePets] = useState(30);
  const [visibleRelics, setVisibleRelics] = useState(30);
  const [visibleSkins, setVisibleSkins] = useState(30);
  const [visibleGear, setVisibleGear] = useState(30);
  const [visibleGallerySkins, setVisibleGallerySkins] = useState(30);

  const inf = state.settings.infiniteMode;
  const infGems = hasInfiniteGems(state);
  const diamondCounts = getDiamondStoreCounts();
  const gearBonuses = getGearBonuses(state);
  const gemSkins = SKINS.filter((s) => s.unlockType === 'gems');
  const tierInfo = getPowerTierInfo(state.powerTier);
  const canUpgradePower = inf || state.energy >= tierInfo.nextCost;
  const powerGemCost = getEnergyToGemCost(tierInfo.nextCost, infGems);
  const canBuyPowerGems = infGems || state.gems >= powerGemCost;
  const powerPct = inf ? 100 : Math.min(100, (state.energy / Math.max(1, tierInfo.nextCost)) * 100);
  const prestigeStarsGain = inf
    ? Math.max(5, getPotentialPrestigeStars(state.runEnergyEarned, state.prestigeStars, state))
    : getPotentialPrestigeStars(state.runEnergyEarned, state.prestigeStars, state);
  const prestigePct = inf ? 100 : Math.min(100, (state.runEnergyEarned / PRESTIGE_MIN_ENERGY) * 100);
  const questProg = getQuestProgress(state);
  const achNotifyCount = unclaimedCount + (questReady ? 1 : 0);

  const shownPets = diamondFilter === 'all' ? PETS.slice(0, 10) : PETS.slice(0, visiblePets);
  const shownRelics = diamondFilter === 'all' ? RELICS.slice(0, 10) : RELICS.slice(0, visibleRelics);
  const shownGemSkins = diamondFilter === 'all' ? gemSkins.slice(0, 10) : gemSkins.slice(0, visibleSkins);
  const shownGear = diamondFilter === 'all' ? GEAR.slice(0, 10) : GEAR.slice(0, visibleGear);

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#13161D]">
      {/* Segmented Tab Bar */}
      <div
        role="tablist"
        aria-label="O'yin bo'limlari"
        className="grid shrink-0 grid-cols-5 gap-1 border-b border-[#283042] bg-gradient-to-b from-[#11151d] to-[#0d1016] p-1.5"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          const showDot = tab.id === 'achievements' && achNotifyCount > 0;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex min-h-[42px] cursor-pointer items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10.5px] font-bold whitespace-nowrap transition-all active:scale-[0.96] ${
                active
                  ? tab.id === 'relics'
                    ? 'btn-tab-sky text-[#E0F2FE]'
                    : 'btn-tab-jewel text-[#F8FAFC]'
                  : 'border border-transparent text-[#8B93A5] hover:border-[#252D3F] hover:bg-[#191E29] hover:text-[#E2E8F0]'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 shrink-0 ${active && tab.id !== 'relics' ? 'text-[#F5A623]' : ''}`} />
              <span>{tab.label}</span>
              {showDot && (
                <span className="ml-0.5 rounded bg-[#F5A623] px-1 text-[9px] font-bold leading-4 text-[#0E1014] shadow-sm">
                  {achNotifyCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="panel-scroll min-h-0 flex-1 overflow-y-auto p-4">
        {activeTab === 'power' && (
          <div className="flex flex-col gap-4">
            {/* Primary Evolution Upgrade Card */}
            <div
              className={`rounded-2xl border p-4 shadow-lg ${
                inf
                  ? 'border-[#C084FC]/55 bg-gradient-to-b from-[#231934] to-[#171222]'
                  : 'surface-card-luxury'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#9BA3B4]">
                    {tierInfo.tier + 1}-daraja · {tierInfo.name}
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-2xl font-bold text-[#F4F5F7] font-mono-num">
                      +{formatNumber(tierInfo.power)}
                    </span>
                    <span className="text-sm font-medium text-[#6C7587]">→</span>
                    <span className="font-display text-2xl font-bold text-[#F5A623] font-mono-num">
                      +{formatNumber(tierInfo.nextPower)}
                    </span>
                  </div>
                </div>
                <ArrowUpCircle
                  className={`h-6 w-6 shrink-0 ${
                    canUpgradePower ? 'text-[#10B981]' : 'text-[#4B5568]'
                  }`}
                />
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#242A36]">
                <div
                  className={`h-full origin-left rounded-full transition-transform duration-150 ${
                    inf ? 'bg-[#C084FC]' : canUpgradePower ? 'bg-[#10B981]' : 'bg-[#F5A623]'
                  }`}
                  style={{ transform: `scaleX(${powerPct / 100})` }}
                />
              </div>

              <div className="mt-3.5 flex flex-col gap-2">
                <button
                  type="button"
                  data-testid="upgrade-power-btn"
                  onClick={() => onUpgradePower(1)}
                  disabled={!canUpgradePower}
                  className={`flex min-h-[46px] w-full items-center justify-between rounded-xl px-4 py-2.5 text-sm font-bold ${
                    canUpgradePower
                      ? inf
                        ? 'btn-tactile-violet btn-sheen cursor-pointer'
                        : 'btn-tactile-gold btn-sheen cursor-pointer'
                      : 'btn-tactile-disabled cursor-not-allowed'
                  }`}
                >
                  <span>+1 Daraja (+{formatNumber(tierInfo.nextPower)})</span>
                  <span className="flex items-center gap-1 font-mono-num">
                    {inf ? <InfinityIcon className="h-4 w-4" /> : formatNumber(tierInfo.nextCost)}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="upgrade-power-gems-btn"
                  onClick={onBuyPowerWithGems}
                  disabled={!canBuyPowerGems}
                  className={`flex min-h-[38px] w-full items-center justify-between rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${
                    canBuyPowerGems
                      ? 'btn-tactile-sky cursor-pointer'
                      : 'btn-tactile-disabled cursor-not-allowed'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Gem className="h-3.5 w-3.5" />
                    Olmos bilan olish
                  </span>
                  <span className="font-mono-num">
                    {infGems ? 'BEPUL' : `${formatNumber(powerGemCost)} Olmos`}
                  </span>
                </button>
                {inf && (
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpgradePower(5)}
                      className="btn-tactile-violet min-h-[38px] cursor-pointer rounded-xl px-2 text-xs font-extrabold"
                    >
                      +5 Daraja
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpgradePower(10)}
                      className="btn-tactile-cyan min-h-[38px] cursor-pointer rounded-xl px-2 text-xs font-extrabold"
                    >
                      +10 Daraja
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpgradePower(25)}
                      className="btn-tactile-rose btn-sheen min-h-[38px] cursor-pointer rounded-xl px-2 text-xs font-extrabold"
                    >
                      +25 Daraja
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Demon / Angel / Hybrid Faction Switcher */}
            <div className="grid grid-cols-3 gap-1.5">
              {FACTIONS.map((fac) => {
                const isSelected = state.faction === fac.id;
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
                    data-testid={`panel-faction-${fac.id}`}
                    onClick={() => onSelectFaction(fac.id as Exclude<FactionId, 'neutral'>)}
                    className={`flex min-h-[50px] cursor-pointer flex-col items-center justify-center rounded-xl px-1.5 py-1.5 text-center leading-tight ${
                      isSelected
                        ? `${cls} ring-2 ring-white/80`
                        : `${cls} opacity-75 hover:opacity-100`
                    }`}
                  >
                    <span className="flex items-center gap-1 text-[10.5px] font-extrabold">
                      {fac.id === 'demon' ? (
                        <Flame className="h-3 w-3 shrink-0" />
                      ) : fac.id === 'angel' ? (
                        <Feather className="h-3 w-3 shrink-0" />
                      ) : (
                        <Sparkles className="h-3 w-3 shrink-0" />
                      )}
                      <span>{fac.shortName}</span>
                    </span>
                    <span className="mt-0.5 text-[9px] font-bold opacity-90">
                      {fac.id === 'demon' ? '×1.35 Zarba' : fac.id === 'angel' ? '×1.35 Avto' : '×1.5 Hamma'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Infinite Special Upgrades */}
            <div className="flex flex-col">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#9BA3B4]">
                  {SPECIAL_UPGRADES.length} ta cheksiz kuch
                </h3>
                <div className="flex items-center gap-1 rounded-xl border border-[#252B37] bg-[#101319] p-0.5">
                  {([1, 10, 100] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      data-testid={`special-bulk-${cnt}`}
                      onClick={() => setSpecialBulk(cnt)}
                      className={`min-h-[28px] cursor-pointer rounded-lg px-2 text-[10.5px] font-bold transition-all ${
                        specialBulk === cnt
                          ? 'btn-tactile-emerald'
                          : 'text-[#8B93A5] hover:bg-[#191E28] hover:text-white'
                      }`}
                    >
                      ×{cnt}
                    </button>
                  ))}
                </div>
              </div>
              <div className="divide-y divide-[#222834] rounded-xl border border-[#252B37] bg-[#161A22]">
                {SPECIAL_UPGRADES.map((up) => {
                  const lv = state.specialUpgrades[up.id] ?? 0;
                  const cost = getBulkSpecialUpgradeCost(up.id, lv, specialBulk, inf);
                  const rawEnergyCost = getBulkSpecialUpgradeCost(up.id, lv, specialBulk, false);
                  const gemCost = getEnergyToGemCost(rawEnergyCost, infGems);
                  const canAfford = inf || state.energy >= cost;
                  const canAffordGems = infGems || state.gems >= gemCost;
                  return (
                    <div key={up.id} className="flex items-center justify-between gap-2.5 p-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F5F7]">
                          <span className="truncate">{up.name}</span>
                          <span className="text-xs font-medium text-[#F5A623] font-mono-num">
                            {up.valueLabel(lv)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#8B93A5]">{up.desc}</p>
                        <p className="mt-1 text-[11px] text-[#636C7E] font-mono-num">
                          Daraja {lv} / ∞
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => onBuySpecial(up.id, specialBulk)}
                          disabled={!canAfford}
                          className={`flex min-h-[36px] min-w-[82px] flex-col items-center justify-center rounded-xl px-2 py-1 text-[10.5px] font-extrabold font-mono-num ${
                            canAfford
                              ? 'btn-tactile-emerald cursor-pointer'
                              : 'btn-tactile-disabled cursor-not-allowed'
                          }`}
                        >
                          <span>+{specialBulk}</span>
                          <span className="text-[9.5px] opacity-90">
                            {inf ? 'BEPUL' : formatNumber(cost)}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onBuySpecialWithGems(up.id, specialBulk)}
                          disabled={!canAffordGems}
                          className={`flex min-h-[26px] min-w-[82px] items-center justify-center gap-0.5 rounded-lg px-2 text-[9.5px] font-extrabold font-mono-num ${
                            canAffordGems
                              ? 'btn-tactile-sky cursor-pointer'
                              : 'btn-tactile-disabled cursor-not-allowed'
                          }`}
                        >
                          <Gem className="h-2.5 w-2.5" />
                          <span>{infGems ? 'BEPUL' : formatNumber(gemCost)}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Infinite Prestige */}
            <div className="surface-card-luxury rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <RotateCcw className="h-4 w-4 text-[#F5A623]" />
                  <h3 className="text-sm font-bold text-[#F4F5F7]">Qayta Tug'ilish</h3>
                </div>
                <span className="flex items-center gap-1 text-xs font-semibold text-[#F5A623] font-mono-num">
                  <Star className="h-3.5 w-3.5 fill-[#F5A623]" />
                  {state.prestigeStars} (×{getPrestigeMultiplier(state.prestigeStars, state).toFixed(1)})
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#8B93A5]">
                Cheksiz Yulduz to‘plang! Har bir Yulduz barcha zarba va avto-daromadni doimiy
                oshiradi. Maxsus kuchaytirgichlar, kristal va ko‘rinishlar saqlanadi.
              </p>

              <div className="mt-3 flex items-center justify-between text-[11px] text-[#8B93A5] font-mono-num">
                <span>Ushbu urinish: {inf ? '∞' : formatNumber(state.runEnergyEarned)}</span>
                <span>Maqsad: {formatNumber(PRESTIGE_MIN_ENERGY)}</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#242A36]">
                <div
                  className="h-full origin-left rounded-full bg-[#F5A623] transition-transform duration-150"
                  style={{ transform: `scaleX(${prestigePct / 100})` }}
                />
              </div>

              <button
                type="button"
                onClick={onPrestige}
                disabled={prestigeStarsGain <= 0}
                className={`mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold ${
                  prestigeStarsGain > 0
                    ? 'btn-tactile-gold btn-sheen cursor-pointer'
                    : 'btn-tactile-disabled cursor-not-allowed'
                }`}
              >
                <Star className="h-3.5 w-3.5" />
                {prestigeStarsGain > 0
                  ? `Qayta Tug'ilish (+${prestigeStarsGain} Yulduz)`
                  : `Yana ${formatNumber(Math.max(0, PRESTIGE_MIN_ENERGY - state.runEnergyEarned))} kerak`}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'auto' && (
          <div className="flex flex-col gap-3">
            {/* Bulk buy segmented control */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#9BA3B4]">
                {GENERATORS.length} ta yordamchi
              </span>
              <div className="flex items-center gap-1 rounded-xl border border-[#252B37] bg-[#101319] p-1">
                {BUY_MODES.map((m) => (
                  <button
                    key={String(m.id)}
                    type="button"
                    onClick={() => onBuyModeChange(m.id)}
                    className={`min-h-[30px] cursor-pointer rounded-lg px-2.5 text-[11px] font-bold transition-all ${
                      buyMode === m.id
                        ? 'btn-tactile-gold'
                        : 'text-[#8B93A5] hover:bg-[#191E28] hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-[#222834] rounded-xl border border-[#252B37] bg-[#161A22]">
              {GENERATORS.map((gen) => {
                const owned = state.generators[gen.id] ?? 0;
                const bulk = getBulkGeneratorCost(gen.id, owned, buyMode, state.energy, inf);
                const gemCount = buyMode === 'max' ? 10 : buyMode;
                const gemBulk = getBulkGeneratorCost(gen.id, owned, gemCount, Infinity, false);
                const gemCost = getEnergyToGemCost(gemBulk.totalCost, infGems);
                const canAfford = inf || state.energy >= bulk.totalCost;
                const canAffordGems = infGems || state.gems >= gemCost;
                const mult = getPrestigeMultiplier(state.prestigeStars, state);
                return (
                  <div
                    key={gen.id}
                    className="flex items-center justify-between gap-2.5 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F5F7]">
                        <span className="truncate">{gen.name}</span>
                        <span className="text-xs font-medium text-[#8B93A5] font-mono-num">
                          ×{formatNumber(owned)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#8B93A5]">{gen.desc}</p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] font-medium text-[#10B981] font-mono-num">
                        <span>+{formatNumber(gen.baseCps * mult)}/s</span>
                        {gen.boostPercentAll && (
                          <span className="text-[#F5A623]">· +{gen.boostPercentAll}% barcha</span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      <button
                        type="button"
                        data-testid={`buy-gen-${gen.id}`}
                        onClick={() => onBuyGenerator(gen.id)}
                        disabled={!canAfford}
                        className={`flex min-h-[36px] min-w-[84px] flex-col items-center justify-center rounded-xl px-2 py-1 text-[10.5px] font-extrabold font-mono-num ${
                          canAfford
                            ? 'btn-tactile-emerald cursor-pointer'
                            : 'btn-tactile-disabled cursor-not-allowed'
                        }`}
                      >
                        <span>+{bulk.count}</span>
                        <span className="text-[9.5px] opacity-90">
                          {inf ? 'BEPUL' : formatNumber(bulk.totalCost)}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onBuyGeneratorWithGems(gen.id)}
                        disabled={!canAffordGems}
                        className={`flex min-h-[26px] min-w-[84px] items-center justify-center gap-0.5 rounded-lg px-2 text-[9.5px] font-extrabold font-mono-num ${
                          canAffordGems
                            ? 'btn-tactile-sky cursor-pointer'
                            : 'btn-tactile-disabled cursor-not-allowed'
                        }`}
                      >
                        <Gem className="h-2.5 w-2.5" />
                        <span>{infGems ? 'BEPUL' : formatNumber(gemCost)}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'achievements' && (
          <div className="flex flex-col gap-3.5">
            {/* Infinite Active Quest Card */}
            <div className="rounded-xl border border-[#F5A623]/40 bg-[#1B1916] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#F5A623]">
                  <Target className="h-4 w-4" />
                  <span>Cheksiz vazifa #{state.activeQuest.level}</span>
                </div>
                <span className="flex items-center gap-1 text-[11px] font-semibold text-[#38BDF8] font-mono-num">
                  <Gem className="h-3 w-3" />+{state.activeQuest.gemReward}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#F4F5F7]">
                {state.activeQuest.title}
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#2B2720]">
                <div
                  className={`h-full origin-left rounded-full transition-transform duration-150 ${
                    questProg.complete ? 'bg-[#10B981]' : 'bg-[#F5A623]'
                  }`}
                  style={{
                    transform: `scaleX(${Math.min(1, questProg.current / Math.max(1, questProg.target))})`,
                  }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] text-[#A3A8B5] font-mono-num">
                  {Math.min(questProg.current, questProg.target)} / {questProg.target}
                </span>
                {questProg.complete && (
                  <button
                    type="button"
                    onClick={onClaimQuest}
                    className="btn-tactile-emerald min-h-[34px] cursor-pointer rounded-lg px-3 py-1 text-xs font-extrabold"
                  >
                    Mukofotni olish
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#8B93A5]">
              <span>
                Yutuqlar: {state.unlockedAchievements.length}/{ACHIEVEMENTS.length}
              </span>
              <span className="flex items-center gap-1 font-semibold text-[#38BDF8] font-mono-num">
                <Gem className="h-3.5 w-3.5" />
                {infGems ? '∞' : formatNumber(state.gems)} Olmos
              </span>
            </div>

            <div className="divide-y divide-[#222834] rounded-xl border border-[#252B37] bg-[#161A22]">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = state.unlockedAchievements.includes(ach.id);
                const claimed = state.claimedAchievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className="flex items-center justify-between gap-3 p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <span
                        className={`block truncate text-sm font-semibold ${
                          unlocked ? 'text-[#F4F5F7]' : 'text-[#8B93A5]'
                        }`}
                      >
                        {ach.name}
                      </span>
                      <p className="mt-0.5 text-xs text-[#798296]">{ach.desc}</p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[#38BDF8] font-mono-num">
                        <Gem className="h-3 w-3" />+{ach.gemReward} Kristal
                      </p>
                    </div>

                    {claimed ? (
                      <span className="flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-[#10B981]">
                        <Check className="h-3.5 w-3.5" />
                        Olingan
                      </span>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => onClaimAchievement(ach.id)}
                        className="btn-tactile-gold min-h-[38px] cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold"
                      >
                        Olish
                      </button>
                    ) : (
                      <Lock className="h-4 w-4 shrink-0 text-[#454E61]" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'relics' && (
          <div className="flex flex-col gap-3.5">
            {/* Diamond Balance Banner + Earn info */}
            <div
              className={`rounded-xl border p-4 ${
                infGems
                  ? 'border-[#38BDF8]/60 bg-[#0F1E2E]'
                  : 'border-[#2B3548] bg-[#161B26]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold text-[#7DD3FC]">
                    Olmos Do‘koni · {diamondCounts.total} ta buyum
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 font-display text-2xl font-extrabold text-[#F4F5F7] font-mono-num">
                    <Gem className="h-5 w-5 text-[#38BDF8]" />
                    {infGems ? '∞ CHEKSIZ' : formatNumber(state.gems)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenCodes}
                  className="btn-tactile-gold flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Kod
                </button>
              </div>
              <p className="mt-2 text-xs text-[#9BAEC4]">
                {infGems
                  ? `Cheksiz Olmos faol! ${diamondCounts.relics} kuch, ${diamondCounts.pets} pet, ${diamondCounts.gear} jihoz va ${diamondCounts.skins} sfera ochiq!`
                  : `Har 35 bosishda +1 olmos, kuchayishda +3..25, oltin sfera va yutuqlardan yig‘ing!`}
              </p>
              {gearBonuses.boosterDiscountPct > 0 && (
                <p className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-[#34D399]">
                  <Shield className="h-3.5 w-3.5" />
                  Jihozlar chegirmasi: kuchaytirgichlar -{gearBonuses.boosterDiscountPct}%
                </p>
              )}
            </div>

            {/* 5-Tab Category Filter Chips */}
            <div
              className="grid grid-cols-5 gap-1 rounded-xl border border-[#252B37] bg-[#101319] p-1"
              role="group"
              aria-label="Olmos buyumlari filtri"
            >
              {[
                { id: 'all' as const, label: 'Barchasi' },
                { id: 'relics' as const, label: `Kuch (${diamondCounts.relics})` },
                { id: 'pets' as const, label: `Pet (${diamondCounts.pets})` },
                { id: 'skins' as const, label: `Sfera (${diamondCounts.skins})` },
                { id: 'gear' as const, label: `Jihoz (${diamondCounts.gear})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  data-testid={`diamond-filter-${f.id}`}
                  onClick={() => setDiamondFilter(f.id)}
                  className={`min-h-[34px] cursor-pointer rounded-lg px-0.5 text-[9.5px] font-extrabold whitespace-nowrap transition-all ${
                    diamondFilter === f.id
                      ? 'btn-tactile-sky'
                      : 'text-[#8B93A5] hover:bg-[#191E28] hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* PUBG-style GEAR / EQUIPMENT Section (50 Diamond Gear items) */}
            {(diamondFilter === 'all' || diamondFilter === 'gear') && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs text-[#9BA3B4]">
                  <span className="font-semibold text-[#F4F5F7]">
                    Jihozlar / Arsenal ({state.ownedGear?.length ?? 0}/{GEAR.length})
                  </span>
                  <span className="font-mono-num text-[11px] text-[#34D399]">
                    Chegirma: -{gearBonuses.boosterDiscountPct}%
                  </span>
                </div>
                <div className="divide-y divide-[#222834] rounded-xl border border-[#252B37] bg-[#161A22]">
                  {shownGear.map((gear) => {
                    const owned = (state.ownedGear ?? []).includes(gear.id);
                    const canBuy = !owned && (infGems || state.gems >= gear.gemCost);
                    const rar = RARITY_STYLES[gear.rarity];
                    return (
                      <div key={gear.id} className="flex items-center justify-between gap-2.5 p-3">
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25 text-base font-extrabold text-white shadow-inner"
                            style={{
                              background: `radial-gradient(circle at 30% 25%, #FFFFFF44, ${gear.accent} 52%, #0F172A 100%)`,
                            }}
                          >
                            {gear.symbol}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="truncate text-xs font-bold text-[#F4F5F7]">
                                {gear.name}
                              </span>
                              <span className="shrink-0 rounded bg-[#242B3A] px-1.5 py-0.5 text-[8.5px] font-bold text-[#CBD5E1]">
                                {GEAR_SLOT_LABELS[gear.slot]}
                              </span>
                              <span
                                className="shrink-0 rounded px-1.5 py-0.5 text-[8.5px] font-bold"
                                style={{ color: rar.color, backgroundColor: rar.bg }}
                              >
                                {rar.label}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[10.5px] text-[#8B93A5]">
                              {gear.desc}
                            </p>
                            <p className="mt-0.5 flex flex-wrap gap-x-1.5 gap-y-0.5 text-[10px] font-semibold font-mono-num text-[#38BDF8]">
                              <span className="whitespace-nowrap">+{Math.round(gear.tapMultBonus * 100)}% zarba</span>
                              <span className="whitespace-nowrap">· +{Math.round(gear.cpsMultBonus * 100)}% avto</span>
                              {gear.critBonusPct > 0 && (
                                <span className="whitespace-nowrap">· +{gear.critBonusPct}% krit</span>
                              )}
                              {gear.gemBonus > 0 && (
                                <span className="whitespace-nowrap text-[#7DD3FC]">· +{gear.gemBonus} olmos</span>
                              )}
                              <span className="whitespace-nowrap text-[#34D399]">
                                · -{gear.boosterDiscountPct}% narx
                              </span>
                            </p>
                          </div>
                        </div>

                        {owned ? (
                          <span className="flex min-h-[38px] min-w-[76px] shrink-0 items-center justify-center gap-1 rounded-xl border border-[#10B981]/50 bg-[#10B981]/15 px-2 text-[10.5px] font-extrabold text-[#34D399]">
                            <Check className="h-3.5 w-3.5" />
                            Olingan
                          </span>
                        ) : (
                          <button
                            type="button"
                            data-testid={`buy-gear-${gear.id}`}
                            onClick={() => onBuyGear(gear.id)}
                            disabled={!canBuy}
                            className={`flex min-h-[38px] min-w-[76px] shrink-0 flex-col items-center justify-center rounded-xl px-2 py-1 text-[10.5px] font-extrabold font-mono-num ${
                              canBuy
                                ? 'btn-tactile-sky cursor-pointer'
                                : 'btn-tactile-disabled cursor-not-allowed'
                            }`}
                          >
                            <span>Olish</span>
                            <span className="flex items-center gap-0.5 text-[9.5px] opacity-95">
                              <Gem className="h-2.5 w-2.5" />
                              {infGems ? 'BEPUL' : formatNumber(gear.gemCost)}
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                {diamondFilter === 'all' && GEAR.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setDiamondFilter('gear')}
                    className="btn-tactile-slate min-h-[36px] w-full cursor-pointer rounded-xl text-xs font-bold text-[#7DD3FC]"
                  >
                    Barcha {GEAR.length} jihozni ko‘rish
                  </button>
                )}
                {diamondFilter === 'gear' && visibleGear < GEAR.length && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVisibleGear((v) => Math.min(GEAR.length, v + 30))}
                      className="btn-tactile-slate min-h-[36px] cursor-pointer rounded-xl text-xs font-bold text-[#E2E8F0]"
                    >
                      Ko‘proq (+30)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibleGear(GEAR.length)}
                      className="btn-tactile-sky min-h-[36px] cursor-pointer rounded-xl text-xs font-extrabold"
                    >
                      Barchasini ochish ({GEAR.length})
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Companion PETS Section (70 unique Diamond Pets, max 5 orbiting sphere) */}
            {(diamondFilter === 'all' || diamondFilter === 'pets') && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs text-[#9BA3B4]">
                  <span className="font-semibold text-[#F4F5F7]">
                    Hamroh Petlar ({state.ownedPets?.length ?? 0}/{PETS.length})
                  </span>
                  <span className="font-mono-num text-[11px] text-[#7DD3FC]">
                    Faol: {state.equippedPets?.length ?? 0}/{MAX_EQUIPPED_PETS} (×2 bonus)
                  </span>
                </div>
                <div className="divide-y divide-[#222834] rounded-xl border border-[#252B37] bg-[#161A22]">
                  {shownPets.map((pet) => {
                    const owned = (state.ownedPets ?? []).includes(pet.id);
                    const equipped = (state.equippedPets ?? []).includes(pet.id);
                    const canBuy = !owned && (infGems || state.gems >= pet.gemCost);
                    const rar = RARITY_STYLES[pet.rarity];
                    return (
                      <div key={pet.id} className="flex items-center justify-between gap-2.5 p-3">
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <div
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/30 text-base font-extrabold text-white shadow-inner"
                            style={{
                              background: `radial-gradient(circle at 32% 28%, #FFFFFF55, ${pet.accent} 50%, #0F172A 100%)`,
                            }}
                          >
                            {pet.symbol}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-bold text-[#F4F5F7]">
                                {pet.name}
                              </span>
                              <span
                                className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold"
                                style={{ color: rar.color, backgroundColor: rar.bg }}
                              >
                                {rar.label}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[10.5px] text-[#8B93A5]">
                              {pet.desc}
                            </p>
                            <p className="mt-0.5 flex flex-wrap gap-x-1.5 gap-y-0.5 text-[10px] font-semibold font-mono-num text-[#38BDF8]">
                              <span className="whitespace-nowrap">+{Math.round(pet.tapMultBonus * 100)}% zarba</span>
                              <span className="whitespace-nowrap">· +{Math.round(pet.cpsMultBonus * 100)}% avto</span>
                              {pet.critBonusPct > 0 && (
                                <span className="whitespace-nowrap">· +{pet.critBonusPct}% krit</span>
                              )}
                              {pet.gemBonus > 0 && (
                                <span className="whitespace-nowrap text-[#7DD3FC]">· +{pet.gemBonus} olmos</span>
                              )}
                            </p>
                          </div>
                        </div>

                        {owned ? (
                          <button
                            type="button"
                            data-testid={`equip-pet-${pet.id}`}
                            onClick={() => onToggleEquipPet(pet.id)}
                            className={`flex min-h-[38px] min-w-[78px] shrink-0 cursor-pointer items-center justify-center rounded-xl px-2.5 text-[10.5px] font-extrabold ${
                              equipped ? 'btn-tactile-emerald' : 'btn-tactile-slate text-[#E2E8F0]'
                            }`}
                          >
                            {equipped ? 'Faol' : "O'rnatish"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            data-testid={`buy-pet-${pet.id}`}
                            onClick={() => onBuyPet(pet.id)}
                            disabled={!canBuy}
                            className={`flex min-h-[38px] min-w-[78px] shrink-0 flex-col items-center justify-center rounded-xl px-2.5 py-1 text-[10.5px] font-extrabold font-mono-num ${
                              canBuy
                                ? 'btn-tactile-sky cursor-pointer'
                                : 'btn-tactile-disabled cursor-not-allowed'
                            }`}
                          >
                            <span>Olish</span>
                            <span className="flex items-center gap-0.5 text-[9.5px] opacity-95">
                              <Gem className="h-2.5 w-2.5" />
                              {infGems ? 'BEPUL' : formatNumber(pet.gemCost)}
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                {diamondFilter === 'all' && PETS.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setDiamondFilter('pets')}
                    className="btn-tactile-slate min-h-[36px] w-full cursor-pointer rounded-xl text-xs font-bold text-[#7DD3FC]"
                  >
                    Barcha {PETS.length} petni ko‘rish
                  </button>
                )}
                {diamondFilter === 'pets' && visiblePets < PETS.length && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVisiblePets((v) => Math.min(PETS.length, v + 30))}
                      className="btn-tactile-slate min-h-[36px] cursor-pointer rounded-xl text-xs font-bold text-[#E2E8F0]"
                    >
                      Ko‘proq (+30)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisiblePets(PETS.length)}
                      className="btn-tactile-sky min-h-[36px] cursor-pointer rounded-xl text-xs font-extrabold"
                    >
                      Barchasini ochish ({PETS.length})
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Diamond Relics Section (80 infinite relics) */}
            {(diamondFilter === 'all' || diamondFilter === 'relics') && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 text-xs text-[#9BA3B4]">
                  <span className="font-semibold text-[#F4F5F7]">
                    {RELICS.length} ta olmos kuch
                  </span>
                  <div className="flex items-center gap-1 rounded-xl border border-[#252B37] bg-[#101319] p-0.5">
                    {([1, 10, 100] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        data-testid={`relic-bulk-${cnt}`}
                        onClick={() => setRelicBulk(cnt)}
                        className={`min-h-[28px] cursor-pointer rounded-lg px-2 text-[10.5px] font-bold transition-all ${
                          relicBulk === cnt
                            ? 'btn-tactile-sky'
                            : 'text-[#8B93A5] hover:bg-[#191E28] hover:text-white'
                        }`}
                      >
                        ×{cnt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-[#222834] rounded-xl border border-[#252B37] bg-[#161A22]">
                  {shownRelics.map((rel) => {
                    const lv = state.relics?.[rel.id] ?? 0;
                    const cost = getBulkRelicCost(rel.id, lv, relicBulk, infGems);
                    const canAfford = infGems || state.gems >= cost;
                    return (
                      <div key={rel.id} className="flex items-center justify-between gap-3 p-3.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F5F7]">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: rel.accent }}
                            />
                            <span className="truncate">{rel.name}</span>
                            <span className="text-xs font-bold font-mono-num" style={{ color: rel.accent }}>
                              {rel.valueLabel(lv)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#8B93A5]">{rel.desc}</p>
                          <p className="mt-1 text-[11px] text-[#636C7E] font-mono-num">
                            Daraja {lv} / ∞
                          </p>
                        </div>
                        <button
                          type="button"
                          data-testid={`buy-relic-${rel.id}`}
                          onClick={() => onBuyRelic(rel.id, relicBulk)}
                          disabled={!canAfford}
                          className={`flex min-h-[44px] min-w-[84px] shrink-0 flex-col items-center justify-center rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold font-mono-num ${
                            canAfford
                              ? 'btn-tactile-sky cursor-pointer'
                              : 'btn-tactile-disabled cursor-not-allowed'
                          }`}
                        >
                          <span>+{relicBulk}</span>
                          <span className="flex items-center gap-0.5 text-[10px] opacity-90">
                            {infGems ? (
                              'BEPUL'
                            ) : (
                              <>
                                <Gem className="h-2.5 w-2.5" />
                                {formatNumber(cost)}
                              </>
                            )}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
                {diamondFilter === 'all' && RELICS.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setDiamondFilter('relics')}
                    className="btn-tactile-slate min-h-[36px] w-full cursor-pointer rounded-xl text-xs font-bold text-[#7DD3FC]"
                  >
                    Barcha {RELICS.length} kuchni ko‘rish
                  </button>
                )}
                {diamondFilter === 'relics' && visibleRelics < RELICS.length && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVisibleRelics((v) => Math.min(RELICS.length, v + 30))}
                      className="btn-tactile-slate min-h-[36px] cursor-pointer rounded-xl text-xs font-bold text-[#E2E8F0]"
                    >
                      Ko‘proq (+30)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibleRelics(RELICS.length)}
                      className="btn-tactile-sky min-h-[36px] cursor-pointer rounded-xl text-xs font-extrabold"
                    >
                      Barchasini ochish ({RELICS.length})
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Diamond Spheres Section (100 skins directly purchasable with Diamonds!) */}
            {(diamondFilter === 'all' || diamondFilter === 'skins') && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs text-[#9BA3B4]">
                  <span className="font-semibold text-[#F4F5F7]">
                    Olmosli Sferalar ({gemSkins.length} ta)
                  </span>
                  <span className="text-[11px] text-[#7DD3FC]">Jami {SKINS.length} xil sfera!</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {shownGemSkins.map((skin) => {
                    const unlocked = isSkinUnlocked(state, skin);
                    const selected = state.selectedSkin === skin.id;
                    const canBuy = !unlocked && (infGems || state.gems >= skin.unlockValue);
                    return (
                      <div
                        key={skin.id}
                        className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3 ${
                          selected ? 'border-[#F5A623] bg-[#1C202B]' : 'border-[#252B37] bg-[#161A22]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className="h-9 w-9 shrink-0 rounded-full border border-white/25"
                            style={{
                              background: `radial-gradient(circle at 32% 28%, ${skin.palette.highlight}, ${skin.palette.mid} 45%, ${skin.palette.deep} 85%, ${skin.palette.edge})`,
                            }}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#F4F5F7]">{skin.name}</p>
                            <p className="line-clamp-2 text-[10px] leading-snug text-[#8B93A5]">{skin.desc}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!unlocked && !canBuy}
                          onClick={() => onSelectOrUnlockSkin(skin.id)}
                          className={`flex min-h-[34px] w-full items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-extrabold ${
                            selected
                              ? 'cursor-default border border-[#F5A623]/60 bg-[#F5A623]/15 text-[#FFE082]'
                              : unlocked
                                ? 'btn-tactile-slate cursor-pointer text-[#F4F5F7]'
                                : canBuy
                                  ? 'btn-tactile-sky cursor-pointer'
                                  : 'btn-tactile-disabled cursor-not-allowed'
                          }`}
                        >
                          {selected ? (
                            'Tanlangan'
                          ) : unlocked ? (
                            'Tanlash'
                          ) : (
                            <>
                              <Gem className="h-3 w-3" />
                              {infGems ? 'BEPUL' : `${skin.unlockValue} Olmos`}
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
                {diamondFilter === 'all' && gemSkins.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setDiamondFilter('skins')}
                    className="btn-tactile-slate min-h-[36px] w-full cursor-pointer rounded-xl text-xs font-bold text-[#7DD3FC]"
                  >
                    Barcha {gemSkins.length} sferani ko‘rish
                  </button>
                )}
                {diamondFilter === 'skins' && visibleSkins < gemSkins.length && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVisibleSkins((v) => Math.min(gemSkins.length, v + 30))}
                      className="btn-tactile-slate min-h-[36px] cursor-pointer rounded-xl text-xs font-bold text-[#E2E8F0]"
                    >
                      Ko‘proq (+30)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibleSkins(gemSkins.length)}
                      className="btn-tactile-sky min-h-[36px] cursor-pointer rounded-xl text-xs font-extrabold"
                    >
                      Barchasini ochish ({gemSkins.length})
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'skins' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs text-[#9BA3B4]">
              <span>{SKINS.length} xil sfera ko'rinishi</span>
              <span className="flex items-center gap-1 font-semibold text-[#38BDF8] font-mono-num">
                <Gem className="h-3.5 w-3.5" />
                {infGems ? '∞' : formatNumber(state.gems)}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {SKINS.slice(0, visibleGallerySkins).map((skin) => {
                const unlocked = isSkinUnlocked(state, skin);
                const selected = state.selectedSkin === skin.id;
                const canBuyGems =
                  !unlocked &&
                  skin.unlockType === 'gems' &&
                  (infGems || state.gems >= skin.unlockValue);

                let statusText = 'Bepul';
                if (!unlocked) {
                  if (skin.unlockType === 'powerTier') {
                    statusText = `+${formatNumber(getPowerTierInfo(skin.unlockValue).power)} kuchda`;
                  } else if (skin.unlockType === 'gems') {
                    statusText = `${skin.unlockValue} Kristal`;
                  } else if (skin.unlockType === 'prestige') {
                    statusText = `${skin.unlockValue} Qayta Tug'ilish`;
                  } else if (skin.unlockType === 'faction') {
                    statusText = skin.factionLock === 'demon' ? 'Demon tanlang' : 'Angel tanlang';
                  }
                }

                return (
                  <div
                    key={skin.id}
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                      selected
                        ? 'border-[#F5A623] bg-[#1C202B]'
                        : 'border-[#252B37] bg-[#161A22]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="h-11 w-11 shrink-0 rounded-full border border-white/25 shadow-[inset_0_-6px_12px_rgba(0,0,0,0.4),0_4px_12px_rgba(0,0,0,0.35)]"
                        style={{
                          background:
                            skin.id === 'auto'
                              ? 'conic-gradient(from 0deg, #F5A623, #10B981, #06B6D4, #9333EA, #EC4899, #EF4444, #FACC15, #F5A623)'
                              : `radial-gradient(circle at 32% 28%, ${skin.palette.highlight}, ${skin.palette.mid} 45%, ${skin.palette.deep} 85%, ${skin.palette.edge})`,
                        }}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#F4F5F7]">
                          {skin.name}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-[#8B93A5]">{skin.desc}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!unlocked && !canBuyGems}
                      onClick={() => onSelectOrUnlockSkin(skin.id)}
                      className={`flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                        selected
                          ? 'cursor-default border border-[#F5A623]/60 bg-gradient-to-b from-[#F5A623]/24 to-[#F5A623]/10 text-[#FFE082] shadow-[inset_0_1px_0_rgba(255,248,220,0.2)]'
                          : unlocked
                            ? 'btn-tactile-slate cursor-pointer text-[#F4F5F7]'
                            : canBuyGems
                              ? 'btn-tactile-sky btn-sheen cursor-pointer'
                              : 'btn-tactile-disabled cursor-not-allowed'
                      }`}
                    >
                      {selected ? (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          Tanlangan
                        </>
                      ) : unlocked ? (
                        'Tanlash'
                      ) : canBuyGems ? (
                        <>
                          <Gem className="h-3.5 w-3.5" />
                          Ochish ({skin.unlockValue})
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3" />
                          {statusText}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
            {visibleGallerySkins < SKINS.length && (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setVisibleGallerySkins((v) => Math.min(SKINS.length, v + 30))}
                  className="btn-tactile-slate min-h-[38px] cursor-pointer rounded-xl text-xs font-bold text-[#E2E8F0]"
                >
                  Ko‘proq (+30)
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleGallerySkins(SKINS.length)}
                  className="btn-tactile-sky min-h-[38px] cursor-pointer rounded-xl text-xs font-extrabold"
                >
                  Barchasini ochish ({SKINS.length})
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Subtle footer summary */}
      <div className="flex shrink-0 items-center justify-between border-t border-[#222834] bg-[#101319] px-4 py-2 text-[11px] text-[#7D8597] font-mono-num">
        <span className="flex items-center gap-1.5">
          <Flame className="h-3.5 w-3.5 text-[#F5A623]" />
          Bosishlar: {formatNumber(state.stats.totalTaps)}
        </span>
        <span>Jami: {inf ? '∞' : formatNumber(state.lifetimeEnergyEarned)}</span>
      </div>
    </div>
  );
};
