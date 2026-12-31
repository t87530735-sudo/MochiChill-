import {
  CROPS_CATALOG,
  getAquaticDef,
  getCropDef,
  getLandAnimalDef,
  SELLABLE_METAS,
} from '../data/cozyFarmCatalog';
import type {
  AquaticEntity,
  CozyFarmSaveState,
  DailyOrder,
  DecorationEntity,
  FriendFarmRecord,
  InventoryMap,
  LandAnimalEntity,
  PetKind,
  PlotEntity,
  PondEntity,
} from '../types/cozyFarm';

const STORAGE_KEY = 'mochichill_cozy_farm_v1';
const FRIEND_STORAGE_KEY = 'mochichill_cozy_farm_friends_v1';

export function todayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createGridPlots(gridSize: number, existing?: PlotEntity[]): PlotEntity[] {
  const byKey = new Map<string, PlotEntity>();
  if (existing) {
    for (const p of existing) {
      byKey.set(`${p.gx},${p.gy}`, p);
    }
  }
  const now = Date.now();
  const out: PlotEntity[] = [];
  for (let gy = 0; gy < gridSize; gy++) {
    for (let gx = 0; gx < gridSize; gx++) {
      const prev = byKey.get(`${gx},${gy}`);
      if (prev) {
        out.push(prev);
      } else {
        // Starter cozy plots pre-tilled & 2 carrots sprouting!
        const isStarterCarrot = gy === 1 && (gx === 1 || gx === 2);
        const isStarterTilled = gy === 1 && gx >= 1 && gx <= 4;
        out.push({
          gx,
          gy,
          stage: isStarterCarrot ? 'planted' : isStarterTilled ? 'tilled' : 'empty',
          cropId: isStarterCarrot ? 'carrot' : null,
          cropStage: isStarterCarrot ? 1 : 0,
          growthProgress: isStarterCarrot ? 0.55 : 0,
          watered: isStarterCarrot,
          readyToHarvest: false,
          lastUpdatedAt: now,
        });
      }
    }
  }
  return out;
}

export function generateDailyOrders(level: number, seedOffset = 0): DailyOrder[] {
  const customers = [
    {name: 'Bà Ngoại Mây', emoji: '👵'},
    {name: 'Chú Bếp Trưởng Tí', emoji: '👨‍🍳'},
    {name: 'Cô Tiệm Bánh Hana', emoji: '👩‍🌾'},
    {name: 'Anh Shipper Gió', emoji: '🛵'},
  ];
  const unlockedCrops = CROPS_CATALOG.filter((c) => c.unlockLevel <= Math.max(1, level));
  const orders: DailyOrder[] = [];
  const dayNum = Math.floor(Date.now() / 86400000) + seedOffset;

  for (let i = 0; i < 3; i++) {
    const c1 = unlockedCrops[(dayNum + i * 2) % unlockedCrops.length] ?? CROPS_CATALOG[0];
    const items: Array<{itemId: string; qty: number}> = [
      {itemId: c1.id, qty: 2 + ((dayNum + i) % 2)},
    ];
    if (i === 1) {
      items.push({itemId: 'egg', qty: 1});
    } else if (i === 2) {
      items.push({itemId: level >= 2 ? 'crab' : 'fish', qty: 1});
    }

    let baseVal = 0;
    for (const it of items) {
      const m = SELLABLE_METAS[it.itemId];
      baseVal += (m?.sellPrice ?? 25) * it.qty;
    }

    const cust = customers[(dayNum + i) % customers.length];
    orders.push({
      id: `order_${todayDateKey()}_${i}`,
      customerName: cust.name,
      customerEmoji: cust.emoji,
      items,
      rewardCoins: Math.round(baseVal * 1.45) + 15,
      rewardXp: 24 + i * 10,
      completed: false,
    });
  }
  return orders;
}

export function createStarterFarmState(
  farmName = '',
  ownerName = 'Nông Dân Mochi',
  petKind: PetKind = 'dog',
): CozyFarmSaveState {
  const now = Date.now();
  const gridSize = 6;
  const ponds: PondEntity[] = [
    {
      id: 'pond_main',
      gx: 8,
      gy: 2,
      wTiles: 3,
      hTiles: 2.5,
      upgraded: true,
      waterQuality: 92,
      feedPellets: [],
    },
  ];
  const aquatic: AquaticEntity[] = [
    {
      id: 'aq_init_1',
      pondId: 'pond_main',
      species: 'fish',
      stage: 1,
      hunger: 80,
      waterQuality: 92,
      growthProgress: 0.45,
      readyToHarvest: false,
      swimAngle: 0.4,
      swimPhase: 0,
      x: -0.3,
      y: -0.1,
    },
    {
      id: 'aq_init_2',
      pondId: 'pond_main',
      species: 'shrimp',
      stage: 1,
      hunger: 84,
      waterQuality: 92,
      growthProgress: 0.4,
      readyToHarvest: false,
      swimAngle: 2.2,
      swimPhase: 1.5,
      x: 0.35,
      y: 0.25,
    },
  ];
  const animals: LandAnimalEntity[] = [
    {
      id: 'an_init_1',
      species: 'chicken',
      name: 'Cục Bông',
      x: 2.2,
      y: -2.2,
      vx: 0,
      vy: 0,
      facing: 1,
      aiState: 'idle',
      aiTimer: 1.5,
      hunger: 78,
      thirst: 74,
      happiness: 85,
      produceReady: false,
      produceProgress: 0.45,
    },
    {
      id: 'an_init_2',
      species: 'chicken',
      name: 'Mơ Vàng',
      x: 3.8,
      y: -2.0,
      vx: 0,
      vy: 0,
      facing: -1,
      aiState: 'wander',
      aiTimer: 2.2,
      hunger: 82,
      thirst: 70,
      happiness: 88,
      produceReady: true,
      produceProgress: 1,
    },
  ];
  const decorations: DecorationEntity[] = [
    {id: 'dec_pole_1', kind: 'power_pole', variant: 0, gx: -1, gy: 0, rotation: 0},
    {id: 'dec_pole_2', kind: 'power_pole', variant: 0, gx: -1, gy: 5, rotation: 0},
    {id: 'dec_tree_1', kind: 'ornamental_tree', variant: 1, gx: -2, gy: 2, rotation: 0},
    {id: 'dec_tree_2', kind: 'ornamental_tree', variant: 0, gx: 7, gy: -1, rotation: 0},
    {id: 'dec_flower_1', kind: 'flower_bed', variant: 0, gx: 0, gy: -1, rotation: 0},
    {id: 'dec_bench_1', kind: 'wooden_bench', variant: 0, gx: 7, gy: 4, rotation: 0},
  ];

  return {
    version: 1,
    farmId: `farm_${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    farmName,
    ownerName,
    level: 1,
    xp: 10,
    coins: 180,
    gridSize,
    inventoryCap: 40,
    pondMaxCap: 3,
    waterCanCharges: 12,
    waterCanMax: 12,
    dayPhase: 0.22,
    weather: 'sunny',
    weatherTimerSec: 65,
    radioOn: false,
    radioTrack: 0,
    touchMode: 'auto',
    plots: createGridPlots(gridSize),
    animals,
    ponds,
    aquatic,
    decorations,
    inventory: {
      seed_carrot: 4,
      seed_lettuce: 2,
      seed_tomato: 2,
      chicken_feed: 4,
      aquatic_feed: 3,
      carrot: 2,
    },
    pet: {
      kind: petKind,
      name: petKind === 'cat' ? 'Mimi' : 'Bơ',
      x: 1.4,
      y: 0.6,
      facing: 1,
      happyTimer: 0,
      petCooldownUntil: 0,
      hearts: 0,
    },
    dailyOrders: generateDailyOrders(1),
    dailyOrderDate: todayDateKey(),
    almanac: {
      crops: ['carrot'],
      animals: [],
      aquatic: [],
      specialCatches: [],
      badgeClaimed: false,
    },
    friendHelpCooldowns: {},
    friendLikes: {},
    lastSavedAt: now,
  };
}

export function applyElapsedOfflineProgress(state: CozyFarmSaveState): CozyFarmSaveState {
  const now = Date.now();
  const elapsedSec = Math.max(0, Math.min(3600, (now - (state.lastSavedAt || now)) / 1000));
  if (elapsedSec < 1) {
    state.lastSavedAt = now;
    return state;
  }

  // Advance crops using real timestamp
  for (const plot of state.plots) {
    if (plot.stage === 'planted' && plot.cropId && !plot.readyToHarvest) {
      const def = getCropDef(plot.cropId);
      if (def) {
        const speedMul = plot.watered || state.weather === 'rain' ? 1.55 : 0.72;
        const delta = (elapsedSec * speedMul) / def.growSec;
        plot.growthProgress = Math.min(1, plot.growthProgress + delta);
        plot.cropStage = Math.min(3, Math.floor(plot.growthProgress * 3));
        if (plot.growthProgress >= 1) {
          plot.readyToHarvest = true;
          plot.cropStage = 3;
        }
      }
    }
    plot.lastUpdatedAt = now;
  }

  // Advance animals gently
  for (const an of state.animals) {
    const def = getLandAnimalDef(an.species);
    an.hunger = Math.max(15, an.hunger - elapsedSec * 0.28);
    an.thirst = Math.max(15, an.thirst - elapsedSec * 0.3);
    if (!an.produceReady && an.hunger > 35 && an.thirst > 35) {
      an.produceProgress = Math.min(1, an.produceProgress + elapsedSec / def.produceSec);
      if (an.produceProgress >= 1) an.produceReady = true;
    }
  }

  // Advance aquatic life
  for (const aq of state.aquatic) {
    const def = getAquaticDef(aq.species);
    aq.hunger = Math.max(18, aq.hunger - elapsedSec * 0.25);
    if (!aq.readyToHarvest && aq.hunger > 30) {
      aq.growthProgress = Math.min(1, aq.growthProgress + elapsedSec / def.growSec);
      aq.stage = Math.min(2, Math.floor(aq.growthProgress * 2));
      if (aq.growthProgress >= 1) {
        aq.readyToHarvest = true;
        aq.stage = 2;
      }
    }
  }

  // Refresh daily orders if date changed
  const today = todayDateKey();
  if (state.dailyOrderDate !== today) {
    state.dailyOrderDate = today;
    state.dailyOrders = generateDailyOrders(state.level);
  }

  state.lastSavedAt = now;
  return state;
}

export function loadCozyFarmState(): CozyFarmSaveState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CozyFarmSaveState;
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.plots)) {
        return applyElapsedOfflineProgress(parsed);
      }
    }
  } catch {
    // fallback starter
  }
  return createStarterFarmState('');
}

export function saveCozyFarmState(state: CozyFarmSaveState): void {
  try {
    state.lastSavedAt = Date.now();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function countInventoryProduceTotal(inv: InventoryMap): number {
  let total = 0;
  for (const [k, v] of Object.entries(inv)) {
    if (SELLABLE_METAS[k] && v > 0) {
      total += v;
    }
  }
  return total;
}

export function addInventoryItem(
  inv: InventoryMap,
  itemId: string,
  amount: number,
  cap: number,
): boolean {
  if (SELLABLE_METAS[itemId]) {
    const curTotal = countInventoryProduceTotal(inv);
    if (curTotal + amount > cap) return false;
  }
  inv[itemId] = Math.max(0, (inv[itemId] ?? 0) + amount);
  return true;
}

function buildMockFriends(): FriendFarmRecord[] {
  const now = Date.now();
  const makeFriendPlots = (size: number, crops: string[], allWatered: boolean): PlotEntity[] => {
    const arr: PlotEntity[] = [];
    for (let gy = 0; gy < size; gy++) {
      for (let gx = 0; gx < size; gx++) {
        const idx = gy * size + gx;
        const c = crops[idx % crops.length];
        const planted = (gx + gy) % 3 !== 0;
        arr.push({
          gx,
          gy,
          stage: planted ? 'planted' : 'tilled',
          cropId: planted ? c : null,
          cropStage: planted ? (idx % 2 === 0 ? 3 : 2) : 0,
          growthProgress: planted ? (idx % 2 === 0 ? 1 : 0.72) : 0,
          watered: planted && allWatered,
          readyToHarvest: planted && idx % 2 === 0,
          lastUpdatedAt: now,
        });
      }
    }
    return arr;
  };

  return [
    {
      id: 'friend_linh',
      inviteCode: 'MOCHI-LINH88',
      farmName: 'Vườn Nắng Mai',
      ownerName: 'Linh Cherry',
      avatarEmoji: '🌸',
      bio: 'Chuyên trồng dâu tây & hoa hướng dương đón bình minh!',
      level: 3,
      petKind: 'cat',
      petName: 'Sữa Tươi',
      gridSize: 8,
      plots: makeFriendPlots(8, ['strawberry', 'sunflower', 'tomato', 'carrot'], false),
      animals: [
        {
          id: 'fl_an1',
          species: 'cow',
          name: 'Kem Bơ',
          x: 2.5,
          y: -2.2,
          vx: 0,
          vy: 0,
          facing: 1,
          aiState: 'wander',
          aiTimer: 2,
          hunger: 88,
          thirst: 90,
          happiness: 95,
          produceReady: true,
          produceProgress: 1,
        },
        {
          id: 'fl_an2',
          species: 'sheep',
          name: 'Bông Gòn',
          x: 4.5,
          y: -2.4,
          vx: 0,
          vy: 0,
          facing: -1,
          aiState: 'idle',
          aiTimer: 1.4,
          hunger: 84,
          thirst: 80,
          happiness: 92,
          produceReady: false,
          produceProgress: 0.7,
        },
      ],
      ponds: [
        {
          id: 'fl_pond',
          gx: 10,
          gy: 2,
          wTiles: 3.2,
          hTiles: 2.6,
          upgraded: true,
          waterQuality: 96,
          feedPellets: [],
        },
      ],
      aquatic: [
        {
          id: 'fl_aq1',
          pondId: 'fl_pond',
          species: 'fish',
          stage: 2,
          hunger: 75,
          waterQuality: 96,
          growthProgress: 1,
          readyToHarvest: true,
          swimAngle: 0.2,
          swimPhase: 0,
          x: -0.25,
          y: 0.1,
        },
        {
          id: 'fl_aq2',
          pondId: 'fl_pond',
          species: 'crab',
          stage: 2,
          hunger: 72,
          waterQuality: 96,
          growthProgress: 0.9,
          readyToHarvest: false,
          swimAngle: 1.9,
          swimPhase: 1,
          x: 0.35,
          y: -0.25,
        },
      ],
      decorations: [
        {id: 'fl_d1', kind: 'power_pole', variant: 0, gx: -1, gy: 0, rotation: 0},
        {id: 'fl_d2', kind: 'power_pole', variant: 0, gx: -1, gy: 5, rotation: 0},
        {id: 'fl_d3', kind: 'ornamental_tree', variant: 1, gx: -2, gy: 2, rotation: 0},
        {id: 'fl_d4', kind: 'ornamental_tree', variant: 1, gx: -2, gy: 6, rotation: 0},
        {id: 'fl_d5', kind: 'flower_bed', variant: 0, gx: 9, gy: 0, rotation: 0},
      ],
    },
    {
      id: 'friend_minh',
      inviteCode: 'MOCHI-MINH99',
      farmName: 'Trang Trại Đầm Tôm',
      ownerName: 'Minh Thủy Sản',
      avatarEmoji: '🦀',
      bio: 'Ao nuôi đầy cá chép, cua đồng & tôm sú xanh!',
      level: 4,
      petKind: 'dog',
      petName: 'Cún Mực',
      gridSize: 8,
      plots: makeFriendPlots(8, ['corn', 'pumpkin', 'blueberry', 'lettuce'], true),
      animals: [
        {
          id: 'fm_an1',
          species: 'chicken',
          name: 'Cà Ri',
          x: 3.1,
          y: -2.1,
          vx: 0,
          vy: 0,
          facing: 1,
          aiState: 'wander',
          aiTimer: 2,
          hunger: 90,
          thirst: 86,
          happiness: 94,
          produceReady: true,
          produceProgress: 1,
        },
      ],
      ponds: [
        {
          id: 'fm_pond',
          gx: 10,
          gy: 2,
          wTiles: 3.4,
          hTiles: 2.8,
          upgraded: true,
          waterQuality: 98,
          feedPellets: [],
        },
      ],
      aquatic: [
        {
          id: 'fm_aq1',
          pondId: 'fm_pond',
          species: 'shrimp',
          stage: 2,
          hunger: 65,
          waterQuality: 98,
          growthProgress: 1,
          readyToHarvest: true,
          swimAngle: 0.7,
          swimPhase: 0.4,
          x: -0.35,
          y: 0.25,
        },
        {
          id: 'fm_aq2',
          pondId: 'fm_pond',
          species: 'crab',
          stage: 2,
          hunger: 70,
          waterQuality: 98,
          growthProgress: 1,
          readyToHarvest: true,
          swimAngle: 2.9,
          swimPhase: 1.4,
          x: 0.3,
          y: -0.15,
        },
        {
          id: 'fm_aq3',
          pondId: 'fm_pond',
          species: 'fish',
          stage: 1,
          hunger: 60,
          waterQuality: 98,
          growthProgress: 0.6,
          readyToHarvest: false,
          swimAngle: 1.1,
          swimPhase: 2.1,
          x: 0.05,
          y: 0.05,
        },
      ],
      decorations: [
        {id: 'fm_d1', kind: 'power_pole', variant: 1, gx: -1, gy: 1, rotation: 0},
        {id: 'fm_d2', kind: 'power_pole', variant: 1, gx: -1, gy: 6, rotation: 0},
        {id: 'fm_d3', kind: 'lamp_post', variant: 0, gx: 9, gy: 4, rotation: 0},
        {id: 'fm_d4', kind: 'wooden_bench', variant: 0, gx: 9, gy: 5, rotation: 1},
      ],
    },
    {
      id: 'friend_an',
      inviteCode: 'MOCHI-AN2026',
      farmName: 'Đồi Cừu Mộng Mơ',
      ownerName: 'An Pastel',
      avatarEmoji: '🐑',
      bio: 'Thích trang trí cột đèn, ghế gỗ & ngắm hoàng hôn.',
      level: 2,
      petKind: 'cat',
      petName: 'Cam Sành',
      gridSize: 6,
      plots: makeFriendPlots(6, ['tomato', 'carrot', 'strawberry'], false),
      animals: [
        {
          id: 'fa_an1',
          species: 'sheep',
          name: 'Mây Hồng',
          x: 2.8,
          y: -2.0,
          vx: 0,
          vy: 0,
          facing: 1,
          aiState: 'idle',
          aiTimer: 1.8,
          hunger: 85,
          thirst: 80,
          happiness: 91,
          produceReady: true,
          produceProgress: 1,
        },
      ],
      ponds: [
        {
          id: 'fa_pond',
          gx: 8,
          gy: 2,
          wTiles: 3,
          hTiles: 2.5,
          upgraded: true,
          waterQuality: 90,
          feedPellets: [],
        },
      ],
      aquatic: [
        {
          id: 'fa_aq1',
          pondId: 'fa_pond',
          species: 'fish',
          stage: 1,
          hunger: 55,
          waterQuality: 90,
          growthProgress: 0.7,
          readyToHarvest: false,
          swimAngle: 0.5,
          swimPhase: 0.3,
          x: 0.1,
          y: 0.1,
        },
      ],
      decorations: [
        {id: 'fa_d1', kind: 'power_pole', variant: 0, gx: -1, gy: 0, rotation: 0},
        {id: 'fa_d2', kind: 'power_pole', variant: 0, gx: -1, gy: 4, rotation: 0},
        {id: 'fa_d3', kind: 'ornamental_tree', variant: 2, gx: -2, gy: 3, rotation: 0},
        {id: 'fa_d4', kind: 'flower_bed', variant: 2, gx: 7, gy: 0, rotation: 0},
      ],
    },
  ];
}

export function loadMockFriends(): FriendFarmRecord[] {
  try {
    const raw = window.localStorage.getItem(FRIEND_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FriendFarmRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  const initial = buildMockFriends();
  saveMockFriends(initial);
  return initial;
}

export function saveMockFriends(friends: FriendFarmRecord[]): void {
  try {
    window.localStorage.setItem(FRIEND_STORAGE_KEY, JSON.stringify(friends));
  } catch {
    // ignore
  }
}
