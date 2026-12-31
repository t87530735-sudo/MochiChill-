import type {ArenaMapChoice, ArenaMapId, ChessVariant} from '../types/hub.ts';

export interface ShopSkinItem {
  id: string;
  name: string;
  description: string;
  price: number;
  color: string;
  dark: string;
  light: string;
  accent: string;
  badge: string;
}

export interface ShopEffectItem {
  id: string;
  name: string;
  description: string;
  price: number;
  primary: string;
  secondary: string;
  badge: string;
}

export const SHOP_SKINS: ShopSkinItem[] = [
  {
    id: 'default',
    name: 'Mochi Mặc Định',
    description: 'Màu đấu trường cổ điển theo vị trí ghế của bạn.',
    price: 0,
    color: '#E11D48',
    dark: '#9F1239',
    light: '#FDA4AF',
    accent: '#FECDD3',
    badge: 'Miễn phí',
  },
  {
    id: 'emerald-dragon',
    name: 'Rồng Ngọc Lục Bảo',
    description: 'Sắc xanh ngọc sắc nét như vảy rồng cổ đại.',
    price: 180,
    color: '#059669',
    dark: '#065F46',
    light: '#A7F3D0',
    accent: '#6EE7B7',
    badge: 'Phổ biến',
  },
  {
    id: 'sakura-mochi',
    name: 'Mèo Sakura',
    description: 'Hồng phấn mềm mại chuẩn phong cách mùa hoa anh đào.',
    price: 220,
    color: '#EC4899',
    dark: '#9D174D',
    light: '#FBCFE8',
    accent: '#F9A8D4',
    badge: 'Dễ thương',
  },
  {
    id: 'phoenix-blaze',
    name: 'Phượng Hoàng Lửa',
    description: 'Đỏ cam rực cháy nổi bật khắp mọi bản đồ.',
    price: 300,
    color: '#EA580C',
    dark: '#9A3412',
    light: '#FED7AA',
    accent: '#FDBA74',
    badge: 'Hiếm',
  },
  {
    id: 'frost-king',
    name: 'Băng Vương',
    description: 'Xanh băng pha lê mát lạnh, tương phản cực rõ trên nền tối.',
    price: 320,
    color: '#0284C7',
    dark: '#075985',
    light: '#BAE6FD',
    accent: '#7DD3FC',
    badge: 'Hiếm',
  },
  {
    id: 'cyber-volt',
    name: 'Sét Neon Tím',
    description: 'Tím điện tử nổi bật trên đấu trường Neon & Đêm.',
    price: 360,
    color: '#7C3AED',
    dark: '#4C1D95',
    light: '#DDD6FE',
    accent: '#C4B5FD',
    badge: 'Sử thi',
  },
  {
    id: 'enchanted-gold',
    name: 'Hoàng Kim Enchant',
    description: 'Vàng rực ánh phép thuật giống hệt Táo Vàng Enchant!',
    price: 480,
    color: '#F59E0B',
    dark: '#B45309',
    light: '#FEF08A',
    accent: '#FDE047',
    badge: 'Huyền thoại',
  },
  {
    id: 'galaxy-nebula',
    name: 'Ngân Hà Tinh Tú',
    description: 'Sắc xanh tím vũ trụ huyền ảo đầy bí ẩn.',
    price: 550,
    color: '#6366F1',
    dark: '#1E1B4B',
    light: '#C7D2FE',
    accent: '#A5B4FC',
    badge: 'Huyền thoại',
  },
];

export const SHOP_EFFECTS: ShopEffectItem[] = [
  {
    id: 'none',
    name: 'Không hiệu ứng',
    description: 'Hiển thị gọn nhẹ mặc định.',
    price: 0,
    primary: '#94A3B8',
    secondary: '#CBD5E1',
    badge: 'Miễn phí',
  },
  {
    id: 'sparkles',
    name: 'Sao Lấp Lánh',
    description: 'Rải những vì sao nhỏ lấp lánh dọc theo đường đi.',
    price: 150,
    primary: '#FDE047',
    secondary: '#FFFFFF',
    badge: 'Phổ biến',
  },
  {
    id: 'sakura-petals',
    name: 'Cánh Hoa Anh Đào',
    description: 'Những cánh hoa hồng bay nhẹ theo mỗi bước rẽ.',
    price: 200,
    primary: '#F472B6',
    secondary: '#FCE7F3',
    badge: 'Dễ thương',
  },
  {
    id: 'snow-mist',
    name: 'Bông Tuyết Lạnh',
    description: 'Hạt tuyết pha lê trắng xanh rơi sau lưng bạn.',
    price: 220,
    primary: '#7DD3FC',
    secondary: '#F0F9FF',
    badge: 'Hiếm',
  },
  {
    id: 'fire-trail',
    name: 'Lửa Phượng Hoàng',
    description: 'Tàn lửa cam vàng bùng cháy theo chuyển động.',
    price: 280,
    primary: '#FB923C',
    secondary: '#FEF08A',
    badge: 'Hiếm',
  },
  {
    id: 'lightning',
    name: 'Tia Sấm Sét',
    description: 'Tia điện xanh tím lóe sáng đầy năng lượng.',
    price: 340,
    primary: '#C084FC',
    secondary: '#67E8F9',
    badge: 'Sử thi',
  },
  {
    id: 'enchant-glint',
    name: 'Hào Quang Enchant',
    description: 'Vòng ánh sáng cầu vồng phép thuật tỏa quanh nhân vật.',
    price: 450,
    primary: '#FACC15',
    secondary: '#E879F9',
    badge: 'Huyền thoại',
  },
];

export function getShopSkinById(id?: string | null): ShopSkinItem | null {
  if (!id || id === 'default') return null;
  return SHOP_SKINS.find((s) => s.id === id) ?? null;
}

export function getShopEffectById(id?: string | null): ShopEffectItem | null {
  if (!id || id === 'none') return null;
  return SHOP_EFFECTS.find((e) => e.id === id) ?? null;
}

export const CHESS_VARIANTS: Array<{
  id: ChessVariant;
  name: string;
  short: string;
  desc: string;
  badge: string;
}> = [
  {
    id: 'standard',
    name: 'Cổ điển',
    short: 'Cổ điển',
    desc: 'Luật cờ vua quốc tế chuẩn mực 8×8.',
    badge: 'Chuẩn',
  },
  {
    id: 'chess960',
    name: 'Chess960 (Fischer)',
    short: 'Chess960',
    desc: 'Xếp hàng quân cuối ngẫu nhiên 960 thế cờ khác nhau.',
    badge: 'Ngẫu nhiên',
  },
  {
    id: 'king-of-the-hill',
    name: 'Vua Lên Đỉnh',
    short: 'Lên Đỉnh',
    desc: 'Đưa Vua vào 4 ô trung tâm (d4, e4, d5, e5) là thắng ngay!',
    badge: 'Chiến thuật',
  },
  {
    id: 'three-check',
    name: '3 Lần Chiếu',
    short: '3 Chiếu',
    desc: 'Chiếu Vua đối thủ đủ 3 lần (không cần chiếu bí) để thắng!',
    badge: 'Tốc độ',
  },
  {
    id: 'atomic',
    name: 'Cờ Nguyên Tử',
    short: 'Nguyên Tử',
    desc: 'Mỗi lần ăn quân sẽ nổ tung 3×3 xung quanh (trừ Tốt).',
    badge: 'Bùng nổ',
  },
  {
    id: 'horde',
    name: 'Bầy Tốt (Horde)',
    short: 'Bầy Tốt',
    desc: 'Trắng có đội quân 36 Tốt áp đảo đối đầu quân Đen chuẩn.',
    badge: 'Độc lạ',
  },
  {
    id: 'antichess',
    name: 'Cờ Đảo Ngược',
    short: 'Đảo Ngược',
    desc: 'Bắt buộc phải ăn quân nếu có. Ai hết quân trước sẽ thắng!',
    badge: 'Vui nhộn',
  },
];

export const ARENA_MAP_OPTIONS: Array<{
  id: ArenaMapChoice;
  name: string;
  desc: string;
  effectTag: string;
  swatch: string;
}> = [
  {id: 'random', name: 'Ngẫu nhiên', desc: 'Tự chọn map & hiệu ứng bất ngờ mỗi ván', effectTag: 'Bất ngờ', swatch: 'linear-gradient(135deg,#22C55E,#F97316,#0EA5E9)'},
  {id: 'classic', name: 'Cỏ Xanh', desc: 'Đấu trường cổ điển cân bằng, không hiệu ứng xấu', effectTag: 'Cân bằng', swatch: 'linear-gradient(135deg,#10B981,#065F46)'},
  {id: 'volcano', name: 'Dung Nham', desc: 'Vũng dung nham gây cháy (mất đốt/chậm lại)', effectTag: '🔥 Gây cháy', swatch: 'linear-gradient(135deg,#EF4444,#7C2D12)'},
  {id: 'ice', name: 'Băng Tuyết', desc: 'Mặt băng trơn gây trượt, rẽ có quán tính', effectTag: '❄️ Trượt băng', swatch: 'linear-gradient(135deg,#38BDF8,#1E3A8A)'},
  {id: 'neon', name: 'Neon Đêm', desc: 'Tối đen, chỉ thấy vòng tròn quanh nhân vật', effectTag: '🌑 Tầm nhìn hẹp', swatch: 'linear-gradient(135deg,#A855F7,#0F172A)'},
  {id: 'sakura', name: 'Anh Đào', desc: 'Ít hạt thức ăn & giảm 35% kinh nghiệm trên sân', effectTag: '🌸 Ít EXP', swatch: 'linear-gradient(135deg,#F472B6,#831843)'},
  {id: 'swamp', name: 'Đầm Lầy', desc: 'Bãi bùn độc làm chậm tốc độ khi đi qua', effectTag: '☠️ Làm chậm', swatch: 'linear-gradient(135deg,#84CC16,#365314)'},
];

export const ARENA_MAP_IDS: ArenaMapId[] = ['classic', 'volcano', 'ice', 'neon', 'sakura', 'swamp'];

export function resolveArenaMapId(choice?: string | null): ArenaMapId {
  if (choice && (ARENA_MAP_IDS as string[]).includes(choice)) {
    return choice as ArenaMapId;
  }
  return ARENA_MAP_IDS[Math.floor(Math.random() * ARENA_MAP_IDS.length)];
}
