import type {TimeOfDay, WeatherMode} from './saigonZooData';

export type EthologyGait =
  | 'prowl'
  | 'stride'
  | 'amble'
  | 'trot'
  | 'hop'
  | 'waddle'
  | 'wade'
  | 'slither'
  | 'crawl'
  | 'climb'
  | 'flora';

export type EthologyEatStyle =
  | 'tear-meat'
  | 'graze-low'
  | 'browse-high'
  | 'trunk-forage'
  | 'peel-fruit'
  | 'filter-wade'
  | 'ambush-snap'
  | 'nibble-forage'
  | 'sun-photosynth';

export type EthologyDrinkStyle =
  | 'lap-shore'
  | 'trunk-sip'
  | 'wade-dip'
  | 'wallow-submerge'
  | 'dew-absorb';

export type EthologyRainBehavior = 'shelter' | 'mud-bathe' | 'leaf-umbrella' | 'submerge' | 'thrive';

export type EthologyAIState =
  | 'wander'
  | 'eat'
  | 'drink'
  | 'rest'
  | 'forage'
  | 'stalk'
  | 'wallow'
  | 'bask';

export interface SpeciesEthologyProfile {
  spId: string;
  gait: EthologyGait;
  eatStyle: EthologyEatStyle;
  drinkStyle: EthologyDrinkStyle;
  rainBehavior: EthologyRainBehavior;
  speed: number;
  hungerDecay: number; // points lost per second (0..100)
  thirstDecay: number;
  energyDecay: number;
  eatThreshold: number;
  drinkThreshold: number;
  restThreshold: number;
  crepuscular?: boolean; // more active morning & sunset
  middayWallow?: boolean; // seeks water/mud during hot noon
  herdGroup?: string;
  dietLabelVi: string;
  dietLabelEn: string;
  habitVi: Record<EthologyAIState, string>;
  habitEn: Record<EthologyAIState, string>;
}

export interface AnimalAINeedSnapshot {
  spId: string;
  hunger: number;
  thirst: number;
  energy: number;
  state: EthologyAIState;
  labelVi: string;
  labelEn: string;
}

export interface GeminiEthologyDirective {
  spId: string;
  moodActionVi: string;
  moodActionEn: string;
  preferredState?: EthologyAIState;
}

const DEFAULT_HABITS_VI: Record<EthologyAIState, string> = {
  wander: 'Đang đi dạo quanh lãnh thổ tự nhiên',
  eat: 'Đang tự tìm thức ăn đúng khẩu phần',
  drink: 'Đang đến mép nước uống giải khát',
  rest: 'Đang nằm nghỉ ngơi hồi phục thể lực',
  forage: 'Đang đánh hơi và sục sạo tìm thức ăn',
  stalk: 'Đang rảo bước tuần tra theo bản năng săn mồi',
  wallow: 'Đang đầm nước/bùn làm mát cơ thể',
  bask: 'Đang phơi nắng ấm điều hòa thân nhiệt',
};

const DEFAULT_HABITS_EN: Record<EthologyAIState, string> = {
  wander: 'Roaming naturally around its habitat',
  eat: 'Autonomously feeding at the species station',
  drink: 'Drinking fresh water by the pond',
  rest: 'Resting peacefully to recover energy',
  forage: 'Sniffing and foraging for fresh food',
  stalk: 'Patrolling territory on predator instincts',
  wallow: 'Cooling down in shallow water & mud',
  bask: 'Basking in natural sunlight for warmth',
};

function makeProfile(
  spId: string,
  cfg: Omit<SpeciesEthologyProfile, 'spId' | 'habitVi' | 'habitEn'> & {
    habitVi?: Partial<Record<EthologyAIState, string>>;
    habitEn?: Partial<Record<EthologyAIState, string>>;
  },
): SpeciesEthologyProfile {
  return {
    spId,
    ...cfg,
    habitVi: {...DEFAULT_HABITS_VI, ...(cfg.habitVi ?? {})},
    habitEn: {...DEFAULT_HABITS_EN, ...(cfg.habitEn ?? {})},
  };
}

export const SPECIES_ETHOLOGY_PROFILES: Record<string, SpeciesEthologyProfile> = {
  // === 5 Big Cats ===
  bengal_tiger: makeProfile('bengal_tiger', {
    gait: 'prowl',
    eatStyle: 'tear-meat',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.42,
    hungerDecay: 0.72,
    thirstDecay: 0.85,
    energyDecay: 0.9,
    eatThreshold: 44,
    drinkThreshold: 48,
    restThreshold: 26,
    crepuscular: true,
    dietLabelVi: 'Ăn thịt (Săn & tuần tra bình minh)',
    dietLabelEn: 'Carnivore (Dawn & dusk hunter)',
    habitVi: {
      stalk: 'Đi tuần tra rình mồi dọc bụi rậm',
      eat: 'Xé thịt tươi tại bãi ăn kiểm định',
      drink: 'Liếm nước mát bên bờ suối đá',
      rest: 'Lim dim ngủ trưa dưới bóng cây cổ thụ',
    },
    habitEn: {
      stalk: 'Prowling and patrolling tall grass',
      eat: 'Feeding on fresh meat at the rock ledge',
      drink: 'Lapping cool water at the rocky stream',
      rest: 'Midday catnap under deep tree shade',
    },
  }),
  white_tiger: makeProfile('white_tiger', {
    gait: 'prowl',
    eatStyle: 'tear-meat',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.38,
    hungerDecay: 0.7,
    thirstDecay: 0.85,
    energyDecay: 0.92,
    eatThreshold: 45,
    drinkThreshold: 48,
    restThreshold: 26,
    crepuscular: true,
    dietLabelVi: 'Ăn thịt (Hoàng hôn yên tĩnh)',
    dietLabelEn: 'Carnivore (Twilight stalker)',
    habitVi: {
      stalk: 'Rảo bước nhẹ nhàng qua hốc đá trắng',
      eat: 'Ăn thịt tươi bên tảng đá râm',
      drink: 'Uống nước trong vắt ven hồ',
      rest: 'Cuộn mình ngủ trưa giữ sức',
    },
    habitEn: {
      stalk: 'Silently stalking past pale boulders',
      eat: 'Tearing meat beside shaded stones',
      drink: 'Drinking fresh water by the pool edge',
      rest: 'Curled in peaceful afternoon rest',
    },
  }),
  lion: makeProfile('lion', {
    gait: 'stride',
    eatStyle: 'tear-meat',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.28,
    hungerDecay: 0.68,
    thirstDecay: 0.82,
    energyDecay: 1.05,
    eatThreshold: 45,
    drinkThreshold: 46,
    restThreshold: 32,
    crepuscular: true,
    herdGroup: 'lion-pride',
    dietLabelVi: 'Ăn thịt (Ngủ nhiều 16–18h/ngày)',
    dietLabelEn: 'Carnivore (Restful pride sentinel)',
    habitVi: {
      stalk: 'Ngẩng cao bờm tuần tra gò đất thảo nguyên',
      eat: 'Thưởng thức khẩu phần thịt chuẩn',
      drink: 'Uống nước tại vũng nước thảo nguyên',
      rest: 'Nằm ườn trên tảng đá thảo nguyên (18h/ngày)',
    },
    habitEn: {
      stalk: 'Surveying the savanna ridge proudly',
      eat: 'Feasting at the savanna meat trough',
      drink: 'Drinking from the savanna watering hole',
      rest: 'Lounging lazily on warm savanna rocks',
    },
  }),
  leopard: makeProfile('leopard', {
    gait: 'prowl',
    eatStyle: 'tear-meat',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.55,
    hungerDecay: 0.74,
    thirstDecay: 0.8,
    energyDecay: 0.82,
    eatThreshold: 44,
    drinkThreshold: 46,
    restThreshold: 25,
    crepuscular: true,
    dietLabelVi: 'Ăn thịt (Leo cây & săn chiều tà)',
    dietLabelEn: 'Carnivore (Agile twilight climber)',
    habitVi: {
      stalk: 'Len lỏi thoăn thoắt quanh gốc cây cao',
      eat: 'Gặm thịt ở góc kín đáo yên tĩnh',
      drink: 'Uống nước nhẹ nhàng bên rìa suối',
      rest: 'Thư giãn dưới tán lá cao chiều tà',
    },
    habitEn: {
      stalk: 'Stealthily weaving near high trunks',
      eat: 'Eating safely in its quiet corner',
      drink: 'Sipping water along the quiet bank',
      rest: 'Relaxing on shaded branches',
    },
  }),
  black_panther: makeProfile('black_panther', {
    gait: 'prowl',
    eatStyle: 'tear-meat',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.52,
    hungerDecay: 0.72,
    thirstDecay: 0.82,
    energyDecay: 0.84,
    eatThreshold: 44,
    drinkThreshold: 46,
    restThreshold: 26,
    crepuscular: true,
    dietLabelVi: 'Ăn thịt (Hoạt động hoàng hôn)',
    dietLabelEn: 'Carnivore (Shadow dusk prowler)',
    habitVi: {
      stalk: 'Rình rập uyển chuyển trong bụi rậm tối',
      eat: 'Ăn khẩu phần thịt giàu đạm',
      drink: 'Giải khát lặng lẽ bên hồ nước',
      rest: 'Ẩn mình nghỉ ngơi tránh nắng gắt',
    },
    habitEn: {
      stalk: 'Gliding through dense shadows',
      eat: 'Feeding quietly in the thicket',
      drink: 'Drinking silently by the water',
      rest: 'Resting hidden from harsh sun',
    },
  }),

  // === 5 Gentle Giants & Herbivores ===
  elephant: makeProfile('elephant', {
    gait: 'amble',
    eatStyle: 'trunk-forage',
    drinkStyle: 'trunk-sip',
    rainBehavior: 'mud-bathe',
    speed: 0.98,
    hungerDecay: 1.15,
    thirstDecay: 1.2,
    energyDecay: 0.65,
    eatThreshold: 55,
    drinkThreshold: 52,
    restThreshold: 22,
    middayWallow: true,
    dietLabelVi: 'Ăn cỏ & mía (Dùng vòi cuốn ăn & tắm bùn)',
    dietLabelEn: 'Herbivore (Trunk-forager & mud bather)',
    habitVi: {
      forage: 'Khua vòi tìm mía tươi & cỏ non',
      eat: 'Cuốn vòi gắp mía tươi vào miệng ngon lành',
      drink: 'Hút nước bằng vòi rồi phun giải nhiệt',
      wallow: 'Tắm bùn đắp lưng chống nắng nhiệt đới',
    },
    habitEn: {
      forage: 'Swinging trunk to sniff fresh sugarcane',
      eat: 'Wrapping trunk around juicy sugarcane & hay',
      drink: 'Drawing cool water with trunk to drink',
      wallow: 'Splashing mud on back to stay cool',
    },
  }),
  giraffe: makeProfile('giraffe', {
    gait: 'stride',
    eatStyle: 'browse-high',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.12,
    hungerDecay: 1.05,
    thirstDecay: 0.72,
    energyDecay: 0.62,
    eatThreshold: 52,
    drinkThreshold: 40,
    restThreshold: 20,
    herdGroup: 'savanna-browser',
    dietLabelVi: 'Gặm lá non trên cao (Rất ít khi nằm)',
    dietLabelEn: 'Canopy Browser (Tall leaf eater)',
    habitVi: {
      forage: 'Vươn cổ dài tìm tán lá keo xanh non',
      eat: 'Rướn cổ gặm lá non và cà rốt trên máng cao',
      drink: 'Xoạc chân trước cúi xuống uống nước hồ',
      rest: 'Đứng lim dim canh chừng thảo nguyên',
    },
    habitEn: {
      forage: 'Reaching high toward tender acacia leaves',
      eat: 'Browsing fresh canopy leaves and carrots',
      drink: 'Spreading front legs wide to drink low',
      rest: 'Standing peacefully on lookout',
    },
  }),
  hippo: makeProfile('hippo', {
    gait: 'waddle',
    eatStyle: 'graze-low',
    drinkStyle: 'wallow-submerge',
    rainBehavior: 'submerge',
    speed: 0.78,
    hungerDecay: 0.95,
    thirstDecay: 1.35,
    energyDecay: 0.7,
    eatThreshold: 46,
    drinkThreshold: 58,
    restThreshold: 26,
    middayWallow: true,
    dietLabelVi: 'Ăn cỏ đêm/chiều · Ngâm nước giữ ẩm ban ngày',
    dietLabelEn: 'Grazer · Semi-aquatic water dweller',
    habitVi: {
      eat: 'Lên bờ gặm cỏ & mía tươi ngon lành',
      drink: 'Ngâm nửa mình uống nước và làm mát da',
      wallow: 'Trầm mình dưới bùn mát tránh tia UV trưa gắt',
      rest: 'Thở phì phò nghỉ ngơi sát mép đầm',
    },
    habitEn: {
      eat: 'Stepping ashore to munch fresh grass & cane',
      drink: 'Soaking snout deep in the water trough',
      wallow: 'Submerging to protect skin from midday sun',
      rest: 'Resting lazily beside the cool pool',
    },
  }),
  spotted_deer: makeProfile('spotted_deer', {
    gait: 'trot',
    eatStyle: 'graze-low',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.34,
    hungerDecay: 1.0,
    thirstDecay: 0.95,
    energyDecay: 0.75,
    eatThreshold: 50,
    drinkThreshold: 48,
    restThreshold: 24,
    herdGroup: 'deer-herd',
    dietLabelVi: 'Ăn cỏ bầy đàn (Cảnh giác nhẹ nhàng)',
    dietLabelEn: 'Herd Grazer (Gentle meadow browser)',
    habitVi: {
      wander: 'Cùng bầy rảo bước trên trảng cỏ xanh',
      eat: 'Cúi đầu gặm cỏ khô thơm tại máng ăn',
      drink: 'Uống nước trong vắt từng ngụm nhỏ',
      rest: 'Nằm thu chân trên bãi cỏ râm mát',
    },
    habitEn: {
      wander: 'Trotting gracefully across open pasture',
      eat: 'Grazing fragrant hay and fresh shoots',
      drink: 'Taking delicate sips at the pond edge',
      rest: 'Tucking legs softly under cool shade',
    },
  }),
  sambar_deer: makeProfile('sambar_deer', {
    gait: 'stride',
    eatStyle: 'graze-low',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.22,
    hungerDecay: 0.95,
    thirstDecay: 0.95,
    energyDecay: 0.74,
    eatThreshold: 49,
    drinkThreshold: 48,
    restThreshold: 24,
    crepuscular: true,
    herdGroup: 'deer-herd',
    dietLabelVi: 'Nai rừng (Kiếm ăn sáng sớm & chiều tà)',
    dietLabelEn: 'Forest Browser (Dawn & dusk grazer)',
    habitVi: {
      forage: 'Bước ra từ lùm cây râm tìm lá non',
      eat: 'Nhai cỏ khô và chồi lá chậm rãi',
      drink: 'Uống nước mát gần bụi lau sậy',
      rest: 'Ẩn mình nghỉ trưa trong bóng cây rậm',
    },
    habitEn: {
      forage: 'Stepping out from shade to forage greens',
      eat: 'Chewing hay and tender forest twigs',
      drink: 'Drinking calmly by the shaded water edge',
      rest: 'Resting hidden inside thick woodland shade',
    },
  }),

  // === 3 Primates ===
  macaque: makeProfile('macaque', {
    gait: 'climb',
    eatStyle: 'peel-fruit',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.58,
    hungerDecay: 1.2,
    thirstDecay: 1.0,
    energyDecay: 0.85,
    eatThreshold: 56,
    drinkThreshold: 50,
    restThreshold: 22,
    herdGroup: 'primate-troop',
    dietLabelVi: 'Tạp thực (Lanh lợi kiếm trái cây & chải lông)',
    dietLabelEn: 'Omnivore (Curious fruit & shoot forager)',
    habitVi: {
      forage: 'Nhảy nhót lanh lợi sục sạo tìm chuối chín',
      eat: 'Bóc vỏ chuối chín & nhai trái cây ngon lành',
      drink: 'Cúi sát mép nước vốc từng ngụm giải khát',
      rest: 'Ngồi chải lông thư giãn cùng bầy đàn',
    },
    habitEn: {
      forage: 'Bounding playfully in search of ripe fruit',
      eat: 'Peeling ripe bananas and munching happily',
      drink: 'Cupping fresh water by the island stream',
      rest: 'Grooming calmly with the troop',
    },
  }),
  gibbon: makeProfile('gibbon', {
    gait: 'climb',
    eatStyle: 'peel-fruit',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.48,
    hungerDecay: 1.05,
    thirstDecay: 0.92,
    energyDecay: 0.78,
    eatThreshold: 52,
    drinkThreshold: 48,
    restThreshold: 24,
    herdGroup: 'primate-troop',
    dietLabelVi: 'Ăn quả chín & lá non (Hót vang bình minh)',
    dietLabelEn: 'Frugivore (Canopy acrobat & morning singer)',
    habitVi: {
      wander: 'Vung tay dài đu đưa quanh đảo dây leo',
      eat: 'Thưởng thức chuối chín & chồi lá non',
      drink: 'Uống sương đọng và nước mát ven đảo',
      rest: 'Nghỉ ngơi thư thái trên cành cao',
    },
    habitEn: {
      wander: 'Swinging long arms gracefully across vines',
      eat: 'Snacking on sweet bananas and young leaves',
      drink: 'Sipping water along the mossy edge',
      rest: 'Perched serenely on upper branches',
    },
  }),
  orangutan: makeProfile('orangutan', {
    gait: 'amble',
    eatStyle: 'peel-fruit',
    drinkStyle: 'lap-shore',
    rainBehavior: 'leaf-umbrella',
    speed: 0.95,
    hungerDecay: 1.02,
    thirstDecay: 0.9,
    energyDecay: 0.72,
    eatThreshold: 52,
    drinkThreshold: 48,
    restThreshold: 25,
    dietLabelVi: 'Ăn trái cây (Thông minh dùng lá che mưa)',
    dietLabelEn: 'Frugivore (Uses leaves as rain umbrellas)',
    habitVi: {
      forage: 'Từ tốn tìm trái cây chín trong rừng cổ thụ',
      eat: 'Nhâm nhi chuối chín & trái cây từ tốn',
      drink: 'Vốc nước bằng tay uống rất cẩn thận',
      rest: 'Kết tổ lá êm ái nghỉ ngơi giữa trưa',
    },
    habitEn: {
      forage: 'Thoughtfully foraging for ripe tropical fruit',
      eat: 'Savoring bananas and juicy fruit slowly',
      drink: 'Scooping water gently by hand',
      rest: 'Relaxing on a cozy leafy nest',
    },
  }),

  // === 6 Reptiles & Waterfowl ===
  croc: makeProfile('croc', {
    gait: 'crawl',
    eatStyle: 'ambush-snap',
    drinkStyle: 'wallow-submerge',
    rainBehavior: 'submerge',
    speed: 0.62,
    hungerDecay: 0.45,
    thirstDecay: 0.7,
    energyDecay: 0.45,
    eatThreshold: 38,
    drinkThreshold: 46,
    restThreshold: 30,
    middayWallow: true,
    dietLabelVi: 'Biến nhiệt · Phơi nắng bờ bùn & phục kích cá',
    dietLabelEn: 'Ectotherm · Sun-basking & fish ambusher',
    habitVi: {
      bask: 'Há miệng phơi nắng bờ bùn điều hòa thân nhiệt',
      eat: 'Đớp gọn cá tươi trên bờ đầm lầy',
      wallow: 'Trườn xuống mép nước nằm phục kích im lìm',
      rest: 'Nằm bất động như khúc gỗ cổ bên bờ đầm',
    },
    habitEn: {
      bask: 'Basking jaws slightly open to regulate warmth',
      eat: 'Snapping up fresh fish along the marsh',
      wallow: 'Slipping silently into cool marsh shallows',
      rest: 'Lying motionless like an ancient log',
    },
  }),
  tortoise: makeProfile('tortoise', {
    gait: 'crawl',
    eatStyle: 'nibble-forage',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 0.45,
    hungerDecay: 0.65,
    thirstDecay: 0.75,
    energyDecay: 0.55,
    eatThreshold: 45,
    drinkThreshold: 46,
    restThreshold: 25,
    dietLabelVi: 'Ăn rau củ chậm rãi & tắm nắng sớm',
    dietLabelEn: 'Herbivore · Slow morning sun-basker',
    habitVi: {
      wander: 'Lững thững bò chậm rãi qua bãi đá rêu',
      eat: 'Cắn từng miếng cà rốt & rau xanh chậm rãi',
      drink: 'Cúi cổ ngâm nhẹ miệng uống nước máng nông',
      bask: 'Rút nửa đầu phơi mai dưới nắng ấm',
    },
    habitEn: {
      wander: 'Plodding steadily across mossy stones',
      eat: 'Slowly nibbling crisp carrots and greens',
      drink: 'Soaking and sipping from shallow water',
      bask: 'Warming thick shell under morning light',
    },
  }),
  flamingo: makeProfile('flamingo', {
    gait: 'wade',
    eatStyle: 'filter-wade',
    drinkStyle: 'wade-dip',
    rainBehavior: 'thrive',
    speed: 0.92,
    hungerDecay: 0.98,
    thirstDecay: 1.05,
    energyDecay: 0.68,
    eatThreshold: 50,
    drinkThreshold: 50,
    restThreshold: 22,
    herdGroup: 'wader-flock',
    dietLabelVi: 'Lọc thức ăn mặt nước nông & đứng một chân',
    dietLabelEn: 'Filter Feeder · Wades shallows & balances',
    habitVi: {
      forage: 'Lội bước khoan thai trên mặt nước nông',
      eat: 'Cúi mỏ cong lọc tép cá nhỏ ven mặt hồ',
      drink: 'Nhúng mỏ uống nước trong tại đầm nông',
      rest: 'Đứng thăng bằng rỉa bộ lông hồng rực rỡ',
    },
    habitEn: {
      forage: 'Stepping gracefully through shallow water',
      eat: 'Filtering tiny fish and shrimp with curved bill',
      drink: 'Dipping bill smoothly to drink pond water',
      rest: 'Preening bright pink plumage on the bank',
    },
  }),
  pelican: makeProfile('pelican', {
    gait: 'waddle',
    eatStyle: 'filter-wade',
    drinkStyle: 'wade-dip',
    rainBehavior: 'thrive',
    speed: 0.88,
    hungerDecay: 0.95,
    thirstDecay: 0.95,
    energyDecay: 0.7,
    eatThreshold: 50,
    drinkThreshold: 48,
    restThreshold: 24,
    herdGroup: 'wader-flock',
    dietLabelVi: 'Súc cá bằng túi mỏ rộng',
    dietLabelEn: 'Fish Scooper · Dips pouch into water',
    habitVi: {
      wander: 'Lạch bạch đi dạo dọc mép hồ cá',
      eat: 'Vớt cá tươi bỏ gọn vào túi mỏ lớn',
      drink: 'Múc nước rửa mỏ bên mép đầm',
      rest: 'Khép cánh rỉa lông dưới nắng nhẹ',
    },
    habitEn: {
      wander: 'Waddling along the fish-rich shoreline',
      eat: 'Scooping fresh fish into its wide throat pouch',
      drink: 'Rinsing and drinking by the water edge',
      rest: 'Resting wings folded near the reeds',
    },
  }),
  painted_stork: makeProfile('painted_stork', {
    gait: 'wade',
    eatStyle: 'filter-wade',
    drinkStyle: 'wade-dip',
    rainBehavior: 'thrive',
    speed: 0.96,
    hungerDecay: 0.92,
    thirstDecay: 0.95,
    energyDecay: 0.68,
    eatThreshold: 48,
    drinkThreshold: 48,
    restThreshold: 24,
    crepuscular: true,
    herdGroup: 'wader-flock',
    dietLabelVi: 'Lội cồn lau sậy sục cá chiều tà',
    dietLabelEn: 'Wading Fisher · Probing shallows at dusk',
    habitVi: {
      forage: 'Sục mỏ dài dọc cồn lau sậy tìm cá nhỏ',
      eat: 'Gắp gọn cá tươi ven đầm lầy',
      drink: 'Uống nước mặt đầm lúc chiều vàng',
      rest: 'Đứng thanh tao giữa khóm lau sậy',
    },
    habitEn: {
      forage: 'Sweeping long bill through reedy shallows',
      eat: 'Snapping up fresh fish cleanly',
      drink: 'Sipping water in the golden twilight',
      rest: 'Standing poised among tall reeds',
    },
  }),
  python: makeProfile('python', {
    gait: 'slither',
    eatStyle: 'ambush-snap',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 0.64,
    hungerDecay: 0.42,
    thirstDecay: 0.68,
    energyDecay: 0.48,
    eatThreshold: 36,
    drinkThreshold: 44,
    restThreshold: 28,
    crepuscular: true,
    dietLabelVi: 'Trườn sóng S · Nằm cuộn tiêu hóa sau ăn',
    dietLabelEn: 'Constrictor · S-slither & warm root basking',
    habitVi: {
      stalk: 'Uốn lượn nhẹ nhàng qua thảm lá khô',
      eat: 'Thưởng thức khẩu phần thịt săn chuẩn',
      drink: 'Uống nước chậm rãi tại vũng nước ẩm',
      rest: 'Cuộn tròn bên gốc cây râm tiêu hóa',
    },
    habitEn: {
      stalk: 'Slithering silently through dry leaves',
      eat: 'Slowly swallowing a prepared meal',
      drink: 'Sipping calmly at the humid pond',
      rest: 'Coiled neatly beside shaded roots',
    },
  }),

  // === 4 Living Botanical Species (React to sun, rain, dew!) ===
  oil_tree: makeProfile('oil_tree', {
    gait: 'flora',
    eatStyle: 'sun-photosynth',
    drinkStyle: 'dew-absorb',
    rainBehavior: 'thrive',
    speed: 0,
    hungerDecay: 0.4,
    thirstDecay: 0.5,
    energyDecay: 0.25,
    eatThreshold: 45,
    drinkThreshold: 45,
    restThreshold: 15,
    dietLabelVi: 'Quang hợp ánh nắng & hút ẩm rễ bạnh cổ thụ',
    dietLabelEn: 'Ancient Dipterocarp · Photosynthesizes sunlight & rain mist',
    habitVi: {
      eat: 'Tán đại thụ đón nắng quang hợp xanh mướt',
      drink: 'Bộ rễ bạnh khổng lồ hút hơi nước ven hồ sen',
      rest: 'Tỏa bóng mát dịu rì rào trong gió',
    },
    habitEn: {
      eat: 'High canopy photosynthesizing tropical sunlight',
      drink: 'Buttress roots absorbing rich lake moisture',
      rest: 'Swaying gently to cool visitors below',
    },
  }),
  orchid: makeProfile('orchid', {
    gait: 'flora',
    eatStyle: 'sun-photosynth',
    drinkStyle: 'dew-absorb',
    rainBehavior: 'thrive',
    speed: 0,
    hungerDecay: 0.45,
    thirstDecay: 0.7,
    energyDecay: 0.3,
    eatThreshold: 45,
    drinkThreshold: 50,
    restThreshold: 15,
    dietLabelVi: 'Hút sương sớm nhiệt đới & nở hoa dịu nắng',
    dietLabelEn: 'Tropical Epiphyte · Absorbs morning mist & humid breeze',
    habitVi: {
      eat: 'Đón tia nắng lọc qua giàn lan nở hoa rực rỡ',
      drink: 'Rễ khí sinh hút sương mai & hơi ẩm mưa rào',
      rest: 'Khẽ đung đưa hương thơm lan rừng dịu nhẹ',
    },
    habitEn: {
      eat: 'Blooming vividly in filtered morning light',
      drink: 'Aerial roots sipping dew and tropical rain mist',
      rest: 'Swaying delicately in the garden breeze',
    },
  }),
  cactus: makeProfile('cactus', {
    gait: 'flora',
    eatStyle: 'sun-photosynth',
    drinkStyle: 'dew-absorb',
    rainBehavior: 'thrive',
    speed: 0,
    hungerDecay: 0.35,
    thirstDecay: 0.25,
    energyDecay: 0.2,
    eatThreshold: 45,
    drinkThreshold: 30,
    restThreshold: 15,
    dietLabelVi: 'Ưa nắng gắt trưa & trữ nước thân mọng',
    dietLabelEn: 'Desert Succulent · Stores moisture & thrives in midday sun',
    habitVi: {
      eat: 'Hấp thụ nắng trưa rực rỡ tạo năng lượng',
      drink: 'Tích trữ từng giọt nước quý vào thân mọng',
      bask: 'Vươn gai xanh dưới ánh nắng nhiệt đới',
    },
    habitEn: {
      eat: 'Absorbing bright midday sun cleanly',
      drink: 'Storing precious water drops inside ribbed stems',
      bask: 'Thriving boldly in warm noon sunlight',
    },
  }),
  lotus: makeProfile('lotus', {
    gait: 'flora',
    eatStyle: 'sun-photosynth',
    drinkStyle: 'dew-absorb',
    rainBehavior: 'thrive',
    speed: 0,
    hungerDecay: 0.4,
    thirstDecay: 0.4,
    energyDecay: 0.25,
    eatThreshold: 45,
    drinkThreshold: 45,
    restThreshold: 15,
    dietLabelVi: 'Nở rộ mặt hồ bình minh & hứng giọt mưa lá sen',
    dietLabelEn: 'Aquatic Lotus · Opens at dawn & catches water pearls',
    habitVi: {
      eat: 'Hé cánh sen hồng đón ánh mặt trời buổi sớm',
      drink: 'Hút dưỡng chất mặt hồ & hứng giọt nước long lanh',
      rest: 'Khẽ dập dềnh theo gợn sóng hồ trung tâm',
    },
    habitEn: {
      eat: 'Opening pink petals toward sunrise warmth',
      drink: 'Drawing pond nutrients & rolling raindrops',
      rest: 'Bobbing gently across the lotus pond ripples',
    },
  }),

  // === 5 Friendly Petting Zoo Stars ===
  capybara: makeProfile('capybara', {
    gait: 'waddle',
    eatStyle: 'nibble-forage',
    drinkStyle: 'wallow-submerge',
    rainBehavior: 'mud-bathe',
    speed: 0.9,
    hungerDecay: 1.05,
    thirstDecay: 1.25,
    energyDecay: 0.65,
    eatThreshold: 52,
    drinkThreshold: 54,
    restThreshold: 28,
    middayWallow: true,
    herdGroup: 'petting-friends',
    dietLabelVi: 'Gặm cỏ & cà rốt · Thích ngâm suối siêu chill',
    dietLabelEn: 'Semi-aquatic Herbivore · Loves carrots & chill water soaks',
    habitVi: {
      eat: 'Gặm cà rốt giòn tan & cỏ xanh siêu bình tĩnh',
      drink: 'Uống nước mát rồi ngâm chân bên suối nhỏ',
      wallow: 'Ngâm mình chill hết nấc dưới làn nước mát',
      rest: 'Nằm híp mắt thư giãn vô lo bên bạn bè',
    },
    habitEn: {
      eat: 'Calmly munching crunchy carrots & grass',
      drink: 'Sipping water and wading by the small stream',
      wallow: 'Soaking peacefully in chill shallow water',
      rest: 'Half-asleep in ultimate zen relaxation',
    },
  }),
  kids_deer: makeProfile('kids_deer', {
    gait: 'trot',
    eatStyle: 'graze-low',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.32,
    hungerDecay: 1.08,
    thirstDecay: 0.98,
    energyDecay: 0.78,
    eatThreshold: 54,
    drinkThreshold: 48,
    restThreshold: 24,
    herdGroup: 'petting-friends',
    dietLabelVi: 'Gặm cỏ khô non & thích làm quen du khách',
    dietLabelEn: 'Friendly Fawn · Grazes sweet hay playfully',
    habitVi: {
      wander: 'Chạy lon ton dễ thương quanh bãi cỏ Petting Zoo',
      eat: 'Gặm cỏ khô thơm ngào ngạt từ máng ăn',
      drink: 'Uống nước mát rồi vẫy tai nghe ngóng',
      rest: 'Nằm cuộn tròn êm ái dưới mái chòi',
    },
    habitEn: {
      wander: 'Trotting playfully around the petting meadow',
      eat: 'Nibbling fragrant sweet hay from the feeder',
      drink: 'Drinking fresh water with twitching ears',
      rest: 'Curled peacefully beneath the pergola',
    },
  }),
  bunny: makeProfile('bunny', {
    gait: 'hop',
    eatStyle: 'nibble-forage',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.45,
    hungerDecay: 1.25,
    thirstDecay: 1.02,
    energyDecay: 0.85,
    eatThreshold: 58,
    drinkThreshold: 50,
    restThreshold: 26,
    herdGroup: 'petting-friends',
    dietLabelVi: 'Nhảy lò cò gặm cà rốt liên tục nhiều bữa nhỏ',
    dietLabelEn: 'Herbivore · Binky hops & frequent carrot nibbles',
    habitVi: {
      wander: 'Nhảy lò cò tung tăng quanh thảm cỏ hoa',
      eat: 'Nhóp nhép gặm cà rốt sạch cực nhanh',
      drink: 'Thấp đầu uống từng giọt nước trong bát',
      rest: 'Thu tròn như cục bông trắng mịn nghỉ mệt',
    },
    habitEn: {
      wander: 'Hopping cheerfully across clover grass',
      eat: 'Wiggling nose while nibbling fresh carrots',
      drink: 'Sipping water delicately from the bowl',
      rest: 'Fluffed into a cozy white loaf to rest',
    },
  }),
  sheep: makeProfile('sheep', {
    gait: 'trot',
    eatStyle: 'graze-low',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.02,
    hungerDecay: 1.15,
    thirstDecay: 0.96,
    energyDecay: 0.72,
    eatThreshold: 55,
    drinkThreshold: 48,
    restThreshold: 24,
    herdGroup: 'meadow-flock',
    dietLabelVi: 'Gặm cỏ bầy đàn theo nhóm ấm áp',
    dietLabelEn: 'Flock Grazer · Stays close while grazing meadows',
    habitVi: {
      wander: 'Theo đàn rảo bước chậm rãi trên đồi cỏ',
      eat: 'Cúi đầu gặm cỏ khô & ngọn cỏ non',
      drink: 'Uống nước chung tại máng nước trang trại',
      rest: 'Nằm dựa gần đồng loại trên bãi cỏ',
    },
    habitEn: {
      wander: 'Following the flock across rolling grass',
      eat: 'Grazing steadily on meadow hay and grass',
      drink: 'Drinking calmly beside fellow sheep',
      rest: 'Cuddled up on soft grass with the flock',
    },
  }),
  pony: makeProfile('pony', {
    gait: 'trot',
    eatStyle: 'graze-low',
    drinkStyle: 'lap-shore',
    rainBehavior: 'shelter',
    speed: 1.65,
    hungerDecay: 1.12,
    thirstDecay: 1.05,
    energyDecay: 0.88,
    eatThreshold: 54,
    drinkThreshold: 50,
    restThreshold: 24,
    herdGroup: 'meadow-flock',
    dietLabelVi: 'Chạy nước kiệu bên đường tàu & gặm cỏ khô',
    dietLabelEn: 'Energetic Pony · Trots playfully & grazes hay',
    habitVi: {
      wander: 'Phi nước kiệu phấn khích dọc hàng rào gỗ',
      eat: 'Nhai cỏ khô thơm tại máng ăn gỗ',
      drink: 'Cúi bờm uống nước mát sau lượt chạy',
      rest: 'Đứng vẫy đuôi nhẹ nhàng nghỉ lấy sức',
    },
    habitEn: {
      wander: 'Trotting energetically beside wooden rails',
      eat: 'Munching crisp hay at the wooden trough',
      drink: 'Drinking deeply after a brisk gallop',
      rest: 'Swishing tail while resting calmly',
    },
  }),
};

export function getEthologyProfile(spId: string): SpeciesEthologyProfile {
  return (
    SPECIES_ETHOLOGY_PROFILES[spId] ??
    makeProfile(spId, {
      gait: 'stride',
      eatStyle: 'graze-low',
      drinkStyle: 'lap-shore',
      rainBehavior: 'shelter',
      speed: 1.1,
      hungerDecay: 0.9,
      thirstDecay: 0.9,
      energyDecay: 0.7,
      eatThreshold: 50,
      drinkThreshold: 48,
      restThreshold: 25,
      dietLabelVi: 'Tự động tìm thức ăn & nước uống ngoài tự nhiên',
      dietLabelEn: 'Autonomous natural foraging & drinking',
    })
  );
}

export function getActivityMultiplier(
  profile: SpeciesEthologyProfile,
  timeOfDay: TimeOfDay,
  weather: WeatherMode,
): number {
  let mult = 1;
  if (profile.crepuscular) {
    mult = timeOfDay === 'noon' ? 0.65 : 1.24;
  }
  if (weather === 'rain' && profile.rainBehavior === 'thrive') {
    mult *= 1.15;
  } else if (weather === 'rain' && profile.rainBehavior === 'shelter') {
    mult *= 0.82;
  }
  return mult;
}
