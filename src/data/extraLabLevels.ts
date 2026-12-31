// Grade 1–12 hands-on 3D practice levels for the 5 new labs:
// Math, Physics, Environment-Earth-Astronomy, Music-Art, Computer Science

export type MathShape = 'cube' | 'sphere' | 'cylinder' | 'cone' | 'pyramid' | 'torus';

export interface MathLevelSpec {
  id: string;
  grade: number;
  level: number;
  title: string;
  needShape: MathShape;
  needWire?: boolean;
  minVol?: number;
  maxVol?: number;
  needSize?: number;
  needColor?: string;
  goalChips: string[];
}

export interface PhysicsLevelSpec {
  id: string;
  grade: number;
  level: number;
  title: string;
  needGravity?: number; // 9.8 Earth, 1.6 Moon, 3.7 Mars, 0 Zero-G
  needAngle?: number;
  minSpeed?: number;
  minRange?: number;
  maxRange?: number;
  minHeight?: number;
  requireLaunch?: boolean;
  goalChips: string[];
}

export type PlanetId = 'sun' | 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn';

export interface AstroLevelSpec {
  id: string;
  grade: number;
  level: number;
  title: string;
  needPlanet?: PlanetId;
  maxCo2?: number;
  minCo2?: number;
  needSpeed?: number;
  goalChips: string[];
}

export interface MusicLevelSpec {
  id: string;
  grade: number;
  level: number;
  title: string;
  sequence: number[]; // note index 0..7 (C4..C5)
  needMode?: 'bars' | 'prism';
  needColor?: string;
  goalChips: string[];
}

export interface CsLevelSpec {
  id: string;
  grade: number;
  level: number;
  title: string;
  startX: number;
  startZ: number;
  startDir: number; // 0=+X, 1=+Z, 2=-X, 3=-Z
  targetX: number;
  targetZ: number;
  obstacles: Array<[number, number]>;
  maxSteps: number;
  goalChips: string[];
}

export const MATH_LEVELS: MathLevelSpec[] = [
  // G1
  {id: 'm1-1', grade: 1, level: 1, title: 'Chọn khối lập phương', needShape: 'cube', goalChips: ['⬛ Cube']},
  {id: 'm1-2', grade: 1, level: 2, title: 'Chọn khối cầu tròn', needShape: 'sphere', goalChips: ['⚪ Sphere']},
  // G2
  {id: 'm2-1', grade: 2, level: 1, title: 'Chọn khối trụ đứng', needShape: 'cylinder', goalChips: ['Cylinder']},
  {id: 'm2-2', grade: 2, level: 2, title: 'Đổi màu xanh lục khối trụ', needShape: 'cylinder', needColor: '#22C55E', goalChips: ['Cylinder', '🟢']},
  // G3
  {id: 'm3-1', grade: 3, level: 1, title: 'Khối lập phương cỡ 2', needShape: 'cube', needSize: 2, goalChips: ['Cube', 'a=2']},
  {id: 'm3-2', grade: 3, level: 2, title: 'Khung dây khối lập phương', needShape: 'cube', needWire: true, goalChips: ['Cube', 'Wire']},
  // G4
  {id: 'm4-1', grade: 4, level: 1, title: 'Chọn hình chóp tam giác', needShape: 'pyramid', goalChips: ['Pyramid']},
  {id: 'm4-2', grade: 4, level: 2, title: 'Khối chóp màu vàng', needShape: 'pyramid', needColor: '#FACC15', goalChips: ['Pyramid', '🟡']},
  // G5
  {id: 'm5-1', grade: 5, level: 1, title: 'Thể tích khối lập phương ≥ 27', needShape: 'cube', minVol: 27, goalChips: ['Cube', 'V≥27']},
  {id: 'm5-2', grade: 5, level: 2, title: 'Chọn hình nón tròn xoay', needShape: 'cone', goalChips: ['Cone']},
  // G6
  {id: 'm6-1', grade: 6, level: 1, title: 'Khung dây hình chóp', needShape: 'pyramid', needWire: true, goalChips: ['Pyramid', 'Wire']},
  {id: 'm6-2', grade: 6, level: 2, title: 'Khung dây hình trụ', needShape: 'cylinder', needWire: true, goalChips: ['Cylinder', 'Wire']},
  // G7
  {id: 'm7-1', grade: 7, level: 1, title: 'Khối nón cỡ 2.5', needShape: 'cone', needSize: 2.5, goalChips: ['Cone', 'r=2.5']},
  {id: 'm7-2', grade: 7, level: 2, title: 'Khối cầu thể tích ≥ 30', needShape: 'sphere', minVol: 30, goalChips: ['Sphere', 'V≥30']},
  // G8
  {id: 'm8-1', grade: 8, level: 1, title: 'Hình chóp đều thể tích ≥ 12', needShape: 'pyramid', minVol: 12, goalChips: ['Pyramid', 'V≥12']},
  {id: 'm8-2', grade: 8, level: 2, title: 'Lập phương nhỏ V ≤ 10', needShape: 'cube', maxVol: 10, goalChips: ['Cube', 'V≤10']},
  // G9
  {id: 'm9-1', grade: 9, level: 1, title: 'Trụ tròn xoay V ≥ 40', needShape: 'cylinder', minVol: 40, goalChips: ['Cylinder', 'V≥40']},
  {id: 'm9-2', grade: 9, level: 2, title: 'Nón tròn xoay V ≥ 18', needShape: 'cone', minVol: 18, goalChips: ['Cone', 'V≥18']},
  {id: 'm9-3', grade: 9, level: 3, title: 'Mặt cầu hồng khung dây', needShape: 'sphere', needWire: true, needColor: '#EC4899', goalChips: ['Sphere', 'Wire', '🩷']},
  // G10
  {id: 'm10-1', grade: 10, level: 1, title: 'Mặt xuyến (Torus) 3D', needShape: 'torus', goalChips: ['Torus']},
  {id: 'm10-2', grade: 10, level: 2, title: 'Torus khung dây xanh lam', needShape: 'torus', needWire: true, needColor: '#38BDF8', goalChips: ['Torus', 'Wire', '🔵']},
  // G11
  {id: 'm11-1', grade: 11, level: 1, title: 'Không gian 3D: Lập phương 3', needShape: 'cube', needSize: 3, needWire: true, goalChips: ['Cube', 'a=3', 'Wire']},
  {id: 'm11-2', grade: 11, level: 2, title: 'Khối chóp lớn V ≥ 24', needShape: 'pyramid', minVol: 24, goalChips: ['Pyramid', 'V≥24']},
  // G12
  {id: 'm12-1', grade: 12, level: 1, title: 'Tích phân khối cầu V ≥ 60', needShape: 'sphere', minVol: 60, goalChips: ['Sphere', 'V≥60']},
  {id: 'm12-2', grade: 12, level: 2, title: 'Mặt xuyến cực đại V ≥ 45', needShape: 'torus', minVol: 45, goalChips: ['Torus', 'V≥45']},
  {id: 'm12-3', grade: 12, level: 3, title: 'Khối trụ đỉnh cao V ≥ 65', needShape: 'cylinder', minVol: 65, needColor: '#A855F7', goalChips: ['Cylinder', 'V≥65']},
];

export const PHYSICS_LEVELS: PhysicsLevelSpec[] = [
  // G1
  {id: 'p1-1', grade: 1, level: 1, title: 'Phóng quả cầu đầu tiên', requireLaunch: true, goalChips: ['▶ Launch']},
  {id: 'p1-2', grade: 1, level: 2, title: 'Phóng góc thẳng đứng 75°', needAngle: 75, requireLaunch: true, goalChips: ['75°', '▶']},
  // G2
  {id: 'p2-1', grade: 2, level: 1, title: 'Chọn trọng lực Mặt Trăng', needGravity: 1.6, requireLaunch: true, goalChips: ['🌙 1.6']},
  {id: 'p2-2', grade: 2, level: 2, title: 'Chọn trọng lực Sao Hỏa', needGravity: 3.7, requireLaunch: true, goalChips: ['🔴 3.7']},
  // G3
  {id: 'p3-1', grade: 3, level: 1, title: 'Bắn xa tối thiểu 8 m', minRange: 8, requireLaunch: true, goalChips: ['R≥8m']},
  {id: 'p3-2', grade: 3, level: 2, title: 'Bắn cao tối thiểu 5 m', minHeight: 5, requireLaunch: true, goalChips: ['H≥5m']},
  // G4
  {id: 'p4-1', grade: 4, level: 1, title: 'Trọng lực Trái Đất 9.8', needGravity: 9.8, minSpeed: 10, requireLaunch: true, goalChips: ['🌍 9.8', 'v≥10']},
  {id: 'p4-2', grade: 4, level: 2, title: 'Góc phóng xa nhất 45°', needAngle: 45, requireLaunch: true, goalChips: ['45°', '▶']},
  // G5
  {id: 'p5-1', grade: 5, level: 1, title: 'Tốc độ thấp rơi gần ≤ 7 m', maxRange: 7, requireLaunch: true, goalChips: ['R≤7m']},
  {id: 'p5-2', grade: 5, level: 2, title: 'Đạt tầm xa 12 m trở lên', minRange: 12, requireLaunch: true, goalChips: ['R≥12m']},
  // G6
  {id: 'p6-1', grade: 6, level: 1, title: 'Không trọng lực Zero-G', needGravity: 0, requireLaunch: true, goalChips: ['🚀 0G']},
  {id: 'p6-2', grade: 6, level: 2, title: 'Thí nghiệm góc thấp 30°', needAngle: 30, requireLaunch: true, goalChips: ['30°', '▶']},
  // G7
  {id: 'p7-1', grade: 7, level: 1, title: 'Phóng tốc độ cao v ≥ 14', minSpeed: 14, requireLaunch: true, goalChips: ['v≥14']},
  {id: 'p7-2', grade: 7, level: 2, title: 'Vượt mốc độ cao 8 m', minHeight: 8, requireLaunch: true, goalChips: ['H≥8m']},
  // G8
  {id: 'p8-1', grade: 8, level: 1, title: 'Tầm xa trên Mặt Trăng ≥ 20 m', needGravity: 1.6, minRange: 20, requireLaunch: true, goalChips: ['🌙', 'R≥20m']},
  {id: 'p8-2', grade: 8, level: 2, title: 'Góc 60° bay cao ≥ 6 m', needAngle: 60, minHeight: 6, requireLaunch: true, goalChips: ['60°', 'H≥6m']},
  // G9
  {id: 'p9-1', grade: 9, level: 1, title: 'Cân bằng 45° · v≥12 · Trái Đất', needGravity: 9.8, needAngle: 45, minSpeed: 12, requireLaunch: true, goalChips: ['🌍', '45°', 'v≥12']},
  {id: 'p9-2', grade: 9, level: 2, title: 'Tầm xa Sao Hỏa ≥ 22 m', needGravity: 3.7, minRange: 22, requireLaunch: true, goalChips: ['🔴', 'R≥22m']},
  // G10
  {id: 'p10-1', grade: 10, level: 1, title: 'Ném xiên cực đại 45° ≥ 20 m', needGravity: 9.8, needAngle: 45, minRange: 20, requireLaunch: true, goalChips: ['45°', 'R≥20m']},
  {id: 'p10-2', grade: 10, level: 2, title: 'Ném xiên 60° đạt H ≥ 10 m', needGravity: 9.8, needAngle: 60, minHeight: 10, requireLaunch: true, goalChips: ['60°', 'H≥10m']},
  // G11
  {id: 'p11-1', grade: 11, level: 1, title: 'Bảo toàn năng lượng v ≥ 16', minSpeed: 16, needGravity: 9.8, requireLaunch: true, goalChips: ['🌍', 'v≥16']},
  {id: 'p11-2', grade: 11, level: 2, title: 'Góc 30° tầm xa ≥ 16 m', needAngle: 30, minRange: 16, requireLaunch: true, goalChips: ['30°', 'R≥16m']},
  // G12
  {id: 'p12-1', grade: 12, level: 1, title: 'Siêu tầm xa Mặt Trăng ≥ 35 m', needGravity: 1.6, minRange: 35, requireLaunch: true, goalChips: ['🌙', 'R≥35m']},
  {id: 'p12-2', grade: 12, level: 2, title: 'Bay quỹ đạo không trọng lực', needGravity: 0, minSpeed: 14, requireLaunch: true, goalChips: ['0G', 'v≥14']},
  {id: 'p12-3', grade: 12, level: 3, title: 'Đỉnh cao cơ học: H≥12 m', needGravity: 9.8, needAngle: 75, minHeight: 12, requireLaunch: true, goalChips: ['75°', 'H≥12m']},
];

export const ASTRO_LEVELS: AstroLevelSpec[] = [
  // G1
  {id: 'a1-1', grade: 1, level: 1, title: 'Quan sát Mặt Trời', needPlanet: 'sun', goalChips: ['☀️']},
  {id: 'a1-2', grade: 1, level: 2, title: 'Tìm hành tinh Trái Đất', needPlanet: 'earth', goalChips: ['🌍']},
  // G2
  {id: 'a2-1', grade: 2, level: 1, title: 'Khám phá Sao Thủy gần nhất', needPlanet: 'mercury', goalChips: ['Mercury']},
  {id: 'a2-2', grade: 2, level: 2, title: 'Khám phá Sao Kim rực sáng', needPlanet: 'venus', goalChips: ['Venus']},
  // G3
  {id: 'a3-1', grade: 3, level: 1, title: 'Hành tinh Đỏ: Sao Hỏa', needPlanet: 'mars', goalChips: ['Mars']},
  {id: 'a3-2', grade: 3, level: 2, title: 'Hành tinh lớn nhất: Sao Mộc', needPlanet: 'jupiter', goalChips: ['Jupiter']},
  // G4
  {id: 'a4-1', grade: 4, level: 1, title: 'Vành đai Sao Thổ', needPlanet: 'saturn', goalChips: ['Saturn']},
  {id: 'a4-2', grade: 4, level: 2, title: 'Tăng tốc quỹ đạo 2x', needSpeed: 2, goalChips: ['⏩ 2x']},
  // G5
  {id: 'a5-1', grade: 5, level: 1, title: 'Giảm CO₂ bảo vệ Trái Đất', needPlanet: 'earth', maxCo2: 320, goalChips: ['🌍', 'CO₂≤320']},
  {id: 'a5-2', grade: 5, level: 2, title: 'Thử nghiệm hiệu ứng nhà kính', needPlanet: 'earth', minCo2: 650, goalChips: ['🌍', 'CO₂≥650']},
  // G6
  {id: 'a6-1', grade: 6, level: 1, title: 'Dừng quỹ đạo quan sát', needSpeed: 0, goalChips: ['⏸ 0x']},
  {id: 'a6-2', grade: 6, level: 2, title: 'Soi khí hậu xanh CO₂ ≤ 300', needPlanet: 'earth', maxCo2: 300, goalChips: ['🌍', '≤300 ppm']},
  // G7
  {id: 'a7-1', grade: 7, level: 1, title: 'Vùng nóng Sao Thủy · 2x', needPlanet: 'mercury', needSpeed: 2, goalChips: ['Mercury', '2x']},
  {id: 'a7-2', grade: 7, level: 2, title: 'Quỹ đạo Sao Hỏa · 1x', needPlanet: 'mars', needSpeed: 1, goalChips: ['Mars', '1x']},
  // G8
  {id: 'a8-1', grade: 8, level: 1, title: 'Giữ cân bằng Trái Đất 350', needPlanet: 'earth', maxCo2: 380, needSpeed: 1, goalChips: ['🌍', '≤380']},
  {id: 'a8-2', grade: 8, level: 2, title: 'Cảnh báo nóng lên ≥ 700', needPlanet: 'earth', minCo2: 700, goalChips: ['🌍', '≥700']},
  // G9
  {id: 'a9-1', grade: 9, level: 1, title: 'Sao Mộc quay nhanh 3x', needPlanet: 'jupiter', needSpeed: 3, goalChips: ['Jupiter', '3x']},
  {id: 'a9-2', grade: 9, level: 2, title: 'Vành đai Sao Thổ · 2x', needPlanet: 'saturn', needSpeed: 2, goalChips: ['Saturn', '2x']},
  // G10
  {id: 'a10-1', grade: 10, level: 1, title: 'Hành tinh xanh CO₂ ≤ 290', needPlanet: 'earth', maxCo2: 290, goalChips: ['🌍', '≤290']},
  {id: 'a10-2', grade: 10, level: 2, title: 'Đỉnh khí quyển Mặt Trời', needPlanet: 'sun', needSpeed: 3, goalChips: ['☀️', '3x']},
  // G11
  {id: 'a11-1', grade: 11, level: 1, title: 'Khảo sát nhà kính Sao Kim', needPlanet: 'venus', minCo2: 600, goalChips: ['Venus', 'CO₂≥600']},
  {id: 'a11-2', grade: 11, level: 2, title: 'Khí quyển lạnh Sao Hỏa', needPlanet: 'mars', maxCo2: 350, goalChips: ['Mars', '≤350']},
  // G12
  {id: 'a12-1', grade: 12, level: 1, title: 'Giải cứu băng tan Trái Đất', needPlanet: 'earth', maxCo2: 280, needSpeed: 1, goalChips: ['🌍', '≤280']},
  {id: 'a12-2', grade: 12, level: 2, title: 'Mô phỏng cực đại Hệ Mặt Trời', needPlanet: 'saturn', needSpeed: 3, minCo2: 750, goalChips: ['Saturn', '3x', '≥750']},
];

export const MUSIC_NOTE_NAMES = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
export const MUSIC_COLORS = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899'];

export const MUSIC_LEVELS: MusicLevelSpec[] = [
  // G1
  {id: 'mu1-1', grade: 1, level: 1, title: 'Chơi nốt Đô (C4)', sequence: [0], goalChips: ['C4']},
  {id: 'mu1-2', grade: 1, level: 2, title: 'Chơi nốt Đô – Rê', sequence: [0, 1], goalChips: ['C4', 'D4']},
  // G2
  {id: 'mu2-1', grade: 2, level: 1, title: 'Giai điệu Đô – Rê – Mi', sequence: [0, 1, 2], goalChips: ['C', 'D', 'E']},
  {id: 'mu2-2', grade: 2, level: 2, title: 'Giai điệu Mi – Rê – Đô', sequence: [2, 1, 0], goalChips: ['E', 'D', 'C']},
  // G3
  {id: 'mu3-1', grade: 3, level: 1, title: 'Bậc thang C – D – E – F', sequence: [0, 1, 2, 3], goalChips: ['C', 'D', 'E', 'F']},
  {id: 'mu3-2', grade: 3, level: 2, title: 'Nhấn nốt Sol – La', sequence: [4, 5], goalChips: ['G4', 'A4']},
  // G4
  {id: 'mu4-1', grade: 4, level: 1, title: 'Hợp âm Đô trưởng C–E–G', sequence: [0, 2, 4], goalChips: ['C', 'E', 'G']},
  {id: 'mu4-2', grade: 4, level: 2, title: 'Chuyển chế độ Lăng kính', sequence: [0, 4], needMode: 'prism', goalChips: ['◆ Prism', 'C', 'G']},
  // G5
  {id: 'mu5-1', grade: 5, level: 1, title: 'Giai điệu Kìa con bướm vàng', sequence: [0, 1, 2, 0], goalChips: ['C', 'D', 'E', 'C']},
  {id: 'mu5-2', grade: 5, level: 2, title: 'Nhịp Sol – Mi – Đô', sequence: [4, 2, 0], goalChips: ['G', 'E', 'C']},
  // G6
  {id: 'mu6-1', grade: 6, level: 1, title: 'Hợp âm Fa trưởng F–A–C5', sequence: [3, 5, 7], goalChips: ['F', 'A', 'C5']},
  {id: 'mu6-2', grade: 6, level: 2, title: 'Giai điệu Sol – La – Si – Đô5', sequence: [4, 5, 6, 7], goalChips: ['G', 'A', 'B', 'C5']},
  // G7
  {id: 'mu7-1', grade: 7, level: 1, title: 'Hợp âm La thứ A–C–E', sequence: [5, 0, 2], goalChips: ['A', 'C', 'E']},
  {id: 'mu7-2', grade: 7, level: 2, title: 'Quãng tám Đô4 → Đô5', sequence: [0, 7], goalChips: ['C4', 'C5']},
  // G8
  {id: 'mu8-1', grade: 8, level: 1, title: 'Rải hợp âm C – E – G – C5', sequence: [0, 2, 4, 7], goalChips: ['C', 'E', 'G', 'C5']},
  {id: 'mu8-2', grade: 8, level: 2, title: 'Nghệ thuật màu lăng kính', sequence: [2, 4, 6], needMode: 'prism', goalChips: ['◆', 'E', 'G', 'B']},
  // G9
  {id: 'mu9-1', grade: 9, level: 1, title: 'Hợp âm Rê thứ D–F–A', sequence: [1, 3, 5], goalChips: ['D', 'F', 'A']},
  {id: 'mu9-2', grade: 9, level: 2, title: 'Giai điệu ngũ cung', sequence: [0, 1, 2, 4, 5], goalChips: ['C', 'D', 'E', 'G', 'A']},
  // G10
  {id: 'mu10-1', grade: 10, level: 1, title: 'Đi lên nửa quãng 5 nốt', sequence: [0, 2, 3, 4, 5], goalChips: ['C', 'E', 'F', 'G', 'A']},
  {id: 'mu10-2', grade: 10, level: 2, title: 'Hòa thanh G – B – D', sequence: [4, 6, 1], needMode: 'prism', goalChips: ['◆', 'G', 'B', 'D']},
  // G11
  {id: 'mu11-1', grade: 11, level: 1, title: 'Phối khí đối xứng C5–G–E–C', sequence: [7, 4, 2, 0], goalChips: ['C5', 'G', 'E', 'C']},
  {id: 'mu11-2', grade: 11, level: 2, title: 'Chuỗi màu sóng âm 6 nốt', sequence: [0, 1, 2, 3, 4, 5], goalChips: ['6 Notes']},
  // G12
  {id: 'mu12-1', grade: 12, level: 1, title: 'Trọn thang âm Đô trưởng', sequence: [0, 1, 2, 3, 4, 5, 6, 7], goalChips: ['C4→C5']},
  {id: 'mu12-2', grade: 12, level: 2, title: 'Bản giao hưởng lăng kính', sequence: [0, 4, 2, 5, 4, 7], needMode: 'prism', goalChips: ['◆', '6 Notes']},
];

export const CS_LEVELS: CsLevelSpec[] = [
  // G1
  {id: 'cs1-1', grade: 1, level: 1, title: 'Tiến thẳng 1 bước', startX: 1, startZ: 2, startDir: 0, targetX: 2, targetZ: 2, obstacles: [], maxSteps: 3, goalChips: ['↑']},
  {id: 'cs1-2', grade: 1, level: 2, title: 'Tiến thẳng 2 bước', startX: 1, startZ: 2, startDir: 0, targetX: 3, targetZ: 2, obstacles: [], maxSteps: 4, goalChips: ['↑↑']},
  // G2
  {id: 'cs2-1', grade: 2, level: 1, title: 'Rẽ phải lấy ngọc', startX: 1, startZ: 1, startDir: 0, targetX: 2, targetZ: 2, obstacles: [], maxSteps: 5, goalChips: ['↑↻↑']},
  {id: 'cs2-2', grade: 2, level: 2, title: 'Rẽ trái lấy ngọc', startX: 1, startZ: 3, startDir: 0, targetX: 2, targetZ: 2, obstacles: [], maxSteps: 5, goalChips: ['↑↺↑']},
  // G3
  {id: 'cs3-1', grade: 3, level: 1, title: 'Đi vòng qua chướng ngại', startX: 0, startZ: 2, startDir: 0, targetX: 3, targetZ: 2, obstacles: [[1, 2]], maxSteps: 8, goalChips: ['🚧']},
  {id: 'cs3-2', grade: 3, level: 2, title: 'Chữ L đến tinh thể', startX: 0, startZ: 0, startDir: 0, targetX: 2, targetZ: 2, obstacles: [[1, 1]], maxSteps: 7, goalChips: ['L-Path']},
  // G4
  {id: 'cs4-1', grade: 4, level: 1, title: 'Tiến dài qua hành lang', startX: 0, startZ: 2, startDir: 0, targetX: 4, targetZ: 2, obstacles: [[2, 1], [2, 3]], maxSteps: 6, goalChips: ['↑×4']},
  {id: 'cs4-2', grade: 4, level: 2, title: 'Đường zig-zag đơn giản', startX: 0, startZ: 1, startDir: 0, targetX: 3, targetZ: 3, obstacles: [[1, 2], [2, 1]], maxSteps: 8, goalChips: ['Zig-Zag']},
  // G5
  {id: 'cs5-1', grade: 5, level: 1, title: 'Vượt tường đôi', startX: 0, startZ: 0, startDir: 0, targetX: 4, targetZ: 0, obstacles: [[2, 0], [2, 1]], maxSteps: 10, goalChips: ['🚧×2']},
  {id: 'cs5-2', grade: 5, level: 2, title: 'Đường chéo qua ô trống', startX: 0, startZ: 4, startDir: 0, targetX: 4, targetZ: 2, obstacles: [[2, 3], [2, 4]], maxSteps: 9, goalChips: ['Path']},
  // G6
  {id: 'cs6-1', grade: 6, level: 1, title: 'Quay đầu ngược hướng', startX: 2, startZ: 2, startDir: 0, targetX: 0, targetZ: 2, obstacles: [[3, 2]], maxSteps: 6, goalChips: ['↻↻']},
  {id: 'cs6-2', grade: 6, level: 2, title: 'Né mê cung 3 cột', startX: 0, startZ: 0, startDir: 1, targetX: 4, targetZ: 4, obstacles: [[1, 0], [1, 1], [3, 3]], maxSteps: 12, goalChips: ['Maze']},
  // G7
  {id: 'cs7-1', grade: 7, level: 1, title: 'Chữ U quanh khối đá', startX: 0, startZ: 2, startDir: 0, targetX: 4, targetZ: 2, obstacles: [[2, 1], [2, 2]], maxSteps: 10, goalChips: ['U-Turn']},
  {id: 'cs7-2', grade: 7, level: 2, title: 'Cổng hẹp góc phải', startX: 0, startZ: 4, startDir: 3, targetX: 4, targetZ: 0, obstacles: [[2, 2], [2, 1], [2, 4]], maxSteps: 12, goalChips: ['Gate']},
  // G8
  {id: 'cs8-1', grade: 8, level: 1, title: 'Tối ưu đường ngắn ≤ 7 bước', startX: 0, startZ: 0, startDir: 0, targetX: 4, targetZ: 1, obstacles: [[2, 0]], maxSteps: 8, goalChips: ['Opt ≤8']},
  {id: 'cs8-2', grade: 8, level: 2, title: 'Mê cung chéo 4 đá', startX: 0, startZ: 4, startDir: 0, targetX: 4, targetZ: 0, obstacles: [[1, 4], [2, 2], [3, 1], [1, 1]], maxSteps: 14, goalChips: ['Maze']},
  // G9
  {id: 'cs9-1', grade: 9, level: 1, title: 'Tìm đường qua cầu giữa', startX: 0, startZ: 0, startDir: 0, targetX: 4, targetZ: 4, obstacles: [[0, 2], [1, 2], [3, 2], [4, 2]], maxSteps: 12, goalChips: ['Bridge']},
  {id: 'cs9-2', grade: 9, level: 2, title: 'Xoắn ốc đến tâm', startX: 0, startZ: 0, startDir: 0, targetX: 2, targetZ: 2, obstacles: [[1, 1], [2, 1], [3, 1], [3, 2]], maxSteps: 12, goalChips: ['Spiral']},
  // G10
  {id: 'cs10-1', grade: 10, level: 1, title: 'Thuật toán BFS tránh tường', startX: 0, startZ: 4, startDir: 3, targetX: 4, targetZ: 4, obstacles: [[1, 3], [1, 4], [3, 3], [3, 2]], maxSteps: 14, goalChips: ['BFS']},
  {id: 'cs10-2', grade: 10, level: 2, title: 'Mê cung chữ S', startX: 0, startZ: 0, startDir: 0, targetX: 4, targetZ: 4, obstacles: [[1, 0], [1, 1], [1, 2], [3, 4], [3, 3], [3, 2]], maxSteps: 16, goalChips: ['S-Maze']},
  // G11
  {id: 'cs11-1', grade: 11, level: 1, title: 'Tối ưu cực hạn qua rào', startX: 0, startZ: 2, startDir: 0, targetX: 4, targetZ: 2, obstacles: [[1, 1], [1, 2], [1, 3], [3, 1], [3, 2], [3, 3]], maxSteps: 16, goalChips: ['A* Path']},
  {id: 'cs11-2', grade: 11, level: 2, title: 'Cửa thoát góc đối diện', startX: 4, startZ: 4, startDir: 2, targetX: 0, targetZ: 0, obstacles: [[2, 0], [2, 1], [2, 3], [2, 4]], maxSteps: 14, goalChips: ['Reverse']},
  // G12
  {id: 'cs12-1', grade: 12, level: 1, title: 'Thử thách mê cung kín', startX: 0, startZ: 0, startDir: 1, targetX: 4, targetZ: 0, obstacles: [[1, 0], [1, 1], [1, 2], [2, 2], [3, 2], [3, 1]], maxSteps: 18, goalChips: ['Pro Maze']},
  {id: 'cs12-2', grade: 12, level: 2, title: 'Về đích không quá 12 lệnh', startX: 0, startZ: 4, startDir: 0, targetX: 4, targetZ: 0, obstacles: [[2, 0], [2, 1], [2, 3], [3, 3]], maxSteps: 12, goalChips: ['≤12 Cmd']},
];
