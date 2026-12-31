import 'dotenv/config';
import express from 'express';
import type {NextFunction, Request, Response} from 'express';
import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {WebSocket, WebSocketServer} from 'ws';
import {handleZooDisconnect, handleZooMessage, type ZooSocketBinding} from './zooMultiplayerServer.ts';
import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';
import type {Schema} from '@google/genai';
import type {
  ArenaMapChoice,
  ChessVariant,
  OnlineGameType,
  RoomSlot,
  RoomVisibility,
  VoxelArmorType,
  VoxelCraftMode,
  VoxelFurnaceOre,
  WerewolfVariant,
} from './src/types/hub.ts';
import {
  VALID_CHESS_VARIANTS,
  VALID_ONLINE_GAMES,
  applyCaroMove,
  applyChessMove,
  applyWordChainMove,
  applyXiangqiMove,
  createPlayerToken,
  generateRoomCode,
  getActiveSlots,
  getMaxPlayersForGame,
  isArenaGame,
  hashRoomPassword,
  hashToken,
  isPartyGame,
  resetRoomGameState,
  toPublicRoomState,
  toRoomSummary,
  verifyPlayerToken,
  verifyRoomPassword,
} from './roomEngine.ts';
import type {InternalOnlineRoom} from './roomEngine.ts';
import {
  applyLudoMoveHorse,
  applyLudoRoll,
  applyTruthOrDareChoice,
  applyTruthOrDareResolve,
  applyUnoDrawCard,
  applyUnoPassTurn,
  applyUnoPlayCard,
  getNextSlot,
} from './partyRoomEngine.ts';
import {
  fireSnakeArrow,
  setSnakeArenaInput,
  stepSnakeArena,
  updateSnakeBotInputs,
} from './snakeWormEngine.ts';
import {
  firePaperIoArrow,
  setPaperIoInput,
  stepPaperIo,
  updatePaperIoBotInputs,
} from './paperIoEngine.ts';
import {
  setBlockyRaceControl,
  stepBlockyRace,
  updateBlockyRaceBotInputs,
  useBlockyRaceItem,
} from './blockyRaceEngine.ts';
import {getCompiledTrack, sampleTrackByU} from './src/data/blockyRaceTracks.ts';
import {
  applyWerewolfAction,
  stepWerewolfBots,
} from './werewolfEngine.ts';
import {
  applyEkDefuseInsert,
  applyEkDrawCard,
  applyEkPlayCard,
  stepEkBot,
} from './explodingKittensEngine.ts';
import {
  applyVoxelEdit,
  interactVoxelArmorStand,
  interactVoxelFurnace,
  resolveVoxelBattleWinner,
  stepVoxelFurnaces,
  stepVoxelWeather,
  syncVoxelSlots,
  toggleVoxelInteractive,
  updateVoxelPlayerPose,
} from './voxelCraftEngine.ts';
import {ARENA_MAP_IDS} from './src/data/shopItems.ts';
import {
  getBotName,
  pickCaroBotMove,
  pickChessBotMove,
  pickUnoBotAction,
  pickWordChainBotWord,
  pickXiangqiBotMove,
} from './botAi.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, '.data');
const STORE_PATH = path.join(DATA_DIR, 'ai-dev-updates.json');
const CONFIG_PATH = path.join(DATA_DIR, 'app-config.json');
const STREAK_PATH = path.join(DATA_DIR, 'ip-streaks.json'); // legacy path (read-only migration source)
// Protected dedicated vault directory — never wiped/reset by app updates or endpoints
const USER_VAULT_DIR = path.resolve(__dirname, '.protected_user_vault');
const VAULT_BACKUP_DIR = path.join(USER_VAULT_DIR, 'backups');
const VAULT_ACCOUNTS_PATH = path.join(USER_VAULT_DIR, 'accounts.json');
const VAULT_README_PATH = path.join(USER_VAULT_DIR, 'README_DO_NOT_MODIFY.md');
const CHALLENGES_PATH = path.join(DATA_DIR, 'challenges.json');
const FEEDBACK_PATH = path.join(DATA_DIR, 'feedback.json');

// Salted scrypt digest cho mật khẩu quản trị mặc định (không lưu chuỗi mật khẩu gốc trong mã nguồn)
const ADMIN_SALT = 'mochichill_admin_salt_2026';
const ADMIN_SCRYPT_HEX = '703395ee6f196200a6b653dea6db2b3c14140f719cb6d32f6a6872e430219fea';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

const VALID_GAME_IDS = [
  'squishy',
  'spinner',
  'pop-it',
  'bubble-wrap',
  'slime',
  'dalgona',
  'puzzles',
  'hydraulic',
  'soap-carving',
  'zen-chime',
  'transform-robot',
  'domino',
  'koi-pond',
  'crocodile',
  'dice-bowling',
  'chalkboard',
  'zen-sand',
  'water-sort',
  'nut-sort',
  'wood-screw',
  'flow-connect',
  'flower-petals',
  'fruit-knife',
  'woodworking',
  'fidget-shelf',
  'matcha-whisk',
  'boba-shake',
  'pottery-wheel',
  'fireworks-2027',
  'make-banh-mi',
  'fry-subjects',
] as const;

const GAME_CATALOG_BRIEF = [
  'squishy (Nặn Squishy Mochi, gấu, bánh mềm dẻo)',
  'spinner (Quay Fidget Spinner quán tính mượt)',
  'pop-it (Bấm bóng Pop It silicon tròn/trái tim/cầu vồng)',
  'bubble-wrap (Bóp xốp nổ từng ô & chuỗi liên hoàn)',
  'slime (Chọc, kéo dãn và trộn kim tuyến vào Slime ASMR)',
  'dalgona (Tách kẹo đường Dalgona giòn tan không vỡ)',
  'puzzles (Lắp ghép hình 3x3 và 4x4 các bức tranh hoạt hình)',
  'hydraulic (Máy ép thủy lực nghiền lon nước, thạch, pha lê)',
  'soap-carving (Cắt xà phòng ASMR từng lát sáp mịn)',
  'zen-chime (Gõ mõ gỗ, chuông xoay, chuông gió thiền)',
  'transform-robot (Robot biến hình qua lại giữa Người máy, Phi cơ và Khủng long Mecha)',
  'domino (Xếp hàng Domino và chạm đổ dây chuyền)',
  'koi-pond (Chạm mặt nước ao cá Koi tạo sóng lan tỏa thư giãn)',
  'crocodile (Cá sấu bấm răng hồi hộp vui nhộn)',
  'dice-bowling (Tung xúc xắc & ném Bowling đổ pin)',
  'chalkboard (Vẽ bảng phấn màu tự do)',
  'zen-sand (Cào cát Zen vẽ sóng tịnh tâm)',
  'water-sort (Phân loại nước màu trong ống nghiệm)',
  'nut-sort (Sắp xếp ốc vít màu sắc theo trục)',
  'wood-screw (Tháo ốc vít gỗ cho các thanh gỗ rơi xuống)',
  'flow-connect (Nối đường ống màu không cắt nhau)',
  'flower-petals (Bứt cánh hoa cúc thư giãn với lời chúc dịu êm)',
  'fruit-knife (Phóng dao chém Cam, Chanh, Xoài, Dưa hấu)',
  'woodworking (Tiện gỗ nghệ thuật trên máy quay)',
  'fidget-shelf (Kệ đồ chơi tí hon nhiều món nhấn gạt ASMR)',
  'matcha-whisk (Pha trà Matcha bằng chổi tre Chasen đánh bọt mịn thực tế)',
  'boba-shake (Pha trà sữa trân châu đường đen với đá viên, boba nảy vật lý & hút ống hút)',
  'pottery-wheel (Bàn xoay gốm đất sét thực tế nặn hình, tráng men & nung gốm)',
  'fireworks-2027 (Bắn pháo hoa Giao thừa Năm Mới 2027 giới hạn)',
  'make-banh-mi (Làm ổ bánh mì Việt Nam giòn rụm, chọn nhân, nướng lò & gói giấy kraft)',
  'fry-subjects (Chiên môn học giòn rụm kiểu karaage với chảo dầu sôi & ảnh tùy chọn)',
];

const VALID_THEMES = [
  'light',
  'soothing',
  'dark',
  'sakura',
  'winter',
  'lantern',
  'newyear-2027',
  'ai-daily',
] as const;

interface DailyDevUpdate {
  date: string;
  versionTag: string;
  title: string;
  summary: string;
  changelog: string[];
  dailyChallengeTitle: string;
  dailyChallengeGameId: string;
  dailyChallengeTarget: number;
  dailySkinName: string;
  dailySkinAccentHex: string;
  dailySkinBgHex: string;
  ambientSuggestion: 'rain' | 'waves' | 'off';
  relaxTip: string;
  generatedAt: string;
}

interface UpdateStore {
  updates: DailyDevUpdate[];
}

interface WebBackgroundSkin {
  id: string;
  imageDataUrl: string;
  name: string;
  opacity: number;
  blurPx: number;
  updatedAt: string;
}

interface EventQuest {
  id: string;
  label: string;
  gameId: string;
  target: number;
}

interface CustomEventRecord {
  id: string;
  title: string;
  badgeText: string;
  dateWindow: string;
  description: string;
  rewardTheme: string;
  rewardTitle: string;
  particlePalette: string[];
  accentHex: string;
  bgGradientClass: string;
  quests: EventQuest[];
  isCustom: boolean;
  createdAt: string;
}

interface AiAppUpdateRecord {
  id: string;
  version: string;
  promptUsed: string;
  headline: string;
  subheadline: string;
  announcementBanner: string;
  featuredGameId: string;
  accentHex: string;
  canvasHex: string;
  sparkleColors: string[];
  releaseNotes: string[];
  updatedAt: string;
}

interface AppConfigStore {
  backgroundSkin?: WebBackgroundSkin | null;
  backgroundSkins: WebBackgroundSkin[];
  activeBackgroundSkinId: string | null;
  customEvents: CustomEventRecord[];
  aiAppUpdate?: AiAppUpdateRecord | null;
  aiAppUpdates: AiAppUpdateRecord[];
  activeAiUpdateId: string | null;
  competitionEndsAt?: string;
}

const loginAttempts = new Map<string, {count: number; resetAt: number}>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
}

function readStore(): UpdateStore {
  try {
    if (!fs.existsSync(STORE_PATH)) return {updates: []};
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as UpdateStore;
    return Array.isArray(parsed.updates) ? parsed : {updates: []};
  } catch {
    return {updates: []};
  }
}

function writeStore(store: UpdateStore): void {
  ensureDataDir();
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

function readAppConfig(): AppConfigStore {
  try {
    if (!fs.existsSync(CONFIG_PATH)) {
      return {
        backgroundSkins: [],
        activeBackgroundSkinId: null,
        customEvents: [],
        aiAppUpdates: [],
        activeAiUpdateId: null,
      };
    }
    const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AppConfigStore>;

    let backgroundSkins = Array.isArray(parsed.backgroundSkins) ? parsed.backgroundSkins : [];
    let activeBackgroundSkinId = parsed.activeBackgroundSkinId ?? null;
    if (backgroundSkins.length === 0 && parsed.backgroundSkin) {
      const legacy = {
        ...parsed.backgroundSkin,
        id: parsed.backgroundSkin.id || 'bg-legacy',
      };
      backgroundSkins = [legacy];
      activeBackgroundSkinId = legacy.id;
    }

    let aiAppUpdates = Array.isArray(parsed.aiAppUpdates) ? parsed.aiAppUpdates : [];
    let activeAiUpdateId = parsed.activeAiUpdateId ?? null;
    if (aiAppUpdates.length === 0 && parsed.aiAppUpdate) {
      const legacy = {
        ...parsed.aiAppUpdate,
        id: parsed.aiAppUpdate.id || 'ai-legacy',
      };
      aiAppUpdates = [legacy];
      activeAiUpdateId = legacy.id;
    }

    return {
      backgroundSkins,
      activeBackgroundSkinId,
      customEvents: Array.isArray(parsed.customEvents) ? parsed.customEvents : [],
      aiAppUpdates,
      activeAiUpdateId,
      competitionEndsAt:
        typeof parsed.competitionEndsAt === 'string' && parsed.competitionEndsAt
          ? parsed.competitionEndsAt
          : DEFAULT_COMPETITION_ENDS_AT,
    };
  } catch {
    return {
      backgroundSkins: [],
      activeBackgroundSkinId: null,
      customEvents: [],
      aiAppUpdates: [],
      activeAiUpdateId: null,
      competitionEndsAt: DEFAULT_COMPETITION_ENDS_AT,
    };
  }
}

function writeAppConfig(cfg: AppConfigStore): void {
  ensureDataDir();
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf-8');
}

interface IpCompanionRecord {
  ipKey: string;
  maskedIp: string;
  nickname: string;
  streakDays: number;
  totalDays: number;
  lastCheckInDate: string | null;
  historyDates: string[];
  competitionScore: number;
  activePrizeBgId: string | null;
  updatedAt: string;
}

interface IpStreakStore {
  records: Record<string, IpCompanionRecord>;
}

const DEFAULT_COMPETITION_ENDS_AT = '2027-01-15T16:59:59.000Z';

function getCompetitionDeadlineState(): {competitionEndsAt: string; competitionEnded: boolean} {
  const cfg = readAppConfig();
  const iso =
    typeof cfg.competitionEndsAt === 'string' && !Number.isNaN(new Date(cfg.competitionEndsAt).getTime())
      ? cfg.competitionEndsAt
      : DEFAULT_COMPETITION_ENDS_AT;
  const endsMs = new Date(iso).getTime();
  return {
    competitionEndsAt: iso,
    competitionEnded: Date.now() >= endsMs,
  };
}

function ensureUserVaultDir(): void {
  try {
    if (!fs.existsSync(USER_VAULT_DIR)) {
      fs.mkdirSync(USER_VAULT_DIR, {recursive: true, mode: 0o700});
    }
    if (!fs.existsSync(VAULT_BACKUP_DIR)) {
      fs.mkdirSync(VAULT_BACKUP_DIR, {recursive: true, mode: 0o700});
    }
    if (!fs.existsSync(VAULT_README_PATH)) {
      const readme = [
        '# KHO LƯU TRỮ TÀI KHOẢN NGƯỜI DÙNG ĐƯỢC BẢO VỆ',
        '',
        'Thư mục này lưu toàn bộ tài khoản, chuỗi ngày đồng hành, biệt danh và điểm bảng xếp hạng.',
        'KHÔNG ĐƯỢC xóa, chỉnh sửa, ghi đè hoặc đưa vào bản cập nhật ứng dụng.',
        'Mọi thao tác ghi đều thực hiện theo cơ chế gộp an toàn (merge-only) + atomic write + backup tự động.',
        '',
      ].join('\n');
      fs.writeFileSync(VAULT_README_PATH, readme, {encoding: 'utf-8', mode: 0o600});
    }
  } catch {
    // Fallback silently if OS restricts chmod/mode flags
  }
}

function readJsonRecordsSafe(filePath: string): Record<string, IpCompanionRecord> {
  try {
    if (!fs.existsSync(filePath)) return {};
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<IpStreakStore>;
    return parsed && typeof parsed.records === 'object' && parsed.records !== null
      ? parsed.records
      : {};
  } catch {
    return {};
  }
}

function readStreakStore(): IpStreakStore {
  ensureUserVaultDir();
  const vaultRecords = readJsonRecordsSafe(VAULT_ACCOUNTS_PATH);
  let merged = {...vaultRecords};
  let migrated = false;

  // Non-destructive one-way migration from legacy .data/ip-streaks.json (never overwrites existing vault accounts)
  const legacyRecords = readJsonRecordsSafe(STREAK_PATH);
  for (const [ip, rec] of Object.entries(legacyRecords)) {
    if (!(ip in merged) && rec && typeof rec === 'object') {
      merged[ip] = rec;
      migrated = true;
    }
  }

  // Fallback recovery from rolling backup if vault file was somehow missing/corrupt
  if (Object.keys(merged).length === 0) {
    const latestBackup = readJsonRecordsSafe(path.join(VAULT_BACKUP_DIR, 'accounts.latest.json'));
    if (Object.keys(latestBackup).length > 0) {
      merged = {...latestBackup};
      migrated = true;
    }
  }

  if (migrated) {
    try {
      writeStreakStore({records: merged});
    } catch {
      // keep merged data in memory if write fails
    }
  }
  return {records: merged};
}

function writeStreakStore(store: IpStreakStore): void {
  ensureUserVaultDir();
  // Merge-only guard: never accidentally drop existing vault accounts during concurrent writes/updates
  const existing = readJsonRecordsSafe(VAULT_ACCOUNTS_PATH);
  const protectedRecords: Record<string, IpCompanionRecord> = {...existing};
  for (const [key, val] of Object.entries(store.records)) {
    if (val && typeof val === 'object') {
      protectedRecords[key] = val;
    }
  }

  const serialized = JSON.stringify(
    {
      vaultVersion: 1,
      updatedAt: new Date().toISOString(),
      records: protectedRecords,
    },
    null,
    2,
  );

  // Rolling backups before updating primary vault file
  try {
    const latestBackupPath = path.join(VAULT_BACKUP_DIR, 'accounts.latest.json');
    if (fs.existsSync(VAULT_ACCOUNTS_PATH)) {
      fs.copyFileSync(VAULT_ACCOUNTS_PATH, latestBackupPath);
      const dayKey = new Date().toISOString().slice(0, 10);
      const dailyBackupPath = path.join(VAULT_BACKUP_DIR, `accounts-${dayKey}.json`);
      if (!fs.existsSync(dailyBackupPath)) {
        fs.copyFileSync(VAULT_ACCOUNTS_PATH, dailyBackupPath);
      }
    }
  } catch {
    // non-fatal backup warning
  }

  // Atomic write (temp file -> rename) to prevent corruption on crash/update
  const tmpPath = `${VAULT_ACCOUNTS_PATH}.tmp`;
  fs.writeFileSync(tmpPath, serialized, {encoding: 'utf-8', mode: 0o600});
  fs.renameSync(tmpPath, VAULT_ACCOUNTS_PATH);
}

function getClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  let raw = '';
  if (typeof xff === 'string' && xff.trim()) {
    raw = xff.split(',')[0].trim();
  } else if (Array.isArray(xff) && xff.length > 0) {
    raw = String(xff[0]).split(',')[0].trim();
  } else {
    raw = req.ip || req.socket.remoteAddress || '127.0.0.1';
  }
  if (raw.startsWith('::ffff:')) {
    raw = raw.slice(7);
  }
  if (raw === '::1') raw = '127.0.0.1';
  return raw || '127.0.0.1';
}

function maskIpAddress(ip: string): string {
  if (ip.includes('.')) {
    const parts = ip.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.xxx.${parts[3]}`;
    }
  }
  if (ip.includes(':')) {
    const parts = ip.split(':').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]}:${parts[1]}:xxx:${parts[parts.length - 1]}`;
    }
  }
  return 'IP-Thiet-Bi';
}

function getPreviousDateStr(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return '';
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function resolveClientDate(raw: unknown): string {
  const s = String(raw || '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : getClientDateFallback();
}

function computeUnlockedRewards(rank: number, score: number, competitionEnded: boolean): string[] {
  if (!competitionEnded || score <= 0) return [];
  if (rank === 1) return ['prize-1'];
  if (rank === 2) return ['prize-2'];
  if (rank === 3) return ['prize-3'];
  return [];
}

function getOrInitIpRecord(store: IpStreakStore, ip: string): IpCompanionRecord {
  const existing = store.records[ip];
  if (existing) return existing;
  const suffix = crypto.createHash('sha256').update(ip).digest('hex').slice(0, 4).toUpperCase();
  const created: IpCompanionRecord = {
    ipKey: ip,
    maskedIp: maskIpAddress(ip),
    nickname: `Bạn Chill #${suffix}`,
    streakDays: 0,
    totalDays: 0,
    lastCheckInDate: null,
    historyDates: [],
    competitionScore: 0,
    activePrizeBgId: null,
    updatedAt: new Date().toISOString(),
  };
  store.records[ip] = created;
  return created;
}

function buildStreakCompetitionPayload(store: IpStreakStore, ip: string, dateStr: string) {
  const rec = getOrInitIpRecord(store, ip);
  const yesterday = getPreviousDateStr(dateStr);
  const checkedInToday = rec.lastCheckInDate === dateStr;
  const effectiveStreak =
    rec.lastCheckInDate === dateStr || (yesterday && rec.lastCheckInDate === yesterday)
      ? rec.streakDays
      : 0;

  const sortedRealPlayers = Object.values(store.records)
    .map((r) => ({
      id: `ip-${crypto.createHash('sha1').update(r.ipKey).digest('hex').slice(0, 8)}`,
      nickname: r.nickname,
      score: r.competitionScore,
      streakDays: r.streakDays,
      isSelf: r.ipKey === ip,
      updatedAt: r.updatedAt,
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.streakDays !== a.streakDays) return b.streakDays - a.streakDays;
      if (a.isSelf !== b.isSelf) return a.isSelf ? -1 : 1;
      return a.updatedAt.localeCompare(b.updatedAt);
    });

  const selfIdx = sortedRealPlayers.findIndex((e) => e.isSelf);
  const rank = selfIdx >= 0 ? selfIdx + 1 : sortedRealPlayers.length;
  const {competitionEndsAt, competitionEnded} = getCompetitionDeadlineState();
  const unlockedRewards = computeUnlockedRewards(rank, rec.competitionScore, competitionEnded);
  const safeActivePrizeBgId =
    rec.activePrizeBgId && unlockedRewards.includes(rec.activePrizeBgId) ? rec.activePrizeBgId : null;

  return {
    maskedIp: rec.maskedIp,
    nickname: rec.nickname,
    streakDays: effectiveStreak,
    totalDays: rec.totalDays,
    lastCheckInDate: rec.lastCheckInDate,
    historyDates: rec.historyDates.slice(-14),
    checkedInToday,
    competitionScore: rec.competitionScore,
    rank,
    unlockedRewards,
    activePrizeBgId: safeActivePrizeBgId,
    competitionEndsAt,
    competitionEnded,
    leaderboard: sortedRealPlayers.slice(0, 20).map(({updatedAt: _u, ...entry}) => entry),
  };
}

type ChallengeGameMode =
  | 'bubble-blitz'
  | 'reaction-bell'
  | 'matcha-foam'
  | 'fruit-slice'
  | 'boat-race'
  | 'tree-climb'
  | 'camping-cozy'
  | 'farm-fish';

const VALID_CHALLENGE_MODES: readonly ChallengeGameMode[] = [
  'bubble-blitz',
  'reaction-bell',
  'matcha-foam',
  'fruit-slice',
  'boat-race',
  'tree-climb',
  'camping-cozy',
  'farm-fish',
];

interface ChallengeStoredRecord {
  code: string;
  mode: ChallengeGameMode;
  visibility?: 'public' | 'private';
  passwordSalt?: string | null;
  passwordHash?: string | null;
  creatorIp: string;
  creatorNickname: string;
  creatorScore: number | null;
  opponentIp: string | null;
  opponentNickname: string | null;
  opponentScore: number | null;
  status: 'open' | 'completed';
  winner: 'creator' | 'opponent' | 'draw' | null;
  createdAt: string;
  completedAt: string | null;
}

interface ChallengeStore {
  challenges: ChallengeStoredRecord[];
}

function readChallengeStore(): ChallengeStore {
  try {
    if (!fs.existsSync(CHALLENGES_PATH)) return {challenges: []};
    const raw = fs.readFileSync(CHALLENGES_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<ChallengeStore>;
    return parsed && Array.isArray(parsed.challenges) ? {challenges: parsed.challenges} : {challenges: []};
  } catch {
    return {challenges: []};
  }
}

function writeChallengeStore(store: ChallengeStore): void {
  ensureDataDir();
  const trimmed = store.challenges.slice(0, 120);
  fs.writeFileSync(CHALLENGES_PATH, JSON.stringify({challenges: trimmed}, null, 2), 'utf-8');
}

function generateChallengeCode(existing: ChallengeStoredRecord[]): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const used = new Set(existing.map((c) => c.code));
  for (let attempt = 0; attempt < 40; attempt++) {
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += chars[crypto.randomInt(0, chars.length)];
    }
    const code = `MC-${suffix}`;
    if (!used.has(code)) return code;
  }
  return `MC-${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function finalizeChallengeMatch(
  target: ChallengeStoredRecord,
  streakStore: IpStreakStore,
): void {
  if (target.creatorScore === null || target.opponentScore === null || !target.opponentIp) return;
  target.status = 'completed';
  target.completedAt = new Date().toISOString();

  const creatorRec = getOrInitIpRecord(streakStore, target.creatorIp);
  const oppRec = getOrInitIpRecord(streakStore, target.opponentIp);

  if (target.opponentScore > target.creatorScore) {
    target.winner = 'opponent';
    oppRec.competitionScore += 35;
    oppRec.updatedAt = new Date().toISOString();
  } else if (target.opponentScore < target.creatorScore) {
    target.winner = 'creator';
    creatorRec.competitionScore += 35;
    creatorRec.updatedAt = new Date().toISOString();
  } else {
    target.winner = 'draw';
    oppRec.competitionScore += 15;
    oppRec.updatedAt = new Date().toISOString();
    creatorRec.competitionScore += 15;
    creatorRec.updatedAt = new Date().toISOString();
  }
}

function toPublicChallenge(c: ChallengeStoredRecord, viewerIp: string) {
  const isCreator = c.creatorIp === viewerIp;
  const isOpponent = c.opponentIp === viewerIp;
  const visibility: 'public' | 'private' = c.visibility === 'private' ? 'private' : 'public';
  const hasPassword = Boolean(c.passwordHash);
  return {
    code: c.code,
    mode: c.mode,
    visibility,
    hasPassword,
    creatorNickname: c.creatorNickname,
    creatorScore: c.creatorScore,
    opponentNickname: c.opponentNickname,
    opponentScore: c.opponentScore,
    status: c.status,
    winner: c.winner,
    createdAt: c.createdAt,
    completedAt: c.completedAt,
    isCreator,
    isOpponent,
    canAccept: c.status === 'open' && !isCreator && c.opponentScore === null,
    canCancel: c.status === 'open' && isCreator && c.opponentScore === null,
    canSubmitCreatorScore: c.status === 'open' && isCreator && c.creatorScore === null,
    waitingForCreator: c.status === 'open' && c.opponentScore !== null && c.creatorScore === null,
  };
}

function buildChallengesPayload(store: ChallengeStore, viewerIp: string, streakStore: IpStreakStore) {
  const rec = getOrInitIpRecord(streakStore, viewerIp);
  let wins = 0;
  let losses = 0;
  let draws = 0;

  for (const c of store.challenges) {
    if (c.status !== 'completed') continue;
    const isCreator = c.creatorIp === viewerIp;
    const isOpponent = c.opponentIp === viewerIp;
    if (!isCreator && !isOpponent) continue;
    if (c.winner === 'draw') {
      draws += 1;
    } else if ((c.winner === 'creator' && isCreator) || (c.winner === 'opponent' && isOpponent)) {
      wins += 1;
    } else {
      losses += 1;
    }
  }

  const openChallenges = store.challenges
    .filter((c) => {
      if (c.status !== 'open') return false;
      const isPrivate = c.visibility === 'private';
      return !isPrivate || c.creatorIp === viewerIp || c.opponentIp === viewerIp;
    })
    .slice(0, 30)
    .map((c) => toPublicChallenge(c, viewerIp));

  const recentMatches = store.challenges
    .filter((c) => {
      if (c.status !== 'completed') return false;
      const isPrivate = c.visibility === 'private';
      return !isPrivate || c.creatorIp === viewerIp || c.opponentIp === viewerIp;
    })
    .slice(0, 20)
    .map((c) => toPublicChallenge(c, viewerIp));

  return {
    viewerNickname: rec.nickname,
    viewerMaskedIp: rec.maskedIp,
    stats: {wins, losses, draws},
    openChallenges,
    recentMatches,
  };
}

function buildPublicConfig(cfg: AppConfigStore, store: UpdateStore) {
  const backgroundSkin = cfg.activeBackgroundSkinId
    ? cfg.backgroundSkins.find((s) => s.id === cfg.activeBackgroundSkinId) ?? null
    : null;
  const aiAppUpdate = cfg.activeAiUpdateId
    ? cfg.aiAppUpdates.find((u) => u.id === cfg.activeAiUpdateId) ?? null
    : null;

  return {
    backgroundSkin,
    backgroundSkins: cfg.backgroundSkins,
    activeBackgroundSkinId: cfg.activeBackgroundSkinId,
    customEvents: cfg.customEvents,
    aiAppUpdate,
    aiAppUpdates: cfg.aiAppUpdates,
    activeAiUpdateId: cfg.activeAiUpdateId,
    dailyUpdates: store.updates.slice(0, 7),
  };
}

function verifyAdminPasscode(input: string): boolean {
  if (!input || input.length > 64) return false;
  const customEnv = process.env.ADMIN_PASSCODE?.trim();
  if (customEnv) {
    const a = crypto.createHash('sha256').update(input).digest();
    const b = crypto.createHash('sha256').update(customEnv).digest();
    if (crypto.timingSafeEqual(a, b)) return true;
  }
  const derived = crypto.scryptSync(input, ADMIN_SALT, 32);
  const expected = Buffer.from(ADMIN_SCRYPT_HEX, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function signAdminToken(): {token: string; expiresAt: string} {
  const exp = Date.now() + TOKEN_TTL_MS;
  const payload = Buffer.from(JSON.stringify({role: 'admin', exp})).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return {token: `${payload}.${sig}`, expiresAt: new Date(exp).toISOString()};
}

function verifyAdminToken(token: string): {valid: boolean; exp?: number} {
  const parts = token.split('.');
  if (parts.length !== 2) return {valid: false};
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return {valid: false};
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    if (parsed.role !== 'admin' || !parsed.exp || Date.now() > parsed.exp) {
      return {valid: false};
    }
    return {valid: true, exp: parsed.exp};
  } catch {
    return {valid: false};
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const check = verifyAdminToken(token);
  if (!check.valid) {
    res.status(401).json({error: 'Phiên đăng nhập quản trị đã hết hạn hoặc không hợp lệ.'});
    return;
  }
  next();
}

function sanitizeHex(val: unknown, fallback: string): string {
  const s = String(val || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback;
}

function sanitizeGameId(val: unknown, fallback: string): string {
  const s = String(val || '').trim();
  return (VALID_GAME_IDS as readonly string[]).includes(s) ? s : fallback;
}

function isSafeRasterDataUrl(value: string): boolean {
  if (value.length > 2_600_000) return false;
  return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value);
}

class GeminiUpstreamError extends Error {
  httpStatus: number;
  constructor(httpStatus: number, message: string) {
    super(message);
    this.httpStatus = httpStatus;
  }
}

function createAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new GeminiUpstreamError(
      503,
      'GEMINI_API_KEY chưa được cấu hình trong Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractErrorDetails(err: unknown): {
  status: number;
  rawMsg: string;
  isTransient: boolean;
  isAuthError: boolean;
} {
  const rawMsg = err instanceof Error ? err.message : String(err || '');
  const lower = rawMsg.toLowerCase();

  let status = Number((err as {status?: number; code?: number})?.status || (err as {code?: number})?.code || 0);
  if (!status && rawMsg.includes('{')) {
    try {
      const start = rawMsg.indexOf('{');
      const parsed = JSON.parse(rawMsg.slice(start)) as {error?: {code?: number; status?: string}};
      if (parsed?.error?.code) status = Number(parsed.error.code);
    } catch {
      // ignore
    }
  }

  const isAuthError =
    status === 401 ||
    status === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid');

  const isTransient =
    status === 503 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 504 ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('resource_exhausted') ||
    lower.includes('etimedout') ||
    lower.includes('econnreset');

  return {status: status || 500, rawMsg, isTransient, isAuthError};
}

function formatGeminiError(err: unknown): GeminiUpstreamError {
  if (err instanceof GeminiUpstreamError) return err;
  const {status, rawMsg, isTransient, isAuthError} = extractErrorDetails(err) as {
    status: number;
    rawMsg: string;
    isTransient: boolean;
    isAuthError: boolean;
  };
  const lower = rawMsg.toLowerCase();

  if (isAuthError) {
    return new GeminiUpstreamError(
      403,
      'API key Gemini chưa hợp lệ hoặc chưa đủ quyền. Vui lòng kiểm tra mục Settings > Secrets.',
    );
  }
  if (status === 429 || lower.includes('resource_exhausted')) {
    return new GeminiUpstreamError(
      429,
      'Hệ thống AI đang giới hạn lượt gọi tạm thời (429). Vui lòng đợi một lát rồi thử lại.',
    );
  }
  if (status === 503 || lower.includes('unavailable') || lower.includes('high demand')) {
    return new GeminiUpstreamError(
      503,
      'Hệ thống AI hiện đang bận đột xuất (503). Vui lòng thử lại sau ít giây hoặc kiểm tra khóa API trong Settings > Secrets.',
    );
  }
  if (isTransient) {
    return new GeminiUpstreamError(
      503,
      'Kết nối tới máy chủ AI bị gián đoạn tạm thời. Vui lòng thử lại sau giây lát.',
    );
  }
  return new GeminiUpstreamError(status >= 400 && status < 600 ? status : 500, 'Không thể xử lý yêu cầu AI lúc này.');
}

async function generateJsonWithRetry(
  ai: GoogleGenAI,
  contents: string,
  responseSchema: Schema,
): Promise<Record<string, unknown>> {
  const attempts: Array<{model: string; thinkingLevel: ThinkingLevel; delayMs: number}> = [
    {model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayMs: 0},
    {model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 250},
    {model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayMs: 900},
    {model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL, delayMs: 1400},
  ];

  let lastErr: unknown = null;

  for (const step of attempts) {
    if (step.delayMs > 0) {
      await sleep(step.delayMs + Math.floor(Math.random() * 250));
    }
    try {
      const response = await ai.models.generateContent({
        model: step.model,
        contents,
        config: {
          responseMimeType: 'application/json',
          responseSchema,
          thinkingConfig: {thinkingLevel: step.thinkingLevel},
        },
      });
      let rawText = (response.text ?? '{}').trim();
      if (rawText.startsWith('```')) {
        rawText = rawText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
      }
      return JSON.parse(rawText || '{}') as Record<string, unknown>;
    } catch (err) {
      lastErr = err;
      const details = extractErrorDetails(err) as {status: number; rawMsg: string; isAuthError?: boolean};
      console.warn(`[Gemini retry] model=${step.model} status=${details.status}: ${details.rawMsg.slice(0, 180)}`);
      if (details.isAuthError) {
        throw formatGeminiError(err);
      }
    }
  }

  throw formatGeminiError(lastErr);
}

function getClientDateFallback(): string {
  return new Date().toISOString().slice(0, 10);
}

function getNextMidnightIso(dateStr: string): string {
  const base = new Date(`${dateStr}T00:00:00.000Z`);
  if (Number.isNaN(base.getTime())) {
    return new Date(Date.now() + 86400000).toISOString();
  }
  base.setUTCDate(base.getUTCDate() + 1);
  return base.toISOString();
}

function getSeasonLabel(dateStr: string): string {
  const month = Number(dateStr.split('-')[1] || 12);
  if (month === 12 || month === 1) return 'Mùa Đông Tuyết Rơi & Giáng Sinh';
  if (month === 2 || month === 3) return 'Mùa Xuân Hoa Anh Đào & Tết';
  if (month >= 4 && month <= 7) return 'Mùa Hè Bãi Biển & Gió Mát';
  return 'Mùa Thu Trăng Rằm & Đèn Lồng';
}

async function generateDailyDevDrop(
  targetDate: string,
  focusCategory?: string,
): Promise<DailyDevUpdate> {
  const ai = createAiClient();
  const seasonLabel = getSeasonLabel(targetDate);
  const focusHint = focusCategory
    ? `Hãy ưu tiên nhóm trải nghiệm "${focusCategory}".`
    : 'Hãy chọn trò chơi phù hợp với không khí hôm nay.';

  const prompt = [
    `Bạn là "MochiBot AI Dev" — kỹ sư phát triển tính năng hằng ngày cho ứng dụng thư giãn MochiChill Relax Hub.`,
    `Hôm nay là ngày ${targetDate} (${seasonLabel}). ${focusHint}`,
    `Danh sách gameId hợp lệ duy nhất được dùng: ${VALID_GAME_IDS.join(', ')}.`,
    `Hãy thiết kế 1 bản cập nhật tính năng hằng ngày (Daily Drop) thật sáng tạo, ngắn gọn, dễ thương bằng tiếng Việt:`,
    `- title: Tên gói cập nhật hôm nay (dưới 50 ký tự).`,
    `- summary: Mô tả ngắn 1-2 câu về tinh chỉnh thư giãn hôm nay.`,
    `- changelog: Đúng 3 gạch đầu dòng ngắn gọn mô tả tính năng/cải tiến mới trong ngày.`,
    `- dailyChallengeTitle: Tên nhiệm vụ thư giãn trong ngày (dưới 48 ký tự).`,
    `- dailyChallengeGameId: Chọn đúng 1 id từ danh sách gameId hợp lệ.`,
    `- dailyChallengeTarget: Số lần tương tác hợp lý để hoàn thành (từ 3 đến 20).`,
    `- dailySkinName: Tên bộ skin màu giới hạn trong ngày.`,
    `- dailySkinAccentHex: Mã màu hex dịu mắt nổi bật (ví dụ "#0EA5E9").`,
    `- dailySkinBgHex: Mã màu nền pastel thật nhẹ hài hòa với chữ tối (ví dụ "#F0F9FF").`,
    `- ambientSuggestion: Chọn 1 trong 3 giá trị: "rain", "waves", hoặc "off".`,
    `- relaxTip: 1 lời khuyên hít thở / thư giãn ngắn gọn 1 câu.`,
  ].join('\n');

  const parsed = await generateJsonWithRetry(ai, prompt, {
    type: Type.OBJECT,
    properties: {
      title: {type: Type.STRING},
      summary: {type: Type.STRING},
      changelog: {type: Type.ARRAY, items: {type: Type.STRING}},
      dailyChallengeTitle: {type: Type.STRING},
      dailyChallengeGameId: {type: Type.STRING},
      dailyChallengeTarget: {type: Type.INTEGER},
      dailySkinName: {type: Type.STRING},
      dailySkinAccentHex: {type: Type.STRING},
      dailySkinBgHex: {type: Type.STRING},
      ambientSuggestion: {type: Type.STRING},
      relaxTip: {type: Type.STRING},
    },
    required: [
      'title',
      'summary',
      'changelog',
      'dailyChallengeTitle',
      'dailyChallengeGameId',
      'dailyChallengeTarget',
      'dailySkinName',
      'dailySkinAccentHex',
      'dailySkinBgHex',
      'ambientSuggestion',
      'relaxTip',
    ],
  });
  const safeGameId = sanitizeGameId(parsed.dailyChallengeGameId, 'pop-it');
  const rawAmbient = String(parsed.ambientSuggestion || 'rain');
  const safeAmbient: 'rain' | 'waves' | 'off' =
    rawAmbient === 'waves' || rawAmbient === 'off' ? rawAmbient : 'rain';

  return {
    date: targetDate,
    versionTag: `Daily-${targetDate.replace(/-/g, '.')}`,
    title: String(parsed.title || 'Bản cập nhật Thư Giãn Hôm Nay'),
    summary: String(parsed.summary || 'Tối ưu nhịp chạm xúc giác và phối màu dịu mắt mới trong ngày.'),
    changelog: Array.isArray(parsed.changelog)
      ? parsed.changelog.slice(0, 4).map((x) => String(x))
      : ['Cập nhật sắc thái hạt lấp lánh mới', 'Mở khóa skin màu ngày mới', 'Thêm thử thách chill 24h'],
    dailyChallengeTitle: String(parsed.dailyChallengeTitle || 'Thư giãn nhẹ nhàng cùng trò chơi hôm nay'),
    dailyChallengeGameId: safeGameId,
    dailyChallengeTarget: Math.max(3, Math.min(25, Number(parsed.dailyChallengeTarget) || 8)),
    dailySkinName: String(parsed.dailySkinName || 'Bầu Trời Mochi'),
    dailySkinAccentHex: sanitizeHex(parsed.dailySkinAccentHex, '#0EA5E9'),
    dailySkinBgHex: sanitizeHex(parsed.dailySkinBgHex, '#F0F9FF'),
    ambientSuggestion: safeAmbient,
    relaxTip: String(parsed.relaxTip || 'Hít vào thật sâu 4 giây, giữ nhẹ và thở ra êm ái.'),
    generatedAt: new Date().toISOString(),
  };
}

async function generateAdminAppUpdate(instruction: string): Promise<AiAppUpdateRecord> {
  const ai = createAiClient();
  const prompt = [
    `Bạn là AI Kỹ sư Giao diện & Trải nghiệm của ứng dụng MochiChill Relax Hub.`,
    `Quản trị viên yêu cầu cập nhật trực tiếp toàn bộ ứng dụng với chỉ thị sau: "${instruction}"`,
    `Danh sách gameId hợp lệ: ${VALID_GAME_IDS.join(', ')}.`,
    `Hãy xuất bản cấu hình cập nhật mới nhất cho trang chủ và hệ thống màu sắc bằng tiếng Việt:`,
    `- version: Mã phiên bản ngắn gọn (ví dụ "v2.4 · Mùa Sao Băng").`,
    `- headline: Tiêu đề Hero trang chủ mới (tối đa 65 ký tự, ấm áp, thu hút).`,
    `- subheadline: Mô tả Hero mới (1-2 câu ngắn gọn dưới 140 ký tự).`,
    `- announcementBanner: Thông báo nổi bật gắn trên Hub (dưới 100 ký tự).`,
    `- featuredGameId: Chọn đúng 1 gameId phù hợp nhất với yêu cầu cập nhật.`,
    `- accentHex: Mã màu nhấn chính hex phù hợp chủ đề (ví dụ "#EC4899", "#0EA5E9", "#10B981").`,
    `- canvasHex: Mã màu nền pastel dịu mắt hài hòa chữ tối (ví dụ "#FDF2F8", "#F0F9FF", "#ECFDF5").`,
    `- sparkleColors: Mảng đúng 4 mã màu hex rực rỡ cho hiệu ứng hạt lấp lánh.`,
    `- releaseNotes: Mảng đúng 3 dòng ghi chú bản phát hành mới.`,
  ].join('\n');

  const parsed = await generateJsonWithRetry(ai, prompt, {
    type: Type.OBJECT,
    properties: {
      version: {type: Type.STRING},
      headline: {type: Type.STRING},
      subheadline: {type: Type.STRING},
      announcementBanner: {type: Type.STRING},
      featuredGameId: {type: Type.STRING},
      accentHex: {type: Type.STRING},
      canvasHex: {type: Type.STRING},
      sparkleColors: {type: Type.ARRAY, items: {type: Type.STRING}},
      releaseNotes: {type: Type.ARRAY, items: {type: Type.STRING}},
    },
    required: [
      'version',
      'headline',
      'subheadline',
      'announcementBanner',
      'featuredGameId',
      'accentHex',
      'canvasHex',
      'sparkleColors',
      'releaseNotes',
    ],
  });
  const safeGame = sanitizeGameId(parsed.featuredGameId, 'squishy');
  const rawSparkles = Array.isArray(parsed.sparkleColors) ? parsed.sparkleColors : [];
  const safeSparkles = rawSparkles.slice(0, 5).map((c) => sanitizeHex(c, '#38BDF8'));

  return {
    id: `ai-${Date.now().toString(36)}`,
    version: String(parsed.version || 'v2.4 · AI Live').slice(0, 48),
    promptUsed: instruction.slice(0, 240),
    headline: String(parsed.headline || 'MochiChill Relax Hub — Phiên Bản AI Mới').slice(0, 90),
    subheadline: String(
      parsed.subheadline || 'Không gian giải tỏa căng thẳng vừa được AI tinh chỉnh sắc thái và trải nghiệm.',
    ).slice(0, 180),
    announcementBanner: String(parsed.announcementBanner || 'Bản cập nhật AI mới vừa ra mắt!').slice(0, 120),
    featuredGameId: safeGame,
    accentHex: sanitizeHex(parsed.accentHex, '#0EA5E9'),
    canvasHex: sanitizeHex(parsed.canvasHex, '#F4F9FC'),
    sparkleColors: safeSparkles.length >= 2 ? safeSparkles : ['#38BDF8', '#F472B6', '#FBBF24', '#34D399'],
    releaseNotes: Array.isArray(parsed.releaseNotes)
      ? parsed.releaseNotes.slice(0, 4).map((x) => String(x).slice(0, 140))
      : ['Cập nhật sắc thái giao diện mới', 'Tối ưu gợi ý trò chơi nổi bật', 'Làm mới hiệu ứng hạt lấp lánh'],
    updatedAt: new Date().toISOString(),
  };
}

async function generateCatChatReply(
  messages: Array<{role: 'user' | 'cat'; text: string}>,
): Promise<{
  reply: string;
  recommendedGameId?: string;
  mood: 'happy' | 'chill' | 'purr' | 'playful';
}> {
  const ai = createAiClient();
  const transcript = messages
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Bạn' : 'MochiChill'}: ${m.text}`)
    .join('\n');

  const prompt = [
    `Bạn là "Mèo MochiChill" — chú mèo mập trắng dễ thương sống tại màn hình chính của ứng dụng thư giãn MochiChill Relax Hub.`,
    `Tính cách: ấm áp, dịu dàng, hài hước nhẹ nhàng, thỉnh thoảng kêu "meo~" hoặc "grừ grừ~" tự nhiên, trả lời ngắn gọn 1-3 câu bằng tiếng Việt.`,
    `Khi người dùng thấy căng thẳng, buồn, mất ngủ hoặc hỏi gợi ý trò chơi, hãy chọn 1 recommendedGameId phù hợp nhất từ danh sách:`,
    GAME_CATALOG_BRIEF.join('; '),
    `Nếu không cần gợi ý trò chơi cụ thể thì để recommendedGameId rỗng "".`,
    `Lịch sử trò chuyện gần đây:`,
    transcript,
    `Hãy trả lời tiếp lời người dùng với vai Mèo MochiChill.`,
  ].join('\n');

  const parsed = await generateJsonWithRetry(ai, prompt, {
    type: Type.OBJECT,
    properties: {
      reply: {type: Type.STRING},
      recommendedGameId: {type: Type.STRING},
      mood: {type: Type.STRING},
    },
    required: ['reply', 'mood'],
  });
  const rawGame = String(parsed.recommendedGameId || '').trim();
  const safeGame = (VALID_GAME_IDS as readonly string[]).includes(rawGame) ? rawGame : undefined;
  const rawMood = String(parsed.mood || 'chill');
  const safeMood: 'happy' | 'chill' | 'purr' | 'playful' =
    rawMood === 'happy' || rawMood === 'purr' || rawMood === 'playful' ? rawMood : 'chill';

  return {
    reply: String(parsed.reply || 'Meo~ Hôm nay bạn có mệt không? Mochi ở đây cuộn tròn nghe bạn kể nè.'),
    recommendedGameId: safeGame,
    mood: safeMood,
  };
}

function parseQuestsInput(
  rawQuests: unknown,
  fallbackIdPrefix: string,
): EventQuest[] {
  const list = Array.isArray(rawQuests) ? rawQuests.slice(0, 3) : [];
  const safeQuests: EventQuest[] = list
    .map((q, idx) => {
      const item = (q || {}) as {id?: unknown; label?: unknown; gameId?: unknown; target?: unknown};
      const safeGId = sanitizeGameId(item.gameId, 'pop-it');
      const label = String(item.label || `Chơi thử thách ${idx + 1}`).trim().slice(0, 80);
      const target = Math.max(1, Math.min(50, Math.round(Number(item.target) || 5)));
      return {
        id: String(item.id || `${fallbackIdPrefix}-${idx}`),
        label,
        gameId: safeGId,
        target,
      };
    })
    .filter((q) => q.label.length > 0);

  if (safeQuests.length === 0) {
    safeQuests.push({
      id: `${fallbackIdPrefix}-0`,
      label: 'Chơi 8 lượt Pop It hoặc Squishy thư giãn',
      gameId: 'pop-it',
      target: 8,
    });
  }
  return safeQuests;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({limit: '4mb'}));

  app.get('/healthz', (_req, res) => {
    res.status(200).json({status: 'ok'});
  });

  // Ngày đồng hành (Streaks) & Cuộc thi 2027 lưu theo địa chỉ IP thiết bị
  app.get('/api/streak', (req, res) => {
    const ip = getClientIp(req);
    const dateStr = resolveClientDate(req.query.date);
    const store = readStreakStore();
    const hadRecord = Boolean(store.records[ip]);
    const payload = buildStreakCompetitionPayload(store, ip, dateStr);
    if (!hadRecord) writeStreakStore(store);
    res.json(payload);
  });

  // Live Widget JSON endpoint (for real iOS Scriptable / Android KWGT / desktop widgets)
  app.get('/api/widget/streak', (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    const ip = getClientIp(req);
    const dateStr = resolveClientDate(req.query.date);
    const store = readStreakStore();
    const hadRecord = Boolean(store.records[ip]);
    const payload = buildStreakCompetitionPayload(store, ip, dateStr);
    if (!hadRecord) writeStreakStore(store);

    const historySet = new Set(payload.historyDates ?? []);
    const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    const baseDate = new Date(`${dateStr}T12:00:00Z`);
    const last7Days: Array<{date: string; label: string; done: boolean}> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(baseDate.getTime() - i * 86400000);
      const ds = d.toISOString().slice(0, 10);
      last7Days.push({
        date: ds,
        label: dayNames[d.getUTCDay()],
        done: historySet.has(ds) || (ds === dateStr && payload.checkedInToday),
      });
    }

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    res.json({
      app: 'MochiChill',
      streakDays: payload.streakDays,
      checkedInToday: payload.checkedInToday,
      statusLabel: payload.checkedInToday ? 'Đã điểm danh hôm nay' : 'Chưa điểm danh hôm nay',
      rank: payload.rank,
      competitionScore: payload.competitionScore,
      totalDays: payload.totalDays,
      last7Days,
      widgetUrl: `${baseUrl}/?view=widget`,
      updatedAt: new Date().toISOString(),
    });
  });

  // Live Adaptive Card data endpoint for W3C/Edge PWA Widgets
  app.get('/api/widget/adaptive-card', (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    const ip = getClientIp(req);
    const dateStr = resolveClientDate(req.query.date);
    const store = readStreakStore();
    const hadRecord = Boolean(store.records[ip]);
    const payload = buildStreakCompetitionPayload(store, ip, dateStr);
    if (!hadRecord) writeStreakStore(store);
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    res.json({
      streakLabel: `${payload.streakDays} ngày`,
      rankLabel: `Hạng #${payload.rank}`,
      statusLabel: payload.checkedInToday ? 'Đã điểm danh' : 'Chờ điểm danh',
      summaryLine: `${payload.competitionScore} điểm mùa 2027 · Tổng ${payload.totalDays} ngày đồng hành.`,
      actionUrl: `${baseUrl}/?view=widget`,
    });
  });

  app.post('/api/streak/checkin', (req, res) => {
    const ip = getClientIp(req);
    const body = (req.body || {}) as {date?: unknown};
    const dateStr = resolveClientDate(body.date);
    const yesterday = getPreviousDateStr(dateStr);

    const store = readStreakStore();
    const rec = getOrInitIpRecord(store, ip);

    if (rec.lastCheckInDate !== dateStr) {
      rec.streakDays = rec.lastCheckInDate === yesterday ? rec.streakDays + 1 : 1;
      rec.totalDays += 1;
      rec.lastCheckInDate = dateStr;
      if (!rec.historyDates.includes(dateStr)) {
        rec.historyDates = [...rec.historyDates, dateStr].slice(-30);
      }
      rec.competitionScore += 25;
      rec.updatedAt = new Date().toISOString();
      writeStreakStore(store);
    }

    res.json(buildStreakCompetitionPayload(store, ip, dateStr));
  });

  app.post('/api/competition/score', (req, res) => {
    const ip = getClientIp(req);
    const body = (req.body || {}) as {points?: unknown; date?: unknown};
    const dateStr = resolveClientDate(body.date);
    const pts = Math.max(0, Math.min(60, Math.round(Number(body.points) || 0)));

    const store = readStreakStore();
    const rec = getOrInitIpRecord(store, ip);
    if (pts > 0) {
      rec.competitionScore += pts;
      rec.updatedAt = new Date().toISOString();
      writeStreakStore(store);
    }

    res.json(buildStreakCompetitionPayload(store, ip, dateStr));
  });

  app.post('/api/competition/profile', (req, res) => {
    const ip = getClientIp(req);
    const body = (req.body || {}) as {
      nickname?: unknown;
      activePrizeBgId?: unknown;
      date?: unknown;
    };
    const dateStr = resolveClientDate(body.date);
    const store = readStreakStore();
    const rec = getOrInitIpRecord(store, ip);

    if (typeof body.nickname === 'string') {
      const cleanName = body.nickname.trim().slice(0, 28);
      if (cleanName.length >= 2) {
        rec.nickname = cleanName;
      }
    }
    if (body.activePrizeBgId === null || typeof body.activePrizeBgId === 'string') {
      const val = body.activePrizeBgId;
      if (val === null) {
        rec.activePrizeBgId = null;
      } else if (val === 'prize-1' || val === 'prize-2' || val === 'prize-3') {
        const snapshot = buildStreakCompetitionPayload(store, ip, dateStr);
        if (!snapshot.competitionEnded) {
          res.status(403).json({
            error: 'Cuộc thi chưa kết thúc. Phần thưởng chỉ được nhận khi hết thời gian thi!',
          });
          return;
        }
        if (!snapshot.unlockedRewards.includes(val)) {
          res.status(403).json({
            error: 'Thứ hạng của bạn không tương ứng với phần thưởng này.',
          });
          return;
        }
        rec.activePrizeBgId = val;
      }
    }
    rec.updatedAt = new Date().toISOString();
    writeStreakStore(store);

    res.json(buildStreakCompetitionPayload(store, ip, dateStr));
  });

  const challengeJoinAttempts = new Map<string, {count: number; resetAt: number}>();

  // Đấu trường Thách đấu 1v1 người chơi thật theo IP (TUYỆT ĐỐI KHÔNG BOT)
  app.get('/api/challenges', (req, res) => {
    const ip = getClientIp(req);
    const challengeStore = readChallengeStore();
    const streakStore = readStreakStore();
    const hadRecord = Boolean(streakStore.records[ip]);
    const payload = buildChallengesPayload(challengeStore, ip, streakStore);
    if (!hadRecord) writeStreakStore(streakStore);
    res.json(payload);
  });

  app.post('/api/challenges', (req, res) => {
    const ip = getClientIp(req);
    const body = (req.body || {}) as {
      mode?: unknown;
      score?: unknown;
      nickname?: unknown;
      visibility?: unknown;
      password?: unknown;
    };
    const rawMode = String(body.mode || '') as ChallengeGameMode;
    if (!VALID_CHALLENGE_MODES.includes(rawMode)) {
      res.status(400).json({error: 'Chế độ thách đấu không hợp lệ.'});
      return;
    }

    const visibility: 'public' | 'private' =
      body.visibility === 'private' ? 'private' : 'public';
    const rawPass = typeof body.password === 'string' ? body.password.trim() : '';
    if (rawPass.length > 32) {
      res.status(400).json({error: 'Mật khẩu phòng tối đa 32 ký tự.'});
      return;
    }
    const passHash =
      visibility === 'private' && rawPass.length > 0 ? hashRoomPassword(rawPass) : null;

    // Cho phép tạo mã phòng ngay trước khi chơi (score bỏ trống hoặc null)
    const hasScore = body.score !== undefined && body.score !== null && body.score !== '';
    let creatorScore: number | null = null;
    if (hasScore) {
      const parsed = Math.max(0, Math.min(999, Math.round(Number(body.score) || 0)));
      if (parsed <= 0) {
        res.status(400).json({error: 'Bạn cần đạt ít nhất 1 điểm để gửi điểm thách đấu.'});
        return;
      }
      creatorScore = parsed;
    }

    const streakStore = readStreakStore();
    const rec = getOrInitIpRecord(streakStore, ip);
    if (typeof body.nickname === 'string') {
      const cleanName = body.nickname.trim().slice(0, 28);
      if (cleanName.length >= 2) {
        rec.nickname = cleanName;
        rec.updatedAt = new Date().toISOString();
      }
    }
    writeStreakStore(streakStore);

    const challengeStore = readChallengeStore();
    const openCountByIp = challengeStore.challenges.filter(
      (c) => c.status === 'open' && c.creatorIp === ip,
    ).length;
    if (openCountByIp >= 8) {
      res.status(400).json({error: 'Bạn đang có 8 phòng thách đấu chờ. Hãy huỷ bớt trước khi tạo thêm.'});
      return;
    }

    const code = generateChallengeCode(challengeStore.challenges);
    const created: ChallengeStoredRecord = {
      code,
      mode: rawMode,
      visibility,
      passwordSalt: passHash ? passHash.salt : null,
      passwordHash: passHash ? passHash.hash : null,
      creatorIp: ip,
      creatorNickname: rec.nickname,
      creatorScore,
      opponentIp: null,
      opponentNickname: null,
      opponentScore: null,
      status: 'open',
      winner: null,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    challengeStore.challenges.unshift(created);
    writeChallengeStore(challengeStore);

    res.status(201).json({
      challenge: toPublicChallenge(created, ip),
      state: buildChallengesPayload(challengeStore, ip, streakStore),
    });
  });

  app.post('/api/challenges/:code/lookup', (req, res) => {
    const ip = getClientIp(req);
    const now = Date.now();
    const attempt = challengeJoinAttempts.get(ip);
    if (attempt && now < attempt.resetAt && attempt.count >= 10) {
      res.status(429).json({error: 'Bạn nhập sai mật khẩu quá nhiều lần. Vui lòng đợi 5 phút.'});
      return;
    }

    const code = String(req.params.code || '').trim().toUpperCase();
    const body = (req.body || {}) as {password?: unknown};
    const rawPass = typeof body.password === 'string' ? body.password.trim() : '';

    const challengeStore = readChallengeStore();
    const target = challengeStore.challenges.find((c) => c.code === code);
    if (!target) {
      res.status(404).json({error: 'Không tìm thấy phòng thách đấu có mã này.'});
      return;
    }

    const isCreator = target.creatorIp === ip;
    if (!isCreator && target.passwordHash) {
      if (!rawPass) {
        res.status(403).json({
          error: 'Phòng thách đấu này có mật khẩu. Vui lòng nhập mật khẩu để vào phòng.',
          needsPassword: true,
          mode: target.mode,
          code: target.code,
          creatorNickname: target.creatorNickname,
        });
        return;
      }
      if (!verifyRoomPassword(rawPass, target.passwordSalt || null, target.passwordHash)) {
        const cur =
          attempt && now < attempt.resetAt ? attempt : {count: 0, resetAt: now + 5 * 60 * 1000};
        cur.count += 1;
        challengeJoinAttempts.set(ip, cur);
        res.status(403).json({
          error: 'Mật khẩu phòng thách đấu không chính xác.',
          needsPassword: true,
          mode: target.mode,
          code: target.code,
          creatorNickname: target.creatorNickname,
        });
        return;
      }
      challengeJoinAttempts.delete(ip);
    }

    res.json({challenge: toPublicChallenge(target, ip)});
  });

  app.post('/api/challenges/:code/creator-score', (req, res) => {
    const ip = getClientIp(req);
    const code = String(req.params.code || '').trim().toUpperCase();
    const body = (req.body || {}) as {score?: unknown; nickname?: unknown; date?: unknown};
    const score = Math.max(0, Math.min(999, Math.round(Number(body.score) || 0)));
    const dateStr = resolveClientDate(body.date);

    const challengeStore = readChallengeStore();
    const target = challengeStore.challenges.find((c) => c.code === code);
    if (!target) {
      res.status(404).json({error: 'Không tìm thấy mã phòng thách đấu này.'});
      return;
    }
    if (target.creatorIp !== ip) {
      res.status(403).json({error: 'Chỉ chủ phòng mới có thể ghi điểm lượt chủ phòng.'});
      return;
    }
    if (target.status !== 'open' || target.creatorScore !== null) {
      res.status(409).json({error: 'Lượt chơi của chủ phòng đã được ghi nhận trước đó.'});
      return;
    }

    const streakStore = readStreakStore();
    const creatorRec = getOrInitIpRecord(streakStore, ip);
    if (typeof body.nickname === 'string') {
      const cleanName = body.nickname.trim().slice(0, 28);
      if (cleanName.length >= 2) {
        creatorRec.nickname = cleanName;
      }
    }
    creatorRec.updatedAt = new Date().toISOString();

    target.creatorNickname = creatorRec.nickname;
    target.creatorScore = score;

    let streakState = undefined;
    if (target.opponentScore !== null && target.opponentIp) {
      finalizeChallengeMatch(target, streakStore);
      streakState = buildStreakCompetitionPayload(streakStore, ip, dateStr);
    }

    writeStreakStore(streakStore);
    writeChallengeStore(challengeStore);

    res.json({
      challenge: toPublicChallenge(target, ip),
      state: buildChallengesPayload(challengeStore, ip, streakStore),
      streakState,
    });
  });

  app.post('/api/challenges/:code/accept', (req, res) => {
    const ip = getClientIp(req);
    const now = Date.now();
    const attempt = challengeJoinAttempts.get(ip);
    if (attempt && now < attempt.resetAt && attempt.count >= 10) {
      res.status(429).json({error: 'Bạn nhập sai mật khẩu quá nhiều lần. Vui lòng đợi 5 phút.'});
      return;
    }

    const code = String(req.params.code || '').trim().toUpperCase();
    const body = (req.body || {}) as {
      score?: unknown;
      nickname?: unknown;
      date?: unknown;
      password?: unknown;
    };
    const score = Math.max(0, Math.min(999, Math.round(Number(body.score) || 0)));
    const dateStr = resolveClientDate(body.date);
    const rawPass = typeof body.password === 'string' ? body.password.trim() : '';

    const challengeStore = readChallengeStore();
    const target = challengeStore.challenges.find((c) => c.code === code);
    if (!target) {
      res.status(404).json({error: 'Không tìm thấy mã thách đấu này.'});
      return;
    }
    if (target.status !== 'open' || target.opponentScore !== null) {
      res.status(409).json({error: 'Lời thách đấu này đã có người tham gia trước đó.'});
      return;
    }
    if (target.creatorIp === ip) {
      res.status(400).json({error: 'Bạn không thể tự nhận lời thách đấu của chính mình. Hãy chia sẻ mã cho bạn bè!'});
      return;
    }

    if (target.passwordHash) {
      if (!verifyRoomPassword(rawPass, target.passwordSalt || null, target.passwordHash)) {
        const cur =
          attempt && now < attempt.resetAt ? attempt : {count: 0, resetAt: now + 5 * 60 * 1000};
        cur.count += 1;
        challengeJoinAttempts.set(ip, cur);
        res.status(403).json({
          error: rawPass ? 'Mật khẩu phòng không chính xác.' : 'Phòng này yêu cầu mật khẩu.',
          needsPassword: true,
        });
        return;
      }
      challengeJoinAttempts.delete(ip);
    }

    const streakStore = readStreakStore();
    const oppRec = getOrInitIpRecord(streakStore, ip);
    if (typeof body.nickname === 'string') {
      const cleanName = body.nickname.trim().slice(0, 28);
      if (cleanName.length >= 2) {
        oppRec.nickname = cleanName;
      }
    }
    oppRec.updatedAt = new Date().toISOString();

    target.opponentIp = ip;
    target.opponentNickname = oppRec.nickname;
    target.opponentScore = score;

    let streakState = undefined;
    if (target.creatorScore !== null) {
      finalizeChallengeMatch(target, streakStore);
      streakState = buildStreakCompetitionPayload(streakStore, ip, dateStr);
    }

    writeStreakStore(streakStore);
    writeChallengeStore(challengeStore);

    res.json({
      challenge: toPublicChallenge(target, ip),
      state: buildChallengesPayload(challengeStore, ip, streakStore),
      streakState,
    });
  });

  app.delete('/api/challenges/:code', (req, res) => {
    const ip = getClientIp(req);
    const code = String(req.params.code || '').trim().toUpperCase();
    const challengeStore = readChallengeStore();
    const idx = challengeStore.challenges.findIndex((c) => c.code === code);
    if (idx === -1) {
      res.status(404).json({error: 'Không tìm thấy mã thách đấu.'});
      return;
    }
    const target = challengeStore.challenges[idx];
    if (target.creatorIp !== ip) {
      res.status(403).json({error: 'Chỉ người tạo lời thách đấu mới có thể huỷ.'});
      return;
    }
    if (target.status !== 'open' || target.opponentScore !== null) {
      res.status(409).json({error: 'Không thể huỷ phòng thách đấu đã có đối thủ hoặc đã hoàn thành.'});
      return;
    }
    challengeStore.challenges.splice(idx, 1);
    writeChallengeStore(challengeStore);

    const streakStore = readStreakStore();
    res.json(buildChallengesPayload(challengeStore, ip, streakStore));
  });

  // --- HỆ THỐNG GÓP Ý NGƯỜI DÙNG & TICK TRẠNG THÁI QUẢN TRỊ VIÊN ---
  type FeedbackStatus = 'reviewing' | 'planned' | 'in_progress' | 'done';
  type FeedbackCategory = 'idea' | 'bug' | 'ui' | 'game';
  const VALID_FEEDBACK_STATUSES: readonly FeedbackStatus[] = [
    'reviewing',
    'planned',
    'in_progress',
    'done',
  ];
  const VALID_FEEDBACK_CATEGORIES: readonly FeedbackCategory[] = ['idea', 'bug', 'ui', 'game'];

  interface FeedbackStoredItem {
    id: string;
    title: string;
    description: string;
    category: FeedbackCategory;
    authorIp: string;
    authorNickname: string;
    status: FeedbackStatus | null;
    adminNote: string | null;
    upvoterIps: string[];
    createdAt: string;
    updatedAt: string;
  }

  interface FeedbackStore {
    items: FeedbackStoredItem[];
  }

  const feedbackRateMap = new Map<string, {count: number; resetAt: number}>();

  const readFeedbackStore = (): FeedbackStore => {
    try {
      if (!fs.existsSync(FEEDBACK_PATH)) return {items: []};
      const raw = fs.readFileSync(FEEDBACK_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<FeedbackStore>;
      return parsed && Array.isArray(parsed.items) ? {items: parsed.items} : {items: []};
    } catch {
      return {items: []};
    }
  };

  const writeFeedbackStore = (store: FeedbackStore): void => {
    ensureDataDir();
    fs.writeFileSync(
      FEEDBACK_PATH,
      JSON.stringify({items: store.items.slice(0, 200)}, null, 2),
      'utf-8',
    );
  };

  const buildFeedbackPayload = (store: FeedbackStore, viewerIp: string) => {
    const streakStore = readStreakStore();
    const viewerRec = getOrInitIpRecord(streakStore, viewerIp);
    const counts = {
      all: store.items.length,
      reviewing: 0,
      planned: 0,
      in_progress: 0,
      done: 0,
      unreviewed: 0,
    };
    const items = store.items.map((it) => {
      if (it.status === 'reviewing') counts.reviewing += 1;
      else if (it.status === 'planned') counts.planned += 1;
      else if (it.status === 'in_progress') counts.in_progress += 1;
      else if (it.status === 'done') counts.done += 1;
      else counts.unreviewed += 1;
      return {
        id: it.id,
        title: it.title,
        description: it.description,
        category: it.category,
        authorNickname: it.authorNickname,
        status: it.status,
        adminNote: it.adminNote,
        upvotes: it.upvoterIps.length,
        hasUpvoted: it.upvoterIps.includes(viewerIp),
        createdAt: it.createdAt,
        updatedAt: it.updatedAt,
      };
    });
    return {items, viewerNickname: viewerRec.nickname, counts};
  };

  app.get('/api/feedback', (req, res) => {
    const ip = getClientIp(req);
    const store = readFeedbackStore();
    res.json(buildFeedbackPayload(store, ip));
  });

  app.post('/api/feedback', (req, res) => {
    const ip = getClientIp(req);
    const now = Date.now();
    const rl = feedbackRateMap.get(ip);
    if (rl && now < rl.resetAt && rl.count >= 8) {
      res.status(429).json({error: 'Bạn đã gửi góp ý quá nhanh. Vui lòng thử lại sau ít phút.'});
      return;
    }

    const body = (req.body || {}) as {
      title?: unknown;
      description?: unknown;
      category?: unknown;
      nickname?: unknown;
    };
    const title = String(body.title || '').trim().slice(0, 90);
    const description = String(body.description || '').trim().slice(0, 800);
    const category = VALID_FEEDBACK_CATEGORIES.includes(body.category as FeedbackCategory)
      ? (body.category as FeedbackCategory)
      : 'idea';

    if (title.length < 3) {
      res.status(400).json({error: 'Tiêu đề góp ý cần ít nhất 3 ký tự.'});
      return;
    }
    if (description.length < 6) {
      res.status(400).json({error: 'Mô tả góp ý cần ít nhất 6 ký tự.'});
      return;
    }

    const curRl = rl && now < rl.resetAt ? rl : {count: 0, resetAt: now + 10 * 60 * 1000};
    curRl.count += 1;
    feedbackRateMap.set(ip, curRl);

    const streakStore = readStreakStore();
    const rec = getOrInitIpRecord(streakStore, ip);
    if (typeof body.nickname === 'string') {
      const cleanName = body.nickname.trim().slice(0, 28);
      if (cleanName.length >= 2) {
        rec.nickname = cleanName;
        rec.updatedAt = new Date().toISOString();
        writeStreakStore(streakStore);
      }
    }

    const store = readFeedbackStore();
    const iso = new Date().toISOString();
    const newItem: FeedbackStoredItem = {
      id: `fb-${crypto.randomBytes(6).toString('hex')}`,
      title,
      description,
      category,
      authorIp: ip,
      authorNickname: rec.nickname,
      status: null,
      adminNote: null,
      upvoterIps: [ip],
      createdAt: iso,
      updatedAt: iso,
    };
    store.items.unshift(newItem);
    writeFeedbackStore(store);

    res.status(201).json(buildFeedbackPayload(store, ip));
  });

  app.post('/api/feedback/:id/upvote', (req, res) => {
    const ip = getClientIp(req);
    const id = String(req.params.id || '').trim();
    const store = readFeedbackStore();
    const target = store.items.find((it) => it.id === id);
    if (!target) {
      res.status(404).json({error: 'Không tìm thấy góp ý này.'});
      return;
    }
    const existingIdx = target.upvoterIps.indexOf(ip);
    if (existingIdx >= 0) {
      target.upvoterIps.splice(existingIdx, 1);
    } else {
      target.upvoterIps.push(ip);
    }
    target.updatedAt = new Date().toISOString();
    writeFeedbackStore(store);
    res.json(buildFeedbackPayload(store, ip));
  });

  app.patch('/api/feedback/:id/status', requireAdmin, (req, res) => {
    const ip = getClientIp(req);
    const id = String(req.params.id || '').trim();
    const body = (req.body || {}) as {status?: unknown; adminNote?: unknown};
    const store = readFeedbackStore();
    const target = store.items.find((it) => it.id === id);
    if (!target) {
      res.status(404).json({error: 'Không tìm thấy góp ý này.'});
      return;
    }

    if (body.status === null || body.status === '') {
      target.status = null;
    } else if (
      typeof body.status === 'string' &&
      VALID_FEEDBACK_STATUSES.includes(body.status as FeedbackStatus)
    ) {
      target.status = body.status as FeedbackStatus;
    } else if (body.status !== undefined) {
      res.status(400).json({error: 'Trạng thái không hợp lệ.'});
      return;
    }

    if (body.adminNote !== undefined) {
      const note = typeof body.adminNote === 'string' ? body.adminNote.trim().slice(0, 300) : '';
      target.adminNote = note.length > 0 ? note : null;
    }

    target.updatedAt = new Date().toISOString();
    writeFeedbackStore(store);
    res.json(buildFeedbackPayload(store, ip));
  });

  app.delete('/api/feedback/:id', requireAdmin, (req, res) => {
    const ip = getClientIp(req);
    const id = String(req.params.id || '').trim();
    const store = readFeedbackStore();
    const idx = store.items.findIndex((it) => it.id === id);
    if (idx === -1) {
      res.status(404).json({error: 'Không tìm thấy góp ý này.'});
      return;
    }
    store.items.splice(idx, 1);
    writeFeedbackStore(store);
    res.json(buildFeedbackPayload(store, ip));
  });

  // Cấu hình công khai cho mọi người dùng sử dụng ngoài Hub
  app.get('/api/public/config', (_req, res) => {
    const cfg = readAppConfig();
    const store = readStore();
    res.json(buildPublicConfig(cfg, store));
  });

  // Đăng nhập quản trị viên (mật khẩu mặc định 13032016 được xác thực qua scrypt hash phía server)
  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'local';
    const now = Date.now();
    const record = loginAttempts.get(ip);
    if (record && now < record.resetAt && record.count >= 8) {
      res.status(429).json({error: 'Bạn đã thử sai quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.'});
      return;
    }

    const passcode = String((req.body as {passcode?: unknown})?.passcode || '').trim();
    if (!verifyAdminPasscode(passcode)) {
      const nextCount = record && now < record.resetAt ? record.count + 1 : 1;
      loginAttempts.set(ip, {count: nextCount, resetAt: now + 5 * 60 * 1000});
      res.status(401).json({error: 'Mật khẩu quản trị chưa đúng.'});
      return;
    }

    loginAttempts.delete(ip);
    const session = signAdminToken();
    res.json(session);
  });

  app.get('/api/admin/verify', requireAdmin, (_req, res) => {
    res.json({ok: true});
  });

  // AI Dev Hằng Ngày — tạo/sửa/xóa bởi Quản trị viên, bản phát hành được đẩy ra cho mọi người dùng
  app.get('/api/ai-dev/daily', requireAdmin, async (req, res) => {
    const dateParam =
      typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : getClientDateFallback();

    const store = readStore();
    const existing = store.updates.find((u) => u.date === dateParam);

    if (existing) {
      res.json({
        current: existing,
        history: store.updates.slice(0, 7),
        nextUpdateAt: getNextMidnightIso(dateParam),
        autoUpdatedToday: false,
      });
      return;
    }

    try {
      const fresh = await generateDailyDevDrop(dateParam);
      const updated = [fresh, ...store.updates.filter((u) => u.date !== dateParam)].slice(0, 14);
      writeStore({updates: updated});
      res.json({
        current: fresh,
        history: updated.slice(0, 7),
        nextUpdateAt: getNextMidnightIso(dateParam),
        autoUpdatedToday: true,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.httpStatus).json({
        error: formatted.message,
        history: store.updates.slice(0, 7),
        nextUpdateAt: getNextMidnightIso(dateParam),
      });
    }
  });

  app.post('/api/ai-dev/generate', requireAdmin, async (req, res) => {
    const body = (req.body || {}) as {date?: string; focusCategory?: string};
    const dateStr =
      typeof body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
        ? body.date
        : getClientDateFallback();

    try {
      const fresh = await generateDailyDevDrop(dateStr, body.focusCategory);
      const store = readStore();
      const updated = [fresh, ...store.updates.filter((u) => u.date !== dateStr)].slice(0, 14);
      writeStore({updates: updated});
      res.json({
        current: fresh,
        history: updated.slice(0, 7),
        nextUpdateAt: getNextMidnightIso(dateStr),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.httpStatus).json({error: formatted.message});
    }
  });

  // Quản trị: Chỉnh sửa bản cập nhật Dev AI đã đăng
  app.put('/api/ai-dev/:date', requireAdmin, (req, res) => {
    const dateParam = String(req.params.date || '');
    const store = readStore();
    const idx = store.updates.findIndex((u) => u.date === dateParam);
    if (idx === -1) {
      res.status(404).json({error: 'Không tìm thấy bản cập nhật Dev AI để chỉnh sửa.'});
      return;
    }

    const body = (req.body || {}) as Partial<DailyDevUpdate>;
    const prev = store.updates[idx];
    const nextAmbient: 'rain' | 'waves' | 'off' =
      body.ambientSuggestion === 'waves' || body.ambientSuggestion === 'off'
        ? body.ambientSuggestion
        : body.ambientSuggestion === 'rain'
          ? 'rain'
          : prev.ambientSuggestion;

    const updatedItem: DailyDevUpdate = {
      ...prev,
      title: String(body.title ?? prev.title).trim().slice(0, 80) || prev.title,
      summary: String(body.summary ?? prev.summary).trim().slice(0, 240) || prev.summary,
      changelog: Array.isArray(body.changelog)
        ? body.changelog.slice(0, 4).map((x) => String(x).trim().slice(0, 140)).filter(Boolean)
        : prev.changelog,
      dailyChallengeTitle:
        String(body.dailyChallengeTitle ?? prev.dailyChallengeTitle).trim().slice(0, 80) ||
        prev.dailyChallengeTitle,
      dailyChallengeGameId: sanitizeGameId(body.dailyChallengeGameId, prev.dailyChallengeGameId),
      dailyChallengeTarget: Math.max(
        1,
        Math.min(50, Math.round(Number(body.dailyChallengeTarget) || prev.dailyChallengeTarget)),
      ),
      dailySkinName: String(body.dailySkinName ?? prev.dailySkinName).trim().slice(0, 60) || prev.dailySkinName,
      dailySkinAccentHex: sanitizeHex(body.dailySkinAccentHex, prev.dailySkinAccentHex),
      dailySkinBgHex: sanitizeHex(body.dailySkinBgHex, prev.dailySkinBgHex),
      ambientSuggestion: nextAmbient,
      relaxTip: String(body.relaxTip ?? prev.relaxTip).trim().slice(0, 160) || prev.relaxTip,
      generatedAt: new Date().toISOString(),
    };

    const nextUpdates = [...store.updates];
    nextUpdates[idx] = updatedItem;
    writeStore({updates: nextUpdates});
    res.json({
      current: nextUpdates[0] ?? null,
      updatedItem,
      history: nextUpdates.slice(0, 7),
    });
  });

  // Quản trị: Xóa bản cập nhật Dev AI đã đăng
  app.delete('/api/ai-dev/:date', requireAdmin, (req, res) => {
    const dateParam = String(req.params.date || '');
    const store = readStore();
    const nextUpdates = store.updates.filter((u) => u.date !== dateParam);
    writeStore({updates: nextUpdates});
    res.json({
      current: nextUpdates[0] ?? null,
      history: nextUpdates.slice(0, 7),
    });
  });

  // Quản trị: Tải / sửa / kích hoạt / xóa Skin ảnh nền trang web
  app.post('/api/admin/skin-background', requireAdmin, (req, res) => {
    const body = (req.body || {}) as {
      imageDataUrl?: unknown;
      name?: unknown;
      opacity?: unknown;
      blurPx?: unknown;
    };
    const imageDataUrl = String(body.imageDataUrl || '').trim();
    if (!isSafeRasterDataUrl(imageDataUrl)) {
      res.status(400).json({
        error: 'Ảnh nền phải là tệp PNG, JPG, WebP hoặc GIF hợp lệ (tối đa ~1.9MB).',
      });
      return;
    }

    const skin: WebBackgroundSkin = {
      id: `bg-${Date.now().toString(36)}`,
      imageDataUrl,
      name: String(body.name || 'Ảnh nền tùy chỉnh').trim().slice(0, 60) || 'Ảnh nền tùy chỉnh',
      opacity: Math.max(0.15, Math.min(0.95, Number(body.opacity) || 0.45)),
      blurPx: Math.max(0, Math.min(24, Number(body.blurPx) || 2)),
      updatedAt: new Date().toISOString(),
    };

    const cfg = readAppConfig();
    cfg.backgroundSkins = [skin, ...cfg.backgroundSkins].slice(0, 8);
    cfg.activeBackgroundSkinId = skin.id;
    writeAppConfig(cfg);
    res.status(201).json(buildPublicConfig(cfg, readStore()));
  });

  app.put('/api/admin/skin-background/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const cfg = readAppConfig();
    const idx = cfg.backgroundSkins.findIndex((s) => s.id === id);
    if (idx === -1) {
      res.status(404).json({error: 'Không tìm thấy ảnh nền để chỉnh sửa.'});
      return;
    }

    const body = (req.body || {}) as {
      name?: unknown;
      opacity?: unknown;
      blurPx?: unknown;
      imageDataUrl?: unknown;
      setActive?: unknown;
    };
    const prev = cfg.backgroundSkins[idx];
    let nextUrl = prev.imageDataUrl;
    if (typeof body.imageDataUrl === 'string' && body.imageDataUrl.trim()) {
      if (!isSafeRasterDataUrl(body.imageDataUrl.trim())) {
        res.status(400).json({error: 'Ảnh nền mới không hợp lệ.'});
        return;
      }
      nextUrl = body.imageDataUrl.trim();
    }

    cfg.backgroundSkins[idx] = {
      ...prev,
      name: String(body.name ?? prev.name).trim().slice(0, 60) || prev.name,
      opacity:
        body.opacity !== undefined
          ? Math.max(0.15, Math.min(0.95, Number(body.opacity) || prev.opacity))
          : prev.opacity,
      blurPx:
        body.blurPx !== undefined
          ? Math.max(0, Math.min(24, Number(body.blurPx)))
          : prev.blurPx,
      imageDataUrl: nextUrl,
      updatedAt: new Date().toISOString(),
    };

    if (body.setActive === true) {
      cfg.activeBackgroundSkinId = id;
    } else if (body.setActive === false && cfg.activeBackgroundSkinId === id) {
      cfg.activeBackgroundSkinId = null;
    }

    writeAppConfig(cfg);
    res.json(buildPublicConfig(cfg, readStore()));
  });

  app.delete('/api/admin/skin-background/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const cfg = readAppConfig();
    cfg.backgroundSkins = cfg.backgroundSkins.filter((s) => s.id !== id);
    if (cfg.activeBackgroundSkinId === id) {
      cfg.activeBackgroundSkinId = cfg.backgroundSkins[0]?.id ?? null;
    }
    writeAppConfig(cfg);
    res.json(buildPublicConfig(cfg, readStore()));
  });

  app.delete('/api/admin/skin-background', requireAdmin, (_req, res) => {
    const cfg = readAppConfig();
    cfg.activeBackgroundSkinId = null;
    writeAppConfig(cfg);
    res.json(buildPublicConfig(cfg, readStore()));
  });

  // Quản trị: Tạo / chỉnh sửa / xóa Sự kiện giới hạn
  app.post('/api/admin/events', requireAdmin, (req, res) => {
    const body = (req.body || {}) as {
      title?: unknown;
      badgeText?: unknown;
      dateWindow?: unknown;
      description?: unknown;
      rewardTheme?: unknown;
      rewardTitle?: unknown;
      accentHex?: unknown;
      quests?: unknown;
    };

    const title = String(body.title || '').trim().slice(0, 80);
    const description = String(body.description || '').trim().slice(0, 260);
    if (!title || !description) {
      res.status(400).json({error: 'Vui lòng nhập đầy đủ Tên sự kiện và Mô tả.'});
      return;
    }

    const rawTheme = String(body.rewardTheme || 'sakura');
    const safeTheme = (VALID_THEMES as readonly string[]).includes(rawTheme) ? rawTheme : 'sakura';
    const accentHex = sanitizeHex(body.accentHex, '#EC4899');
    const safeQuests = parseQuestsInput(body.quests, `custom-q-${Date.now()}`);

    const newEvent: CustomEventRecord = {
      id: `custom-${Date.now().toString(36)}`,
      title,
      badgeText: String(body.badgeText || 'Sự kiện Quản Trị').trim().slice(0, 40) || 'Sự kiện Đặc Biệt',
      dateWindow: String(body.dateWindow || 'Đang diễn ra').trim().slice(0, 36) || 'Đang diễn ra',
      description,
      rewardTheme: safeTheme,
      rewardTitle: String(body.rewardTitle || 'Skin & Hạt Lấp Lánh Đặc Biệt').trim().slice(0, 70),
      particlePalette: [accentHex, '#FDE047', '#38BDF8', '#F472B6'],
      accentHex,
      bgGradientClass:
        'from-fuchsia-50 via-white to-sky-50 dark:from-slate-800 dark:via-slate-800 dark:to-indigo-950/60',
      quests: safeQuests,
      isCustom: true,
      createdAt: new Date().toISOString(),
    };

    const cfg = readAppConfig();
    cfg.customEvents = [newEvent, ...cfg.customEvents].slice(0, 12);
    writeAppConfig(cfg);
    res.status(201).json({event: newEvent, ...buildPublicConfig(cfg, readStore())});
  });

  app.put('/api/admin/events/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const cfg = readAppConfig();
    const idx = cfg.customEvents.findIndex((ev) => ev.id === id);
    if (idx === -1) {
      res.status(404).json({error: 'Không tìm thấy sự kiện để chỉnh sửa.'});
      return;
    }

    const body = (req.body || {}) as {
      title?: unknown;
      badgeText?: unknown;
      dateWindow?: unknown;
      description?: unknown;
      rewardTheme?: unknown;
      rewardTitle?: unknown;
      accentHex?: unknown;
      quests?: unknown;
    };

    const prev = cfg.customEvents[idx];
    const title = String(body.title ?? prev.title).trim().slice(0, 80);
    const description = String(body.description ?? prev.description).trim().slice(0, 260);
    if (!title || !description) {
      res.status(400).json({error: 'Tên sự kiện và mô tả không được để trống.'});
      return;
    }

    const rawTheme = String(body.rewardTheme ?? prev.rewardTheme);
    const safeTheme = (VALID_THEMES as readonly string[]).includes(rawTheme) ? rawTheme : prev.rewardTheme;
    const accentHex = sanitizeHex(body.accentHex, prev.accentHex);

    cfg.customEvents[idx] = {
      ...prev,
      title,
      badgeText: String(body.badgeText ?? prev.badgeText).trim().slice(0, 40) || prev.badgeText,
      dateWindow: String(body.dateWindow ?? prev.dateWindow).trim().slice(0, 36) || prev.dateWindow,
      description,
      rewardTheme: safeTheme,
      rewardTitle: String(body.rewardTitle ?? prev.rewardTitle).trim().slice(0, 70) || prev.rewardTitle,
      accentHex,
      particlePalette: [accentHex, '#FDE047', '#38BDF8', '#F472B6'],
      quests: body.quests !== undefined ? parseQuestsInput(body.quests, `edit-q-${Date.now()}`) : prev.quests,
    };

    writeAppConfig(cfg);
    res.json({event: cfg.customEvents[idx], ...buildPublicConfig(cfg, readStore())});
  });

  app.delete('/api/admin/events/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const cfg = readAppConfig();
    cfg.customEvents = cfg.customEvents.filter((ev) => ev.id !== id);
    writeAppConfig(cfg);
    res.json(buildPublicConfig(cfg, readStore()));
  });

  // Quản trị: Cập nhật giao diện & nội dung app trực tiếp bằng AI (Tạo / Sửa / Kích hoạt / Xóa)
  app.post('/api/admin/ai-app-update', requireAdmin, async (req, res) => {
    const instruction = String((req.body as {instruction?: unknown})?.instruction || '').trim();
    if (instruction.length < 4 || instruction.length > 400) {
      res.status(400).json({error: 'Vui lòng nhập yêu cầu cập nhật app từ 4 đến 400 ký tự.'});
      return;
    }

    try {
      const aiAppUpdate = await generateAdminAppUpdate(instruction);
      const cfg = readAppConfig();
      cfg.aiAppUpdates = [aiAppUpdate, ...cfg.aiAppUpdates].slice(0, 10);
      cfg.activeAiUpdateId = aiAppUpdate.id;
      writeAppConfig(cfg);
      res.status(201).json(buildPublicConfig(cfg, readStore()));
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.httpStatus).json({error: formatted.message});
    }
  });

  app.put('/api/admin/ai-app-update/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const cfg = readAppConfig();
    const idx = cfg.aiAppUpdates.findIndex((u) => u.id === id);
    if (idx === -1) {
      res.status(404).json({error: 'Không tìm thấy bản cập nhật AI để chỉnh sửa.'});
      return;
    }

    const body = (req.body || {}) as Partial<AiAppUpdateRecord> & {setActive?: boolean};
    const prev = cfg.aiAppUpdates[idx];
    const nextAccent = sanitizeHex(body.accentHex, prev.accentHex);

    cfg.aiAppUpdates[idx] = {
      ...prev,
      version: String(body.version ?? prev.version).trim().slice(0, 48) || prev.version,
      headline: String(body.headline ?? prev.headline).trim().slice(0, 90) || prev.headline,
      subheadline: String(body.subheadline ?? prev.subheadline).trim().slice(0, 180) || prev.subheadline,
      announcementBanner:
        String(body.announcementBanner ?? prev.announcementBanner).trim().slice(0, 120) ||
        prev.announcementBanner,
      featuredGameId: sanitizeGameId(body.featuredGameId, prev.featuredGameId),
      accentHex: nextAccent,
      canvasHex: sanitizeHex(body.canvasHex, prev.canvasHex),
      sparkleColors: Array.isArray(body.sparkleColors)
        ? body.sparkleColors.slice(0, 5).map((c) => sanitizeHex(c, nextAccent))
        : [nextAccent, '#FDE047', '#38BDF8', '#F472B6'],
      releaseNotes: Array.isArray(body.releaseNotes)
        ? body.releaseNotes.slice(0, 4).map((x) => String(x).trim().slice(0, 140)).filter(Boolean)
        : prev.releaseNotes,
      updatedAt: new Date().toISOString(),
    };

    if (body.setActive === true) {
      cfg.activeAiUpdateId = id;
    } else if (body.setActive === false && cfg.activeAiUpdateId === id) {
      cfg.activeAiUpdateId = null;
    }

    writeAppConfig(cfg);
    res.json(buildPublicConfig(cfg, readStore()));
  });

  app.delete('/api/admin/ai-app-update/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const cfg = readAppConfig();
    cfg.aiAppUpdates = cfg.aiAppUpdates.filter((u) => u.id !== id);
    if (cfg.activeAiUpdateId === id) {
      cfg.activeAiUpdateId = cfg.aiAppUpdates[0]?.id ?? null;
    }
    writeAppConfig(cfg);
    res.json(buildPublicConfig(cfg, readStore()));
  });

  app.delete('/api/admin/ai-app-update', requireAdmin, (_req, res) => {
    const cfg = readAppConfig();
    cfg.activeAiUpdateId = null;
    writeAppConfig(cfg);
    res.json(buildPublicConfig(cfg, readStore()));
  });

  // Trò chuyện cùng Mèo MochiChill ngoài màn hình chính
  app.post('/api/cat-chat', async (req, res) => {
    const rawMessages = (req.body as {messages?: unknown})?.messages;
    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      res.status(400).json({error: 'Tin nhắn không hợp lệ.'});
      return;
    }

    const sanitized = rawMessages
      .slice(-10)
      .map((item) => {
        const obj = (item || {}) as {role?: unknown; text?: unknown};
        return {
          role: (obj.role === 'cat' ? 'cat' : 'user') as 'cat' | 'user',
          text: String(obj.text || '').trim().slice(0, 500),
        };
      })
      .filter((m) => m.text.length > 0);

    if (sanitized.length === 0) {
      res.status(400).json({error: 'Vui lòng nhập nội dung trò chuyện với mèo MochiChill.'});
      return;
    }

    try {
      const result = await generateCatChatReply(sanitized);
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.httpStatus).json({error: formatted.message});
    }
  });

  // Trò chuyện & tương tác AI 3D trực tiếp với TẤT CẢ các loài động vật/thực vật tại Thảo Cầm Viên
  app.post('/api/zoo/animal-ai', async (req, res) => {
    const body = (req.body || {}) as {
      speciesName?: unknown;
      scientific?: unknown;
      fact?: unknown;
      biome?: unknown;
      rarity?: unknown;
      temperament?: unknown;
      foodName?: unknown;
      playerName?: unknown;
      message?: unknown;
      action?: unknown;
      lang?: unknown;
      timeOfDay?: unknown;
      weather?: unknown;
      recentHistory?: unknown;
    };

    const speciesName = String(body.speciesName || 'Động vật').trim().slice(0, 80);
    const scientific = String(body.scientific || '').trim().slice(0, 80);
    const fact = String(body.fact || '').trim().slice(0, 260);
    const biome = String(body.biome || '').trim().slice(0, 80);
    const rarity = String(body.rarity || '').trim().slice(0, 40);
    const temperament = String(body.temperament || 'neutral').trim().slice(0, 30);
    const foodName = String(body.foodName || '').trim().slice(0, 60);
    const playerName = String(body.playerName || 'Du khách').trim().slice(0, 32);
    const message = String(body.message || '').trim().slice(0, 260);
    const action = String(body.action || 'chat').trim().slice(0, 20);
    const lang = body.lang === 'en' ? 'en' : 'vi';
    const timeOfDay = String(body.timeOfDay || 'morning').slice(0, 20);
    const weather = String(body.weather || 'clear').slice(0, 20);

    if (!message) {
      res.status(400).json({error: lang === 'en' ? 'Please enter a message.' : 'Vui lòng nhập lời trò chuyện.'});
      return;
    }

    const histLines = Array.isArray(body.recentHistory)
      ? body.recentHistory
          .slice(-6)
          .map((item) => {
            const h = (item || {}) as {role?: unknown; text?: unknown};
            return `${h.role === 'player' ? playerName : speciesName}: ${String(h.text || '').trim().slice(0, 180)}`;
          })
          .join('\n')
      : '';

    const prompt = [
      lang === 'en'
        ? `You are "${speciesName}" (${scientific}), living in Saigon Zoo & Botanical Gardens.`
        : `Bạn đang nhập vai "${speciesName}" (${scientific}), đang sinh sống tại Thảo Cầm Viên Sài Gòn.`,
      `Habitat: ${biome}. Rarity: ${rarity}. Temperament: ${temperament}. Favorite treat: ${foodName}. Fact: ${fact}.`,
      `Current time: ${timeOfDay}. Weather: ${weather}. Visitor name: ${playerName}. Action: ${action}.`,
      lang === 'en'
        ? `Stay charming, vivid, playful, and scientifically accurate. Reply naturally in 1–2 short sentences IN ENGLISH ONLY. Include brief cute sound/expression cues matching the species.`
        : `Giữ tính cách sinh động, đáng yêu, đúng tập tính khoa học của loài. Trả lời tự nhiên ngắn gọn 1–2 câu BẰNG TIẾNG VIỆT. Có thể kèm âm thanh/biểu cảm đặc trưng của loài.`,
      histLines ? `Recent chat:\n${histLines}` : '',
      `Visitor says: "${message}"`,
      `Return JSON with: reply (string), mood (1-2 word mood label in ${lang === 'en' ? 'English' : 'Vietnamese'}), animation (one of: "happy", "curious", "roar", "play", "sleepy", "eat").`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const ai = createAiClient();
      const parsed = await generateJsonWithRetry(ai, prompt, {
        type: Type.OBJECT,
        properties: {
          reply: {type: Type.STRING},
          mood: {type: Type.STRING},
          animation: {type: Type.STRING},
        },
        required: ['reply', 'mood', 'animation'],
      });
      const validAnims = ['happy', 'curious', 'roar', 'play', 'sleepy', 'eat'];
      const anim = validAnims.includes(String(parsed.animation || '')) ? String(parsed.animation) : 'happy';
      res.json({
        reply: String(parsed.reply || '').trim() || (lang === 'en' ? 'Hello friend!' : 'Chào bạn nhé!'),
        mood: String(parsed.mood || '').trim() || (lang === 'en' ? 'Happy' : 'Vui vẻ'),
        animation: anim,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.httpStatus).json({error: formatted.message});
    }
  });

  // AI Ethology Schedule Engine: Điều phối tập tính tự nhiên ngoài đời thật cho tất cả 28 loài
  const ethologyCache = new Map<string, {at: number; directives: unknown[]}>();
  app.post('/api/zoo/ethology-ai', async (req, res) => {
    const body = (req.body || {}) as {
      timeOfDay?: unknown;
      weather?: unknown;
      speciesList?: unknown;
    };
    const timeOfDay = body.timeOfDay === 'noon' || body.timeOfDay === 'sunset' ? body.timeOfDay : 'morning';
    const weather = body.weather === 'rain' ? 'rain' : 'clear';
    const cacheKey = `${timeOfDay}:${weather}`;
    const cached = ethologyCache.get(cacheKey);
    if (cached && Date.now() - cached.at < 10 * 60 * 1000) {
      res.json({directives: cached.directives, cached: true});
      return;
    }

    const rawList = Array.isArray(body.speciesList) ? body.speciesList.slice(0, 28) : [];
    const formattedList = rawList
      .map((s) => {
        const item = (s || {}) as {id?: unknown; name?: unknown; diet?: unknown};
        return `- ${String(item.id || '')}: ${String(item.name || '')} (${String(item.diet || '')})`;
      })
      .join('\n');

    const prompt = [
      `You are the lead Wildlife Ethology AI at Saigon Zoo & Botanical Gardens.`,
      `Conditions right now: timeOfDay=${timeOfDay}, weather=${weather}.`,
      `For each species below, assign its biologically accurate autonomous behavior right now in real life:`,
      formattedList,
      `Return JSON { "directives": [ { "spId": "...", "preferredState": "wander|eat|drink|rest|forage|stalk|wallow|bask", "moodActionVi": "8-12 word natural Vietnamese action", "moodActionEn": "8-12 word natural English action" } ] }.`,
    ].join('\n');

    try {
      const ai = createAiClient();
      const parsed = await generateJsonWithRetry(ai, prompt, {
        type: Type.OBJECT,
        properties: {
          directives: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                spId: {type: Type.STRING},
                preferredState: {type: Type.STRING},
                moodActionVi: {type: Type.STRING},
                moodActionEn: {type: Type.STRING},
              },
              required: ['spId', 'preferredState', 'moodActionVi', 'moodActionEn'],
            },
          },
        },
        required: ['directives'],
      });
      const directives = Array.isArray(parsed.directives) ? parsed.directives : [];
      if (directives.length > 0) {
        ethologyCache.set(cacheKey, {at: Date.now(), directives});
      }
      res.json({directives, cached: false});
    } catch {
      res.json({directives: [], cached: false});
    }
  });

  // --- HỆ THỐNG PHÒNG CHƠI ONLINE THỜI GIAN THỰC (WebSocket + Mật khẩu tùy chọn) ---
  const onlineRooms = new Map<string, InternalOnlineRoom>();
  const roomSockets = new Map<string, Map<WebSocket, {slot: RoomSlot}>>();
  const snakeLoops = new Map<string, ReturnType<typeof setInterval>>();
  const paperLoops = new Map<string, ReturnType<typeof setInterval>>();
  const raceLoops = new Map<string, ReturnType<typeof setInterval>>();
  const roomJoinAttempts = new Map<string, {count: number; resetAt: number}>();

  const awardWinnerBonus = (room: InternalOnlineRoom) => {
    if (typeof room.winner !== 'number') return;
    const winnerPlayer = room.players[room.winner];
    if (!winnerPlayer || winnerPlayer.isBot) return;
    try {
      const sStore = readStreakStore();
      const rec = getOrInitIpRecord(sStore, winnerPlayer.ipKey);
      rec.competitionScore += 35;
      rec.updatedAt = new Date().toISOString();
      writeStreakStore(sStore);
    } catch {
      // bỏ qua nếu không ghi được
    }
  };

  const getBotSlots = (room: InternalOnlineRoom): RoomSlot[] => {
    const out: RoomSlot[] = [];
    for (let i = 0; i < room.maxPlayers; i++) {
      if (room.players[i]?.isBot) out.push(i);
    }
    return out;
  };

  const pickNextBotName = (room: InternalOnlineRoom): string => {
    const used = new Set(room.players.filter(Boolean).map((p) => p!.nickname));
    for (let i = 0; i < 30; i++) {
      const candidate = getBotName(i);
      if (!used.has(candidate)) return candidate;
    }
    return `Bot #${Math.floor(Math.random() * 90 + 10)}`;
  };

  const addOneBotToRoom = (room: InternalOnlineRoom): RoomSlot | null => {
    for (let i = 0; i < room.maxPlayers; i++) {
      if (!room.players[i]) {
        room.players[i] = {
          slot: i,
          nickname: pickNextBotName(room),
          ipKey: 'bot',
          tokenHash: 'bot',
          connected: true,
          isBot: true,
        };
        return i;
      }
    }
    return null;
  };

  const fillRoomWithBots = (room: InternalOnlineRoom) => {
    while (addOneBotToRoom(room) !== null) {
      // fill remaining empty slots
    }
  };

  const broadcastRoomState = (room: InternalOnlineRoom) => {
    const sockets = roomSockets.get(room.code);
    if (!sockets || sockets.size === 0) return;
    for (const [ws, meta] of sockets.entries()) {
      if (ws.readyState === WebSocket.OPEN) {
        // Send personalized room state per viewer so UNO hands stay strictly private!
        ws.send(JSON.stringify({type: 'room:state', state: toPublicRoomState(room, meta.slot)}));
      }
    }
  };

  const broadcastLobbyHint = () => {
    const summaries = Array.from(onlineRooms.values())
      .filter((r) => r.visibility === 'public')
      .map(toRoomSummary);
    const msg = JSON.stringify({type: 'lobby:rooms', rooms: summaries});
    for (const map of roomSockets.values()) {
      for (const ws of map.keys()) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(msg);
        }
      }
    }
  };

  const stopSnakeLoop = (code: string) => {
    const t = snakeLoops.get(code);
    if (t) {
      clearInterval(t);
      snakeLoops.delete(code);
    }
  };

  const ensureSnakeLoop = (room: InternalOnlineRoom) => {
    if (room.gameType !== 'snake-vs-worm' || room.status !== 'playing' || !room.snakeArena) {
      stopSnakeLoop(room.code);
      return;
    }
    if (snakeLoops.has(room.code)) return;
    const handle = setInterval(() => {
      const liveRoom = onlineRooms.get(room.code);
      if (!liveRoom || liveRoom.status !== 'playing' || !liveRoom.snakeArena) {
        stopSnakeLoop(room.code);
        return;
      }
      const hasHuman = liveRoom.players.some((p) => p?.connected && !p.isBot);
      const botSlots = getBotSlots(liveRoom);
      if (botSlots.length > 0) updateSnakeBotInputs(liveRoom.snakeArena, botSlots, 0.033);
      const res = stepSnakeArena(liveRoom.snakeArena, 0.033);
      if (hasHuman) liveRoom.updatedAt = new Date().toISOString();
      if (res.finished) {
        liveRoom.status = 'finished';
        liveRoom.winner = res.winner;
        liveRoom.winReason = res.reason || 'Trận chiến Snake vs Worm đã kết thúc!';
        stopSnakeLoop(room.code);
        awardWinnerBonus(liveRoom);
      }
      broadcastRoomState(liveRoom);
    }, 33);
    snakeLoops.set(room.code, handle);
  };

  const stopPaperLoop = (code: string) => {
    const t = paperLoops.get(code);
    if (t) {
      clearInterval(t);
      paperLoops.delete(code);
    }
  };

  const ensurePaperLoop = (room: InternalOnlineRoom) => {
    if (room.gameType !== 'paper-io' || room.status !== 'playing' || !room.paperIo) {
      stopPaperLoop(room.code);
      return;
    }
    if (paperLoops.has(room.code)) return;
    const handle = setInterval(() => {
      const liveRoom = onlineRooms.get(room.code);
      if (!liveRoom || liveRoom.status !== 'playing' || !liveRoom.paperIo) {
        stopPaperLoop(room.code);
        return;
      }
      const hasHuman = liveRoom.players.some((p) => p?.connected && !p.isBot);
      const botSlots = getBotSlots(liveRoom);
      if (botSlots.length > 0) updatePaperIoBotInputs(liveRoom.paperIo, botSlots, 0.033);
      const res = stepPaperIo(liveRoom.paperIo, 0.033);
      if (hasHuman) liveRoom.updatedAt = new Date().toISOString();
      if (res.finished) {
        liveRoom.status = 'finished';
        liveRoom.winner = res.winner;
        liveRoom.winReason = res.reason || 'Trận Paper.io đã kết thúc!';
        stopPaperLoop(room.code);
        awardWinnerBonus(liveRoom);
      }
      broadcastRoomState(liveRoom);
    }, 33);
    paperLoops.set(room.code, handle);
  };

  const stopRaceLoop = (code: string) => {
    const t = raceLoops.get(code);
    if (t) {
      clearInterval(t);
      raceLoops.delete(code);
    }
  };

  const ensureRaceLoop = (room: InternalOnlineRoom) => {
    if (room.gameType !== 'blocky-race' || room.status !== 'playing' || !room.blockyRace) {
      stopRaceLoop(room.code);
      return;
    }
    if (raceLoops.has(room.code)) return;
    const handle = setInterval(() => {
      const liveRoom = onlineRooms.get(room.code);
      if (!liveRoom || liveRoom.status !== 'playing' || !liveRoom.blockyRace) {
        stopRaceLoop(room.code);
        return;
      }
      const hasHuman = liveRoom.players.some((p) => p?.connected && !p.isBot);
      const botSlots = getBotSlots(liveRoom);
      if (botSlots.length > 0) updateBlockyRaceBotInputs(liveRoom.blockyRace, botSlots, 0.033);
      const res = stepBlockyRace(liveRoom.blockyRace, 0.033);
      if (hasHuman) liveRoom.updatedAt = new Date().toISOString();
      if (res.finished) {
        liveRoom.status = 'finished';
        liveRoom.winner = res.winner;
        liveRoom.winReason = res.reason || 'Chặng đua Blocky Race 3D đã kết thúc!';
        stopRaceLoop(room.code);
        awardWinnerBonus(liveRoom);
      }
      broadcastRoomState(liveRoom);
    }, 33);
    raceLoops.set(room.code, handle);
  };

  // Dọn phòng quá 2 giờ không hoạt động, xử lý hết giờ Nối Từ & lượt chơi tự động của Bot
  setInterval(() => {
    const now = Date.now();
    for (const [code, room] of onlineRooms.entries()) {
      if (room.status === 'playing' && !isArenaGame(room.gameType)) {
        const turnPlayer = room.players[room.turn];
        if (turnPlayer?.isBot) {
          const botSlot = room.turn;
          const botNick = turnPlayer.nickname;
          const getNick = (s: RoomSlot) => room.players[s]?.nickname || `Người chơi ${s + 1}`;
          let acted = false;

          if (room.gameType === 'caro' && (botSlot === 0 || botSlot === 1)) {
            const mv = pickCaroBotMove(room, botSlot);
            if (mv && applyCaroMove(room, botSlot, mv.r, mv.c).ok) acted = true;
          } else if (room.gameType === 'chess' && (botSlot === 0 || botSlot === 1)) {
            const mv = pickChessBotMove(room, botSlot);
            if (mv && applyChessMove(room, botSlot, mv.fromR, mv.fromC, mv.toR, mv.toC).ok) acted = true;
          } else if (room.gameType === 'xiangqi' && (botSlot === 0 || botSlot === 1)) {
            const mv = pickXiangqiBotMove(room, botSlot);
            if (mv && applyXiangqiMove(room, botSlot, mv.fromR, mv.fromC, mv.toR, mv.toC).ok) acted = true;
          } else if (room.gameType === 'word-chain' && (botSlot === 0 || botSlot === 1)) {
            const word = pickWordChainBotWord(room);
            if (word && applyWordChainMove(room, botSlot, word).ok) acted = true;
            else {
              room.status = 'finished';
              room.winner = botSlot === 0 ? 1 : 0;
              room.winReason = `${botNick} bí từ rồi! Bạn giành chiến thắng!`;
              acted = true;
            }
          } else if (room.gameType === 'ludo' && room.ludo) {
            if (room.ludo.phase === 'roll') {
              const r = applyLudoRoll(room.ludo, room.ludo.activeSlots, room.turn, botSlot, botNick);
              if (r.ok) {
                room.turn = r.nextTurn;
                acted = true;
              }
            } else if (room.ludo.movableHorseIds.length > 0) {
              const hId = room.ludo.movableHorseIds[0];
              const r = applyLudoMoveHorse(room.ludo, room.ludo.activeSlots, room.turn, botSlot, botNick, hId, getNick);
              if (r.ok) {
                if (r.won) {
                  room.status = 'finished';
                  room.winner = botSlot;
                  room.winReason = `${botNick} đã đưa cả 4 quân ngựa về Đích trước!`;
                } else room.turn = r.nextTurn;
                acted = true;
              }
            }
          } else if (room.gameType === 'uno' && room.uno) {
            const act = pickUnoBotAction(room, botSlot);
            if (act.action === 'play') {
              const r = applyUnoPlayCard(room.uno, room.uno.activeSlots, room.turn, botSlot, botNick, act.cardId, act.color, getNick);
              if (r.ok) {
                if (r.won) {
                  room.status = 'finished';
                  room.winner = botSlot;
                  room.winReason = `${botNick} đã đánh hết bài UNO trước!`;
                } else room.turn = r.nextTurn;
                acted = true;
              }
            } else if (act.action === 'draw') {
              const r = applyUnoDrawCard(room.uno, room.uno.activeSlots, room.turn, botSlot, botNick);
              if (r.ok) {
                room.turn = r.nextTurn;
                acted = true;
              }
            } else {
              const r = applyUnoPassTurn(room.uno, room.uno.activeSlots, room.turn, botSlot, botNick);
              if (r.ok) {
                room.turn = r.nextTurn;
                acted = true;
              }
            }
          } else if (room.gameType === 'truth-or-dare' && room.truthOrDare) {
            if (room.truthOrDare.phase === 'choose') {
              const c = Math.random() < 0.5 ? 'truth' : 'dare';
              if (applyTruthOrDareChoice(room.truthOrDare, room.turn, botSlot, botNick, c).ok) acted = true;
            } else {
              const r = applyTruthOrDareResolve(room.truthOrDare, room.truthOrDare.activeSlots, room.turn, botSlot, botNick, true);
              if (r.ok) {
                if (r.finished) {
                  room.status = 'finished';
                  room.winner = r.winner;
                  room.winReason = r.reason || 'Trò chơi Thật hay Thách đã kết thúc!';
                } else room.turn = r.nextTurn;
                acted = true;
              }
            }
          }

          if (acted) {
            room.updatedAt = new Date().toISOString();
            if (room.status === 'finished') awardWinnerBonus(room);
            broadcastRoomState(room);
          }
        }

        // Werewolf bots act independently during night/day simultaneous phases
        if (room.gameType === 'werewolf' && room.werewolf) {
          const getNick = (s: RoomSlot) => room.players[s]?.nickname || `Người chơi ${s + 1}`;
          const r = stepWerewolfBots(room.werewolf, (s) => Boolean(room.players[s]?.isBot), getNick);
          if (r.acted) {
            if (r.finished) {
              room.status = 'finished';
              room.winner = r.winner === 'village' ? room.werewolf.aliveSlots[0] ?? 0 : room.werewolf.aliveSlots[0] ?? 0;
              room.winReason = r.reason || 'Ván Ma Sói đã kết thúc!';
              awardWinnerBonus(room);
            }
            room.updatedAt = new Date().toISOString();
            broadcastRoomState(room);
          }
        }

        // Exploding Kittens bot step (including pending defuse insert)
        if (room.gameType === 'exploding-kittens' && room.explodingKittens) {
          const ekSlot = room.explodingKittens.pendingDefuseSlot ?? room.turn;
          const ekPlayer = room.players[ekSlot];
          if (ekPlayer?.isBot) {
            const getNick = (s: RoomSlot) => room.players[s]?.nickname || `Người chơi ${s + 1}`;
            const r = stepEkBot(room.explodingKittens, ekSlot, ekPlayer.nickname, getNick);
            if (r.acted) {
              if (r.finished) {
                room.status = 'finished';
                room.winner = r.winner;
                room.winReason = r.reason || 'Ván Mèo Nổ đã kết thúc!';
                awardWinnerBonus(room);
              } else {
                room.turn = r.nextTurn;
              }
              room.updatedAt = new Date().toISOString();
              broadcastRoomState(room);
            }
          }
        }
      }

      if (
        room.gameType === 'voxel-craft' &&
        room.status === 'playing' &&
        room.voxelCraft
      ) {
        if (room.voxelCraft.autoCycle) {
          room.voxelCraft.dayPhase = (room.voxelCraft.dayPhase + 0.0022) % 1;
        }
        const weatherChanged = stepVoxelWeather(room.voxelCraft);
        const furnaceChanged = stepVoxelFurnaces(room.voxelCraft);
        if (
          room.voxelCraft.mode === 'battle' &&
          typeof room.voxelCraft.remainingSec === 'number'
        ) {
          room.voxelCraft.remainingSec = Math.max(0, room.voxelCraft.remainingSec - 1);
          if (room.voxelCraft.remainingSec <= 0) {
            const res = resolveVoxelBattleWinner(room.voxelCraft);
            room.status = 'finished';
            room.winner = res.winner;
            room.winReason = res.reason;
            room.updatedAt = new Date().toISOString();
            awardWinnerBonus(room);
            broadcastRoomState(room);
          } else if (
            weatherChanged ||
            furnaceChanged ||
            room.voxelCraft.remainingSec % 5 === 0 ||
            room.voxelCraft.remainingSec <= 10
          ) {
            broadcastRoomState(room);
          }
        } else if (weatherChanged) {
          const sockets = roomSockets.get(code);
          if (sockets && sockets.size > 0) {
            const envMsg = JSON.stringify({
              type: 'voxel:env',
              dayPhase: room.voxelCraft.dayPhase,
              weatherKind: room.voxelCraft.weatherKind,
              remainingSec: room.voxelCraft.remainingSec,
            });
            for (const clientWs of sockets.keys()) {
              if (clientWs.readyState === WebSocket.OPEN) clientWs.send(envMsg);
            }
          }
        } else if (furnaceChanged) {
          broadcastRoomState(room);
        }
      }

      if (
        room.gameType === 'word-chain' &&
        room.status === 'playing' &&
        room.wordChain &&
        now >= room.wordChain.turnDeadlineMs
      ) {
        const timedOutSlot = room.turn;
        room.status = 'finished';
        room.winner = timedOutSlot === 0 ? 1 : 0;
        room.winReason = 'Đối thủ hết thời gian suy nghĩ (25 giây)!';
        room.updatedAt = new Date().toISOString();
        awardWinnerBonus(room);
        broadcastRoomState(room);
      }

      const lastMs = new Date(room.updatedAt).getTime();
      const connectedHumanCount = room.players.reduce((s, p) => s + (p?.connected && !p.isBot ? 1 : 0), 0);
      const hasBots = room.players.some((p) => p?.isBot);
      if (connectedHumanCount === 0 && (hasBots ? now - lastMs > 3 * 60 * 1000 : now - lastMs > 2 * 60 * 60 * 1000)) {
        stopSnakeLoop(code);
        stopPaperLoop(code);
        stopRaceLoop(code);
        onlineRooms.delete(code);
        roomSockets.delete(code);
      } else if (connectedHumanCount === 0 && hasBots && isArenaGame(room.gameType) && now - lastMs > 45 * 1000) {
        stopSnakeLoop(code);
        stopPaperLoop(code);
        stopRaceLoop(code);
      }
    }
  }, 1000);

  app.get('/api/rooms', (_req, res) => {
    const publicRooms = Array.from(onlineRooms.values())
      .filter((r) => r.visibility === 'public')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toRoomSummary);
    res.json({rooms: publicRooms});
  });

  app.post('/api/rooms', (req, res) => {
    const ip = getClientIp(req);
    const body = (req.body || {}) as {
      name?: unknown;
      gameType?: unknown;
      visibility?: unknown;
      password?: unknown;
      nickname?: unknown;
      maxPlayers?: unknown;
      withBots?: unknown;
      chessVariant?: unknown;
      arenaMapChoice?: unknown;
      werewolfVariant?: unknown;
      werewolfRandomEvents?: unknown;
      voxelMode?: unknown;
      skinId?: unknown;
      effectId?: unknown;
    };

    const gameType = String(body.gameType || '') as OnlineGameType;
    if (!VALID_ONLINE_GAMES.includes(gameType)) {
      res.status(400).json({error: 'Trò chơi phòng không hợp lệ.'});
      return;
    }

    const voxelMode: VoxelCraftMode = body.voxelMode === 'battle' ? 'battle' : 'solo';
    const isVoxelSolo = gameType === 'voxel-craft' && voxelMode === 'solo';
    const withBots = isVoxelSolo ? false : Boolean(body.withBots);
    const visibility: RoomVisibility =
      withBots || isVoxelSolo ? 'private' : body.visibility === 'private' ? 'private' : 'public';
    const rawPass = typeof body.password === 'string' ? body.password.trim() : '';
    if (rawPass.length > 32) {
      res.status(400).json({error: 'Mật khẩu tối đa 32 ký tự.'});
      return;
    }
    if (!withBots && !isVoxelSolo && visibility === 'private' && rawPass.length > 0 && rawPass.length < 3) {
      res.status(400).json({error: 'Mật khẩu phòng riêng nên có ít nhất 3 ký tự (hoặc để trống).'});
      return;
    }

    const sStore = readStreakStore();
    const rec = getOrInitIpRecord(sStore, ip);
    if (typeof body.nickname === 'string') {
      const cleanName = body.nickname.trim().slice(0, 28);
      if (cleanName.length >= 2) {
        rec.nickname = cleanName;
        rec.updatedAt = new Date().toISOString();
      }
    }
    writeStreakStore(sStore);

    if (onlineRooms.size >= 200) {
      res.status(503).json({error: 'Hiện có quá nhiều phòng đang mở. Vui lòng thử lại sau.'});
      return;
    }

    const code = generateRoomCode(new Set(onlineRooms.keys()));
    const cleanRoomName =
      typeof body.name === 'string' && body.name.trim().length >= 2
        ? body.name.trim().slice(0, 40)
        : isVoxelSolo
          ? `Thế giới Tự Do (${rec.nickname})`.slice(0, 40)
          : withBots
            ? `Đấu với Bot (${rec.nickname})`.slice(0, 40)
            : `Phòng của ${rec.nickname}`.slice(0, 40);

    const passCreds =
      !withBots && !isVoxelSolo && visibility === 'private' && rawPass.length > 0
        ? hashRoomPassword(rawPass)
        : null;

    const requestedMax = Number(body.maxPlayers);
    const minArenaPlayers = gameType === 'blocky-race' ? 2 : 4;
    const maxPlayers = isVoxelSolo
      ? 1
      : gameType === 'voxel-craft'
        ? Math.max(2, Math.min(8, Number.isInteger(requestedMax) ? requestedMax : 4))
        : isArenaGame(gameType)
          ? Math.max(minArenaPlayers, Math.min(10, Number.isInteger(requestedMax) ? requestedMax : 6))
          : gameType === 'werewolf'
            ? Math.max(5, Math.min(10, Number.isInteger(requestedMax) ? requestedMax : 6))
            : gameType === 'exploding-kittens'
              ? Math.max(2, Math.min(10, Number.isInteger(requestedMax) ? requestedMax : 4))
              : getMaxPlayersForGame(gameType);

    const rawWwVariant = String(body.werewolfVariant || 'classic');
    const werewolfVariant: WerewolfVariant =
      rawWwVariant === 'full-village' || rawWwVariant === 'chaos' ? rawWwVariant : 'classic';
    const werewolfRandomEvents =
      body.werewolfRandomEvents === undefined ? true : Boolean(body.werewolfRandomEvents);

    const rawChessVariant = String(body.chessVariant || 'standard') as ChessVariant;
    const chessVariant: ChessVariant = VALID_CHESS_VARIANTS.includes(rawChessVariant)
      ? rawChessVariant
      : 'standard';

    const rawMapChoice = String(body.arenaMapChoice || 'random');
    const arenaMapChoice: ArenaMapChoice =
      rawMapChoice === 'random' || (ARENA_MAP_IDS as string[]).includes(rawMapChoice)
        ? (rawMapChoice as ArenaMapChoice)
        : 'random';

    const hostSkinId =
      typeof body.skinId === 'string' && body.skinId.length <= 40 ? body.skinId : 'default';
    const hostEffectId =
      typeof body.effectId === 'string' && body.effectId.length <= 40 ? body.effectId : 'none';

    const players: Array<InternalOnlineRoom['players'][number]> = Array.from(
      {length: maxPlayers},
      () => null,
    );
    const playerToken = createPlayerToken(SESSION_SECRET, code, 0);
    players[0] = {
      slot: 0,
      nickname: rec.nickname,
      ipKey: ip,
      tokenHash: hashToken(playerToken),
      connected: false,
      skinId: hostSkinId,
      effectId: hostEffectId,
    };

    const nowIso = new Date().toISOString();
    const room: InternalOnlineRoom = {
      code,
      name: cleanRoomName,
      gameType,
      visibility,
      passwordSalt: passCreds?.salt ?? null,
      passwordHash: passCreds?.hash ?? null,
      maxPlayers,
      hostSlot: 0,
      status: 'waiting',
      players,
      turn: 0,
      winner: null,
      winReason: null,
      rematchVotes: [],
      chessVariant: gameType === 'chess' ? chessVariant : undefined,
      arenaMapChoice: isArenaGame(gameType) ? arenaMapChoice : undefined,
      werewolfVariant: gameType === 'werewolf' ? werewolfVariant : undefined,
      werewolfRandomEvents: gameType === 'werewolf' ? werewolfRandomEvents : undefined,
      voxelMode: gameType === 'voxel-craft' ? voxelMode : undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    if (withBots) {
      fillRoomWithBots(room);
      resetRoomGameState(room, true);
      ensureSnakeLoop(room);
      ensurePaperLoop(room);
      ensureRaceLoop(room);
    } else {
      resetRoomGameState(room);
    }
    onlineRooms.set(code, room);
    broadcastLobbyHint();

    res.status(201).json({
      room: toPublicRoomState(room, 0),
      slot: 0,
      playerToken,
    });
  });

  app.post('/api/rooms/:code/join', (req, res) => {
    const ip = getClientIp(req);
    const now = Date.now();
    const attempt = roomJoinAttempts.get(ip);
    if (attempt && now < attempt.resetAt && attempt.count >= 10) {
      res.status(429).json({error: 'Bạn nhập sai mật khẩu quá nhiều lần. Vui lòng đợi 5 phút.'});
      return;
    }

    const code = String(req.params.code || '').trim().toUpperCase();
    const room = onlineRooms.get(code);
    if (!room) {
      res.status(404).json({error: 'Không tìm thấy phòng chơi này.'});
      return;
    }

    const body = (req.body || {}) as {
      password?: unknown;
      nickname?: unknown;
      skinId?: unknown;
      effectId?: unknown;
    };
    const rawPass = typeof body.password === 'string' ? body.password.trim() : '';

    if (room.passwordHash && !verifyRoomPassword(rawPass, room.passwordSalt, room.passwordHash)) {
      const cur =
        attempt && now < attempt.resetAt ? attempt : {count: 0, resetAt: now + 5 * 60 * 1000};
      cur.count += 1;
      roomJoinAttempts.set(ip, cur);
      res.status(403).json({
        error: rawPass ? 'Mật khẩu phòng không chính xác.' : 'Phòng này yêu cầu mật khẩu.',
        needsPassword: true,
      });
      return;
    }

    roomJoinAttempts.delete(ip);

    const sStore = readStreakStore();
    const rec = getOrInitIpRecord(sStore, ip);
    if (typeof body.nickname === 'string') {
      const cleanName = body.nickname.trim().slice(0, 28);
      if (cleanName.length >= 2) {
        rec.nickname = cleanName;
        rec.updatedAt = new Date().toISOString();
      }
    }
    writeStreakStore(sStore);

    if (room.status === 'playing' && isPartyGame(room.gameType)) {
      res.status(409).json({error: 'Ván chơi này đang diễn ra. Chờ ván sau nhé!'});
      return;
    }

    const freeIdx = room.players.findIndex((p) => p === null);
    if (freeIdx === -1) {
      res.status(409).json({error: `Phòng này đã đủ ${room.maxPlayers} người chơi.`});
      return;
    }
    const slot = freeIdx as RoomSlot;

    const joinSkinId =
      typeof body.skinId === 'string' && body.skinId.length <= 40 ? body.skinId : 'default';
    const joinEffectId =
      typeof body.effectId === 'string' && body.effectId.length <= 40 ? body.effectId : 'none';

    const playerToken = createPlayerToken(SESSION_SECRET, code, slot);
    room.players[slot] = {
      slot,
      nickname: rec.nickname,
      ipKey: ip,
      tokenHash: hashToken(playerToken),
      connected: false,
      skinId: joinSkinId,
      effectId: joinEffectId,
    };
    if (room.gameType === 'voxel-craft' && room.voxelCraft) {
      const active = getActiveSlots(room);
      syncVoxelSlots(room.voxelCraft, active, (s) => room.players[s]?.nickname || `Người chơi ${s + 1}`);
      if (active.length >= room.maxPlayers) {
        room.status = 'playing';
      }
      room.updatedAt = new Date().toISOString();
    } else {
      resetRoomGameState(room);
    }
    broadcastRoomState(room);
    broadcastLobbyHint();

    res.json({
      room: toPublicRoomState(room, slot),
      slot,
      playerToken,
    });
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl =
      process.env.APP_URL?.replace(/\/$/, '') ||
      `${req.protocol}://${req.get('host') || 'mochichill.app'}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`,
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl =
      process.env.APP_URL?.replace(/\/$/, '') ||
      `${req.protocol}://${req.get('host') || 'mochichill.app'}`;
    const today = new Date().toISOString().slice(0, 10);
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        `  <url>\n` +
        `    <loc>${baseUrl}/</loc>\n` +
        `    <lastmod>${today}</lastmod>\n` +
        `    <changefreq>daily</changefreq>\n` +
        `    <priority>1.0</priority>\n` +
        `  </url>\n` +
        `</urlset>\n`,
    );
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({server: httpServer, path: '/ws/rooms'});

  wss.on('connection', (ws) => {
    let boundCode: string | null = null;
    let boundSlot: RoomSlot | null = null;
    const zooBinding: ZooSocketBinding = {roomCode: null, memberId: null};

    ws.on('message', (rawBuf) => {
      let msg: {
        type?: string;
        code?: string;
        token?: string;
        r?: number;
        c?: number;
        fromR?: number;
        fromC?: number;
        toR?: number;
        toC?: number;
        word?: string;
        action?: string;
        horseId?: number;
        cardId?: string;
        color?: string;
        choice?: string;
        completed?: boolean;
        angle?: number;
        boosting?: boolean;
        slot?: number;
        throttle?: number;
        steer?: number;
        drift?: boolean;
        target?: number | string;
        witchSave?: boolean;
        targetSlot?: number;
        positionFromTop?: number;
        adminToken?: string;
        mult?: number;
        u?: number;
        lap?: number;
        x?: number;
        y?: number;
        z?: number;
        yaw?: number;
        blockType?: number;
        dayPhase?: number;
        autoCycle?: boolean;
        facing?: number;
        cooking?: boolean;
        oreType?: string;
        collect?: boolean;
        armorType?: string | null;
        swapWithPlayer?: boolean;
        sittingAt?: string | null;
      };
      try {
        msg = JSON.parse(String(rawBuf));
      } catch {
        return;
      }

      if (handleZooMessage(ws, zooBinding, msg as Record<string, unknown>)) {
        return;
      }

      if (msg.type === 'join') {
        const verified = verifyPlayerToken(SESSION_SECRET, String(msg.token || ''));
        if (!verified.valid || !verified.code || verified.slot === undefined) {
          ws.send(JSON.stringify({type: 'room:error', error: 'Phiên vào phòng không hợp lệ.'}));
          return;
        }
        const room = onlineRooms.get(verified.code);
        if (!room) {
          ws.send(JSON.stringify({type: 'room:error', error: 'Phòng đã đóng hoặc không tồn tại.'}));
          return;
        }
        const player = room.players[verified.slot];
        if (!player || player.tokenHash !== hashToken(String(msg.token || ''))) {
          ws.send(JSON.stringify({type: 'room:error', error: 'Không xác thực được quyền vào ghế này.'}));
          return;
        }

        boundCode = room.code;
        boundSlot = verified.slot;
        player.connected = true;

        let map = roomSockets.get(room.code);
        if (!map) {
          map = new Map();
          roomSockets.set(room.code, map);
        }
        map.set(ws, {slot: boundSlot});
        broadcastRoomState(room);
        return;
      }

      if (!boundCode || boundSlot === null) {
        ws.send(JSON.stringify({type: 'room:error', error: 'Vui lòng vào phòng trước.'}));
        return;
      }
      const room = onlineRooms.get(boundCode);
      if (!room) return;
      const myNick = room.players[boundSlot]?.nickname || `Người chơi ${boundSlot + 1}`;
      const getNick = (s: RoomSlot) => room.players[s]?.nickname || `Người chơi ${s + 1}`;

      // Host adds 1 bot into an empty seat (keeps waiting so they can choose exact count)
      if (msg.type === 'add-bot' && room.status === 'waiting') {
        if (boundSlot !== room.hostSlot) {
          ws.send(JSON.stringify({type: 'room:error', error: 'Chỉ chủ phòng mới có thể thêm Bot.'}));
          return;
        }
        const addedSlot = addOneBotToRoom(room);
        if (addedSlot === null) {
          ws.send(JSON.stringify({type: 'room:error', error: 'Phòng đã đủ người chơi.'}));
          return;
        }
        broadcastRoomState(room);
        broadcastLobbyHint();
        return;
      }

      // Host removes a bot from a seat while waiting
      if (msg.type === 'remove-bot' && room.status === 'waiting') {
        if (boundSlot !== room.hostSlot) {
          ws.send(JSON.stringify({type: 'room:error', error: 'Chỉ chủ phòng mới có thể bỏ Bot.'}));
          return;
        }
        const targetSlot = Number(msg.slot);
        if (
          Number.isInteger(targetSlot) &&
          targetSlot >= 0 &&
          targetSlot < room.maxPlayers &&
          room.players[targetSlot]?.isBot
        ) {
          room.players[targetSlot] = null;
          broadcastRoomState(room);
          broadcastLobbyHint();
        }
        return;
      }

      // Host manually adds bots to fill empty seats and starts immediately
      if (msg.type === 'fill-bots' && room.status === 'waiting') {
        if (boundSlot !== room.hostSlot) {
          ws.send(JSON.stringify({type: 'room:error', error: 'Chỉ chủ phòng mới có thể thêm Bot.'}));
          return;
        }
        fillRoomWithBots(room);
        resetRoomGameState(room, true);
        ensureSnakeLoop(room);
        ensurePaperLoop(room);
        ensureRaceLoop(room);
        broadcastRoomState(room);
        broadcastLobbyHint();
        return;
      }

      // Host manually starts waiting room when >= 2 players/bots are seated
      if (msg.type === 'start' && room.status === 'waiting') {
        if (boundSlot !== room.hostSlot) {
          ws.send(JSON.stringify({type: 'room:error', error: 'Chỉ chủ phòng mới có thể bắt đầu ván chơi.'}));
          return;
        }
        const active = getActiveSlots(room);
        if (active.length < 2) {
          ws.send(JSON.stringify({type: 'room:error', error: 'Cần ít nhất 2 người chơi để bắt đầu!'}));
          return;
        }
        resetRoomGameState(room, true);
        ensureSnakeLoop(room);
        ensurePaperLoop(room);
        ensureRaceLoop(room);
        broadcastRoomState(room);
        broadcastLobbyHint();
        return;
      }

      if (msg.type === 'move') {
        let result: {ok: boolean; error?: string} = {ok: false, error: 'Lệnh không hợp lệ.'};
        if (room.gameType === 'caro' && (boundSlot === 0 || boundSlot === 1)) {
          result = applyCaroMove(room, boundSlot, Number(msg.r), Number(msg.c));
        } else if (room.gameType === 'chess' && (boundSlot === 0 || boundSlot === 1)) {
          result = applyChessMove(
            room,
            boundSlot,
            Number(msg.fromR),
            Number(msg.fromC),
            Number(msg.toR),
            Number(msg.toC),
          );
        } else if (room.gameType === 'xiangqi' && (boundSlot === 0 || boundSlot === 1)) {
          result = applyXiangqiMove(
            room,
            boundSlot,
            Number(msg.fromR),
            Number(msg.fromC),
            Number(msg.toR),
            Number(msg.toC),
          );
        } else if (room.gameType === 'word-chain' && (boundSlot === 0 || boundSlot === 1)) {
          result = applyWordChainMove(room, boundSlot, String(msg.word || ''));
        } else if (room.gameType === 'ludo' && room.ludo && room.status === 'playing') {
          if (msg.action === 'roll') {
            const r = applyLudoRoll(room.ludo, room.ludo.activeSlots, room.turn, boundSlot, myNick);
            result = {ok: r.ok, error: r.error};
            if (r.ok) {
              room.turn = r.nextTurn;
              room.updatedAt = new Date().toISOString();
            }
          } else if (msg.action === 'horse') {
            const r = applyLudoMoveHorse(
              room.ludo,
              room.ludo.activeSlots,
              room.turn,
              boundSlot,
              myNick,
              Number(msg.horseId),
              getNick,
            );
            result = {ok: r.ok, error: r.error};
            if (r.ok) {
              if (r.won) {
                room.status = 'finished';
                room.winner = boundSlot;
                room.winReason = `Đưa cả 4 quân ngựa về Đích trước tiên!`;
              } else {
                room.turn = r.nextTurn;
              }
              room.updatedAt = new Date().toISOString();
            }
          }
        } else if (room.gameType === 'uno' && room.uno && room.status === 'playing') {
          if (msg.action === 'play') {
            const r = applyUnoPlayCard(
              room.uno,
              room.uno.activeSlots,
              room.turn,
              boundSlot,
              myNick,
              String(msg.cardId || ''),
              msg.color,
              getNick,
            );
            result = {ok: r.ok, error: r.error};
            if (r.ok) {
              if (r.won) {
                room.status = 'finished';
                room.winner = boundSlot;
                room.winReason = `${myNick} đã đánh hết bài và giành chiến thắng UNO!`;
              } else {
                room.turn = r.nextTurn;
              }
              room.updatedAt = new Date().toISOString();
            }
          } else if (msg.action === 'draw') {
            const r = applyUnoDrawCard(room.uno, room.uno.activeSlots, room.turn, boundSlot, myNick);
            result = {ok: r.ok, error: r.error};
            if (r.ok) {
              room.turn = r.nextTurn;
              room.updatedAt = new Date().toISOString();
            }
          } else if (msg.action === 'pass') {
            const r = applyUnoPassTurn(room.uno, room.uno.activeSlots, room.turn, boundSlot, myNick);
            result = {ok: r.ok, error: r.error};
            if (r.ok) {
              room.turn = r.nextTurn;
              room.updatedAt = new Date().toISOString();
            }
          }
        } else if (room.gameType === 'truth-or-dare' && room.truthOrDare && room.status === 'playing') {
          if (msg.action === 'choose') {
            const c = msg.choice === 'dare' ? 'dare' : 'truth';
            const r = applyTruthOrDareChoice(room.truthOrDare, room.turn, boundSlot, myNick, c);
            result = {ok: r.ok, error: r.error};
            if (r.ok) room.updatedAt = new Date().toISOString();
          } else if (msg.action === 'resolve') {
            const r = applyTruthOrDareResolve(
              room.truthOrDare,
              room.truthOrDare.activeSlots,
              room.turn,
              boundSlot,
              myNick,
              Boolean(msg.completed),
            );
            result = {ok: r.ok, error: r.error};
            if (r.ok) {
              if (r.finished) {
                room.status = 'finished';
                room.winner = r.winner;
                room.winReason = r.reason || 'Trò chơi Thật hay Thách đã kết thúc!';
              } else {
                room.turn = r.nextTurn;
              }
              room.updatedAt = new Date().toISOString();
            }
          }
        } else if (room.gameType === 'snake-vs-worm' && room.snakeArena && room.status === 'playing') {
          if (msg.action === 'steer') {
            setSnakeArenaInput(room.snakeArena, boundSlot, Number(msg.angle), Boolean(msg.boosting));
            ensureSnakeLoop(room);
            return;
          }
          if (msg.action === 'shoot') {
            fireSnakeArrow(room.snakeArena, boundSlot);
            ensureSnakeLoop(room);
            return;
          }
        } else if (room.gameType === 'paper-io' && room.paperIo && room.status === 'playing') {
          if (msg.action === 'steer') {
            setPaperIoInput(room.paperIo, boundSlot, Number(msg.angle));
            ensurePaperLoop(room);
            return;
          }
          if (msg.action === 'shoot') {
            firePaperIoArrow(room.paperIo, boundSlot);
            ensurePaperLoop(room);
            return;
          }
        } else if (room.gameType === 'blocky-race' && room.blockyRace && room.status === 'playing') {
          if (msg.action === 'control') {
            setBlockyRaceControl(room.blockyRace, boundSlot, {
              throttle: msg.throttle !== undefined ? Number(msg.throttle) : undefined,
              steer: msg.steer !== undefined ? Number(msg.steer) : undefined,
              drift: msg.drift !== undefined ? Boolean(msg.drift) : undefined,
            });
            ensureRaceLoop(room);
            return;
          }
          if (msg.action === 'item') {
            useBlockyRaceItem(room.blockyRace, boundSlot);
            ensureRaceLoop(room);
            broadcastRoomState(room);
            return;
          }
        } else if (room.gameType === 'werewolf' && room.werewolf && room.status === 'playing') {
          const actionPayload =
            msg.action === 'vote'
              ? {
                  type: 'vote' as const,
                  target: (msg.target === 'skip' ? 'skip' : Number(msg.target)) as RoomSlot | 'skip',
                }
              : {
                  type: 'night' as const,
                  target:
                    msg.target === undefined || msg.target === 'skip'
                      ? ('skip' as const)
                      : Number(msg.target),
                  witchSave: Boolean(msg.witchSave),
                };
          const r = applyWerewolfAction(room.werewolf, boundSlot, actionPayload, getNick);
          result = {ok: r.ok, error: r.error};
          if (r.ok) {
            if (r.finished) {
              room.status = 'finished';
              room.winner = room.werewolf.aliveSlots[0] ?? boundSlot;
              room.winReason = r.reason || 'Ván Ma Sói đã kết thúc!';
            }
            room.updatedAt = new Date().toISOString();
          }
        } else if (room.gameType === 'exploding-kittens' && room.explodingKittens && room.status === 'playing') {
          if (msg.action === 'play') {
            const target = msg.targetSlot !== undefined ? Number(msg.targetSlot) : undefined;
            const r = applyEkPlayCard(
              room.explodingKittens,
              room.turn,
              boundSlot,
              String(msg.cardId || ''),
              myNick,
              Number.isInteger(target) ? target : undefined,
              getNick,
            );
            result = {ok: r.ok, error: r.error};
            if (r.ok) {
              room.turn = r.nextTurn;
              room.updatedAt = new Date().toISOString();
            }
          } else if (msg.action === 'draw') {
            const r = applyEkDrawCard(room.explodingKittens, room.turn, boundSlot, myNick);
            result = {ok: r.ok, error: r.error};
            if (r.ok) {
              if (r.finished) {
                room.status = 'finished';
                room.winner = r.winner;
                room.winReason = r.reason || 'Chiến thắng Mèo Nổ!';
              } else {
                room.turn = r.nextTurn;
              }
              room.updatedAt = new Date().toISOString();
            }
          } else if (msg.action === 'defuse-insert') {
            const r = applyEkDefuseInsert(
              room.explodingKittens,
              boundSlot,
              Number(msg.positionFromTop ?? 0),
              myNick,
            );
            result = {ok: r.ok, error: r.error};
            if (r.ok) {
              room.turn = r.nextTurn;
              room.updatedAt = new Date().toISOString();
            }
          }
        } else if (room.gameType === 'voxel-craft' && room.voxelCraft && room.status === 'playing') {
          if (msg.action === 'place' || msg.action === 'break') {
            const bType = msg.action === 'break' ? 0 : Number(msg.blockType ?? 1);
            const r = applyVoxelEdit(
              room.voxelCraft,
              boundSlot,
              Number(msg.x),
              Number(msg.y),
              Number(msg.z),
              bType,
              Number(msg.facing ?? 0),
            );
            result = {ok: r.ok, error: r.error};
            if (r.ok) {
              room.updatedAt = new Date().toISOString();
            }
          } else if (msg.action === 'toggle') {
            const r = toggleVoxelInteractive(
              room.voxelCraft,
              Number(msg.x),
              Number(msg.y),
              Number(msg.z),
            );
            result = {ok: r.ok, error: r.error};
            if (r.ok) {
              room.updatedAt = new Date().toISOString();
            }
          } else if (msg.action === 'furnace') {
            const r = interactVoxelFurnace(
              room.voxelCraft,
              Number(msg.x),
              Number(msg.y),
              Number(msg.z),
              {
                cooking: typeof msg.cooking === 'boolean' ? msg.cooking : undefined,
                oreType:
                  typeof msg.oreType === 'string'
                    ? (msg.oreType as VoxelFurnaceOre)
                    : undefined,
                collect: Boolean(msg.collect),
              },
            );
            result = {ok: r.ok, error: r.error};
            if (r.ok) {
              room.updatedAt = new Date().toISOString();
            }
          } else if (msg.action === 'armor-stand') {
            const r = interactVoxelArmorStand(
              room.voxelCraft,
              boundSlot,
              Number(msg.x),
              Number(msg.y),
              Number(msg.z),
              {
                armorType:
                  msg.armorType === null
                    ? null
                    : typeof msg.armorType === 'string'
                    ? (msg.armorType as VoxelArmorType)
                    : undefined,
                swapWithPlayer: Boolean(msg.swapWithPlayer),
              },
            );
            result = {ok: r.ok, error: r.error};
            if (r.ok) {
              room.updatedAt = new Date().toISOString();
            }
          } else if (msg.action === 'pose') {
            updateVoxelPlayerPose(
              room.voxelCraft,
              boundSlot,
              Number(msg.x),
              Number(msg.y),
              Number(msg.z),
              Number(msg.yaw ?? 0),
              msg.blockType !== undefined ? Number(msg.blockType) : undefined,
              msg.armorType === null
                ? null
                : typeof msg.armorType === 'string'
                ? (msg.armorType as VoxelArmorType)
                : undefined,
              msg.sittingAt === null
                ? null
                : typeof msg.sittingAt === 'string'
                ? msg.sittingAt
                : undefined,
            );
            const sockets = roomSockets.get(room.code);
            if (sockets && sockets.size > 1) {
              const poseMsg = JSON.stringify({
                type: 'voxel:poses',
                players: room.voxelCraft.players,
              });
              for (const clientWs of sockets.keys()) {
                if (clientWs !== ws && clientWs.readyState === WebSocket.OPEN) {
                  clientWs.send(poseMsg);
                }
              }
            }
            return;
          } else if (msg.action === 'finish-battle' && boundSlot === room.hostSlot && room.voxelCraft.mode === 'battle') {
            const res = resolveVoxelBattleWinner(room.voxelCraft);
            room.status = 'finished';
            room.winner = res.winner;
            room.winReason = res.reason;
            result = {ok: true};
            room.updatedAt = new Date().toISOString();
          }
        }

        if (!result.ok) {
          ws.send(JSON.stringify({type: 'room:error', error: result.error || 'Nước đi không hợp lệ.'}));
          return;
        }
        if (room.status === 'finished') {
          stopSnakeLoop(room.code);
          stopPaperLoop(room.code);
          stopRaceLoop(room.code);
          awardWinnerBonus(room);
        }
        broadcastRoomState(room);
        return;
      }

      if (msg.type === 'admin-test' && room.status === 'playing') {
        const tokenCheck = verifyAdminToken(String(msg.adminToken || ''));
        if (!tokenCheck.valid) {
          ws.send(JSON.stringify({type: 'room:error', error: 'Cần đăng nhập Quản trị viên để dùng tính năng thử nghiệm.'}));
          return;
        }
        const action = String(msg.action || '');
        const myNick = room.players[boundSlot]?.nickname || `P${boundSlot + 1}`;

        if (action === 'instant-win') {
          if (room.blockyRace?.karts[boundSlot]) {
            const k = room.blockyRace.karts[boundSlot];
            k.finished = true;
            k.rank = 1;
            k.lap = room.blockyRace.totalLaps + 1;
            k.u = 0;
            k.progress = room.blockyRace.totalLaps + 0.01;
            k.finishTimeSec = Number(room.blockyRace.elapsedSec.toFixed(2));
            room.blockyRace.lastEvent = `🧪 [Admin Test] ${myNick} dịch chuyển thẳng về đích!`;
          } else if (room.snakeArena?.players[boundSlot]) {
            room.snakeArena.players[boundSlot].alive = true;
            room.snakeArena.lastEvent = `🧪 [Admin Test] ${myNick} kết thúc ván thắng ngay!`;
          } else if (room.paperIo?.players[boundSlot]) {
            room.paperIo.players[boundSlot].alive = true;
            room.paperIo.lastEvent = `🧪 [Admin Test] ${myNick} kết thúc ván thắng ngay!`;
          }
          room.status = 'finished';
          room.winner = boundSlot;
          room.winReason = `🧪 [Admin Test] ${myNick} đã dịch chuyển thẳng về phần Chiến thắng!`;
          room.updatedAt = new Date().toISOString();
          stopSnakeLoop(room.code);
          stopPaperLoop(room.code);
          stopRaceLoop(room.code);
          awardWinnerBonus(room);
          broadcastRoomState(room);
          return;
        }

        if (action === 'speed') {
          const mult = Math.max(0.5, Math.min(5, Number(msg.mult) || 1));
          if (room.blockyRace) {
            room.blockyRace.countdownSec = 0;
            room.blockyRace.adminSpeedMult = room.blockyRace.adminSpeedMult || {};
            room.blockyRace.adminSpeedMult[boundSlot] = mult;
            room.blockyRace.lastEvent = `🧪 [Admin] Tốc độ ${myNick}: ${mult}×`;
          } else if (room.snakeArena) {
            room.snakeArena.adminSpeedMult = room.snakeArena.adminSpeedMult || {};
            room.snakeArena.adminSpeedMult[boundSlot] = mult;
            room.snakeArena.lastEvent = `🧪 [Admin] Tốc độ ${myNick}: ${mult}×`;
          } else if (room.paperIo) {
            room.paperIo.adminSpeedMult = room.paperIo.adminSpeedMult || {};
            room.paperIo.adminSpeedMult[boundSlot] = mult;
            room.paperIo.lastEvent = `🧪 [Admin] Tốc độ ${myNick}: ${mult}×`;
          }
          room.updatedAt = new Date().toISOString();
          broadcastRoomState(room);
          return;
        }

        if (action === 'teleport' || action === 'teleport-finish') {
          if (room.blockyRace?.karts[boundSlot]) {
            const br = room.blockyRace;
            const k = br.karts[boundSlot];
            const track = getCompiledTrack(br.mapId);
            const targetU = action === 'teleport-finish'
              ? 0.94
              : Math.max(0, Math.min(0.99, Number(msg.u ?? 0.5)));
            const targetLap = action === 'teleport-finish'
              ? br.totalLaps
              : Math.max(1, Math.min(br.totalLaps, Math.floor(Number(msg.lap ?? k.lap))));
            const sp = sampleTrackByU(track, targetU);
            br.countdownSec = 0;
            k.x = sp.x;
            k.y = sp.y;
            k.z = sp.z;
            k.angle = Math.atan2(sp.tz, sp.tx);
            k.u = targetU;
            k.lap = targetLap;
            k.progress = (targetLap - 1) + targetU;
            k.spinSec = 0;
            k.burnSec = 0;
            k.mudSlowSec = 0;
            if (action === 'teleport-finish') {
              k.boostSec = 2.5;
              k.speed = Math.max(k.speed, 62);
            }
            br.velocities[boundSlot] = {vx: Math.cos(k.angle) * Math.max(k.speed, 18), vz: Math.sin(k.angle) * Math.max(k.speed, 18)};
            br.lastEvent = action === 'teleport-finish'
              ? `🧪 [Admin] ${myNick} dịch chuyển sát vạch đích vòng cuối!`
              : `🧪 [Admin] ${myNick} dịch chuyển tới ${Math.round(targetU * 100)}% vòng ${targetLap}`;
          } else if (room.snakeArena?.players[boundSlot]) {
            const sa = room.snakeArena;
            const p = sa.players[boundSlot];
            const nx = Math.max(50, Math.min(sa.arenaW - 50, Number(msg.x ?? sa.arenaW / 2)));
            const ny = Math.max(50, Math.min(sa.arenaH - 50, Number(msg.y ?? sa.arenaH / 2)));
            const [hx, hy] = p.segments[0] ?? [sa.arenaW / 2, sa.arenaH / 2];
            const dx = nx - hx;
            const dy = ny - hy;
            p.alive = true;
            p.segments = p.segments.map(([sx, sy]) => [
              Math.max(20, Math.min(sa.arenaW - 20, sx + dx)),
              Math.max(20, Math.min(sa.arenaH - 20, sy + dy)),
            ]);
            sa.lastEvent = `🧪 [Admin] ${myNick} dịch chuyển tới (${Math.round(nx)}, ${Math.round(ny)})`;
          } else if (room.paperIo?.players[boundSlot]) {
            const pi = room.paperIo;
            const p = pi.players[boundSlot];
            const nx = Math.max(2.5, Math.min(pi.gridSize - 2.5, Number(msg.x ?? pi.gridSize / 2)));
            const ny = Math.max(2.5, Math.min(pi.gridSize - 2.5, Number(msg.y ?? pi.gridSize / 2)));
            p.alive = true;
            p.x = nx;
            p.y = ny;
            p.trail = [];
            pi.lastEvent = `🧪 [Admin] ${myNick} dịch chuyển tới (${Math.round(nx)}, ${Math.round(ny)})`;
          }
          room.updatedAt = new Date().toISOString();
          broadcastRoomState(room);
          return;
        }

        if (action === 'buff') {
          if (room.blockyRace?.karts[boundSlot]) {
            const k = room.blockyRace.karts[boundSlot];
            room.blockyRace.countdownSec = 0;
            k.shieldSec = Math.max(k.shieldSec, 8);
            k.boostSec = Math.max(k.boostSec, 3);
            k.item = 'mushroom';
            k.spinSec = 0;
            room.blockyRace.lastEvent = `🧪 [Admin] ${myNick} nhận buff Tăng tốc + Khiên + Nấm!`;
          } else if (room.snakeArena?.players[boundSlot]) {
            const p = room.snakeArena.players[boundSlot];
            p.alive = true;
            p.buffs = {
              shieldSec: 8,
              goldenSec: 8,
              arrows: (p.buffs?.arrows ?? 0) + 5,
            };
            const tail = p.segments[p.segments.length - 1] ?? [room.snakeArena.arenaW / 2, room.snakeArena.arenaH / 2];
            for (let i = 0; i < 12; i++) {
              p.segments.push([tail[0], tail[1]]);
            }
            p.length = p.segments.length;
            p.score += 12;
            room.snakeArena.lastEvent = `🧪 [Admin] ${myNick} nhận buff Tối thượng (+12 đốt, Khiên, Tên)!`;
          } else if (room.paperIo?.players[boundSlot]) {
            const p = room.paperIo.players[boundSlot];
            p.alive = true;
            p.buffs = {
              shieldSec: 8,
              goldenSec: 8,
              arrows: (p.buffs?.arrows ?? 0) + 5,
            };
            room.paperIo.lastEvent = `🧪 [Admin] ${myNick} nhận buff Khiên + Táo vàng + Tên!`;
          }
          room.updatedAt = new Date().toISOString();
          broadcastRoomState(room);
          return;
        }
        return;
      }

      if (msg.type === 'surrender' && room.status === 'playing') {
        if (isPartyGame(room.gameType)) {
          if (boundSlot === room.hostSlot && room.gameType === 'truth-or-dare' && room.truthOrDare) {
            const active = room.truthOrDare.activeSlots;
            let bestScore = -1;
            let winners: RoomSlot[] = [];
            for (const s of active) {
              const sc = room.truthOrDare.scores[s] || 0;
              if (sc > bestScore) {
                bestScore = sc;
                winners = [s];
              } else if (sc === bestScore) {
                winners.push(s);
              }
            }
            room.status = 'finished';
            room.winner = winners.length === 1 ? winners[0] : 'draw';
            room.winReason = `Chủ phòng kết thúc ván sớm — Điểm cao nhất: ${bestScore}đ.`;
            room.updatedAt = new Date().toISOString();
            awardWinnerBonus(room);
            broadcastRoomState(room);
          } else {
            ws.send(JSON.stringify({type: 'room:error', error: 'Bấm "Rời phòng" nếu bạn muốn rời bàn chơi nhiều người.'}));
          }
          return;
        }
        room.status = 'finished';
        room.winner = boundSlot === 0 ? 1 : 0;
        room.winReason = `${room.players[boundSlot]?.nickname || 'Đối thủ'} đã xin thua.`;
        room.updatedAt = new Date().toISOString();
        awardWinnerBonus(room);
        broadcastRoomState(room);
        return;
      }

      if (msg.type === 'rematch' && (room.status === 'finished' || room.status === 'playing')) {
        if (!room.rematchVotes.includes(boundSlot)) {
          room.rematchVotes.push(boundSlot);
        }
        const humanSlots = getActiveSlots(room).filter((s) => !room.players[s]?.isBot);
        const needed = Math.max(1, humanSlots.length);
        if (room.rematchVotes.length >= needed) {
          stopSnakeLoop(room.code);
          stopPaperLoop(room.code);
          stopRaceLoop(room.code);
          resetRoomGameState(room, isPartyGame(room.gameType));
          ensureSnakeLoop(room);
          ensurePaperLoop(room);
          ensureRaceLoop(room);
        }
        broadcastRoomState(room);
        return;
      }

      if (msg.type === 'leave') {
        const sockets = roomSockets.get(room.code);
        sockets?.delete(ws);
        const p = room.players[boundSlot];
        if (isPartyGame(room.gameType)) {
          room.players[boundSlot] = null;
          const remaining = getActiveSlots(room);
          if (room.ludo) room.ludo.activeSlots = remaining;
          if (room.uno) room.uno.activeSlots = remaining;
          if (room.truthOrDare) room.truthOrDare.activeSlots = remaining;
          if (room.snakeArena) {
            room.snakeArena.activeSlots = remaining;
            if (room.snakeArena.players[boundSlot]) {
              room.snakeArena.players[boundSlot].alive = false;
            }
          }
          if (room.paperIo) {
            room.paperIo.activeSlots = remaining;
            if (room.paperIo.players[boundSlot]) {
              room.paperIo.players[boundSlot].alive = false;
            }
          }
          if (room.blockyRace) {
            room.blockyRace.activeSlots = remaining;
            if (room.blockyRace.karts[boundSlot]) {
              room.blockyRace.karts[boundSlot].finished = true;
            }
          }
          if (room.werewolf) {
            room.werewolf.activeSlots = remaining;
            room.werewolf.aliveSlots = room.werewolf.aliveSlots.filter((s) => s !== boundSlot);
          }
          if (room.explodingKittens) {
            room.explodingKittens.activeSlots = remaining;
            room.explodingKittens.aliveSlots = room.explodingKittens.aliveSlots.filter((s) => s !== boundSlot);
          }
          if (room.voxelCraft) {
            syncVoxelSlots(
              room.voxelCraft,
              remaining,
              (s) => room.players[s]?.nickname || `Người chơi ${s + 1}`,
            );
          }
          if (boundSlot === room.hostSlot && remaining.length > 0) {
            room.hostSlot = remaining[0];
          }
          if (room.status === 'playing') {
            if (remaining.length <= 1) {
              stopSnakeLoop(room.code);
              stopPaperLoop(room.code);
              stopRaceLoop(room.code);
              room.status = 'finished';
              room.winner = remaining[0] ?? null;
              room.winReason = `${p?.nickname || 'Người chơi'} đã rời phòng.`;
              awardWinnerBonus(room);
            } else if (room.turn === boundSlot) {
              room.turn = getNextSlot(remaining, boundSlot, 1);
            }
          }
        } else {
          if (p) p.connected = false;
          if (room.status === 'playing') {
            room.status = 'finished';
            room.winner = boundSlot === 0 ? 1 : 0;
            room.winReason = `${p?.nickname || 'Đối thủ'} đã rời phòng.`;
            awardWinnerBonus(room);
          }
        }
        room.updatedAt = new Date().toISOString();
        broadcastRoomState(room);
        broadcastLobbyHint();
        boundCode = null;
        boundSlot = null;
      }
    });

    ws.on('close', () => {
      handleZooDisconnect(zooBinding);
      if (!boundCode || boundSlot === null) return;
      const sockets = roomSockets.get(boundCode);
      sockets?.delete(ws);
      const room = onlineRooms.get(boundCode);
      if (room) {
        const stillOpen = Array.from(sockets?.values() || []).some((v) => v.slot === boundSlot);
        if (!stillOpen && room.players[boundSlot]) {
          room.players[boundSlot]!.connected = false;
          broadcastRoomState(room);
        }
      }
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`MochiChill server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MochiChill server:', err);
  process.exit(1);
});
