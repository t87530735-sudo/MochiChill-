import {CompetitionPrize, SeasonalEvent, SeasonEventId, SkinPreset} from '../types/hub';

export const APP_SKINS: SkinPreset[] = [
  {
    id: 'light',
    name: 'Bầu Trời Sáng',
    subtitle: 'Trắng tinh khôi & xanh trời dịu nhẹ',
    previewPrimary: '#f4f9fc',
    previewSurface: '#ffffff',
    previewAccent: '#0ea5e9',
  },
  {
    id: 'soothing',
    name: 'Matcha Dịu Mắt',
    subtitle: 'Xanh lá trà êm ái chống mỏi mắt',
    previewPrimary: '#ecf2e7',
    previewSurface: '#f7faf3',
    previewAccent: '#4e8c61',
  },
  {
    id: 'dark',
    name: 'Đêm Tĩnh Lặng',
    subtitle: 'Xanh than dịu cho buổi tối thư giãn',
    previewPrimary: '#131722',
    previewSurface: '#1d2333',
    previewAccent: '#38bdf8',
  },
  {
    id: 'newyear-2027',
    name: 'Pháo Hoa Năm Mới 2027',
    subtitle: 'Skin đặc biệt Chào Năm Mới 2027 rực rỡ sắc đỏ vàng may mắn',
    previewPrimary: '#fff8ed',
    previewSurface: '#fffdf9',
    previewAccent: '#dc2626',
    isSeasonal: true,
    seasonEventId: 'new-year-2027',
  },
  {
    id: 'winter',
    name: 'Tuyết Rơi Giáng Sinh',
    subtitle: 'Skin giới hạn mùa Đông băng giá ấm áp',
    previewPrimary: '#ebf4fb',
    previewSurface: '#ffffff',
    previewAccent: '#0369a1',
    isSeasonal: true,
    seasonEventId: 'winter-noel',
  },
  {
    id: 'sakura',
    name: 'Hoa Đào Mùa Xuân',
    subtitle: 'Skin lễ hội Tết & cánh hoa anh đào',
    previewPrimary: '#fdf2f6',
    previewSurface: '#fffafd',
    previewAccent: '#db2777',
    isSeasonal: true,
    seasonEventId: 'spring-tet',
  },
  {
    id: 'lantern',
    name: 'Đèn Lồng Trăng Rằm',
    subtitle: 'Skin lễ hội Trung Thu ấm ánh vàng',
    previewPrimary: '#fef7ea',
    previewSurface: '#fffdf7',
    previewAccent: '#d97706',
    isSeasonal: true,
    seasonEventId: 'autumn-moon',
  },
];

export const COMPETITION_PRIZES: CompetitionPrize[] = [
  {
    id: 'prize-1',
    rankLabel: 'Giải Nhất',
    rankNumber: 1,
    title: 'Trò chơi giới hạn Pháo Hoa 2027 + Nền Đêm Giao Thừa',
    description:
      'Mở khóa trò chơi giới hạn "Bắn Pháo Hoa Giao Thừa 2027" và hình nền trực tuyến Đêm Giao Thừa Pháo Hoa Vàng cho Hạng #1 khi hết giờ thi.',
    bgName: 'Đêm Giao Thừa Pháo Hoa 2027',
    bgStyleCss:
      'radial-gradient(circle at 20% 25%, rgba(251, 191, 36, 0.34), transparent 38%), radial-gradient(circle at 82% 20%, rgba(244, 63, 94, 0.32), transparent 40%), radial-gradient(circle at 55% 78%, rgba(56, 189, 248, 0.25), transparent 45%), linear-gradient(135deg, #1e1b4b 0%, #31102f 52%, #0f172a 100%)',
    accentHex: '#F59E0B',
    unlocksGameId: 'fireworks-2027',
    unlocksTheme: 'newyear-2027',
  },
  {
    id: 'prize-2',
    rankLabel: 'Giải Nhì',
    rankNumber: 2,
    title: 'Nền trực tuyến Bình Minh Vàng 2027 + Huy hiệu Bạc',
    description:
      'Mở khóa hình nền trực tuyến Bình Minh Vàng 2027 ánh dương rực rỡ cho Hạng #2 khi cuộc thi kết thúc.',
    bgName: 'Bình Minh Vàng 2027',
    bgStyleCss:
      'radial-gradient(circle at 75% 18%, rgba(251, 146, 60, 0.38), transparent 42%), radial-gradient(circle at 18% 72%, rgba(253, 224, 71, 0.35), transparent 45%), linear-gradient(135deg, #fff7ed 0%, #fef3c7 50%, #ffe4e6 100%)',
    accentHex: '#EA580C',
  },
  {
    id: 'prize-3',
    rankLabel: 'Giải Ba',
    rankNumber: 3,
    title: 'Nền trực tuyến Lộc Xuân Pastel 2027 + Skin Năm Mới',
    description:
      'Mở khóa hình nền trực tuyến Lộc Xuân Pastel dịu mắt và bộ màu Pháo Hoa Năm Mới 2027 cho Hạng #3 khi hết giờ thi.',
    bgName: 'Lộc Xuân Pastel 2027',
    bgStyleCss:
      'radial-gradient(circle at 25% 20%, rgba(52, 211, 153, 0.28), transparent 42%), radial-gradient(circle at 80% 75%, rgba(244, 114, 182, 0.28), transparent 45%), linear-gradient(135deg, #ecfdf5 0%, #fdf2f8 55%, #fefce8 100%)',
    accentHex: '#10B981',
    unlocksTheme: 'newyear-2027',
  },
];

export const SEASONAL_EVENTS: SeasonalEvent[] = [
  {
    id: 'new-year-2027',
    title: 'Sự Kiện Chào Năm Mới 2027 & Pháo Hoa May Mắn',
    badgeText: 'Sự kiện đặc biệt 2027',
    dateWindow: '15/12/2026 – 15/01/2027',
    description:
      'Cùng đếm ngược chào đón Năm Mới 2027! Hoàn thành nhiệm vụ thư giãn để nhận Skin Pháo Hoa 2027 và tích điểm leo Top Cuộc Thi mở khóa trò chơi giới hạn.',
    rewardTheme: 'newyear-2027',
    rewardTitle: 'Skin Pháo Hoa Năm Mới 2027 + Hạt Pháo Vàng',
    particlePalette: ['#EF4444', '#FBBF24', '#FDE047', '#FB7185', '#38BDF8'],
    accentHex: '#DC2626',
    bgGradientClass:
      'from-rose-50 via-amber-50 to-yellow-50 dark:from-slate-800 dark:via-rose-950/50 dark:to-amber-950/50',
    quests: [
      {id: 'ny-water', label: 'Chơi 3 lượt Phân Loại Nước Màu hoặc Ốc Vít', gameId: 'water-sort', target: 3},
      {id: 'ny-fruit', label: 'Chém trúng 10 lát Trái Cây Phóng Dao', gameId: 'fruit-knife', target: 10},
      {id: 'ny-flower', label: 'Bứt 8 cánh Hoa May Mắn cầu bình an', gameId: 'flower-petals', target: 8},
    ],
  },
  {
    id: 'winter-noel',
    title: 'Lễ Hội Mùa Đông & Giáng Sinh Ấm Áp',
    badgeText: 'Sự kiện mùa Đông',
    dateWindow: '01/12 – 05/01',
    description:
      'Mùa tuyết đầu đông đã về! Hoàn thành chuỗi thư giãn lễ hội để mở khóa giao diện Tuyết Rơi Giáng Sinh và bộ hạt sao băng lấp lánh.',
    rewardTheme: 'winter',
    rewardTitle: 'Skin Tuyết Rơi Giáng Sinh + Hạt Bông Tuyết',
    particlePalette: ['#38BDF8', '#FFFFFF', '#F43F5E', '#FDE047', '#BAE6FD'],
    accentHex: '#0369A1',
    bgGradientClass: 'from-sky-50 via-white to-rose-50 dark:from-slate-800 dark:via-slate-800 dark:to-sky-950/60',
    quests: [
      {id: 'w-bubble', label: 'Bóp nổ 24 bóng Xốp Nổ hoặc Pop It', gameId: 'bubble-wrap', target: 24},
      {id: 'w-soap', label: 'Cắt mở 1 thanh Xà Phòng ASMR', gameId: 'soap-carving', target: 1},
      {id: 'w-chime', label: 'Gõ 12 nhịp Chuông & Mõ Thiền', gameId: 'zen-chime', target: 12},
    ],
  },
  {
    id: 'spring-tet',
    title: 'Lễ Hội Mùa Xuân & Tết Hoa Đào',
    badgeText: 'Lễ hội Xuân',
    dateWindow: '15/01 – 28/02',
    description:
      'Đón sắc hồng hoa đào cùng tiếng chuông gió thanh tịnh. Chơi các trò chơi nhẹ nhàng để sưu tập skin Hoa Đào Mùa Xuân.',
    rewardTheme: 'sakura',
    rewardTitle: 'Skin Hoa Đào Mùa Xuân + Hạt Cánh Đào',
    particlePalette: ['#F472B6', '#FBCFE8', '#FBBF24', '#FB7185'],
    accentHex: '#DB2777',
    bgGradientClass: 'from-pink-50 via-white to-amber-50 dark:from-slate-800 dark:via-slate-800 dark:to-rose-950/50',
    quests: [
      {id: 'sp-pop', label: 'Bấm 20 bóng Pop It', gameId: 'pop-it', target: 20},
      {id: 'sp-squish', label: 'Bóp Mèo Mochi / Bánh 10 lần', gameId: 'squishy', target: 10},
      {id: 'sp-sand', label: 'Vẽ cát Zen 8 nét thư giãn', gameId: 'zen-sand', target: 8},
    ],
  },
  {
    id: 'summer-beach',
    title: 'Mùa Hè Sóng Biển & Matcha Mát Lạnh',
    badgeText: 'Lễ hội Hè',
    dateWindow: '01/05 – 31/07',
    description:
      'Giải nhiệt ngày hè với âm thanh sóng vỗ, thạch jelly cầu vồng và spinner mát lạnh.',
    rewardTheme: 'soothing',
    rewardTitle: 'Skin Matcha Dịu Mắt + Hạt Bọt Biển',
    particlePalette: ['#34D399', '#38BDF8', '#FDE047', '#6EE7B7'],
    accentHex: '#059669',
    bgGradientClass: 'from-emerald-50 via-white to-cyan-50 dark:from-slate-800 dark:via-slate-800 dark:to-emerald-950/50',
    quests: [
      {id: 'su-spin', label: 'Quay Spinner 6 lượt quán tính', gameId: 'spinner', target: 6},
      {id: 'su-press', label: 'Ép vật thể dưới Máy Ép 3 lần', gameId: 'hydraulic', target: 3},
      {id: 'su-bowl', label: 'Ném Bowling hoặc Xúc xắc 5 lượt', gameId: 'dice-bowling', target: 5},
    ],
  },
  {
    id: 'autumn-moon',
    title: 'Lễ Hội Trung Thu & Đèn Lồng Trăng Rằm',
    badgeText: 'Lễ hội Thu',
    dateWindow: '01/09 – 31/10',
    description:
      'Ngắm trăng vàng ấm áp, gảy đàn dịu êm và tách kẹo đường Dalgona dưới ánh đèn lồng.',
    rewardTheme: 'lantern',
    rewardTitle: 'Skin Đèn Lồng Trăng Rằm + Hạt Sao Vàng',
    particlePalette: ['#F59E0B', '#FDE047', '#FB7185', '#FBBF24'],
    accentHex: '#D97706',
    bgGradientClass: 'from-amber-50 via-white to-orange-50 dark:from-slate-800 dark:via-slate-800 dark:to-amber-950/50',
    quests: [
      {id: 'au-dalgona', label: 'Tách thành công 1 khuôn Kẹo Đường', gameId: 'dalgona', target: 1},
      {id: 'au-chime', label: 'Gõ mõ gỗ & chuông thiền 12 lần', gameId: 'zen-chime', target: 12},
      {id: 'au-chalk', label: 'Vẽ 10 nét phấn trên Bảng Phấn', gameId: 'chalkboard', target: 10},
    ],
  },
];

export function detectCurrentSeasonId(date = new Date()): SeasonEventId {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  if ((m === 12 && d >= 10) || (m === 1 && d <= 15)) return 'new-year-2027';
  if (m === 12 || m === 1) return 'winter-noel';
  if (m >= 2 && m <= 4) return 'spring-tet';
  if (m >= 5 && m <= 8) return 'summer-beach';
  return 'autumn-moon';
}

export function getDaysLeftInCurrentEvent(date = new Date()): number {
  const m = date.getMonth() + 1;
  const y = date.getFullYear();
  let endDate: Date;
  if (m === 12) {
    endDate = new Date(y + 1, 0, 15);
  } else if (m === 1) {
    endDate = new Date(y, 0, 15);
    if (date > endDate) endDate = new Date(y, 1, 28);
  } else if (m <= 4) {
    endDate = new Date(y, 3, 30);
  } else if (m <= 8) {
    endDate = new Date(y, 7, 31);
  } else {
    endDate = new Date(y, 9, 31);
  }
  const diff = Math.ceil((endDate.getTime() - date.getTime()) / 86400000);
  return Math.max(1, diff);
}
