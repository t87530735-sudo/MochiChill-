export type ArtRoomMode = 'canvas' | 'sculpture' | 'prism' | 'gallery';

export interface ArtLevelSpec {
  id: string;
  grade: number;
  level: number;
  title: string;
  roomMode: ArtRoomMode;
  roomLabel: string;
  // canvas mode
  targetColor?: string;
  minPaintedCells?: number;
  targetPatternCount?: number;
  // sculpture mode
  needHeight?: number;
  needWidth?: number;
  needClayColor?: string;
  // prism mode (RGB 0..255 target)
  targetRgb?: [number, number, number];
  // gallery mode
  needSpotAngle?: number;
  needPedestal?: 'marble' | 'wood' | 'obsidian';
  goalChips: string[];
}

export const ART_ROOM_LABELS: Record<ArtRoomMode, string> = {
  canvas: 'Xưởng Giá Vẽ',
  sculpture: 'Xưởng Gốm & Điêu Khắc',
  prism: 'Phòng Quang Sắc RGB',
  gallery: 'Phòng Triển Lãm',
};

export const ART_PALETTE = [
  {name: 'Đỏ son', hex: '#EF4444'},
  {name: 'Cam ấm', hex: '#F97316'},
  {name: 'Vàng nắng', hex: '#FACC15'},
  {name: 'Lục lam', hex: '#22C55E'},
  {name: 'Xanh trời', hex: '#0EA5E9'},
  {name: 'Chàm', hex: '#6366F1'},
  {name: 'Tím hoa', hex: '#A855F7'},
  {name: 'Hồng phấn', hex: '#EC4899'},
  {name: 'Trắng', hex: '#F8FAFC'},
];

export const CLAY_COLORS = [
  {name: 'Đất nung', hex: '#C26D4A'},
  {name: 'Sứ trắng', hex: '#E2E8F0'},
  {name: 'Ngọc bích', hex: '#2DD4BF'},
  {name: 'Vàng đồng', hex: '#D97706'},
  {name: 'Men lam', hex: '#3B82F6'},
];

export const ART_LEVELS: ArtLevelSpec[] = [
  // Grade 1 (3 levels)
  {id: 'ar1-1', grade: 1, level: 1, title: 'Tô 4 ô màu đỏ trên giá vẽ', roomMode: 'canvas', roomLabel: 'Xưởng Giá Vẽ', targetColor: '#EF4444', minPaintedCells: 4, goalChips: ['🎨 Đỏ', '4 ô']},
  {id: 'ar1-2', grade: 1, level: 2, title: 'Nặn bình gốm thấp màu đất nung', roomMode: 'sculpture', roomLabel: 'Xưởng Gốm', needHeight: 1, needClayColor: '#C26D4A', goalChips: ['🏺 H=1', 'Đất nung']},
  {id: 'ar1-3', grade: 1, level: 3, title: 'Bật ánh sáng đỏ thuần RGB', roomMode: 'prism', roomLabel: 'Phòng Quang Sắc', targetRgb: [255, 0, 0], goalChips: ['💡 R=255']},
  // Grade 2 (3 levels)
  {id: 'ar2-1', grade: 2, level: 1, title: 'Tô 6 ô màu vàng nắng', roomMode: 'canvas', roomLabel: 'Xưởng Giá Vẽ', targetColor: '#FACC15', minPaintedCells: 6, goalChips: ['🎨 Vàng', '6 ô']},
  {id: 'ar2-2', grade: 2, level: 2, title: 'Pha ánh sáng xanh lá tươi', roomMode: 'prism', roomLabel: 'Phòng Quang Sắc', targetRgb: [0, 255, 0], goalChips: ['💡 G=255']},
  {id: 'ar2-3', grade: 2, level: 3, title: 'Chiếu đèn góc 45° lên tượng', roomMode: 'gallery', roomLabel: 'Phòng Triển Lãm', needSpotAngle: 45, goalChips: ['🔦 45°']},
  // Grade 3 (3 levels)
  {id: 'ar3-1', grade: 3, level: 1, title: 'Tô 8 ô sắc xanh trời', roomMode: 'canvas', roomLabel: 'Xưởng Giá Vẽ', targetColor: '#0EA5E9', minPaintedCells: 8, goalChips: ['🎨 Lam', '8 ô']},
  {id: 'ar3-2', grade: 3, level: 2, title: 'Nặn lọ hoa dáng cao cỡ 2', roomMode: 'sculpture', roomLabel: 'Xưởng Gốm', needHeight: 2, needWidth: 1, goalChips: ['🏺 H=2', 'W=1']},
  {id: 'ar3-3', grade: 3, level: 3, title: 'Phối màu ánh sáng vàng (R+G)', roomMode: 'prism', roomLabel: 'Phòng Quang Sắc', targetRgb: [255, 255, 0], goalChips: ['💡 R+G']},
  // Grade 4 (3 levels)
  {id: 'ar4-1', grade: 4, level: 1, title: 'Vẽ bức họa 10 ô màu lục', roomMode: 'canvas', roomLabel: 'Xưởng Giá Vẽ', targetColor: '#22C55E', minPaintedCells: 10, goalChips: ['🎨 Lục', '10 ô']},
  {id: 'ar4-2', grade: 4, level: 2, title: 'Bình gốm sứ trắng bụng rộng', roomMode: 'sculpture', roomLabel: 'Xưởng Gốm', needWidth: 3, needClayColor: '#E2E8F0', goalChips: ['W=3', 'Sứ trắng']},
  {id: 'ar4-3', grade: 4, level: 3, title: 'Đặt tượng trên bệ đá cẩm thạch', roomMode: 'gallery', roomLabel: 'Phòng Triển Lãm', needPedestal: 'marble', needSpotAngle: 60, goalChips: ['Marble', '60°']},
  // Grade 5 (3 levels)
  {id: 'ar5-1', grade: 5, level: 1, title: 'Tô 12 ô phối sắc cam ấm', roomMode: 'canvas', roomLabel: 'Xưởng Giá Vẽ', targetColor: '#F97316', minPaintedCells: 12, goalChips: ['🎨 Cam', '12 ô']},
  {id: 'ar5-2', grade: 5, level: 2, title: 'Phối ánh sáng xanh ngọc (G+B)', roomMode: 'prism', roomLabel: 'Phòng Quang Sắc', targetRgb: [0, 255, 255], goalChips: ['💡 Cyan']},
  {id: 'ar5-3', grade: 5, level: 3, title: 'Lọ men ngọc bích cao cỡ 3', roomMode: 'sculpture', roomLabel: 'Xưởng Gốm', needHeight: 3, needClayColor: '#2DD4BF', goalChips: ['H=3', 'Ngọc bích']},
  // Grade 6 (3 levels)
  {id: 'ar6-1', grade: 6, level: 1, title: 'Hòa sắc tím hồng ánh sáng (R+B)', roomMode: 'prism', roomLabel: 'Phòng Quang Sắc', targetRgb: [255, 0, 255], goalChips: ['💡 Magenta']},
  {id: 'ar6-2', grade: 6, level: 2, title: 'Bố cục tranh 14 ô màu tím', roomMode: 'canvas', roomLabel: 'Xưởng Giá Vẽ', targetColor: '#A855F7', minPaintedCells: 14, goalChips: ['🎨 Tím', '14 ô']},
  {id: 'ar6-3', grade: 6, level: 3, title: 'Triển lãm bệ gỗ góc 30°', roomMode: 'gallery', roomLabel: 'Phòng Triển Lãm', needPedestal: 'wood', needSpotAngle: 30, goalChips: ['Wood', '30°']},
  // Grade 7 (3 levels)
  {id: 'ar7-1', grade: 7, level: 1, title: 'Gốm men lam dáng cân đối 2×2', roomMode: 'sculpture', roomLabel: 'Xưởng Gốm', needHeight: 2, needWidth: 2, needClayColor: '#3B82F6', goalChips: ['2×2', 'Men lam']},
  {id: 'ar7-2', grade: 7, level: 2, title: 'Ánh sáng trắng tinh khiết (RGB)', roomMode: 'prism', roomLabel: 'Phòng Quang Sắc', targetRgb: [255, 255, 255], goalChips: ['💡 White']},
  {id: 'ar7-3', grade: 7, level: 3, title: 'Phối màu nền 16 ô chàm', roomMode: 'canvas', roomLabel: 'Xưởng Giá Vẽ', targetColor: '#6366F1', minPaintedCells: 16, goalChips: ['🎨 Chàm', '16 ô']},
  // Grade 8 (3 levels)
  {id: 'ar8-1', grade: 8, level: 1, title: 'Điêu khắc cổ điển vàng đồng', roomMode: 'sculpture', roomLabel: 'Xưởng Gốm', needHeight: 3, needWidth: 2, needClayColor: '#D97706', goalChips: ['3×2', 'Đồng']},
  {id: 'ar8-2', grade: 8, level: 2, title: 'Tương phản bệ đá đen 75°', roomMode: 'gallery', roomLabel: 'Phòng Triển Lãm', needPedestal: 'obsidian', needSpotAngle: 75, goalChips: ['Obsidian', '75°']},
  {id: 'ar8-3', grade: 8, level: 3, title: 'Sắc cam hoàng hôn RGB (255,128,0)', roomMode: 'prism', roomLabel: 'Phòng Quang Sắc', targetRgb: [255, 128, 0], goalChips: ['255,128,0']},
  // Grade 9 (3 levels)
  {id: 'ar9-1', grade: 9, level: 1, title: 'Tranh ấn tượng 18 ô hồng phấn', roomMode: 'canvas', roomLabel: 'Xưởng Giá Vẽ', targetColor: '#EC4899', minPaintedCells: 18, goalChips: ['🎨 Hồng', '18 ô']},
  {id: 'ar9-2', grade: 9, level: 2, title: 'Bình gốm lớn 3×3 men trắng', roomMode: 'sculpture', roomLabel: 'Xưởng Gốm', needHeight: 3, needWidth: 3, needClayColor: '#E2E8F0', goalChips: ['3×3', 'Sứ trắng']},
  {id: 'ar9-3', grade: 9, level: 3, title: 'Sắc tím oải hương RGB (128,0,255)', roomMode: 'prism', roomLabel: 'Phòng Quang Sắc', targetRgb: [128, 0, 255], goalChips: ['128,0,255']},
  // Grade 10 (3 levels)
  {id: 'ar10-1', grade: 10, level: 1, title: 'Kỹ thuật chiếu sáng bảo tàng 45°', roomMode: 'gallery', roomLabel: 'Phòng Triển Lãm', needPedestal: 'marble', needSpotAngle: 45, goalChips: ['Marble', '45°']},
  {id: 'ar10-2', grade: 10, level: 2, title: 'Pha sắc ngọc biển (0,128,255)', roomMode: 'prism', roomLabel: 'Phòng Quang Sắc', targetRgb: [0, 128, 255], goalChips: ['0,128,255']},
  {id: 'ar10-3', grade: 10, level: 3, title: 'Tranh tối giản 20 ô', roomMode: 'canvas', roomLabel: 'Xưởng Giá Vẽ', minPaintedCells: 20, goalChips: ['20 ô']},
  // Grade 11 (3 levels)
  {id: 'ar11-1', grade: 11, level: 1, title: 'Tạo hình bình cao cổ hẹp 3×1', roomMode: 'sculpture', roomLabel: 'Xưởng Gốm', needHeight: 3, needWidth: 1, needClayColor: '#C26D4A', goalChips: ['3×1', 'Đất nung']},
  {id: 'ar11-2', grade: 11, level: 2, title: 'Tác phẩm hồng ngọc (255,0,128)', roomMode: 'prism', roomLabel: 'Phòng Quang Sắc', targetRgb: [255, 0, 128], goalChips: ['255,0,128']},
  {id: 'ar11-3', grade: 11, level: 3, title: 'Triển lãm đá đen góc chuẩn 60°', roomMode: 'gallery', roomLabel: 'Phòng Triển Lãm', needPedestal: 'obsidian', needSpotAngle: 60, goalChips: ['Obsidian', '60°']},
  // Grade 12 (4 levels — showcase all 4 studio rooms!)
  {id: 'ar12-1', grade: 12, level: 1, title: 'Kiệt tác giá vẽ 25/25 ô', roomMode: 'canvas', roomLabel: 'Xưởng Giá Vẽ', minPaintedCells: 25, goalChips: ['25/25 ô']},
  {id: 'ar12-2', grade: 12, level: 2, title: 'Bình gốm vàng đồng chuẩn 2×3', roomMode: 'sculpture', roomLabel: 'Xưởng Gốm', needHeight: 2, needWidth: 3, needClayColor: '#D97706', goalChips: ['2×3', 'Đồng']},
  {id: 'ar12-3', grade: 12, level: 3, title: 'Ánh sáng hồng phấn (255,128,128)', roomMode: 'prism', roomLabel: 'Phòng Quang Sắc', targetRgb: [255, 128, 128], goalChips: ['255,128,128']},
  {id: 'ar12-4', grade: 12, level: 4, title: 'Đêm triển lãm vàng góc 90°', roomMode: 'gallery', roomLabel: 'Phòng Triển Lãm', needPedestal: 'marble', needSpotAngle: 90, goalChips: ['Marble', '90°']},
];
