export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type PanelTab = 'power' | 'auto' | 'relics' | 'achievements' | 'skins';

export type DiamondFilter = 'all' | 'relics' | 'pets' | 'skins' | 'gear';

export type FactionId = 'neutral' | 'demon' | 'angel' | 'eclipse';

export type BuyMode = 1 | 10 | 100 | 'max';

export type GeneratorId =
  | 'particle'
  | 'ring'
  | 'generator'
  | 'turbine'
  | 'reactor'
  | 'accelerator'
  | 'drone'
  | 'solar'
  | 'laser'
  | 'neutron'
  | 'field'
  | 'blackhole'
  | 'quantum'
  | 'galaxy'
  | 'tunnel'
  | 'pulsar'
  | 'dyson'
  | 'universe'
  | 'multiverse'
  | 'hypercube'
  | 'chronos'
  | 'singularity'
  | 'nebula'
  | 'quasar'
  | 'darkMatter'
  | 'astralEngine'
  | 'eternityCore'
  | 'omegaRing'
  | 'alphaSource'
  | 'infiniteGod'
  | 'celestialGate'
  | 'voidWeaver'
  | 'starForger'
  | 'photonEmpire'
  | 'titanCore'
  | 'chaosEngine'
  | 'aetherCrown'
  | 'zenithSphere'
  | 'primordialFlame'
  | 'supremeOne'
  | 'dragonPup'
  | 'volcanoGate'
  | 'crimsonCitadel'
  | 'dragonThrone'
  | 'angelChoir'
  | 'heavenlyPillar'
  | 'seraphWing'
  | 'archangelCore'
  | 'eclipseAvatar'
  | 'abyssalGod';

export type SpecialUpgradeId =
  | 'critChance'
  | 'critMult'
  | 'comboHold'
  | 'goldenRate'
  | 'energyMagnet'
  | 'multiStrike'
  | 'starPower'
  | 'autoSpeed'
  | 'auraPower'
  | 'cooldownCut'
  | 'questBonus'
  | 'luckyBonus'
  | 'tapEcho'
  | 'hyperCrit'
  | 'offlineBoost'
  | 'prestigeRush'
  | 'helperSync'
  | 'infiniteGrowth'
  | 'comboPower'
  | 'auraAmplifier'
  | 'quantumTap'
  | 'diamondMagnet'
  | 'energyCascade'
  | 'omegaBoost'
  | 'demonWrath'
  | 'angelGrace'
  | 'crimsonPact'
  | 'holyLight'
  | 'eclipseMastery'
  | 'soulHarvest';

export type RelicId =
  | 'diamondCrown'
  | 'thunderCore'
  | 'rainbowAura'
  | 'infinityRing'
  | 'luckyStar'
  | 'timeLord'
  | 'meteorRain'
  | 'godModeCore'
  | 'phoenixWing'
  | 'cosmicVault'
  | 'celestialEye'
  | 'vortexEngine'
  | 'infiniteWheel'
  | 'sferaSovereign'
  | 'astralShield'
  | 'hyperNova'
  | 'solarEmpress'
  | 'voidMonarch'
  | 'eternalFlame'
  | 'grandCreator'
  | 'demonHorn'
  | 'angelHalo'
  | 'volcanoCore'
  | 'heavenFeather'
  | 'darkWing'
  | 'dualSoul'
  // 14 new Diamond Relics (40 core) + 40 mythic catalog relics (total 80)
  | 'dragonHeart'
  | 'samuraiBlade'
  | 'lightningCrown'
  | 'frostCrystal'
  | 'emeraldSeed'
  | 'pharaohSun'
  | 'oceanTrident'
  | 'starCompass'
  | 'neonCircuit'
  | 'galaxyOrb'
  | 'auroraVeil'
  | 'titanGauntlet'
  | 'lunarMirror'
  | 'eternalDiamond'
  | (string & {});

export type PetRarity = 'oddiy' | 'noyob' | 'epik' | 'afsonaviy' | 'ilohiy';

export type PetId =
  | 'sparkFox'
  | 'aquaTurtle'
  | 'leafSprite'
  | 'cloudBunny'
  | 'emberCat'
  | 'crystalOwl'
  | 'goldBee'
  | 'frostWolf'
  | 'shadowPanther'
  | 'rubyHawk'
  | 'jadeDragon'
  | 'thunderTiger'
  | 'solarFalcon'
  | 'lunarDeer'
  | 'cyberBot'
  | 'starJelly'
  | 'sapphireWhale'
  | 'emeraldPhoenix'
  | 'amethystUnicorn'
  | 'plasmaGriffin'
  | 'auroraButterfly'
  | 'diamondPegasus'
  | 'cosmicLion'
  | 'volcanoDragon'
  | 'neonKitsune'
  | 'galaxyShark'
  | 'angelCherub'
  | 'demonWhelp'
  | 'eclipseSovereign'
  | 'eternalCelestial'
  | (string & {});

export interface PetDef {
  id: PetId;
  name: string;
  desc: string;
  symbol: string;
  rarity: PetRarity;
  accent: string;
  gemCost: number;
  tapMultBonus: number;
  cpsMultBonus: number;
  critBonusPct: number;
  gemBonus: number;
}

export type GearSlot = 'qurol' | 'zirh' | 'dubulga' | 'uzuk' | 'qalqon';

export type GearId = string;

export interface GearDef {
  id: GearId;
  name: string;
  desc: string;
  slot: GearSlot;
  symbol: string;
  rarity: PetRarity;
  accent: string;
  gemCost: number;
  tapMultBonus: number;
  cpsMultBonus: number;
  critBonusPct: number;
  gemBonus: number;
  boosterDiscountPct: number;
}

export type BoosterId =
  | 'turbo'
  | 'barrage'
  | 'nova'
  | 'goldenRain'
  | 'timeWarp'
  | 'gigaBurst'
  | 'superCombo'
  | 'starSurge'
  | 'lightningStorm'
  | 'meteorStorm'
  | 'cosmicRay'
  | 'godStrike'
  | 'demonFury'
  | 'angelBless'
  | 'volcanoNova'
  | 'eclipseJudgement';

export type SkinId =
  | 'auto'
  | 'bronze'
  | 'emerald'
  | 'ruby'
  | 'sapphire'
  | 'pearl'
  | 'solar'
  | 'amethyst'
  | 'glacier'
  | 'obsidian'
  | 'plasma'
  | 'prism'
  | 'cosmos'
  | 'aurora'
  | 'volcanoSpark'
  | 'nebula'
  | 'matrix'
  | 'royalGold'
  | 'diamondVip'
  | 'cyberPink'
  | 'sunsetGold'
  | 'voidEclipse'
  | 'crystalMint'
  | 'starlight'
  | 'divineRainbow'
  | 'demonLord'
  | 'crimsonDragon'
  | 'shadowKnight'
  | 'volcanoFlame'
  | 'obsidianHero'
  | 'angelSeraph'
  | 'goldenAngel'
  | 'frostAngel'
  | 'divineWhite'
  | 'eclipseHybrid'
  // 20 new heroic, elemental & cosmic spheres (total 55)
  | 'dragonEmperor'
  | 'cyberSamurai'
  | 'lightningLord'
  | 'iceTitan'
  | 'emeraldForest'
  | 'desertPharaoh'
  | 'oceanKing'
  | 'cosmicWolf'
  | 'starNinja'
  | 'neonDragon'
  | 'plasmaPhoenix'
  | 'goldenEmperor'
  | 'sapphireHero'
  | 'amethystKing'
  | 'volcanoKnight'
  | 'galaxyEye'
  | 'sunCrown'
  | 'lunarSilver'
  | 'auroraPrism'
  | 'eternalDiamondSkin'
  | (string & {});

export interface PowerTierInfo {
  tier: number;
  power: number;
  nextPower: number;
  nextCost: number;
  name: string;
  evolutionStage: number;
}

export interface GeneratorDef {
  id: GeneratorId;
  name: string;
  desc: string;
  baseCost: number;
  growth: number;
  baseCps: number;
  boostPercentAll?: number;
}

export interface SpecialUpgradeDef {
  id: SpecialUpgradeId;
  name: string;
  desc: string;
  baseCost: number;
  growth: number;
  valueLabel: (level: number) => string;
}

export interface RelicDef {
  id: RelicId;
  name: string;
  desc: string;
  baseGemCost: number;
  growth: number;
  accent: string;
  valueLabel: (level: number) => string;
}

export interface BoosterDef {
  id: BoosterId;
  name: string;
  shortDesc: string;
  gemCost: number;
  durationSec: number;
  cooldownSec: number;
  accent: string;
  keyHint: string;
  ultimate?: boolean;
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  gemReward: number;
  check: (state: GameSaveState) => boolean;
}

export interface SkinPalette {
  highlight: string;
  mid: string;
  deep: string;
  edge: string;
  core: string;
  ring: string;
  glow: string;
  particle: string;
  bgTint: string;
}

export interface SkinDef {
  id: SkinId;
  name: string;
  desc: string;
  unlockType: 'free' | 'powerTier' | 'gems' | 'prestige' | 'faction';
  unlockValue: number;
  factionLock?: 'demon' | 'angel' | 'eclipse';
  theme?: 'demon' | 'angel' | 'eclipse';
  palette: SkinPalette;
}

export interface FactionDef {
  id: FactionId;
  name: string;
  shortName: string;
  subtitle: string;
  bonusDesc: string;
  skinId: SkinId;
  accent: string;
  secondary: string;
  tapMult: number;
  cpsMult: number;
  critBonusPct: number;
  gemBonusPerGolden: number;
}

export interface InfiniteQuest {
  level: number;
  type: 'taps' | 'crits' | 'gens' | 'combo' | 'goldens' | 'powers';
  title: string;
  target: number;
  baseline: number;
  gemReward: number;
  energyMultReward: number;
}

export interface WheelReward {
  id: string;
  label: string;
  color: string;
  kind: 'gems' | 'energy' | 'turbo' | 'star' | 'giga';
  amount: number;
}

export interface GameStats {
  totalTaps: number;
  totalCrits: number;
  bestCombo: number;
  totalGeneratorsBought: number;
  novasTriggered: number;
  goldenOrbsCaught: number;
  spinsCompleted: number;
  questsCompleted: number;
  playTimeSec: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  infiniteMode: boolean;
  infiniteGems: boolean;
}

export interface GameSaveState {
  version: number;
  energy: number;
  runEnergyEarned: number;
  lifetimeEnergyEarned: number;
  powerTier: number;
  gems: number;
  gemTapProgress: number;
  prestigeStars: number;
  prestigeCount: number;
  generators: Record<GeneratorId, number>;
  specialUpgrades: Record<SpecialUpgradeId, number>;
  relics: Record<RelicId, number>;
  ownedPets: PetId[];
  equippedPets: PetId[];
  ownedGear: GearId[];
  redeemedCodes: string[];
  vipUnlocked: boolean;
  faction: FactionId;
  unlockedAchievements: string[];
  claimedAchievements: string[];
  unlockedSkins: SkinId[];
  selectedSkin: SkinId;
  activeQuest: InfiniteQuest;
  nextFreeSpinAt: number;
  stats: GameStats;
  settings: GameSettings;
  lastSavedAt: number;
}

export interface CodeRedeemResult {
  ok: boolean;
  alreadyUsed?: boolean;
  code: string;
  title: string;
  subtitle: string;
  effect?: 'vip_gems' | 'infinite_mode' | 'golden_bonus' | 'stars_bonus';
  nextState: GameSaveState;
}

export interface TapResult {
  gain: number;
  isCrit: boolean;
  isSuperCrit: boolean;
  strikes: number;
  comboMult: number;
}

export interface OfflineEarningsInfo {
  elapsedSeconds: number;
  amount: number;
}
