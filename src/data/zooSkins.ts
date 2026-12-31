export type ZooSkinAgeGroup = 'student' | 'teen' | 'youth';
export type ZooSkinGender = 'male' | 'female';

export interface ZooSkinSpec {
  id: string;
  name: string;
  nameEn: string;
  ageGroup: ZooSkinAgeGroup;
  ageLabel: string;
  ageLabelEn: string;
  gender: ZooSkinGender;
  emoji: string;
  accentColor: string;
  height: number;
  description: string;
  descriptionEn: string;
  glbUrl: string;
}

/**
 * Dedicated Zoo Skin Library Folder — 16 verified CC0 1.0 PBR 3D character models
 * across genders (Male / Female) and age groups (Elementary/Middle Student → Teen → Young Adult / Explorer).
 */
export const ZOO_SKIN_LIBRARY: ZooSkinSpec[] = [
  // === HỌC SINH / STUDENTS ===
  {
    id: 'schoolboy',
    name: 'Nam sinh đồng phục',
    nameEn: 'Uniform Schoolboy',
    ageGroup: 'student',
    ageLabel: 'Học sinh',
    ageLabelEn: 'Student',
    gender: 'male',
    emoji: '👦',
    accentColor: '#3B82F6',
    height: 1.56,
    description: 'Đồng phục học sinh năng động đi dã ngoại sở thú.',
    descriptionEn: 'Energetic schoolboy uniform ready for a zoo field trip.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/16fa54b042e5440bdbf80b8916271d3dd47236fc74d6b3c85694ea718668a202',
  },
  {
    id: 'schoolgirl',
    name: 'Nữ sinh đồng phục',
    nameEn: 'Uniform Schoolgirl',
    ageGroup: 'student',
    ageLabel: 'Học sinh',
    ageLabelEn: 'Student',
    gender: 'female',
    emoji: '👧',
    accentColor: '#EC4899',
    height: 1.52,
    description: 'Nữ sinh tươi tắn trong bộ đồng phục trắng xanh.',
    descriptionEn: 'Cheerful schoolgirl in classic white-and-navy uniform.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/2f2311a48b874352bdc36039b3977db275ad808f6952cd46198d20a64375c47e',
  },
  {
    id: 'young-boy',
    name: 'Bé trai năng động',
    nameEn: 'Sporty Boy',
    ageGroup: 'student',
    ageLabel: 'Tiểu học',
    ageLabelEn: 'Kid',
    gender: 'male',
    emoji: '🧒',
    accentColor: '#0EA5E9',
    height: 1.44,
    description: 'Bé trai vui vẻ yêu thích voi và hươu cao cổ.',
    descriptionEn: 'Playful kid excited to visit elephants and giraffes.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/4912938b40a18aec4fb5a19a42db408f618e3846f3c58c0609a61d1deed9210e',
  },
  {
    id: 'young-girl',
    name: 'Bé gái khám phá',
    nameEn: 'Curious Girl',
    ageGroup: 'student',
    ageLabel: 'Tiểu học',
    ageLabelEn: 'Kid',
    gender: 'female',
    emoji: '🎀',
    accentColor: '#F472B6',
    height: 1.42,
    description: 'Cô bé tinh nghịch thích chụp ảnh thỏ và capybara.',
    descriptionEn: 'Bright young explorer who loves bunnies and capybaras.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/b8bd583ef5fbda1daa33e136d857c1f6b0a8cbb9409e29cbda24e998814a85d3',
  },
  {
    id: 'little-girl',
    name: 'Bé gái dễ thương',
    nameEn: 'Little Girl',
    ageGroup: 'student',
    ageLabel: 'Thiếu nhi',
    ageLabelEn: 'Child',
    gender: 'female',
    emoji: '🌸',
    accentColor: '#FB7185',
    height: 1.32,
    description: 'Nhỏ nhắn, đáng yêu giữa khu nhà kính hoa bướm.',
    descriptionEn: 'Sweet child visitor exploring the butterfly glasshouse.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/780129be86471020f5c88274d8d76abb986b725b581a3cce9be73aa777c3d7f8',
  },
  {
    id: 'student-bag',
    name: 'Học sinh đeo ba lô',
    nameEn: 'Backpack Student',
    ageGroup: 'student',
    ageLabel: 'Học sinh',
    ageLabelEn: 'Student',
    gender: 'male',
    emoji: '🎒',
    accentColor: '#14B8A6',
    height: 1.62,
    description: 'Đeo ba lô đầy ắp đồ ăn cho thú cưng và sổ tay sinh học.',
    descriptionEn: 'Equipped with a backpack full of treats and field notes.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/66c8d99b839af75cddbef76475e0fe83a797180613dc67521c7e11ba5d9ef58a',
  },

  // === THIẾU NIÊN / TEENS ===
  {
    id: 'teen-boy',
    name: 'Nam sinh THPT',
    nameEn: 'Teenage Boy',
    ageGroup: 'teen',
    ageLabel: 'Thiếu niên',
    ageLabelEn: 'Teen',
    gender: 'male',
    emoji: '🧢',
    accentColor: '#6366F1',
    height: 1.76,
    description: 'Phong cách trẻ trung, cá tính thích dạo phố và chụp thú.',
    descriptionEn: 'Casual teen style ready to hang out and snap wildlife photos.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/373fe9344ec75740831189b9e490552fb94074f0e4df950e260a0d3b1ebeba4a',
  },
  {
    id: 'teen-girl',
    name: 'Nữ sinh THPT',
    nameEn: 'Teenage Girl',
    ageGroup: 'teen',
    ageLabel: 'Thiếu niên',
    ageLabelEn: 'Teen',
    gender: 'female',
    emoji: '🎧',
    accentColor: '#A855F7',
    height: 1.68,
    description: 'Dễ thương, hiện đại, luôn sẵn sàng trò chuyện cùng bạn bè.',
    descriptionEn: 'Modern teen vibe, always ready to chat with friends.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/ad2d61ccad9652f18abb0be1401574efeea82e74c0df2d11259e7f5a26ae1a20',
  },
  {
    id: 'skater-girl',
    name: 'Cô nàng trượt ván',
    nameEn: 'Skater Teen Girl',
    ageGroup: 'teen',
    ageLabel: 'Thiếu niên',
    ageLabelEn: 'Teen',
    gender: 'female',
    emoji: '🛹',
    accentColor: '#F59E0B',
    height: 1.7,
    description: 'Chất lừ đường phố Sài Gòn với phong cách năng động.',
    descriptionEn: 'Streetwise Saigon energy with sporty casual gear.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/cfdf1b98414862454f147fc50d81c0536dd2598780a9b7c4b90130121dcef904',
  },

  // === THANH THIẾU NIÊN & KHÁM PHÁ / YOUNG ADULTS & EXPLORERS ===
  {
    id: 'explorer-m',
    name: 'Nhà thám hiểm nam',
    nameEn: 'Male Explorer',
    ageGroup: 'youth',
    ageLabel: 'Thanh niên',
    ageLabelEn: 'Young Adult',
    gender: 'male',
    emoji: '🥾',
    accentColor: '#10B981',
    height: 1.88,
    description: 'Trang bị ba lô dã ngoại chuyên nghiệp khám phá thiên nhiên.',
    descriptionEn: 'Classic safari hiker outfitted for all-day park adventures.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/f824ca61118fefab8498c39e6122bb1d8bfb8996988d8db64045a63a60049ffe',
  },
  {
    id: 'explorer-f',
    name: 'Nhà thám hiểm nữ',
    nameEn: 'Female Explorer',
    ageGroup: 'youth',
    ageLabel: 'Thanh niên',
    ageLabelEn: 'Young Adult',
    gender: 'female',
    emoji: '🧭',
    accentColor: '#059669',
    height: 1.76,
    description: 'Nữ du khách yêu thiên nhiên với ba lô sinh thái.',
    descriptionEn: 'Outdoor adventurer exploring botanical trails and wildlife.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/d42691ef05065c11a95e845297616986acf6181b6624ea9dc38aa6daa6593719',
  },
  {
    id: 'young-woman',
    name: 'Thiếu nữ thanh lịch',
    nameEn: 'Young Woman',
    ageGroup: 'youth',
    ageLabel: 'Thanh niên',
    ageLabelEn: 'Young Adult',
    gender: 'female',
    emoji: '🌼',
    accentColor: '#E11D48',
    height: 1.74,
    description: 'Trang phục dạo phố nhẹ nhàng bên hồ sen Thảo Cầm Viên.',
    descriptionEn: 'Graceful casual style for strolling around the lotus pond.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/bddd6f2d7dbc16a7fd2e19e8fbdeb456c0c666470278e7b3e60e7a77c4dff277',
  },
  {
    id: 'hoodie-girl',
    name: 'Cô gái áo hoodie',
    nameEn: 'Hoodie Young Woman',
    ageGroup: 'youth',
    ageLabel: 'Thanh niên',
    ageLabelEn: 'Young Adult',
    gender: 'female',
    emoji: '🧥',
    accentColor: '#8B5CF6',
    height: 1.72,
    description: 'Áo hoodie ấm áp, hợp cả ngày nắng lẫn chiều mưa Sài Gòn.',
    descriptionEn: 'Cozy hoodie outfit perfect for sunny mornings or rain showers.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/0369f36c04f3bd5d4bfcd0f58f35495b73ea434944b4f7915ded08674d89fb0b',
  },
  {
    id: 'runner-f',
    name: 'Vận động viên nữ',
    nameEn: 'Runner Woman',
    ageGroup: 'youth',
    ageLabel: 'Thanh niên',
    ageLabelEn: 'Young Adult',
    gender: 'female',
    emoji: '🏃‍♀️',
    accentColor: '#06B6D4',
    height: 1.74,
    description: 'Thể thao khỏe khoắn, sẵn sàng chạy bộ khắp khuôn viên xanh.',
    descriptionEn: 'Athletic runner built for brisk park loops and quests.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/7c12b0a8aeec14f9b10d3e9a3fecf889836bdec07663749328e34e38085d545e',
  },
  {
    id: 'photographer-m',
    name: 'Nhiếp ảnh gia nam',
    nameEn: 'Wildlife Photographer',
    ageGroup: 'youth',
    ageLabel: 'Thanh niên',
    ageLabelEn: 'Young Adult',
    gender: 'male',
    emoji: '📷',
    accentColor: '#D97706',
    height: 1.84,
    description: 'Chuyên săn ảnh hiếm của hổ trắng, hồng hạc và đười ươi.',
    descriptionEn: 'Equipped for snapping rare shots of white tigers and birds.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/990aa8a927122be57077d68fde935b3a57b2595bc8440794d1e0e5f2a9a38832',
  },
  {
    id: 'ranger-m',
    name: 'Kiểm lâm công viên',
    nameEn: 'Park Ranger',
    ageGroup: 'youth',
    ageLabel: 'Thanh niên',
    ageLabelEn: 'Young Adult',
    gender: 'male',
    emoji: '🛡️',
    accentColor: '#16A34A',
    height: 1.88,
    description: 'Bảo vệ muông thú và hướng dẫn du khách trong vườn bách thảo.',
    descriptionEn: 'Dedicated park ranger protecting wildlife and guiding guests.',
    glbUrl: 'https://cdn.mint.gg/owned-artifacts/d2d8f18e86835b1f3ed73f8970db9a0ad36595ff8f31369a1b5dffe28618cd7c',
  },
];

export const DEFAULT_SKIN_ID = 'explorer-m';

export interface ZooPlayerProfile {
  name: string;
  skinId: string;
}

const PROFILE_STORAGE_KEY = 'sgzoo_player_profile_v1';

export function getSkinById(skinId?: string | null): ZooSkinSpec {
  return ZOO_SKIN_LIBRARY.find((s) => s.id === skinId) ?? ZOO_SKIN_LIBRARY.find((s) => s.id === DEFAULT_SKIN_ID) ?? ZOO_SKIN_LIBRARY[0];
}

export function loadZooPlayerProfile(): ZooPlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ZooPlayerProfile>;
      const validSkin = ZOO_SKIN_LIBRARY.some((s) => s.id === parsed.skinId) ? String(parsed.skinId) : DEFAULT_SKIN_ID;
      const cleanName = typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim().slice(0, 24) : '';
      return {
        name: cleanName || `Khám phá #${Math.floor(100 + Math.random() * 899)}`,
        skinId: validSkin,
      };
    }
  } catch {
    // ignore storage errors
  }
  const fallback: ZooPlayerProfile = {
    name: `Khám phá #${Math.floor(100 + Math.random() * 899)}`,
    skinId: DEFAULT_SKIN_ID,
  };
  saveZooPlayerProfile(fallback);
  return fallback;
}

export function saveZooPlayerProfile(profile: ZooPlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore quota errors
  }
}
