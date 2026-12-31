export type GardenZoneKind = 'animal' | 'plant';

export interface GardenZoneSpec {
  id: string;
  kind: GardenZoneKind;
  name: string;
  biomeLabel: string;
  emoji: string;
  x: number;
  z: number;
  radius: number;
  groundColor: string;
  accentColor: string;
  fenceColor: string;
  species: Array<{id: string; name: string; emoji: string; cost: number; color: string}>;
  trait: string;
}

export const GARDEN_ZONES: GardenZoneSpec[] = [
  // ===== 5 ANIMAL ZOO HABITATS =====
  {
    id: 'zoo-meadow',
    kind: 'animal',
    name: 'Khu Đồng Cỏ',
    biomeLabel: 'Thảo nguyên xanh',
    emoji: '🐰',
    x: -7,
    z: -5,
    radius: 2.8,
    groundColor: '#4ADE80',
    accentColor: '#16A34A',
    fenceColor: '#92400E',
    trait: 'Cỏ non thoáng đãng, hàng rào gỗ thấp cho loài ăn cỏ hiền lành',
    species: [
      {id: 'bunny', name: 'Thỏ Trắng', emoji: '🐇', cost: 20, color: '#F8FAFC'},
      {id: 'sheep', name: 'Cừu Bông', emoji: '🐑', cost: 35, color: '#FEF9C3'},
    ],
  },
  {
    id: 'zoo-pond',
    kind: 'animal',
    name: 'Hồ Thủy Cầm',
    biomeLabel: 'Đầm nước mát',
    emoji: '🦆',
    x: 0,
    z: -6.5,
    radius: 2.9,
    groundColor: '#38BDF8',
    accentColor: '#0284C7',
    fenceColor: '#64748B',
    trait: 'Mặt nước phẳng lặng có bờ đá cuội và lá sen trú nắng',
    species: [
      {id: 'duck', name: 'Vịt Vàng', emoji: '🦆', cost: 25, color: '#FACC15'},
      {id: 'turtle', name: 'Rùa Xanh', emoji: '🐢', cost: 40, color: '#10B981'},
      {id: 'koi', name: 'Cá Koi', emoji: '🐟', cost: 30, color: '#FB7185'},
    ],
  },
  {
    id: 'zoo-bamboo',
    kind: 'animal',
    name: 'Rừng Trúc Gấu',
    biomeLabel: 'Rừng tre ẩm mát',
    emoji: '🐼',
    x: 7,
    z: -5,
    radius: 2.8,
    groundColor: '#15803D',
    accentColor: '#84CC16',
    fenceColor: '#713F12',
    trait: 'Rừng tre rợp bóng, thân trúc tươi làm nguồn thức ăn chính',
    species: [{id: 'panda', name: 'Gấu Trúc', emoji: '🐼', cost: 60, color: '#E2E8F0'}],
  },
  {
    id: 'zoo-ice',
    kind: 'animal',
    name: 'Vùng Băng Tuyết',
    biomeLabel: 'Cực lạnh băng hà',
    emoji: '🐧',
    x: -7.5,
    z: 2.5,
    radius: 2.7,
    groundColor: '#BAE6FD',
    accentColor: '#0EA5E9',
    fenceColor: '#E0F2FE',
    trait: 'Tảng băng nổi và tuyết trắng quanh năm cho chim cánh cụt',
    species: [{id: 'penguin', name: 'Cánh Cụt', emoji: '🐧', cost: 55, color: '#1E293B'}],
  },
  {
    id: 'zoo-desert',
    kind: 'animal',
    name: 'Khu Sa Mạc Nắng',
    biomeLabel: 'Cồn cát khô nóng',
    emoji: '🐪',
    x: 7.5,
    z: 2.5,
    radius: 2.7,
    groundColor: '#FCD34D',
    accentColor: '#D97706',
    fenceColor: '#B45309',
    trait: 'Cát vàng ấm áp, đá sa thạch và ốc đảo nhỏ',
    species: [
      {id: 'camel', name: 'Lạc Đà', emoji: '🐪', cost: 50, color: '#D97706'},
      {id: 'fennec', name: 'Cáo Fennec', emoji: '🦊', cost: 45, color: '#FDBA74'},
    ],
  },

  // ===== 5 BOTANICAL / PLANT ZONES =====
  {
    id: 'bot-sakura',
    kind: 'plant',
    name: 'Vườn Hoa Anh Đào',
    biomeLabel: 'Ôn đới nở hoa',
    emoji: '🌸',
    x: -4,
    z: 6.5,
    radius: 2.3,
    groundColor: '#FBCFE8',
    accentColor: '#EC4899',
    fenceColor: '#BE185D',
    trait: 'Nhóm cây hoa sắc hồng dịu nhẹ, ưa ánh sáng sớm',
    species: [
      {id: 'sakura', name: 'Anh Đào', emoji: '🌸', cost: 20, color: '#F472B6'},
      {id: 'tulip', name: 'Hoa Tulip', emoji: '🌷', cost: 15, color: '#FB7185'},
    ],
  },
  {
    id: 'bot-tropical',
    kind: 'plant',
    name: 'Rừng Nhiệt Đới',
    biomeLabel: 'Ẩm ướt xanh mướt',
    emoji: '🌿',
    x: 0,
    z: 0,
    radius: 2.2,
    groundColor: '#22C55E',
    accentColor: '#14532D',
    fenceColor: '#166534',
    trait: 'Cây tán lá lớn, dương xỉ và thảo mộc giữ ẩm không khí',
    species: [
      {id: 'fern', name: 'Dương Xỉ', emoji: '🌿', cost: 15, color: '#16A34A'},
      {id: 'palm', name: 'Cọ Cảnh', emoji: '🌴', cost: 25, color: '#15803D'},
    ],
  },
  {
    id: 'bot-cactus',
    kind: 'plant',
    name: 'Khu Xương Rồng',
    biomeLabel: 'Chịu hạn sa mạc',
    emoji: '🌵',
    x: 4,
    z: 6.5,
    radius: 2.3,
    groundColor: '#FDE68A',
    accentColor: '#65A30D',
    fenceColor: '#CA8A04',
    trait: 'Thực vật mọng nước thích nghi đất cát và nắng gắt',
    species: [
      {id: 'cactus', name: 'Xương Rồng', emoji: '🌵', cost: 18, color: '#4D7C0F'},
      {id: 'aloe', name: 'Lô Hội', emoji: '🪴', cost: 22, color: '#84CC16'},
    ],
  },
  {
    id: 'bot-lotus',
    kind: 'plant',
    name: 'Đầm Sen Thủy Sinh',
    biomeLabel: 'Thực vật nổi',
    emoji: '🪷',
    x: -3.6,
    z: -0.6,
    radius: 1.95,
    groundColor: '#06B6D4',
    accentColor: '#EC4899',
    fenceColor: '#0E7490',
    trait: 'Ưa nước tĩnh, thanh lọc hồ và tỏa hương mùa hè',
    species: [{id: 'lotus', name: 'Hoa Sen', emoji: '🪷', cost: 20, color: '#F472B6'}],
  },
  {
    id: 'bot-orchard',
    kind: 'plant',
    name: 'Vườn Cây Ăn Quả',
    biomeLabel: 'Đất phù sa màu mỡ',
    emoji: '🍊',
    x: 3.6,
    z: -0.6,
    radius: 1.95,
    groundColor: '#86EFAC',
    accentColor: '#EA580C',
    fenceColor: '#7C2D12',
    trait: 'Cây trái sai quả và dược liệu giàu dinh dưỡng',
    species: [
      {id: 'orange', name: 'Cây Cam', emoji: '🍊', cost: 25, color: '#F97316'},
      {id: 'strawberry', name: 'Dâu Tây', emoji: '🍓', cost: 18, color: '#EF4444'},
    ],
  },
];

export interface ZoneSaveData {
  owned: Record<string, number>; // speciesId -> count
  level: number; // habitat upgrade level 1..3
  care: number; // hydration / happiness 0..100
}

export interface GardenSaveState {
  spentPoints: number;
  bonusCarePoints: number;
  zones: Record<string, ZoneSaveData>;
}

const STORAGE_KEY = 'mochichill_streak_garden_v1';
export const GARDEN_STARTER_BONUS = 60;

export function defaultGardenState(): GardenSaveState {
  const zones: Record<string, ZoneSaveData> = {};
  for (const z of GARDEN_ZONES) {
    zones[z.id] = {
      owned: z.id === 'zoo-meadow' ? {bunny: 1} : z.id === 'bot-sakura' ? {sakura: 1} : {},
      level: 1,
      care: 75,
    };
  }
  return {spentPoints: 0, bonusCarePoints: 0, zones};
}

export function loadGardenState(): GardenSaveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultGardenState();
    const parsed = JSON.parse(raw) as Partial<GardenSaveState>;
    const base = defaultGardenState();
    return {
      spentPoints: typeof parsed.spentPoints === 'number' ? Math.max(0, parsed.spentPoints) : 0,
      bonusCarePoints: typeof parsed.bonusCarePoints === 'number' ? Math.max(0, parsed.bonusCarePoints) : 0,
      zones: {...base.zones, ...(parsed.zones || {})},
    };
  } catch {
    return defaultGardenState();
  }
}

export function saveGardenState(state: GardenSaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}
