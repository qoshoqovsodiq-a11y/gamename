import type { GearDef, GearSlot, PetDef, PetRarity, RelicDef, SkinDef } from './types';

// Helper for crisp multiplier formatting on Relic cards
const fmtMult = (base: number, lv: number): string => {
  const val = Math.pow(base, Math.min(40, lv));
  if (!Number.isFinite(val) || val >= 1e9) return `×${Math.pow(base, lv).toExponential(1)}`;
  if (val >= 1000) return `×${val.toExponential(1)}`;
  return `×${val.toFixed(val < 10 ? 2 : 1)}`;
};

export interface ExtraRelicMeta {
  id: string;
  tapBase?: number;
  cpsBase?: number;
  globalBase?: number;
  critPctPerLv?: number;
  novaBonusPerLv?: number;
}

// ============================================================
// 70 DIAMOND COMPANION PETS (30 handcrafted + 40 mythic pets)
// ============================================================
const BASE_PETS: PetDef[] = [
  { id: 'sparkFox', name: 'Uchqun Tulki', desc: 'Chaqqon olov tulkisi — zarbani oshiradi.', symbol: '✦', rarity: 'oddiy', accent: '#FB923C', gemCost: 15, tapMultBonus: 0.15, cpsMultBonus: 0.08, critBonusPct: 1, gemBonus: 0 },
  { id: 'aquaTurtle', name: 'Moviy Toshbaqa', desc: 'Barqaror suv qalqoni — avto-kuch beradi.', symbol: '◈', rarity: 'oddiy', accent: '#38BDF8', gemCost: 18, tapMultBonus: 0.08, cpsMultBonus: 0.18, critBonusPct: 0, gemBonus: 0 },
  { id: 'leafSprite', name: 'Zumrad Ruhi', desc: 'Yashil barg ruhi — energiya yig‘adi.', symbol: '✿', rarity: 'oddiy', accent: '#34D399', gemCost: 22, tapMultBonus: 0.12, cpsMultBonus: 0.16, critBonusPct: 1, gemBonus: 0 },
  { id: 'cloudBunny', name: 'Bulut Quyon', desc: 'Tezkor sakrashlar — ritmni kuchaytiradi.', symbol: '☁', rarity: 'oddiy', accent: '#E0F2FE', gemCost: 26, tapMultBonus: 0.18, cpsMultBonus: 0.14, critBonusPct: 2, gemBonus: 0 },
  { id: 'emberCat', name: 'Cho‘g‘ Mushuk', desc: 'Issiq uchqunli hamroh — kritik +2%.', symbol: '☀', rarity: 'oddiy', accent: '#F97316', gemCost: 30, tapMultBonus: 0.22, cpsMultBonus: 0.12, critBonusPct: 2, gemBonus: 0 },
  { id: 'crystalOwl', name: 'Kristal Boyqush', desc: 'Donishmand qush — olmos topishda yordam.', symbol: '◇', rarity: 'noyob', accent: '#67E8F9', gemCost: 42, tapMultBonus: 0.18, cpsMultBonus: 0.25, critBonusPct: 2, gemBonus: 1 },
  { id: 'goldBee', name: 'Oltin Ari', desc: 'Tilla nektar yig‘ib avtoni tezlashtiradi.', symbol: '⬡', rarity: 'noyob', accent: '#FACC15', gemCost: 50, tapMultBonus: 0.2, cpsMultBonus: 0.35, critBonusPct: 1, gemBonus: 0 },
  { id: 'frostWolf', name: 'Muz Bo‘ri', desc: 'Qutb bo‘risi — kuchli sovuq zarbalar.', symbol: '❄', rarity: 'noyob', accent: '#7DD3FC', gemCost: 60, tapMultBonus: 0.35, cpsMultBonus: 0.2, critBonusPct: 3, gemBonus: 0 },
  { id: 'shadowPanther', name: 'Tungi Pantera', desc: 'Tezkor va yashirin kritik zarbalar.', symbol: '☾', rarity: 'noyob', accent: '#A78BFA', gemCost: 72, tapMultBonus: 0.4, cpsMultBonus: 0.22, critBonusPct: 4, gemBonus: 0 },
  { id: 'rubyHawk', name: 'Yoqut Lochin', desc: 'Yuqoridan nishonli kuchli zarba.', symbol: '▲', rarity: 'noyob', accent: '#FB7185', gemCost: 85, tapMultBonus: 0.45, cpsMultBonus: 0.25, critBonusPct: 4, gemBonus: 0 },
  { id: 'jadeDragon', name: 'Jade Ajdaho', desc: 'Sharqiy yashil ajdaho — ulkan uyg‘unlik.', symbol: '◈', rarity: 'epik', accent: '#10B981', gemCost: 110, tapMultBonus: 0.55, cpsMultBonus: 0.55, critBonusPct: 3, gemBonus: 1 },
  { id: 'thunderTiger', name: 'Chaqmoq Yo‘lbars', desc: 'Har zarbada elektr portlashi beradi.', symbol: '⚡', rarity: 'epik', accent: '#FDE047', gemCost: 130, tapMultBonus: 0.72, cpsMultBonus: 0.4, critBonusPct: 5, gemBonus: 0 },
  { id: 'solarFalcon', name: 'Quyosh Burguti', desc: 'Yorqin quyosh nurlari bilan quvvatlaydi.', symbol: '✸', rarity: 'epik', accent: '#FBBF24', gemCost: 155, tapMultBonus: 0.65, cpsMultBonus: 0.65, critBonusPct: 4, gemBonus: 1 },
  { id: 'lunarDeer', name: 'Oy Bug‘usi', desc: 'Tungi oltin nur va sokin oqim.', symbol: '☽', rarity: 'epik', accent: '#C4B5FD', gemCost: 180, tapMultBonus: 0.5, cpsMultBonus: 0.85, critBonusPct: 3, gemBonus: 1 },
  { id: 'cyberBot', name: 'Kiber Robot', desc: 'Soniya ichida million hisoblaydi.', symbol: '⌘', rarity: 'epik', accent: '#22D3EE', gemCost: 210, tapMultBonus: 0.6, cpsMultBonus: 0.95, critBonusPct: 4, gemBonus: 1 },
  { id: 'starJelly', name: 'Yulduz Meduza', desc: 'Kosmik to‘lqinlarni sferaga ulaydi.', symbol: '❂', rarity: 'epik', accent: '#F472B6', gemCost: 245, tapMultBonus: 0.75, cpsMultBonus: 0.8, critBonusPct: 5, gemBonus: 1 },
  { id: 'sapphireWhale', name: 'Safir Kit', desc: 'Ummondek cheksiz energiya zaxirasi.', symbol: '≈', rarity: 'afsonaviy', accent: '#3B82F6', gemCost: 300, tapMultBonus: 0.9, cpsMultBonus: 1.35, critBonusPct: 4, gemBonus: 2 },
  { id: 'emeraldPhoenix', name: 'Zumrad Qaqnus', desc: 'Qayta yonib barcha kuchni oshiradi.', symbol: '❖', rarity: 'afsonaviy', accent: '#34D399', gemCost: 360, tapMultBonus: 1.25, cpsMultBonus: 1.15, critBonusPct: 5, gemBonus: 2 },
  { id: 'amethystUnicorn', name: 'Ametist Yakkashox', desc: 'Sof kristal kuchi va baxt omadi.', symbol: '✧', rarity: 'afsonaviy', accent: '#C084FC', gemCost: 420, tapMultBonus: 1.15, cpsMultBonus: 1.4, critBonusPct: 6, gemBonus: 2 },
  { id: 'plasmaGriffin', name: 'Plazma Grifon', desc: 'Osmon hukmdori — kuchli qanotli zarba.', symbol: '✹', rarity: 'afsonaviy', accent: '#EC4899', gemCost: 490, tapMultBonus: 1.55, cpsMultBonus: 1.25, critBonusPct: 7, gemBonus: 1 },
  { id: 'auroraButterfly', name: 'Yog‘du Kapalak', desc: 'Shimol nuri bilan olmoslarni tortadi.', symbol: '❋', rarity: 'afsonaviy', accent: '#5EEAD4', gemCost: 560, tapMultBonus: 1.2, cpsMultBonus: 1.6, critBonusPct: 5, gemBonus: 3 },
  { id: 'diamondPegasus', name: 'Olmos Pegas', desc: 'Samoviy ot — oltin sferadan ko‘p olmos.', symbol: '◆', rarity: 'afsonaviy', accent: '#7DD3FC', gemCost: 650, tapMultBonus: 1.7, cpsMultBonus: 1.7, critBonusPct: 6, gemBonus: 3 },
  { id: 'cosmicLion', name: 'Koinot Arsloni', desc: 'Yulduzlar qiroli — qudratli ovoz.', symbol: '♛', rarity: 'afsonaviy', accent: '#F59E0B', gemCost: 760, tapMultBonus: 2.1, cpsMultBonus: 1.8, critBonusPct: 8, gemBonus: 2 },
  { id: 'volcanoDragon', name: 'Vulkan Ajdahosi', desc: 'Qaynoq magma zarbasi bilan yorib o‘tadi.', symbol: '▲', rarity: 'afsonaviy', accent: '#EF4444', gemCost: 880, tapMultBonus: 2.6, cpsMultBonus: 1.9, critBonusPct: 9, gemBonus: 2 },
  { id: 'neonKitsune', name: 'Neon Kitsune', desc: 'To‘qqiz dumli yorug‘lik afsonasi.', symbol: '✶', rarity: 'ilohiy', accent: '#F43F5E', gemCost: 1100, tapMultBonus: 3.0, cpsMultBonus: 2.8, critBonusPct: 10, gemBonus: 3 },
  { id: 'galaxyShark', name: 'Galaktika Akulasi', desc: 'Butun tumanlik energiyasini yutadi.', symbol: '➤', rarity: 'ilohiy', accent: '#818CF8', gemCost: 1400, tapMultBonus: 3.6, cpsMultBonus: 3.2, critBonusPct: 10, gemBonus: 3 },
  { id: 'angelCherub', name: 'Kichik Angel', desc: 'Oq-oltin farishta — mo‘l olmos va nur.', symbol: '☼', rarity: 'ilohiy', accent: '#FEF08A', gemCost: 1800, tapMultBonus: 3.5, cpsMultBonus: 4.5, critBonusPct: 8, gemBonus: 5 },
  { id: 'demonWhelp', name: 'Qora Demoncha', desc: 'Qizil-qora qanotli hamroh — super kritik!', symbol: '◆', rarity: 'ilohiy', accent: '#DC2626', gemCost: 1800, tapMultBonus: 5.0, cpsMultBonus: 3.2, critBonusPct: 14, gemBonus: 3 },
  { id: 'eclipseSovereign', name: 'Tutilish Hukmdori', desc: 'Demon + Angel muvozanati — gigant bonus.', symbol: '◐', rarity: 'ilohiy', accent: '#F43F5E', gemCost: 2600, tapMultBonus: 6.5, cpsMultBonus: 6.5, critBonusPct: 15, gemBonus: 5 },
  { id: 'eternalCelestial', name: 'Abadiy Samoviy', desc: 'Eng yuksak afsonaviy pet — mutlaq kuch!', symbol: '♛', rarity: 'ilohiy', accent: '#FDE047', gemCost: 4000, tapMultBonus: 10.0, cpsMultBonus: 10.0, critBonusPct: 20, gemBonus: 8 },
];

const EXTRA_PET_SPECS: Array<[string, string, string, string, PetRarity, string, number, number, number, number, number]> = [
  ['windSparrow', 'Shamol Qushcha', 'Yengil shamol bilan zarbani tezlashtiradi.', '✧', 'oddiy', '#93C5FD', 35, 0.24, 0.18, 2, 0],
  ['coralCrab', 'Marjon Qisqichbaqa', 'Dengiz marjoni — avto-kuch beradi.', '❖', 'oddiy', '#FB7185', 40, 0.16, 0.28, 1, 0],
  ['amberSquirrel', 'Qahrabo Olmaxon', 'Oltin yong‘oq kabi olmos yig‘adi.', '●', 'oddiy', '#F59E0B', 46, 0.22, 0.22, 2, 1],
  ['mossGolem', 'Zumrad Golem', 'Tog‘dek barqaror himoya va avto.', '■', 'oddiy', '#4ADE80', 52, 0.18, 0.34, 1, 0],
  ['skySwallow', 'Osmon Qaldirg‘ochi', 'Yuqori tezlikdagi chaqqon hamroh.', '▲', 'oddiy', '#38BDF8', 58, 0.32, 0.22, 3, 0],
  ['desertGecko', 'Sahro Kaltakesagi', 'Quyosh issig‘ini energiyaga aylantiradi.', '◈', 'oddiy', '#FBBF24', 65, 0.3, 0.28, 2, 0],
  ['pearlSeal', 'Marvarid Tyulen', 'Oq marvarid nuri — sokin daromad.', '○', 'noyob', '#E2E8F0', 95, 0.32, 0.45, 2, 1],
  ['copperBeetle', 'Mis Qo‘ng‘iz', 'Zirhli qalqon — kritik +4%.', '⬡', 'noyob', '#D97706', 108, 0.48, 0.32, 4, 0],
  ['jadePanda', 'Jade Panda', 'Xotirjam kuch va mo‘l energiya.', '◎', 'noyob', '#34D399', 122, 0.4, 0.55, 3, 1],
  ['stormRaven', 'Bo‘ron Qarg‘asi', 'Chaqmoq bilan birga uchuvchi qush.', '◆', 'noyob', '#818CF8', 138, 0.58, 0.42, 5, 0],
  ['sandScorpion', 'Oltin Chayon', 'Aniq va o‘tkir kritik zarbalar.', '✦', 'noyob', '#F59E0B', 155, 0.65, 0.35, 6, 0],
  ['mistLynx', 'Tuman Silovsini', 'Tezkor sakrash — bosish kuchini oshiradi.', '☾', 'noyob', '#A5B4FC', 175, 0.7, 0.45, 5, 1],
  ['glacierBear', 'Muzlik Ayiqi', 'Qutb kuchi — katta avto-oqim.', '❄', 'noyob', '#7DD3FC', 195, 0.55, 0.75, 4, 1],
  ['flameStag', 'Alanga Bug‘usi', 'Olov shoxli oliy hamroh.', '✹', 'noyob', '#F97316', 220, 0.78, 0.62, 5, 1],
  ['prismChameleon', 'Prizma Xameleon', 'Ranglarini o‘zgartirib kuchni oshiradi.', '◐', 'epik', '#2DD4BF', 275, 0.9, 0.95, 6, 1],
  ['cobaltManta', 'Kobalt Manta', 'Koinot ummonida suzuvchi qanotli pet.', '≈', 'epik', '#3B82F6', 310, 0.85, 1.15, 5, 2],
  ['ironRhino', 'Po‘lat Karkidon', 'Har zarbada og‘ir to‘lqin uradi.', '■', 'epik', '#94A3B8', 350, 1.25, 0.9, 7, 1],
  ['neonCheetah', 'Neon Gepard', 'Eng tez bosish ritmi va kritik.', '⚡', 'epik', '#F472B6', 395, 1.4, 0.95, 8, 1],
  ['silverCrane', 'Kumush Turna', 'Sokin parvoz — yuqori avto-kuch.', '☼', 'epik', '#CBD5E1', 445, 1.05, 1.45, 6, 2],
  ['magmaSalamander', 'Magma Salamandra', 'Ichki issiqlikdan ulkan energiya.', '▲', 'epik', '#EA580C', 500, 1.55, 1.15, 8, 1],
  ['starOctopus', 'Yulduz Sakkizoyoq', 'Sakkiz yo‘nalishdan olmos tortadi.', '❂', 'epik', '#A855F7', 560, 1.3, 1.65, 7, 2],
  ['emeraldMantis', 'Zumrad Beshiktervatar', 'Keskin zarbalar — +10% kritik.', '❖', 'epik', '#10B981', 625, 1.85, 1.3, 10, 1],
  ['rubyDragonfly', 'Yoqut Ninachi', 'Olmos nurida charaqlovchi qanotlar.', '✧', 'afsonaviy', '#FB7185', 960, 2.4, 2.1, 9, 3],
  ['azureLeviathan', 'Moviy Leviafan', 'Chuquroq energiya dengizi hukmdori.', '≈', 'afsonaviy', '#0284C7', 1080, 2.2, 2.8, 8, 3],
  ['sunScarab', 'Quyosh Skarabeyi', 'Qadimiy tilla qo‘ng‘iz — olmos koni.', '⬡', 'afsonaviy', '#FACC15', 1220, 2.7, 2.6, 10, 4],
  ['voidPanther', 'Fazo Panterasi', 'Yulduzlar aro chaqmoqdek zarba.', '☾', 'afsonaviy', '#6366F1', 1380, 3.2, 2.5, 12, 3],
  ['crystalGryphon', 'Kristal Grifon', 'Olmos qanotli afsonaviy qo‘riqchi.', '✹', 'afsonaviy', '#67E8F9', 1560, 3.4, 3.1, 11, 4],
  ['thunderDrake', 'Chaqmoq Ajdahocha', 'Har zarbada momaqaldiroq portlaydi.', '⚡', 'afsonaviy', '#FDE047', 1760, 3.9, 3.0, 13, 3],
  ['auroraWolf', 'Yog‘du Bo‘risi', 'Shimol nuri ostida cheksiz ov.', '❄', 'afsonaviy', '#5EEAD4', 1980, 3.8, 3.8, 12, 4],
  ['royalPeacock', 'Shohona Tovus', 'Ming ko‘zli oltin va firuza patlar.', '❋', 'afsonaviy', '#14B8A6', 2220, 4.2, 4.1, 13, 5],
  ['titanMammoth', 'Titan Mamont', 'Yer yuzini titratuvchi ulkan kuch.', '◈', 'ilohiy', '#F59E0B', 3100, 5.8, 5.2, 14, 5],
  ['cometHydra', 'Kometa Gidrasi', 'Uch boshli samoviy qudrat.', '✶', 'ilohiy', '#38BDF8', 3500, 6.4, 6.0, 15, 5],
  ['solarSeraphPet', 'Quyosh Serafimi', 'Oltin qanotli eng pokiza hamroh.', '☼', 'ilohiy', '#FEF08A', 4200, 6.8, 7.6, 15, 7],
  ['crimsonKitsune', 'Alvon Kitsune', 'To‘qqiz olovli dum — yuksak kritik.', '✦', 'ilohiy', '#EF4444', 4700, 8.2, 6.8, 18, 6],
  ['diamondKraken', 'Olmos Kraken', 'Tubsizlikdan cheksiz olmos tortadi.', '❂', 'ilohiy', '#22D3EE', 5400, 8.5, 8.8, 16, 9],
  ['quantumPhoenix', 'Kvant Qaqnusi', 'Har lahzada qayta tug‘iluvchi yadro.', '❖', 'ilohiy', '#C084FC', 6200, 10.5, 9.5, 19, 8],
  ['astralKirin', 'Astral Kirin', 'Samoviy shohning oltin tulpori.', '◇', 'ilohiy', '#F472B6', 7200, 11.8, 11.2, 20, 9],
  ['galaxyEmperorPet', 'Galaktika Imperatori', 'Butun galaktika qo‘riqchisi.', '♛', 'ilohiy', '#818CF8', 8500, 13.5, 13.5, 22, 11],
  ['omniDragon', 'Omni Ajdaho', 'Barcha olamlar uzra parvoz etadi.', '▲', 'ilohiy', '#FB7185', 10000, 16.0, 15.0, 24, 12],
  ['supremeSovereignPet', 'Mutlaq Hukmdor Pet', '70-pet: cheksiz kuch va olmos!', '♛', 'ilohiy', '#FDE047', 12500, 22.0, 22.0, 28, 16],
];

export const PETS: PetDef[] = [
  ...BASE_PETS,
  ...EXTRA_PET_SPECS.map(
    ([id, name, desc, symbol, rarity, accent, gemCost, tapMultBonus, cpsMultBonus, critBonusPct, gemBonus]) => ({
      id,
      name,
      desc,
      symbol,
      rarity,
      accent,
      gemCost,
      tapMultBonus,
      cpsMultBonus,
      critBonusPct,
      gemBonus,
    })
  ),
];

// ============================================================
// 54 EXTRA DIAMOND RELICS (26 base in data.ts + 14 + 40 = 80 total!)
// ============================================================
const CORE_EXTRA_RELICS: RelicDef[] = [
  { id: 'dragonHeart', name: 'Ajdaho Yuragi', desc: 'Har daraja bosish kuchini ×2.2 oshiradi.', baseGemCost: 55, growth: 1.82, accent: '#EF4444', valueLabel: (lv) => fmtMult(2.2, lv) },
  { id: 'samuraiBlade', name: 'Samuray Tig‘i', desc: 'Kritik zarbani +60% va kuchini ×1.4 qiladi.', baseGemCost: 70, growth: 1.84, accent: '#F43F5E', valueLabel: (lv) => `+${lv * 60}%` },
  { id: 'lightningCrown', name: 'Chaqmoq Toji', desc: 'Avto-chaqmoq zarbasini +2/s ga oshiradi.', baseGemCost: 85, growth: 1.88, accent: '#FDE047', valueLabel: (lv) => `+${lv * 2}/s` },
  { id: 'frostCrystal', name: 'Muz Kristali', desc: 'Kuchaytirgich kutishini qisqartiradi va ×1.6 avto.', baseGemCost: 95, growth: 1.85, accent: '#7DD3FC', valueLabel: (lv) => fmtMult(1.6, lv) },
  { id: 'emeraldSeed', name: 'Zumrad Urug‘i', desc: 'Barcha yordamchilarni har darajada ×1.8 oshiradi.', baseGemCost: 130, growth: 1.9, accent: '#10B981', valueLabel: (lv) => fmtMult(1.8, lv) },
  { id: 'pharaohSun', name: 'Fir’avn Quyoshi', desc: 'Oltin sfera mukofotini +100% va +1 olmos!', baseGemCost: 160, growth: 1.92, accent: '#F59E0B', valueLabel: (lv) => `+${lv * 100}%` },
  { id: 'oceanTrident', name: 'Ummon Nayzasi', desc: 'Har daraja avto-daromadni ×2.8 qiladi.', baseGemCost: 210, growth: 1.96, accent: '#2563EB', valueLabel: (lv) => fmtMult(2.8, lv) },
  { id: 'starCompass', name: 'Yulduz Kompasi', desc: 'Qayta tug‘ilish Yulduzlarini +50% oshiradi.', baseGemCost: 240, growth: 1.95, accent: '#38BDF8', valueLabel: (lv) => `+${lv * 50}%★` },
  { id: 'neonCircuit', name: 'Neon Zanjir', desc: 'Har daraja bosish va avtoni ×2.4 oshiradi.', baseGemCost: 310, growth: 2.02, accent: '#22D3EE', valueLabel: (lv) => fmtMult(2.4, lv) },
  { id: 'galaxyOrb', name: 'Galaktika Shari', desc: 'Barcha portlashlarni +150% ga kuchaytiradi.', baseGemCost: 380, growth: 2.08, accent: '#A855F7', valueLabel: (lv) => `×${(1 + lv * 1.5).toFixed(1)}` },
  { id: 'auroraVeil', name: 'Yog‘du Pardasi', desc: 'Har daraja JAMI kuchni ×3.2 ko‘paytiradi!', baseGemCost: 480, growth: 2.15, accent: '#2DD4BF', valueLabel: (lv) => fmtMult(3.2, lv) },
  { id: 'titanGauntlet', name: 'Titan Qo‘lqopi', desc: 'Bosish kuchini har darajada ×5.0 oshiradi!', baseGemCost: 620, growth: 2.24, accent: '#FB923C', valueLabel: (lv) => fmtMult(5, lv) },
  { id: 'lunarMirror', name: 'Oy Ko‘zgusi', desc: 'Har daraja barcha daromadni ×6.5 qiladi!', baseGemCost: 850, growth: 2.3, accent: '#E0E7FF', valueLabel: (lv) => fmtMult(6.5, lv) },
  { id: 'eternalDiamond', name: 'Abadiy Olmos', desc: 'Eng oliy kristal! Har daraja JAMI ×12!!', baseGemCost: 1200, growth: 2.42, accent: '#7DD3FC', valueLabel: (lv) => fmtMult(12, lv) },
];

const MYTHIC_RELIC_SPECS: Array<[string, string, string, number, number, string, ExtraRelicMeta]> = [
  ['amberRelic', 'Qahrabo Yadrosi', 'Har daraja bosish kuchini ×1.9 oshiradi.', 65, 1.78, '#F59E0B', { id: 'amberRelic', tapBase: 1.9 }],
  ['quartzLens', 'Kvars Linzasi', 'Avto-daromadni har darajada ×1.85 oshiradi.', 75, 1.8, '#E2E8F0', { id: 'quartzLens', cpsBase: 1.85 }],
  ['opalShard', 'Opal Bo‘lagi', 'Jami kuchni har darajada ×1.75 ko‘paytiradi.', 90, 1.84, '#67E8F9', { id: 'opalShard', globalBase: 1.75 }],
  ['rubySeal', 'Yoqut Muhri', 'Kritik +12% va bosish kuchini ×2.0 qiladi.', 110, 1.88, '#F43F5E', { id: 'rubySeal', tapBase: 2.0, critPctPerLv: 12 }],
  ['jadeScroll', 'Jade Bitigi', 'Avto-daromadni ×2.1 va portlashni +40%.', 125, 1.9, '#10B981', { id: 'jadeScroll', cpsBase: 2.1, novaBonusPerLv: 0.4 }],
  ['cobaltCube', 'Kobalt Kubi', 'Barcha daromadni ×2.2 qiluvchi energiya kubi.', 145, 1.92, '#3B82F6', { id: 'cobaltCube', globalBase: 2.2 }],
  ['topazHammer', 'Topaz Bolg‘asi', 'Og‘ir zarba! Har daraja bosish ×2.5.', 170, 1.94, '#FACC15', { id: 'topazHammer', tapBase: 2.5 }],
  ['pearlChalice', 'Marvarid Kosasi', 'Avto-daromadni har darajada ×2.4 oshiradi.', 195, 1.96, '#F1F5F9', { id: 'pearlChalice', cpsBase: 2.4 }],
  ['prismBeacon', 'Prizma Mayog‘i', 'Portlashlarni +120% va jami ×1.9 qiladi.', 225, 1.98, '#2DD4BF', { id: 'prismBeacon', globalBase: 1.9, novaBonusPerLv: 1.2 }],
  ['stormBell', 'Bo‘ron Qo‘ng‘irog‘i', 'Bosish ×2.8 va kritik +15% oshiradi.', 260, 2.0, '#60A5FA', { id: 'stormBell', tapBase: 2.8, critPctPerLv: 15 }],
  ['solarScepter', 'Quyosh Hassasi', 'Barcha daromadni har darajada ×2.7 oshiradi.', 300, 2.04, '#FBBF24', { id: 'solarScepter', globalBase: 2.7 }],
  ['lunarOrb', 'Oy Shari', 'Avto-daromadni har darajada ×3.0 oshiradi.', 345, 2.06, '#C4B5FD', { id: 'lunarOrb', cpsBase: 3.0 }],
  ['emeraldCrown', 'Zumrad Toji', 'Jami kuchni ×3.1 va portlash +100%.', 400, 2.1, '#34D399', { id: 'emeraldCrown', globalBase: 3.1, novaBonusPerLv: 1.0 }],
  ['obsidianBlade', 'Obsidian Qilichi', 'Bosish kuchini har darajada ×3.8 qiladi.', 460, 2.12, '#EF4444', { id: 'obsidianBlade', tapBase: 3.8 }],
  ['sapphireShield', 'Safir Qalqoni', 'Avto-daromadni har darajada ×3.6 oshiradi.', 530, 2.14, '#2563EB', { id: 'sapphireShield', cpsBase: 3.6 }],
  ['amethystStar', 'Ametist Yulduzi', 'Jami kuchni har darajada ×3.5 oshiradi.', 610, 2.16, '#A855F7', { id: 'amethystStar', globalBase: 3.5 }],
  ['plasmaCoil', 'Plazma O‘rami', 'Bosish ×4.2 va portlash +150% beradi.', 700, 2.18, '#EC4899', { id: 'plasmaCoil', tapBase: 4.2, novaBonusPerLv: 1.5 }],
  ['aetherCompass', 'Efir Kompasi', 'Avto-daromadni har darajada ×4.4 oshiradi.', 800, 2.2, '#22D3EE', { id: 'aetherCompass', cpsBase: 4.4 }],
  ['phoenixAshes', 'Qaqnus Yadro', 'Jami kuchni har darajada ×4.2 ko‘paytiradi.', 920, 2.24, '#FB923C', { id: 'phoenixAshes', globalBase: 4.2 }],
  ['titanRing', 'Titan Uzugi', 'Bosish kuchini ×5.2 va kritik +18%!', 1050, 2.26, '#F97316', { id: 'titanRing', tapBase: 5.2, critPctPerLv: 18 }],
  ['horizonGate', 'Ufq Darvozasi', 'Avto-daromadni har darajada ×5.4 oshiradi.', 1200, 2.28, '#38BDF8', { id: 'horizonGate', cpsBase: 5.4 }],
  ['nebulaHeart', 'Tumanlik Yuragi', 'Jami kuchni har darajada ×5.0 qiladi.', 1380, 2.3, '#C084FC', { id: 'nebulaHeart', globalBase: 5.0 }],
  ['cometSpear', 'Kometa Nayzasi', 'Bosish ×6.2 va portlash +220%!', 1580, 2.32, '#67E8F9', { id: 'cometSpear', tapBase: 6.2, novaBonusPerLv: 2.2 }],
  ['starForge', 'Yulduz O‘chog‘i', 'Avto-daromadni har darajada ×6.5 oshiradi.', 1820, 2.34, '#FDE047', { id: 'starForge', cpsBase: 6.5 }],
  ['zenithCrown', 'Zenit Toji', 'Jami kuchni har darajada ×6.2 oshiradi.', 2100, 2.36, '#F59E0B', { id: 'zenithCrown', globalBase: 6.2 }],
  ['voidTalisman', 'Fazo Tumori', 'Bosish kuchini ×7.5 va kritik +22%!', 2450, 2.38, '#818CF8', { id: 'voidTalisman', tapBase: 7.5, critPctPerLv: 22 }],
  ['angelScroll', 'Angel Bitigi', 'Avto-daromadni har darajada ×7.8 oshiradi.', 2850, 2.4, '#FEF08A', { id: 'angelScroll', cpsBase: 7.8 }],
  ['demonCrest', 'Demon Nishoni', 'Bosish kuchini har darajada ×8.5 oshiradi!', 3300, 2.42, '#DC2626', { id: 'demonCrest', tapBase: 8.5, critPctPerLv: 20 }],
  ['eclipseCrown', 'Tutilish Toji', 'Jami kuchni har darajada ×8.0 ko‘paytiradi!', 3850, 2.44, '#F43F5E', { id: 'eclipseCrown', globalBase: 8.0 }],
  ['quasarCore', 'Kvazar Yadrosi', 'Portlash +350% va jami kuch ×8.8!', 4450, 2.46, '#22D3EE', { id: 'quasarCore', globalBase: 8.8, novaBonusPerLv: 3.5 }],
  ['pulsarHeart', 'Pulsar Yuragi', 'Avto-daromadni har darajada ×10.0 oshiradi!', 5150, 2.48, '#A78BFA', { id: 'pulsarHeart', cpsBase: 10.0 }],
  ['galaxySeal', 'Galaktika Muhri', 'Bosish kuchini har darajada ×11.0 oshiradi!', 5950, 2.5, '#60A5FA', { id: 'galaxySeal', tapBase: 11.0 }],
  ['omegaPrism', 'Omega Prizma', 'Jami kuchni har darajada ×11.5 ko‘paytiradi!', 6900, 2.52, '#F472B6', { id: 'omegaPrism', globalBase: 11.5 }],
  ['alphaKey', 'Alfa Kaliti', 'Bosish ×13.5 va portlash +450%!', 8000, 2.54, '#34D399', { id: 'alphaKey', tapBase: 13.5, novaBonusPerLv: 4.5 }],
  ['infinityFlame', 'Cheksiz Alanga', 'Avto-daromadni har darajada ×14.0 oshiradi!', 9300, 2.56, '#FB7185', { id: 'infinityFlame', cpsBase: 14.0 }],
  ['celestialThrone', 'Samoviy Taxt', 'Jami kuchni har darajada ×15.0 oshiradi!', 10800, 2.58, '#FDE047', { id: 'celestialThrone', globalBase: 15.0 }],
  ['multiverseSeed', 'Multiverse Urug‘i', 'Jami kuchni har darajada ×18.0 oshiradi!', 12600, 2.6, '#818CF8', { id: 'multiverseSeed', globalBase: 18.0 }],
  ['eternalSun', 'Abadiy Quyosh', 'Bosish ×20 va jami kuch ×12!', 14800, 2.62, '#F59E0B', { id: 'eternalSun', tapBase: 20.0, globalBase: 12.0 }],
  ['diamondGenesis', 'Olmos Ibtidosi', 'Jami kuchni har darajada ×24.0 oshiradi!', 17500, 2.65, '#7DD3FC', { id: 'diamondGenesis', globalBase: 24.0 }],
  ['supremeRelic', 'Mutlaq Kuch Yadrosi', '80-kuch: JAMI ×30 va portlash +600%!!', 21000, 2.7, '#FFFFFF', { id: 'supremeRelic', globalBase: 30.0, novaBonusPerLv: 6.0 }],
];

export const EXTRA_RELIC_EFFECTS: ExtraRelicMeta[] = MYTHIC_RELIC_SPECS.map((s) => s[6]);

export const EXTRA_RELICS: RelicDef[] = [
  ...CORE_EXTRA_RELICS,
  ...MYTHIC_RELIC_SPECS.map(([id, name, desc, baseGemCost, growth, accent, meta]) => ({
    id,
    name,
    desc,
    baseGemCost,
    growth,
    accent,
    valueLabel: (lv: number) => {
      if (meta.globalBase) return fmtMult(meta.globalBase, lv);
      if (meta.tapBase) return fmtMult(meta.tapBase, lv);
      if (meta.cpsBase) return fmtMult(meta.cpsBase, lv);
      return `×${(1 + lv * (meta.novaBonusPerLv ?? 1)).toFixed(1)}`;
    },
  })),
];

// ============================================================
// 50 PUBG-STYLE DIAMOND GEAR / ARSENAL (weapons, armor, helmets, rings, shields)
// ============================================================
const GEAR_SPECS: Array<[string, string, string, GearSlot, string, PetRarity, string, number, number, number, number, number, number]> = [
  // Slot: qurol (10)
  ['bronzeDagger', 'Mis Xanjari', 'Yengil boshlang‘ich jang quroli.', 'qurol', 'dagger', 'oddiy', '#D97706', 25, 0.2, 0.05, 2, 0, 1],
  ['silverSaber', 'Kumush Qilich', 'Keskin zarbalar — kritik +4%.', 'qurol', 'sword', 'noyob', '#CBD5E1', 65, 0.45, 0.12, 4, 0, 1],
  ['cobaltRifle', 'Kobalt Miltig‘i', 'Tezkor energiya o‘qlari otadi.', 'qurol', 'target', 'noyob', '#38BDF8', 110, 0.65, 0.25, 5, 1, 2],
  ['crimsonKatana', 'Alvon Katana', 'Yashin tezligida ikki karra zarba.', 'qurol', 'sword', 'epik', '#EF4444', 220, 1.2, 0.4, 7, 1, 2],
  ['plasmaBlaster', 'Plazma Blaster', 'Zamonaviy kiber-qurol — ulkan zarba.', 'qurol', 'zap', 'epik', '#22D3EE', 360, 1.65, 0.75, 8, 1, 3],
  ['dragonSpear', 'Ajdaho Nayzasi', 'Olovi porlovchi afsonaviy nayza.', 'qurol', 'flame', 'afsonaviy', '#F97316', 620, 2.6, 1.1, 10, 2, 3],
  ['goldenSniper', 'Oltin Snayper', 'Bir zarbada katta kritik beradi!', 'qurol', 'crosshair', 'afsonaviy', '#FACC15', 950, 3.8, 1.3, 14, 2, 4],
  ['angelBlade', 'Angel Qilichi', 'Oq-oltin ilohiy tig‘ — mo‘l olmos.', 'qurol', 'feather', 'ilohiy', '#FEF08A', 1650, 5.5, 3.2, 14, 4, 4],
  ['demonScythe', 'Demon O‘rog‘i', 'Qora-qizil gigant kritik kuchi!', 'qurol', 'flame', 'ilohiy', '#DC2626', 1800, 7.8, 2.2, 18, 3, 4],
  ['eclipseExcalibur', 'Tutilish Ekskaliburi', 'Eng kuchli qirollik quroli!', 'qurol', 'crown', 'ilohiy', '#F43F5E', 3200, 12.0, 6.0, 22, 6, 5],

  // Slot: zirh (10)
  ['leatherVest', 'Charm Nimcha', 'Yengil himoya va barqaror oqim.', 'zirh', 'shield', 'oddiy', '#A16207', 28, 0.1, 0.18, 1, 0, 1],
  ['steelArmor', 'Po‘lat Zirh', 'Kuchli zirh — avto-kuchni oshiradi.', 'zirh', 'shield', 'noyob', '#94A3B8', 72, 0.25, 0.42, 2, 0, 1],
  ['emeraldPlate', 'Zumrad Sovut', 'Tabiat nuri bilan to‘yingan sovut.', 'zirh', 'shield', 'noyob', '#10B981', 125, 0.38, 0.65, 3, 1, 2],
  ['cyberJacket', 'Kiber Kurtka', 'PUBG uslubidagi neon jang kiyimi.', 'zirh', 'shield', 'epik', '#06B6D4', 240, 0.75, 1.25, 5, 1, 2],
  ['royalCoat', 'Shohona Plash', 'Oltin ipli qirollik libosi.', 'zirh', 'crown', 'epik', '#F59E0B', 390, 1.1, 1.75, 6, 2, 3],
  ['frostMail', 'Muzlik Sovuti', 'Qutb kristallidan yasalgan zirh.', 'zirh', 'snowflake', 'afsonaviy', '#7DD3FC', 680, 1.8, 2.9, 7, 2, 3],
  ['volcanoPlate', 'Vulkan Zirhi', 'Olovga chidamli oltin-qora zirh.', 'zirh', 'flame', 'afsonaviy', '#EA580C', 1050, 2.9, 3.6, 9, 3, 4],
  ['seraphWingsGear', 'Serafim Libosi', 'Nurli farishta qanotli zirh.', 'zirh', 'feather', 'ilohiy', '#FEF08A', 1750, 4.6, 6.5, 11, 5, 4],
  ['obsidianArmor', 'Obsidian Zirhi', 'Qora olmosdan quyilgan yengilmas zirh.', 'zirh', 'shield', 'ilohiy', '#B91C1C', 2100, 6.4, 5.8, 13, 4, 4],
  ['cosmicSuit', 'Koinot Kostyumi', 'Yulduzlar aro cheksiz kuch zirhi!', 'zirh', 'sparkles', 'ilohiy', '#818CF8', 3500, 10.0, 11.0, 18, 7, 5],

  // Slot: dubulga (10)
  ['ironHelm', 'Temir Dubulga', 'Oddiy ammo mustahkam bosh kiyim.', 'dubulga', 'crown', 'oddiy', '#CBD5E1', 30, 0.14, 0.14, 2, 0, 1],
  ['visorHelm', 'Neon Vizor', 'Nishonni aniq ko‘rsatadi (+4% krit).', 'dubulga', 'eye', 'noyob', '#22D3EE', 78, 0.32, 0.32, 4, 1, 1],
  ['amberHelm', 'Qahrabo Dubulga', 'Oltin sferalarni tezroq topadi.', 'dubulga', 'sun', 'noyob', '#F59E0B', 135, 0.48, 0.48, 5, 1, 2],
  ['samuraiMask', 'Samuray Niqobi', 'Qo‘rqmas jangchi ruhi beradi.', 'dubulga', 'sword', 'epik', '#F43F5E', 260, 1.05, 0.85, 7, 1, 2],
  ['cyberHelm', 'Kiber-3 Dubulga', 'Afsonaviy darajadagi zamonaviy dubulga!', 'dubulga', 'shield', 'epik', '#3B82F6', 420, 1.45, 1.45, 8, 2, 3],
  ['dragonHelm', 'Ajdaho Toji', 'Shoxli qirmizi-oltin dubulga.', 'dubulga', 'flame', 'afsonaviy', '#EF4444', 720, 2.4, 2.2, 11, 2, 3],
  ['goldPharaohHelm', 'Fir’avn Dubulgasi', 'Quyosh oltinidan ishlangan toj.', 'dubulga', 'sun', 'afsonaviy', '#FACC15', 1120, 3.4, 3.4, 12, 4, 4],
  ['angelCrownGear', 'Angel Halosi', 'Bosh uzra charaqlovchi ilohiy toj.', 'dubulga', 'crown', 'ilohiy', '#FEF08A', 1850, 5.2, 5.8, 13, 5, 4],
  ['shadowCrownGear', 'Qora Shoh Toji', 'Qorong‘ulik hukmdorining toji.', 'dubulga', 'crown', 'ilohiy', '#991B1B', 2200, 7.2, 5.2, 16, 4, 4],
  ['eternalHelm', 'Abadiy Olmos Toji', 'Eng yuksak 3-darajali olmos dubulga!', 'dubulga', 'gem', 'ilohiy', '#7DD3FC', 3800, 11.5, 11.5, 20, 8, 5],

  // Slot: uzuk (10)
  ['copperRing', 'Mis Uzuk', 'Kichik omad va energiya uzugi.', 'uzuk', 'circle', 'oddiy', '#D97706', 32, 0.12, 0.16, 1, 1, 1],
  ['jadeRing', 'Jade Uzuk', 'Har 35 bosishda quvvatni oshiradi.', 'uzuk', 'circle', 'noyob', '#34D399', 82, 0.28, 0.45, 3, 1, 2],
  ['amethystRing', 'Ametist Uzuk', 'Binafsha kristal kuchi va chegirma.', 'uzuk', 'circle', 'noyob', '#A855F7', 145, 0.45, 0.55, 4, 1, 2],
  ['rubySignet', 'Yoqut Muhr Uzuk', 'Kuchli zarba va olmos tortuvchi.', 'uzuk', 'gem', 'epik', '#FB7185', 280, 0.95, 0.95, 6, 2, 2],
  ['sapphireBand', 'Safir Halqa', 'Avto-daromadni yuksaltiruvchi uzuk.', 'uzuk', 'circle', 'epik', '#2563EB', 450, 1.35, 1.75, 6, 2, 3],
  ['auroraRing', 'Yog‘du Uzugi', 'Shimol nuri bilan barcha kuchga bonus.', 'uzuk', 'sparkles', 'afsonaviy', '#2DD4BF', 760, 2.3, 2.5, 9, 3, 3],
  ['sunRing', 'Quyosh Uzugi', 'Issiq quyosh kuchi va +5% chegirma.', 'uzuk', 'sun', 'afsonaviy', '#FBBF24', 1180, 3.3, 3.6, 10, 4, 4],
  ['lunaRing', 'Oy Uzugi', 'Tungi sokin va barqaror daromad.', 'uzuk', 'moon', 'ilohiy', '#C4B5FD', 1950, 5.4, 6.2, 13, 6, 4],
  ['novaRing', 'Nova Uzugi', 'Har zarbada chaqmoq uchquni!', 'uzuk', 'zap', 'ilohiy', '#F472B6', 2400, 7.2, 7.2, 16, 6, 4],
  ['infinitySignet', 'Cheksiz Uzuk', 'Kuchaytirgich narxini ham kamaytiradi!', 'uzuk', 'sparkles', 'ilohiy', '#38BDF8', 4100, 12.5, 12.5, 22, 9, 6],

  // Slot: qalqon (10)
  ['woodBuckler', 'Eman Qalqon', 'Oddiy ammo foydali himoya qalqoni.', 'qalqon', 'shield', 'oddiy', '#A16207', 34, 0.15, 0.15, 1, 0, 1],
  ['quartzShield', 'Kvars Qalqon', 'Shaffof kristal qalqon — +1 olmos.', 'qalqon', 'shield', 'noyob', '#E2E8F0', 88, 0.3, 0.42, 3, 1, 2],
  ['stormAegis', 'Bo‘ron Qalqoni', 'Chaqmoq energiyasini saqlaydi.', 'qalqon', 'zap', 'noyob', '#60A5FA', 155, 0.52, 0.52, 4, 1, 2],
  ['neonBarrier', 'Neon To‘siq', 'Zamonaviy energiya qalqoni.', 'qalqon', 'shield', 'epik', '#22D3EE', 300, 1.0, 1.15, 6, 2, 2],
  ['phoenixGuard', 'Qaqnus Qalqoni', 'Olov qanotli qudratli qalqon.', 'qalqon', 'flame', 'epik', '#F97316', 480, 1.6, 1.6, 7, 2, 3],
  ['crystalAegis', 'Kristal Egis', 'Olmos nurini ikki baravar aks ettiradi.', 'qalqon', 'gem', 'afsonaviy', '#67E8F9', 820, 2.5, 2.7, 9, 4, 3],
  ['titanBulwark', 'Titan To‘sig‘i', 'Eng mustahkam afsonaviy qalqon.', 'qalqon', 'shield', 'afsonaviy', '#F59E0B', 1280, 3.8, 3.9, 11, 4, 4],
  ['heavenAegis', 'Samoviy Qalqon', 'Oq-oltin qanotli ilohiy qalqon.', 'qalqon', 'feather', 'ilohiy', '#FEF08A', 2100, 5.8, 6.8, 14, 6, 4],
  ['crimsonGuard', 'Qirmizi Qalqon', 'Demon alangali kuchli qalqon.', 'qalqon', 'flame', 'ilohiy', '#DC2626', 2600, 8.2, 6.4, 17, 5, 4],
  ['supremeAegis', 'Mutlaq Olmos Qalqon', '50-jihoz: eng yuksak himoya va kuch!', 'qalqon', 'crown', 'ilohiy', '#7DD3FC', 4500, 14.0, 14.0, 24, 10, 6],
];

const GEAR_GLYPHS: Record<string, string> = {
  dagger: '†',
  sword: '⚔',
  target: '◎',
  zap: '⚡',
  flame: '▲',
  crosshair: '⊕',
  feather: '✧',
  crown: '♛',
  shield: '◈',
  snowflake: '❄',
  sparkles: '✦',
  eye: '◉',
  sun: '☼',
  gem: '◆',
  circle: '○',
  moon: '☾',
};

export const GEAR: GearDef[] = GEAR_SPECS.map(
  ([
    id,
    name,
    desc,
    slot,
    glyphKey,
    rarity,
    accent,
    gemCost,
    tapMultBonus,
    cpsMultBonus,
    critBonusPct,
    gemBonus,
    boosterDiscountPct,
  ]) => ({
    id,
    name,
    desc,
    slot,
    symbol: GEAR_GLYPHS[glyphKey] ?? '◈',
    rarity,
    accent,
    gemCost,
    tapMultBonus,
    cpsMultBonus,
    critBonusPct,
    gemBonus,
    boosterDiscountPct,
  })
);

// ============================================================
// 75 EXTRA DIAMOND SPHERES (35 base in data.ts [25 gem + 10 non-gem] + 75 = 110 total, 100 gem!)
// ============================================================
const CORE_EXTRA_SKINS: SkinDef[] = [
  { id: 'dragonEmperor', name: 'Ajdaho Imperatori', desc: '80 Olmos — qirmizi-oltin qalqonli ajdaho sferasi.', unlockType: 'gems', unlockValue: 80, palette: { highlight: '#FEF08A', mid: '#DC2626', deep: '#7F1D1D', edge: '#240505', core: '#FDE047', ring: '#F59E0B', glow: 'rgba(239,68,68,0.58)', particle: '#FBBF24', bgTint: 'rgba(220,38,38,0.16)' } },
  { id: 'cyberSamurai', name: 'Kiber Samuray', desc: '90 Olmos — neon qizil-ko‘k kelajak jangchisi.', unlockType: 'gems', unlockValue: 90, palette: { highlight: '#BAE6FD', mid: '#0284C7', deep: '#1E1B4B', edge: '#060714', core: '#F43F5E', ring: '#38BDF8', glow: 'rgba(56,189,248,0.56)', particle: '#F43F5E', bgTint: 'rgba(2,132,199,0.16)' } },
  { id: 'lightningLord', name: 'Chaqmoq Hukmdori', desc: '110 Olmos — sof elektr va oltin chaqmoqlar.', unlockType: 'gems', unlockValue: 110, palette: { highlight: '#FFFFFF', mid: '#FACC15', deep: '#1E3A8A', edge: '#0B132B', core: '#FEF08A', ring: '#60A5FA', glow: 'rgba(250,204,21,0.6)', particle: '#FEF08A', bgTint: 'rgba(250,204,21,0.15)' } },
  { id: 'iceTitan', name: 'Muz Titani', desc: '125 Olmos — abadiy qor va moviy olmos muz.', unlockType: 'gems', unlockValue: 125, palette: { highlight: '#FFFFFF', mid: '#67E8F9', deep: '#0E7490', edge: '#082F49', core: '#ECFEFF', ring: '#A5F3FC', glow: 'rgba(103,232,249,0.58)', particle: '#CFFAFE', bgTint: 'rgba(6,182,212,0.15)' } },
  { id: 'emeraldForest', name: 'Zumrad O‘rmon', desc: '135 Olmos — tirik tabiat va oltin barglar.', unlockType: 'gems', unlockValue: 135, palette: { highlight: '#D9F99D', mid: '#059669', deep: '#064E3B', edge: '#022C22', core: '#ECFDF5', ring: '#34D399', glow: 'rgba(16,185,129,0.54)', particle: '#6EE7B7', bgTint: 'rgba(5,150,105,0.15)' } },
  { id: 'desertPharaoh', name: 'Sahro Fir’avni', desc: '145 Olmos — oltin piramida va quyosh qumi.', unlockType: 'gems', unlockValue: 145, palette: { highlight: '#FEF3C7', mid: '#D97706', deep: '#78350F', edge: '#2C1304', core: '#FDE68A', ring: '#FBBF24', glow: 'rgba(217,119,6,0.56)', particle: '#FDE047', bgTint: 'rgba(217,119,6,0.15)' } },
  { id: 'oceanKing', name: 'Ummon Qiroli', desc: '165 Olmos — chuqur dengiz va firuza to‘lqin.', unlockType: 'gems', unlockValue: 165, palette: { highlight: '#99F6E4', mid: '#0D9488', deep: '#1D4ED8', edge: '#071430', core: '#E0F2FE', ring: '#2DD4BF', glow: 'rgba(20,184,166,0.56)', particle: '#5EEAD4', bgTint: 'rgba(13,148,136,0.16)' } },
  { id: 'cosmicWolf', name: 'Koinot Bo‘risi', desc: '190 Olmos — tungi kumush va indigo yulduzlar.', unlockType: 'gems', unlockValue: 190, palette: { highlight: '#E2E8F0', mid: '#6366F1', deep: '#312E81', edge: '#0A0A1E', core: '#FFFFFF', ring: '#A5B4FC', glow: 'rgba(99,102,241,0.58)', particle: '#E0E7FF', bgTint: 'rgba(99,102,241,0.16)' } },
  { id: 'starNinja', name: 'Yulduz Ninjasi', desc: '215 Olmos — qorong‘u binafsha va yashil uchqun.', unlockType: 'gems', unlockValue: 215, palette: { highlight: '#C4B5FD', mid: '#3B0764', deep: '#0F172A', edge: '#020617', core: '#4ADE80', ring: '#A855F7', glow: 'rgba(168,85,247,0.58)', particle: '#4ADE80', bgTint: 'rgba(88,28,135,0.17)' } },
  { id: 'neonDragon', name: 'Neon Ajdaho', desc: '240 Olmos — yorqin pushti-ko‘k kiber ajdaho.', unlockType: 'gems', unlockValue: 240, palette: { highlight: '#FBCFE8', mid: '#DB2777', deep: '#1D4ED8', edge: '#0C0A24', core: '#67E8F9', ring: '#F472B6', glow: 'rgba(236,72,153,0.6)', particle: '#67E8F9', bgTint: 'rgba(219,39,119,0.17)' } },
  { id: 'plasmaPhoenix', name: 'Plazma Qaqnus', desc: '270 Olmos — yorug‘ olovli afsonaviy qush.', unlockType: 'gems', unlockValue: 270, palette: { highlight: '#FEF9C3', mid: '#F97316', deep: '#BE123C', edge: '#3B0718', core: '#FFFFFF', ring: '#FACC15', glow: 'rgba(249,115,22,0.62)', particle: '#FDE047', bgTint: 'rgba(249,115,22,0.17)' } },
  { id: 'goldenEmperor', name: 'Oltin Imperator', desc: '310 Olmos — qirollik tojli sof tilla sfera.', unlockType: 'gems', unlockValue: 310, palette: { highlight: '#FFFFFF', mid: '#F59E0B', deep: '#92400E', edge: '#261002', core: '#FFFBEB', ring: '#FDE047', glow: 'rgba(245,158,11,0.62)', particle: '#FEF08A', bgTint: 'rgba(245,158,11,0.17)' } },
  { id: 'sapphireHero', name: 'Safir Qahramon', desc: '340 Olmos — yorqin ko‘k kristal zirhli shar.', unlockType: 'gems', unlockValue: 340, palette: { highlight: '#DBEAFE', mid: '#2563EB', deep: '#1E3A8A', edge: '#071230', core: '#EFF6FF', ring: '#93C5FD', glow: 'rgba(59,130,246,0.6)', particle: '#BFDBFE', bgTint: 'rgba(37,99,235,0.17)' } },
  { id: 'amethystKing', name: 'Ametist Qiroli', desc: '380 Olmos — qirollik binafsha olmos nuri.', unlockType: 'gems', unlockValue: 380, palette: { highlight: '#F3E8FF', mid: '#7E22CE', deep: '#3B0764', edge: '#140324', core: '#FAF5FF', ring: '#D8B4FE', glow: 'rgba(168,85,247,0.62)', particle: '#E9D5FF', bgTint: 'rgba(126,34,206,0.17)' } },
  { id: 'volcanoKnight', name: 'Vulkan Ritsari', desc: '420 Olmos — qora tosh ichidagi oltin lava.', unlockType: 'gems', unlockValue: 420, palette: { highlight: '#FDBA74', mid: '#C2410C', deep: '#292524', edge: '#0C0A09', core: '#FDE047', ring: '#FB923C', glow: 'rgba(234,88,12,0.6)', particle: '#FDBA74', bgTint: 'rgba(194,65,12,0.17)' } },
  { id: 'galaxyEye', name: 'Galaktika Ko‘zi', desc: '480 Olmos — aylanma yulduzlar to‘plami.', unlockType: 'gems', unlockValue: 480, palette: { highlight: '#E0E7FF', mid: '#4F46E5', deep: '#581C87', edge: '#05020F', core: '#67E8F9', ring: '#C084FC', glow: 'rgba(99,102,241,0.64)', particle: '#A5F3FC', bgTint: 'rgba(79,70,229,0.18)' } },
  { id: 'sunCrown', name: 'Quyosh Toji', desc: '550 Olmos — ko‘zni qamashtiruvchi quyosh yadrosi.', unlockType: 'gems', unlockValue: 550, palette: { highlight: '#FFFFFF', mid: '#FDE047', deep: '#EA580C', edge: '#431407', core: '#FFFFFF', ring: '#FEF08A', glow: 'rgba(253,224,71,0.66)', particle: '#FFFBEB', bgTint: 'rgba(250,204,21,0.18)' } },
  { id: 'lunarSilver', name: 'Kumush Oy', desc: '620 Olmos — sirli oq-kumush samoviy sfera.', unlockType: 'gems', unlockValue: 620, palette: { highlight: '#FFFFFF', mid: '#94A3B8', deep: '#334155', edge: '#0F172A', core: '#F8FAFC', ring: '#CBD5E1', glow: 'rgba(203,213,225,0.58)', particle: '#F1F5F9', bgTint: 'rgba(148,163,184,0.15)' } },
  { id: 'auroraPrism', name: 'Yog‘du Prizma', desc: '750 Olmos — zumrad, moviy va oltin porlashi.', unlockType: 'gems', unlockValue: 750, palette: { highlight: '#ECFEFF', mid: '#14B8A6', deep: '#4F46E5', edge: '#0F172A', core: '#FEF08A', ring: '#5EEAD4', glow: 'rgba(45,212,191,0.66)', particle: '#FDE047', bgTint: 'rgba(20,184,166,0.18)' } },
  { id: 'eternalDiamondSkin', name: 'Abadiy Olmos Sfera', desc: '1000 Olmos — eng noyob, yuksak kristal shar!', unlockType: 'gems', unlockValue: 1000, palette: { highlight: '#FFFFFF', mid: '#38BDF8', deep: '#6366F1', edge: '#06112B', core: '#FFFFFF', ring: '#E0F2FE', glow: 'rgba(125,211,252,0.72)', particle: '#FFFFFF', bgTint: 'rgba(56,189,248,0.2)' } },
];

// 55 new heroic/elemental/cosmic/royal diamond spheres -> 100 Diamond Spheres, 110 total!
const MORE_SKIN_SPECS: Array<[string, string, string, number, string, string, string, string]> = [
  ['amberSunburst', 'Qahrabo Quyoshi', 'Oltin-to‘q sariq nurli shar.', 42, '#FEF08A', '#F59E0B', '#92400E', '#2D1403'],
  ['mintLagoon', 'Yalpiz Ko‘li', 'Musaffo yalpiz va firuza.', 48, '#CCFBF1', '#14B8A6', '#115E59', '#042F2E'],
  ['coralReef', 'Marjon Qoyasi', 'Pushti-olov rang dengiz marjoni.', 54, '#FFE4E6', '#FB7185', '#9F1239', '#3B0718'],
  ['cobaltWave', 'Kobalt To‘lqini', 'Kuchli elektr ko‘k energiya.', 62, '#DBEAFE', '#2563EB', '#1E3A8A', '#08173A'],
  ['jadeLotus', 'Jade Nilufari', 'Tinch yashil va oltin yadro.', 70, '#D1FAE5', '#10B981', '#065F46', '#022C22'],
  ['copperMech', 'Mis Mexanizm', 'O‘tkir bronza va oltin halqa.', 78, '#FDE68A', '#B45309', '#451A03', '#1C0A01'],
  ['lavenderMist', 'Lavanda Tumani', 'Yumshoq binafsha tungi nur.', 86, '#F3E8FF', '#A78BFA', '#4C1D95', '#190833'],
  ['titaniumEdge', 'Titan Qirra', 'Po‘lat va moviy futuristik shar.', 98, '#F1F5F9', '#64748B', '#1E293B', '#090D16'],
  ['peachAurora', 'Shafaq Nuri', 'Iliq shaftoli va tilla yog‘du.', 106, '#FFEDD5', '#FB923C', '#9A3412', '#3B1105'],
  ['berryPulse', 'Reza Puls', 'Yorqin malina va qizil uchqun.', 116, '#FCE7F3', '#DB2777', '#831843', '#33061B'],
  ['arcticGlaze', 'Arktika Muzligi', 'Yaltiroq oq-moviy qutb muzi.', 128, '#FFFFFF', '#38BDF8', '#075985', '#042438'],
  ['jungleViper', 'O‘rmon Zmaradi', 'Qalin zumrad va limon chaqmoq.', 140, '#ECFCCB', '#16A34A', '#14532D', '#052311'],
  ['canyonGold', 'Kanyon Oltini', 'Qizil-oltin quyosh botishi.', 152, '#FEF3C7', '#EA580C', '#7C2D12', '#2E1006'],
  ['indigoDrift', 'Indigo Oqimi', 'Chuqur tungi osmon ko‘ki.', 168, '#E0E7FF', '#4F46E5', '#1E1B4B', '#07061A'],
  ['rubySpark', 'Yoqut Uchquni', 'Qirmizi yadro va oq halqa.', 182, '#FEE2E2', '#DC2626', '#7F1D1D', '#2B0707'],
  ['limeTurbo', 'Laym Turbo', 'Neon yashil tezlik sferasi.', 198, '#ECFCCB', '#65A30D', '#365314', '#132005'],
  ['silverComet', 'Kumush Kometa', 'Uchuvchi oq-kumush yulduz.', 212, '#FFFFFF', '#CBD5E1', '#334155', '#0F172A'],
  ['roseQuartz', 'Pushti Kvars', 'Nafis kristal va oq nur.', 228, '#FFE4E6', '#F472B6', '#9D174D', '#3A0620'],
  ['tealCircuit', 'Firuza Zanjir', 'Kiber-olam firuza sferasi.', 245, '#99F6E4', '#0D9488', '#134E4A', '#042120'],
  ['solarFlare', 'Quyosh Chaqnashi', 'Ulkan sariq-olovli portlash.', 265, '#FFFFFF', '#FACC15', '#B45309', '#3B1B03'],
  ['violetStorm', 'Binafsha Bo‘ron', 'Momaqaldiroqli amethyst sfera.', 285, '#EDE9FE', '#7C3AED', '#3B0764', '#140324'],
  ['crimsonNova', 'Alvon Nova', 'Qizil yulduz portlashi.', 305, '#FECDD3', '#E11D48', '#881337', '#350516'],
  ['frostNova', 'Muz Novasi', 'Sovuq moviy kristal yadro.', 325, '#ECFEFF', '#06B6D4', '#155E75', '#062734'],
  ['goldRush', 'Oltin Shoshilish', 'Sof oltin tanga yog‘dusi.', 350, '#FFFBEB', '#F59E0B', '#78350F', '#291203'],
  ['cyberVolt', 'Kiber Volt', 'Elektr sariq va ko‘k kombinatsiya.', 375, '#FEF08A', '#0EA5E9', '#1E3A8A', '#06112B'],
  ['orchidCrown', 'Orxideya Toji', 'Shohona pushti-binafsha gul.', 405, '#FAE8FF', '#C026D3', '#701A75', '#29072C'],
  ['magmaPulse', 'Magma Puls', 'Qaynayotgan oltin-qizil lava.', 435, '#FED7AA', '#DC2626', '#7C2D12', '#260A04'],
  ['deepTrench', 'Tubsiz Ummon', 'Sokin moviy-yashil chuqurlik.', 465, '#BAE6FD', '#0369A1', '#0C4A6E', '#041A29'],
  ['starlightGold', 'Yulduzli Oltin', 'Tilla va kumush uyg‘unligi.', 500, '#FFFFFF', '#EAB308', '#475569', '#0F172A'],
  ['neonLotus', 'Neon Nilufar', 'Yorqin moviy-pushti energiya.', 535, '#F5D0FE', '#22D3EE', '#4C1D95', '#130529'],
  ['emeraldKing', 'Zumrad Shohi', 'Buyuk yashil olmos sferasi.', 575, '#D1FAE5', '#059669', '#064E3B', '#022219'],
  ['rubyKing', 'Yoqut Shohi', 'Qirmizi qirollik olmosi.', 615, '#FEE2E2', '#B91C1C', '#450A0A', '#1A0303'],
  ['sapphireKing', 'Safir Shohi', 'Chuqur ko‘k qirollik toji.', 660, '#DBEAFE', '#1D4ED8', '#172554', '#060C21'],
  ['topazKing', 'Topaz Shohi', 'Issiq oltin-qahrabo qirol.', 710, '#FEF3C7', '#D97706', '#78350F', '#271103'],
  ['diamondKnight', 'Olmos Ritsari', 'Moviy olmos zirhli qahramon.', 760, '#FFFFFF', '#38BDF8', '#1E3A8A', '#08152E'],
  ['plasmaKing', 'Plazma Qiroli', 'Siyohrang-olovli qudrat.', 820, '#FBCFE8', '#A855F7', '#581C87', '#1C062E'],
  ['auroraHero', 'Yog‘du Qahramoni', 'Yashil-moviy-oltin qutb nuri.', 880, '#ECFEFF', '#2DD4BF', '#0F766E', '#042725'],
  ['cosmicDragon', 'Koinot Ajdahosi', 'Yulduz qanotli ajdaho sferasi.', 950, '#E0E7FF', '#6366F1', '#1E1B4B', '#09071C'],
  ['phoenixSun', 'Qaqnus Quyoshi', 'Olovdan qayta tug‘ilgan quyosh.', 1040, '#FEF9C3', '#EA580C', '#991B1B', '#2E0707'],
  ['moonQueen', 'Oy Malikasi', 'Nafis oq-binafsha oy sferasi.', 1140, '#FFFFFF', '#C4B5FD', '#3730A3', '#0D0B2B'],
  ['chronoMaster', 'Vaqt Ustasi', 'Moviy-tilla soat mexanizmi.', 1250, '#FEF08A', '#0284C7', '#0F172A', '#020617'],
  ['quantumCore', 'Kvant Yadro', 'Elektron halqali zamonaviy shar.', 1380, '#CFFAFE', '#06B6D4', '#312E81', '#070A24'],
  ['starForgeSkin', 'Yulduz O‘chog‘i', 'Yangi quyoshlar tug‘iladigan shar.', 1520, '#FFFFFF', '#FB923C', '#7C2D12', '#260B04'],
  ['titanBronze', 'Titan Bronza', 'Qadimiy bahaybat jangchi sferasi.', 1680, '#FDE68A', '#92400E', '#292524', '#0C0A09'],
  ['cyberEmperor', 'Kiber Imperator', 'Kelajak shaharlarining hukmdori.', 1860, '#BAE6FD', '#0EA5E9', '#701A75', '#170419'],
  ['emeraldGalaxy', 'Zumrad Galaktika', 'Yashil yulduzlar girdobi.', 2060, '#D1FAE5', '#10B981', '#1E3A8A', '#041224'],
  ['crimsonGalaxy', 'Alvon Galaktika', 'Qizil-binafsha tumanlik markazi.', 2280, '#FECDD3', '#E11D48', '#4C1D95', '#140522'],
  ['goldenGalaxy', 'Oltin Galaktika', 'Tilla yulduzlardan to‘qilgan shar.', 2520, '#FFFFFF', '#F59E0B', '#312E81', '#0A091F'],
  ['prismQueen', 'Prizma Malikasi', 'Kamalakdek tovlanuvchi kristal.', 2800, '#ECFEFF', '#EC4899', '#0D9488', '#042120'],
  ['angelSupreme', 'Oliy Angel', 'Oq-oltin qanotli mutlaq farishta!', 3150, '#FFFFFF', '#FDE047', '#0284C7', '#082F49'],
  ['demonSupreme', 'Oliy Demon', 'Qora-qizil olovli mutlaq jangchi!', 3150, '#FCA5A5', '#991B1B', '#1F0609', '#030102'],
  ['eclipseSupreme', 'Oliy Tutilish', 'Demon + Angel eng kuchli uyg‘unlik!', 3600, '#FEF08A', '#DC2626', '#1E1B4B', '#05020A'],
  ['omniCrystal', 'Omni Kristal', 'Barcha ranglar birlashgan olmos.', 4200, '#FFFFFF', '#22D3EE', '#7E22CE', '#0A0318'],
  ['celestialCrown', 'Samoviy Toj', 'Oliy osmon shohlarining sferasi.', 5000, '#FFFBEB', '#FACC15', '#1D4ED8', '#060F29'],
  ['grandDiamond100', '100-Olmos Imperatori', '100-olmosli sfera: mutlaq afsona!', 6500, '#FFFFFF', '#38BDF8', '#4F46E5', '#04081D'],
];

export const EXTRA_SKINS: SkinDef[] = [
  ...CORE_EXTRA_SKINS,
  ...MORE_SKIN_SPECS.map(([id, name, desc, cost, hi, mid, deep, edge]) => ({
    id,
    name,
    desc: `${cost} Olmos — ${desc}`,
    unlockType: 'gems' as const,
    unlockValue: cost,
    ...(id === 'angelSupreme'
      ? { theme: 'angel' as const }
      : id === 'demonSupreme'
        ? { theme: 'demon' as const }
        : id === 'eclipseSupreme'
          ? { theme: 'eclipse' as const }
          : {}),
    palette: {
      highlight: hi,
      mid,
      deep,
      edge,
      core: hi,
      ring: mid,
      glow: `${mid}94`,
      particle: hi,
      bgTint: `${mid}28`,
    },
  })),
];
