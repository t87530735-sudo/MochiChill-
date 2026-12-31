export type ElementCategory =
  | 'alkali'
  | 'alkaline'
  | 'transition'
  | 'post-transition'
  | 'metalloid'
  | 'nonmetal'
  | 'halogen'
  | 'noble'
  | 'lanthanide'
  | 'actinide';

export interface ChemicalElement {
  z: number;
  symbol: string;
  name: string;
  mass: number;
  group: number; // 1..18 (f-block mapped to visual col 3..17)
  period: number; // 1..7 (visual row 8 for lanthanides, 9 for actinides)
  row: number; // 1..9 for standard grid placement
  col: number; // 1..18
  category: ElementCategory;
}

export const CATEGORY_META: Record<ElementCategory, {label: string; bg: string; border: string; text: string}> = {
  alkali: {label: 'Kim loại kiềm', bg: '#7f1d1d', border: '#ef4444', text: '#fecaca'},
  alkaline: {label: 'Kiềm thổ', bg: '#78350f', border: '#f59e0b', text: '#fde68a'},
  transition: {label: 'Kim loại chuyển tiếp', bg: '#1e3a8a', border: '#3b82f6', text: '#bfdbfe'},
  'post-transition': {label: 'Kim loại yếu', bg: '#164e63', border: '#06b6d4', text: '#a5f3fc'},
  metalloid: {label: 'Á kim', bg: '#134e4a', border: '#14b8a6', text: '#99f6e4'},
  nonmetal: {label: 'Phi kim', bg: '#14532d', border: '#22c55e', text: '#bbf7d0'},
  halogen: {label: 'Halogen', bg: '#4c1d95', border: '#a855f7', text: '#e9d5ff'},
  noble: {label: 'Khí hiếm', bg: '#831843', border: '#ec4899', text: '#fbcfe8'},
  lanthanide: {label: 'Họ Lantan', bg: '#3f3f46', border: '#a1a1aa', text: '#e4e4e7'},
  actinide: {label: 'Họ Actini', bg: '#581c87', border: '#c084fc', text: '#f3e8ff'},
};

// Tuple: [z, symbol, name, mass, group, period, row, col, category]
const RAW: Array<[number, string, string, number, number, number, number, number, ElementCategory]> = [
  // Period 1
  [1, 'H', 'Hydro', 1.008, 1, 1, 1, 1, 'nonmetal'],
  [2, 'He', 'Heli', 4.003, 18, 1, 1, 18, 'noble'],
  // Period 2
  [3, 'Li', 'Liti', 6.94, 1, 2, 2, 1, 'alkali'],
  [4, 'Be', 'Beri', 9.012, 2, 2, 2, 2, 'alkaline'],
  [5, 'B', 'Bo', 10.81, 13, 2, 2, 13, 'metalloid'],
  [6, 'C', 'Cacbon', 12.011, 14, 2, 2, 14, 'nonmetal'],
  [7, 'N', 'Nitơ', 14.007, 15, 2, 2, 15, 'nonmetal'],
  [8, 'O', 'Oxy', 15.999, 16, 2, 2, 16, 'nonmetal'],
  [9, 'F', 'Flo', 18.998, 17, 2, 2, 17, 'halogen'],
  [10, 'Ne', 'Neon', 20.18, 18, 2, 2, 18, 'noble'],
  // Period 3
  [11, 'Na', 'Natri', 22.99, 1, 3, 3, 1, 'alkali'],
  [12, 'Mg', 'Magie', 24.305, 2, 3, 3, 2, 'alkaline'],
  [13, 'Al', 'Nhôm', 26.982, 13, 3, 3, 13, 'post-transition'],
  [14, 'Si', 'Silic', 28.085, 14, 3, 3, 14, 'metalloid'],
  [15, 'P', 'Photpho', 30.974, 15, 3, 3, 15, 'nonmetal'],
  [16, 'S', 'Lưu huỳnh', 32.06, 16, 3, 3, 16, 'nonmetal'],
  [17, 'Cl', 'Clo', 35.45, 17, 3, 3, 17, 'halogen'],
  [18, 'Ar', 'Argon', 39.948, 18, 3, 3, 18, 'noble'],
  // Period 4
  [19, 'K', 'Kali', 39.098, 1, 4, 4, 1, 'alkali'],
  [20, 'Ca', 'Canxi', 40.078, 2, 4, 4, 2, 'alkaline'],
  [21, 'Sc', 'Scandi', 44.956, 3, 4, 4, 3, 'transition'],
  [22, 'Ti', 'Titan', 47.867, 4, 4, 4, 4, 'transition'],
  [23, 'V', 'Vanadi', 50.942, 5, 4, 4, 5, 'transition'],
  [24, 'Cr', 'Crom', 51.996, 6, 4, 4, 6, 'transition'],
  [25, 'Mn', 'Mangan', 54.938, 7, 4, 4, 7, 'transition'],
  [26, 'Fe', 'Sắt', 55.845, 8, 4, 4, 8, 'transition'],
  [27, 'Co', 'Coban', 58.933, 9, 4, 4, 9, 'transition'],
  [28, 'Ni', 'Niken', 58.693, 10, 4, 4, 10, 'transition'],
  [29, 'Cu', 'Đồng', 63.546, 11, 4, 4, 11, 'transition'],
  [30, 'Zn', 'Kẽm', 65.38, 12, 4, 4, 12, 'transition'],
  [31, 'Ga', 'Gali', 69.723, 13, 4, 4, 13, 'post-transition'],
  [32, 'Ge', 'Gecmani', 72.63, 14, 4, 4, 14, 'metalloid'],
  [33, 'As', 'Asen', 74.922, 15, 4, 4, 15, 'metalloid'],
  [34, 'Se', 'Selen', 78.971, 16, 4, 4, 16, 'nonmetal'],
  [35, 'Br', 'Brom', 79.904, 17, 4, 4, 17, 'halogen'],
  [36, 'Kr', 'Krypton', 83.798, 18, 4, 4, 18, 'noble'],
  // Period 5
  [37, 'Rb', 'Rubidi', 85.468, 1, 5, 5, 1, 'alkali'],
  [38, 'Sr', 'Stronti', 87.62, 2, 5, 5, 2, 'alkaline'],
  [39, 'Y', 'Ytri', 88.906, 3, 5, 5, 3, 'transition'],
  [40, 'Zr', 'Zirconi', 91.224, 4, 5, 5, 4, 'transition'],
  [41, 'Nb', 'Niobi', 92.906, 5, 5, 5, 5, 'transition'],
  [42, 'Mo', 'Molipden', 95.95, 6, 5, 5, 6, 'transition'],
  [43, 'Tc', 'Tecneti', 98, 7, 5, 5, 7, 'transition'],
  [44, 'Ru', 'Ruteni', 101.07, 8, 5, 5, 8, 'transition'],
  [45, 'Rh', 'Rodi', 102.91, 9, 5, 5, 9, 'transition'],
  [46, 'Pd', 'Paladi', 106.42, 10, 5, 5, 10, 'transition'],
  [47, 'Ag', 'Bạc', 107.87, 11, 5, 5, 11, 'transition'],
  [48, 'Cd', 'Cadimi', 112.41, 12, 5, 5, 12, 'transition'],
  [49, 'In', 'Indi', 114.82, 13, 5, 5, 13, 'post-transition'],
  [50, 'Sn', 'Thiếc', 118.71, 14, 5, 5, 14, 'post-transition'],
  [51, 'Sb', 'Antimon', 121.76, 15, 5, 5, 15, 'metalloid'],
  [52, 'Te', 'Telu', 127.6, 16, 5, 5, 16, 'metalloid'],
  [53, 'I', 'Iot', 126.9, 17, 5, 5, 17, 'halogen'],
  [54, 'Xe', 'Xenon', 131.29, 18, 5, 5, 18, 'noble'],
  // Period 6
  [55, 'Cs', 'Xesi', 132.91, 1, 6, 6, 1, 'alkali'],
  [56, 'Ba', 'Bari', 137.33, 2, 6, 6, 2, 'alkaline'],
  [72, 'Hf', 'Hafni', 178.49, 4, 6, 6, 4, 'transition'],
  [73, 'Ta', 'Tantan', 180.95, 5, 6, 6, 5, 'transition'],
  [74, 'W', 'Vonfram', 183.84, 6, 6, 6, 6, 'transition'],
  [75, 'Re', 'Reni', 186.21, 7, 6, 6, 7, 'transition'],
  [76, 'Os', 'Osimi', 190.23, 8, 6, 6, 8, 'transition'],
  [77, 'Ir', 'Iridi', 192.22, 9, 6, 6, 9, 'transition'],
  [78, 'Pt', 'Platin', 195.08, 10, 6, 6, 10, 'transition'],
  [79, 'Au', 'Vàng', 196.97, 11, 6, 6, 11, 'transition'],
  [80, 'Hg', 'Thủy ngân', 200.59, 12, 6, 6, 12, 'transition'],
  [81, 'Tl', 'Tali', 204.38, 13, 6, 6, 13, 'post-transition'],
  [82, 'Pb', 'Chì', 207.2, 14, 6, 6, 14, 'post-transition'],
  [83, 'Bi', 'Bitmut', 208.98, 15, 6, 6, 15, 'post-transition'],
  [84, 'Po', 'Poloni', 209, 16, 6, 6, 16, 'metalloid'],
  [85, 'At', 'Atatin', 210, 17, 6, 6, 17, 'halogen'],
  [86, 'Rn', 'Radon', 222, 18, 6, 6, 18, 'noble'],
  // Period 7
  [87, 'Fr', 'Franxi', 223, 1, 7, 7, 1, 'alkali'],
  [88, 'Ra', 'Radi', 226, 2, 7, 7, 2, 'alkaline'],
  [104, 'Rf', 'Rutherfordi', 267, 4, 7, 7, 4, 'transition'],
  [105, 'Db', 'Dubni', 268, 5, 7, 7, 5, 'transition'],
  [106, 'Sg', 'Seaborgi', 269, 6, 7, 7, 6, 'transition'],
  [107, 'Bh', 'Bohri', 270, 7, 7, 7, 7, 'transition'],
  [108, 'Hs', 'Hassi', 277, 8, 7, 7, 8, 'transition'],
  [109, 'Mt', 'Meitneri', 278, 9, 7, 7, 9, 'transition'],
  [110, 'Ds', 'Darmstadti', 281, 10, 7, 7, 10, 'transition'],
  [111, 'Rg', 'Roentgeni', 282, 11, 7, 7, 11, 'transition'],
  [112, 'Cn', 'Copernixi', 285, 12, 7, 7, 12, 'transition'],
  [113, 'Nh', 'Nihoni', 286, 13, 7, 7, 13, 'post-transition'],
  [114, 'Fl', 'Flerovi', 289, 14, 7, 7, 14, 'post-transition'],
  [115, 'Mc', 'Moscovi', 290, 15, 7, 7, 15, 'post-transition'],
  [116, 'Lv', 'Livermori', 293, 16, 7, 7, 16, 'post-transition'],
  [117, 'Ts', 'Tennessi', 294, 17, 7, 7, 17, 'halogen'],
  [118, 'Og', 'Oganesson', 294, 18, 7, 7, 18, 'noble'],
  // Lanthanides (row 8, col 4..18)
  [57, 'La', 'Lantan', 138.91, 3, 6, 8, 4, 'lanthanide'],
  [58, 'Ce', 'Xeri', 140.12, 3, 6, 8, 5, 'lanthanide'],
  [59, 'Pr', 'Praseodymi', 140.91, 3, 6, 8, 6, 'lanthanide'],
  [60, 'Nd', 'Neodymi', 144.24, 3, 6, 8, 7, 'lanthanide'],
  [61, 'Pm', 'Prometi', 145, 3, 6, 8, 8, 'lanthanide'],
  [62, 'Sm', 'Samari', 150.36, 3, 6, 8, 9, 'lanthanide'],
  [63, 'Eu', 'Europi', 151.96, 3, 6, 8, 10, 'lanthanide'],
  [64, 'Gd', 'Gadolini', 157.25, 3, 6, 8, 11, 'lanthanide'],
  [65, 'Tb', 'Terbi', 158.93, 3, 6, 8, 12, 'lanthanide'],
  [66, 'Dy', 'Dysprosi', 162.5, 3, 6, 8, 13, 'lanthanide'],
  [67, 'Ho', 'Honmi', 164.93, 3, 6, 8, 14, 'lanthanide'],
  [68, 'Er', 'Erbi', 167.26, 3, 6, 8, 15, 'lanthanide'],
  [69, 'Tm', 'Tuli', 168.93, 3, 6, 8, 16, 'lanthanide'],
  [70, 'Yb', 'Yterbi', 173.05, 3, 6, 8, 17, 'lanthanide'],
  [71, 'Lu', 'Luteti', 174.97, 3, 6, 8, 18, 'lanthanide'],
  // Actinides (row 9, col 4..18)
  [89, 'Ac', 'Actini', 227, 3, 7, 9, 4, 'actinide'],
  [90, 'Th', 'Thori', 232.04, 3, 7, 9, 5, 'actinide'],
  [91, 'Pa', 'Protactini', 231.04, 3, 7, 9, 6, 'actinide'],
  [92, 'U', 'Urani', 238.03, 3, 7, 9, 7, 'actinide'],
  [93, 'Np', 'Neptuni', 237, 3, 7, 9, 8, 'actinide'],
  [94, 'Pu', 'Plutoni', 244, 3, 7, 9, 9, 'actinide'],
  [95, 'Am', 'Amerixi', 243, 3, 7, 9, 10, 'actinide'],
  [96, 'Cm', 'Curi', 247, 3, 7, 9, 11, 'actinide'],
  [97, 'Bk', 'Berkeli', 247, 3, 7, 9, 12, 'actinide'],
  [98, 'Cf', 'Californi', 251, 3, 7, 9, 13, 'actinide'],
  [99, 'Es', 'Ensteini', 252, 3, 7, 9, 14, 'actinide'],
  [100, 'Fm', 'Fecmi', 257, 3, 7, 9, 15, 'actinide'],
  [101, 'Md', 'Mendelevi', 258, 3, 7, 9, 16, 'actinide'],
  [102, 'No', 'Nobeli', 259, 3, 7, 9, 17, 'actinide'],
  [103, 'Lr', 'Lawrenci', 266, 3, 7, 9, 18, 'actinide'],
];

export const PERIODIC_ELEMENTS: ChemicalElement[] = RAW.map(
  ([z, symbol, name, mass, group, period, row, col, category]) => ({
    z,
    symbol,
    name,
    mass,
    group,
    period,
    row,
    col,
    category,
  }),
);

export const PERIODIC_QUIZ_TARGETS: Array<{z: number; clue: string}> = [
  {z: 1, clue: 'Tìm nguyên tố nhẹ nhất vũ trụ (Z = 1, nhóm IA)'},
  {z: 8, clue: 'Tìm phi kim chiếm ~21% khí quyển duy trì sự sống (Oxy)'},
  {z: 11, clue: 'Tìm kim loại kiềm phản ứng mãnh liệt với nước ở chu kỳ 3 (Natri)'},
  {z: 10, clue: 'Tìm khí hiếm phát sáng đỏ cam dùng trong bảng hiệu (Neon)'},
  {z: 26, clue: 'Tìm kim loại chuyển tiếp tạo nhân hemoglobin trong máu (Sắt)'},
];
