export type ThemeMode =
  | 'light'
  | 'soothing'
  | 'dark'
  | 'sakura'
  | 'winter'
  | 'lantern'
  | 'newyear-2027'
  | 'ai-daily';

export type AmbientMode = 'off' | 'rain' | 'waves';

export type GameCategory = 'tactile' | 'release' | 'sound' | 'motion';

export type GameId =
  | 'pop-it'
  | 'squishy'
  | 'spinner'
  | 'bubble-wrap'
  | 'slime'
  | 'dalgona'
  | 'hydraulic'
  | 'soap-carving'
  | 'puzzles'
  | 'crocodile'
  | 'zen-chime'
  | 'dice-bowling'
  | 'chalkboard'
  | 'zen-sand'
  | 'transform-robot'
  | 'domino'
  | 'koi-pond'
  | 'water-sort'
  | 'nut-sort'
  | 'wood-screw'
  | 'flow-connect'
  | 'flower-petals'
  | 'fruit-knife'
  | 'woodworking'
  | 'fidget-shelf'
  | 'matcha-whisk'
  | 'boba-shake'
  | 'pottery-wheel'
  | 'fireworks-2027'
  | 'make-banh-mi'
  | 'fry-subjects';

export interface GameMeta {
  id: GameId;
  title: string;
  subtitle: string;
  category: GameCategory;
  categoryLabel: string;
  accentHex: string;
  bgTintLight: string;
  bgTintDark: string;
  interactionsHint: string;
  isNew?: boolean;
  isLimitedReward?: boolean;
}

export interface CategoryGroup {
  id: GameCategory;
  title: string;
  subtitle: string;
}

export type SeasonEventId =
  | 'new-year-2027'
  | 'winter-noel'
  | 'spring-tet'
  | 'summer-beach'
  | 'autumn-moon'
  | (string & {});

export interface EventQuest {
  id: string;
  label: string;
  gameId: GameId;
  target: number;
}

export interface SeasonalEvent {
  id: SeasonEventId;
  title: string;
  badgeText: string;
  dateWindow: string;
  description: string;
  rewardTheme: ThemeMode;
  rewardTitle: string;
  particlePalette: string[];
  accentHex: string;
  bgGradientClass: string;
  quests: EventQuest[];
  isCustom?: boolean;
  createdAt?: string;
}

export interface SkinPreset {
  id: ThemeMode;
  name: string;
  subtitle: string;
  previewPrimary: string;
  previewSurface: string;
  previewAccent: string;
  isSeasonal?: boolean;
  seasonEventId?: SeasonEventId;
}

export interface CompetitionPrize {
  id: 'prize-1' | 'prize-2' | 'prize-3';
  rankLabel: string;
  rankNumber: 1 | 2 | 3;
  title: string;
  description: string;
  bgName: string;
  bgStyleCss: string;
  accentHex: string;
  unlocksGameId?: GameId;
  unlocksTheme?: ThemeMode;
}

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  score: number;
  streakDays: number;
  isSelf: boolean;
}

export interface StreakCompetitionState {
  maskedIp: string;
  nickname: string;
  streakDays: number;
  totalDays: number;
  lastCheckInDate: string | null;
  historyDates: string[];
  checkedInToday: boolean;
  competitionScore: number;
  rank: number;
  unlockedRewards: string[];
  activePrizeBgId: string | null;
  competitionEndsAt: string;
  competitionEnded: boolean;
  leaderboard: LeaderboardEntry[];
}

export interface DailyDevUpdate {
  date: string;
  versionTag: string;
  title: string;
  summary: string;
  changelog: string[];
  dailyChallengeTitle: string;
  dailyChallengeGameId: GameId;
  dailyChallengeTarget: number;
  dailySkinName: string;
  dailySkinAccentHex: string;
  dailySkinBgHex: string;
  ambientSuggestion: AmbientMode;
  relaxTip: string;
  generatedAt: string;
}

export interface WebBackgroundSkin {
  id: string;
  imageDataUrl: string;
  name: string;
  opacity: number;
  blurPx: number;
  updatedAt: string;
}

export interface AiAppUpdate {
  id: string;
  version: string;
  promptUsed: string;
  headline: string;
  subheadline: string;
  announcementBanner: string;
  featuredGameId: GameId;
  accentHex: string;
  canvasHex: string;
  sparkleColors: string[];
  releaseNotes: string[];
  updatedAt: string;
}

export interface PublicAppConfig {
  backgroundSkin: WebBackgroundSkin | null;
  backgroundSkins: WebBackgroundSkin[];
  activeBackgroundSkinId: string | null;
  customEvents: SeasonalEvent[];
  aiAppUpdate: AiAppUpdate | null;
  aiAppUpdates: AiAppUpdate[];
  activeAiUpdateId: string | null;
  dailyUpdates: DailyDevUpdate[];
}

export interface CatChatMessage {
  id: string;
  role: 'user' | 'cat';
  text: string;
  recommendedGameId?: GameId;
  mood?: 'happy' | 'chill' | 'purr' | 'playful';
}

export type ChallengeGameMode =
  | 'bubble-blitz'
  | 'reaction-bell'
  | 'matcha-foam'
  | 'fruit-slice'
  | 'boat-race'
  | 'tree-climb'
  | 'camping-cozy'
  | 'farm-fish';

export interface ChallengeRecord {
  code: string;
  mode: ChallengeGameMode;
  visibility: RoomVisibility;
  hasPassword: boolean;
  creatorNickname: string;
  creatorScore: number | null;
  opponentNickname: string | null;
  opponentScore: number | null;
  status: 'open' | 'completed';
  winner: 'creator' | 'opponent' | 'draw' | null;
  createdAt: string;
  completedAt: string | null;
  isCreator: boolean;
  isOpponent: boolean;
  canAccept: boolean;
  canCancel: boolean;
  canSubmitCreatorScore: boolean;
  waitingForCreator: boolean;
}

export interface ChallengesPayload {
  viewerNickname: string;
  viewerMaskedIp: string;
  stats: {
    wins: number;
    losses: number;
    draws: number;
  };
  openChallenges: ChallengeRecord[];
  recentMatches: ChallengeRecord[];
}

export type GamesSubTab = 'relaxing' | 'mobile' | 'multiplayer' | 'lab' | 'garden';

export type MobileGameId =
  | 'boba-rush-3d'
  | 'plastic-stool-3d'
  | 'block-blast'
  | 'game-2048'
  | 'snake'
  | 'flappy-mochi'
  | 'memory-flip'
  | 'idle-ant'
  | 'fruit-merge'
  | 'pacman'
  | 'tetris'
  | 'scratch-1388122724'
  | 'scratch-1443707639'
  | 'scratch-1364976837'
  | 'scratch-1363507370';

export type RoomSlot = number;

export type OnlineGameType =
  | 'voxel-craft'
  | 'cozy-farm'
  | 'chess'
  | 'xiangqi'
  | 'caro'
  | 'word-chain'
  | 'ludo'
  | 'uno'
  | 'truth-or-dare'
  | 'snake-vs-worm'
  | 'paper-io'
  | 'blocky-race'
  | 'werewolf'
  | 'exploding-kittens';
export type RoomVisibility = 'public' | 'private';

export type WerewolfVariant = 'classic' | 'full-village' | 'chaos';
export type WerewolfRole = 'villager' | 'wolf' | 'seer' | 'guard' | 'witch' | 'hunter';
export type WerewolfEventId =
  | 'blood-moon'
  | 'blackout'
  | 'double-vote'
  | 'double-guard'
  | 'hunter-revenge'
  | 'speed-trial';

export interface WerewolfLogEntry {
  day: number;
  phase: 'night' | 'day' | 'event';
  text: string;
}

export interface WerewolfPublicState {
  activeSlots: RoomSlot[];
  variant: WerewolfVariant;
  randomEventsEnabled: boolean;
  day: number;
  phase: 'night' | 'day';
  aliveSlots: RoomSlot[];
  myRole: WerewolfRole | null;
  knownWolfSlots: RoomSlot[];
  revealedRoles: Record<number, WerewolfRole>;
  activeEvent: {id: WerewolfEventId; title: string; desc: string} | null;
  doubleVoteSlot: RoomSlot | null;
  hasActedThisPhase: boolean;
  pendingActionsCount: number;
  myWitchSaveUsed: boolean;
  myWitchKillUsed: boolean;
  mySeerResult: {slot: RoomSlot; isWolf: boolean} | null;
  voteCounts: Record<number, number>;
  myVoteTarget: RoomSlot | 'skip' | null;
  logs: WerewolfLogEntry[];
  lastSummary: string;
}

export type EkCardKind =
  | 'exploding-kitten'
  | 'defuse'
  | 'attack'
  | 'skip'
  | 'favor'
  | 'shuffle'
  | 'see-future'
  | 'nope'
  | 'cat-taco'
  | 'cat-melon'
  | 'cat-beard'
  | 'cat-potato'
  | 'cat-rainbow';

export interface EkCard {
  id: string;
  kind: EkCardKind;
}

export interface ExplodingKittensPublicState {
  activeSlots: RoomSlot[];
  aliveSlots: RoomSlot[];
  deckCount: number;
  turnsRemaining: number;
  topDiscard: EkCard | null;
  discardCount: number;
  handCounts: Record<number, number>;
  myHand: EkCard[];
  pendingDefuseSlot: RoomSlot | null;
  peekCards: EkCard[] | null;
  lastAction: string;
}

export type ChessVariant =
  | 'standard'
  | 'chess960'
  | 'king-of-the-hill'
  | 'three-check'
  | 'atomic'
  | 'horde'
  | 'antichess';

export type ArenaMapChoice = 'random' | 'classic' | 'volcano' | 'ice' | 'neon' | 'sakura' | 'swamp';
export type ArenaMapId = 'classic' | 'volcano' | 'ice' | 'neon' | 'sakura' | 'swamp';
export type ArenaPowerUpKind = 'shield' | 'golden-apple' | 'bow';
export type ArenaHazardKind = 'lava' | 'mud';

export interface ArenaHazardZone {
  x: number;
  y: number;
  r: number;
  kind: ArenaHazardKind;
}

export interface ArenaPowerUp {
  id: number;
  kind: ArenaPowerUpKind;
  x: number;
  y: number;
}

export interface ArenaProjectile {
  id: number;
  ownerSlot: RoomSlot;
  x: number;
  y: number;
  angle: number;
  color: string;
}

export interface ArenaObstacle {
  x: number;
  y: number;
  r: number;
}

export interface ArenaPlayerBuffs {
  shieldSec: number;
  goldenSec: number;
  arrows: number;
  burnSec?: number;
  slowSec?: number;
  slipping?: boolean;
}

export type VoxelCraftMode = 'solo' | 'battle';

export interface OnlineRoomSummary {
  code: string;
  name: string;
  gameType: OnlineGameType;
  visibility: RoomVisibility;
  hasPassword: boolean;
  playerCount: number;
  maxPlayers: number;
  hostNickname: string;
  status: 'waiting' | 'playing' | 'finished';
  chessVariant?: ChessVariant;
  mapId?: ArenaMapId;
  voxelMode?: VoxelCraftMode;
  voxelTheme?: string | null;
  createdAt: string;
}

export interface RoomPlayerInfo {
  slot: RoomSlot;
  nickname: string;
  connected: boolean;
  isBot?: boolean;
}

export interface CaroState {
  board: Array<Array<0 | 1 | -1>>; // 15x15: 0 empty, 1 = X (slot 0), -1 = O (slot 1)
  lastMove: {r: number; c: number} | null;
  winLine: Array<{r: number; c: number}>;
}

export interface BoardPiece {
  side: 0 | 1; // 0: White/Red (bottom), 1: Black (top)
  type: string; // chess: P R N B Q K | xiangqi: K A E R H C P
}

export interface ChessBoardState {
  board: Array<Array<BoardPiece | null>>; // 8x8
  variant?: ChessVariant;
  checksGiven?: [number, number];
  lastMove: {fromR: number; fromC: number; toR: number; toC: number} | null;
  inCheckSide: 0 | 1 | null;
  explosionAt?: {r: number; c: number; at: number} | null;
}

export interface XiangqiBoardState {
  board: Array<Array<BoardPiece | null>>; // 10x9
  lastMove: {fromR: number; fromC: number; toR: number; toC: number} | null;
}

export interface WordChainEntry {
  word: string;
  slot: 0 | 1;
  nickname: string;
  at: string;
}

export interface WordChainState {
  history: WordChainEntry[];
  requiredPrefix: string | null;
  turnDeadlineMs: number;
}

// --- CỜ CÁ NGỰA (LUDO 2-4 NGƯỜI) ---
export interface LudoState {
  activeSlots: RoomSlot[];
  /** Each slot has 4 horses. pos: -1 = barn, 0..39 = ring steps from player's start, 40..44 = home lane, 45 = finish */
  horses: Record<number, [number, number, number, number]>;
  dice: number | null;
  phase: 'roll' | 'move';
  movableHorseIds: number[];
  consecutiveSixes: number;
  lastAction: string;
}

// --- UNO (2-4 NGƯỜI) ---
export type UnoColor = 'red' | 'yellow' | 'green' | 'blue';
export type UnoCardKind =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4';

export interface UnoCard {
  id: string;
  color: UnoColor | 'wild';
  kind: UnoCardKind;
}

export interface UnoPublicState {
  activeSlots: RoomSlot[];
  direction: 1 | -1;
  currentColor: UnoColor;
  discardTop: UnoCard | null;
  deckCount: number;
  handCounts: Record<number, number>;
  myHand: UnoCard[];
  pendingDrawnCardId: string | null;
  unoAlertSlots: RoomSlot[];
  lastAction: string;
}

// --- THẬT HAY THÁCH (2-4 NGƯỜI) ---
export interface TruthOrDareHistoryItem {
  slot: RoomSlot;
  nickname: string;
  choice: 'truth' | 'dare';
  prompt: string;
  completed: boolean;
  at: string;
}

export interface TruthOrDareState {
  activeSlots: RoomSlot[];
  scores: Record<number, number>;
  phase: 'choose' | 'reveal';
  currentChoice: 'truth' | 'dare' | null;
  currentPrompt: string | null;
  round: number;
  maxRounds: number;
  history: TruthOrDareHistoryItem[];
  lastAction: string;
}

// --- SNAKE VS WORM (4-10 NGƯỜI REAL-TIME) ---
export interface SnakeArenaPlayer {
  slot: RoomSlot;
  nickname: string;
  color: string;
  accent: string;
  skinId?: string;
  effectId?: string;
  alive: boolean;
  score: number;
  length: number;
  boosting: boolean;
  angle: number;
  buffs?: ArenaPlayerBuffs;
  segments: Array<[number, number]>;
}

export interface SnakeArenaFood {
  id: number;
  x: number;
  y: number;
  r: number;
  color: string;
  value: number;
}

export interface SnakeArenaState {
  activeSlots: RoomSlot[];
  arenaW: number;
  arenaH: number;
  mapId?: ArenaMapId;
  obstacles?: ArenaObstacle[];
  hazardZones?: ArenaHazardZone[];
  visionRadius?: number;
  xpMult?: number;
  powerUps?: ArenaPowerUp[];
  projectiles?: ArenaProjectile[];
  remainingSec: number;
  players: Record<number, SnakeArenaPlayer>;
  food: SnakeArenaFood[];
  lastEvent: string;
}

// --- PAPER.IO ONLINE (4-10 NGƯỜI REAL-TIME) ---
export interface PaperIoPlayerState {
  slot: RoomSlot;
  nickname: string;
  color: string;
  dark: string;
  light: string;
  skinId?: string;
  effectId?: string;
  x: number;
  y: number;
  angle: number;
  alive: boolean;
  pct: number;
  kills: number;
  buffs?: ArenaPlayerBuffs;
  trail: Array<[number, number]>;
}

export interface PaperIoArenaState {
  activeSlots: RoomSlot[];
  gridSize: number;
  mapId?: ArenaMapId;
  obstacles?: ArenaObstacle[];
  hazardZones?: ArenaHazardZone[];
  visionRadius?: number;
  xpMult?: number;
  powerUps?: ArenaPowerUp[];
  projectiles?: ArenaProjectile[];
  remainingSec: number;
  /** Encoded RLE grid string: '0' empty, '1'..'a' = slot+1 */
  grid: string;
  players: Record<number, PaperIoPlayerState>;
  lastEvent: string;
}

// --- BLOCKY RACE 3D (2-10 NGƯỜI REAL-TIME: ĐUA XE 3D MARIO KART) ---
export type BlockyRaceItemKind = 'mushroom' | 'banana' | 'shell' | 'shield' | 'lightning';

export interface BlockyRaceKartState {
  slot: RoomSlot;
  nickname: string;
  color: string;
  dark: string;
  light: string;
  skinId?: string;
  effectId?: string;
  x: number;
  y: number;
  z: number;
  angle: number;
  speed: number;
  steer: number;
  drifting: boolean;
  driftDir: number; // -1 left, 0 none, 1 right
  driftCharge: number; // 0..2
  lap: number; // 1..totalLaps (or totalLaps+1 when finished)
  u: number; // 0..1 progress along lap
  progress: number; // continuous lap + u
  rank: number; // 1..N
  finished: boolean;
  finishTimeSec: number | null;
  item: BlockyRaceItemKind | null;
  boostSec: number;
  spinSec: number;
  shieldSec: number;
  tinySec: number;
  burnSec: number;
  mudSlowSec: number;
  bumpSeq?: number;
  bumpKind?: 'kart' | 'wall' | 'spin' | 'hazard';
  slipping?: boolean;
}

export interface BlockyRaceHazard {
  id: number;
  ownerSlot: RoomSlot;
  kind: 'banana';
  x: number;
  y: number;
  z: number;
}

export interface BlockyRaceProjectile {
  id: number;
  ownerSlot: RoomSlot;
  kind: 'shell';
  x: number;
  y: number;
  z: number;
  angle: number;
  u: number;
  targetSlot: RoomSlot | null;
}

export interface BlockyRaceState {
  activeSlots: RoomSlot[];
  mapId: ArenaMapId;
  totalLaps: number;
  countdownSec: number; // 3..0 countdown before GO
  elapsedSec: number;
  remainingSec: number;
  /** IDs of item boxes currently on respawn cooldown */
  disabledBoxIds: number[];
  karts: Record<number, BlockyRaceKartState>;
  hazards: BlockyRaceHazard[];
  projectiles: BlockyRaceProjectile[];
  lastEvent: string;
}

export type VoxelArmorType =
  | 'leather'
  | 'iron'
  | 'gold'
  | 'diamond'
  | 'netherite'
  | 'emerald';

export type VoxelFurnaceOre = 'iron' | 'gold' | 'sand' | 'clay' | 'debris';

export interface VoxelFurnaceState {
  cooking: boolean;
  oreType: VoxelFurnaceOre;
  smeltedCount: number;
}

export interface VoxelPlayerPose {
  slot: RoomSlot;
  nickname: string;
  color: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  blockType: number;
  placedCount?: number;
  armorType?: VoxelArmorType | null;
  sittingAt?: string | null;
}

export type VoxelWeatherKind = 'clear' | 'cloudy' | 'rain' | 'snow';

export interface VoxelCraftPublicState {
  activeSlots: RoomSlot[];
  mode: VoxelCraftMode;
  theme: string | null;
  /** Maximum build duration in seconds (900s = 15 minutes for battle, null for solo freebuild) */
  maxDurationSec: number | null;
  remainingSec: number | null;
  plotSize: number; // 80
  maxHeight: number; // 40
  /** Compact RLE string ("type:count,...") for instant client/server sync */
  blocksRle: string;
  /** Monotonic revision incremented only on block edits (prevents unnecessary rebuilds on pose/clock ticks) */
  rev: number;
  totalBlocks: number;
  /** 0..1 normalized world clock (0.25 = noon, 0.75 = midnight) */
  dayPhase: number;
  autoCycle: boolean;
  /** Server-driven automatic weather (cannot be manually changed by players) */
  weatherKind?: VoxelWeatherKind;
  /** World coordinates ("x,y,z") of currently open interactive doors, windows, trapdoors & lit bulbs */
  openKeys?: string[];
  /** Cardinal facing (0..3) per directional block coordinate "x,y,z" */
  blockFacings?: Record<string, number>;
  /** Interactive furnace states keyed by "x,y,z" */
  furnaceStates?: Record<string, VoxelFurnaceState>;
  /** Armor type mounted on each armor stand keyed by "x,y,z" */
  armorStands?: Record<string, VoxelArmorType | null>;
  players: Record<number, VoxelPlayerPose>;
  lastEvent: string;
}

export interface OnlineRoomState {
  code: string;
  name: string;
  gameType: OnlineGameType;
  visibility: RoomVisibility;
  hasPassword: boolean;
  maxPlayers: number;
  hostSlot: RoomSlot;
  status: 'waiting' | 'playing' | 'finished';
  players: Array<RoomPlayerInfo | null>;
  turn: RoomSlot;
  winner: RoomSlot | 'draw' | null;
  winReason: string | null;
  rematchVotes: RoomSlot[];
  chessVariant?: ChessVariant;
  arenaMapChoice?: ArenaMapChoice;
  werewolfVariant?: WerewolfVariant;
  werewolfRandomEvents?: boolean;
  voxelMode?: VoxelCraftMode;
  caro?: CaroState;
  chess?: ChessBoardState;
  xiangqi?: XiangqiBoardState;
  wordChain?: WordChainState;
  ludo?: LudoState;
  uno?: UnoPublicState;
  truthOrDare?: TruthOrDareState;
  snakeArena?: SnakeArenaState;
  paperIo?: PaperIoArenaState;
  blockyRace?: BlockyRaceState;
  werewolf?: WerewolfPublicState;
  explodingKittens?: ExplodingKittensPublicState;
  voxelCraft?: VoxelCraftPublicState;
  updatedAt: string;
}

export type FeedbackStatus = 'reviewing' | 'planned' | 'in_progress' | 'done';
export type FeedbackCategory = 'idea' | 'bug' | 'ui' | 'game';

export interface FeedbackItem {
  id: string;
  title: string;
  description: string;
  category: FeedbackCategory;
  authorNickname: string;
  status: FeedbackStatus | null;
  adminNote: string | null;
  upvotes: number;
  hasUpvoted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackPayload {
  items: FeedbackItem[];
  viewerNickname: string;
  counts: {
    all: number;
    reviewing: number;
    planned: number;
    in_progress: number;
    done: number;
    unreviewed: number;
  };
}

export interface ChangelogTreeNode {
  id: string;
  version: string;
  date: string;
  title: string;
  summary: string;
  highlights: string[];
  kind: 'feature' | 'games' | 'online' | 'design' | 'event' | 'ai-drop';
}


