import type {GameId} from '../types/hub';

import walnutWood from '../assets/images/tex_walnut_wood_1797842879253.jpg';
import honedMarble from '../assets/images/tex_honed_marble_1797842879013.jpg';
import darkSlate from '../assets/images/tex_dark_slate_1797842879159.jpg';
import waterCaustics from '../assets/images/tex_water_caustics_1797842879951.jpg';
import zenSand from '../assets/images/tex_zen_sand_1797842880827.jpg';
import linenMat from '../assets/images/tex_linen_mat_1797842879305.jpg';
import lightOak from '../assets/images/tex_light_oak_1797842914467.jpg';
import meadowGrass from '../assets/images/tex_meadow_grass_1797842915033.jpg';
import nightSky from '../assets/images/tex_night_sky_1797842913394.jpg';

export const REAL_TEXTURES = {
  walnutWood,
  honedMarble,
  darkSlate,
  waterCaustics,
  zenSand,
  linenMat,
  lightOak,
  meadowGrass,
  nightSky,
} as const;

export type TextureKey = keyof typeof REAL_TEXTURES;

export interface StageSurfaceStyle {
  texture: TextureKey;
  /** Atmospheric daylight/studio vignette tint matching the physical material */
  overlayCss: string;
  /** Label shown subtly above the tabletop? Kept optional for clean UI */
  isDark: boolean;
}

/**
 * Bản đồ mặt bàn/môi trường vật lý CHÂN THẬT cho toàn bộ 30 trò chơi thường.
 * Mỗi trò được đặt đúng lên chất liệu chụp macro ngoài đời thực của nó.
 */
export const GAME_STAGE_SURFACE: Record<GameId, StageSurfaceStyle> = {
  'pop-it': {
    texture: 'honedMarble',
    overlayCss: 'linear-gradient(135deg, rgba(255,255,255,0.42) 0%, rgba(226,232,240,0.22) 100%)',
    isDark: false,
  },
  squishy: {
    texture: 'linenMat',
    overlayCss: 'linear-gradient(135deg, rgba(255,251,245,0.48) 0%, rgba(253,230,238,0.22) 100%)',
    isDark: false,
  },
  spinner: {
    texture: 'darkSlate',
    overlayCss: 'radial-gradient(circle at 50% 35%, rgba(255,255,255,0.08) 0%, rgba(15,23,42,0.52) 100%)',
    isDark: true,
  },
  'bubble-wrap': {
    texture: 'honedMarble',
    overlayCss: 'linear-gradient(135deg, rgba(240,249,255,0.46) 0%, rgba(224,242,254,0.28) 100%)',
    isDark: false,
  },
  dalgona: {
    texture: 'lightOak',
    overlayCss: 'linear-gradient(145deg, rgba(255,251,235,0.42) 0%, rgba(245,158,11,0.12) 100%)',
    isDark: false,
  },
  hydraulic: {
    texture: 'darkSlate',
    overlayCss: 'radial-gradient(circle at 50% 25%, rgba(148,163,184,0.14) 0%, rgba(15,23,42,0.55) 100%)',
    isDark: true,
  },
  'soap-carving': {
    texture: 'lightOak',
    overlayCss: 'linear-gradient(140deg, rgba(255,255,255,0.45) 0%, rgba(254,242,242,0.22) 100%)',
    isDark: false,
  },
  crocodile: {
    texture: 'meadowGrass',
    overlayCss: 'linear-gradient(160deg, rgba(240,253,244,0.42) 0%, rgba(20,83,45,0.28) 100%)',
    isDark: false,
  },
  'zen-chime': {
    texture: 'zenSand',
    overlayCss: 'linear-gradient(135deg, rgba(255,255,255,0.34) 0%, rgba(214,211,209,0.26) 100%)',
    isDark: false,
  },
  'dice-bowling': {
    texture: 'walnutWood',
    overlayCss: 'radial-gradient(circle at 50% 15%, rgba(255,251,235,0.16) 0%, rgba(28,25,23,0.42) 100%)',
    isDark: true,
  },
  chalkboard: {
    texture: 'walnutWood',
    overlayCss: 'linear-gradient(145deg, rgba(69,26,3,0.22) 0%, rgba(28,25,23,0.45) 100%)',
    isDark: true,
  },
  'zen-sand': {
    texture: 'lightOak',
    overlayCss: 'linear-gradient(135deg, rgba(255,251,235,0.35) 0%, rgba(180,83,9,0.12) 100%)',
    isDark: false,
  },
  slime: {
    texture: 'honedMarble',
    overlayCss: 'linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(240,253,244,0.25) 100%)',
    isDark: false,
  },
  puzzles: {
    texture: 'linenMat',
    overlayCss: 'linear-gradient(140deg, rgba(255,255,255,0.42) 0%, rgba(226,232,240,0.28) 100%)',
    isDark: false,
  },
  'transform-robot': {
    texture: 'darkSlate',
    overlayCss: 'radial-gradient(circle at 50% 25%, rgba(56,189,248,0.14) 0%, rgba(15,23,42,0.58) 100%)',
    isDark: true,
  },
  domino: {
    texture: 'lightOak',
    overlayCss: 'linear-gradient(135deg, rgba(255,255,255,0.36) 0%, rgba(217,119,6,0.1) 100%)',
    isDark: false,
  },
  'koi-pond': {
    texture: 'waterCaustics',
    overlayCss: 'radial-gradient(circle at 50% 35%, rgba(255,255,255,0.12) 0%, rgba(12,74,110,0.36) 100%)',
    isDark: false,
  },
  'water-sort': {
    texture: 'honedMarble',
    overlayCss: 'linear-gradient(135deg, rgba(255,255,255,0.48) 0%, rgba(224,242,254,0.28) 100%)',
    isDark: false,
  },
  'nut-sort': {
    texture: 'darkSlate',
    overlayCss: 'radial-gradient(circle at 50% 25%, rgba(255,255,255,0.08) 0%, rgba(15,23,42,0.45) 100%)',
    isDark: true,
  },
  'wood-screw': {
    texture: 'walnutWood',
    overlayCss: 'radial-gradient(circle at 50% 20%, rgba(254,243,199,0.2) 0%, rgba(69,26,3,0.42) 100%)',
    isDark: true,
  },
  'flow-connect': {
    texture: 'darkSlate',
    overlayCss: 'radial-gradient(circle at 50% 30%, rgba(129,140,248,0.12) 0%, rgba(15,23,42,0.52) 100%)',
    isDark: true,
  },
  'flower-petals': {
    texture: 'linenMat',
    overlayCss: 'linear-gradient(140deg, rgba(255,251,235,0.48) 0%, rgba(254,249,195,0.24) 100%)',
    isDark: false,
  },
  'fruit-knife': {
    texture: 'walnutWood',
    overlayCss: 'radial-gradient(circle at 50% 15%, rgba(255,237,213,0.22) 0%, rgba(67,20,7,0.45) 100%)',
    isDark: true,
  },
  woodworking: {
    texture: 'walnutWood',
    overlayCss: 'radial-gradient(circle at 50% 20%, rgba(253,230,138,0.14) 0%, rgba(28,25,23,0.55) 100%)',
    isDark: true,
  },
  'fidget-shelf': {
    texture: 'lightOak',
    overlayCss: 'linear-gradient(135deg, rgba(255,251,235,0.34) 0%, rgba(146,64,14,0.18) 100%)',
    isDark: false,
  },
  'matcha-whisk': {
    texture: 'lightOak',
    overlayCss: 'linear-gradient(135deg, rgba(240,253,244,0.42) 0%, rgba(217,249,157,0.16) 100%)',
    isDark: false,
  },
  'boba-shake': {
    texture: 'honedMarble',
    overlayCss: 'linear-gradient(135deg, rgba(255,251,235,0.44) 0%, rgba(254,215,170,0.22) 100%)',
    isDark: false,
  },
  'pottery-wheel': {
    texture: 'linenMat',
    overlayCss: 'linear-gradient(145deg, rgba(245,245,244,0.42) 0%, rgba(168,162,158,0.22) 100%)',
    isDark: false,
  },
  'fireworks-2027': {
    texture: 'nightSky',
    overlayCss: 'radial-gradient(circle at 50% 35%, rgba(251,191,36,0.08) 0%, rgba(2,6,23,0.38) 100%)',
    isDark: true,
  },
  'make-banh-mi': {
    texture: 'lightOak',
    overlayCss: 'linear-gradient(145deg, rgba(255,251,235,0.44) 0%, rgba(217,119,6,0.16) 100%)',
    isDark: false,
  },
  'fry-subjects': {
    texture: 'darkSlate',
    overlayCss: 'radial-gradient(circle at 50% 25%, rgba(251,146,60,0.12) 0%, rgba(15,23,42,0.56) 100%)',
    isDark: true,
  },
};

const imageCache = new Map<TextureKey, HTMLImageElement>();

/**
 * Tải & lưu đệm ảnh chất liệu chụp macro cho các game Canvas chạy mượt 60fps.
 */
export function getCachedTextureImage(key: TextureKey): HTMLImageElement {
  const existing = imageCache.get(key);
  if (existing) return existing;
  const img = new Image();
  img.src = REAL_TEXTURES[key];
  imageCache.set(key, img);
  return img;
}
