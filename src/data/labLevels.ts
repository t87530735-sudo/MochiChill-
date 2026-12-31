export type LabSubjectId =
  | 'chemistry'
  | 'biology'
  | 'circuit'
  | 'math'
  | 'physics'
  | 'astronomy'
  | 'music'
  | 'art'
  | 'cs';

// --- Chemistry 3D Practice Levels ---
export interface ChemLevelSpec {
  id: string;
  grade: number;
  level: number;
  title: string;
  needChems: string[];
  needBurner?: boolean;
  needStir?: boolean;
  minTemp?: number;
  maxPh?: number;
  minPh?: number;
  goalChips: string[];
}

// --- Biology 3D Practice Levels ---
export type OrganId = 'brain' | 'heart' | 'lungs' | 'liver' | 'stomach' | 'kidneys';

export interface BioLevelSpec {
  id: string;
  grade: number;
  level: number;
  title: string;
  sequence: OrganId[];
  requireRibsHidden?: boolean;
  requireRibsShown?: boolean;
  goalChips: string[];
}

// --- Circuit 3D Practice Levels ---
export interface CircuitLevelSpec {
  id: string;
  grade: number;
  level: number;
  title: string;
  needSwitch: boolean;
  needVoltage?: number;
  needResistance?: number;
  needFan?: boolean;
  needLedColor?: string;
  minMa?: number;
  maxMa?: number;
  minMw?: number;
  requireOverload?: boolean;
  goalChips: string[];
}

export const ORGAN_BADGE: Record<OrganId, {emoji: string; label: string; color: string}> = {
  brain: {emoji: '🧠', label: 'Não', color: '#F9A8D4'},
  heart: {emoji: '❤️', label: 'Tim', color: '#E11D48'},
  lungs: {emoji: '🫁', label: 'Phổi', color: '#FB7185'},
  liver: {emoji: '🟫', label: 'Gan', color: '#EA580C'},
  stomach: {emoji: '🟠', label: 'Dạ dày', color: '#F59E0B'},
  kidneys: {emoji: '🫘', label: 'Thận', color: '#A855F7'},
};

export const CHEM_LEVELS: ChemLevelSpec[] = [
  // Grade 1
  {id: 'c1-1', grade: 1, level: 1, title: 'Rót nước tinh khiết', needChems: ['H2O'], goalChips: ['H₂O']},
  {id: 'c1-2', grade: 1, level: 2, title: 'Khuấy đều nước cất', needChems: ['H2O'], needStir: true, goalChips: ['H₂O', '🌀']},
  // Grade 2
  {id: 'c2-1', grade: 2, level: 1, title: 'Pha dung dịch xanh lam', needChems: ['CuSO4', 'H2O'], goalChips: ['CuSO₄', 'H₂O']},
  {id: 'c2-2', grade: 2, level: 2, title: 'Hòa tan CuSO₄ nhanh', needChems: ['CuSO4', 'H2O'], needStir: true, goalChips: ['CuSO₄', 'H₂O', '🌀']},
  // Grade 3
  {id: 'c3-1', grade: 3, level: 1, title: 'Làm ấm nước 45°C', needChems: ['H2O'], needBurner: true, minTemp: 45, goalChips: ['H₂O', '🔥', '≥45°C']},
  {id: 'c3-2', grade: 3, level: 2, title: 'Đun nóng nước 75°C', needChems: ['H2O'], needBurner: true, minTemp: 75, goalChips: ['H₂O', '🔥', '≥75°C']},
  {id: 'c3-3', grade: 3, level: 3, title: 'Đun sôi bay hơi 98°C', needChems: ['H2O'], needBurner: true, minTemp: 98, goalChips: ['H₂O', '🔥', '≥98°C']},
  // Grade 4
  {id: 'c4-1', grade: 4, level: 1, title: 'Tạo bọt khí CO₂', needChems: ['HCl', 'NaHCO3'], goalChips: ['HCl', 'NaHCO₃']},
  {id: 'c4-2', grade: 4, level: 2, title: 'Núi lửa bọt khí CO₂', needChems: ['HCl', 'NaHCO3'], needStir: true, goalChips: ['HCl', 'NaHCO₃', '🌀']},
  // Grade 5
  {id: 'c5-1', grade: 5, level: 1, title: 'Đổi màu hồng chỉ thị', needChems: ['NaOH', 'PhP'], goalChips: ['NaOH', 'PhP']},
  {id: 'c5-2', grade: 5, level: 2, title: 'Kết tủa xanh Cu(OH)₂', needChems: ['CuSO4', 'NaOH'], goalChips: ['CuSO₄', 'NaOH']},
  {id: 'c5-3', grade: 5, level: 3, title: 'Kem đánh răng voi', needChems: ['H2O2', 'KI'], goalChips: ['H₂O₂', 'KI']},
  // Grade 6
  {id: 'c6-1', grade: 6, level: 1, title: 'Kết tủa trắng AgCl', needChems: ['AgNO3', 'HCl'], goalChips: ['AgNO₃', 'HCl']},
  {id: 'c6-2', grade: 6, level: 2, title: 'Khuấy lắng kết tủa AgCl', needChems: ['AgNO3', 'HCl'], needStir: true, goalChips: ['AgNO₃', 'HCl', '🌀']},
  // Grade 7
  {id: 'c7-1', grade: 7, level: 1, title: 'Tạo môi trường bazơ', needChems: ['H2O', 'NaOH'], minPh: 9.5, goalChips: ['pH ≥ 9.5']},
  {id: 'c7-2', grade: 7, level: 2, title: 'Tạo môi trường axit', needChems: ['H2O', 'HCl'], maxPh: 4.5, goalChips: ['pH ≤ 4.5']},
  {id: 'c7-3', grade: 7, level: 3, title: 'Trung hòa về pH 7', needChems: ['HCl', 'NaOH'], minPh: 6.5, maxPh: 8.0, goalChips: ['HCl', 'NaOH', 'pH≈7']},
  // Grade 8
  {id: 'c8-1', grade: 8, level: 1, title: 'Dung dịch muối trung tính', needChems: ['HCl', 'NaOH', 'H2O'], minPh: 6.5, maxPh: 8.0, goalChips: ['HCl', 'NaOH', 'H₂O']},
  {id: 'c8-2', grade: 8, level: 2, title: 'Tăng tốc sủi bọt bằng nhiệt', needChems: ['HCl', 'NaHCO3'], needBurner: true, minTemp: 35, goalChips: ['HCl', 'NaHCO₃', '🔥']},
  {id: 'c8-3', grade: 8, level: 3, title: 'Chuẩn độ đổi màu chỉ thị', needChems: ['NaOH', 'PhP', 'HCl'], goalChips: ['NaOH', 'PhP', 'HCl']},
  // Grade 9
  {id: 'c9-1', grade: 9, level: 1, title: 'Natri tác dụng với nước', needChems: ['Na', 'H2O'], goalChips: ['Na', 'H₂O']},
  {id: 'c9-2', grade: 9, level: 2, title: 'Thử kiềm sau phản ứng Na', needChems: ['Na', 'H2O', 'PhP'], goalChips: ['Na', 'H₂O', 'PhP']},
  {id: 'c9-3', grade: 9, level: 3, title: 'Nhiệt phân kết tủa đồng', needChems: ['CuSO4', 'NaOH'], needBurner: true, minTemp: 55, goalChips: ['CuSO₄', 'NaOH', '≥55°C']},
  // Grade 10
  {id: 'c10-1', grade: 10, level: 1, title: 'Xúc tác KI khuấy đều', needChems: ['H2O2', 'KI'], needStir: true, goalChips: ['H₂O₂', 'KI', '🌀']},
  {id: 'c10-2', grade: 10, level: 2, title: 'Phản ứng tỏa nhiệt 60°C', needChems: ['H2O2', 'KI'], minTemp: 60, goalChips: ['H₂O₂', 'KI', '≥60°C']},
  {id: 'c10-3', grade: 10, level: 3, title: 'Enthalpy tỏa nhiệt Na + H₂O', needChems: ['Na', 'H2O'], minTemp: 65, goalChips: ['Na', 'H₂O', '≥65°C']},
  // Grade 11
  {id: 'c11-1', grade: 11, level: 1, title: 'Cân bằng kết tủa nóng', needChems: ['AgNO3', 'HCl'], needBurner: true, minTemp: 50, goalChips: ['AgNO₃', 'HCl', '≥50°C']},
  {id: 'c11-2', grade: 11, level: 2, title: 'Chuẩn độ axit – bazơ', needChems: ['NaOH', 'HCl', 'PhP'], needStir: true, goalChips: ['NaOH', 'HCl', 'PhP', '🌀']},
  {id: 'c11-3', grade: 11, level: 3, title: 'Cân bằng khí CO₂ trong nước', needChems: ['NaHCO3', 'HCl', 'H2O'], minTemp: 30, goalChips: ['NaHCO₃', 'HCl', 'H₂O']},
  // Grade 12
  {id: 'c12-1', grade: 12, level: 1, title: 'Tổng hợp thuốc thử Cu(OH)₂', needChems: ['CuSO4', 'NaOH', 'H2O'], needStir: true, goalChips: ['CuSO₄', 'NaOH', 'H₂O', '🌀']},
  {id: 'c12-2', grade: 12, level: 2, title: 'Chuỗi kim loại kiềm – đồng', needChems: ['Na', 'H2O', 'CuSO4'], goalChips: ['Na', 'H₂O', 'CuSO₄']},
  {id: 'c12-3', grade: 12, level: 3, title: 'Oxy hóa mạnh ở 80°C', needChems: ['H2O2', 'KI', 'NaOH'], needBurner: true, minTemp: 80, goalChips: ['H₂O₂', 'KI', 'NaOH', '≥80°C']},
];

export const BIO_LEVELS: BioLevelSpec[] = [
  // Grade 1
  {id: 'b1-1', grade: 1, level: 1, title: 'Tìm trung tâm Não bộ', sequence: ['brain'], goalChips: ['🧠']},
  {id: 'b1-2', grade: 1, level: 2, title: 'Chạm vào Trái tim', sequence: ['heart'], goalChips: ['❤️']},
  // Grade 2
  {id: 'b2-1', grade: 2, level: 1, title: 'Xác định hai lá Phổi', sequence: ['lungs'], goalChips: ['🫁']},
  {id: 'b2-2', grade: 2, level: 2, title: 'Nhịp thở & Nhịp tim', sequence: ['lungs', 'heart'], goalChips: ['🫁', '→', '❤️']},
  // Grade 3
  {id: 'b3-1', grade: 3, level: 1, title: 'Xác định Dạ dày', sequence: ['stomach'], goalChips: ['🟠']},
  {id: 'b3-2', grade: 3, level: 2, title: 'Mở lồng ngực xem Tim', sequence: ['heart'], requireRibsHidden: true, goalChips: ['🩻✕', '❤️']},
  {id: 'b3-3', grade: 3, level: 3, title: 'Điều khiển Não → Tim', sequence: ['brain', 'heart'], goalChips: ['🧠', '→', '❤️']},
  // Grade 4
  {id: 'b4-1', grade: 4, level: 1, title: 'Hệ tiêu hóa: Dạ dày → Gan', sequence: ['stomach', 'liver'], goalChips: ['🟠', '→', '🟫']},
  {id: 'b4-2', grade: 4, level: 2, title: 'Hô hấp & Tiêu hóa', sequence: ['lungs', 'stomach'], goalChips: ['🫁', '→', '🟠']},
  // Grade 5
  {id: 'b5-1', grade: 5, level: 1, title: 'Tách xương tìm Thận', sequence: ['kidneys'], requireRibsHidden: true, goalChips: ['🩻✕', '🫘']},
  {id: 'b5-2', grade: 5, level: 2, title: 'Cặp lọc độc: Gan → Thận', sequence: ['liver', 'kidneys'], goalChips: ['🟫', '→', '🫘']},
  {id: 'b5-3', grade: 5, level: 3, title: 'Trục sống: Não – Phổi – Tim', sequence: ['brain', 'lungs', 'heart'], goalChips: ['🧠', '🫁', '❤️']},
  // Grade 6
  {id: 'b6-1', grade: 6, level: 1, title: 'Lồng ngực bảo vệ Tim & Phổi', sequence: ['heart', 'lungs'], requireRibsShown: true, goalChips: ['🩻✓', '❤️', '🫁']},
  {id: 'b6-2', grade: 6, level: 2, title: 'Cơ quan khoang bụng', sequence: ['stomach', 'liver', 'kidneys'], goalChips: ['🟠', '🟫', '🫘']},
  // Grade 7
  {id: 'b7-1', grade: 7, level: 1, title: 'Cung cấp O₂ lên Não', sequence: ['lungs', 'heart', 'brain'], requireRibsHidden: true, goalChips: ['🩻✕', '🫁', '❤️', '🧠']},
  {id: 'b7-2', grade: 7, level: 2, title: 'Thần kinh & Tiêu hóa', sequence: ['brain', 'stomach'], goalChips: ['🧠', '→', '🟠']},
  // Grade 8
  {id: 'b8-1', grade: 8, level: 1, title: 'Giải phẫu Tim – Phổi – Gan', sequence: ['heart', 'lungs', 'liver'], requireRibsHidden: true, goalChips: ['🩻✕', '❤️', '🫁', '🟫']},
  {id: 'b8-2', grade: 8, level: 2, title: 'Giải phẫu Dạ dày – Gan – Thận', sequence: ['stomach', 'liver', 'kidneys'], requireRibsHidden: true, goalChips: ['🩻✕', '🟠', '🟫', '🫘']},
  {id: 'b8-3', grade: 8, level: 3, title: 'Liên hoàn 4 cơ quan', sequence: ['brain', 'heart', 'lungs', 'liver'], requireRibsHidden: true, goalChips: ['🩻✕', '🧠', '❤️', '🫁', '🟫']},
  // Grade 9
  {id: 'b9-1', grade: 9, level: 1, title: 'Trục điều khiển lọc máu', sequence: ['brain', 'kidneys'], goalChips: ['🧠', '→', '🫘']},
  {id: 'b9-2', grade: 9, level: 2, title: 'Tuần hoàn – Bài tiết – Hô hấp', sequence: ['heart', 'kidneys', 'lungs'], requireRibsHidden: true, goalChips: ['🩻✕', '❤️', '🫘', '🫁']},
  // Grade 10
  {id: 'b10-1', grade: 10, level: 1, title: 'Chuyển hóa năng lượng tế bào', sequence: ['liver', 'heart', 'brain'], goalChips: ['🟫', '❤️', '🧠']},
  {id: 'b10-2', grade: 10, level: 2, title: 'Đường vào dinh dưỡng & O₂', sequence: ['lungs', 'stomach', 'liver'], requireRibsHidden: true, goalChips: ['🩻✕', '🫁', '🟠', '🟫']},
  {id: 'b10-3', grade: 10, level: 3, title: 'Cân bằng lọc nội môi', sequence: ['kidneys', 'liver', 'heart'], requireRibsHidden: true, goalChips: ['🩻✕', '🫘', '🟫', '❤️']},
  // Grade 11
  {id: 'b11-1', grade: 11, level: 1, title: 'Điều hòa thần kinh & khí', sequence: ['brain', 'lungs', 'kidneys'], goalChips: ['🧠', '🫁', '🫘']},
  {id: 'b11-2', grade: 11, level: 2, title: 'Chu trình nội môi 4 bước', sequence: ['liver', 'stomach', 'heart', 'lungs'], requireRibsHidden: true, goalChips: ['🩻✕', '🟫', '🟠', '❤️', '🫁']},
  // Grade 12
  {id: 'b12-1', grade: 12, level: 1, title: 'Khám tổng quát 4 cơ quan', sequence: ['brain', 'heart', 'liver', 'kidneys'], requireRibsHidden: true, goalChips: ['🩻✕', '🧠', '❤️', '🟫', '🫘']},
  {id: 'b12-2', grade: 12, level: 2, title: 'Giải phẫu chuyên sâu 5 bước', sequence: ['lungs', 'heart', 'stomach', 'liver', 'kidneys'], requireRibsHidden: true, goalChips: ['🩻✕', '🫁', '❤️', '🟠', '🟫', '🫘']},
  {id: 'b12-3', grade: 12, level: 3, title: 'Thử thách cuối: 6/6 cơ quan', sequence: ['brain', 'lungs', 'heart', 'stomach', 'liver', 'kidneys'], requireRibsHidden: true, goalChips: ['🩻✕', '6/6']},
];

export const CIRCUIT_LEVELS: CircuitLevelSpec[] = [
  // Grade 1
  {id: 'e1-1', grade: 1, level: 1, title: 'Đóng công tắc bật đèn', needSwitch: true, goalChips: ['⏻ ON']},
  {id: 'e1-2', grade: 1, level: 2, title: 'Ngắt công tắc an toàn', needSwitch: false, goalChips: ['⏻ OFF']},
  // Grade 2
  {id: 'e2-1', grade: 2, level: 1, title: 'Khởi động quạt DC', needSwitch: true, needFan: true, goalChips: ['⏻ ON', '🌀 ON']},
  {id: 'e2-2', grade: 2, level: 2, title: 'Mạch chỉ dùng đèn LED', needSwitch: true, needFan: false, goalChips: ['⏻ ON', '🌀 OFF']},
  // Grade 3
  {id: 'e3-1', grade: 3, level: 1, title: 'Thắp sáng LED xanh lá', needSwitch: true, needLedColor: '#22C55E', goalChips: ['⏻ ON', '🟢']},
  {id: 'e3-2', grade: 3, level: 2, title: 'Thắp sáng LED đỏ', needSwitch: true, needLedColor: '#F43F5E', goalChips: ['⏻ ON', '🔴']},
  {id: 'e3-3', grade: 3, level: 3, title: 'Thắp sáng LED vàng', needSwitch: true, needLedColor: '#FACC15', goalChips: ['⏻ ON', '🟡']},
  // Grade 4
  {id: 'e4-1', grade: 4, level: 1, title: 'Lắp nguồn pin 5V', needSwitch: true, needVoltage: 5, goalChips: ['5V', '⏻ ON']},
  {id: 'e4-2', grade: 4, level: 2, title: 'Lắp nguồn pin 9V', needSwitch: true, needVoltage: 9, goalChips: ['9V', '⏻ ON']},
  // Grade 5
  {id: 'e5-1', grade: 5, level: 1, title: 'Mạch kép 9V quạt + LED xanh', needSwitch: true, needVoltage: 9, needFan: true, needLedColor: '#22D3EE', goalChips: ['9V', '🌀', '🔵']},
  {id: 'e5-2', grade: 5, level: 2, title: 'Bảo vệ LED với 1000Ω', needSwitch: true, needVoltage: 12, needResistance: 1000, goalChips: ['12V', '1000Ω']},
  // Grade 6
  {id: 'e6-1', grade: 6, level: 1, title: 'Gắn điện trở 470Ω + quạt', needSwitch: true, needResistance: 470, needFan: true, goalChips: ['470Ω', '🌀']},
  {id: 'e6-2', grade: 6, level: 2, title: 'Phối hợp nguồn 5V – 220Ω', needSwitch: true, needResistance: 220, needVoltage: 5, goalChips: ['5V', '220Ω']},
  // Grade 7
  {id: 'e7-1', grade: 7, level: 1, title: 'Chỉnh dòng yếu 5–10 mA', needSwitch: true, minMa: 5, maxMa: 10, goalChips: ['5–10 mA']},
  {id: 'e7-2', grade: 7, level: 2, title: 'Chỉnh dòng vừa 10–16 mA', needSwitch: true, minMa: 10, maxMa: 16, goalChips: ['10–16 mA']},
  // Grade 8
  {id: 'e8-1', grade: 8, level: 1, title: 'Tải cao an toàn 16–28 mA', needSwitch: true, needVoltage: 12, needFan: true, minMa: 16, maxMa: 28, goalChips: ['12V', '🌀', '16–28 mA']},
  {id: 'e8-2', grade: 8, level: 2, title: 'Thử nghiệm quá dòng >28 mA', needSwitch: true, requireOverload: true, goalChips: ['⚡ >28 mA']},
  {id: 'e8-3', grade: 8, level: 3, title: 'Khắc phục quá tải bằng 470Ω', needSwitch: true, needVoltage: 12, needResistance: 470, needFan: true, goalChips: ['12V', '470Ω', '🌀']},
  // Grade 9
  {id: 'e9-1', grade: 9, level: 1, title: 'Định luật Ohm: 11–13 mA', needSwitch: true, minMa: 11, maxMa: 13, goalChips: ['11–13 mA']},
  {id: 'e9-2', grade: 9, level: 2, title: 'Đạt công suất ≥100 mW', needSwitch: true, minMw: 100, needFan: true, maxMa: 28, goalChips: ['≥100 mW', '🌀']},
  {id: 'e9-3', grade: 9, level: 3, title: 'Công suất tối đa an toàn', needSwitch: true, minMw: 220, maxMa: 28, goalChips: ['≥220 mW', 'SAFE']},
  // Grade 10
  {id: 'e10-1', grade: 10, level: 1, title: 'Mạch tải thấp 5V – 100Ω', needSwitch: true, needVoltage: 5, needResistance: 100, needFan: true, goalChips: ['5V', '100Ω', '🌀']},
  {id: 'e10-2', grade: 10, level: 2, title: 'Tính dòng thuần 9V – 220Ω', needSwitch: true, needVoltage: 9, needResistance: 220, needFan: false, goalChips: ['9V', '220Ω', '🌀✕']},
  {id: 'e10-3', grade: 10, level: 3, title: 'Tiết kiệm điện LED xanh', needSwitch: true, needVoltage: 12, needResistance: 1000, needFan: false, needLedColor: '#22C55E', goalChips: ['12V', '1000Ω', '🟢']},
  // Grade 11
  {id: 'e11-1', grade: 11, level: 1, title: 'Cân chỉnh chuẩn 8.5–9.5 mA', needSwitch: true, minMa: 8.5, maxMa: 9.5, goalChips: ['8.5–9.5 mA']},
  {id: 'e11-2', grade: 11, level: 2, title: 'LED vàng công suất cao', needSwitch: true, minMa: 20, maxMa: 28, needLedColor: '#FACC15', goalChips: ['20–28 mA', '🟡']},
  {id: 'e11-3', grade: 11, level: 3, title: 'Tải song song 12V – 220Ω', needSwitch: true, needVoltage: 12, needResistance: 220, needFan: true, goalChips: ['12V', '220Ω', '🌀']},
  // Grade 12
  {id: 'e12-1', grade: 12, level: 1, title: 'Đỉnh công suất ≥280 mW', needSwitch: true, minMw: 280, maxMa: 28, needFan: true, goalChips: ['≥280 mW', '🌀', 'SAFE']},
  {id: 'e12-2', grade: 12, level: 2, title: 'Dòng điện siêu nhỏ 2.5–3.5 mA', needSwitch: true, minMa: 2.5, maxMa: 3.5, goalChips: ['2.5–3.5 mA']},
  {id: 'e12-3', grade: 12, level: 3, title: 'Kiểm thử cháy cầu chì 12V', needSwitch: true, needVoltage: 12, needResistance: 220, needFan: false, requireOverload: true, goalChips: ['12V', '220Ω', '⚡']},
];

export function loadDoneLevels(subject: LabSubjectId): string[] {
  try {
    const raw = localStorage.getItem(`mochichill_lab_3d_levels_${subject}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveDoneLevels(subject: LabSubjectId, ids: string[]): void {
  try {
    localStorage.setItem(`mochichill_lab_3d_levels_${subject}`, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}
