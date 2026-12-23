import {
  ACHIEVEMENTS,
  BOOSTERS,
  COSMIC_TIER_NAMES,
  EVOLUTION_PALETTES,
  EXTRA_RELIC_EFFECTS,
  FACTIONS,
  GEAR,
  GENERATORS,
  MAX_EQUIPPED_PETS,
  MAX_OFFLINE_SECONDS,
  PETS,
  POWER_TIERS,
  PRESTIGE_MIN_ENERGY,
  RELICS,
  SKINS,
  SPECIAL_UPGRADES,
} from './data';
import type {
  BoosterId,
  BuyMode,
  CodeRedeemResult,
  FactionDef,
  FactionId,
  GameSaveState,
  GearDef,
  GearId,
  GeneratorId,
  InfiniteQuest,
  OfflineEarningsInfo,
  PetDef,
  PetId,
  PowerTierInfo,
  RelicId,
  SkinDef,
  SkinId,
  SpecialUpgradeId,
  TapResult,
} from './types';

const NUMBER_SUFFIXES = [
  '', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No',
  'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid', 'Sxd', 'Spd', 'Ocd', 'Nod', 'Vg',
];

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  if (value < 0) return '0';
  if (value < 1000) return String(Math.floor(value));

  const tier = Math.floor(Math.log10(value) / 3);
  if (tier < NUMBER_SUFFIXES.length) {
    const scaled = value / Math.pow(1000, tier);
    const fixed =
      scaled >= 100 ? scaled.toFixed(0) : scaled >= 10 ? scaled.toFixed(1) : scaled.toFixed(2);
    const cleaned = fixed.endsWith('.0')
      ? fixed.slice(0, -2)
      : fixed.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
    return `${cleaned}${NUMBER_SUFFIXES[tier]}`;
  }
  return value.toExponential(2).replace('+', '');
}

export function formatDurationShort(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h} soat ${m} daq`;
  if (m > 0) return `${m} daq ${sec} s`;
  return `${sec} s`;
}

export function getPowerTierInfo(tier: number): PowerTierInfo {
  const safeTier = Math.max(0, Math.floor(tier));
  if (safeTier < POWER_TIERS.length - 1) {
    const cur = POWER_TIERS[safeTier];
    const next = POWER_TIERS[safeTier + 1];
    return {
      tier: safeTier,
      power: cur.power,
      nextPower: next.power,
      nextCost: next.costToReach,
      name: cur.name,
      evolutionStage: safeTier,
    };
  }
  const lastIdx = POWER_TIERS.length - 1;
  const extra = safeTier - lastIdx;
  const last = POWER_TIERS[lastIdx];
  const power = last.power * Math.pow(5, extra);
  const nextPower = last.power * Math.pow(5, extra + 1);
  // Hardcore late-game evolution curve (×28 per tier)
  const nextCost = last.costToReach * Math.pow(28, extra + 1);
  const cosmicName =
    extra === 0
      ? last.name
      : `${COSMIC_TIER_NAMES[(extra - 1) % COSMIC_TIER_NAMES.length]} ${
          Math.floor((extra - 1) / COSMIC_TIER_NAMES.length) + 1
        }`;
  return {
    tier: safeTier,
    power,
    nextPower,
    nextCost,
    name: cosmicName,
    evolutionStage: Math.min(14, safeTier),
  };
}

export function getPowerTierGemReward(newTier: number): number {
  return 1 + Math.floor(Math.max(0, newTier) * 0.4);
}

export function getGeneratorCost(id: GeneratorId, owned: number): number {
  const def = GENERATORS.find((g) => g.id === id);
  if (!def) return 0;
  return Math.round(def.baseCost * Math.pow(def.growth, Math.max(0, owned)));
}

export function getBulkGeneratorCost(
  id: GeneratorId,
  owned: number,
  buyMode: BuyMode,
  energy: number,
  infiniteMode = false
): { count: number; totalCost: number } {
  const def = GENERATORS.find((g) => g.id === id);
  if (!def) return { count: 0, totalCost: 0 };

  if (buyMode !== 'max') {
    const count = buyMode;
    let total = 0;
    for (let i = 0; i < count; i++) {
      total += Math.round(def.baseCost * Math.pow(def.growth, owned + i));
    }
    return { count, totalCost: infiniteMode ? 0 : total };
  }

  if (infiniteMode) {
    return { count: 100, totalCost: 0 };
  }

  let count = 0;
  let total = 0;
  while (count < 250) {
    const nextPrice = Math.round(def.baseCost * Math.pow(def.growth, owned + count));
    if (total + nextPrice > energy) break;
    total += nextPrice;
    count += 1;
  }
  if (count === 0) {
    return { count: 1, totalCost: Math.round(def.baseCost * Math.pow(def.growth, owned)) };
  }
  return { count, totalCost: total };
}

export function getSpecialUpgradeCost(id: SpecialUpgradeId, level: number): number {
  const def = SPECIAL_UPGRADES.find((u) => u.id === id);
  if (!def) return 0;
  return Math.round(def.baseCost * Math.pow(def.growth, Math.max(0, level)));
}

export function hasInfiniteGems(state: GameSaveState): boolean {
  return Boolean(state.settings.infiniteGems || state.settings.infiniteMode);
}

export function getRelicCost(id: RelicId, level: number): number {
  const def = RELICS.find((r) => r.id === id);
  if (!def) return 0;
  return Math.max(1, Math.round(def.baseGemCost * Math.pow(def.growth, Math.max(0, level))));
}

export function getBulkSpecialUpgradeCost(
  id: SpecialUpgradeId,
  level: number,
  count: number,
  infiniteMode = false
): number {
  if (infiniteMode) return 0;
  let total = 0;
  for (let i = 0; i < count; i++) {
    total += getSpecialUpgradeCost(id, level + i);
  }
  return total;
}

export function getBulkRelicCost(
  id: RelicId,
  level: number,
  count: number,
  infiniteGems = false
): number {
  if (infiniteGems) return 0;
  let total = 0;
  for (let i = 0; i < count; i++) {
    total += getRelicCost(id, level + i);
  }
  return total;
}

export function getDiamondStoreCounts(): {
  relics: number;
  pets: number;
  skins: number;
  gear: number;
  total: number;
} {
  const relics = RELICS.length;
  const pets = PETS.length;
  const skins = SKINS.filter((s) => s.unlockType === 'gems').length;
  const gear = GEAR.length;
  return { relics, pets, skins, gear, total: relics + pets + skins + gear };
}

export function getGearDef(gearId: GearId): GearDef | undefined {
  return GEAR.find((g) => g.id === gearId);
}

/**
 * Owned PUBG-style gear (weapons, armor, helmets, rings, shields) grant stacking passive bonuses
 * and up to 50% discount on all 16 diamond-priced bottom boosters.
 */
export function getGearBonuses(state: GameSaveState): {
  tapMult: number;
  cpsMult: number;
  critBonusPct: number;
  gemBonus: number;
  boosterDiscountPct: number;
} {
  const owned = state.ownedGear ?? [];
  if (owned.length === 0) {
    return { tapMult: 1, cpsMult: 1, critBonusPct: 0, gemBonus: 0, boosterDiscountPct: 0 };
  }
  let tapAdd = 0;
  let cpsAdd = 0;
  let critAdd = 0;
  let gemAdd = 0;
  let discountAdd = 0;
  for (const id of owned) {
    const def = getGearDef(id);
    if (!def) continue;
    tapAdd += def.tapMultBonus;
    cpsAdd += def.cpsMultBonus;
    critAdd += def.critBonusPct;
    gemAdd += def.gemBonus;
    discountAdd += def.boosterDiscountPct;
  }
  return {
    tapMult: 1 + tapAdd,
    cpsMult: 1 + cpsAdd,
    critBonusPct: critAdd,
    gemBonus: gemAdd,
    boosterDiscountPct: Math.min(50, discountAdd),
  };
}

export function buyGear(state: GameSaveState, gearId: GearId): GameSaveState {
  const def = getGearDef(gearId);
  if (!def) return state;
  const owned = state.ownedGear ?? [];
  if (owned.includes(gearId)) return state;
  const infGems = hasInfiniteGems(state);
  if (!infGems && state.gems < def.gemCost) return state;
  return {
    ...state,
    gems: infGems ? state.gems : state.gems - def.gemCost,
    ownedGear: [...owned, gearId],
  };
}

export function getBoosterGemCost(id: BoosterId, state: GameSaveState): number {
  if (hasInfiniteGems(state)) return 0;
  const def = BOOSTERS.find((b) => b.id === id);
  if (!def) return 0;
  const discount = getGearBonuses(state).boosterDiscountPct;
  return Math.max(1, Math.round(def.gemCost * (1 - discount / 100)));
}

/**
 * PUBG-style direct Diamond buy cost equivalent for Energy-priced upgrades (power, specials, generators).
 */
export function getEnergyToGemCost(energyCost: number, infiniteGems = false): number {
  if (infiniteGems) return 0;
  return Math.max(8, Math.round(Math.pow(Math.max(1, energyCost), 0.42)));
}

export function getPetDef(petId: PetId): PetDef | undefined {
  return PETS.find((p) => p.id === petId);
}

export function getActivePetDefs(state: GameSaveState): PetDef[] {
  const equipped = state.equippedPets ?? [];
  const result: PetDef[] = [];
  for (const id of equipped) {
    const def = getPetDef(id);
    if (def) result.push(def);
    if (result.length >= MAX_EQUIPPED_PETS) break;
  }
  return result;
}

/**
 * Owned pets grant ×1 passive bonuses; equipped pets (max 5 orbiting the sphere) grant ×2 active bonuses!
 */
export function getPetBonuses(state: GameSaveState): {
  tapMult: number;
  cpsMult: number;
  critBonusPct: number;
  gemBonus: number;
} {
  const owned = state.ownedPets ?? [];
  if (owned.length === 0) {
    return { tapMult: 1, cpsMult: 1, critBonusPct: 0, gemBonus: 0 };
  }
  const equippedSet = new Set(state.equippedPets ?? []);
  let tapAdd = 0;
  let cpsAdd = 0;
  let critAdd = 0;
  let gemAdd = 0;
  for (const id of owned) {
    const def = getPetDef(id);
    if (!def) continue;
    const mult = equippedSet.has(id) ? 2 : 1;
    tapAdd += def.tapMultBonus * mult;
    cpsAdd += def.cpsMultBonus * mult;
    critAdd += def.critBonusPct * mult;
    gemAdd += def.gemBonus * mult;
  }
  return {
    tapMult: 1 + tapAdd,
    cpsMult: 1 + cpsAdd,
    critBonusPct: critAdd,
    gemBonus: gemAdd,
  };
}

export function buyPet(state: GameSaveState, petId: PetId): GameSaveState {
  const def = getPetDef(petId);
  if (!def) return state;
  const owned = state.ownedPets ?? [];
  if (owned.includes(petId)) return state;
  const infGems = hasInfiniteGems(state);
  if (!infGems && state.gems < def.gemCost) return state;
  const nextOwned = [...owned, petId];
  const equipped = state.equippedPets ?? [];
  const nextEquipped =
    equipped.length < MAX_EQUIPPED_PETS ? [...equipped, petId] : equipped;
  return {
    ...state,
    gems: infGems ? state.gems : state.gems - def.gemCost,
    ownedPets: nextOwned,
    equippedPets: nextEquipped,
  };
}

export function toggleEquipPet(state: GameSaveState, petId: PetId): GameSaveState {
  const owned = state.ownedPets ?? [];
  if (!owned.includes(petId)) return state;
  const equipped = state.equippedPets ?? [];
  if (equipped.includes(petId)) {
    return { ...state, equippedPets: equipped.filter((id) => id !== petId) };
  }
  const nextEquipped =
    equipped.length < MAX_EQUIPPED_PETS
      ? [...equipped, petId]
      : [...equipped.slice(1), petId];
  return { ...state, equippedPets: nextEquipped };
}

export function getFactionDef(faction: FactionId): FactionDef | null {
  return FACTIONS.find((f) => f.id === faction) ?? null;
}

export function selectFaction(
  state: GameSaveState,
  faction: Exclude<FactionId, 'neutral'>
): GameSaveState {
  const def = FACTIONS.find((f) => f.id === faction);
  if (!def) return state;
  const extraSkins: SkinId[] = [def.skinId];
  if (faction === 'eclipse') {
    extraSkins.push('demonLord', 'angelSeraph');
  }
  const unlockedSkins = Array.from(new Set<SkinId>([...state.unlockedSkins, ...extraSkins]));
  return {
    ...state,
    faction,
    unlockedSkins,
    selectedSkin: def.skinId,
  };
}

export function getDiamondGlobalMultiplier(state: GameSaveState): number {
  const crown = Math.pow(1.5, Math.min(200, state.relics?.diamondCrown ?? 0));
  const phoenix = Math.pow(1.75, Math.min(180, state.relics?.phoenixWing ?? 0));
  const god = Math.pow(2, Math.min(180, state.relics?.godModeCore ?? 0));
  const sovereign = Math.pow(3, Math.min(120, state.relics?.sferaSovereign ?? 0));
  const astral = Math.pow(2.5, Math.min(100, state.relics?.astralShield ?? 0));
  const flame = Math.pow(4, Math.min(80, state.relics?.eternalFlame ?? 0));
  const creator = Math.pow(5, Math.min(60, state.relics?.grandCreator ?? 0));
  const feather = Math.pow(4.5, Math.min(60, state.relics?.heavenFeather ?? 0));
  const wing = Math.pow(6, Math.min(50, state.relics?.darkWing ?? 0));
  const dual = Math.pow(10, Math.min(40, state.relics?.dualSoul ?? 0));
  // New Diamond Relics
  const neon = Math.pow(2.4, Math.min(70, state.relics?.neonCircuit ?? 0));
  const aurora = Math.pow(3.2, Math.min(60, state.relics?.auroraVeil ?? 0));
  const mirror = Math.pow(6.5, Math.min(45, state.relics?.lunarMirror ?? 0));
  const eternal = Math.pow(12, Math.min(35, state.relics?.eternalDiamond ?? 0));
  // Extra 40 mythic relics global multiplier (capped exponent for finiteness)
  let mythicGlobal = 1;
  for (const meta of EXTRA_RELIC_EFFECTS) {
    if (!meta.globalBase) continue;
    const lv = state.relics?.[meta.id] ?? 0;
    if (lv > 0) {
      mythicGlobal *= Math.pow(meta.globalBase, Math.min(25, lv));
    }
  }
  // Special Upgrades
  const infGrowth = Math.pow(1.15, Math.min(300, state.specialUpgrades?.infiniteGrowth ?? 0));
  const omega = Math.pow(1.35, Math.min(180, state.specialUpgrades?.omegaBoost ?? 0));
  const eclipse = Math.pow(1.45, Math.min(160, state.specialUpgrades?.eclipseMastery ?? 0));
  const holy = 1 + (state.specialUpgrades?.holyLight ?? 0) * 0.3;
  const total =
    crown *
    phoenix *
    god *
    sovereign *
    astral *
    flame *
    creator *
    feather *
    wing *
    dual *
    neon *
    aurora *
    mirror *
    eternal *
    mythicGlobal *
    infGrowth *
    omega *
    eclipse *
    holy;
  return Number.isFinite(total) ? total : 1e300;
}

export function getHyperNovaMultiplier(state: GameSaveState): number {
  const relic = (state.relics?.hyperNova ?? 0) * 0.6;
  const volcano = state.relics?.volcanoCore ?? 0;
  const galaxy = (state.relics?.galaxyOrb ?? 0) * 1.5;
  const soul = (state.specialUpgrades?.soulHarvest ?? 0) * 0.4;
  let mythicNova = 0;
  for (const meta of EXTRA_RELIC_EFFECTS) {
    if (!meta.novaBonusPerLv) continue;
    const lv = state.relics?.[meta.id] ?? 0;
    if (lv > 0) mythicNova += lv * meta.novaBonusPerLv;
  }
  return 1 + relic + volcano + galaxy + soul + mythicNova;
}

export function getGoldenOrbGemReward(state: GameSaveState): number {
  const factionBonus = getFactionDef(state.faction)?.gemBonusPerGolden ?? 0;
  const petBonus = getPetBonuses(state).gemBonus;
  const gearBonus = getGearBonuses(state).gemBonus;
  const pharaoh = state.relics?.pharaohSun ?? 0;
  return (
    1 +
    (state.specialUpgrades?.diamondMagnet ?? 0) +
    (state.specialUpgrades?.holyLight ?? 0) +
    pharaoh +
    factionBonus +
    petBonus +
    gearBonus
  );
}

export function getAutoLightningTapsPerSec(state: GameSaveState): number {
  return Math.max(
    0,
    (state.relics?.thunderCore ?? 0) + (state.relics?.lightningCrown ?? 0) * 2
  );
}

export function getBoosterBonusDurationSec(state: GameSaveState): number {
  return (state.relics?.timeLord ?? 0) * 3;
}

export function getEnergyMagnetMultiplier(state: GameSaveState): number {
  return 1 + (state.specialUpgrades.energyMagnet ?? 0) * 0.2;
}

export function getAuraTapMultiplier(state: GameSaveState): number {
  const base = 1 + (state.specialUpgrades.auraPower ?? 0) * 0.25;
  const echo = 1 + (state.specialUpgrades.tapEcho ?? 0) * 0.2;
  const totalGens = Object.values(state.generators ?? {}).reduce((a, b) => a + b, 0);
  const sync = 1 + totalGens * ((state.specialUpgrades.helperSync ?? 0) * 0.02);
  const amp = Math.pow(1.22, Math.min(180, state.specialUpgrades?.auraAmplifier ?? 0));
  const wrath = Math.pow(1.28, Math.min(160, state.specialUpgrades?.demonWrath ?? 0));
  const monarch = Math.pow(2.5, Math.min(100, state.relics?.voidMonarch ?? 0));
  const horn = Math.pow(3.5, Math.min(80, state.relics?.demonHorn ?? 0));
  const dragon = Math.pow(2.2, Math.min(80, state.relics?.dragonHeart ?? 0));
  const titan = Math.pow(5, Math.min(50, state.relics?.titanGauntlet ?? 0));
  let mythicTap = 1;
  for (const meta of EXTRA_RELIC_EFFECTS) {
    if (!meta.tapBase) continue;
    const lv = state.relics?.[meta.id] ?? 0;
    if (lv > 0) mythicTap *= Math.pow(meta.tapBase, Math.min(25, lv));
  }
  const factionTap = getFactionDef(state.faction)?.tapMult ?? 1;
  const petTap = getPetBonuses(state).tapMult;
  const gearTap = getGearBonuses(state).tapMult;
  const total =
    base * echo * sync * amp * wrath * monarch * horn * dragon * titan * mythicTap * factionTap * petTap * gearTap;
  return Number.isFinite(total) ? total : 1e250;
}

export function getAutoSpeedMultiplier(state: GameSaveState): number {
  const base = 1 + (state.specialUpgrades.autoSpeed ?? 0) * 0.25;
  const relicRing = 1 + (state.relics?.infinityRing ?? 0) * 0.5;
  const vortex = 1 + (state.relics?.vortexEngine ?? 0) * 0.75;
  const cascade = Math.pow(1.18, Math.min(200, state.specialUpgrades?.energyCascade ?? 0));
  const grace = Math.pow(1.28, Math.min(160, state.specialUpgrades?.angelGrace ?? 0));
  const empress = Math.pow(2.2, Math.min(100, state.relics?.solarEmpress ?? 0));
  const halo = Math.pow(3.5, Math.min(80, state.relics?.angelHalo ?? 0));
  const frost = Math.pow(1.6, Math.min(90, state.relics?.frostCrystal ?? 0));
  const emerald = Math.pow(1.8, Math.min(80, state.relics?.emeraldSeed ?? 0));
  const trident = Math.pow(2.8, Math.min(60, state.relics?.oceanTrident ?? 0));
  let mythicCps = 1;
  for (const meta of EXTRA_RELIC_EFFECTS) {
    if (!meta.cpsBase) continue;
    const lv = state.relics?.[meta.id] ?? 0;
    if (lv > 0) mythicCps *= Math.pow(meta.cpsBase, Math.min(25, lv));
  }
  const factionCps = getFactionDef(state.faction)?.cpsMult ?? 1;
  const petCps = getPetBonuses(state).cpsMult;
  const gearCps = getGearBonuses(state).cpsMult;
  const total =
    base *
    relicRing *
    vortex *
    cascade *
    grace *
    empress *
    halo *
    frost *
    emerald *
    trident *
    mythicCps *
    factionCps *
    petCps *
    gearCps;
  return Number.isFinite(total) ? total : 1e250;
}

export function getCooldownMultiplier(state: GameSaveState): number {
  const lv = state.specialUpgrades.cooldownCut ?? 0;
  const timeLord = state.relics?.timeLord ?? 0;
  const frost = state.relics?.frostCrystal ?? 0;
  return Math.max(0.18, 1 - lv * 0.06 - timeLord * 0.05 - frost * 0.03);
}

export function getQuestRewardMultiplier(state: GameSaveState): number {
  const qBase = 1 + (state.specialUpgrades.questBonus ?? 0) * 0.25;
  const vault = 1 + (state.relics?.cosmicVault ?? 0);
  return qBase * vault;
}

export function getLuckyRewardMultiplier(state: GameSaveState): number {
  const lBase = 1 + (state.specialUpgrades.luckyBonus ?? 0) * 0.2;
  const wheelRelic = 1 + (state.relics?.infiniteWheel ?? 0) * 0.4;
  return lBase * wheelRelic;
}

export function getMultiStrikeCount(state: GameSaveState): number {
  return 1 + (state.specialUpgrades.multiStrike ?? 0);
}

export function getCritChancePercent(state: GameSaveState): number {
  const eye = (state.relics?.celestialEye ?? 0) * 10;
  const hornCrit = (state.relics?.demonHorn ?? 0) * 10;
  let mythicCrit = 0;
  for (const meta of EXTRA_RELIC_EFFECTS) {
    if (!meta.critPctPerLv) continue;
    const lv = state.relics?.[meta.id] ?? 0;
    if (lv > 0) mythicCrit += lv * meta.critPctPerLv;
  }
  const factionCrit = getFactionDef(state.faction)?.critBonusPct ?? 0;
  const petCrit = getPetBonuses(state).critBonusPct;
  const gearCrit = getGearBonuses(state).critBonusPct;
  return 5 + (state.specialUpgrades.critChance ?? 0) * 4 + eye + hornCrit + mythicCrit + factionCrit + petCrit + gearCrit;
}

export function getCritMultiplier(state: GameSaveState): number {
  const base = 3 + (state.specialUpgrades.critMult ?? 0) * 1.5;
  const aura = 1 + (state.relics?.rainbowAura ?? 0) * 0.35;
  const pact = 1 + (state.specialUpgrades?.crimsonPact ?? 0) * 0.8;
  const samurai = 1 + (state.relics?.samuraiBlade ?? 0) * 0.6;
  return base * aura * pact * samurai;
}

export function getSuperCritMultiplier(state: GameSaveState): number {
  return (
    2.5 +
    (state.specialUpgrades.hyperCrit ?? 0) * 0.5 +
    (state.relics?.celestialEye ?? 0) * 0.5 +
    (state.relics?.samuraiBlade ?? 0) * 0.4
  );
}

export function getComboHoldSeconds(state: GameSaveState): number {
  return 1.8 + (state.specialUpgrades.comboHold ?? 0) * 0.45;
}

export function getGoldenOrbIntervalSec(state: GameSaveState): number {
  const meteor = state.relics?.meteorRain ?? 0;
  return Math.max(25, 75 - (state.specialUpgrades.goldenRate ?? 0) * 2.5 - meteor * 1.5);
}

export function getGoldenOrbBonusMult(state: GameSaveState): number {
  const meteorMult = 1 + (state.relics?.meteorRain ?? 0) * 0.5;
  const pharaohMult = 1 + (state.relics?.pharaohSun ?? 0);
  return 25 * (1 + (state.specialUpgrades.goldenRate ?? 0) * 0.35) * meteorMult * pharaohMult;
}

export function getComboMultiplier(comboCount: number): number {
  if (comboCount < 5) return 1;
  if (comboCount < 10) return 1.5;
  if (comboCount < 20) return 2;
  if (comboCount < 35) return 3;
  if (comboCount < 55) return 5;
  if (comboCount < 80) return 8;
  if (comboCount < 120) return 12;
  return Math.round((12 + (comboCount - 120) * 0.1) * 10) / 10;
}

export function getPrestigeStarBonusPerStar(state: GameSaveState): number {
  const base = 0.5 + (state.specialUpgrades.starPower ?? 0) * 0.25;
  const lucky = 1 + (state.relics?.luckyStar ?? 0) * 0.3;
  return base * lucky;
}

export function getPrestigeMultiplier(prestigeStars: number, state?: GameSaveState): number {
  const perStar = state ? getPrestigeStarBonusPerStar(state) : 0.5;
  return 1 + Math.max(0, prestigeStars) * perStar;
}

export function getPotentialPrestigeStars(
  runEnergyEarned: number,
  _currentStars: number,
  state?: GameSaveState
): number {
  if (runEnergyEarned < PRESTIGE_MIN_ENERGY) return 0;
  const rush = state ? 1 + (state.specialUpgrades?.prestigeRush ?? 0) * 0.2 : 1;
  const compass = state ? 1 + (state.relics?.starCompass ?? 0) * 0.5 : 1;
  return Math.max(1, Math.floor(Math.sqrt(runEnergyEarned / PRESTIGE_MIN_ENERGY) * rush * compass));
}

export function getTotalCps(state: GameSaveState): number {
  let raw = 0;
  let boostPct = 0;
  for (const def of GENERATORS) {
    const owned = state.generators[def.id] ?? 0;
    if (owned <= 0) continue;
    raw += owned * def.baseCps;
    if (def.boostPercentAll) {
      boostPct += owned * def.boostPercentAll;
    }
  }
  const boostFactor = 1 + boostPct / 100;
  return (
    raw *
    boostFactor *
    getPrestigeMultiplier(state.prestigeStars, state) *
    getEnergyMagnetMultiplier(state) *
    getAutoSpeedMultiplier(state) *
    getDiamondGlobalMultiplier(state)
  );
}

export function getEffectiveTapPower(
  state: GameSaveState,
  isTurboActive = false,
  isAngelBlessActive = false
): number {
  const base = getPowerTierInfo(state.powerTier).power;
  const mult =
    getPrestigeMultiplier(state.prestigeStars, state) *
    getEnergyMagnetMultiplier(state) *
    getAuraTapMultiplier(state) *
    getDiamondGlobalMultiplier(state) *
    (isTurboActive ? 3 : 1) *
    (isAngelBlessActive ? 5 : 1);
  const quantumLv = state.specialUpgrades?.quantumTap ?? 0;
  const cpsAdd = quantumLv > 0 ? getTotalCps(state) * (quantumLv * 0.1) : 0;
  return Math.max(1, Math.round(base * mult + cpsAdd));
}

export function computeTapGain(
  state: GameSaveState,
  comboCount: number,
  isTurboActive: boolean,
  randomRoll: number,
  isAngelBlessActive = false
): TapResult {
  const baseEffective = getEffectiveTapPower(state, isTurboActive, isAngelBlessActive);
  const comboPowMult = 1 + (state.specialUpgrades?.comboPower ?? 0) * 0.15;
  const comboMult = Math.round(getComboMultiplier(comboCount) * comboPowMult * 100) / 100;
  const critPct = getCritChancePercent(state);
  const strikes = getMultiStrikeCount(state);

  let isCrit = false;
  let isSuperCrit = false;
  let critMult = 1;

  if (critPct >= 100) {
    isCrit = true;
    critMult = getCritMultiplier(state);
    const superChance = Math.min(1, (critPct - 100) / 100);
    if (randomRoll < superChance) {
      isSuperCrit = true;
      critMult *= getSuperCritMultiplier(state);
    }
  } else if (randomRoll < critPct / 100) {
    isCrit = true;
    critMult = getCritMultiplier(state);
  }

  const gain = Math.max(1, Math.round(baseEffective * comboMult * critMult * strikes));
  return { gain, isCrit, isSuperCrit, strikes, comboMult };
}

export function computeNovaGain(state: GameSaveState, isTurboActive: boolean): number {
  return Math.round(getEffectiveTapPower(state, isTurboActive) * 40 * getHyperNovaMultiplier(state));
}

export function computeGigaBurstGain(state: GameSaveState, isTurboActive: boolean): number {
  return Math.round(getEffectiveTapPower(state, isTurboActive) * 120 * getHyperNovaMultiplier(state));
}

export function computeStarSurgeGain(state: GameSaveState, isTurboActive: boolean): number {
  return Math.round(getEffectiveTapPower(state, isTurboActive) * 200 * getHyperNovaMultiplier(state));
}

export function computeLightningStormGain(state: GameSaveState, isTurboActive: boolean): number {
  return Math.round(getEffectiveTapPower(state, isTurboActive) * 500 * getHyperNovaMultiplier(state));
}

export function computeMeteorStormGain(state: GameSaveState, isTurboActive: boolean): number {
  return Math.round(getEffectiveTapPower(state, isTurboActive) * 350 * getHyperNovaMultiplier(state));
}

export function computeCosmicRayGain(state: GameSaveState, isTurboActive: boolean): number {
  return Math.round(getEffectiveTapPower(state, isTurboActive) * 1000 * getHyperNovaMultiplier(state));
}

export function computeGodStrikeGain(state: GameSaveState, isTurboActive: boolean): number {
  return Math.round(getEffectiveTapPower(state, isTurboActive) * 2500 * getHyperNovaMultiplier(state));
}

export function computeDemonFuryGain(state: GameSaveState, isTurboActive: boolean): number {
  return Math.round(getEffectiveTapPower(state, isTurboActive) * 5000 * getHyperNovaMultiplier(state));
}

export function computeVolcanoNovaGain(state: GameSaveState, isTurboActive: boolean): number {
  return Math.round(getEffectiveTapPower(state, isTurboActive) * 8000 * getHyperNovaMultiplier(state));
}

export function computeEclipseJudgementGain(state: GameSaveState, isTurboActive: boolean): number {
  return Math.round(getEffectiveTapPower(state, isTurboActive) * 15000 * getHyperNovaMultiplier(state));
}

export function getSkinDef(id: SkinId, powerTier = 0): SkinDef {
  if (id === 'auto') {
    const pal = EVOLUTION_PALETTES[Math.max(0, Math.floor(powerTier)) % EVOLUTION_PALETTES.length];
    return {
      ...SKINS[0],
      palette: pal,
    };
  }
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}

export function isSkinUnlocked(state: GameSaveState, skin: SkinDef): boolean {
  if (state.settings.infiniteMode || (state.settings.infiniteGems && skin.unlockType === 'gems')) return true;
  if (skin.unlockType === 'free') return true;
  if (state.unlockedSkins.includes(skin.id)) return true;
  if (skin.unlockType === 'faction') {
    if (state.faction === 'eclipse') return true;
    return skin.factionLock === state.faction;
  }
  if (skin.unlockType === 'powerTier') return state.powerTier >= skin.unlockValue;
  if (skin.unlockType === 'prestige') return state.prestigeCount >= skin.unlockValue;
  return false;
}

export function checkNewAchievements(state: GameSaveState): string[] {
  const newlyUnlocked: string[] = [];
  for (const ach of ACHIEVEMENTS) {
    if (!state.unlockedAchievements.includes(ach.id) && ach.check(state)) {
      newlyUnlocked.push(ach.id);
    }
  }
  return newlyUnlocked;
}

export function getQuestProgress(state: GameSaveState): { current: number; target: number; complete: boolean } {
  const q = state.activeQuest;
  let value = 0;
  if (q.type === 'taps') value = state.stats.totalTaps - q.baseline;
  else if (q.type === 'crits') value = state.stats.totalCrits - q.baseline;
  else if (q.type === 'gens') value = state.stats.totalGeneratorsBought - q.baseline;
  else if (q.type === 'combo') value = state.stats.bestCombo;
  else if (q.type === 'goldens') value = state.stats.goldenOrbsCaught - q.baseline;
  else if (q.type === 'powers') value = state.powerTier - q.baseline;
  const current = Math.max(0, Math.floor(value));
  return { current, target: q.target, complete: current >= q.target };
}

export function generateNextQuest(level: number, state: GameSaveState): InfiniteQuest {
  const cycle: InfiniteQuest['type'][] = ['taps', 'gens', 'crits', 'powers', 'combo', 'goldens'];
  const type = cycle[(level - 1) % cycle.length];
  const gemReward = Math.max(1, Math.floor(1 + level * 0.5));
  const energyMultReward = 10 + level * 5;

  switch (type) {
    case 'taps': {
      const target = Math.round(80 + level * 55);
      return { level, type, title: `Sferani ${target} marta bosing`, target, baseline: state.stats.totalTaps, gemReward, energyMultReward };
    }
    case 'gens': {
      const target = Math.max(4, Math.round(4 + Math.floor(level * 0.9)));
      return { level, type, title: `${target} ta avto-yordamchi sotib oling`, target, baseline: state.stats.totalGeneratorsBought, gemReward, energyMultReward };
    }
    case 'crits': {
      const target = Math.round(12 + level * 5);
      return { level, type, title: `${target} ta kritik zarba tushiring`, target, baseline: state.stats.totalCrits, gemReward, energyMultReward };
    }
    case 'powers': {
      return { level, type, title: 'Sfera kuchini yana +1 daraja oshiring', target: 1, baseline: state.powerTier, gemReward: gemReward + 1, energyMultReward: energyMultReward + 10 };
    }
    case 'combo': {
      const target = Math.min(350, Math.max(state.stats.bestCombo + 15, 25 + level * 8));
      return { level, type, title: `${target}× uzluksiz komboga yeting`, target, baseline: 0, gemReward, energyMultReward };
    }
    case 'goldens': {
      const target = Math.max(2, Math.floor(1 + level / 3));
      return { level, type, title: `${target} ta Oltin Sferani ushlang`, target, baseline: state.stats.goldenOrbsCaught, gemReward: gemReward + 1, energyMultReward: energyMultReward + 15 };
    }
  }
}

export function computeOfflineEarnings(state: GameSaveState, elapsedSeconds: number): OfflineEarningsInfo | null {
  if (elapsedSeconds < 15) return null;
  const cps = getTotalCps(state);
  if (cps <= 0) return null;
  const clamped = Math.min(elapsedSeconds, MAX_OFFLINE_SECONDS);
  const offlineRate = (0.8 + (state.specialUpgrades?.offlineBoost ?? 0) * 0.25) * (1 + (state.relics?.cosmicVault ?? 0));
  const amount = Math.floor(cps * clamped * offlineRate);
  if (amount <= 0) return null;
  return { elapsedSeconds: clamped, amount };
}

function emptyGenerators(): Record<GeneratorId, number> {
  return {
    particle: 0, ring: 0, generator: 0, turbine: 0, reactor: 0, accelerator: 0,
    drone: 0, solar: 0, laser: 0, neutron: 0, field: 0, blackhole: 0,
    quantum: 0, galaxy: 0, tunnel: 0, pulsar: 0, dyson: 0, universe: 0,
    multiverse: 0, hypercube: 0, chronos: 0, singularity: 0, nebula: 0, quasar: 0,
    darkMatter: 0, astralEngine: 0, eternityCore: 0, omegaRing: 0, alphaSource: 0, infiniteGod: 0,
    celestialGate: 0, voidWeaver: 0, starForger: 0, photonEmpire: 0, titanCore: 0,
    chaosEngine: 0, aetherCrown: 0, zenithSphere: 0, primordialFlame: 0, supremeOne: 0,
    dragonPup: 0, volcanoGate: 0, crimsonCitadel: 0, dragonThrone: 0, angelChoir: 0,
    heavenlyPillar: 0, seraphWing: 0, archangelCore: 0, eclipseAvatar: 0, abyssalGod: 0,
  };
}

function emptySpecials(): Record<SpecialUpgradeId, number> {
  return {
    critChance: 0, critMult: 0, comboHold: 0, goldenRate: 0,
    energyMagnet: 0, multiStrike: 0, starPower: 0,
    autoSpeed: 0, auraPower: 0, cooldownCut: 0, questBonus: 0, luckyBonus: 0,
    tapEcho: 0, hyperCrit: 0, offlineBoost: 0, prestigeRush: 0, helperSync: 0, infiniteGrowth: 0,
    comboPower: 0, auraAmplifier: 0, quantumTap: 0, diamondMagnet: 0, energyCascade: 0, omegaBoost: 0,
    demonWrath: 0, angelGrace: 0, crimsonPact: 0, holyLight: 0, eclipseMastery: 0, soulHarvest: 0,
  };
}

function emptyRelics(): Record<RelicId, number> {
  const map: Record<string, number> = {};
  for (const relic of RELICS) {
    map[relic.id] = 0;
  }
  return map as Record<RelicId, number>;
}

export function redeemPromoCode(
  state: GameSaveState,
  rawCode: string,
  now = Date.now()
): CodeRedeemResult {
  const code = rawCode.trim().toLowerCase();
  if (!code) {
    return {
      ok: false,
      code,
      title: 'Kod kiritilmadi',
      subtitle: 'Iltimos, maxfiy kodni yozing.',
      nextState: state,
    };
  }

  if (code === 'sodiqakazorsiz') {
    const already = state.settings.infiniteGems && state.redeemedCodes.includes(code);
    const unlockedSkins = Array.from(
      new Set<SkinId>([
        ...state.unlockedSkins,
        'cosmos', 'prism', 'diamondVip', 'royalGold', 'divineRainbow',
        'demonLord', 'crimsonDragon', 'obsidianHero', 'angelSeraph', 'goldenAngel', 'divineWhite', 'eclipseHybrid',
        'eternalDiamondSkin', 'dragonEmperor', 'auroraPrism',
      ])
    );
    const nextState: GameSaveState = {
      ...state,
      gems: Math.max(state.gems, 999999),
      vipUnlocked: true,
      unlockedSkins,
      redeemedCodes: state.redeemedCodes.includes(code)
        ? state.redeemedCodes
        : [...state.redeemedCodes, code],
      settings: {
        ...state.settings,
        infiniteGems: true,
      },
      lastSavedAt: now,
    };
    return {
      ok: true,
      alreadyUsed: already,
      code,
      title: already ? 'VIP Olmos allaqachon faol!' : "VIP Kod qabul qilindi: Olmos CHEKSIZ!",
      subtitle: already
        ? 'Barcha olmos kuchlari, petlar, jihozlar, sferalar va kuchaytirgichlar bepul.'
        : 'Endi barcha olmoslar (∞), 80 kuch, 70 pet, 50 jihoz va 110 sfera cheksiz!',
      effect: 'vip_gems',
      nextState,
    };
  }

  if (code === 'cheksiz') {
    const nextState: GameSaveState = {
      ...state,
      redeemedCodes: state.redeemedCodes.includes(code)
        ? state.redeemedCodes
        : [...state.redeemedCodes, code],
      settings: {
        ...state.settings,
        infiniteMode: true,
      },
      lastSavedAt: now,
    };
    return {
      ok: true,
      code,
      title: 'Cheksiz Rejim yoqildi!',
      subtitle: 'Energiya va barcha kuchaytirishlar endi mutlaqo cheksiz!',
      effect: 'infinite_mode',
      nextState,
    };
  }

  if (code === 'oltin') {
    if (state.redeemedCodes.includes(code)) {
      return {
        ok: false,
        alreadyUsed: true,
        code,
        title: 'Bu kod ishlatilgan',
        subtitle: "Har bir bonus kodni bir marta kiritish mumkin.",
        nextState: state,
      };
    }
    const bonus = Math.max(25000, getEffectiveTapPower(state) * 250);
    const nextState: GameSaveState = {
      ...state,
      energy: state.energy + bonus,
      runEnergyEarned: state.runEnergyEarned + bonus,
      lifetimeEnergyEarned: state.lifetimeEnergyEarned + bonus,
      redeemedCodes: [...state.redeemedCodes, code],
      lastSavedAt: now,
    };
    return {
      ok: true,
      code,
      title: "Oltin Sovg'a ochildi!",
      subtitle: `+${formatNumber(bonus)} energiya va 5 ta oltin sfera tushdi!`,
      effect: 'golden_bonus',
      nextState,
    };
  }

  if (code === 'yulduz') {
    if (state.redeemedCodes.includes(code)) {
      return {
        ok: false,
        alreadyUsed: true,
        code,
        title: 'Bu kod ishlatilgan',
        subtitle: "Har bir bonus kodni bir marta kiritish mumkin.",
        nextState: state,
      };
    }
    const nextState: GameSaveState = {
      ...state,
      prestigeStars: state.prestigeStars + 5,
      redeemedCodes: [...state.redeemedCodes, code],
      lastSavedAt: now,
    };
    return {
      ok: true,
      code,
      title: '+5 Doimiy Yulduz!',
      subtitle: 'Barcha daromad va zarbalaringiz abadiy kuchaydi!',
      effect: 'stars_bonus',
      nextState,
    };
  }

  return {
    ok: false,
    code,
    title: "Noto'g'ri kod",
    subtitle: "Kod topilmadi. Tekshirib qaytadan kiriting.",
    nextState: state,
  };
}

export function applyPrestige(state: GameSaveState, now = Date.now()): GameSaveState {
  const gainStars = state.settings.infiniteMode
    ? Math.max(5, getPotentialPrestigeStars(state.runEnergyEarned, state.prestigeStars, state))
    : getPotentialPrestigeStars(state.runEnergyEarned, state.prestigeStars, state);
  if (gainStars <= 0) return state;

  return {
    ...state,
    energy: state.settings.infiniteMode ? state.energy : 0,
    runEnergyEarned: 0,
    powerTier: 0,
    prestigeStars: state.prestigeStars + gainStars,
    prestigeCount: state.prestigeCount + 1,
    generators: emptyGenerators(),
    lastSavedAt: now,
  };
}

export function createInitialState(now = Date.now()): GameSaveState {
  return {
    version: 6,
    energy: 0,
    runEnergyEarned: 0,
    lifetimeEnergyEarned: 0,
    powerTier: 0,
    gems: 0,
    gemTapProgress: 0,
    prestigeStars: 0,
    prestigeCount: 0,
    generators: emptyGenerators(),
    specialUpgrades: emptySpecials(),
    relics: emptyRelics(),
    ownedPets: [],
    equippedPets: [],
    ownedGear: [],
    redeemedCodes: [],
    vipUnlocked: false,
    faction: 'neutral',
    unlockedAchievements: [],
    claimedAchievements: [],
    unlockedSkins: ['auto', 'bronze'],
    selectedSkin: 'auto',
    activeQuest: {
      level: 1,
      type: 'taps',
      title: 'Sferani 100 marta bosing',
      target: 100,
      baseline: 0,
      gemReward: 1,
      energyMultReward: 10,
    },
    nextFreeSpinAt: 0,
    stats: {
      totalTaps: 0, totalCrits: 0, bestCombo: 0, totalGeneratorsBought: 0,
      novasTriggered: 0, goldenOrbsCaught: 0, spinsCompleted: 0, questsCompleted: 0, playTimeSec: 0,
    },
    settings: { soundEnabled: true, vibrationEnabled: true, infiniteMode: false, infiniteGems: false },
    lastSavedAt: now,
  };
}

export function hydrateState(raw: string | null | undefined, now = Date.now()): GameSaveState {
  const base = createInitialState(now);
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw) as Partial<GameSaveState>;
    if (!parsed || typeof parsed !== 'object') return base;

    const safeNum = (v: unknown, fallback = 0) =>
      typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback;

    const gens = emptyGenerators();
    for (const key of Object.keys(gens) as GeneratorId[]) {
      gens[key] = Math.floor(safeNum(parsed.generators?.[key]));
    }
    const specials = emptySpecials();
    for (const key of Object.keys(specials) as SpecialUpgradeId[]) {
      specials[key] = Math.floor(safeNum(parsed.specialUpgrades?.[key]));
    }
    const relics = emptyRelics();
    for (const key of Object.keys(relics) as RelicId[]) {
      relics[key] = Math.floor(safeNum(parsed.relics?.[key]));
    }

    const validPetIds = new Set<string>(PETS.map((p) => p.id));
    const ownedPets = Array.isArray(parsed.ownedPets)
      ? Array.from(
          new Set(
            parsed.ownedPets.filter(
              (id): id is PetId => typeof id === 'string' && validPetIds.has(id)
            )
          )
        )
      : [];
    const ownedSet = new Set(ownedPets);
    const equippedPets = Array.isArray(parsed.equippedPets)
      ? Array.from(
          new Set(
            parsed.equippedPets.filter(
              (id): id is PetId => typeof id === 'string' && ownedSet.has(id as PetId)
            )
          )
        ).slice(0, MAX_EQUIPPED_PETS)
      : [];

    const validGearIds = new Set<string>(GEAR.map((g) => g.id));
    const ownedGear = Array.isArray(parsed.ownedGear)
      ? Array.from(
          new Set(
            parsed.ownedGear.filter(
              (id): id is GearId => typeof id === 'string' && validGearIds.has(id)
            )
          )
        )
      : [];

    return {
      ...base,
      energy: safeNum(parsed.energy),
      runEnergyEarned: safeNum(parsed.runEnergyEarned),
      lifetimeEnergyEarned: safeNum(parsed.lifetimeEnergyEarned),
      powerTier: Math.floor(safeNum(parsed.powerTier)),
      gems: Math.floor(safeNum(parsed.gems)),
      gemTapProgress: Math.floor(safeNum(parsed.gemTapProgress)),
      prestigeStars: Math.floor(safeNum(parsed.prestigeStars)),
      prestigeCount: Math.floor(safeNum(parsed.prestigeCount)),
      generators: gens,
      specialUpgrades: specials,
      relics,
      ownedPets,
      equippedPets,
      ownedGear,
      redeemedCodes: Array.isArray(parsed.redeemedCodes)
        ? parsed.redeemedCodes.filter((c): c is string => typeof c === 'string')
        : [],
      vipUnlocked: Boolean(parsed.vipUnlocked),
      faction:
        parsed.faction === 'demon' ||
        parsed.faction === 'angel' ||
        parsed.faction === 'eclipse' ||
        parsed.faction === 'neutral'
          ? parsed.faction
          : 'neutral',
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements.filter((id): id is string => typeof id === 'string')
        : [],
      claimedAchievements: Array.isArray(parsed.claimedAchievements)
        ? parsed.claimedAchievements.filter((id): id is string => typeof id === 'string')
        : [],
      unlockedSkins: Array.isArray(parsed.unlockedSkins)
        ? Array.from(new Set(['auto', ...parsed.unlockedSkins.filter((id): id is SkinId => SKINS.some((s) => s.id === id))]))
        : ['auto', 'bronze'],
      selectedSkin:
        typeof parsed.selectedSkin === 'string' && SKINS.some((s) => s.id === parsed.selectedSkin)
          ? (parsed.selectedSkin as SkinId)
          : 'auto',
      activeQuest:
        parsed.activeQuest && typeof parsed.activeQuest.level === 'number' && typeof parsed.activeQuest.title === 'string'
          ? parsed.activeQuest
          : base.activeQuest,
      nextFreeSpinAt: safeNum(parsed.nextFreeSpinAt, 0),
      stats: {
        totalTaps: Math.floor(safeNum(parsed.stats?.totalTaps)),
        totalCrits: Math.floor(safeNum(parsed.stats?.totalCrits)),
        bestCombo: Math.floor(safeNum(parsed.stats?.bestCombo)),
        totalGeneratorsBought: Math.floor(safeNum(parsed.stats?.totalGeneratorsBought)),
        novasTriggered: Math.floor(safeNum(parsed.stats?.novasTriggered)),
        goldenOrbsCaught: Math.floor(safeNum(parsed.stats?.goldenOrbsCaught)),
        spinsCompleted: Math.floor(safeNum(parsed.stats?.spinsCompleted)),
        questsCompleted: Math.floor(safeNum(parsed.stats?.questsCompleted)),
        playTimeSec: safeNum(parsed.stats?.playTimeSec),
      },
      settings: {
        soundEnabled: typeof parsed.settings?.soundEnabled === 'boolean' ? parsed.settings.soundEnabled : true,
        vibrationEnabled: typeof parsed.settings?.vibrationEnabled === 'boolean' ? parsed.settings.vibrationEnabled : true,
        infiniteMode: typeof parsed.settings?.infiniteMode === 'boolean' ? parsed.settings.infiniteMode : false,
        infiniteGems: typeof parsed.settings?.infiniteGems === 'boolean' ? parsed.settings.infiniteGems : false,
      },
      lastSavedAt: safeNum(parsed.lastSavedAt, now),
    };
  } catch {
    return base;
  }
}

export function serializeState(state: GameSaveState): string {
  return JSON.stringify(state);
}

/**
 * Returns true if the player has earned any real progress beyond a fresh 0-start save.
 */
export function hasSaveProgress(state: GameSaveState): boolean {
  return (
    state.stats.totalTaps > 0 ||
    state.energy > 0 ||
    state.lifetimeEnergyEarned > 0 ||
    state.gems > 0 ||
    state.powerTier > 0 ||
    state.prestigeStars > 0 ||
    state.prestigeCount > 0 ||
    state.ownedPets.length > 0 ||
    state.ownedGear.length > 0 ||
    state.vipUnlocked ||
    state.settings.infiniteMode ||
    state.settings.infiniteGems ||
    Object.values(state.generators).some((v) => v > 0) ||
    Object.values(state.specialUpgrades).some((v) => v > 0) ||
    Object.values(state.relics).some((v) => v > 0)
  );
}

/**
 * Strips zero-valued map entries so backup codes and download snapshot URLs stay tiny.
 * hydrateState() restores every omitted key cleanly to its default 0 value.
 */
export function compactSerializeState(state: GameSaveState): string {
  const stripZeros = (obj: Record<string, number>): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v > 0) out[k] = v;
    }
    return out;
  };
  return JSON.stringify({
    ...state,
    generators: stripZeros(state.generators),
    specialUpgrades: stripZeros(state.specialUpgrades),
    relics: stripZeros(state.relics),
  });
}
