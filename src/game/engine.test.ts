import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS,
  BOOSTERS,
  FACTIONS,
  GEAR,
  GEMS_EVERY_N_TAPS,
  GENERATORS,
  LEGACY_SAVE_STORAGE_KEYS,
  MAX_EQUIPPED_PETS,
  PETS,
  RELICS,
  SAVE_STORAGE_KEY,
  SKINS,
  SPECIAL_UPGRADES,
} from './data';
import {
  applyPrestige,
  buyGear,
  buyPet,
  checkNewAchievements,
  compactSerializeState,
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
  getBoosterGemCost,
  getBulkGeneratorCost,
  getBulkRelicCost,
  getBulkSpecialUpgradeCost,
  getComboMultiplier,
  getCooldownMultiplier,
  getCritChancePercent,
  getDiamondGlobalMultiplier,
  getDiamondStoreCounts,
  getEffectiveTapPower,
  getEnergyToGemCost,
  getGearBonuses,
  getGeneratorCost,
  getGoldenOrbGemReward,
  getPetBonuses,
  getPotentialPrestigeStars,
  getPowerTierGemReward,
  getPowerTierInfo,
  getQuestProgress,
  getRelicCost,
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
} from './engine';
import {
  buildLauncherUrlWithSave,
  buildUniversalLauncherHtml,
  decodeSaveSnapshot,
  encodeSaveSnapshot,
  extractSaveFromHash,
  injectEmbeddedSaveIntoHtml,
} from '../utils/downloadApp';

test('no hell, devil, blood, or negative forbidden words appear in catalog names/descriptions', () => {
  const forbidden = ['jahannam', 'shayton', 'qonli', 'qurbongoh', 'lucifer', 'qiyomat', 'hell', 'devil', 'blood'];
  const allTexts: string[] = [
    ...FACTIONS.flatMap((x) => [x.name, x.subtitle, x.bonusDesc]),
    ...GENERATORS.flatMap((x) => [x.name, x.desc]),
    ...SPECIAL_UPGRADES.flatMap((x) => [x.name, x.desc]),
    ...RELICS.flatMap((x) => [x.name, x.desc]),
    ...PETS.flatMap((x) => [x.name, x.desc]),
    ...GEAR.flatMap((x) => [x.name, x.desc]),
    ...BOOSTERS.flatMap((x) => [x.name, x.shortDesc]),
    ...SKINS.flatMap((x) => [x.name, x.desc]),
    ...ACHIEVEMENTS.flatMap((x) => [x.name, x.desc]),
  ];
  for (const text of allTexts) {
    const low = text.toLowerCase();
    for (const bad of forbidden) {
      assert.equal(new RegExp(`\\b${bad}\\b`, 'i').test(low), false, `Forbidden word "${bad}" found in: "${text}"`);
    }
  }
});

test('auto skin changes sphere color on every power tier upgrade', () => {
  const c0 = getSkinDef('auto', 0).palette.mid;
  const c1 = getSkinDef('auto', 1).palette.mid;
  const c2 = getSkinDef('auto', 2).palette.mid;
  const c3 = getSkinDef('auto', 3).palette.mid;
  assert.notEqual(c0, c1);
  assert.notEqual(c1, c2);
  assert.notEqual(c2, c3);
});

test('hardcore power evolution ladder scales 1 -> 2 -> 10 with brutal costs and rare gem rewards', () => {
  assert.equal(getPowerTierInfo(0).power, 1);
  assert.equal(getPowerTierInfo(0).nextPower, 2);
  assert.equal(getPowerTierInfo(0).nextCost, 250);
  assert.equal(getPowerTierInfo(1).power, 2);
  assert.equal(getPowerTierInfo(1).nextPower, 10);
  assert.equal(getPowerTierInfo(1).nextCost, 3500);
  assert.ok(getPowerTierInfo(20).power > 1e12);
  assert.ok(getPowerTierInfo(20).nextCost > 1e24);
  assert.equal(getPowerTierGemReward(1), 1);
  assert.equal(getPowerTierGemReward(10), 5);
  assert.equal(GEMS_EVERY_N_TAPS, 250);
});

test('formatNumber handles massive numbers and Infinity', () => {
  assert.equal(formatNumber(999), '999');
  assert.equal(formatNumber(1200), '1.2K');
  assert.equal(formatNumber(1.5e33), '1.5Dc');
  assert.ok(formatNumber(1e80).includes('e'));
  assert.equal(formatNumber(Infinity), '∞');
});

test('expanded diamond store equals EXACTLY 300 items (80 relics + 70 pets + 100 gem skins + 50 gear)', () => {
  assert.equal(FACTIONS.length, 3);
  assert.equal(GENERATORS.length, 50);
  assert.equal(SPECIAL_UPGRADES.length, 30);
  assert.equal(RELICS.length, 80);
  assert.equal(PETS.length, 70);
  assert.equal(GEAR.length, 50);
  assert.equal(BOOSTERS.length, 16);
  assert.equal(SKINS.length, 110);
  assert.equal(ACHIEVEMENTS.length, 77);

  const counts = getDiamondStoreCounts();
  assert.equal(counts.relics, 80);
  assert.equal(counts.pets, 70);
  assert.equal(counts.skins, 100);
  assert.equal(counts.gear, 50);
  assert.equal(counts.total, 300, `Expected exactly 300 diamond items, got ${counts.total}`);

  const state = createInitialState(1000);
  state.generators.turbine = 2;
  state.generators.dyson = 1;
  state.generators.universe = 1;
  state.generators.infiniteGod = 1;
  state.generators.supremeOne = 1;
  state.specialUpgrades.autoSpeed = 4;
  assert.ok(getTotalCps(state) > 1e30);

  state.specialUpgrades.auraPower = 4;
  state.specialUpgrades.cooldownCut = 5;
  assert.ok(Math.abs(getCooldownMultiplier(state) - 0.7) < 0.001);

  assert.equal(getGeneratorCost('particle', 0), 420);
  assert.equal(getBulkGeneratorCost('particle', 0, 'max', 0, true).count, 100);
  assert.ok(getBulkSpecialUpgradeCost('auraPower', 0, 10, false) > getBulkSpecialUpgradeCost('auraPower', 0, 1, false));
  assert.equal(getBulkSpecialUpgradeCost('auraPower', 0, 10, true), 0);
  assert.ok(getBulkRelicCost('diamondCrown', 0, 10, false) > getRelicCost('diamondCrown', 0));
  assert.equal(getBulkRelicCost('diamondCrown', 0, 10, true), 0);

  assert.equal(computeNovaGain(state, false), 80);
  assert.equal(computeGigaBurstGain(state, false), 240);
  assert.equal(computeStarSurgeGain(state, false), 400);
  assert.equal(computeCosmicRayGain(state, false), 2000);
  assert.equal(computeGodStrikeGain(state, false), 5000);
  state.relics.hyperNova = 1;
  assert.equal(computeGodStrikeGain(state, false), 8000);
});

test('pet system buys with diamonds, enforces max 5 equipped, applies x2 equipped bonuses, and persists', () => {
  let state = createInitialState(1000);
  state.gems = 10; // not enough for sparkFox (15)
  state = buyPet(state, 'sparkFox');
  assert.equal(state.ownedPets.length, 0);

  state.gems = 500;
  state = buyPet(state, 'sparkFox'); // 15 gems
  assert.equal(state.gems, 485);
  assert.deepEqual(state.ownedPets, ['sparkFox']);
  assert.deepEqual(state.equippedPets, ['sparkFox']);

  // Equipped sparkFox gives x2 of 0.15 = +0.30 tapMult -> 1.3
  assert.ok(Math.abs(getPetBonuses(state).tapMult - 1.3) < 0.001);

  // Unequip gives x1 passive = +0.15 tapMult -> 1.15
  state = toggleEquipPet(state, 'sparkFox');
  assert.equal(state.equippedPets.length, 0);
  assert.ok(Math.abs(getPetBonuses(state).tapMult - 1.15) < 0.001);

  // Equip 6 owned pets -> max 5 active
  const ids = ['sparkFox', 'aquaTurtle', 'leafSprite', 'cloudBunny', 'emberCat', 'crystalOwl'] as const;
  for (const id of ids) {
    state = buyPet(state, id);
  }
  state = toggleEquipPet(state, 'sparkFox');
  assert.equal(state.equippedPets.length, MAX_EQUIPPED_PETS);
  assert.ok(state.equippedPets.includes('sparkFox'));
  // Unequipping crystalOwl drops from 5 to 4
  state = toggleEquipPet(state, 'crystalOwl');
  assert.equal(state.equippedPets.length, 4);
  // Re-equipping crystalOwl restores to max 5
  state = toggleEquipPet(state, 'crystalOwl');
  assert.equal(state.equippedPets.length, MAX_EQUIPPED_PETS);

  // Hydration preserves pets & gemTapProgress
  state.gemTapProgress = 17;
  const loaded = hydrateState(serializeState(state), 2000);
  assert.equal(loaded.ownedPets.length, 6);
  assert.equal(loaded.equippedPets.length, MAX_EQUIPPED_PETS);
  assert.equal(loaded.gemTapProgress, 17);
});

test('combo, super-crit, prestige, quests, achievements, offline, and hydration', () => {
  assert.ok(getComboMultiplier(200) >= 20);
  const state = createInitialState(1000);
  state.powerTier = 2;
  state.specialUpgrades.critChance = 30;
  const tap = computeTapGain(state, 1, false, 0.05);
  assert.equal(tap.isSuperCrit, true);

  state.runEnergyEarned = 5_000_000;
  assert.equal(getPotentialPrestigeStars(state.runEnergyEarned, 0, state), 1);
  state.specialUpgrades.prestigeRush = 5;
  assert.equal(getPotentialPrestigeStars(state.runEnergyEarned, 0, state), 2);
  const after = applyPrestige(state, 2000);
  assert.equal(after.prestigeStars, 2);

  const q2 = generateNextQuest(2, after);
  assert.equal(q2.level, 2);
  assert.equal(getQuestProgress(after).complete, false);

  after.stats.totalTaps = 10;
  after.powerTier = 1;
  assert.ok(checkNewAchievements(after).includes('tap_10'));

  after.generators.particle = 10;
  assert.ok(computeOfflineEarnings(after, 100) !== null);

  after.generators.dyson = 2;
  const hydrated = hydrateState(serializeState(after), 5000);
  assert.equal(hydrated.generators.dyson, 2);
  assert.equal(hydrated.selectedSkin, 'auto');
});

test('promo code sodiqakazorsiz unlocks infinite diamonds, new relics, and VIP skins', () => {
  const initial = createInitialState(1000);
  assert.equal(hasInfiniteGems(initial), false);

  const bad = redeemPromoCode(initial, 'wrongcode', 1500);
  assert.equal(bad.ok, false);

  const res = redeemPromoCode(initial, '  SoDiQaKaZoRsIz  ', 2000);
  assert.equal(res.ok, true);
  assert.equal(res.effect, 'vip_gems');
  assert.equal(hasInfiniteGems(res.nextState), true);
  assert.equal(res.nextState.vipUnlocked, true);
  assert.ok(res.nextState.unlockedSkins.includes('eternalDiamondSkin'));

  const vipSkin = SKINS.find((s) => s.id === 'diamondVip')!;
  assert.equal(isSkinUnlocked(res.nextState, vipSkin), true);

  res.nextState.relics.diamondCrown = 2; // x2.25
  res.nextState.relics.godModeCore = 3; // x8
  res.nextState.relics.eternalDiamond = 1; // x12
  assert.ok(Math.abs(getDiamondGlobalMultiplier(res.nextState) - 216) < 0.01);
  assert.ok(computeLightningStormGain(res.nextState, false) > computeMeteorStormGain(res.nextState, false));

  const loaded = hydrateState(serializeState(res.nextState), 3000);
  assert.equal(loaded.settings.infiniteGems, true);
  assert.equal(loaded.relics.eternalDiamond, 1);
  assert.equal(loaded.vipUnlocked, true);
});

test('balanced Demon, Angel, and Hybrid factions unlock skins, boost stats, and persist', () => {
  const base = createInitialState(1000);
  const demon = selectFaction(base, 'demon');
  assert.equal(demon.faction, 'demon');
  assert.equal(demon.selectedSkin, 'demonLord');
  assert.ok(demon.unlockedSkins.includes('demonLord'));
  assert.equal(getCritChancePercent(demon), 13); // 5% base + 8% demon
  assert.ok(computeEclipseJudgementGain(demon, false) > computeVolcanoNovaGain(demon, false));
  assert.ok(computeVolcanoNovaGain(demon, false) > computeDemonFuryGain(demon, false));

  const angel = selectFaction(base, 'angel');
  assert.equal(angel.faction, 'angel');
  assert.equal(angel.selectedSkin, 'angelSeraph');
  assert.equal(getGoldenOrbGemReward(angel), 3); // 1 base + 2 angel
  assert.equal(getEffectiveTapPower(angel, false, true), 6); // round(1 * 1.15 * 5) = 6

  const hybrid = selectFaction(base, 'eclipse');
  assert.equal(hybrid.faction, 'eclipse');
  assert.ok(hybrid.unlockedSkins.includes('demonLord'));
  assert.ok(hybrid.unlockedSkins.includes('angelSeraph'));
  assert.ok(hybrid.unlockedSkins.includes('eclipseHybrid'));
  assert.ok(checkNewAchievements(hybrid).includes('faction_demon'));
  assert.ok(checkNewAchievements(hybrid).includes('faction_angel'));

  const loaded = hydrateState(serializeState(hybrid), 5000);
  assert.equal(loaded.faction, 'eclipse');
  assert.equal(loaded.selectedSkin, 'eclipseHybrid');
});

test('all 16 boosters cost diamonds, gear discounts up to 50%, and mythic relics scale properly', () => {
  let state = createInitialState(1000);
  // Fresh player strictly starts at 0 with zero cheats
  assert.equal(state.version, 6);
  assert.equal(state.energy, 0);
  assert.equal(state.gems, 0);
  assert.equal(state.powerTier, 0);
  assert.equal(state.ownedPets.length, 0);
  assert.equal(state.ownedGear.length, 0);
  assert.equal(state.vipUnlocked, false);
  assert.deepEqual(state.unlockedSkins, ['auto', 'bronze']);

  // Every booster has positive diamond cost scaled by power
  for (const b of BOOSTERS) {
    assert.ok(b.gemCost > 0, `Booster ${b.id} missing gemCost`);
    assert.equal(getBoosterGemCost(b.id, state), b.gemCost);
  }
  assert.ok(getBoosterGemCost('eclipseJudgement', state) > getBoosterGemCost('turbo', state));

  // PUBG-style energy-to-gem helper (much pricier in hardcore balance)
  assert.ok(getEnergyToGemCost(250, false) >= 8);
  assert.equal(getEnergyToGemCost(250, true), 0);

  // Buying Gear deducts diamonds, prevents duplicates, boosts stats, and discounts boosters (capped at 50%)
  state.gems = 10;
  assert.equal(buyGear(state, 'bronzeDagger').ownedGear.length, 0); // unaffordable (25)

  state.gems = 100000;
  state = buyGear(state, 'eclipseExcalibur'); // 3200, -5% discount
  assert.equal(state.ownedGear.length, 1);
  assert.equal(state.gems, 96800);
  assert.equal(buyGear(state, 'eclipseExcalibur').ownedGear.length, 1); // no duplicate
  assert.ok(getGearBonuses(state).tapMult > 12);
  assert.equal(getGearBonuses(state).boosterDiscountPct, 5);
  assert.equal(getBoosterGemCost('godStrike', state), 95); // 100 * 0.95 = 95

  // Buy all 50 gear -> discount caps at 50%
  for (const g of GEAR) {
    state = buyGear(state, g.id);
  }
  assert.equal(state.ownedGear.length, 50);
  assert.equal(getGearBonuses(state).boosterDiscountPct, 50);
  assert.equal(getBoosterGemCost('eclipseJudgement', state), 125); // 250 * 0.50 = 125

  // Mythic relic scaling (supremeRelic = x30 global, +600% nova)
  state.relics.supremeRelic = 1;
  assert.ok(getDiamondGlobalMultiplier(state) >= 30);

  // Infinite gems via sodiqakazorsiz makes boosters free (0)
  const vip = redeemPromoCode(state, 'sodiqakazorsiz', 2000).nextState;
  assert.equal(getBoosterGemCost('eclipseJudgement', vip), 0);

  // Persistence preserves ownedGear, relics, pets, skins, and exact level across reload
  vip.powerTier = 7;
  const reloaded = hydrateState(serializeState(vip), 5000);
  assert.equal(reloaded.powerTier, 7);
  assert.equal(reloaded.ownedGear.length, 50);
  assert.equal(reloaded.relics.supremeRelic, 1);
  assert.equal(reloaded.settings.infiniteGems, true);
});

test('v2 save key wipes legacy v1, detects progress, compacts save, and round-trips download snapshot', () => {
  assert.equal(SAVE_STORAGE_KEY, 'sfera_kuch_save_v2');
  assert.ok(LEGACY_SAVE_STORAGE_KEYS.includes('sfera_kuch_save_v1'));

  const fresh = createInitialState(1000);
  assert.equal(hasSaveProgress(fresh), false);

  let progressed = createInitialState(1000);
  progressed.energy = 12345;
  progressed.gems = 420;
  progressed.powerTier = 6;
  progressed.generators.turbine = 3;
  progressed.relics.diamondCrown = 2;
  progressed = buyPet(progressed, 'sparkFox');
  progressed = buyGear(progressed, 'bronzeDagger');
  progressed.activeQuest.title = "Sferani o‘n marta bosing";
  assert.equal(hasSaveProgress(progressed), true);

  const full = serializeState(progressed);
  const compact = compactSerializeState(progressed);
  assert.ok(compact.length < full.length, 'Compact save should be smaller than full JSON');

  const code = encodeSaveSnapshot(compact);
  assert.ok(code.startsWith('SK1_'));
  assert.equal(decodeSaveSnapshot(''), null);
  assert.equal(decodeSaveSnapshot('SK1_!!!invalid!!!'), null);
  assert.equal(decodeSaveSnapshot('not-json'), null);

  const decodedFromCode = decodeSaveSnapshot(code);
  assert.ok(decodedFromCode);
  const fromCodeState = hydrateState(decodedFromCode, 2000);
  assert.equal(fromCodeState.powerTier, 6);
  assert.equal(fromCodeState.gems, progressed.gems);
  assert.equal(fromCodeState.generators.turbine, 3);
  assert.equal(fromCodeState.relics.diamondCrown, 2);
  assert.ok(fromCodeState.ownedPets.includes('sparkFox'));
  assert.ok(fromCodeState.ownedGear.includes('bronzeDagger'));
  assert.equal(fromCodeState.activeQuest.title, "Sferani o‘n marta bosing");

  // Also works with raw JSON backup file content
  const decodedFromJson = decodeSaveSnapshot(compact);
  assert.ok(decodedFromJson);
  assert.equal(hydrateState(decodedFromJson, 2000).powerTier, 6);

  // URL hash round-trip for universal downloaded HTML launcher
  const built = buildLauncherUrlWithSave('https://example.com/', compact);
  assert.equal(built.embedded, true);
  assert.ok(built.url.includes('#sferasave='));
  const html = buildUniversalLauncherHtml(built.url, built.embedded);
  assert.ok(html.includes('saqlangan barcha darajalaringiz'));

  const hashPart = built.url.slice(built.url.indexOf('#'));
  const extracted = extractSaveFromHash(hashPart);
  assert.ok(extracted);
  const hydratedHash = hydrateState(extracted, 3000);
  assert.equal(hydratedHash.powerTier, 6);
  assert.ok(hydratedHash.ownedGear.includes('bronzeDagger'));
  assert.ok(hydratedHash.ownedPets.includes('sparkFox'));

  // Standalone offline HTML embedded save injection & escaping
  const baseHtml = '<!doctype html><html><head><title>Sfera Kuch</title></head><body><div id="root"></div><script>/*app*/</script></body></html>';
  const withSave = injectEmbeddedSaveIntoHtml(baseHtml, compact);
  assert.ok(withSave.includes('id="sfera-embedded-save"'));
  assert.ok(withSave.includes('</head>'));
  const scriptMatch = withSave.match(/<script id="sfera-embedded-save" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch);
  const parsedEmbedded = hydrateState(scriptMatch[1], 3000);
  assert.equal(parsedEmbedded.powerTier, 6);

  // Escapes </script> inside player data safely
  const tricky = injectEmbeddedSaveIntoHtml(baseHtml, '{"a":"</script><script>alert(1)"}');
  assert.equal((tricky.match(/<\/script>/gi) ?? []).length, 2); // only embedded tag close + app tag close

  // Re-injecting replaces previous embedded save cleanly
  const stripped = injectEmbeddedSaveIntoHtml(withSave, null);
  assert.equal(stripped.includes('id="sfera-embedded-save"'), false);
});
