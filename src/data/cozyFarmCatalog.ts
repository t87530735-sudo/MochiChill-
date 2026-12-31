import type {
  AquaticSpecies,
  DecorationKind,
  LandSpecies,
} from '../types/cozyFarm';

export interface CropDef {
  id: string;
  name: string;
  emoji: string;
  growSec: number;
  regrowSec?: number;
  multiHarvest: boolean;
  seedPrice: number;
  sellPrice: number;
  unlockLevel: number;
  xp: number;
  leafColor: string;
  fruitColor: string;
  accentColor: string;
  desc: string;
}

export interface LandAnimalDef {
  species: LandSpecies;
  name: string;
  emoji: string;
  buyPrice: number;
  unlockLevel: number;
  feedId: string;
  produceId: string;
  produceName: string;
  produceEmoji: string;
  produceSellPrice: number;
  produceSec: number;
  xp: number;
  bodyColor: string;
  spotColor: string;
  speed: number;
}

export interface AquaticDef {
  species: AquaticSpecies;
  name: string;
  emoji: string;
  fryPrice: number;
  sellPrice: number;
  growSec: number;
  unlockLevel: number;
  xp: number;
  bodyColor: string;
  accentColor: string;
  swimStyle: 'swim' | 'sidestep' | 'school';
}

export interface FeedDef {
  id: string;
  name: string;
  emoji: string;
  price: number;
  target: 'chicken' | 'cow' | 'sheep' | 'aquatic';
  desc: string;
}

export interface SellableMeta {
  id: string;
  name: string;
  emoji: string;
  sellPrice: number;
  category: 'crop' | 'produce' | 'aquatic' | 'special';
}

export interface DecorationDef {
  kind: DecorationKind;
  name: string;
  emoji: string;
  price: number;
  unlockLevel: number;
  desc: string;
  variants: string[];
}

export const CROPS_CATALOG: CropDef[] = [
  {
    id: 'carrot',
    name: 'Cà Rốt Giòn',
    emoji: '🥕',
    growSec: 18,
    multiHarvest: false,
    seedPrice: 10,
    sellPrice: 24,
    unlockLevel: 1,
    xp: 12,
    leafColor: '#22c55e',
    fruitColor: '#f97316',
    accentColor: '#fed7aa',
    desc: 'Lớn nhanh, rễ cam rực rỡ, thu hoạch 1 lần.',
  },
  {
    id: 'lettuce',
    name: 'Xà Lách Xoăn',
    emoji: '🥬',
    growSec: 22,
    multiHarvest: false,
    seedPrice: 14,
    sellPrice: 32,
    unlockLevel: 1,
    xp: 15,
    leafColor: '#4ade80',
    fruitColor: '#86efac',
    accentColor: '#16a34a',
    desc: 'Lá xanh mơn mởn, giòn ngọt rất được ưa chuộng.',
  },
  {
    id: 'tomato',
    name: 'Cà Chua Bi',
    emoji: '🍅',
    growSec: 28,
    regrowSec: 16,
    multiHarvest: true,
    seedPrice: 26,
    sellPrice: 28,
    unlockLevel: 1,
    xp: 18,
    leafColor: '#16a34a',
    fruitColor: '#ef4444',
    accentColor: '#fca5a5',
    desc: 'Thu hoạch nhiều lần! Sau khi hái tiếp tục ra trái.',
  },
  {
    id: 'strawberry',
    name: 'Dâu Tây Ngọt',
    emoji: '🍓',
    growSec: 36,
    regrowSec: 19,
    multiHarvest: true,
    seedPrice: 38,
    sellPrice: 42,
    unlockLevel: 2,
    xp: 24,
    leafColor: '#22c55e',
    fruitColor: '#f43f5e',
    accentColor: '#fecdd3',
    desc: 'Thu hoạch nhiều lần, mùi thơm dâu chín ngọt ngào.',
  },
  {
    id: 'corn',
    name: 'Ngô Vàng Nắng',
    emoji: '🌽',
    growSec: 40,
    multiHarvest: false,
    seedPrice: 30,
    sellPrice: 70,
    unlockLevel: 2,
    xp: 26,
    leafColor: '#65a30d',
    fruitColor: '#facc15',
    accentColor: '#fef08a',
    desc: 'Thân cao vút đón nắng, bắp vàng óng giá trị cao.',
  },
  {
    id: 'pumpkin',
    name: 'Bí Ngô Khổng Lồ',
    emoji: '🎃',
    growSec: 52,
    multiHarvest: false,
    seedPrice: 48,
    sellPrice: 118,
    unlockLevel: 3,
    xp: 36,
    leafColor: '#15803d',
    fruitColor: '#ea580c',
    accentColor: '#fdba74',
    desc: 'Quả bí tròn mập mạp, bán được rất nhiều Xu.',
  },
  {
    id: 'sunflower',
    name: 'Hoa Hướng Dương',
    emoji: '🌻',
    growSec: 44,
    multiHarvest: false,
    seedPrice: 42,
    sellPrice: 98,
    unlockLevel: 3,
    xp: 30,
    leafColor: '#16a34a',
    fruitColor: '#eab308',
    accentColor: '#78350f',
    desc: 'Bông hoa mặt trời rạng rỡ làm sáng bừng khu vườn.',
  },
  {
    id: 'blueberry',
    name: 'Việt Quất Tím',
    emoji: '🫐',
    growSec: 58,
    regrowSec: 22,
    multiHarvest: true,
    seedPrice: 68,
    sellPrice: 74,
    unlockLevel: 4,
    xp: 42,
    leafColor: '#10b981',
    fruitColor: '#4f46e5',
    accentColor: '#a5b4fc',
    desc: 'Bụi việt quất quý hiếm thu hoạch lặp lại nhiều lần.',
  },
];

export const LAND_ANIMALS_CATALOG: LandAnimalDef[] = [
  {
    species: 'chicken',
    name: 'Gà Mơ Lông Vàng',
    emoji: '🐔',
    buyPrice: 90,
    unlockLevel: 1,
    feedId: 'chicken_feed',
    produceId: 'egg',
    produceName: 'Trứng Gà Tươi',
    produceEmoji: '🥚',
    produceSellPrice: 36,
    produceSec: 24,
    xp: 18,
    bodyColor: '#fef3c7',
    spotColor: '#f59e0b',
    speed: 0.72,
  },
  {
    species: 'cow',
    name: 'Bò Sữa Đốm Nâu',
    emoji: '🐄',
    buyPrice: 220,
    unlockLevel: 2,
    feedId: 'cow_feed',
    produceId: 'milk',
    produceName: 'Sữa Bò Tươi',
    produceEmoji: '🥛',
    produceSellPrice: 78,
    produceSec: 34,
    xp: 28,
    bodyColor: '#ffffff',
    spotColor: '#451a03',
    speed: 0.45,
  },
  {
    species: 'sheep',
    name: 'Cừu Bông Mây Trắng',
    emoji: '🐑',
    buyPrice: 310,
    unlockLevel: 3,
    feedId: 'sheep_feed',
    produceId: 'wool',
    produceName: 'Cuộn Len Mịn',
    produceEmoji: '🧶',
    produceSellPrice: 112,
    produceSec: 40,
    xp: 36,
    bodyColor: '#fffbeb',
    spotColor: '#78350f',
    speed: 0.52,
  },
];

export const AQUATIC_CATALOG: AquaticDef[] = [
  {
    species: 'fish',
    name: 'Cá Chép Vàng',
    emoji: '🐟',
    fryPrice: 35,
    sellPrice: 82,
    growSec: 30,
    unlockLevel: 1,
    xp: 22,
    bodyColor: '#fb923c',
    accentColor: '#fef08a',
    swimStyle: 'swim',
  },
  {
    species: 'crab',
    name: 'Cua Đỏ Bờ Hồ',
    emoji: '🦀',
    fryPrice: 52,
    sellPrice: 118,
    growSec: 38,
    unlockLevel: 2,
    xp: 30,
    bodyColor: '#ef4444',
    accentColor: '#fca5a5',
    swimStyle: 'sidestep',
  },
  {
    species: 'shrimp',
    name: 'Tôm Sú Xanh',
    emoji: '🦐',
    fryPrice: 68,
    sellPrice: 152,
    growSec: 42,
    unlockLevel: 3,
    xp: 38,
    bodyColor: '#38bdf8',
    accentColor: '#bae6fd',
    swimStyle: 'school',
  },
];

export const FEEDS_CATALOG: FeedDef[] = [
  {
    id: 'chicken_feed',
    name: 'Thóc & Cám Gà',
    emoji: '🌾',
    price: 8,
    target: 'chicken',
    desc: 'Dành cho Gà Mơ (tăng no & vui vẻ).',
  },
  {
    id: 'cow_feed',
    name: 'Cỏ Khô & Cám Bò',
    emoji: '🌿',
    price: 15,
    target: 'cow',
    desc: 'Cỏ xanh thơm dịu giúp Bò cho sữa.',
  },
  {
    id: 'sheep_feed',
    name: 'Cỏ Non Chồi Xanh',
    emoji: '🍀',
    price: 20,
    target: 'sheep',
    desc: 'Thức ăn dinh dưỡng giúp Cừu mọc lông mịn.',
  },
  {
    id: 'aquatic_feed',
    name: 'Cám Nổi Thủy Sản',
    emoji: '🫧',
    price: 12,
    target: 'aquatic',
    desc: 'Rải xuống ao cho Cá, Cua & Tôm cùng ăn.',
  },
];

export const DECORATIONS_CATALOG: DecorationDef[] = [
  {
    kind: 'power_pole',
    name: 'Cột Điện Có Dây & Đèn',
    emoji: '🔌',
    price: 65,
    unlockLevel: 1,
    desc: 'Tự nối dây điện giữa các cột và bật đèn vàng ấm áp khi trời tối.',
    variants: ['Cột gỗ cổ điển', 'Cột đèn cổ ngỗng'],
  },
  {
    kind: 'pond',
    name: 'Hồ Nước / Ao Nuôi',
    emoji: '🏞️',
    price: 140,
    unlockLevel: 2,
    desc: 'Lấy nước tưới cây, câu cá hoặc nâng cấp thả Cá, Cua, Tôm.',
    variants: ['Ao đá cuội'],
  },
  {
    kind: 'ornamental_tree',
    name: 'Cây Cảnh Tán Tròn',
    emoji: '🌳',
    price: 45,
    unlockLevel: 1,
    desc: 'Tỏa bóng mát, thỉnh thoảng rụng lá bay theo gió rất chill.',
    variants: ['Cây xanh tươi', 'Hoa anh đào hồng', 'Cây cam chín'],
  },
  {
    kind: 'flower_bed',
    name: 'Bồn Hoa Sắc Màu',
    emoji: '🌷',
    price: 28,
    unlockLevel: 1,
    desc: 'Tô điểm lối đi nông trại với hoa nở rực rỡ.',
    variants: ['Hoa tulip hồng', 'Hoa cúc vàng', 'Hoa oải hương'],
  },
  {
    kind: 'wooden_bench',
    name: 'Ghế Gỗ Thư Giãn',
    emoji: '🪑',
    price: 40,
    unlockLevel: 1,
    desc: 'Ghế nghỉ chân hướng 4 chiều cạnh vườn hoặc bờ ao.',
    variants: ['Gỗ sồi ấm'],
  },
  {
    kind: 'lamp_post',
    name: 'Đèn Lồng Sân Vườn',
    emoji: '🏮',
    price: 50,
    unlockLevel: 1,
    desc: 'Chiếu sáng ấm áp quanh sân vào buổi hoàng hôn & ban đêm.',
    variants: ['Đèn đồng cổ'],
  },
  {
    kind: 'fence',
    name: 'Hàng Rào Gỗ Tròn',
    emoji: '🪵',
    price: 18,
    unlockLevel: 1,
    desc: 'Quây gọn lối đi và khu chuồng trại.',
    variants: ['Gỗ thông'],
  },
];

export const SPECIAL_FISHING_CATCHES: SellableMeta[] = [
  {
    id: 'golden_koi',
    name: 'Cá Koi Hoàng Kim',
    emoji: '🐠',
    sellPrice: 185,
    category: 'special',
  },
  {
    id: 'pearl_shell',
    name: 'Vỏ Sò Ngọc Trai',
    emoji: '🐚',
    sellPrice: 145,
    category: 'special',
  },
  {
    id: 'lucky_clover_bottle',
    name: 'Chai Cỏ Bốn Lá',
    emoji: '🍾',
    sellPrice: 130,
    category: 'special',
  },
];

export const ALMANAC_EXCLUSIVE_REWARD = {
  coins: 500,
  badgeTitle: 'Huyền Thoại Nông Trại Mochi',
  bonusDecorationKind: 'ornamental_tree' as DecorationKind,
  bonusVariant: 1,
};

export interface FarmUpgradeCost {
  nextLevel: number;
  requiredXp: number;
  coinCost: number;
  gridSize: number;
  inventoryCap: number;
  pondMaxCap: number;
  unlockSummary: string;
}

export const FARM_UPGRADE_TIERS: FarmUpgradeCost[] = [
  {
    nextLevel: 2,
    requiredXp: 80,
    coinCost: 160,
    gridSize: 8,
    inventoryCap: 60,
    pondMaxCap: 5,
    unlockSummary: 'Mở rộng đất 8×8 · Kho 60 ô · Ao 5 con · Mở Dâu tây, Ngô, Bò, Cua',
  },
  {
    nextLevel: 3,
    requiredXp: 210,
    coinCost: 340,
    gridSize: 10,
    inventoryCap: 95,
    pondMaxCap: 8,
    unlockSummary: 'Mở rộng đất 10×10 · Kho 95 ô · Ao 8 con · Mở Bí ngô, Hướng dương, Cừu, Tôm',
  },
  {
    nextLevel: 4,
    requiredXp: 420,
    coinCost: 620,
    gridSize: 12,
    inventoryCap: 150,
    pondMaxCap: 12,
    unlockSummary: 'Đất tối đa 12×12 · Kho 150 ô · Ao 12 con · Mở Việt quất Tím',
  },
];

export function getCropDef(id: string | null | undefined): CropDef | undefined {
  return CROPS_CATALOG.find((c) => c.id === id);
}

export function getLandAnimalDef(species: LandSpecies): LandAnimalDef {
  return LAND_ANIMALS_CATALOG.find((a) => a.species === species) ?? LAND_ANIMALS_CATALOG[0];
}

export function getAquaticDef(species: AquaticSpecies): AquaticDef {
  return AQUATIC_CATALOG.find((a) => a.species === species) ?? AQUATIC_CATALOG[0];
}

export function getFeedDef(id: string): FeedDef | undefined {
  return FEEDS_CATALOG.find((f) => f.id === id);
}

export function getDecorationDef(kind: DecorationKind): DecorationDef {
  return DECORATIONS_CATALOG.find((d) => d.kind === kind) ?? DECORATIONS_CATALOG[0];
}

export function getAllSellableMetas(): Record<string, SellableMeta> {
  const map: Record<string, SellableMeta> = {};
  for (const c of CROPS_CATALOG) {
    map[c.id] = {
      id: c.id,
      name: c.name,
      emoji: c.emoji,
      sellPrice: c.sellPrice,
      category: 'crop',
    };
  }
  for (const a of LAND_ANIMALS_CATALOG) {
    map[a.produceId] = {
      id: a.produceId,
      name: a.produceName,
      emoji: a.produceEmoji,
      sellPrice: a.produceSellPrice,
      category: 'produce',
    };
  }
  for (const aq of AQUATIC_CATALOG) {
    map[aq.species] = {
      id: aq.species,
      name: aq.name,
      emoji: aq.emoji,
      sellPrice: aq.sellPrice,
      category: 'aquatic',
    };
  }
  for (const sp of SPECIAL_FISHING_CATCHES) {
    map[sp.id] = sp;
  }
  return map;
}

export const SELLABLE_METAS = getAllSellableMetas();
