export type PlotStage = 'empty' | 'tilled' | 'planted';

export interface PlotEntity {
  gx: number;
  gy: number;
  stage: PlotStage;
  cropId: string | null;
  cropStage: number; // 0..3
  growthProgress: number; // 0..1
  watered: boolean;
  readyToHarvest: boolean;
  lastUpdatedAt: number;
}

export type LandSpecies = 'chicken' | 'cow' | 'sheep';

export interface LandAnimalEntity {
  id: string;
  species: LandSpecies;
  name: string;
  x: number; // world tile units
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  aiState: 'idle' | 'wander';
  aiTimer: number;
  hunger: number; // 0..100 (100 = full)
  thirst: number; // 0..100 (100 = hydrated)
  happiness: number; // 0..100
  produceReady: boolean;
  produceProgress: number; // 0..1
}

export type AquaticSpecies = 'fish' | 'crab' | 'shrimp';

export interface AquaticEntity {
  id: string;
  pondId: string;
  species: AquaticSpecies;
  stage: number; // 0..2
  hunger: number; // 0..100
  waterQuality: number; // 0..100
  growthProgress: number; // 0..1
  readyToHarvest: boolean;
  swimAngle: number;
  swimPhase: number;
  x: number; // normalized inside pond (-0.85..0.85)
  y: number; // normalized inside pond (-0.7..0.7)
}

export interface PondFeedPellet {
  id: string;
  x: number;
  y: number;
  life: number; // 0..1
}

export interface PondEntity {
  id: string;
  gx: number;
  gy: number;
  wTiles: number;
  hTiles: number;
  upgraded: boolean;
  waterQuality: number; // 0..100
  feedPellets: PondFeedPellet[];
}

export type DecorationKind =
  | 'power_pole'
  | 'pond'
  | 'ornamental_tree'
  | 'flower_bed'
  | 'wooden_bench'
  | 'lamp_post'
  | 'fence';

export interface DecorationEntity {
  id: string;
  kind: DecorationKind;
  variant: number;
  gx: number;
  gy: number;
  rotation: 0 | 1 | 2 | 3;
}

export type PetKind = 'dog' | 'cat';

export interface CompanionPet {
  kind: PetKind;
  name: string;
  x: number;
  y: number;
  facing: 1 | -1;
  happyTimer: number;
  petCooldownUntil: number;
  hearts: number;
}

export type WeatherKind = 'sunny' | 'rain' | 'breezy';

export type InventoryMap = Record<string, number>;

export interface DailyOrderItem {
  itemId: string;
  qty: number;
}

export interface DailyOrder {
  id: string;
  customerName: string;
  customerEmoji: string;
  items: DailyOrderItem[];
  rewardCoins: number;
  rewardXp: number;
  completed: boolean;
}

export interface AlmanacState {
  crops: string[];
  animals: string[];
  aquatic: string[];
  specialCatches: string[];
  badgeClaimed: boolean;
}

export type PlayerToolMode =
  | 'smart'
  | 'hoe'
  | 'water'
  | 'seed'
  | 'feed'
  | 'fish'
  | 'build';

export interface CozyFarmSaveState {
  version: number;
  farmId: string;
  farmName: string;
  ownerName: string;
  level: number;
  xp: number;
  coins: number;
  gridSize: number; // 6..12
  inventoryCap: number;
  pondMaxCap: number;
  waterCanCharges: number;
  waterCanMax: number;
  dayPhase: number; // 0..1 (0.25 morning, 0.5 afternoon, 0.72 sunset, 0.88 night)
  weather: WeatherKind;
  weatherTimerSec: number;
  radioOn: boolean;
  radioTrack: number;
  touchMode: 'auto' | 'on' | 'off';
  plots: PlotEntity[];
  animals: LandAnimalEntity[];
  ponds: PondEntity[];
  aquatic: AquaticEntity[];
  decorations: DecorationEntity[];
  inventory: InventoryMap;
  pet: CompanionPet;
  dailyOrders: DailyOrder[];
  dailyOrderDate: string;
  almanac: AlmanacState;
  friendHelpCooldowns: Record<string, number>;
  friendLikes: Record<string, number>;
  lastSavedAt: number;
}

export interface FriendFarmRecord {
  id: string;
  inviteCode: string;
  farmName: string;
  ownerName: string;
  avatarEmoji: string;
  bio: string;
  level: number;
  petKind: PetKind;
  petName: string;
  gridSize: number;
  plots: PlotEntity[];
  animals: LandAnimalEntity[];
  ponds: PondEntity[];
  aquatic: AquaticEntity[];
  decorations: DecorationEntity[];
}
