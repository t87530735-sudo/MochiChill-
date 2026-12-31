import type {
  VoxelArmorType,
  VoxelFurnaceOre,
  VoxelWeatherKind,
} from '../types/hub';

export type VoxelBlockCategory =
  | 'all'
  | 'building'
  | 'slabs-stairs'
  | 'wood-stone'
  | 'nature'
  | 'biomes-updates'
  | 'decor-light'
  | 'interactive'
  | 'ores-color';

export type VoxelBlockShape =
  | 'cube'
  | 'door2'
  | 'window'
  | 'slab'
  | 'stairs'
  | 'torch'
  | 'trapdoor'
  | 'cushion'
  | 'furnace'
  | 'armor-stand'
  | 'armor-item';

export type VoxelBlockPattern =
  | 'grass'
  | 'dirt'
  | 'cobble'
  | 'stone'
  | 'log'
  | 'planks'
  | 'brick'
  | 'tile'
  | 'sand'
  | 'leaves'
  | 'water'
  | 'glass'
  | 'ice'
  | 'snow'
  | 'lantern'
  | 'glowstone'
  | 'sea-lantern'
  | 'bulb-lamp'
  | 'wood-door'
  | 'iron-door'
  | 'cherry-door'
  | 'wood-window'
  | 'modern-window'
  | 'ore-block'
  | 'wool'
  | 'netherrack'
  | 'obsidian'
  | 'shroomlight'
  | 'amethyst'
  | 'deepslate'
  | 'copper'
  | 'oxidized-copper'
  | 'sculk'
  | 'bamboo'
  | 'copper-bulb'
  | 'mud-bricks'
  | 'moss'
  | 'prismarine'
  | 'red-sand'
  | 'cactus'
  | 'pumpkin'
  | 'quartz'
  | 'torch'
  | 'soul-torch'
  | 'redstone-torch'
  | 'trapdoor'
  | 'iron-trapdoor'
  | 'cushion'
  | 'sofa-cushion'
  | 'furnace'
  | 'armor-stand'
  | 'armor';

export interface VoxelBlockDef {
  id: number;
  name: string;
  icon?: string;
  category: Exclude<VoxelBlockCategory, 'all'>;
  shape?: VoxelBlockShape;
  armorType?: VoxelArmorType;
  lightColorHex?: number;
  updateTag?: string;
  colorHex: number;
  accentHex?: number;
  roughness: number;
  metalness: number;
  emissiveHex?: number;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  pattern: VoxelBlockPattern;
  breakable?: boolean;
}

export const VOXEL_BLOCKS: readonly VoxelBlockDef[] = [
  {
    id: 1,
    name: 'Cỏ Xanh',
    category: 'nature',
    colorHex: 0x34c759,
    accentHex: 0x1e8e3e,
    roughness: 0.85,
    metalness: 0.02,
    pattern: 'grass',
    breakable: true,
  },
  {
    id: 2,
    name: 'Đất Nâu',
    category: 'nature',
    colorHex: 0x8b5a2b,
    accentHex: 0x5c3818,
    roughness: 0.92,
    metalness: 0.0,
    pattern: 'dirt',
    breakable: true,
  },
  {
    id: 3,
    name: 'Đá Cuội',
    category: 'wood-stone',
    colorHex: 0x7c8591,
    accentHex: 0x4b5563,
    roughness: 0.86,
    metalness: 0.06,
    pattern: 'cobble',
    breakable: true,
  },
  {
    id: 4,
    name: 'Đá Mịn',
    category: 'wood-stone',
    colorHex: 0x94a3b8,
    accentHex: 0x64748b,
    roughness: 0.62,
    metalness: 0.1,
    pattern: 'stone',
    breakable: true,
  },
  {
    id: 5,
    name: 'Gỗ Sồi',
    category: 'wood-stone',
    colorHex: 0x6f4726,
    accentHex: 0x4a2c14,
    roughness: 0.85,
    metalness: 0.02,
    pattern: 'log',
    breakable: true,
  },
  {
    id: 6,
    name: 'Ván Gỗ Sồi',
    category: 'wood-stone',
    colorHex: 0xc28749,
    accentHex: 0x8c5723,
    roughness: 0.76,
    metalness: 0.02,
    pattern: 'planks',
    breakable: true,
  },
  {
    id: 7,
    name: 'Ván Bạch Dương',
    category: 'wood-stone',
    colorHex: 0xe6d3a7,
    accentHex: 0xc1aa7a,
    roughness: 0.74,
    metalness: 0.02,
    pattern: 'planks',
    breakable: true,
  },
  {
    id: 8,
    name: 'Gỗ Tối Màu',
    category: 'wood-stone',
    colorHex: 0x4a2e1b,
    accentHex: 0x2d1a0d,
    roughness: 0.8,
    metalness: 0.03,
    pattern: 'planks',
    breakable: true,
  },
  {
    id: 9,
    name: 'Gạch Đỏ',
    category: 'building',
    colorHex: 0xc24136,
    accentHex: 0xe8ddd0,
    roughness: 0.82,
    metalness: 0.04,
    pattern: 'brick',
    breakable: true,
  },
  {
    id: 10,
    name: 'Ngói Đỏ',
    category: 'building',
    colorHex: 0x991b1b,
    accentHex: 0x691010,
    roughness: 0.65,
    metalness: 0.08,
    pattern: 'tile',
    breakable: true,
  },
  {
    id: 11,
    name: 'Cát Vàng',
    category: 'nature',
    colorHex: 0xe9d38e,
    accentHex: 0xcab065,
    roughness: 0.9,
    metalness: 0.0,
    pattern: 'sand',
    breakable: true,
  },
  {
    id: 12,
    name: 'Đá Cát',
    category: 'building',
    colorHex: 0xd9be7a,
    accentHex: 0xb3944c,
    roughness: 0.76,
    metalness: 0.03,
    pattern: 'stone',
    breakable: true,
  },
  {
    id: 13,
    name: 'Lá Cây',
    category: 'nature',
    colorHex: 0x2ea043,
    accentHex: 0x166534,
    roughness: 0.88,
    metalness: 0.0,
    pattern: 'leaves',
    breakable: true,
  },
  {
    id: 14,
    name: 'Hoa Anh Đào',
    category: 'nature',
    updateTag: '1.20 Trails',
    colorHex: 0xf472b6,
    accentHex: 0xfce7f3,
    roughness: 0.82,
    metalness: 0.0,
    pattern: 'leaves',
    breakable: true,
  },
  {
    id: 15,
    name: 'Nước Xanh',
    category: 'nature',
    colorHex: 0x0ea5e9,
    accentHex: 0x7dd3fc,
    roughness: 0.14,
    metalness: 0.1,
    transparent: true,
    opacity: 0.74,
    pattern: 'water',
    breakable: true,
  },
  {
    id: 16,
    name: 'Kính Trong',
    category: 'building',
    colorHex: 0xbae6fd,
    accentHex: 0xffffff,
    roughness: 0.12,
    metalness: 0.18,
    transparent: true,
    opacity: 0.45,
    pattern: 'glass',
    breakable: true,
  },
  {
    id: 17,
    name: 'Băng Tuyết',
    category: 'nature',
    colorHex: 0x7dd3fc,
    accentHex: 0xe0f2fe,
    roughness: 0.18,
    metalness: 0.12,
    transparent: true,
    opacity: 0.78,
    pattern: 'ice',
    breakable: true,
  },
  {
    id: 18,
    name: 'Tuyết Trắng',
    category: 'nature',
    colorHex: 0xf8fafc,
    accentHex: 0xcbd5e1,
    roughness: 0.85,
    metalness: 0.02,
    pattern: 'snow',
    breakable: true,
  },
  {
    id: 19,
    name: 'Đèn Lồng',
    icon: '🏮',
    category: 'decor-light',
    lightColorHex: 0xffb74d,
    colorHex: 0xf59e0b,
    accentHex: 0xfef08a,
    roughness: 0.35,
    metalness: 0.15,
    emissiveHex: 0xffc83d,
    emissiveIntensity: 1.15,
    pattern: 'lantern',
    breakable: true,
  },
  {
    id: 20,
    name: 'Đá Phát Sáng',
    icon: '✨',
    category: 'decor-light',
    lightColorHex: 0xfde047,
    colorHex: 0xfde047,
    accentHex: 0xd97706,
    roughness: 0.4,
    metalness: 0.08,
    emissiveHex: 0xfde047,
    emissiveIntensity: 1.05,
    pattern: 'glowstone',
    breakable: true,
  },
  {
    id: 21,
    name: 'Đèn Biển',
    icon: '💠',
    category: 'decor-light',
    lightColorHex: 0x5eead4,
    colorHex: 0x67e8f9,
    accentHex: 0xecfeff,
    roughness: 0.25,
    metalness: 0.15,
    emissiveHex: 0x5eead4,
    emissiveIntensity: 0.95,
    pattern: 'sea-lantern',
    breakable: true,
  },
  {
    id: 22,
    name: 'Khối Sắt',
    category: 'ores-color',
    colorHex: 0xd1d5db,
    accentHex: 0x9ca3af,
    roughness: 0.26,
    metalness: 0.78,
    pattern: 'ore-block',
    breakable: true,
  },
  {
    id: 23,
    name: 'Khối Vàng',
    category: 'ores-color',
    colorHex: 0xfacc15,
    accentHex: 0xca8a04,
    roughness: 0.22,
    metalness: 0.85,
    pattern: 'ore-block',
    breakable: true,
  },
  {
    id: 24,
    name: 'Kim Cương',
    category: 'ores-color',
    colorHex: 0x22d3ee,
    accentHex: 0x06b6d4,
    roughness: 0.18,
    metalness: 0.55,
    pattern: 'ore-block',
    breakable: true,
  },
  {
    id: 25,
    name: 'Ngọc Lục Bảo',
    category: 'ores-color',
    colorHex: 0x10b981,
    accentHex: 0x059669,
    roughness: 0.2,
    metalness: 0.5,
    pattern: 'ore-block',
    breakable: true,
  },
  {
    id: 26,
    name: 'Len Hồng',
    category: 'ores-color',
    colorHex: 0xf43f5e,
    accentHex: 0xfda4af,
    roughness: 0.92,
    metalness: 0.0,
    pattern: 'wool',
    breakable: true,
  },
  {
    id: 27,
    name: 'Len Tím',
    category: 'ores-color',
    colorHex: 0x8b5cf6,
    accentHex: 0xc4b5fd,
    roughness: 0.92,
    metalness: 0.0,
    pattern: 'wool',
    breakable: true,
  },
  {
    id: 28,
    name: 'Đá Nền',
    category: 'wood-stone',
    colorHex: 0x334155,
    accentHex: 0x1e293b,
    roughness: 0.95,
    metalness: 0.12,
    pattern: 'cobble',
    breakable: false,
  },
  {
    id: 29,
    name: 'Đèn Bóng Sáng',
    icon: '💡',
    category: 'decor-light',
    lightColorHex: 0xffe484,
    colorHex: 0xfef3c7,
    accentHex: 0xf59e0b,
    roughness: 0.25,
    metalness: 0.2,
    emissiveHex: 0xffdf6b,
    emissiveIntensity: 1.25,
    pattern: 'bulb-lamp',
    breakable: true,
  },
  {
    id: 30,
    name: 'Cửa Gỗ Sồi (2 Ô)',
    icon: '🚪',
    category: 'building',
    shape: 'door2',
    colorHex: 0x9c6130,
    accentHex: 0x5c3415,
    roughness: 0.72,
    metalness: 0.06,
    pattern: 'wood-door',
    breakable: true,
  },
  {
    id: 31,
    name: 'Cửa Sắt (2 Ô)',
    icon: '🚪',
    category: 'building',
    shape: 'door2',
    colorHex: 0xcbd5e1,
    accentHex: 0x475569,
    roughness: 0.3,
    metalness: 0.65,
    pattern: 'iron-door',
    breakable: true,
  },
  {
    id: 32,
    name: 'Cửa Sổ Gỗ',
    icon: '🪟',
    category: 'building',
    shape: 'window',
    colorHex: 0x93c5fd,
    accentHex: 0x854d0e,
    roughness: 0.18,
    metalness: 0.12,
    transparent: true,
    opacity: 0.76,
    pattern: 'wood-window',
    breakable: true,
  },
  {
    id: 33,
    name: 'Cửa Sổ Khung Đen',
    icon: '🪟',
    category: 'building',
    shape: 'window',
    colorHex: 0xbae6fd,
    accentHex: 0x1e293b,
    roughness: 0.14,
    metalness: 0.25,
    transparent: true,
    opacity: 0.72,
    pattern: 'modern-window',
    breakable: true,
  },
  {
    id: 34,
    name: 'Cửa Anh Đào (2 Ô)',
    icon: '🌸',
    category: 'building',
    shape: 'door2',
    updateTag: '1.20 Trails',
    colorHex: 0xf9a8d4,
    accentHex: 0xbe185d,
    roughness: 0.68,
    metalness: 0.06,
    pattern: 'cherry-door',
    breakable: true,
  },

  // --- CÁC UPDATE & BIOME MỚI (35..51) ---
  {
    id: 35,
    name: 'Đá Nether Đỏ',
    category: 'biomes-updates',
    updateTag: '1.16 Nether',
    colorHex: 0x7f1d1d,
    accentHex: 0x450a0a,
    roughness: 0.88,
    metalness: 0.04,
    pattern: 'netherrack',
    breakable: true,
  },
  {
    id: 36,
    name: 'Hắc Diện Thạch',
    category: 'biomes-updates',
    updateTag: '1.16 Nether',
    colorHex: 0x1e132c,
    accentHex: 0x4c1d95,
    roughness: 0.38,
    metalness: 0.22,
    pattern: 'obsidian',
    breakable: true,
  },
  {
    id: 37,
    name: 'Đèn Nấm Nether',
    icon: '🍄',
    category: 'decor-light',
    updateTag: '1.16 Nether',
    lightColorHex: 0xfb923c,
    colorHex: 0xfb923c,
    accentHex: 0xfef08a,
    roughness: 0.45,
    metalness: 0.05,
    emissiveHex: 0xf97316,
    emissiveIntensity: 1.05,
    pattern: 'shroomlight',
    breakable: true,
  },
  {
    id: 38,
    name: 'Thạch Anh Tím',
    icon: '🔮',
    category: 'biomes-updates',
    updateTag: '1.17 Caves',
    colorHex: 0xa855f7,
    accentHex: 0xe9d5ff,
    roughness: 0.22,
    metalness: 0.35,
    emissiveHex: 0x7e22ce,
    emissiveIntensity: 0.25,
    pattern: 'amethyst',
    breakable: true,
  },
  {
    id: 39,
    name: 'Gạch Đá Sâu',
    category: 'biomes-updates',
    updateTag: '1.18 Cliffs',
    colorHex: 0x475569,
    accentHex: 0x1e293b,
    roughness: 0.78,
    metalness: 0.08,
    pattern: 'deepslate',
    breakable: true,
  },
  {
    id: 40,
    name: 'Khối Đồng Cam',
    category: 'biomes-updates',
    updateTag: '1.17 Caves',
    colorHex: 0xd97745,
    accentHex: 0x9a3412,
    roughness: 0.28,
    metalness: 0.75,
    pattern: 'copper',
    breakable: true,
  },
  {
    id: 41,
    name: 'Đồng Xanh Rêu',
    category: 'biomes-updates',
    updateTag: '1.17 Caves',
    colorHex: 0x4db69c,
    accentHex: 0x2c7a6b,
    roughness: 0.48,
    metalness: 0.45,
    pattern: 'oxidized-copper',
    breakable: true,
  },
  {
    id: 42,
    name: 'Khối Sculk',
    icon: '🌌',
    category: 'biomes-updates',
    updateTag: '1.19 Wild',
    colorHex: 0x091f2c,
    accentHex: 0x06b6d4,
    roughness: 0.52,
    metalness: 0.2,
    emissiveHex: 0x0891b2,
    emissiveIntensity: 0.32,
    pattern: 'sculk',
    breakable: true,
  },
  {
    id: 43,
    name: 'Ván Gỗ Anh Đào',
    category: 'biomes-updates',
    updateTag: '1.20 Trails',
    colorHex: 0xfbcfe8,
    accentHex: 0xdb2777,
    roughness: 0.72,
    metalness: 0.02,
    pattern: 'planks',
    breakable: true,
  },
  {
    id: 44,
    name: 'Tre Vàng Đan',
    category: 'biomes-updates',
    updateTag: '1.20 Trails',
    colorHex: 0xeab308,
    accentHex: 0xa16207,
    roughness: 0.68,
    metalness: 0.04,
    pattern: 'bamboo',
    breakable: true,
  },
  {
    id: 45,
    name: 'Đèn Đồng Thử Thách',
    icon: '🟠',
    category: 'interactive',
    updateTag: '1.21 Trials',
    lightColorHex: 0xfbbf24,
    colorHex: 0xb45309,
    accentHex: 0xfde047,
    roughness: 0.28,
    metalness: 0.65,
    emissiveHex: 0xf59e0b,
    emissiveIntensity: 0.9,
    pattern: 'copper-bulb',
    breakable: true,
  },
  {
    id: 46,
    name: 'Gạch Bùn Đầm Lầy',
    category: 'biomes-updates',
    updateTag: '1.19 Swamp',
    colorHex: 0x786352,
    accentHex: 0x4a3b30,
    roughness: 0.85,
    metalness: 0.02,
    pattern: 'mud-bricks',
    breakable: true,
  },
  {
    id: 47,
    name: 'Khối Rêu Xanh',
    category: 'biomes-updates',
    updateTag: 'Lush Caves',
    colorHex: 0x4d7c0f,
    accentHex: 0x84cc16,
    roughness: 0.94,
    metalness: 0.0,
    pattern: 'moss',
    breakable: true,
  },
  {
    id: 48,
    name: 'Đá Đại Dương',
    category: 'biomes-updates',
    updateTag: '1.13 Ocean',
    colorHex: 0x2dd4bf,
    accentHex: 0x0f766e,
    roughness: 0.45,
    metalness: 0.15,
    pattern: 'prismarine',
    breakable: true,
  },
  {
    id: 49,
    name: 'Cát Đỏ Hoang Mạc',
    category: 'biomes-updates',
    updateTag: 'Badlands',
    colorHex: 0xd97736,
    accentHex: 0x9a3412,
    roughness: 0.9,
    metalness: 0.0,
    pattern: 'red-sand',
    breakable: true,
  },
  {
    id: 50,
    name: 'Xương Rồng Sa Mạc',
    icon: '🌵',
    category: 'biomes-updates',
    updateTag: 'Desert',
    colorHex: 0x15803d,
    accentHex: 0x14532d,
    roughness: 0.82,
    metalness: 0.0,
    pattern: 'cactus',
    breakable: true,
  },
  {
    id: 51,
    name: 'Bí Ngô Phát Sáng',
    icon: '🎃',
    category: 'decor-light',
    updateTag: 'Chủ đề Lễ Hội',
    lightColorHex: 0xfb923c,
    colorHex: 0xea580c,
    accentHex: 0xfef08a,
    roughness: 0.65,
    metalness: 0.02,
    emissiveHex: 0xf59e0b,
    emissiveIntensity: 0.85,
    pattern: 'pumpkin',
    breakable: true,
  },

  // --- PHIẾN (SLABS) & CẦU THANG (STAIRS) (52..59) ---
  {
    id: 52,
    name: 'Phiến Gỗ Sồi',
    category: 'slabs-stairs',
    shape: 'slab',
    colorHex: 0xc28749,
    accentHex: 0x8c5723,
    roughness: 0.76,
    metalness: 0.02,
    pattern: 'planks',
    breakable: true,
  },
  {
    id: 53,
    name: 'Phiến Đá Mịn',
    category: 'slabs-stairs',
    shape: 'slab',
    colorHex: 0x94a3b8,
    accentHex: 0x64748b,
    roughness: 0.62,
    metalness: 0.1,
    pattern: 'stone',
    breakable: true,
  },
  {
    id: 54,
    name: 'Phiến Gạch Đỏ',
    category: 'slabs-stairs',
    shape: 'slab',
    colorHex: 0xc24136,
    accentHex: 0xe8ddd0,
    roughness: 0.82,
    metalness: 0.04,
    pattern: 'brick',
    breakable: true,
  },
  {
    id: 55,
    name: 'Phiến Thạch Anh',
    category: 'slabs-stairs',
    shape: 'slab',
    colorHex: 0xf1f5f9,
    accentHex: 0xcbd5e1,
    roughness: 0.35,
    metalness: 0.06,
    pattern: 'quartz',
    breakable: true,
  },
  {
    id: 56,
    name: 'Cầu Thang Gỗ Sồi',
    category: 'slabs-stairs',
    shape: 'stairs',
    colorHex: 0xc28749,
    accentHex: 0x8c5723,
    roughness: 0.76,
    metalness: 0.02,
    pattern: 'planks',
    breakable: true,
  },
  {
    id: 57,
    name: 'Cầu Thang Đá Cuội',
    category: 'slabs-stairs',
    shape: 'stairs',
    colorHex: 0x7c8591,
    accentHex: 0x4b5563,
    roughness: 0.86,
    metalness: 0.06,
    pattern: 'cobble',
    breakable: true,
  },
  {
    id: 58,
    name: 'Cầu Thang Gạch Đỏ',
    category: 'slabs-stairs',
    shape: 'stairs',
    colorHex: 0xc24136,
    accentHex: 0xe8ddd0,
    roughness: 0.82,
    metalness: 0.04,
    pattern: 'brick',
    breakable: true,
  },
  {
    id: 59,
    name: 'Cầu Thang Thạch Anh',
    category: 'slabs-stairs',
    shape: 'stairs',
    colorHex: 0xf1f5f9,
    accentHex: 0xcbd5e1,
    roughness: 0.35,
    metalness: 0.06,
    pattern: 'quartz',
    breakable: true,
  },

  // --- ĐUỐC (TORCHES) (60..62) ---
  {
    id: 60,
    name: 'Đuốc Gỗ Sáng',
    icon: '🔥',
    category: 'decor-light',
    shape: 'torch',
    lightColorHex: 0xffa73b,
    colorHex: 0x784421,
    accentHex: 0xfde047,
    roughness: 0.45,
    metalness: 0.05,
    emissiveHex: 0xff9f2e,
    emissiveIntensity: 1.35,
    pattern: 'torch',
    breakable: true,
  },
  {
    id: 61,
    name: 'Đuốc Linh Hồn',
    icon: '🩵',
    category: 'decor-light',
    shape: 'torch',
    updateTag: '1.16 Nether',
    lightColorHex: 0x38bdf8,
    colorHex: 0x5c3a21,
    accentHex: 0x38bdf8,
    roughness: 0.42,
    metalness: 0.08,
    emissiveHex: 0x22d3ee,
    emissiveIntensity: 1.35,
    pattern: 'soul-torch',
    breakable: true,
  },
  {
    id: 62,
    name: 'Đuốc Redstone',
    icon: '❤️',
    category: 'decor-light',
    shape: 'torch',
    lightColorHex: 0xf87171,
    colorHex: 0x6b3e1f,
    accentHex: 0xef4444,
    roughness: 0.42,
    metalness: 0.1,
    emissiveHex: 0xef4444,
    emissiveIntensity: 1.2,
    pattern: 'redstone-torch',
    breakable: true,
  },

  // --- KHỐI TƯƠNG TÁC MỚI (63..68) ---
  {
    id: 63,
    name: 'Cửa Sập Gỗ Sồi',
    icon: '🪵',
    category: 'interactive',
    shape: 'trapdoor',
    colorHex: 0xa66b38,
    accentHex: 0x5c3415,
    roughness: 0.72,
    metalness: 0.05,
    pattern: 'trapdoor',
    breakable: true,
  },
  {
    id: 64,
    name: 'Cửa Sập Sắt',
    icon: '🔩',
    category: 'interactive',
    shape: 'trapdoor',
    colorHex: 0xcbd5e1,
    accentHex: 0x475569,
    roughness: 0.3,
    metalness: 0.68,
    pattern: 'iron-trapdoor',
    breakable: true,
  },
  {
    id: 65,
    name: 'Nệm Ngồi Ấm Áp',
    icon: '🪑',
    category: 'interactive',
    shape: 'cushion',
    colorHex: 0xe11d48,
    accentHex: 0xfef3c7,
    roughness: 0.88,
    metalness: 0.0,
    pattern: 'cushion',
    breakable: true,
  },
  {
    id: 66,
    name: 'Ghế Đệm Chill',
    icon: '🛋️',
    category: 'interactive',
    shape: 'cushion',
    colorHex: 0x0d9488,
    accentHex: 0x99f6e4,
    roughness: 0.86,
    metalness: 0.02,
    pattern: 'sofa-cushion',
    breakable: true,
  },
  {
    id: 67,
    name: 'Lò Nung',
    icon: '🔥',
    category: 'interactive',
    shape: 'furnace',
    lightColorHex: 0xf97316,
    colorHex: 0x6b7280,
    accentHex: 0xf97316,
    roughness: 0.78,
    metalness: 0.14,
    emissiveHex: 0xea580c,
    emissiveIntensity: 0.45,
    pattern: 'furnace',
    breakable: true,
  },
  {
    id: 68,
    name: 'Giá Để Giáp',
    icon: '🛡️',
    category: 'interactive',
    shape: 'armor-stand',
    colorHex: 0xc28749,
    accentHex: 0x64748b,
    roughness: 0.68,
    metalness: 0.18,
    pattern: 'armor-stand',
    breakable: true,
  },

  // --- CÁC LOẠI GIÁP MẶC & TRƯNG BÀY (69..74) ---
  {
    id: 69,
    name: 'Giáp Da',
    icon: '🧥',
    category: 'interactive',
    shape: 'armor-item',
    armorType: 'leather',
    colorHex: 0x9a582f,
    accentHex: 0x5c3415,
    roughness: 0.78,
    metalness: 0.05,
    pattern: 'armor',
    breakable: true,
  },
  {
    id: 70,
    name: 'Giáp Sắt',
    icon: '⛓️',
    category: 'interactive',
    shape: 'armor-item',
    armorType: 'iron',
    colorHex: 0xd8dee9,
    accentHex: 0x64748b,
    roughness: 0.28,
    metalness: 0.82,
    pattern: 'armor',
    breakable: true,
  },
  {
    id: 71,
    name: 'Giáp Vàng',
    icon: '👑',
    category: 'interactive',
    shape: 'armor-item',
    armorType: 'gold',
    colorHex: 0xfacc15,
    accentHex: 0xb45309,
    roughness: 0.2,
    metalness: 0.88,
    pattern: 'armor',
    breakable: true,
  },
  {
    id: 72,
    name: 'Giáp Kim Cương',
    icon: '💎',
    category: 'interactive',
    shape: 'armor-item',
    armorType: 'diamond',
    colorHex: 0x22d3ee,
    accentHex: 0x0e7490,
    roughness: 0.18,
    metalness: 0.65,
    pattern: 'armor',
    breakable: true,
  },
  {
    id: 73,
    name: 'Giáp Netherite',
    icon: '🖤',
    category: 'interactive',
    shape: 'armor-item',
    armorType: 'netherite',
    updateTag: '1.16 Nether',
    colorHex: 0x443d47,
    accentHex: 0xd97706,
    roughness: 0.34,
    metalness: 0.76,
    pattern: 'armor',
    breakable: true,
  },
  {
    id: 74,
    name: 'Giáp Ngọc Lục Bảo',
    icon: '✳️',
    category: 'interactive',
    shape: 'armor-item',
    armorType: 'emerald',
    colorHex: 0x10b981,
    accentHex: 0x065f46,
    roughness: 0.2,
    metalness: 0.68,
    pattern: 'armor',
    breakable: true,
  },
];

export const MAX_VOXEL_BLOCK_ID = 74;
export const DEFAULT_HOTBAR_BLOCKS = [1, 6, 52, 56, 30, 63, 60, 67, 68];

export const VOXEL_ARMOR_META: Record<
  VoxelArmorType,
  {name: string; icon: string; primaryHex: number; trimHex: number; defense: number; blockId: number}
> = {
  leather: {name: 'Giáp Da', icon: '🧥', primaryHex: 0x9a582f, trimHex: 0x5c3415, defense: 7, blockId: 69},
  iron: {name: 'Giáp Sắt', icon: '⛓️', primaryHex: 0xd8dee9, trimHex: 0x64748b, defense: 15, blockId: 70},
  gold: {name: 'Giáp Vàng', icon: '👑', primaryHex: 0xfacc15, trimHex: 0xb45309, defense: 11, blockId: 71},
  diamond: {name: 'Giáp Kim Cương', icon: '💎', primaryHex: 0x22d3ee, trimHex: 0x0e7490, defense: 20, blockId: 72},
  netherite: {name: 'Giáp Netherite', icon: '🖤', primaryHex: 0x443d47, trimHex: 0xd97706, defense: 24, blockId: 73},
  emerald: {name: 'Giáp Ngọc Lục Bảo', icon: '✳️', primaryHex: 0x10b981, trimHex: 0x065f46, defense: 22, blockId: 74},
};

export const VOXEL_FURNACE_RECIPES: ReadonlyArray<{
  oreType: VoxelFurnaceOre;
  inputName: string;
  outputName: string;
  icon: string;
  colorClass: string;
}> = [
  {oreType: 'iron', inputName: 'Quặng Sắt Thô', outputName: 'Thỏi Sắt Sáng', icon: '⛓️', colorClass: 'text-slate-200'},
  {oreType: 'gold', inputName: 'Quặng Vàng Thô', outputName: 'Thỏi Vàng Ròng', icon: '🪙', colorClass: 'text-amber-300'},
  {oreType: 'sand', inputName: 'Cát Vàng', outputName: 'Kính Pha Lê', icon: '🪟', colorClass: 'text-sky-300'},
  {oreType: 'clay', inputName: 'Đất Bùn Sét', outputName: 'Gạch Nung Đỏ', icon: '🧱', colorClass: 'text-rose-300'},
  {oreType: 'debris', inputName: 'Mảnh Cổ Đại 1.16', outputName: 'Phôi Netherite', icon: '🖤', colorClass: 'text-purple-300'},
];

export const VOXEL_CATEGORIES: ReadonlyArray<{id: VoxelBlockCategory; label: string}> = [
  {id: 'all', label: 'Tất cả'},
  {id: 'interactive', label: 'Tương tác & Giáp'},
  {id: 'slabs-stairs', label: 'Phiến & Cầu thang'},
  {id: 'building', label: 'Xây dựng & Cửa'},
  {id: 'biomes-updates', label: 'Update & Biome'},
  {id: 'decor-light', label: 'Đèn & Đuốc'},
  {id: 'wood-stone', label: 'Gỗ & Đá'},
  {id: 'nature', label: 'Tự nhiên'},
  {id: 'ores-color', label: 'Khoáng & Len'},
];

export const VOXEL_BUILD_THEMES: readonly string[] = [
  'Ngôi nhà mơ ước',
  'Lâu đài cổ tích',
  'Quán trà sữa Sài Gòn',
  'Tàu vũ trụ tương lai',
  'Khu vườn Nhật Bản',
  'Tháp đồng hồ cổ điển',
  'Đảo kho báu hải tặc',
  'Chú mèo Mochi khổng lồ',
  'Cây cầu rồng rực rỡ',
  'Ngôi làng tuyết đêm',
  'Đền cổ Nether & Pháo đài',
  'Hang động Thạch Anh Tím',
];

export const VOXEL_WEATHER_META: Record<
  VoxelWeatherKind,
  {label: string; icon: string}
> = {
  clear: {label: 'Trời quang nắng đẹp', icon: '☀️'},
  cloudy: {label: 'Nhiều mây mát mẻ', icon: '⛅'},
  rain: {label: 'Mưa rào nhẹ', icon: '🌧️'},
  snow: {label: 'Tuyết rơi dịu êm', icon: '❄️'},
};

export function getVoxelBlockDef(id: number): VoxelBlockDef {
  return VOXEL_BLOCKS.find((b) => b.id === id) ?? VOXEL_BLOCKS[0];
}

export function isDoorBlockId(id: number): boolean {
  return id === 30 || id === 31 || id === 34;
}

export function isWindowBlockId(id: number): boolean {
  return id === 32 || id === 33;
}

export function isTrapdoorBlockId(id: number): boolean {
  return id === 63 || id === 64;
}

export function isSlabBlockId(id: number): boolean {
  return id >= 52 && id <= 55;
}

export function isStairsBlockId(id: number): boolean {
  return id >= 56 && id <= 59;
}

export function isTorchBlockId(id: number): boolean {
  return id >= 60 && id <= 62;
}

export function isCushionBlockId(id: number): boolean {
  return id === 65 || id === 66;
}

export function isFurnaceBlockId(id: number): boolean {
  return id === 67;
}

export function isArmorStandBlockId(id: number): boolean {
  return id === 68;
}

export function isArmorItemBlockId(id: number): boolean {
  return id >= 69 && id <= 74;
}

export function isInteractiveToggleBlockId(id: number): boolean {
  return isDoorBlockId(id) || isWindowBlockId(id) || isTrapdoorBlockId(id) || id === 45;
}

export function isInteractiveAnyBlockId(id: number): boolean {
  return (
    isInteractiveToggleBlockId(id) ||
    isCushionBlockId(id) ||
    isFurnaceBlockId(id) ||
    isArmorStandBlockId(id)
  );
}
