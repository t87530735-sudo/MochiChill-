export type TimeOfDay = 'morning' | 'noon' | 'sunset';
export type WeatherMode = 'clear' | 'rain';
export type ZooZoneId =
  | 'gate'
  | 'temple'
  | 'botanical'
  | 'wild-cats'
  | 'wild-giants'
  | 'wild-monkey'
  | 'wild-reptile'
  | 'kids';

export interface ZooFoodItem {
  id: string;
  name: string;
  emoji: string;
  cost: number;
  kind: 'feed' | 'drink' | 'fan' | 'snack' | 'souvenir';
  effectLabel: string;
  monkeyBait?: boolean;
}

export interface ZooSpeciesSpec {
  id: string;
  name: string;
  scientific: string;
  emoji: string;
  zoneId: ZooZoneId;
  activeTime: TimeOfDay | 'all';
  napTime?: TimeOfDay;
  activeLabel: string;
  rarity: 'Phổ thông' | 'Hiếm' | 'Quý hiếm' | 'Huyền thoại';
  temperament: 'friendly' | 'neutral' | 'fierce';
  foodId: string;
  color: string;
  biome: string;
  fact: string;
  offsetX?: number;
  offsetZ?: number;
}

export interface ZooZoneSpec {
  id: ZooZoneId;
  name: string;
  subtitle: string;
  emoji: string;
  x: number;
  z: number;
  radius: number;
  groundColor: string;
  accentColor: string;
  borderColor: string;
  shaded: boolean;
  isWater?: boolean;
  isMonkeyDanger?: boolean;
  description: string;
  audioLog: string;
}

export type ZooNpcRole = 'guard' | 'guide' | 'students' | 'photographer' | 'vendor' | 'monkey-raider';

export interface ZooNpcSpec {
  id: string;
  name: string;
  role: ZooNpcRole;
  emoji: string;
  zoneId: ZooZoneId;
  x: number;
  z: number;
  color: string;
  dialogue: string;
  hint: string;
}

export interface ZooUtilityPoint {
  id: string;
  kind: 'wc' | 'shelter' | 'water_pt';
  label: string;
  x: number;
  z: number;
}

export interface ZooPhotoQuest {
  id: string;
  title: string;
  targetSpeciesId: string;
  reward: number;
  hint: string;
}

export interface MuseumQuiz {
  id: string;
  question: string;
  options: string[];
  answerIdx: number;
  reward: number;
}

// Massive open-world park dimensions (440m × 440m — walking across & exploring loops takes 3+ minutes per cluster!)
export const ZOO_WORLD_HALF = 195;

export const ZOO_FOOD_ITEMS: ZooFoodItem[] = [
  // Cooling drinks & Stamina buffs
  {id: 'sugarcane_juice', name: 'Nước mía', emoji: '🥤', cost: 8, kind: 'drink', effectLabel: '+45 Thể lực · -14°C'},
  {id: 'kumquat_tea', name: 'Trà tắc', emoji: '🍹', cost: 9, kind: 'drink', effectLabel: '+40 Thể lực · -16°C'},
  {id: 'water', name: 'Nước suối lạnh', emoji: '💧', cost: 6, kind: 'drink', effectLabel: '+35 Thể lực · -10°C'},
  {id: 'ice_cream', name: 'Kem mát', emoji: '🍦', cost: 11, kind: 'drink', effectLabel: '+30 Thể lực · -18°C'},
  {id: 'fan', name: 'Quạt nan tre', emoji: '🪭', cost: 10, kind: 'fan', effectLabel: '-15°C · +20 Thể lực'},
  // Light snacks (use at rest areas!)
  {id: 'banh_mi', name: 'Bánh mì Sài Gòn', emoji: '🥖', cost: 12, kind: 'snack', effectLabel: '+38 Thể lực (ngon bổ)', monkeyBait: true},
  {id: 'corn', name: 'Bắp luộc', emoji: '🌽', cost: 8, kind: 'snack', effectLabel: '+26 Thể lực', monkeyBait: true},
  {id: 'fruit_cup', name: 'Trái cây cắt sẵn', emoji: '🍉', cost: 10, kind: 'snack', effectLabel: '+32 Thể lực · -6°C', monkeyBait: true},
  // Controlled animal feeds (official zoo counter only!)
  {id: 'carrot', name: 'Cà rốt sạch', emoji: '🥕', cost: 8, kind: 'feed', effectLabel: 'Hợp Capybara, Hươu, Thỏ'},
  {id: 'hay', name: 'Cỏ khô thơm', emoji: '🌾', cost: 7, kind: 'feed', effectLabel: 'Hợp Hươu sao, Cừu, Pony'},
  {id: 'sugarcane', name: 'Mía tươi nguyên cây', emoji: '🎋', cost: 12, kind: 'feed', effectLabel: 'Hợp Voi, Hà Mã'},
  {id: 'banana', name: 'Chuối chín', emoji: '🍌', cost: 8, kind: 'feed', effectLabel: 'Khỉ/Vượn thích — Dễ bị giật!', monkeyBait: true},
  {id: 'meat', name: 'Thịt chuẩn kiểm định', emoji: '🥩', cost: 18, kind: 'feed', effectLabel: 'Hợp Hổ, Sư tử, Báo'},
  {id: 'fish', name: 'Cá tươi chuẩn sạch', emoji: '🐟', cost: 14, kind: 'feed', effectLabel: 'Hợp Cá sấu, Bồ nông, Hồng hạc'},
  // Souvenir / gate shop (post-run coin rewards)
  {id: 'capy_keychain', name: 'Móc khóa Capybara', emoji: '🧸', cost: 25, kind: 'souvenir', effectLabel: 'Kỷ niệm · +10% điểm ảnh'},
  {id: 'postcard_pack', name: 'Bộ bưu thiếp cổ', emoji: '📮', cost: 20, kind: 'souvenir', effectLabel: 'Gửi bạn bè Co-op'},
];

export const SAIGON_ZOO_ZONES: ZooZoneSpec[] = [
  {
    id: 'gate',
    name: 'Cổng Nguyễn Bỉnh Khiêm',
    subtitle: 'Cổng cổ Pháp · Quầy vé · Lối nối Bảo tàng',
    emoji: '🏛️',
    x: 0,
    z: 118,
    radius: 30,
    groundColor: '#a89f8c',
    accentColor: '#B45309',
    borderColor: '#92400E',
    shaded: false,
    description: 'Kiến trúc cổ Pháp đặc trưng từ 1864, quầy vé, hàng lưu niệm, quầy nước mía và lối nối sang Bảo tàng Lịch sử TP.HCM.',
    audioLog: 'Chào mừng bạn đến Cổng Nguyễn Bỉnh Khiêm của Thảo Cầm Viên Sài Gòn — công viên động thực vật hơn 160 năm tuổi giữa lòng thành phố.',
  },
  {
    id: 'temple',
    name: 'Đền Thờ Vua Hùng',
    subtitle: 'Không gian tâm linh · Khói hương · Bóng cổ thụ',
    emoji: '⛩️',
    x: -96,
    z: 62,
    radius: 32,
    groundColor: '#8c8375',
    accentColor: '#DC2626',
    borderColor: '#991B1B',
    shaded: true,
    description: 'Mái ngói cổ kính dưới cụm đại thụ dầu, sao, tung trăm tuổi — hạ nhiệt nhanh, khói hương nghi ngút và có lối tắt sang Thung Lũng Mèo Lớn.',
    audioLog: 'Đền Thờ Vua Hùng mang nét kiến trúc Á Đông trang nghiêm. Dừng chân tại đây để nghe tiếng chuông gió và hạ nhiệt độ cơ thể.',
  },
  {
    id: 'botanical',
    name: 'Thảo Cầm Cổ Thụ',
    subtitle: 'Cụm Dầu · Sao · Tung · Vườn lan – xương rồng · Hồ sen',
    emoji: '🪷',
    x: 0,
    z: 12,
    radius: 36,
    groundColor: '#3f5a32',
    accentColor: '#EC4899',
    borderColor: '#15803D',
    shaded: true,
    isWater: true,
    description: 'Trung tâm xanh ngát rộng lớn với cụm đại thụ dầu, sao, tung hàng trăm tuổi, vườn lan – xương rồng và hồ sen/súng phản chiếu mây trời.',
    audioLog: 'Đây là lá phổi xanh của Thảo Cầm Viên với hàng nghìn cây cổ thụ quý hiếm. Mặt hồ sen đẹp nhất vào sáng sớm khi tia nắng xuyên tán lá.',
  },
  {
    id: 'wild-cats',
    name: 'Thung Lũng Mèo Lớn',
    subtitle: 'Hổ Bengal trắng/cam · Sư tử · Báo hoa mai · Báo đen',
    emoji: '🐯',
    x: -108,
    z: -68,
    radius: 34,
    groundColor: '#8a6c40',
    accentColor: '#EA580C',
    borderColor: '#7C2D12',
    shaded: false,
    description: 'Địa hình ghềnh đá và cỏ cao rộng lớn của thú ăn thịt hung dữ. Lưu ý: Mèo lớn có chu kỳ ngủ trưa rõ rệt từ 11h–14h!',
    audioLog: 'Thung Lũng Mèo Lớn quy tụ hổ Bengal vàng, hổ trắng quý hiếm, sư tử và báo hoa mai. Hãy canh sáng sớm hoặc chiều tà để chụp ảnh chúng đi tuần!',
  },
  {
    id: 'wild-giants',
    name: 'Vùng Đất Khổng Lồ',
    subtitle: 'Voi châu Á · Hươu cao cổ · Hà mã · Hươu sao',
    emoji: '🐘',
    x: 0,
    z: -112,
    radius: 38,
    groundColor: '#5c7238',
    accentColor: '#65A30D',
    borderColor: '#4D7C0F',
    shaded: false,
    description: 'Thảo nguyên rộng mở nơi voi châu Á đầm bùn, hươu cao cổ vươn tán cây, hà mã ngâm nước và đàn hươu sao hiền lành dạo chơi.',
    audioLog: 'Khu vực động vật ăn cỏ lớn nhất công viên. Nhớ mang mía tươi hoặc cà rốt mua tại quầy để tăng độ thân thiện mà không vi phạm nội quy.',
  },
  {
    id: 'wild-monkey',
    name: 'Đảo Khỉ & Linh Trưởng',
    subtitle: 'Khỉ · Vượn · Đười ươi · Cảnh giác giật đồ!',
    emoji: '🐒',
    x: 108,
    z: -68,
    radius: 32,
    groundColor: '#3a6978',
    accentColor: '#F59E0B',
    borderColor: '#0284C7',
    shaded: true,
    isWater: true,
    isMonkeyDanger: true,
    description: 'Ốc đảo dây leo dày đặc nơi khỉ đuôi dài, vượn má vàng và đười ươi Borneo sinh sống. Giữ khoảng cách và cất kỹ bánh mì/chuối!',
    audioLog: 'Cảnh báo: Khu vực linh trưởng có độ linh hoạt cao. Khỉ có thể lao xuống giật đồ ăn hoặc phụ kiện nếu bạn cầm quá lộ liễu!',
  },
  {
    id: 'wild-reptile',
    name: 'Đầm Bò Sát & Thủy Cầm',
    subtitle: 'Cá sấu · Rùa cạn · Hồng hạc · Bồ nông · Giang sen',
    emoji: '🐊',
    x: 112,
    z: 20,
    radius: 34,
    groundColor: '#285249',
    accentColor: '#2DD4BF',
    borderColor: '#115E59',
    shaded: true,
    isWater: true,
    description: 'Đầm lầy tĩnh lặng nơi cá sấu hoa cà nằm phục kích bên bờ bùn, rùa cạn phơi nắng, còn hồng hạc, bồ nông và giang sen soi bóng mặt nước.',
    audioLog: 'Góc chụp ảnh tuyệt nhất cho ống kính tele! Cá sấu nằm bất động gần bờ lúc trưa nắng, còn hồng hạc và giang sen rực rỡ nhất buổi sáng.',
  },
  {
    id: 'kids',
    name: 'Khu Vườn Trẻ Em & Capybara',
    subtitle: 'Capybara · Hươu sao · Thỏ · Cừu · Pony · Ga xe lửa',
    emoji: '🚂',
    x: 92,
    z: 96,
    radius: 30,
    groundColor: '#8d7c56',
    accentColor: '#F43F5E',
    borderColor: '#E11D48',
    shaded: true,
    description: 'Petting zoo thân thiện có Capybara siêu chill, hươu sao nhỏ, thỏ trắng, cừu bông, ngựa lùn Pony và ga tàu hơi nước chạy vòng quanh công viên.',
    audioLog: 'Khu vực thân thiện nhất cho gia đình và người mới chụp ảnh! Hãy ghé thăm hồ nhỏ của Capybara và cho thú ăn đúng khẩu phần cà rốt, cỏ khô.',
  },
];

export const ZOO_UTILITY_POINTS: ZooUtilityPoint[] = [
  {id: 'wc-1', kind: 'wc', label: 'WC Cổng Chính', x: -16, z: 102},
  {id: 'wc-2', kind: 'wc', label: 'WC Thảo Nguyên', x: -34, z: -86},
  {id: 'wc-3', kind: 'wc', label: 'WC Đầm Bò Sát', x: 96, z: 46},
  {id: 'sh-1', kind: 'shelter', label: 'Mái Che Đền Hùng', x: -72, z: 54},
  {id: 'sh-2', kind: 'shelter', label: 'Nhà Chòi Hồ Sen', x: 24, z: 22},
  {id: 'sh-3', kind: 'shelter', label: 'Mái Che Mèo Lớn', x: -78, z: -50},
  {id: 'sh-4', kind: 'shelter', label: 'Lều Mưa Đảo Khỉ', x: 76, z: -48},
  {id: 'wt-1', kind: 'water_pt', label: 'Trạm Nước Cổng', x: 18, z: 108},
  {id: 'wt-2', kind: 'water_pt', label: 'Trạm Nước Giữa Rừng', x: -24, z: -12},
  {id: 'wt-3', kind: 'water_pt', label: 'Trạm Nước Trẻ Em', x: 74, z: 84},
];

export const ZOO_NPCS: ZooNpcSpec[] = [
  {
    id: 'npc-guard',
    name: 'Bác Bảo Vệ Ba',
    role: 'guard',
    emoji: '👮',
    zoneId: 'gate',
    x: 12,
    z: 96,
    color: '#1e3a8a',
    dialogue: 'Cháu đi cẩn thận nhé! Hổ và sư tử hay ngủ trưa 11h–14h. Khi trời mưa đường đá trơn lắm đấy.',
    hint: 'Mở khóa lối tắt bí mật Đền Hùng ↔ Thung Lũng Mèo Lớn!',
  },
  {
    id: 'npc-guide',
    name: 'HDV Minh Anh',
    role: 'guide',
    emoji: '🧑‍🏫',
    zoneId: 'temple',
    x: -82,
    z: 74,
    color: '#0f766e',
    dialogue: 'Giờ cho ăn vàng: Voi lúc sáng sớm, Hà Mã giữa trưa, Báo Hoa Mai lúc chiều tà. Chụp đúng khung giờ điểm cao hơn!',
    hint: 'Đã đánh dấu điểm nghỉ mát dưới bóng đại thụ dầu.',
  },
  {
    id: 'npc-students',
    name: 'Đoàn Học Sinh Dã Ngoại',
    role: 'students',
    emoji: '🎒',
    zoneId: 'wild-giants',
    x: -18,
    z: -94,
    color: '#f59e0b',
    dialogue: 'Ồn ào rộn ràng: “Voi ơi vẫy vòi đi!! Hươu cao cổ cao quá thầy ơi!”',
    hint: 'Tạo noise aura vui nhộn — đôi khi tụ tập chắn nhẹ lối đi!',
  },
  {
    id: 'npc-photo',
    name: 'Nhiếp Ảnh Gia Tele Hùng',
    role: 'photographer',
    emoji: '📸',
    zoneId: 'wild-reptile',
    x: 92,
    z: 8,
    color: '#334155',
    dialogue: 'Bí kíp RAW: Đứng thấp góc, kéo tele 2.5× hướng mặt hồ sen buổi sáng hoặc canh Cá sấu hé mắt giữa trưa!',
    hint: 'Tặng mẹo góc máy & mở Quest chụp ảnh quý hiếm.',
  },
  {
    id: 'npc-vendor',
    name: 'Cô Ba Quầy Nước Mía',
    role: 'vendor',
    emoji: '🥤',
    zoneId: 'botanical',
    x: 18,
    z: 30,
    color: '#b91c1c',
    dialogue: 'Nước mía tắc lạnh đây con ơi! Mua đúng cà rốt, mía, thịt chuẩn của sở thú nhé, đừng tự cho thú ăn bánh mì!',
    hint: 'Bán nước giải nhiệt, snack & thức ăn thú hợp lệ.',
  },
  {
    id: 'npc-monkey',
    name: 'Khỉ Đầu Đàn Láu Lỉnh',
    role: 'monkey-raider',
    emoji: '🙈',
    zoneId: 'wild-monkey',
    x: 98,
    z: -56,
    color: '#92400e',
    dialogue: 'Khéc khéc! Nó đang nhắm vào túi chuối và bánh mì trên tay bạn!',
    hint: 'NPC rủi ro — Giữ khoảng cách nếu đang cầm đồ ăn!',
  },
];

export const ZOO_SPECIES: ZooSpeciesSpec[] = [
  // === Big Cats & Fierce Predators (with midday nap cycle!) ===
  {id: 'bengal_tiger', name: 'Hổ Bengal Cam', scientific: 'Panthera tigris tigris', emoji: '🐯', zoneId: 'wild-cats', activeTime: 'morning', napTime: 'noon', activeLabel: 'Sáng / Ngủ trưa', rarity: 'Quý hiếm', temperament: 'fierce', foodId: 'meat', color: '#c85e1e', biome: 'Ghềnh đá & Cỏ cao', fact: 'Hổ săn mồi mạnh nhất lúc sương sớm; trưa nắng thường nằm lim dim dưới tán cây.', offsetX: -12, offsetZ: -6},
  {id: 'white_tiger', name: 'Hổ Bengal Trắng', scientific: 'Panthera tigris (Leucistic)', emoji: '🤍', zoneId: 'wild-cats', activeTime: 'sunset', napTime: 'noon', activeLabel: 'Chiều tà / Ngủ trưa', rarity: 'Huyền thoại', temperament: 'fierce', foodId: 'meat', color: '#d8d4c8', biome: 'Hốc đá cổ thụ', fact: 'Đột biến gen hiếm có với bộ lông kem trắng vằn sẫm và đôi mắt xanh lạnh.', offsetX: 12, offsetZ: -8},
  {id: 'lion', name: 'Sư Tử Châu Phi', scientific: 'Panthera leo', emoji: '🦁', zoneId: 'wild-cats', activeTime: 'morning', napTime: 'noon', activeLabel: 'Sáng sớm / Ngủ trưa', rarity: 'Hiếm', temperament: 'fierce', foodId: 'meat', color: '#b5843f', biome: 'Gò đất thảo nguyên', fact: 'Con đực sở hữu bờm lông dày đặc trưng; thường ngủ tới 18 giờ mỗi ngày.', offsetX: -6, offsetZ: 12},
  {id: 'leopard', name: 'Báo Hoa Mai', scientific: 'Panthera pardus', emoji: '🐆', zoneId: 'wild-cats', activeTime: 'sunset', napTime: 'noon', activeLabel: 'Chiều tà / Ngủ trưa', rarity: 'Quý hiếm', temperament: 'fierce', foodId: 'meat', color: '#c49d46', biome: 'Cành cây cao', fact: 'Thích leo nghỉ trên chạc cây cao khi hoàng hôn nhuộm vàng cả khu rừng.', offsetX: 13, offsetZ: 8},
  {id: 'black_panther', name: 'Báo Đen (Báo Gấm)', scientific: 'Panthera pardus melanica', emoji: '🐈‍⬛', zoneId: 'wild-cats', activeTime: 'sunset', napTime: 'noon', activeLabel: 'Hoàng hôn', rarity: 'Huyền thoại', temperament: 'fierce', foodId: 'meat', color: '#1e1d20', biome: 'Bụi rậm tối', fact: 'Khi ánh nắng chiếu xiên, hoa văn đốm hồng mờ hiện rõ trên lớp lông đen bóng.', offsetX: 0, offsetZ: -16},

  // === Herbivores & Gentle Giants ===
  {id: 'elephant', name: 'Voi Châu Á', scientific: 'Elephas maximus', emoji: '🐘', zoneId: 'wild-giants', activeTime: 'morning', activeLabel: 'Sáng sớm', rarity: 'Quý hiếm', temperament: 'neutral', foodId: 'sugarcane', color: '#6b6d6e', biome: 'Thảo nguyên & Hố bùn', fact: 'Thân thiện với mía tươi, thường phủ bùn lên lưng để chống nắng nhiệt đới.', offsetX: -14, offsetZ: -4},
  {id: 'giraffe', name: 'Hươu Cao Cổ', scientific: 'Giraffa camelopardalis', emoji: '🦒', zoneId: 'wild-giants', activeTime: 'all', activeLabel: 'Cả ngày', rarity: 'Hiếm', temperament: 'friendly', foodId: 'carrot', color: '#c89b4b', biome: 'Thảo nguyên thoáng', fact: 'Vươn chiếc cổ dài gặm lá non trên ngọn dầu, sao và keo cổ thụ.', offsetX: 14, offsetZ: -6},
  {id: 'hippo', name: 'Hà Mã', scientific: 'Hippopotamus amphibius', emoji: '🦛', zoneId: 'wild-giants', activeTime: 'noon', activeLabel: 'Trưa nóng', rarity: 'Hiếm', temperament: 'neutral', foodId: 'sugarcane', color: '#5b565e', biome: 'Hồ bùn mát', fact: 'Ngâm mình suốt trưa gắt để giữ độ ẩm da và bảo vệ cơ thể khỏi tia UV.', offsetX: 0, offsetZ: 12},
  {id: 'spotted_deer', name: 'Hươu Sao', scientific: 'Axis axis', emoji: '🦌', zoneId: 'wild-giants', activeTime: 'morning', activeLabel: 'Sáng mát', rarity: 'Hiếm', temperament: 'friendly', foodId: 'hay', color: '#a86f3e', biome: 'Đồng cỏ ven rừng', fact: 'Bộ lông nâu óng điểm đốm trắng rất đẹp, thân thiện khi cho ăn cỏ khô.', offsetX: -10, offsetZ: 14},
  {id: 'sambar_deer', name: 'Nai Rừng', scientific: 'Rusa unicolor', emoji: '🫎', zoneId: 'wild-giants', activeTime: 'sunset', activeLabel: 'Chiều tà', rarity: 'Phổ thông', temperament: 'friendly', foodId: 'hay', color: '#6b4e38', biome: 'Lùm cây râm', fact: 'Loài nai lớn thường bước ra khỏi bóng cây vào cuối buổi chiều.', offsetX: 12, offsetZ: 14},

  // === Primates ===
  {id: 'macaque', name: 'Khỉ Đuôi Dài', scientific: 'Macaca fascicularis', emoji: '🐒', zoneId: 'wild-monkey', activeTime: 'all', activeLabel: 'Cả ngày', rarity: 'Phổ thông', temperament: 'neutral', foodId: 'banana', color: '#7c5c3e', biome: 'Đảo dây leo', fact: 'Nhanh nhẹn và cực kỳ tò mò — nhớ giữ chắc túi đồ ăn của bạn!', offsetX: -8, offsetZ: 6},
  {id: 'gibbon', name: 'Vượn Má Vàng', scientific: 'Nomascus gabriellae', emoji: '🦧', zoneId: 'wild-monkey', activeTime: 'morning', activeLabel: 'Sáng sớm', rarity: 'Quý hiếm', temperament: 'neutral', foodId: 'banana', color: '#2e2b27', biome: 'Tán cây cao', fact: 'Chuyền cành siêu hạng và cất tiếng hót vang vọng cả công viên mỗi bình minh.', offsetX: 10, offsetZ: -6},
  {id: 'orangutan', name: 'Đười Ươi Borneo', scientific: 'Pongo pygmaeus', emoji: '🦍', zoneId: 'wild-monkey', activeTime: 'all', activeLabel: 'Cả ngày', rarity: 'Huyền thoại', temperament: 'neutral', foodId: 'banana', color: '#9c431f', biome: 'Rừng dây leo cổ', fact: 'Thông minh vượt trội, thường dùng lá lớn làm dù che mưa rào.', offsetX: 0, offsetZ: -12},

  // === Reptiles & Waterfowl ===
  {id: 'croc', name: 'Cá Sấu Hoa Cà', scientific: 'Crocodylus porosus', emoji: '🐊', zoneId: 'wild-reptile', activeTime: 'noon', activeLabel: 'Trưa phục kích', rarity: 'Quý hiếm', temperament: 'fierce', foodId: 'fish', color: '#3b4f34', biome: 'Đầm lầy bùn', fact: 'Nằm bất động như khúc gỗ cổ mục bên mép nước chờ con mồi.', offsetX: -12, offsetZ: -4},
  {id: 'tortoise', name: 'Rùa Cạn Núi', scientific: 'Manouria impressa', emoji: '🐢', zoneId: 'wild-reptile', activeTime: 'morning', activeLabel: 'Sáng nắng ấm', rarity: 'Hiếm', temperament: 'friendly', foodId: 'carrot', color: '#5b523d', biome: 'Bãi đá rêu', fact: 'Chiếc mai gồ ghề dày sừng như hóa thạch sống qua hàng chục năm.', offsetX: -4, offsetZ: 12},
  {id: 'flamingo', name: 'Hồng Hạc', scientific: 'Phoenicopterus roseus', emoji: '🦩', zoneId: 'wild-reptile', activeTime: 'morning', activeLabel: 'Sáng sớm', rarity: 'Hiếm', temperament: 'friendly', foodId: 'fish', color: '#df8298', biome: 'Mặt nước nông', fact: 'Đứng một chân cân bằng hoàn hảo soi bóng dưới ánh sáng bình minh.', offsetX: 10, offsetZ: -8},
  {id: 'pelican', name: 'Bồ Nông Chân Xám', scientific: 'Pelecanus philippensis', emoji: '🪿', zoneId: 'wild-reptile', activeTime: 'all', activeLabel: 'Cả ngày', rarity: 'Hiếm', temperament: 'friendly', foodId: 'fish', color: '#c9c6be', biome: 'Đầm nước sâu', fact: 'Chiếc mỏ có túi rộng như lưới đánh cá, rất ấn tượng khi chụp tele.', offsetX: 14, offsetZ: 6},
  {id: 'painted_stork', name: 'Giang Sen', scientific: 'Mycteria leucocephala', emoji: '🦢', zoneId: 'wild-reptile', activeTime: 'sunset', activeLabel: 'Chiều tà', rarity: 'Quý hiếm', temperament: 'friendly', foodId: 'fish', color: '#e0d6cb', biome: 'Cồn lau sậy', fact: 'Đôi cánh điểm hồng cam tuyệt đẹp nổi bật giữa chiều vàng Thảo Cầm Viên.', offsetX: 2, offsetZ: -14},
  {id: 'python', name: 'Trăn Gấm', scientific: 'Malayopython reticulatus', emoji: '🐍', zoneId: 'wild-reptile', activeTime: 'sunset', activeLabel: 'Chiều tối', rarity: 'Quý hiếm', temperament: 'fierce', foodId: 'meat', color: '#78683f', biome: 'Gốc cây ẩm', fact: 'Hoa văn mạng lưới óng ánh ngụy trang hoàn hảo giữa thảm lá khô.', offsetX: -14, offsetZ: 8},

  // === Botanical Flora & Sacred Cover ===
  {id: 'oil_tree', name: 'Đại Thụ Dầu Cổ', scientific: 'Dipterocarpus alatus', emoji: '🌳', zoneId: 'botanical', activeTime: 'all', activeLabel: 'Che bóng cả ngày', rarity: 'Phổ thông', temperament: 'friendly', foodId: 'water', color: '#2e4d26', biome: 'Rừng cổ thụ', fact: 'Cao hơn 35m với bộ rễ bạnh lớn, tạo bóng mát và hiệu ứng god-rays dịu mắt.', offsetX: -14, offsetZ: -10},
  {id: 'orchid', name: 'Phong Lan Nhiệt Đới', scientific: 'Orchidaceae', emoji: '🌺', zoneId: 'botanical', activeTime: 'morning', activeLabel: 'Sáng sương', rarity: 'Hiếm', temperament: 'friendly', foodId: 'water', color: '#c44d82', biome: 'Nhà vườn lan', fact: 'Hàng trăm giống lan rừng bản địa nở rực rỡ dưới độ ẩm sớm.', offsetX: 12, offsetZ: -8},
  {id: 'cactus', name: 'Xương Rồng Cổ', scientific: 'Cactaceae', emoji: '🌵', zoneId: 'botanical', activeTime: 'noon', activeLabel: 'Trưa gắt', rarity: 'Phổ thông', temperament: 'friendly', foodId: 'water', color: '#4d6b30', biome: 'Vườn khô hạn', fact: 'Góc chụp tương phản cao đặc sắc giữa nắng trưa Sài Gòn.', offsetX: -10, offsetZ: 12},
  {id: 'lotus', name: 'Sen Hồng & Súng Tím', scientific: 'Nelumbo nucifera', emoji: '🪷', zoneId: 'botanical', activeTime: 'morning', activeLabel: 'Sáng sớm', rarity: 'Phổ thông', temperament: 'friendly', foodId: 'water', color: '#d46a82', biome: 'Hồ trung tâm', fact: 'Nở rộ trên mặt hồ gợn sóng phản chiếu mây trời buổi sớm.', offsetX: 4, offsetZ: 6},

  // === Friendly Stars (Kids Petting Zoo) ===
  {id: 'capybara', name: 'Capybara Siêu Chill', scientific: 'Hydrochoerus hydrochaeris', emoji: '🦫', zoneId: 'kids', activeTime: 'all', activeLabel: 'Cả ngày', rarity: 'Huyền thoại', temperament: 'friendly', foodId: 'carrot', color: '#8f6845', biome: 'Suối nhỏ Petting Zoo', fact: 'Ngôi sao thân thiện nhất sở thú! Thích ngâm nước và gặm cà rốt cùng du khách.', offsetX: -8, offsetZ: -4},
  {id: 'kids_deer', name: 'Hươu Sao Con', scientific: 'Axis axis (juvenile)', emoji: '🦌', zoneId: 'kids', activeTime: 'morning', activeLabel: 'Sáng', rarity: 'Hiếm', temperament: 'friendly', foodId: 'hay', color: '#b57b4a', biome: 'Bãi cỏ Petting Zoo', fact: 'Rất dạn người, thích lại gần chào khách khi cầm cỏ khô thơm.', offsetX: 10, offsetZ: -6},
  {id: 'bunny', name: 'Thỏ Trắng Petting Zoo', scientific: 'Oryctolagus cuniculus', emoji: '🐇', zoneId: 'kids', activeTime: 'all', activeLabel: 'Cả ngày', rarity: 'Phổ thông', temperament: 'friendly', foodId: 'carrot', color: '#ece9e1', biome: 'Vườn cỏ nhỏ', fact: 'Mềm mại, hiền lành và rất hợp cho các bé làm quen động vật.', offsetX: -6, offsetZ: 10},
  {id: 'sheep', name: 'Cừu Bông', scientific: 'Ovis aries', emoji: '🐑', zoneId: 'kids', activeTime: 'morning', activeLabel: 'Sáng mát', rarity: 'Phổ thông', temperament: 'friendly', foodId: 'hay', color: '#e3dbc5', biome: 'Đồi cỏ xanh', fact: 'Bộ lông xoăn dày rất đáng yêu khi nắng sớm xuyên qua.', offsetX: 8, offsetZ: 10},
  {id: 'pony', name: 'Ngựa Lùn Pony', scientific: 'Equus ferus caballus', emoji: '🐴', zoneId: 'kids', activeTime: 'sunset', activeLabel: 'Chiều mát', rarity: 'Hiếm', temperament: 'friendly', foodId: 'hay', color: '#8e4c2e', biome: 'Đường tàu mini', fact: 'Chạy tung tăng bên hàng rào gỗ dọc tuyến xe lửa hơi nước.', offsetX: 0, offsetZ: 2},
];

export const ZOO_PHOTO_QUESTS: ZooPhotoQuest[] = [
  {id: 'pq-capy', title: 'Khoảnh khắc Capybara chill', targetSpeciesId: 'capybara', reward: 30, hint: 'Ghé Khu Vườn Trẻ Em chụp Capybara.'},
  {id: 'pq-white-tiger', title: 'Hổ Bengal Trắng hoàng hôn', targetSpeciesId: 'white_tiger', reward: 45, hint: 'Chờ chiều tà tại Thung Lũng Mèo Lớn.'},
  {id: 'pq-croc', title: 'Cá Sấu Hoa Cà phục kích', targetSpeciesId: 'croc', reward: 35, hint: 'Dùng Tele zoom ở Đầm Bò Sát buổi trưa.'},
  {id: 'pq-orangutan', title: 'Đười Ươi giữa tán dây leo', targetSpeciesId: 'orangutan', reward: 40, hint: 'Cẩn thận cất chuối trước khi vào Đảo Khỉ!'},
  {id: 'pq-stork', title: 'Giang Sen bay chiều', targetSpeciesId: 'painted_stork', reward: 35, hint: 'Canh góc mặt nước lúc chiều tà.'},
];

export const MUSEUM_QUIZZES: MuseumQuiz[] = [
  {id: 'q1', question: 'Thảo Cầm Viên Sài Gòn được khởi công xây dựng vào năm nào?', options: ['1864', '1898', '1925', '1954'], answerIdx: 0, reward: 25},
  {id: 'q2', question: 'Cổng chính lịch sử của Thảo Cầm Viên nằm trên đường nào?', options: ['Lê Lợi', 'Nguyễn Bỉnh Khiêm', 'Đồng Khởi', 'Hai Bà Trưng'], answerIdx: 1, reward: 20},
  {id: 'q3', question: 'Công trình cổ kính liền kề bên trong khuôn viên Cổng Nguyễn Bỉnh Khiêm?', options: ['Bảo tàng Lịch sử TP.HCM', 'Chợ Bến Thành', 'Bến Nhà Rồng', 'Dinh Độc Lập'], answerIdx: 0, reward: 25},
];

export interface ZooPhotoEntry {
  speciesId: string;
  dataUrl: string;
  grade: 'S' | 'A' | 'B' | 'C';
  takenAt: number;
  timeOfDay: TimeOfDay;
}

export interface SaigonZooSave {
  spentPoints: number;
  bonusPoints: number;
  unlockedSpecies: string[];
  affinity: Record<string, number>;
  inventory: Record<string, number>;
  museumDone: string[];
  photosTaken: number;
  photoAlbum: Record<string, ZooPhotoEntry>; // latest photo thumbnail per species!
  questsDone: string[];
  shortcutUnlocked: boolean;
  onFootMeters: number;
  violations: number;
}

const SAVE_KEY = 'mochichill_saigon_zoo_v2';
export const ZOO_STARTER_POINTS = 140;

export function loadSaigonZooSave(): SaigonZooSave {
  const def: SaigonZooSave = {
    spentPoints: 0,
    bonusPoints: 0,
    unlockedSpecies: ['lotus', 'capybara', 'bunny'],
    affinity: {capybara: 40, bunny: 35},
    inventory: {sugarcane_juice: 2, water: 2, carrot: 3, hay: 2, banana: 1, banh_mi: 1},
    museumDone: [],
    photosTaken: 0,
    photoAlbum: {},
    questsDone: [],
    shortcutUnlocked: false,
    onFootMeters: 0,
    violations: 0,
  };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<SaigonZooSave>;
    return {
      spentPoints: typeof p.spentPoints === 'number' ? p.spentPoints : 0,
      bonusPoints: typeof p.bonusPoints === 'number' ? p.bonusPoints : 0,
      unlockedSpecies: Array.isArray(p.unlockedSpecies) ? p.unlockedSpecies : def.unlockedSpecies,
      affinity: p.affinity || def.affinity,
      inventory: p.inventory || def.inventory,
      museumDone: Array.isArray(p.museumDone) ? p.museumDone : [],
      photosTaken: typeof p.photosTaken === 'number' ? p.photosTaken : 0,
      photoAlbum: p.photoAlbum || {},
      questsDone: Array.isArray(p.questsDone) ? p.questsDone : [],
      shortcutUnlocked: Boolean(p.shortcutUnlocked),
      onFootMeters: typeof p.onFootMeters === 'number' ? p.onFootMeters : 0,
      violations: typeof p.violations === 'number' ? p.violations : 0,
    };
  } catch {
    return def;
  }
}

export function saveSaigonZooSave(s: SaigonZooSave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    // ignore storage quota errors (trim album if too large)
    try {
      const trimmed: SaigonZooSave = {...s, photoAlbum: {}};
      localStorage.setItem(SAVE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore
    }
  }
}
